use crate::models::{localized_brand_title, normalize_lang};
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

fn tray_label(key: &str, lang: &str) -> &'static str {
    match (normalize_lang(lang), key) {
        ("zh-TW", "open") => "開啟輕刻",
        ("en", "open") => "Open DeskPulse",
        ("ja", "open") => "DeskPulse を開く",
        ("ko", "open") => "DeskPulse 열기",
        ("ru", "open") => "Открыть DeskPulse",
        (_, "open") => "打开轻刻",

        ("zh-TW", "water") => "記錄飲水 (+200 ml)",
        ("en", "water") => "Log Water (+200 ml)",
        ("ja", "water") => "水分補給を記録 (+200 ml)",
        ("ko", "water") => "물 마시기 기록 (+200 ml)",
        ("ru", "water") => "Записать воду (+200 мл)",
        (_, "water") => "记录饮水 (+200 ml)",

        ("zh-TW", "eye") => "眼與頜 · 20-20-20 遠眺",
        ("en", "eye") => "Eyes · 20-20-20 Eye Rest",
        ("ja", "eye") => "目・顎 · 20-20-20 遠望アイケア",
        ("ko", "eye") => "눈·턱 · 20-20-20 눈 휴식",
        ("ru", "eye") => "Глаза · Отдых 20-20-20",
        (_, "eye") => "眼与颌 · 20-20-20 远眺",

        ("zh-TW", "cervical") => "頸肩背 · 頸椎復位",
        ("en", "cervical") => "Neck · Cervical Reset",
        ("ja", "cervical") => "首・肩 · 頸椎リセット",
        ("ko", "cervical") => "목·어깨 · 경추 리셋",
        ("ru", "cervical") => "Шея · Разгрузка шеи",
        (_, "cervical") => "颈肩背 · 颈椎复位",

        ("zh-TW", "wrist") => "手腕指 · 腕指舒緩",
        ("en", "wrist") => "Wrist · Wrist & Tendon Glide",
        ("ja", "wrist") => "手首 · 手首・腱グライド",
        ("ko", "wrist") => "손목 · 손목·힘줄 글라이드",
        ("ru", "wrist") => "Запястья · Разминка запястий",
        (_, "wrist") => "手腕指 · 腕指舒缓",

        ("zh-TW", "lumbar") => "腰與髖 · 腰椎減壓",
        ("en", "lumbar") => "Lumbar · Lumbar Decompress",
        ("ja", "lumbar") => "腰・股関節 · 腰椎減圧ストレッチ",
        ("ko", "lumbar") => "허리·고관절 · 요추 감압 스트레칭",
        ("ru", "lumbar") => "Поясница · Декомпрессия поясницы",
        (_, "lumbar") => "腰与髋 · 腰椎减压",

        ("zh-TW", "calf") => "下肢 · 比目魚肌提踵",
        ("en", "calf") => "Legs · Soleus Calf Raise",
        ("ja", "calf") => "脚 · ヒラメ筋かかと上げ",
        ("ko", "calf") => "하체 · 가자미근 뒤꿈치 들기",
        ("ru", "calf") => "Ноги · Подъём на носки",
        (_, "calf") => "下肢 · 比目鱼肌提踵",

        ("zh-TW", "squat") => "餐後 · 椅式起坐",
        ("en", "squat") => "Post-Meal · Chair Sit-to-Stand",
        ("ja", "squat") => "食後 · 椅子スクワット",
        ("ko", "squat") => "식후 · 의자 스쿼트",
        ("ru", "squat") => "После еды · Приседания со стулом",
        (_, "squat") => "餐后 · 椅式起坐",

        ("zh-TW", "kegel") => "核心 · 凱格爾訓練",
        ("en", "kegel") => "Core · Pelvic Floor Rhythm",
        ("ja", "kegel") => "体幹 · 骨盤底筋トレーニング",
        ("ko", "kegel") => "코어 · 케겔 골반저근 운동",
        ("ru", "kegel") => "Кор · Ритм тазового дна",
        (_, "kegel") => "核心 · 凯格尔训练",

        ("zh-TW", "breath") => "呼吸 · 生理嘆息",
        ("en", "breath") => "Breath · Physiological Sigh",
        ("ja", "breath") => "呼吸 · 生理的ため息",
        ("ko", "breath") => "호흡 · 생리적 한숨 호흡",
        ("ru", "breath") => "Дыхание · Физиологический вздох",
        (_, "breath") => "呼吸 · 生理叹息",

        ("zh-TW", "fullscreen_dnd") => "全螢幕時免打擾",
        ("en", "fullscreen_dnd") => "Silence in Fullscreen",
        ("ja", "fullscreen_dnd") => "全画面表示中は通知しない",
        ("ko", "fullscreen_dnd") => "전체 화면 시 방해 금지",
        ("ru", "fullscreen_dnd") => "Не беспокоить в полном экране",
        (_, "fullscreen_dnd") => "全屏时免打扰",

        ("zh-TW", "dnd_30") => "暫停提醒 30 分鐘",
        ("en", "dnd_30") => "Pause for 30 min",
        ("ja", "dnd_30") => "30分間一時停止",
        ("ko", "dnd_30") => "30분 동안 일시정지",
        ("ru", "dnd_30") => "Пауза на 30 мин",
        (_, "dnd_30") => "暂停提醒 30 分钟",

        ("zh-TW", "dnd_60") => "暫停提醒 1 小時",
        ("en", "dnd_60") => "Pause for 1 hour",
        ("ja", "dnd_60") => "1時間一時停止",
        ("ko", "dnd_60") => "1시간 동안 일시정지",
        ("ru", "dnd_60") => "Пауза на 1 час",
        (_, "dnd_60") => "暂停提醒 1 小时",

        ("zh-TW", "dnd_clear") => "恢復提醒",
        ("en", "dnd_clear") => "Resume Reminders",
        ("ja", "dnd_clear") => "リマインダーを再開",
        ("ko", "dnd_clear") => "알림 다시 시작",
        ("ru", "dnd_clear") => "Возобновить напоминания",
        (_, "dnd_clear") => "恢复提醒",

        ("zh-TW", "update") => "檢查更新…",
        ("en", "update") => "Check for Updates…",
        ("ja", "update") => "アップデートを確認…",
        ("ko", "update") => "업데이트 확인…",
        ("ru", "update") => "Проверить обновления…",
        (_, "update") => "检查更新…",

        ("zh-TW", "quit") => "結束輕刻",
        ("en", "quit") => "Quit DeskPulse",
        ("ja", "quit") => "DeskPulse を終了",
        ("ko", "quit") => "DeskPulse 종료",
        ("ru", "quit") => "Выйти из DeskPulse",
        (_, _) => "退出轻刻",
    }
}

fn build_tray_menu(
    app: &AppHandle,
    lang: &str,
    fullscreen_dnd_enabled: bool,
) -> Result<Menu<Wry>, Box<dyn std::error::Error>> {
    let item_open = MenuItem::with_id(app, "open_dashboard", tray_label("open", lang), true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let item_water = MenuItem::with_id(app, "quick_water", tray_label("water", lang), true, None::<&str>)?;
    let item_eye = MenuItem::with_id(app, "quick_eye", tray_label("eye", lang), true, None::<&str>)?;
    let item_cervical = MenuItem::with_id(app, "quick_cervical", tray_label("cervical", lang), true, None::<&str>)?;
    let item_wrist = MenuItem::with_id(app, "quick_wrist", tray_label("wrist", lang), true, None::<&str>)?;
    let item_lumbar = MenuItem::with_id(app, "quick_lumbar", tray_label("lumbar", lang), true, None::<&str>)?;
    let item_calf = MenuItem::with_id(app, "quick_calf", tray_label("calf", lang), true, None::<&str>)?;
    let item_squat = MenuItem::with_id(app, "quick_squat", tray_label("squat", lang), true, None::<&str>)?;
    let item_kegel = MenuItem::with_id(app, "quick_kegel", tray_label("kegel", lang), true, None::<&str>)?;
    let item_breath = MenuItem::with_id(app, "quick_breath", tray_label("breath", lang), true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let item_fullscreen_dnd = CheckMenuItem::with_id(
        app,
        "toggle_fullscreen_dnd",
        tray_label("fullscreen_dnd", lang),
        true,
        fullscreen_dnd_enabled,
        None::<&str>,
    )?;
    let item_dnd_30 = MenuItem::with_id(app, "dnd_30", tray_label("dnd_30", lang), true, None::<&str>)?;
    let item_dnd_60 = MenuItem::with_id(app, "dnd_60", tray_label("dnd_60", lang), true, None::<&str>)?;
    let item_dnd_clear = MenuItem::with_id(app, "dnd_clear", tray_label("dnd_clear", lang), true, None::<&str>)?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let item_update = MenuItem::with_id(app, "check_update", tray_label("update", lang), true, None::<&str>)?;
    let item_quit = MenuItem::with_id(app, "quit_app", tray_label("quit", lang), true, None::<&str>)?;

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
        .tooltip(localized_brand_title(lang))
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
