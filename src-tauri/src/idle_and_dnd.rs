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

/// Pure geometric helper (also unit-tested) checking whether a layer-0 window covers an entire display
/// including the menu-bar region (distinguishing true Full Screen Spaces / slideshows / fullscreen video
/// from normal maximized desktop windows that stop 24-38pt below the menu bar).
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

#[cfg(target_os = "macos")]
fn is_macos_frontmost_fullscreen() -> bool {
    use objc2::msg_send;
    use objc2::rc::autoreleasepool;
    use objc2::runtime::{AnyClass, AnyObject};
    use std::ffi::CStr;

    autoreleasepool(|_| unsafe {
        // 1. Check legacy exclusive display capture across active displays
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

        // 2. Identify the frontmost active application PID (ignoring DeskPulse itself)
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

        // 3. Inspect on-screen windows (zero permissions required for owner PID, layer, and bounds)
        // kCGWindowListOptionOnScreenOnly (1 << 0) | kCGWindowListExcludeDesktopElements (1 << 4) = 17
        let cf_list = CGWindowListCopyWindowInfo((1 << 0) | (1 << 4), 0);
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
        let k_layer = mk_ns_str(c"kCGWindowLayer");
        let k_bounds = mk_ns_str(c"kCGWindowBounds");
        let k_x = mk_ns_str(c"X");
        let k_y = mk_ns_str(c"Y");
        let k_w = mk_ns_str(c"Width");
        let k_h = mk_ns_str(c"Height");

        let display_rects: Vec<CGRectFfi> =
            active_slice.iter().map(|&d| CGDisplayBounds(d)).collect();

        let ns_array = cf_list as *const AnyObject;
        let count: usize = msg_send![ns_array, count];
        let mut is_full = false;

        for idx in 0..count {
            let dict: *const AnyObject = msg_send![ns_array, objectAtIndex: idx];
            if dict.is_null() {
                continue;
            }
            let pid_num: *const AnyObject = msg_send![dict, objectForKey: k_pid];
            if pid_num.is_null() {
                continue;
            }
            let owner_pid: i32 = msg_send![pid_num, intValue];
            if owner_pid != front_pid {
                continue;
            }

            let layer_num: *const AnyObject = msg_send![dict, objectForKey: k_layer];
            let layer: i32 = if layer_num.is_null() {
                -1
            } else {
                msg_send![layer_num, intValue]
            };
            if layer != 0 {
                continue;
            }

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

            if display_rects.iter().any(|d| {
                window_bounds_covers_display(
                    wx,
                    wy,
                    ww,
                    wh,
                    d.origin.x,
                    d.origin.y,
                    d.size.width,
                    d.size.height,
                )
            }) {
                is_full = true;
                break;
            }
        }

        CFRelease(cf_list);
        is_full
    })
}

/// Checks whether the frontmost application is in true fullscreen state (macOS native Full Screen Space,
/// Keynote/PowerPoint slideshow, fullscreen video, or exclusive game display).
pub fn is_fullscreen_busy() -> bool {
    #[cfg(target_os = "macos")]
    {
        is_macos_frontmost_fullscreen()
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::Foundation::RECT;
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            GetDesktopWindow, GetForegroundWindow, GetSystemMetrics, GetWindowRect, SM_CXSCREEN,
            SM_CYSCREEN,
        };

        unsafe {
            let fg = GetForegroundWindow();
            let desktop = GetDesktopWindow();
            if fg == std::ptr::null_mut() || fg == desktop {
                return false;
            }
            let mut rect = RECT {
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
            };
            if GetWindowRect(fg, &mut rect) != 0 {
                let sw = GetSystemMetrics(SM_CXSCREEN);
                let sh = GetSystemMetrics(SM_CYSCREEN);
                return rect.left <= 0
                    && rect.top <= 0
                    && (rect.right - rect.left) >= sw
                    && (rect.bottom - rect.top) >= sh;
            }
            false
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

/// Checks whether the user's OS session is currently locked, switched out, in screensaver,
/// or has all displays powered off (even when the computer itself has not entered system sleep).
pub fn is_session_locked() -> bool {
    #[cfg(target_os = "macos")]
    {
        is_macos_session_locked()
    }

    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::System::StationsAndDesktops::{
            CloseDesktop, OpenInputDesktop, DESKTOP_SWITCHDESKTOP,
        };

        unsafe {
            // When Windows is locked (Win+L -> Winlogon secure desktop), OpenInputDesktop returns null.
            let hdesk = OpenInputDesktop(0, 0, DESKTOP_SWITCHDESKTOP);
            if hdesk.is_null() {
                return true;
            }
            let _ = CloseDesktop(hdesk);
            false
        }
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
        // Native Full Screen Space window covers full 1920x1080 display including menu bar -> IS fullscreen
        assert!(window_bounds_covers_display(
            0.0, 0.0, 1920.0, 1080.0, 0.0, 0.0, 1920.0, 1080.0
        ));
    }

    #[test]
    fn session_lock_probe_executes_safely() {
        let _ = is_session_locked();
    }
}
