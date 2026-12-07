use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

pub const MAIN_WINDOW_LABEL: &str = "main";
pub const HUD_WINDOW_LABEL: &str = "reminder-hud";
pub const OVERLAY_WINDOW_LABEL: &str = "break-overlay";

/// Guarantees all window creation, resizing, visibility, and macOS AppKit (`NSWindow` / `NSApplication`)
/// mutations execute strictly on `com.apple.main-thread`.
/// Calling `-[NSWindow setCollectionBehavior:]` or `orderFrontRegardless` from a Tokio background
/// worker thread crashes on macOS with `SIGTRAP` ("Must only be used from the main thread").
fn dispatch_to_main_thread(app: &AppHandle, f: impl FnOnce(AppHandle) + Send + 'static) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        f(handle);
    });
}

/// Opens or focuses the main Dashboard window (re-creating its WebView on demand if closed to save RAM).
pub fn open_or_focus_dashboard(app: &AppHandle) {
    dispatch_to_main_thread(app, |app_handle| {
        #[cfg(target_os = "macos")]
        {
            let _ = app_handle.set_activation_policy(tauri::ActivationPolicy::Regular);
        }

        if let Some(win) = app_handle.get_webview_window(MAIN_WINDOW_LABEL) {
            let _ = win.unminimize();
            let _ = win.show();
            let _ = win.set_focus();
            activate_macos_app_and_window(&win);
            return;
        }

        if let Ok(win) = WebviewWindowBuilder::new(
            &app_handle,
            MAIN_WINDOW_LABEL,
            WebviewUrl::App("index.html#/dashboard".into()),
        )
        .title("轻刻 DeskPulse")
        .inner_size(1000.0, 700.0)
        .min_inner_size(880.0, 620.0)
        .resizable(true)
        .center()
        .build()
        {
            attach_main_close_destroy_hook(app_handle.clone(), &win);
            let _ = win.show();
            let _ = win.set_focus();
            activate_macos_app_and_window(&win);
        }
    });
}

#[cfg(target_os = "macos")]
fn activate_macos_app_and_window(win: &WebviewWindow) {
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject, Bool};

    unsafe {
        if let Some(cls) = AnyClass::get(c"NSApplication") {
            let ns_app: *mut AnyObject = msg_send![cls, sharedApplication];
            if !ns_app.is_null() {
                let _: () = msg_send![ns_app, activateIgnoringOtherApps: Bool::YES];
            }
        }
        if let Ok(ns_win_ptr) = win.ns_window() {
            let ns_win = ns_win_ptr as *mut AnyObject;
            if !ns_win.is_null() {
                // NSWindowCollectionBehaviorMoveToActiveSpace = 1 << 1
                let move_to_active_space: usize = 1 << 1;
                let _: () = msg_send![ns_win, setCollectionBehavior: move_to_active_space];
                let sender: Option<&AnyObject> = None;
                let _: () = msg_send![ns_win, makeKeyAndOrderFront: sender];
                let _: () = msg_send![ns_win, orderFrontRegardless];
            }
        }
    }
}

#[cfg(not(target_os = "macos"))]
fn activate_macos_app_and_window(_win: &WebviewWindow) {}

/// Attaches destroy-on-close behavior to the main window so background memory stays tiny.
pub fn attach_main_close_destroy_hook(app: AppHandle, win: &WebviewWindow) {
    let win_clone = win.clone();
    win.on_window_event(move |event| {
        if let WindowEvent::Destroyed = event {
            #[cfg(target_os = "macos")]
            {
                let app_for_policy = app.clone();
                let _ = app.run_on_main_thread(move || {
                    // Hide Dock icon when Dashboard is closed so it runs cleanly in the menu bar
                    let _ = app_for_policy.set_activation_policy(tauri::ActivationPolicy::Accessory);
                });
            }
            let _ = &win_clone;
        }
    });
}

/// Shows the non-activating corner HUD popup positioned on whichever monitor the mouse cursor is on.
pub fn show_hud_popup(app: &AppHandle, expanded: bool) {
    dispatch_to_main_thread(app, move |app_handle| {
        let width_logical = 392.0;
        let height_logical = if expanded { 508.0 } else { 276.0 };

        let win = if let Some(existing) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            existing
        } else {
            match WebviewWindowBuilder::new(
                &app_handle,
                HUD_WINDOW_LABEL,
                WebviewUrl::App("index.html#/hud".into()),
            )
            .title("DeskPulse Reminder")
            .inner_size(width_logical, height_logical)
            .resizable(false)
            .decorations(false)
            .transparent(true)
            .always_on_top(true)
            .visible_on_all_workspaces(true)
            .skip_taskbar(true)
            .focused(false)
            .visible(false)
            .shadow(false)
            .build()
            {
                Ok(w) => {
                    configure_non_activating_topmost(&w);
                    w
                }
                Err(_) => return,
            }
        };

        position_hud_on_active_monitor(&app_handle, &win, width_logical, height_logical);
        show_window_without_stealing_focus(&win);
        let _ = app_handle.emit_to(HUD_WINDOW_LABEL, "hud-payload-updated", ());
    });
}

pub fn resize_hud_popup(app: &AppHandle, width_logical: f64, height_logical: f64) {
    dispatch_to_main_thread(app, move |app_handle| {
        if let Some(win) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            position_hud_on_active_monitor(&app_handle, &win, width_logical, height_logical);
        }
    });
}

pub fn hide_hud_popup(app: &AppHandle) {
    dispatch_to_main_thread(app, |app_handle| {
        if let Some(win) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            let _ = win.hide();
        }
        if let Some(ov) = app_handle.get_webview_window(OVERLAY_WINDOW_LABEL) {
            let _ = ov.close();
        }
    });
}

/// Shows the immersive screen blur break overlay (Pro optional mode).
pub fn show_break_overlay(app: &AppHandle) {
    dispatch_to_main_thread(app, |app_handle| {
        if let Some(existing) = app_handle.get_webview_window(OVERLAY_WINDOW_LABEL) {
            show_window_without_stealing_focus(&existing);
            let _ = app_handle.emit_to(OVERLAY_WINDOW_LABEL, "hud-payload-updated", ());
            return;
        }

        let target_mon = find_active_monitor(&app_handle);
        let (pos_x, pos_y, w_phys, h_phys, scale) = if let Some(mon) = target_mon {
            let p = mon.position();
            let s = mon.size();
            (p.x, p.y, s.width, s.height, mon.scale_factor())
        } else {
            (0, 0, 1440, 900, 1.0)
        };

        if let Ok(win) = WebviewWindowBuilder::new(
            &app_handle,
            OVERLAY_WINDOW_LABEL,
            WebviewUrl::App("index.html#/overlay".into()),
        )
        .title("DeskPulse Break")
        .inner_size((w_phys as f64) / scale, (h_phys as f64) / scale)
        .decorations(false)
        .transparent(true)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .visible(false)
        .build()
        {
            let _ = win.set_position(PhysicalPosition::new(pos_x, pos_y));
            let _ = win.set_size(PhysicalSize::new(w_phys, h_phys));
            configure_non_activating_topmost(&win);
            show_window_without_stealing_focus(&win);
        }
    });
}

fn find_active_monitor(app: &AppHandle) -> Option<tauri::Monitor> {
    if let Ok(cursor) = app.cursor_position() {
        if let Ok(monitors) = app.available_monitors() {
            for mon in monitors {
                let pos = mon.position();
                let size = mon.size();
                let cx = cursor.x as i32;
                let cy = cursor.y as i32;
                if cx >= pos.x
                    && cx < pos.x + (size.width as i32)
                    && cy >= pos.y
                    && cy < pos.y + (size.height as i32)
                {
                    return Some(mon);
                }
            }
        }
    }
    app.primary_monitor().ok().flatten()
}

fn position_hud_on_active_monitor(
    app: &AppHandle,
    win: &WebviewWindow,
    width_logical: f64,
    height_logical: f64,
) {
    let Some(mon) = find_active_monitor(app) else {
        return;
    };
    let scale = mon.scale_factor();
    let work = mon.work_area();
    let w_phys = (width_logical * scale).round() as u32;
    let h_phys = (height_logical * scale).round() as u32;
    let margin = (18.0 * scale).round() as i32;

    let x = work.position.x + (work.size.width as i32) - (w_phys as i32) - margin;
    #[cfg(target_os = "macos")]
    let y = work.position.y + margin;
    #[cfg(not(target_os = "macos"))]
    let y = work.position.y + (work.size.height as i32) - (h_phys as i32) - margin;

    let _ = win.set_size(PhysicalSize::new(w_phys, h_phys));
    let _ = win.set_position(PhysicalPosition::new(x, y));
}

fn configure_non_activating_topmost(win: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        use objc2::msg_send;
        use objc2::runtime::{AnyObject, Bool};

        if let Ok(ns_win_ptr) = win.ns_window() {
            let ns_win = ns_win_ptr as *mut AnyObject;
            if !ns_win.is_null() {
                unsafe {
                    // NSWindowCollectionBehavior: CanJoinAllSpaces (1<<0) | Stationary (1<<4) | FullScreenAuxiliary (1<<8)
                    let behavior: usize = (1 << 0) | (1 << 4) | (1 << 8);
                    let _: () = msg_send![ns_win, setCollectionBehavior: behavior];
                    // NSStatusWindowLevel = 25
                    let level: isize = 25;
                    let _: () = msg_send![ns_win, setLevel: level];
                    let _: () = msg_send![ns_win, setHidesOnDeactivate: Bool::NO];
                }
            }
        }
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            GetWindowLongPtrW, SetWindowLongPtrW, GWL_EXSTYLE, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW,
            WS_EX_TOPMOST,
        };
        if let Ok(hwnd) = win.hwnd() {
            let raw = hwnd.0 as windows_sys::Win32::Foundation::HWND;
            unsafe {
                let cur = GetWindowLongPtrW(raw, GWL_EXSTYLE);
                let next = cur
                    | (WS_EX_NOACTIVATE as isize)
                    | (WS_EX_TOOLWINDOW as isize)
                    | (WS_EX_TOPMOST as isize);
                SetWindowLongPtrW(raw, GWL_EXSTYLE, next);
            }
        }
    }
}

fn show_window_without_stealing_focus(win: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        use objc2::msg_send;
        use objc2::runtime::AnyObject;
        if let Ok(ns_win_ptr) = win.ns_window() {
            let ns_win = ns_win_ptr as *mut AnyObject;
            if !ns_win.is_null() {
                unsafe {
                    let _: () = msg_send![ns_win, orderFrontRegardless];
                }
                return;
            }
        }
        let _ = win.show();
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            SetWindowPos, ShowWindow, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE,
            SWP_SHOWWINDOW, SW_SHOWNOACTIVATE,
        };
        if let Ok(hwnd) = win.hwnd() {
            let raw = hwnd.0 as windows_sys::Win32::Foundation::HWND;
            unsafe {
                ShowWindow(raw, SW_SHOWNOACTIVATE);
                SetWindowPos(
                    raw,
                    HWND_TOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW,
                );
            }
            return;
        }
        let _ = win.show();
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = win.show();
    }
}
