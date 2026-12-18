use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{
    AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
#[cfg(not(target_os = "macos"))]
use tauri::{PhysicalPosition, PhysicalSize};

pub const MAIN_WINDOW_LABEL: &str = "main";
pub const HUD_WINDOW_LABEL: &str = "reminder-hud";
pub const OVERLAY_WINDOW_LABEL: &str = "break-overlay";

/// Canonical Chromium/WebView2 arguments shared across ALL DeskPulse windows on Windows.
///
/// WebView2 (`CreateCoreWebView2EnvironmentWithOptions`) requires every WebView sharing the
/// default `userDataFolder` in a running process to specify identical `AdditionalBrowserArguments`;
/// any mismatch fails window creation with `HRESULT 0x8007139F` (`ERROR_INVALID_STATE`).
/// Must stay identical to `app.windows[0].additionalBrowserArgs` in `src-tauri/tauri.conf.json`.
pub const WINDOWS_WEBVIEW_BROWSER_ARGS: &str =
    "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --autoplay-policy=no-user-gesture-required --no-proxy-server";

/// Schedules a window-lifecycle operation:
/// - On macOS/Linux: executes directly on the AppKit/GTK main thread (`run_on_main_thread`), as required
///   for synchronous `NSWindow` / `NSPanel` / `WKWebView` operations.
/// - On Windows: executes sequentially on a dedicated FIFO worker thread so `WebviewWindowBuilder::build()`
///   never blocks or deadlocks the Win32 UI thread inside synchronous IPC commands (`wry#583`),
///   `WM_COPYDATA` single-instance callbacks, or tray `WndProc` handlers.
fn dispatch_window_op(app: &AppHandle, f: impl FnOnce(AppHandle) + Send + 'static) {
    #[cfg(not(target_os = "windows"))]
    {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            f(handle);
        });
    }

    #[cfg(target_os = "windows")]
    {
        use std::sync::{mpsc, OnceLock};

        type BoxedWindowJob = Box<dyn FnOnce() + Send + 'static>;
        static WINDOWS_WM_QUEUE: OnceLock<mpsc::Sender<BoxedWindowJob>> = OnceLock::new();

        let sender = WINDOWS_WM_QUEUE.get_or_init(|| {
            let (tx, rx) = mpsc::channel::<BoxedWindowJob>();
            let _ = std::thread::Builder::new()
                .name("deskpulse-win-wm".to_string())
                .spawn(move || {
                    while let Ok(job) = rx.recv() {
                        job();
                    }
                });
            tx
        });

        let handle = app.clone();
        let _ = sender.send(Box::new(move || {
            f(handle);
        }));
    }
}

/// Runs post-build UI / `HWND` / AppKit mutations on the main UI thread and waits for completion
/// when called from the Windows FIFO worker thread.
fn run_on_ui_thread_sync(app: &AppHandle, f: impl FnOnce() + Send + 'static) {
    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        f();
    }

    #[cfg(target_os = "windows")]
    {
        let (tx, rx) = std::sync::mpsc::channel::<()>();
        if app
            .run_on_main_thread(move || {
                f();
                let _ = tx.send(());
            })
            .is_ok()
        {
            let _ = rx.recv();
        }
    }
}

/// Opens or focuses the main Dashboard window (re-creating its WebView on demand if closed to save RAM).
pub fn open_or_focus_dashboard(app: &AppHandle) {
    dispatch_window_op(app, |app_handle| {
        #[cfg(target_os = "macos")]
        {
            let _ = app_handle.set_activation_policy(tauri::ActivationPolicy::Regular);
        }

        if let Some(win) = app_handle.get_webview_window(MAIN_WINDOW_LABEL) {
            run_on_ui_thread_sync(&app_handle, move || {
                let _ = win.unminimize();
                let _ = win.show();
                activate_platform_app_and_window(&win);
                let _ = win.set_focus();
            });
            crate::maybe_trigger_silent_update_check(&app_handle, 350);
            return;
        }

        let win_title = app_handle
            .try_state::<crate::SharedState>()
            .and_then(|st| {
                st.lock()
                    .ok()
                    .map(|g| crate::models::localized_brand_title(&g.settings.language))
            })
            .unwrap_or("轻刻 DeskPulse");

        #[allow(unused_mut)]
        let mut builder = WebviewWindowBuilder::new(
            &app_handle,
            MAIN_WINDOW_LABEL,
            WebviewUrl::App("index.html#/dashboard".into()),
        )
        .title(win_title)
        .inner_size(1000.0, 700.0)
        .min_inner_size(880.0, 620.0)
        .resizable(true)
        .center()
        .background_color(tauri::window::Color(0xF5, 0xF5, 0xF2, 0xFF));

        #[cfg(target_os = "windows")]
        {
            builder = builder.additional_browser_args(WINDOWS_WEBVIEW_BROWSER_ARGS);
        }

        match builder.build() {
            Ok(win) => {
                attach_main_close_destroy_hook(app_handle.clone(), &win);
                run_on_ui_thread_sync(&app_handle, move || {
                    let _ = win.show();
                    activate_platform_app_and_window(&win);
                    let _ = win.set_focus();
                });
                crate::maybe_trigger_silent_update_check(&app_handle, 350);
            }
            Err(err) => {
                eprintln!("[DeskPulse] failed to build main dashboard window: {err}");
            }
        }
    });
}

fn activate_platform_app_and_window(win: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        activate_macos_app_and_window(win);
    }
    #[cfg(target_os = "windows")]
    {
        activate_windows_window(win);
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = win;
    }
}

#[cfg(target_os = "windows")]
fn activate_windows_window(win: &WebviewWindow) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        BringWindowToTop, IsIconic, SetForegroundWindow, ShowWindow, SW_RESTORE, SW_SHOW,
    };

    if let Ok(hwnd) = win.hwnd() {
        let raw = hwnd.0 as windows_sys::Win32::Foundation::HWND;
        unsafe {
            if IsIconic(raw) != 0 {
                ShowWindow(raw, SW_RESTORE);
            } else {
                ShowWindow(raw, SW_SHOW);
            }
            BringWindowToTop(raw);
            SetForegroundWindow(raw);
        }
    }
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

/// Attaches destroy-on-close behavior and background-to-foreground update checks to the main window.
pub fn attach_main_close_destroy_hook(app: AppHandle, win: &WebviewWindow) {
    let win_clone = win.clone();
    let was_unfocused = AtomicBool::new(false);
    win.on_window_event(move |event| match event {
        WindowEvent::Focused(false) => {
            was_unfocused.store(true, Ordering::Relaxed);
        }
        WindowEvent::Focused(true) => {
            if was_unfocused.swap(false, Ordering::Relaxed) {
                crate::maybe_trigger_silent_update_check(&app, 250);
            }
        }
        WindowEvent::Destroyed => {
            #[cfg(target_os = "macos")]
            {
                let app_for_policy = app.clone();
                let _ = app.run_on_main_thread(move || {
                    // Hide Dock icon when Dashboard is closed so it runs cleanly in the menu bar
                    let _ =
                        app_for_policy.set_activation_policy(tauri::ActivationPolicy::Accessory);
                });
            }
            let _ = &win_clone;
        }
        _ => {}
    });
}

/// Tracks the active popup `session_id` currently bound to each popup window so an external close
/// (`Alt+F4`, OS close, or WebView crash) immediately retires that exact session in `SharedState`
/// without ever racing against a newly queued popup session.
fn bind_popup_window_session(app: &AppHandle, label: &str, session_id: &str) -> Arc<Mutex<String>> {
    use std::collections::HashMap;
    use std::sync::OnceLock;

    static BOUND_SESSIONS: OnceLock<Mutex<HashMap<String, Arc<Mutex<String>>>>> = OnceLock::new();
    let map = BOUND_SESSIONS.get_or_init(|| Mutex::new(HashMap::new()));
    let cell = {
        let mut guard = map.lock().unwrap();
        let entry = guard
            .entry(label.to_string())
            .or_insert_with(|| Arc::new(Mutex::new(String::new())))
            .clone();
        if let Ok(mut s) = entry.lock() {
            *s = session_id.to_string();
        }
        entry
    };
    let _ = app;
    cell
}

fn attach_popup_destroy_recovery_hook(
    app: AppHandle,
    win: &WebviewWindow,
    session_cell: Arc<Mutex<String>>,
) {
    win.on_window_event(move |event| {
        if matches!(event, WindowEvent::Destroyed) {
            let sid = session_cell
                .lock()
                .ok()
                .map(|s| s.clone())
                .unwrap_or_default();
            if !sid.is_empty() {
                crate::on_popup_window_destroyed(&app, &sid);
            }
        }
    });
}

/// Returns `true` if either `reminder-hud` or `break-overlay` currently exists and is visible on screen.
pub fn is_any_popup_window_visible(app: &AppHandle) -> bool {
    for label in [HUD_WINDOW_LABEL, OVERLAY_WINDOW_LABEL] {
        if let Some(win) = app.get_webview_window(label) {
            #[cfg(target_os = "windows")]
            {
                use windows_sys::Win32::UI::WindowsAndMessaging::IsWindowVisible;
                if let Ok(hwnd) = win.hwnd() {
                    let raw = hwnd.0 as windows_sys::Win32::Foundation::HWND;
                    if unsafe { IsWindowVisible(raw) != 0 } {
                        return true;
                    }
                }
            }
            #[cfg(not(target_os = "windows"))]
            {
                if win.is_visible().unwrap_or(true) {
                    return true;
                }
            }
        }
    }
    false
}

/// Shows the non-activating corner HUD popup on the user's currently active screen and Space
/// (including over native macOS Full Screen app Spaces), accepting clicks on the very first tap.
pub fn show_hud_popup(app: &AppHandle, expanded: bool) {
    let height_logical = if expanded { 508.0 } else { 276.0 };
    show_hud_popup_with_height(app, height_logical, String::new());
}

pub fn show_hud_popup_with_height(app: &AppHandle, height_logical: f64, session_id: String) {
    dispatch_window_op(app, move |app_handle| {
        if crate::idle_and_dnd::is_session_locked() {
            crate::recover_failed_popup_presentation(&app_handle, &session_id);
            return;
        }
        if let Some(ov) = app_handle.get_webview_window(OVERLAY_WINDOW_LABEL) {
            let _ = ov.close();
        }
        let width_logical = 392.0;
        let session_cell = bind_popup_window_session(&app_handle, HUD_WINDOW_LABEL, &session_id);

        let win = if let Some(existing) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            existing
        } else {
            #[allow(unused_mut)]
            let mut builder = WebviewWindowBuilder::new(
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
            .focusable(true)
            .focused(false)
            .visible(false)
            .shadow(false);

            #[cfg(target_os = "macos")]
            {
                builder = builder.accept_first_mouse(true);
            }
            #[cfg(target_os = "windows")]
            {
                builder = builder.additional_browser_args(WINDOWS_WEBVIEW_BROWSER_ARGS);
            }

            match builder.build() {
                Ok(w) => {
                    attach_popup_destroy_recovery_hook(app_handle.clone(), &w, session_cell);
                    w
                }
                Err(err) => {
                    eprintln!("[DeskPulse] failed to build reminder HUD window: {err}");
                    crate::recover_failed_popup_presentation(&app_handle, &session_id);
                    return;
                }
            }
        };

        let app_for_ui = app_handle.clone();
        run_on_ui_thread_sync(&app_handle, move || {
            configure_non_activating_topmost(&win);
            position_hud_on_active_monitor(&app_for_ui, &win, width_logical, height_logical);
            show_window_without_stealing_focus(&win);
            let _ = app_for_ui.emit_to(HUD_WINDOW_LABEL, "hud-payload-updated", ());
        });
    });
}

pub fn resize_hud_popup(app: &AppHandle, width_logical: f64, height_logical: f64) {
    dispatch_window_op(app, move |app_handle| {
        let has_active_popup = app_handle
            .try_state::<crate::SharedState>()
            .and_then(|st| st.lock().ok().map(|g| g.active_popup.is_some()))
            .unwrap_or(true);
        if !has_active_popup {
            return;
        }
        if let Some(win) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            let app_for_ui = app_handle.clone();
            run_on_ui_thread_sync(&app_handle, move || {
                configure_non_activating_topmost(&win);
                position_hud_on_monitor(&app_for_ui, &win, width_logical, height_logical, true);
                show_window_without_stealing_focus(&win);
            });
        }
    });
}

pub fn hide_hud_popup(app: &AppHandle) {
    dispatch_window_op(app, |app_handle| {
        let app_for_ui = app_handle.clone();
        run_on_ui_thread_sync(&app_handle, move || {
            if let Some(win) = app_for_ui.get_webview_window(HUD_WINDOW_LABEL) {
                let _ = app_for_ui.emit_to(HUD_WINDOW_LABEL, "hud-dismissed", ());
                #[cfg(target_os = "macos")]
                {
                    macos_panel::order_out_window(&win);
                }
                #[cfg(not(target_os = "macos"))]
                {
                    // Close the HUD WebView2 on Windows when dismissed so an occluded hidden renderer
                    // never suspends/stalls future popups and idle tray RAM drops to ~8 MB.
                    let _ = win.close();
                }
            }
            if let Some(ov) = app_for_ui.get_webview_window(OVERLAY_WINDOW_LABEL) {
                let _ = ov.close();
            }
        });
    });
}

/// Shows the immersive screen blur break overlay.
pub fn show_break_overlay(app: &AppHandle, session_id: String) {
    dispatch_window_op(app, move |app_handle| {
        if crate::idle_and_dnd::is_session_locked() {
            crate::recover_failed_popup_presentation(&app_handle, &session_id);
            return;
        }
        if let Some(hud) = app_handle.get_webview_window(HUD_WINDOW_LABEL) {
            let app_for_hud = app_handle.clone();
            run_on_ui_thread_sync(&app_handle, move || {
                let _ = app_for_hud.emit_to(HUD_WINDOW_LABEL, "hud-dismissed", ());
                #[cfg(target_os = "macos")]
                {
                    macos_panel::order_out_window(&hud);
                }
                #[cfg(not(target_os = "macos"))]
                {
                    let _ = hud.close();
                }
            });
        }

        let session_cell =
            bind_popup_window_session(&app_handle, OVERLAY_WINDOW_LABEL, &session_id);

        if let Some(existing) = app_handle.get_webview_window(OVERLAY_WINDOW_LABEL) {
            let app_for_existing = app_handle.clone();
            run_on_ui_thread_sync(&app_handle, move || {
                configure_non_activating_topmost(&existing);
                #[cfg(target_os = "macos")]
                {
                    macos_panel::position_fullscreen_on_active_screen(&existing);
                }
                show_window_without_stealing_focus(&existing);
                let _ = app_for_existing.emit_to(OVERLAY_WINDOW_LABEL, "hud-payload-updated", ());
            });
            return;
        }

        let target_mon = find_active_monitor(&app_handle);
        let (_pos_x, _pos_y, w_phys, h_phys, scale) = if let Some(mon) = target_mon {
            let p = mon.position();
            let s = mon.size();
            (p.x, p.y, s.width, s.height, mon.scale_factor())
        } else {
            (0, 0, 1440, 900, 1.0)
        };

        #[allow(unused_mut)]
        let mut builder = WebviewWindowBuilder::new(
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
        .focusable(true)
        .focused(false)
        .visible(false);

        #[cfg(target_os = "macos")]
        {
            builder = builder.accept_first_mouse(true);
        }
        #[cfg(target_os = "windows")]
        {
            builder = builder.additional_browser_args(WINDOWS_WEBVIEW_BROWSER_ARGS);
        }

        match builder.build() {
            Ok(win) => {
                attach_popup_destroy_recovery_hook(app_handle.clone(), &win, session_cell);
                run_on_ui_thread_sync(&app_handle, move || {
                    configure_non_activating_topmost(&win);
                    #[cfg(target_os = "macos")]
                    {
                        macos_panel::position_fullscreen_on_active_screen(&win);
                    }
                    #[cfg(not(target_os = "macos"))]
                    {
                        let _ = win.set_position(PhysicalPosition::new(_pos_x, _pos_y));
                        let _ = win.set_size(PhysicalSize::new(w_phys, h_phys));
                    }
                    show_window_without_stealing_focus(&win);
                });
            }
            Err(err) => {
                eprintln!("[DeskPulse] failed to build break overlay window: {err}");
                crate::recover_failed_popup_presentation(&app_handle, &session_id);
            }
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
    position_hud_on_monitor(app, win, width_logical, height_logical, false);
}

fn position_hud_on_monitor(
    app: &AppHandle,
    win: &WebviewWindow,
    width_logical: f64,
    height_logical: f64,
    prefer_current_window_screen: bool,
) {
    #[cfg(target_os = "macos")]
    {
        let _ = app;
        macos_panel::position_hud_on_screen(
            win,
            width_logical,
            height_logical,
            prefer_current_window_screen,
        );
    }

    #[cfg(not(target_os = "macos"))]
    {
        let current_mon = if prefer_current_window_screen && win.is_visible().unwrap_or(false) {
            win.current_monitor().ok().flatten()
        } else {
            None
        };
        let Some(mon) = current_mon.or_else(|| find_active_monitor(app)) else {
            return;
        };
        let scale = mon.scale_factor();
        let work = mon.work_area();
        let w_phys = (width_logical * scale).round() as u32;
        let h_phys = (height_logical * scale).round() as u32;
        let margin = (18.0 * scale).round() as i32;

        let x = work.position.x + (work.size.width as i32) - (w_phys as i32) - margin;
        let y = work.position.y + (work.size.height as i32) - (h_phys as i32) - margin;

        let _ = win.set_size(PhysicalSize::new(w_phys, h_phys));
        let _ = win.set_position(PhysicalPosition::new(x, y));
    }
}

fn configure_non_activating_topmost(win: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        macos_panel::promote_and_configure_panel(win);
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
        macos_panel::show_panel_without_activating_app(win);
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

#[cfg(target_os = "macos")]
mod macos_panel {
    use objc2::encode::{Encode, Encoding, RefEncode};
    use objc2::ffi::{
        class_addIvar, class_addMethod, class_getInstanceSize, objc_allocateClassPair,
        objc_registerClassPair, object_getClass, object_setClass,
    };
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject, Bool, Imp, Sel};
    use objc2::sel;
    use std::ffi::CStr;
    use std::sync::OnceLock;
    use tauri::WebviewWindow;

    #[repr(C)]
    #[derive(Clone, Copy, Debug)]
    pub struct CGPoint {
        pub x: f64,
        pub y: f64,
    }

    unsafe impl Encode for CGPoint {
        const ENCODING: Encoding = Encoding::Struct("CGPoint", &[f64::ENCODING, f64::ENCODING]);
    }
    unsafe impl RefEncode for CGPoint {
        const ENCODING_REF: Encoding = Encoding::Pointer(&Self::ENCODING);
    }

    #[repr(C)]
    #[derive(Clone, Copy, Debug)]
    pub struct CGSize {
        pub width: f64,
        pub height: f64,
    }

    unsafe impl Encode for CGSize {
        const ENCODING: Encoding = Encoding::Struct("CGSize", &[f64::ENCODING, f64::ENCODING]);
    }
    unsafe impl RefEncode for CGSize {
        const ENCODING_REF: Encoding = Encoding::Pointer(&Self::ENCODING);
    }

    #[repr(C)]
    #[derive(Clone, Copy, Debug)]
    pub struct CGRect {
        pub origin: CGPoint,
        pub size: CGSize,
    }

    unsafe impl Encode for CGRect {
        const ENCODING: Encoding =
            Encoding::Struct("CGRect", &[CGPoint::ENCODING, CGSize::ENCODING]);
    }
    unsafe impl RefEncode for CGRect {
        const ENCODING_REF: Encoding = Encoding::Pointer(&Self::ENCODING);
    }

    extern "C" fn panel_can_become_key(_this: *mut AnyObject, _cmd: Sel) -> Bool {
        Bool::YES
    }

    extern "C" fn panel_can_become_main(_this: *mut AnyObject, _cmd: Sel) -> Bool {
        Bool::NO
    }

    static FLOATING_PANEL_CLASS: OnceLock<usize> = OnceLock::new();

    unsafe fn ensure_floating_panel_class(orig_cls: *const AnyClass) -> *const AnyClass {
        let ptr_val = *FLOATING_PANEL_CLASS.get_or_init(|| {
            let Some(ns_panel_cls) = AnyClass::get(c"NSPanel") else {
                return 0;
            };
            let base_ptr = ns_panel_cls as *const AnyClass;
            let class_name = c"DeskPulseFloatingPanel";
            if let Some(existing) = AnyClass::get(class_name) {
                return existing as *const AnyClass as usize;
            }

            let pair = objc_allocateClassPair(base_ptr, class_name.as_ptr(), 0);
            if pair.is_null() {
                return 0;
            }

            // Preserve TaoWindow's trailing ivar allocation size so any TaoWindow ivar reads stay in-bounds.
            let orig_size = class_getInstanceSize(orig_cls);
            let panel_size = class_getInstanceSize(base_ptr);
            if orig_size > panel_size {
                let extra = orig_size - panel_size;
                let ivar_name = c"_tao_ivars_pad";
                let ivar_types = c"{?=}";
                let _ = class_addIvar(pair, ivar_name.as_ptr(), extra, 3, ivar_types.as_ptr());
            }

            let bool_method_types =
                CStr::from_bytes_with_nul(b"c@:\0").expect("valid ObjC method encoding");

            let key_imp: Imp = std::mem::transmute(
                panel_can_become_key as extern "C" fn(*mut AnyObject, Sel) -> Bool,
            );
            let main_imp: Imp = std::mem::transmute(
                panel_can_become_main as extern "C" fn(*mut AnyObject, Sel) -> Bool,
            );

            let _ = class_addMethod(
                pair,
                sel!(canBecomeKeyWindow),
                key_imp,
                bool_method_types.as_ptr(),
            );
            let _ = class_addMethod(
                pair,
                sel!(canBecomeMainWindow),
                main_imp,
                bool_method_types.as_ptr(),
            );

            objc_registerClassPair(pair);
            pair as *const AnyClass as usize
        });

        ptr_val as *const AnyClass
    }

    /// Promotes a Tauri `TaoWindow` (`NSWindow`) to a true non-activating `NSPanel` so macOS WindowServer
    /// renders it directly inside active Full Screen Spaces (even when Dashboard is open) and delivers
    /// mouse clicks immediately without stealing focus from the user's active application.
    pub fn promote_and_configure_panel(win: &WebviewWindow) {
        let Ok(ns_win_ptr) = win.ns_window() else {
            return;
        };
        let ns_win = ns_win_ptr as *mut AnyObject;
        if ns_win.is_null() {
            return;
        }

        unsafe {
            let cur_cls = object_getClass(ns_win);
            if !cur_cls.is_null() {
                let panel_cls = ensure_floating_panel_class(cur_cls);
                if !panel_cls.is_null() && cur_cls != panel_cls {
                    let _ = object_setClass(ns_win, panel_cls);
                }
            }

            // NSWindowStyleMaskBorderless (0) | NSWindowStyleMaskNonActivatingPanel (1 << 7)
            let non_activating_style: usize = 1 << 7;
            let _: () = msg_send![ns_win, setStyleMask: non_activating_style];
            let _: () = msg_send![ns_win, setFloatingPanel: Bool::YES];
            // Keep keyboard focus in the user's active editor; buttons still respond on first click
            // via `WryWebView`'s `acceptsFirstMouse: YES`.
            let _: () = msg_send![ns_win, setBecomesKeyOnlyIfNeeded: Bool::YES];
            let _: () = msg_send![ns_win, setHidesOnDeactivate: Bool::NO];
            let _: () = msg_send![ns_win, setWorksWhenModal: Bool::YES];
            let _: () = msg_send![ns_win, setIgnoresMouseEvents: Bool::NO];
            let _: () = msg_send![ns_win, setAcceptsMouseMovedEvents: Bool::YES];

            // CanJoinAllSpaces (1 << 0) | IgnoresCycle (1 << 6) | FullScreenAuxiliary (1 << 8)
            // Note: Stationary (1 << 4) is intentionally omitted so Mission Control never pins
            // an unclickable ghost over the top Spaces bar.
            let behavior: usize = (1 << 0) | (1 << 6) | (1 << 8);
            let _: () = msg_send![ns_win, setCollectionBehavior: behavior];

            // NSPopUpMenuWindowLevel = 101 (sits cleanly above Full Screen windows and menu bars)
            let popup_level: isize = 101;
            let _: () = msg_send![ns_win, setLevel: popup_level];
        }
    }

    /// Finds the `NSScreen` containing the mouse cursor (or active keyboard focus `[NSScreen mainScreen]`),
    /// returning `(full_frame, visible_frame)` in native Cocoa global logical points.
    unsafe fn active_screen_frames() -> Option<(CGRect, CGRect)> {
        let ns_event_cls = AnyClass::get(c"NSEvent")?;
        let ns_screen_cls = AnyClass::get(c"NSScreen")?;

        let mouse: CGPoint = msg_send![ns_event_cls, mouseLocation];
        let screens: *mut AnyObject = msg_send![ns_screen_cls, screens];

        let mut chosen_screen: *mut AnyObject = std::ptr::null_mut();

        if !screens.is_null() {
            let count: usize = msg_send![screens, count];
            for idx in 0..count {
                let scr: *mut AnyObject = msg_send![screens, objectAtIndex: idx];
                if scr.is_null() {
                    continue;
                }
                let f: CGRect = msg_send![scr, frame];
                if mouse.x >= f.origin.x
                    && mouse.x <= f.origin.x + f.size.width
                    && mouse.y >= f.origin.y
                    && mouse.y <= f.origin.y + f.size.height
                {
                    chosen_screen = scr;
                    break;
                }
            }

            if chosen_screen.is_null() {
                let main_scr: *mut AnyObject = msg_send![ns_screen_cls, mainScreen];
                if !main_scr.is_null() {
                    chosen_screen = main_scr;
                } else if count > 0 {
                    chosen_screen = msg_send![screens, objectAtIndex: 0usize];
                }
            }
        }

        if chosen_screen.is_null() {
            return None;
        }

        let full: CGRect = msg_send![chosen_screen, frame];
        let vis: CGRect = msg_send![chosen_screen, visibleFrame];
        Some((full, vis))
    }

    /// Positions the HUD popup at the top-right corner of its current visible `NSScreen` (when
    /// `prefer_current_window_screen` is `true` and the panel is already visible) or the active
    /// `NSScreen` containing the mouse cursor, in direct Cocoa logical points, bypassing `tao`'s
    /// cross-monitor `backingScaleFactor` division bug on mixed Retina + 1x displays.
    pub fn position_hud_on_screen(
        win: &WebviewWindow,
        width_logical: f64,
        height_logical: f64,
        prefer_current_window_screen: bool,
    ) {
        let Ok(ns_win_ptr) = win.ns_window() else {
            return;
        };
        let ns_win = ns_win_ptr as *mut AnyObject;
        if ns_win.is_null() {
            return;
        }

        unsafe {
            let current_frames = if prefer_current_window_screen {
                let is_vis: Bool = msg_send![ns_win, isVisible];
                if is_vis.as_bool() {
                    let cur_scr: *mut AnyObject = msg_send![ns_win, screen];
                    if !cur_scr.is_null() {
                        let full: CGRect = msg_send![cur_scr, frame];
                        let vis: CGRect = msg_send![cur_scr, visibleFrame];
                        Some((full, vis))
                    } else {
                        None
                    }
                } else {
                    None
                }
            } else {
                None
            };

            let Some((full, vis)) = current_frames.or_else(|| active_screen_frames()) else {
                return;
            };

            // In Full Screen Spaces `visibleFrame.maxY` can equal `frame.maxY`; reserve 38pt from top bezel/notch.
            let safe_top = (vis.origin.y + vis.size.height).min(full.origin.y + full.size.height - 38.0);
            let safe_right = vis.origin.x + vis.size.width;

            let x = safe_right - width_logical - 16.0;
            let y = (safe_top - height_logical - 10.0).max(vis.origin.y + 12.0);

            let target_rect = CGRect {
                origin: CGPoint { x, y },
                size: CGSize {
                    width: width_logical,
                    height: height_logical,
                },
            };
            let _: () = msg_send![ns_win, setFrame: target_rect, display: Bool::YES];
        }
    }

    pub fn position_fullscreen_on_active_screen(win: &WebviewWindow) {
        let Ok(ns_win_ptr) = win.ns_window() else {
            return;
        };
        let ns_win = ns_win_ptr as *mut AnyObject;
        if ns_win.is_null() {
            return;
        }
        unsafe {
            if let Some((full, _)) = active_screen_frames() {
                let _: () = msg_send![ns_win, setFrame: full, display: Bool::YES];
            }
        }
    }

    pub fn show_panel_without_activating_app(win: &WebviewWindow) {
        let Ok(ns_win_ptr) = win.ns_window() else {
            let _ = win.show();
            return;
        };
        let ns_win = ns_win_ptr as *mut AnyObject;
        if ns_win.is_null() {
            let _ = win.show();
            return;
        }

        unsafe {
            // Ensure contentView and embedded WKWebView are unhidden and first-responder ready
            let content_view: *mut AnyObject = msg_send![ns_win, contentView];
            if !content_view.is_null() {
                let _: () = msg_send![content_view, setHidden: Bool::NO];
                let subviews: *mut AnyObject = msg_send![content_view, subviews];
                if !subviews.is_null() {
                    let count: usize = msg_send![subviews, count];
                    for idx in 0..count {
                        let sub: *mut AnyObject = msg_send![subviews, objectAtIndex: idx];
                        if !sub.is_null() {
                            let _: () = msg_send![sub, setHidden: Bool::NO];
                            let _: Bool = msg_send![ns_win, makeFirstResponder: sub];
                        }
                    }
                }
            }

            // Never call `makeKeyAndOrderFront:` on automatic reminder display so we never steal
            // keyboard key-window focus while the user is typing. `orderFrontRegardless` +
            // `acceptsFirstMouse: YES` keeps typing uninterrupted while allowing first-click taps.
            let _: () = msg_send![ns_win, orderFrontRegardless];
        }
    }

    pub fn order_out_window(win: &WebviewWindow) {
        let Ok(ns_win_ptr) = win.ns_window() else {
            let _ = win.hide();
            return;
        };
        let ns_win = ns_win_ptr as *mut AnyObject;
        if ns_win.is_null() {
            let _ = win.hide();
            return;
        }
        unsafe {
            let sender: Option<&AnyObject> = None;
            let _: () = msg_send![ns_win, orderOut: sender];
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tauri_conf_main_window_matches_canonical_windows_webview_browser_args() {
        let raw = include_str!("../tauri.conf.json");
        let parsed: serde_json::Value =
            serde_json::from_str(raw).expect("tauri.conf.json must be valid JSON");
        let windows = parsed
            .get("app")
            .and_then(|a| a.get("windows"))
            .and_then(|w| w.as_array())
            .expect("tauri.conf.json must define app.windows");
        assert!(
            !windows.is_empty(),
            "app.windows must include main dashboard"
        );

        for win_cfg in windows {
            let label = win_cfg
                .get("label")
                .and_then(|v| v.as_str())
                .unwrap_or("<unnamed>");
            if label == MAIN_WINDOW_LABEL {
                assert_eq!(
                    win_cfg.get("create").and_then(|v| v.as_bool()),
                    Some(false),
                    "main window must set create=false so SharedState is registered before WebView2 boots"
                );
                assert_eq!(
                    win_cfg.get("backgroundColor").and_then(|v| v.as_str()),
                    Some("#F5F5F2"),
                    "main window must set Warm Stone #F5F5F2 native backgroundColor to prevent white flash"
                );
            }
            let args = win_cfg
                .get("additionalBrowserArgs")
                .and_then(|v| v.as_str());
            assert_eq!(
                args,
                Some(WINDOWS_WEBVIEW_BROWSER_ARGS),
                "window `{label}` in tauri.conf.json must declare identical additionalBrowserArgs \
                 as dynamic HUD/Overlay/Main builders to prevent WebView2 0x8007139F ERROR_INVALID_STATE"
            );
        }

        assert!(
            WINDOWS_WEBVIEW_BROWSER_ARGS
                .contains("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection"),
            "must preserve wry default WebView2 disable-features flags"
        );
        assert!(
            WINDOWS_WEBVIEW_BROWSER_ARGS.contains("--autoplay-policy=no-user-gesture-required"),
            "must include autoplay policy for custom training media & guided cues"
        );
        assert!(
            WINDOWS_WEBVIEW_BROWSER_ARGS.contains("--no-proxy-server"),
            "must bypass WinHTTP WPAD / system proxy stalls for local tauri.localhost & ipc.localhost"
        );

        let nsis = parsed
            .get("bundle")
            .and_then(|b| b.get("windows"))
            .and_then(|w| w.get("nsis"))
            .expect("tauri.conf.json must configure bundle.windows.nsis");
        assert_eq!(
            nsis.get("installerIcon").and_then(|v| v.as_str()),
            Some("icons/icon.ico"),
            "NSIS setup.exe must use DeskPulse icon.ico instead of default NSIS globe icon"
        );
        assert_eq!(
            nsis.get("uninstallerIcon").and_then(|v| v.as_str()),
            Some("icons/icon.ico"),
            "NSIS uninstaller must match installerIcon"
        );

        let ico_bytes = include_bytes!("../icons/icon.ico");
        assert!(ico_bytes.len() > 22, "icon.ico header must be valid");
        let count = u16::from_le_bytes([ico_bytes[4], ico_bytes[5]]) as usize;
        assert!(count >= 6, "icon.ico must include multi-size frames");
        for i in 0..count {
            let entry = &ico_bytes[6 + i * 16..6 + (i + 1) * 16];
            let w = if entry[0] == 0 { 256usize } else { entry[0] as usize };
            let planes = u16::from_le_bytes([entry[4], entry[5]]);
            let bpp = u16::from_le_bytes([entry[6], entry[7]]);
            let offset = u32::from_le_bytes([entry[12], entry[13], entry[14], entry[15]]) as usize;
            assert_eq!(planes, 1, "icon.ico frame {w}px must set planes=1 for NSIS/Win32");
            assert_eq!(bpp, 32, "icon.ico frame {w}px must be 32-bit RGBA/BGRA");
            if w < 256 {
                let bih_size = u32::from_le_bytes([
                    ico_bytes[offset],
                    ico_bytes[offset + 1],
                    ico_bytes[offset + 2],
                    ico_bytes[offset + 3],
                ]);
                assert_eq!(
                    bih_size, 40,
                    "icon.ico sub-256px frame ({w}px) must be a Win32 BITMAPINFOHEADER DIB"
                );
            }
        }
    }
}
