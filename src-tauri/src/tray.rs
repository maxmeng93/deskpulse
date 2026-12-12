use crate::platform_window::open_or_focus_dashboard;
use crate::{
    persist_scheduler_on_exit, record_quick_water_from_tray, set_dnd_from_tray,
    toggle_fullscreen_dnd_from_tray, trigger_instant_workout_from_tray,
    trigger_update_check_from_tray, SHOULD_QUIT,
};
use std::sync::atomic::Ordering;
use tauri::image::Image;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Wry};

pub const TRAY_ID: &str = "main-tray";

fn build_tray_menu(
    app: &AppHandle,
    lang: &str,
    fullscreen_dnd_enabled: bool,
) -> Result<Menu<Wry>, Box<dyn std::error::Error>> {
    let en = lang == "en";
    let item_open = MenuItem::with_id(
        app,
        "open_dashboard",
        if en { "Open DeskPulse" } else { "打开轻刻" },
        true,
        None::<&str>,
    )?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let item_water = MenuItem::with_id(
        app,
        "quick_water",
        if en { "Log Water (+200 ml)" } else { "记录饮水 (+200 ml)" },
        true,
        None::<&str>,
    )?;
    let item_eye = MenuItem::with_id(
        app,
        "quick_eye",
        if en {
            "Eyes · 20-20-20 Eye Rest"
        } else {
            "眼与颌 · 20-20-20 远眺"
        },
        true,
        None::<&str>,
    )?;
    let item_cervical = MenuItem::with_id(
        app,
        "quick_cervical",
        if en {
            "Neck · Cervical Reset"
        } else {
            "颈肩背 · 颈椎复位"
        },
        true,
        None::<&str>,
    )?;
    let item_wrist = MenuItem::with_id(
        app,
        "quick_wrist",
        if en {
            "Wrist · Wrist & Tendon Glide"
        } else {
            "手腕指 · 腕指舒缓"
        },
        true,
        None::<&str>,
    )?;
    let item_lumbar = MenuItem::with_id(
        app,
        "quick_lumbar",
        if en {
            "Lumbar · Lumbar Decompress"
        } else {
            "腰与髋 · 腰椎减压"
        },
        true,
        None::<&str>,
    )?;
    let item_calf = MenuItem::with_id(
        app,
        "quick_calf",
        if en {
            "Legs · Soleus Calf Raise"
        } else {
            "下肢 · 比目鱼肌提踵"
        },
        true,
        None::<&str>,
    )?;
    let item_squat = MenuItem::with_id(
        app,
        "quick_squat",
        if en {
            "Post-Meal · Chair Sit-to-Stand"
        } else {
            "餐后 · 椅式起坐"
        },
        true,
        None::<&str>,
    )?;
    let item_kegel = MenuItem::with_id(
        app,
        "quick_kegel",
        if en {
            "Core · Pelvic Floor Rhythm"
        } else {
            "核心 · 凯格尔训练"
        },
        true,
        None::<&str>,
    )?;
    let item_breath = MenuItem::with_id(
        app,
        "quick_breath",
        if en {
            "Breath · Physiological Sigh"
        } else {
            "呼吸 · 生理叹息"
        },
        true,
        None::<&str>,
    )?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let item_fullscreen_dnd = CheckMenuItem::with_id(
        app,
        "toggle_fullscreen_dnd",
        if en {
            "Silence in Fullscreen"
        } else {
            "全屏时免打扰"
        },
        true,
        fullscreen_dnd_enabled,
        None::<&str>,
    )?;
    let item_dnd_30 = MenuItem::with_id(
        app,
        "dnd_30",
        if en { "Pause for 30 min" } else { "暂停提醒 30 分钟" },
        true,
        None::<&str>,
    )?;
    let item_dnd_60 = MenuItem::with_id(
        app,
        "dnd_60",
        if en { "Pause for 1 hour" } else { "暂停提醒 1 小时" },
        true,
        None::<&str>,
    )?;
    let item_dnd_clear = MenuItem::with_id(
        app,
        "dnd_clear",
        if en { "Resume Reminders" } else { "恢复提醒" },
        true,
        None::<&str>,
    )?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let item_update = MenuItem::with_id(
        app,
        "check_update",
        if en { "Check for Updates…" } else { "检查更新…" },
        true,
        None::<&str>,
    )?;
    let item_quit = MenuItem::with_id(
        app,
        "quit_app",
        if en { "Quit DeskPulse" } else { "退出轻刻" },
        true,
        None::<&str>,
    )?;

    let menu = Menu::with_items(
        app,
        &[
            &item_open,
            &sep1,
            &item_water,
            &item_eye,
            &item_cervical,
            &item_wrist,
            &item_lumbar,
            &item_calf,
            &item_squat,
            &item_kegel,
            &item_breath,
            &sep2,
            &item_fullscreen_dnd,
            &item_dnd_30,
            &item_dnd_60,
            &item_dnd_clear,
            &sep3,
            &item_update,
            &item_quit,
        ],
    )?;
    Ok(menu)
}

pub fn refresh_tray_menu(app: &AppHandle, lang: &str, fullscreen_dnd_enabled: bool) {
    let app_handle = app.clone();
    let lang_owned = lang.to_string();
    let _ = app.run_on_main_thread(move || {
        if let Some(tray) = app_handle.tray_by_id(TRAY_ID) {
            if let Ok(menu) = build_tray_menu(&app_handle, &lang_owned, fullscreen_dnd_enabled) {
                let _ = tray.set_menu(Some(menu));
            }
        }
    });
}

pub fn setup_tray(
    app: &AppHandle,
    lang: &str,
    fullscreen_dnd_enabled: bool,
) -> Result<(), Box<dyn std::error::Error>> {
    let menu = build_tray_menu(app, lang, fullscreen_dnd_enabled)?;

    #[cfg(target_os = "macos")]
    let icon = Image::from_bytes(include_bytes!("../icons/tray-template.png"))?;
    #[cfg(not(target_os = "macos"))]
    let icon = Image::from_bytes(include_bytes!("../icons/32x32.png"))?;

    let is_macos = cfg!(target_os = "macos");

    #[allow(deprecated)]
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .icon_as_template(is_macos)
        .tooltip(if lang == "en" { "DeskPulse" } else { "轻刻 DeskPulse" })
        .menu(&menu)
        .show_menu_on_left_click(is_macos)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open_dashboard" => open_or_focus_dashboard(app),
            "quick_water" => record_quick_water_from_tray(app, 200),
            "quick_eye" => trigger_instant_workout_from_tray(app, "builtin-eye-rest"),
            "quick_cervical" => trigger_instant_workout_from_tray(app, "builtin-cervical"),
            "quick_wrist" => trigger_instant_workout_from_tray(app, "builtin-wrist"),
            "quick_lumbar" => trigger_instant_workout_from_tray(app, "builtin-standing"),
            "quick_calf" => trigger_instant_workout_from_tray(app, "builtin-calf-raise"),
            "quick_squat" => trigger_instant_workout_from_tray(app, "builtin-chair-squat"),
            "quick_kegel" => trigger_instant_workout_from_tray(app, "builtin-kegel"),
            "quick_breath" => trigger_instant_workout_from_tray(app, "builtin-breathing"),
            "toggle_fullscreen_dnd" => toggle_fullscreen_dnd_from_tray(app),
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
                match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    }
                    | TrayIconEvent::DoubleClick {
                        button: MouseButton::Left,
                        ..
                    } => {
                        open_or_focus_dashboard(tray.app_handle());
                    }
                    _ => {}
                }
            }
        })
        .build(app)?;

    Ok(())
}
