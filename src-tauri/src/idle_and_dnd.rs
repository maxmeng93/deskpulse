//! Zero-permission system idle duration and fullscreen DND detection
//! across macOS and Windows.

#[cfg(target_os = "macos")]
#[repr(C)]
#[derive(Clone, Copy, Debug)]
struct CGPointFfi {
    x: f64,
    y: f64,
}

#[cfg(target_os = "macos")]
#[repr(C)]
#[derive(Clone, Copy, Debug)]
struct CGSizeFfi {
    width: f64,
    height: f64,
}

#[cfg(target_os = "macos")]
#[repr(C)]
#[derive(Clone, Copy, Debug)]
struct CGRectFfi {
    origin: CGPointFfi,
    size: CGSizeFfi,
}

#[cfg(target_os = "macos")]
#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceSecondsSinceLastEventType(state_id: i32, event_type: u32) -> f64;
    fn CGMainDisplayID() -> u32;
    fn CGDisplayIsCaptured(display: u32) -> i32;
    fn CGDisplayIsAsleep(display: u32) -> i32;
    fn CGWindowLevelForKey(key: i32) -> i32;
    fn CGGetActiveDisplayList(
        max_displays: u32,
        active_displays: *mut u32,
        display_count: *mut u32,
    ) -> i32;
    fn CGDisplayBounds(display: u32) -> CGRectFfi;
    fn CGWindowListCopyWindowInfo(option: u32, relative_to_window: u32) -> *const std::ffi::c_void;
    fn CGSessionCopyCurrentDictionary() -> *const std::ffi::c_void;
}

#[cfg(target_os = "macos")]
#[link(name = "CoreFoundation", kind = "framework")]
extern "C" {
    fn CFRelease(cf: *const std::ffi::c_void);
}

#[cfg(target_os = "macos")]
#[link(name = "IOKit", kind = "framework")]
extern "C" {
    fn IOPMCopyAssertionsStatus(assertions_status: *mut *const std::ffi::c_void) -> i32;
}

/// Returns how many seconds have elapsed since the user last touched mouse/keyboard/trackpad.
/// Does NOT require Accessibility or Input Monitoring permissions on macOS or Windows.
pub fn get_system_idle_secs() -> u64 {
    #[cfg(target_os = "macos")]
    {
        // state_id 0 = kCGEventSourceStateCombinedSessionState
        // event_type u32::MAX = kCGAnyInputEventType
        let secs = unsafe { CGEventSourceSecondsSinceLastEventType(0, u32::MAX) };
        if secs.is_finite() && secs >= 0.0 {
            return secs as u64;
        }
        0
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::System::SystemInformation::GetTickCount;
        use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};

        let mut lii = LASTINPUTINFO {
            cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32,
            dwTime: 0,
        };
        let ok = unsafe { GetLastInputInfo(&mut lii) };
        if ok != 0 {
            let now = unsafe { GetTickCount() };
            let elapsed_ms = now.wrapping_sub(lii.dwTime);
            return (elapsed_ms / 1000) as u64;
        }
        0
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        0
    }
}

/// Pure geometric helper checking whether a window covers an entire display including the menu-bar region
/// (true Full Screen Spaces on non-notch displays, slideshows, fullscreen video players, and borderless/fullscreen games).
pub fn window_bounds_covers_display(
    win_x: f64,
    win_y: f64,
    win_w: f64,
    win_h: f64,
    disp_x: f64,
    disp_y: f64,
    disp_w: f64,
    disp_h: f64,
) -> bool {
    if disp_w <= 0.0 || disp_h <= 0.0 {
        return false;
    }
    (win_x - disp_x).abs() <= 2.0
        && (win_y - disp_y).abs() <= 2.0
        && win_w >= disp_w - 2.0
        && win_h >= disp_h - 2.0
}

/// Detects macOS Full Screen Spaces on Apple Silicon Notch MacBooks where the hardware camera housing
/// reserves the top ~18..54pt (`win_y = disp_y + notch_inset`, `win_y + win_h = disp_y + disp_h`).
///
/// Requires positive Full Screen Space evidence — either AppKit's `NSTitlebarFullScreenWindow`
/// companion owned by the frontmost process (`has_fullscreen_titlebar_companion`) or WindowManager's
/// dedicated Full Screen Space backdrop without a Desktop Space icon layer (`has_fullscreen_space_backdrop`).
/// Menu-bar absence alone is intentionally NOT accepted so an ordinary maximized desktop window on a
/// notched MacBook with both Menu Bar and Dock set to auto-hide never suppresses reminders.
#[allow(clippy::too_many_arguments)]
pub fn window_bounds_covers_notch_fullscreen_space(
    win_x: f64,
    win_y: f64,
    win_w: f64,
    win_h: f64,
    disp_x: f64,
    disp_y: f64,
    disp_w: f64,
    disp_h: f64,
    has_fullscreen_titlebar_companion: bool,
    has_fullscreen_space_backdrop: bool,
) -> bool {
    if disp_w <= 0.0 || disp_h <= 0.0 {
        return false;
    }
    let spans_full_width = (win_x - disp_x).abs() <= 2.0 && win_w >= disp_w - 2.0;
    let touches_bottom = (win_y + win_h) >= (disp_y + disp_h - 2.0);
    let top_offset = win_y - disp_y;
    let sits_below_notch_bar = (18.0..=54.0).contains(&top_offset);

    spans_full_width
        && touches_bottom
        && sits_below_notch_bar
        && (has_fullscreen_titlebar_companion || has_fullscreen_space_backdrop)
}

pub fn is_windows_desktop_shell_class(class_name: &str) -> bool {
    matches!(
        class_name,
        "Progman"
            | "WorkerW"
            | "Shell_TrayWnd"
            | "Shell_SecondaryTrayWnd"
            | "Windows.UI.Core.CoreWindow"
            | "XamlExplorerHostIslandWindow"
            | "TopLevelWindowForOverflowXamlIsland"
            | "Xaml_WindowedPopupClass"
            | "Shell_InputSwitchTopLevelWindow"
            | "MultitaskingViewFrame"
            | "ForegroundStaging"
    )
}

/// Pure Win32 geometry & style helper distinguishing true fullscreen windows (HTML5 video fullscreen,
/// F11 browser, media players, PowerPoint slideshows, borderless/exclusive fullscreen games) from
/// ordinary maximized desktop windows (including when Windows Taskbar is set to auto-hide or on a
/// secondary monitor without a taskbar, where `WS_MAXIMIZE` outer bounds `(-8, -8, W+8, H+8)` cover `rcMonitor`).
#[allow(clippy::too_many_arguments)]
pub fn is_windows_window_truly_fullscreen(
    win_left: i32,
    win_top: i32,
    win_right: i32,
    win_bottom: i32,
    client_left: i32,
    client_top: i32,
    client_right: i32,
    client_bottom: i32,
    mon_left: i32,
    mon_top: i32,
    mon_right: i32,
    mon_bottom: i32,
    has_caption: bool,
    is_maximized: bool,
) -> bool {
    if mon_right <= mon_left || mon_bottom <= mon_top {
        return false;
    }
    // Ordinary maximized desktop windows keep WS_CAPTION + WS_MAXIMIZE (`IsZoomed != 0`);
    // never classify them as fullscreen DND even when the taskbar is auto-hidden or on a secondary display.
    if is_maximized && has_caption {
        return false;
    }
    let outer_covers = win_left <= mon_left + 2
        && win_top <= mon_top + 2
        && win_right >= mon_right - 2
        && win_bottom >= mon_bottom - 2;
    let client_covers = client_left <= mon_left + 2
        && client_top <= mon_top + 2
        && client_right >= mon_right - 2
        && client_bottom >= mon_bottom - 2;
    if !outer_covers || !client_covers {
        return false;
    }
    if has_caption {
        // A captioned, non-maximized window only counts as fullscreen if its titlebar frame is
        // intentionally shifted off-screen above the monitor top edge (legacy borderless trick).
        win_top <= mon_top - 16
    } else {
        true
    }
}

/// Returns monotonic seconds the OS has been actively awake (excluding sleep/hibernation) when supported.
/// Used to distinguish genuine system sleep/wake from background thread or timer stalls on Windows.
pub fn get_unbiased_awake_secs() -> Option<u64> {
    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::System::WindowsProgramming::QueryUnbiasedInterruptTime;
        let mut ticks_100ns: u64 = 0;
        let ok = unsafe { QueryUnbiasedInterruptTime(&mut ticks_100ns) };
        if ok != 0 {
            return Some(ticks_100ns / 10_000_000);
        }
        None
    }

    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

/// Checks whether active media playback or a video call (e.g. watching a windowed TV show in Chrome/Edge/VLC
/// or attending a Zoom/Teams meeting without touching mouse/keyboard) is holding an OS display wake request
/// (`ES_DISPLAY_REQUIRED` on Windows, `PreventUserIdleDisplaySleep` on macOS).
///
/// Prevents Pro `smart_idle_reset` from mistakenly assuming the user walked away after 5 minutes of
/// hands-free video viewing and resetting sedentary/eye-rest reminders back to full duration.
pub fn is_media_keeping_display_awake() -> bool {
    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::System::Power::{
            CallNtPowerInformation, SystemExecutionState, ES_DISPLAY_REQUIRED,
        };
        let mut exec_state: u32 = 0;
        let status = unsafe {
            CallNtPowerInformation(
                SystemExecutionState,
                std::ptr::null(),
                0,
                &mut exec_state as *mut u32 as *mut core::ffi::c_void,
                std::mem::size_of::<u32>() as u32,
            )
        };
        status == 0 && (exec_state & ES_DISPLAY_REQUIRED) != 0
    }

    #[cfg(target_os = "macos")]
    {
        use objc2::msg_send;
        use objc2::rc::autoreleasepool;
        use objc2::runtime::{AnyClass, AnyObject};

        autoreleasepool(|_| unsafe {
            let mut status_cf: *const std::ffi::c_void = std::ptr::null();
            if IOPMCopyAssertionsStatus(&mut status_cf) != 0 || status_cf.is_null() {
                return false;
            }
            let Some(ns_str_cls) = AnyClass::get(c"NSString") else {
                CFRelease(status_cf);
                return false;
            };
            let key: *mut AnyObject = msg_send![
                ns_str_cls,
                stringWithUTF8String: c"PreventUserIdleDisplaySleep".as_ptr()
            ];
            let dict = status_cf as *const AnyObject;
            let val: *const AnyObject = msg_send![dict, objectForKey: key];
            let active = if !val.is_null() {
                let n: i32 = msg_send![val, intValue];
                n != 0
            } else {
                false
            };
            CFRelease(status_cf);
            active
        })
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        false
    }
}

/// Opts the background tray daemon out of Windows 11 EcoQoS execution-speed & timer-resolution
/// power throttling when all WebView windows are closed to the system tray.
pub fn disable_windows_background_power_throttling() {
    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::System::Threading::{
            GetCurrentProcess, ProcessPowerThrottling, SetProcessInformation,
            PROCESS_POWER_THROTTLING_CURRENT_VERSION, PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
            PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION, PROCESS_POWER_THROTTLING_STATE,
        };

        let mask =
            PROCESS_POWER_THROTTLING_EXECUTION_SPEED | PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION;
        let state = PROCESS_POWER_THROTTLING_STATE {
            Version: PROCESS_POWER_THROTTLING_CURRENT_VERSION,
            ControlMask: mask,
            StateMask: 0,
        };
        unsafe {
            let _ = SetProcessInformation(
                GetCurrentProcess(),
                ProcessPowerThrottling,
                &state as *const PROCESS_POWER_THROTTLING_STATE as *const core::ffi::c_void,
                std::mem::size_of::<PROCESS_POWER_THROTTLING_STATE>() as u32,
            );
        }
    }
}

#[cfg(target_os = "macos")]
fn is_macos_frontmost_fullscreen() -> bool {
    use objc2::msg_send;
    use objc2::rc::autoreleasepool;
    use objc2::runtime::{AnyClass, AnyObject};
    use std::ffi::CStr;

    // CoreGraphics CGWindowLevelKey constants (<CoreGraphics/CGWindowLevel.h>)
    const K_CG_DESKTOP_WINDOW_LEVEL_KEY: i32 = 2;
    const K_CG_DESKTOP_ICON_WINDOW_LEVEL_KEY: i32 = 18;

    autoreleasepool(|_| unsafe {
        // 1. Check exclusive display capture across active displays (classic fullscreen games)
        let mut displays = [0u32; 16];
        let mut disp_count: u32 = 0;
        if CGGetActiveDisplayList(16, displays.as_mut_ptr(), &mut disp_count) != 0
            || disp_count == 0
        {
            let main_id = CGMainDisplayID();
            return CGDisplayIsCaptured(main_id) != 0;
        }

        let active_slice = &displays[..(disp_count.min(16) as usize)];
        for &did in active_slice {
            if CGDisplayIsCaptured(did) != 0 {
                return true;
            }
        }

        // 2. Identify the frontmost active application PID (ignoring DeskPulse & desktop shells)
        let Some(ws_cls) = AnyClass::get(c"NSWorkspace") else {
            return false;
        };
        let workspace: *mut AnyObject = msg_send![ws_cls, sharedWorkspace];
        if workspace.is_null() {
            return false;
        }
        let front_app: *mut AnyObject = msg_send![workspace, frontmostApplication];
        if front_app.is_null() {
            return false;
        }
        let front_pid: i32 = msg_send![front_app, processIdentifier];
        if front_pid <= 0 || (front_pid as u32) == std::process::id() {
            return false;
        }

        let bundle_id_obj: *const AnyObject = msg_send![front_app, bundleIdentifier];
        if !bundle_id_obj.is_null() {
            let utf8: *const std::os::raw::c_char = msg_send![bundle_id_obj, UTF8String];
            if !utf8.is_null() {
                let bid = CStr::from_ptr(utf8).to_string_lossy();
                if matches!(
                    bid.as_ref(),
                    "com.apple.dock" | "com.apple.WindowManager" | "com.apple.loginwindow"
                ) {
                    return false;
                }
            }
        }

        // 3. Inspect on-screen windows including desktop-level Space backdrops so we can positively
        // distinguish a macOS Full Screen Space from an ordinary Desktop Space with auto-hidden chrome.
        // kCGWindowListOptionOnScreenOnly = 1 << 0
        let cf_list = CGWindowListCopyWindowInfo(1 << 0, 0);
        if cf_list.is_null() {
            return false;
        }

        let Some(ns_str_cls) = AnyClass::get(c"NSString") else {
            CFRelease(cf_list);
            return false;
        };
        let mk_ns_str = |cstr: &CStr| -> *mut AnyObject {
            msg_send![ns_str_cls, stringWithUTF8String: cstr.as_ptr()]
        };

        let k_pid = mk_ns_str(c"kCGWindowOwnerPID");
        let k_owner = mk_ns_str(c"kCGWindowOwnerName");
        let k_layer = mk_ns_str(c"kCGWindowLayer");
        let k_alpha = mk_ns_str(c"kCGWindowAlpha");
        let k_bounds = mk_ns_str(c"kCGWindowBounds");
        let k_x = mk_ns_str(c"X");
        let k_y = mk_ns_str(c"Y");
        let k_w = mk_ns_str(c"Width");
        let k_h = mk_ns_str(c"Height");

        let display_rects: Vec<CGRectFfi> =
            active_slice.iter().map(|&d| CGDisplayBounds(d)).collect();

        let fullscreen_backdrop_level =
            CGWindowLevelForKey(K_CG_DESKTOP_WINDOW_LEVEL_KEY).saturating_add(1);
        let desktop_icon_level = CGWindowLevelForKey(K_CG_DESKTOP_ICON_WINDOW_LEVEL_KEY);

        let ns_array = cf_list as *const AnyObject;
        let count: usize = msg_send![ns_array, count];

        let mut raw_fs_backdrop = vec![false; display_rects.len()];
        let mut desktop_icons_present = vec![false; display_rects.len()];
        let mut has_titlebar_companion = vec![false; display_rects.len()];
        let mut front_windows: Vec<(f64, f64, f64, f64)> = Vec::new();

        for idx in 0..count {
            let dict: *const AnyObject = msg_send![ns_array, objectAtIndex: idx];
            if dict.is_null() {
                continue;
            }

            let alpha_num: *const AnyObject = msg_send![dict, objectForKey: k_alpha];
            if !alpha_num.is_null() {
                let alpha: f64 = msg_send![alpha_num, doubleValue];
                if alpha <= 0.01 {
                    continue;
                }
            }

            let layer_num: *const AnyObject = msg_send![dict, objectForKey: k_layer];
            let layer: i32 = if layer_num.is_null() {
                -1
            } else {
                msg_send![layer_num, intValue]
            };

            let bounds_dict: *const AnyObject = msg_send![dict, objectForKey: k_bounds];
            if bounds_dict.is_null() {
                continue;
            }
            let nx: *const AnyObject = msg_send![bounds_dict, objectForKey: k_x];
            let ny: *const AnyObject = msg_send![bounds_dict, objectForKey: k_y];
            let nw: *const AnyObject = msg_send![bounds_dict, objectForKey: k_w];
            let nh: *const AnyObject = msg_send![bounds_dict, objectForKey: k_h];
            if nx.is_null() || ny.is_null() || nw.is_null() || nh.is_null() {
                continue;
            }
            let wx: f64 = msg_send![nx, doubleValue];
            let wy: f64 = msg_send![ny, doubleValue];
            let ww: f64 = msg_send![nw, doubleValue];
            let wh: f64 = msg_send![nh, doubleValue];

            // Track Finder's Desktop Space icon surface (`kCGDesktopIconWindowLevelKey`)
            if layer == desktop_icon_level {
                for (d_idx, d) in display_rects.iter().enumerate() {
                    if window_bounds_covers_display(
                        wx,
                        wy,
                        ww,
                        wh,
                        d.origin.x,
                        d.origin.y,
                        d.size.width,
                        d.size.height,
                    ) {
                        desktop_icons_present[d_idx] = true;
                    }
                }
            }

            // Track WindowManager's Full Screen Space black backdrop (`kCGDesktopWindowLevel + 1`)
            if layer == fullscreen_backdrop_level {
                let owner_obj: *const AnyObject = msg_send![dict, objectForKey: k_owner];
                let is_space_compositor = if !owner_obj.is_null() {
                    let utf8: *const std::os::raw::c_char = msg_send![owner_obj, UTF8String];
                    !utf8.is_null()
                        && matches!(
                            CStr::from_ptr(utf8).to_string_lossy().as_ref(),
                            "WindowManager" | "Window Server"
                        )
                } else {
                    false
                };
                if is_space_compositor {
                    for (d_idx, d) in display_rects.iter().enumerate() {
                        if window_bounds_covers_display(
                            wx,
                            wy,
                            ww,
                            wh,
                            d.origin.x,
                            d.origin.y,
                            d.size.width,
                            d.size.height,
                        ) {
                            raw_fs_backdrop[d_idx] = true;
                        }
                    }
                }
            }

            let pid_num: *const AnyObject = msg_send![dict, objectForKey: k_pid];
            if pid_num.is_null() {
                continue;
            }
            let owner_pid: i32 = msg_send![pid_num, intValue];
            if owner_pid != front_pid {
                continue;
            }

            // Accept layer >= 0 so both normal Full Screen Space windows (layer 0) AND
            // borderless/fullscreen games & standalone media players (layer > 0) are matched.
            if layer < 0 {
                continue;
            }

            // Detect AppKit's NSTitlebarFullScreenWindow companion parked just above disp_y
            for (d_idx, d) in display_rects.iter().enumerate() {
                if (wx - d.origin.x).abs() <= 4.0
                    && ww >= d.size.width - 4.0
                    && wy < d.origin.y
                    && ((wy + wh) - d.origin.y).abs() <= 8.0
                    && (18.0..=80.0).contains(&wh)
                {
                    has_titlebar_companion[d_idx] = true;
                }
            }

            front_windows.push((wx, wy, ww, wh));
        }

        let mut is_full = false;
        'outer: for &(wx, wy, ww, wh) in &front_windows {
            for (d_idx, d) in display_rects.iter().enumerate() {
                let has_fs_space_backdrop = raw_fs_backdrop[d_idx] && !desktop_icons_present[d_idx];
                if window_bounds_covers_display(
                    wx,
                    wy,
                    ww,
                    wh,
                    d.origin.x,
                    d.origin.y,
                    d.size.width,
                    d.size.height,
                ) || window_bounds_covers_notch_fullscreen_space(
                    wx,
                    wy,
                    ww,
                    wh,
                    d.origin.x,
                    d.origin.y,
                    d.size.width,
                    d.size.height,
                    has_titlebar_companion[d_idx],
                    has_fs_space_backdrop,
                ) {
                    is_full = true;
                    break 'outer;
                }
            }
        }

        CFRelease(cf_list);
        is_full
    })
}

/// Checks whether the frontmost application on the user's active screen is in fullscreen state
/// (browser HTML5 fullscreen video, media player fullscreen, macOS Full Screen Space including Notch
/// MacBooks, Keynote/PowerPoint slideshow, or fullscreen / borderless-fullscreen game).
pub fn is_fullscreen_busy() -> bool {
    #[cfg(target_os = "macos")]
    {
        is_macos_frontmost_fullscreen()
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::Foundation::{POINT, RECT};
        use windows_sys::Win32::Graphics::Gdi::{
            ClientToScreen, GetMonitorInfoW, MonitorFromWindow, MONITORINFO,
            MONITOR_DEFAULTTONEAREST,
        };
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            GetClassNameW, GetClientRect, GetDesktopWindow, GetForegroundWindow, GetShellWindow,
            GetWindowLongW, GetWindowRect, GetWindowThreadProcessId, IsIconic, IsWindowVisible,
            IsZoomed, GWL_STYLE, WS_CAPTION,
        };

        unsafe {
            let fg = GetForegroundWindow();
            if fg.is_null() || fg == GetDesktopWindow() || fg == GetShellWindow() {
                return false;
            }
            if IsWindowVisible(fg) == 0 || IsIconic(fg) != 0 {
                return false;
            }

            // Never treat DeskPulse's own windows as another fullscreen app
            let mut owner_pid: u32 = 0;
            GetWindowThreadProcessId(fg, &mut owner_pid);
            if owner_pid == std::process::id() {
                return false;
            }

            // Exclude Windows Explorer desktop wallpaper, taskbar, overflow flyout & XAML shell islands
            let mut class_buf = [0u16; 96];
            let class_len = GetClassNameW(fg, class_buf.as_mut_ptr(), class_buf.len() as i32);
            if class_len > 0 {
                let class_name = String::from_utf16_lossy(&class_buf[..(class_len as usize)]);
                if is_windows_desktop_shell_class(&class_name) {
                    return false;
                }
            }

            let mut rect = RECT {
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
            };
            if GetWindowRect(fg, &mut rect) == 0 {
                return false;
            }

            let mut client_local = RECT {
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
            };
            if GetClientRect(fg, &mut client_local) == 0 {
                return false;
            }
            let mut tl = POINT {
                x: client_local.left,
                y: client_local.top,
            };
            let mut br = POINT {
                x: client_local.right,
                y: client_local.bottom,
            };
            if ClientToScreen(fg, &mut tl) == 0 || ClientToScreen(fg, &mut br) == 0 {
                return false;
            }

            let hmon = MonitorFromWindow(fg, MONITOR_DEFAULTTONEAREST);
            if hmon.is_null() {
                return false;
            }
            let mut mi = MONITORINFO {
                cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                rcMonitor: RECT {
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                },
                rcWork: RECT {
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                },
                dwFlags: 0,
            };
            if GetMonitorInfoW(hmon, &mut mi) == 0 {
                return false;
            }

            let style = GetWindowLongW(fg, GWL_STYLE) as u32;
            let has_caption = (style & WS_CAPTION) == WS_CAPTION;
            let is_maximized = IsZoomed(fg) != 0;

            is_windows_window_truly_fullscreen(
                rect.left,
                rect.top,
                rect.right,
                rect.bottom,
                tl.x,
                tl.y,
                br.x,
                br.y,
                mi.rcMonitor.left,
                mi.rcMonitor.top,
                mi.rcMonitor.right,
                mi.rcMonitor.bottom,
                has_caption,
                is_maximized,
            )
        }
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        false
    }
}

#[cfg(target_os = "macos")]
fn is_macos_session_locked() -> bool {
    use objc2::msg_send;
    use objc2::rc::autoreleasepool;
    use objc2::runtime::{AnyClass, AnyObject, Bool};
    use std::ffi::CStr;

    autoreleasepool(|_| unsafe {
        let Some(ns_str_cls) = AnyClass::get(c"NSString") else {
            return false;
        };
        let mk_ns_str = |cstr: &CStr| -> *mut AnyObject {
            msg_send![ns_str_cls, stringWithUTF8String: cstr.as_ptr()]
        };

        // 1. Query WindowServer session dictionary (detects Lock Screen & Fast User Switching)
        let session_cf = CGSessionCopyCurrentDictionary();
        if !session_cf.is_null() {
            let dict = session_cf as *const AnyObject;
            let k_locked = mk_ns_str(c"CGSSessionScreenIsLocked");
            let k_on_console = mk_ns_str(c"kCGSSessionOnConsoleKey");

            let locked_val: *const AnyObject = msg_send![dict, objectForKey: k_locked];
            if !locked_val.is_null() {
                let is_locked: Bool = msg_send![locked_val, boolValue];
                if is_locked.as_bool() {
                    CFRelease(session_cf);
                    return true;
                }
            }

            let console_val: *const AnyObject = msg_send![dict, objectForKey: k_on_console];
            if !console_val.is_null() {
                let on_console: Bool = msg_send![console_val, boolValue];
                if !on_console.as_bool() {
                    CFRelease(session_cf);
                    return true;
                }
            }
            CFRelease(session_cf);
        }

        // 2. Check if all active displays are powered off (display sleep without system sleep)
        let mut displays = [0u32; 16];
        let mut disp_count: u32 = 0;
        if CGGetActiveDisplayList(16, displays.as_mut_ptr(), &mut disp_count) == 0
            && disp_count > 0
        {
            let active_slice = &displays[..(disp_count.min(16) as usize)];
            if active_slice.iter().all(|&did| CGDisplayIsAsleep(did) != 0) {
                return true;
            }
        } else if CGDisplayIsAsleep(CGMainDisplayID()) != 0 {
            return true;
        }

        // 3. Check if ScreenSaverEngine or loginwindow is frontmost
        if let Some(ws_cls) = AnyClass::get(c"NSWorkspace") {
            let workspace: *mut AnyObject = msg_send![ws_cls, sharedWorkspace];
            if !workspace.is_null() {
                let front_app: *mut AnyObject = msg_send![workspace, frontmostApplication];
                if !front_app.is_null() {
                    let bundle_id: *const AnyObject = msg_send![front_app, bundleIdentifier];
                    if !bundle_id.is_null() {
                        let utf8: *const std::os::raw::c_char = msg_send![bundle_id, UTF8String];
                        if !utf8.is_null() {
                            let bid = CStr::from_ptr(utf8).to_string_lossy();
                            if bid == "com.apple.loginwindow"
                                || bid == "com.apple.ScreenSaver.Engine"
                            {
                                return true;
                            }
                        }
                    }
                }
            }
        }

        false
    })
}

/// Checks whether a Win32 process executable path belongs to the Windows 10/11 Lock Screen
/// (`LockApp.exe` / `LockAppHost.exe` running on the `Default` desktop), credential prompt
/// (`LogonUI.exe`), or an active `.scr` screensaver executable.
pub fn is_windows_lock_or_screensaver_process_path(image_path: &str) -> bool {
    let trimmed = image_path.trim().trim_matches('\0');
    if trimmed.is_empty() {
        return false;
    }
    let basename = trimmed
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or(trimmed)
        .trim();
    if basename.is_empty() {
        return false;
    }
    let lower = basename.to_ascii_lowercase();
    matches!(
        lower.as_str(),
        "lockapp.exe" | "lockapphost.exe" | "logonui.exe"
    ) || lower.ends_with(".scr")
}

/// Returns `true` when the active Win32 input desktop name is non-empty and differs from the
/// standard interactive user desktop `"Default"` (e.g. `"Winlogon"` or `"Screen-saver"`).
pub fn is_non_default_windows_input_desktop_name(desktop_name: &str) -> bool {
    let trimmed = desktop_name.trim_matches('\0').trim();
    !trimmed.is_empty() && !trimmed.eq_ignore_ascii_case("Default")
}

/// Pure multi-signal decision helper for Windows 10/11 session lock, Fast User Switching,
/// screensaver, and display-off detection.
///
/// On Windows 10/11, clicking Start -> Power/Account -> Lock (`Win+L`) displays `LockApp.exe`
/// directly on the `"Default"` desktop before switching to `LogonUI.exe` (`"Winlogon"`), so
/// `OpenInputDesktop` alone returns a valid `"Default"` handle and misses the lock state.
/// Combining WTS session events/flags, foreground `LockApp.exe`/`LogonUI.exe` inspection,
/// input desktop verification, screensaver state, and console display power state eliminates
/// both false negatives and false positives.
pub fn evaluate_windows_session_locked(
    event_session_locked: bool,
    event_display_off: bool,
    wts_connect_active: Option<bool>,
    wts_lock_flag: Option<bool>,
    input_desktop_inaccessible_or_non_default: bool,
    foreground_is_lock_or_screensaver: bool,
    screensaver_running: bool,
) -> bool {
    if input_desktop_inaccessible_or_non_default
        || foreground_is_lock_or_screensaver
        || screensaver_running
    {
        return true;
    }
    if wts_connect_active == Some(false) {
        return true;
    }
    if wts_lock_flag == Some(true) {
        return true;
    }
    if event_session_locked || event_display_off {
        return true;
    }
    false
}

/// Starts a lightweight background observer on Windows that subscribes to kernel/LSM session
/// lock/unlock notifications (`WTSRegisterSessionNotification` -> `WM_WTSSESSION_CHANGE`) and
/// monitor power notifications (`RegisterPowerSettingNotification` -> `GUID_CONSOLE_DISPLAY_STATE`).
/// Safe and idempotent to call multiple times; no-op on non-Windows platforms.
pub fn init_windows_session_observer() {
    #[cfg(target_os = "windows")]
    windows_session::ensure_observer_started();
}

#[cfg(target_os = "windows")]
mod windows_session {
    use super::{
        evaluate_windows_session_locked, get_system_idle_secs,
        is_non_default_windows_input_desktop_name, is_windows_lock_or_screensaver_process_path,
    };
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Once;
    use windows_sys::core::GUID;
    use windows_sys::Win32::Foundation::{CloseHandle, HWND, LPARAM, LRESULT, WPARAM};
    use windows_sys::Win32::System::Power::{
        RegisterPowerSettingNotification, POWERBROADCAST_SETTING,
    };
    use windows_sys::Win32::System::RemoteDesktop::{
        ProcessIdToSessionId, WTSFreeMemory, WTSGetActiveConsoleSessionId,
        WTSQuerySessionInformationW, WTSRegisterSessionNotification, WTSActive, WTSConnected,
        WTSSessionInfoEx, NOTIFY_FOR_THIS_SESSION, WTSINFOEXW, WTS_CURRENT_SERVER_HANDLE,
        WTS_CURRENT_SESSION, WTS_SESSIONSTATE_LOCK, WTS_SESSIONSTATE_UNLOCK,
    };
    use windows_sys::Win32::System::StationsAndDesktops::{
        CloseDesktop, GetUserObjectInformationW, OpenInputDesktop, DESKTOP_READOBJECTS,
        DESKTOP_SWITCHDESKTOP, UOI_NAME,
    };
    use windows_sys::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, FindWindowExW, GetForegroundWindow,
        GetMessageW, GetWindowThreadProcessId, IsWindowVisible, KillTimer, RegisterClassW,
        SetTimer, SystemParametersInfoW, TranslateMessage, DEVICE_NOTIFY_WINDOW_HANDLE, MSG,
        PBT_POWERSETTINGCHANGE, SPI_GETSCREENSAVERRUNNING, WM_POWERBROADCAST, WM_TIMER,
        WM_WTSSESSION_CHANGE, WNDCLASSW, WTS_SESSION_LOCK, WTS_SESSION_UNLOCK,
    };

    static OBSERVER_INIT: Once = Once::new();
    static WIN_SESSION_LOCKED_BY_EVENT: AtomicBool = AtomicBool::new(false);
    static WIN_DISPLAY_OFF_BY_EVENT: AtomicBool = AtomicBool::new(false);

    const WTS_RETRY_TIMER_ID: usize = 1;
    // GUID_CONSOLE_DISPLAY_STATE = {6FE69556-704A-47A0-8F24-C28D936FDA47}
    const CONSOLE_DISPLAY_STATE_GUID: GUID =
        GUID::from_u128(0x6fe69556_704a_47a0_8f24_c28d936fda47);

    unsafe extern "system" fn session_observer_wndproc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        match msg {
            WM_WTSSESSION_CHANGE => {
                match wparam as u32 {
                    WTS_SESSION_LOCK => {
                        WIN_SESSION_LOCKED_BY_EVENT.store(true, Ordering::SeqCst);
                    }
                    WTS_SESSION_UNLOCK => {
                        WIN_SESSION_LOCKED_BY_EVENT.store(false, Ordering::SeqCst);
                    }
                    _ => {}
                }
                0
            }
            WM_POWERBROADCAST => {
                if (wparam as u32) == PBT_POWERSETTINGCHANGE && lparam != 0 {
                    let setting = &*(lparam as *const POWERBROADCAST_SETTING);
                    let g = setting.PowerSetting;
                    let c = CONSOLE_DISPLAY_STATE_GUID;
                    if (g.data1, g.data2, g.data3, g.data4)
                        == (c.data1, c.data2, c.data3, c.data4)
                        && setting.DataLength >= 4
                    {
                        let state = std::ptr::read_unaligned(setting.Data.as_ptr() as *const u32);
                        // 0 = PowerMonitorOff, 1 = PowerMonitorOn, 2 = PowerMonitorDim
                        WIN_DISPLAY_OFF_BY_EVENT.store(state == 0, Ordering::SeqCst);
                    }
                }
                0
            }
            WM_TIMER => {
                if wparam == WTS_RETRY_TIMER_ID
                    && WTSRegisterSessionNotification(hwnd, NOTIFY_FOR_THIS_SESSION) != 0
                {
                    let _ = KillTimer(hwnd, WTS_RETRY_TIMER_ID);
                }
                0
            }
            _ => DefWindowProcW(hwnd, msg, wparam, lparam),
        }
    }

    pub fn ensure_observer_started() {
        OBSERVER_INIT.call_once(|| {
            let _ = std::thread::Builder::new()
                .name("deskpulse-win-session".to_string())
                .spawn(|| unsafe {
                    let class_name = windows_sys::core::w!("DeskPulseSessionObserverWnd");
                    let wc = WNDCLASSW {
                        style: 0,
                        lpfnWndProc: Some(session_observer_wndproc),
                        cbClsExtra: 0,
                        cbWndExtra: 0,
                        hInstance: std::ptr::null_mut(),
                        hIcon: std::ptr::null_mut(),
                        hCursor: std::ptr::null_mut(),
                        hbrBackground: std::ptr::null_mut(),
                        lpszMenuName: std::ptr::null(),
                        lpszClassName: class_name,
                    };
                    let _ = RegisterClassW(&wc);

                    // Hidden top-level window (never shown -> IsWindowVisible == FALSE, zero taskbar/Alt-Tab presence)
                    // receives both targeted WTS session notifications and display power notifications.
                    let hwnd = CreateWindowExW(
                        0,
                        class_name,
                        class_name,
                        0,
                        0,
                        0,
                        0,
                        0,
                        std::ptr::null_mut(),
                        std::ptr::null_mut(),
                        std::ptr::null_mut(),
                        std::ptr::null(),
                    );
                    if hwnd.is_null() {
                        return;
                    }

                    if WTSRegisterSessionNotification(hwnd, NOTIFY_FOR_THIS_SESSION) == 0 {
                        // Retry every 5s if TermService has not finished initializing right after boot
                        let _ = SetTimer(hwnd, WTS_RETRY_TIMER_ID, 5000, None);
                    }
                    let _ = RegisterPowerSettingNotification(
                        hwnd,
                        &CONSOLE_DISPLAY_STATE_GUID,
                        DEVICE_NOTIFY_WINDOW_HANDLE,
                    );

                    let mut msg: MSG = std::mem::zeroed();
                    while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                        TranslateMessage(&msg);
                        DispatchMessageW(&msg);
                    }
                });
        });
    }

    unsafe fn probe_input_desktop_inaccessible_or_non_default() -> bool {
        let hdesk = OpenInputDesktop(0, 0, DESKTOP_READOBJECTS | DESKTOP_SWITCHDESKTOP);
        if hdesk.is_null() {
            return true;
        }
        let mut name_buf = [0u16; 128];
        let mut needed: u32 = 0;
        let ok = GetUserObjectInformationW(
            hdesk,
            UOI_NAME,
            name_buf.as_mut_ptr() as *mut core::ffi::c_void,
            (name_buf.len() * std::mem::size_of::<u16>()) as u32,
            &mut needed,
        );
        let _ = CloseDesktop(hdesk);
        if ok == 0 {
            return false;
        }
        let end = name_buf
            .iter()
            .position(|&c| c == 0)
            .unwrap_or(name_buf.len());
        let name = String::from_utf16_lossy(&name_buf[..end]);
        is_non_default_windows_input_desktop_name(&name)
    }

    unsafe fn query_process_image_path(pid: u32) -> Option<String> {
        if pid == 0 {
            return None;
        }
        let hproc = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if hproc.is_null() {
            return None;
        }
        let mut buf = [0u16; 320];
        let mut len = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(hproc, 0, buf.as_mut_ptr(), &mut len);
        let _ = CloseHandle(hproc);
        if ok != 0 && len > 0 {
            Some(String::from_utf16_lossy(&buf[..(len as usize)]))
        } else {
            None
        }
    }

    unsafe fn probe_foreground_lock_or_screensaver() -> (bool, bool) {
        let fg = GetForegroundWindow();
        if fg.is_null() {
            return (false, false);
        }
        let mut pid: u32 = 0;
        GetWindowThreadProcessId(fg, &mut pid);
        if let Some(path) = query_process_image_path(pid) {
            if is_windows_lock_or_screensaver_process_path(&path) {
                return (true, false);
            }
            let basename = path.rsplit(['\\', '/']).next().unwrap_or(&path);
            if basename.eq_ignore_ascii_case("applicationframehost.exe") {
                // Unwrap UWP ApplicationFrameWindow -> child Windows.UI.Core.CoreWindow to catch
                // LockApp.exe when hosted inside ApplicationFrameHost.
                let core_child = FindWindowExW(
                    fg,
                    std::ptr::null_mut(),
                    windows_sys::core::w!("Windows.UI.Core.CoreWindow"),
                    std::ptr::null(),
                );
                if !core_child.is_null() {
                    let mut child_pid: u32 = 0;
                    GetWindowThreadProcessId(core_child, &mut child_pid);
                    if child_pid != 0 && child_pid != pid {
                        if let Some(child_path) = query_process_image_path(child_pid) {
                            if is_windows_lock_or_screensaver_process_path(&child_path) {
                                return (true, false);
                            }
                        }
                    }
                }
            }
        }
        (false, IsWindowVisible(fg) != 0)
    }

    unsafe fn probe_wts_session_state() -> (Option<bool>, Option<bool>, bool) {
        let mut buf: windows_sys::core::PWSTR = std::ptr::null_mut();
        let mut bytes: u32 = 0;
        let mut connect_active: Option<bool> = None;
        let mut lock_flag: Option<bool> = None;
        let mut session_id_opt: Option<u32> = None;

        let ok = WTSQuerySessionInformationW(
            WTS_CURRENT_SERVER_HANDLE,
            WTS_CURRENT_SESSION,
            WTSSessionInfoEx,
            &mut buf,
            &mut bytes,
        );
        if ok != 0 && !buf.is_null() && (bytes as usize) >= std::mem::size_of::<WTSINFOEXW>() {
            let info = &*(buf as *const WTSINFOEXW);
            if info.Level == 1 {
                let lvl1 = &info.Data.WTSInfoExLevel1;
                session_id_opt = Some(lvl1.SessionId);
                connect_active =
                    Some(lvl1.SessionState == WTSActive || lvl1.SessionState == WTSConnected);
                let flags = lvl1.SessionFlags as u32;
                if flags == WTS_SESSIONSTATE_LOCK {
                    lock_flag = Some(true);
                } else if flags == WTS_SESSIONSTATE_UNLOCK {
                    lock_flag = Some(false);
                }
            }
        }
        if !buf.is_null() {
            WTSFreeMemory(buf as *mut core::ffi::c_void);
        }

        let console_sid = WTSGetActiveConsoleSessionId();
        let current_sid = session_id_opt.unwrap_or_else(|| {
            let mut sid: u32 = 0;
            if ProcessIdToSessionId(std::process::id(), &mut sid) != 0 {
                sid
            } else {
                console_sid
            }
        });
        let is_local_console = console_sid != 0xFFFF_FFFF && current_sid == console_sid;

        (connect_active, lock_flag, is_local_console)
    }

    unsafe fn probe_screensaver_running() -> bool {
        let mut running: i32 = 0;
        let ok = SystemParametersInfoW(
            SPI_GETSCREENSAVERRUNNING,
            0,
            &mut running as *mut i32 as *mut core::ffi::c_void,
            0,
        );
        ok != 0 && running != 0
    }

    pub fn is_windows_session_locked() -> bool {
        ensure_observer_started();

        unsafe {
            let input_non_default = probe_input_desktop_inaccessible_or_non_default();
            let (fg_is_lock, has_visible_fg) = probe_foreground_lock_or_screensaver();
            let screensaver = probe_screensaver_running();
            let (wts_connect_active, wts_lock_flag, is_local_console) = probe_wts_session_state();

            let mut event_locked = WIN_SESSION_LOCKED_BY_EVENT.load(Ordering::SeqCst);
            let mut display_off =
                is_local_console && WIN_DISPLAY_OFF_BY_EVENT.load(Ordering::SeqCst);

            // Self-heal event latches if an unlock or monitor-wake message was ever coalesced across
            // sleep/hibernation while the user is demonstrably interacting with an unlocked desktop.
            if (event_locked || display_off)
                && !input_non_default
                && !fg_is_lock
                && !screensaver
                && has_visible_fg
                && wts_connect_active != Some(false)
                && get_system_idle_secs() < 2
            {
                if event_locked && wts_lock_flag == Some(false) {
                    WIN_SESSION_LOCKED_BY_EVENT.store(false, Ordering::SeqCst);
                    event_locked = false;
                }
                if display_off && !event_locked && wts_lock_flag != Some(true) {
                    WIN_DISPLAY_OFF_BY_EVENT.store(false, Ordering::SeqCst);
                    display_off = false;
                }
            }

            evaluate_windows_session_locked(
                event_locked,
                display_off,
                wts_connect_active,
                wts_lock_flag,
                input_non_default,
                fg_is_lock,
                screensaver,
            )
        }
    }
}

/// Checks whether the user's OS session is currently locked, switched out, in screensaver,
/// or has all displays powered off (even when the computer itself has not entered system sleep).
pub fn is_session_locked() -> bool {
    #[cfg(target_os = "macos")]
    {
        is_macos_session_locked()
    }

    #[cfg(target_os = "windows")]
    {
        windows_session::is_windows_session_locked()
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        false
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distinguishes_true_fullscreen_space_from_maximized_desktop_window() {
        // Maximized desktop window on 1920x1080 macOS sits below 28pt menu bar -> NOT fullscreen DND
        assert!(!window_bounds_covers_display(
            0.0, 28.0, 1920.0, 1052.0, 0.0, 0.0, 1920.0, 1080.0
        ));
        // Native Full Screen Space / game window covers full 1920x1080 display -> IS fullscreen
        assert!(window_bounds_covers_display(
            0.0, 0.0, 1920.0, 1080.0, 0.0, 0.0, 1920.0, 1080.0
        ));
    }

    #[test]
    fn handles_notch_macbook_fullscreen_video_without_false_positive_on_maximized_window() {
        // 14" Notch MacBook Pro (1512x982, 38pt camera notch):
        // Case A: Fullscreen video in Chrome/Safari with NSTitlebarFullScreenWindow companion -> TRUE
        assert!(window_bounds_covers_notch_fullscreen_space(
            0.0, 38.0, 1512.0, 944.0, 0.0, 0.0, 1512.0, 982.0, true, false
        ));
        // Case B: Fullscreen video in Full Screen Space with WindowManager Full Screen Space backdrop
        // (e.g. while titlebar slides down on hover or custom fullscreen toolbar) -> TRUE
        assert!(window_bounds_covers_notch_fullscreen_space(
            0.0, 38.0, 1512.0, 944.0, 0.0, 0.0, 1512.0, 982.0, false, true
        ));
        // Case C: Ordinary maximized desktop window with visible Dock (Y=38, H=874) -> FALSE
        assert!(!window_bounds_covers_notch_fullscreen_space(
            0.0, 38.0, 1512.0, 874.0, 0.0, 0.0, 1512.0, 982.0, false, false
        ));
        // Case D (CRITICAL): Ordinary maximized desktop window on a notched MacBook when BOTH
        // Menu Bar and Dock are set to auto-hide (spans full area below notch: Y=38, H=944,
        // menu bar hidden, NO titlebar companion and NO Full Screen Space backdrop) -> MUST BE FALSE!
        assert!(!window_bounds_covers_notch_fullscreen_space(
            0.0, 38.0, 1512.0, 944.0, 0.0, 0.0, 1512.0, 982.0, false, false
        ));
        // Case E: Split-screen window inside Full Screen Space (half width 756) -> FALSE
        assert!(!window_bounds_covers_notch_fullscreen_space(
            0.0, 38.0, 756.0, 944.0, 0.0, 0.0, 1512.0, 982.0, true, true
        ));

        // Windows desktop & Win11 XAML shell classes must never count as fullscreen apps
        assert!(is_windows_desktop_shell_class("Progman"));
        assert!(is_windows_desktop_shell_class("WorkerW"));
        assert!(is_windows_desktop_shell_class("Windows.UI.Core.CoreWindow"));
        assert!(is_windows_desktop_shell_class("TopLevelWindowForOverflowXamlIsland"));
        assert!(is_windows_desktop_shell_class("XamlExplorerHostIslandWindow"));
        assert!(!is_windows_desktop_shell_class("Chrome_WidgetWin_1"));
    }

    #[test]
    fn windows_fullscreen_excludes_maximized_apps_with_autohide_taskbar_or_secondary_monitor() {
        // 1. Maximized Chrome / VS Code on 1920x1080 with auto-hide taskbar or secondary monitor:
        //    outer = (-8, -8, 1928, 1088), client = (0, 0, 1920, 1080), WS_CAPTION=true, IsZoomed=true -> MUST BE FALSE!
        assert!(!is_windows_window_truly_fullscreen(
            -8, -8, 1928, 1088, 0, 0, 1920, 1080, 0, 0, 1920, 1080, true, true
        ));

        // 2. Maximized File Explorer / Notepad with auto-hide taskbar:
        //    outer = (-8, -8, 1928, 1088), client = (0, 23, 1920, 1078), WS_CAPTION=true, IsZoomed=true -> FALSE
        assert!(!is_windows_window_truly_fullscreen(
            -8, -8, 1928, 1088, 0, 23, 1920, 1078, 0, 0, 1920, 1080, true, true
        ));

        // 3. Non-maximized captioned window manually stretched across 1920x1080:
        //    outer = (-8, 0, 1928, 1088), client = (0, 0, 1920, 1080), WS_CAPTION=true, IsZoomed=false -> FALSE
        assert!(!is_windows_window_truly_fullscreen(
            -8, 0, 1928, 1088, 0, 0, 1920, 1080, 0, 0, 1920, 1080, true, false
        ));

        // 4. Chrome HTML5 fullscreen video / F11 / PowerPoint slideshow / borderless game:
        //    outer = (0, 0, 1920, 1080), client = (0, 0, 1920, 1080), WS_CAPTION=false, IsZoomed=false -> TRUE
        assert!(is_windows_window_truly_fullscreen(
            0, 0, 1920, 1080, 0, 0, 1920, 1080, 0, 0, 1920, 1080, false, false
        ));

        // 5. Legacy fullscreen app keeping WS_CAPTION by shifting titlebar off-screen above monitor:
        //    outer = (-8, -32, 1928, 1088), client = (0, 0, 1920, 1080), WS_CAPTION=true, IsZoomed=false -> TRUE
        assert!(is_windows_window_truly_fullscreen(
            -8, -32, 1928, 1088, 0, 0, 1920, 1080, 0, 0, 1920, 1080, true, false
        ));
    }

    #[test]
    fn windows_session_lock_detects_lockapp_on_default_desktop_wts_and_winlogon() {
        // Process path classification: LockApp.exe (Windows 10/11 Lock Screen curtain on Default desktop),
        // LogonUI.exe (credential screen), and .scr screensavers must match; regular apps must not.
        assert!(is_windows_lock_or_screensaver_process_path(
            r"C:\Windows\SystemApps\Microsoft.LockApp_cw5n1h2txyewy\LockApp.exe"
        ));
        assert!(is_windows_lock_or_screensaver_process_path(
            r"C:\Windows\System32\LogonUI.exe"
        ));
        assert!(is_windows_lock_or_screensaver_process_path(
            r"C:\Windows\System32\Mystify.scr"
        ));
        assert!(!is_windows_lock_or_screensaver_process_path(
            r"C:\Windows\explorer.exe"
        ));
        assert!(!is_windows_lock_or_screensaver_process_path(
            r"C:\Windows\System32\ApplicationFrameHost.exe"
        ));

        // Desktop name classification: "Default" is unlocked interactive desktop; "Winlogon" / "Screen-saver" are locked.
        assert!(!is_non_default_windows_input_desktop_name("Default"));
        assert!(!is_non_default_windows_input_desktop_name("default\0"));
        assert!(is_non_default_windows_input_desktop_name("Winlogon"));
        assert!(is_non_default_windows_input_desktop_name("Screen-saver"));

        // Normal unlocked active workstation -> FALSE
        assert!(!evaluate_windows_session_locked(
            false,
            false,
            Some(true),
            Some(false),
            false,
            false,
            false,
        ));

        // Clicking Start -> Power -> Lock on Win10/11: OpenInputDesktop STILL points to "Default"
        // (`input_desktop_inaccessible_or_non_default == false`), while WTS event, WTS SessionFlags,
        // or foreground LockApp.exe each independently detect the lock state -> MUST BE TRUE!
        assert!(evaluate_windows_session_locked(
            true,
            false,
            Some(true),
            None,
            false,
            false,
            false,
        ));
        assert!(evaluate_windows_session_locked(
            false,
            false,
            Some(true),
            Some(true),
            false,
            false,
            false,
        ));
        assert!(evaluate_windows_session_locked(
            false,
            false,
            Some(true),
            None,
            false,
            true,
            false,
        ));

        // Fast User Switching / disconnected session (`wts_connect_active == Some(false)`) -> TRUE
        assert!(evaluate_windows_session_locked(
            false,
            false,
            Some(false),
            Some(false),
            false,
            false,
            false,
        ));

        // Monitor sleep without lock (`GUID_CONSOLE_DISPLAY_STATE == 0`) -> TRUE
        assert!(evaluate_windows_session_locked(
            false,
            true,
            Some(true),
            Some(false),
            false,
            false,
            false,
        ));
    }

    #[test]
    fn session_lock_probe_executes_safely() {
        init_windows_session_observer();
        let _ = is_session_locked();
        let _ = is_fullscreen_busy();
        let _ = get_unbiased_awake_secs();
        let _ = is_media_keeping_display_awake();
        disable_windows_background_power_throttling();
    }
}
