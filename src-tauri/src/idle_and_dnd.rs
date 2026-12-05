//! Zero-permission system idle duration and fullscreen DND detection
//! across macOS and Windows.

#[cfg(target_os = "macos")]
#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceSecondsSinceLastEventType(state_id: i32, event_type: u32) -> f64;
    fn CGMainDisplayID() -> u32;
    fn CGDisplayIsCaptured(display: u32) -> i32;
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

/// Lightweight check for captured/fullscreen exclusive display state (e.g., presentations or games).
pub fn is_fullscreen_busy() -> bool {
    #[cfg(target_os = "macos")]
    {
        let display = unsafe { CGMainDisplayID() };
        let captured = unsafe { CGDisplayIsCaptured(display) };
        captured != 0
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
