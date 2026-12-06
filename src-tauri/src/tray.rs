use crate::platform_window::open_or_focus_dashboard;
use crate::{
    persist_scheduler_on_exit, record_quick_water_from_tray, set_dnd_from_tray,
    trigger_instant_workout_from_tray, trigger_update_check_from_tray, SHOULD_QUIT,
};
use std::sync::atomic::Ordering;
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::AppHandle;

pub const TRAY_ID: &str = "main-tray";

pub fn setup_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let item_open = MenuItem::with_id(app, "open_dashboard", "打开轻刻控制台", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let item_water = MenuItem::with_id(app, "quick_water", "💧 打卡喝水 (+200ml)", true, None::<&str>)?;
    let item_eye = MenuItem::with_id(app, "quick_eye", "👀 立即 20s 护眼远眺", true, None::<&str>)?;
    let item_cervical = MenuItem::with_id(app, "quick_cervical", "🧘 立即颈椎深度康复操", true, None::<&str>)?;
    let item_kegel = MenuItem::with_id(app, "quick_kegel", "✨ 立即开始凯格尔训练", true, None::<&str>)?;
    let item_calf = MenuItem::with_id(app, "quick_calf", "🦶 立即开始提踵激活", true, None::<&str>)?;
    let item_breath = MenuItem::with_id(app, "quick_breath", "🌬️ 45s 生理叹息减压", true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let item_dnd_30 = MenuItem::with_id(app, "dnd_30", "🔕 专注免打扰 30 分钟", true, None::<&str>)?;
    let item_dnd_60 = MenuItem::with_id(app, "dnd_60", "🔕 专注免打扰 1 小时", true, None::<&str>)?;
    let item_dnd_clear = MenuItem::with_id(app, "dnd_clear", "🔔 恢复正常提醒", true, None::<&str>)?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let item_update = MenuItem::with_id(app, "check_update", "🔄 检查软件更新...", true, None::<&str>)?;
    let item_quit = MenuItem::with_id(app, "quit_app", "退出轻刻 DeskPulse", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &item_open,
            &sep1,
            &item_water,
            &item_eye,
            &item_cervical,
            &item_kegel,
            &item_calf,
            &item_breath,
            &sep2,
            &item_dnd_30,
            &item_dnd_60,
            &item_dnd_clear,
            &sep3,
            &item_update,
            &item_quit,
        ],
    )?;

    #[cfg(target_os = "macos")]
    let icon = Image::from_bytes(include_bytes!("../icons/tray-template.png"))?;
    #[cfg(not(target_os = "macos"))]
    let icon = Image::from_bytes(include_bytes!("../icons/32x32.png"))?;

    let is_macos = cfg!(target_os = "macos");

    #[allow(deprecated)]
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .icon_as_template(is_macos)
        .tooltip("轻刻 DeskPulse — 久坐健康与微运动助手")
        .menu(&menu)
        .show_menu_on_left_click(is_macos)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open_dashboard" => open_or_focus_dashboard(app),
            "quick_water" => record_quick_water_from_tray(app, 200),
            "quick_eye" => trigger_instant_workout_from_tray(app, "builtin-eye-rest"),
            "quick_cervical" => trigger_instant_workout_from_tray(app, "builtin-cervical"),
            "quick_kegel" => trigger_instant_workout_from_tray(app, "builtin-kegel"),
            "quick_calf" => trigger_instant_workout_from_tray(app, "builtin-calf-raise"),
            "quick_breath" => trigger_instant_workout_from_tray(app, "builtin-breathing"),
            "dnd_30" => set_dnd_from_tray(app, Some(30)),
            "dnd_60" => set_dnd_from_tray(app, Some(60)),
            "dnd_clear" => set_dnd_from_tray(app, None),
            "check_update" => trigger_update_check_from_tray(app),
            "quit_app" => {
                persist_scheduler_on_exit(app);
                SHOULD_QUIT.store(true, Ordering::SeqCst);
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if !cfg!(target_os = "macos") {
                if let TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                } = event
                {
                    open_or_focus_dashboard(tray.app_handle());
                }
            }
        })
        .build(app)?;

    Ok(())
}
