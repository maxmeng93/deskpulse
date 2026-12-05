pub mod idle_and_dnd;
pub mod license;
pub mod models;
pub mod platform_window;
pub mod scheduler;
pub mod storage;
pub mod tray;

use chrono::Local;
use idle_and_dnd::{get_system_idle_secs, is_fullscreen_busy};
use license::{
    activate_license_remote, deactivate_license_remote, get_device_name, get_hardware_fingerprint,
    silent_validate_if_due, to_license_view, verify_persisted_license, FREE_PRO_TRIAL_LIMIT,
};
use models::{
    ActivePopupPayload, AppSettings, DailyStats, LicenseView, PersistedLicense, ReminderTask,
    SchedulerSnapshot, StatsHistory, TaskKind,
};
use platform_window::{
    attach_main_close_destroy_hook, hide_hud_popup, open_or_focus_dashboard, resize_hud_popup,
    show_break_overlay, show_hud_popup, MAIN_WINDOW_LABEL,
};
use scheduler::{format_menubar_short, format_remaining_cn, SchedulerEngine};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use storage::StoragePaths;
use tauri::{AppHandle, Emitter, Manager, RunEvent, State};
use tray::{setup_tray, TRAY_ID};

pub static SHOULD_QUIT: AtomicBool = AtomicBool::new(false);

pub struct AppSharedState {
    pub storage: StoragePaths,
    pub settings: AppSettings,
    pub tasks: Vec<ReminderTask>,
    pub stats: StatsHistory,
    pub license: PersistedLicense,
    pub scheduler: SchedulerEngine,
    pub active_popup: Option<ActivePopupPayload>,
}

pub type SharedState = Arc<Mutex<AppSharedState>>;

fn today_key() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

fn is_pro_unlocked(lic: &PersistedLicense) -> bool {
    verify_persisted_license(lic, &get_hardware_fingerprint())
}

#[derive(serde::Serialize)]
pub struct BootstrapData {
    pub settings: AppSettings,
    pub tasks: Vec<ReminderTask>,
    pub today_stats: DailyStats,
    pub stats_history: StatsHistory,
    pub license: LicenseView,
    pub scheduler: SchedulerSnapshot,
}

#[tauri::command]
fn get_bootstrap_data(state: State<'_, SharedState>) -> Result<BootstrapData, String> {
    let guard = state.lock().map_err(|e| e.to_string())?;
    let today = today_key();
    let today_stats = guard.stats.get(&today).cloned().unwrap_or(DailyStats {
        date: today,
        ..Default::default()
    });
    let now_ts = Local::now().timestamp();
    let idle = get_system_idle_secs();
    let snap = guard.scheduler.snapshot(now_ts, &guard.tasks, idle);
    Ok(BootstrapData {
        settings: guard.settings.clone(),
        tasks: guard.tasks.clone(),
        today_stats,
        stats_history: guard.stats.clone(),
        license: to_license_view(&guard.license),
        scheduler: snap,
    })
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    state: State<'_, SharedState>,
    mut new_settings: AppSettings,
) -> Result<AppSettings, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let pro = is_pro_unlocked(&guard.license);
    if !pro {
        // Gate Pro-only settings cleanly on backend
        new_settings.privacy_mode = false;
        new_settings.smart_idle_reset = false;
        new_settings.smart_fullscreen_dnd = false;
    }
    guard.storage.save_settings(&new_settings)?;
    guard.settings = new_settings.clone();

    if !guard.settings.show_menubar_timer {
        if let Some(tray) = app.tray_by_id(TRAY_ID) {
            let _ = tray.set_title(Some(""));
        }
    }
    let _ = app.emit("state-changed", ());
    Ok(new_settings)
}

#[tauri::command]
fn save_task(
    app: AppHandle,
    state: State<'_, SharedState>,
    mut task: ReminderTask,
) -> Result<Vec<ReminderTask>, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let pro = is_pro_unlocked(&guard.license);

    if !pro && task.popup_intensity == "overlay" {
        task.popup_intensity = "hud".to_string();
    }

    let now_ts = Local::now().timestamp();
    let existing_idx = guard.tasks.iter().position(|t| t.id == task.id);

    if !task.builtin && task.enabled && !pro {
        let enabled_custom_count = guard
            .tasks
            .iter()
            .filter(|t| !t.builtin && t.enabled && t.id != task.id)
            .count();
        if enabled_custom_count >= 3 {
            return Err("PRO_LIMIT_CUSTOM_3:免费版最多同时启用 3 条自定义提醒，升级 Pro（¥68 终身买断）即可解锁无限条规则".to_string());
        }
    }

    if let Some(idx) = existing_idx {
        guard.tasks[idx] = task.clone();
    } else {
        if task.id.trim().is_empty() {
            task.id = format!("custom-{}", &uuid::Uuid::new_v4().to_string()[..8]);
        }
        guard.tasks.push(task.clone());
    }

    let tasks_clone = guard.tasks.clone();
    guard.storage.save_tasks(&tasks_clone)?;
    guard.scheduler.reschedule_task(now_ts, &task);
    let _ = app.emit("state-changed", ());
    Ok(tasks_clone)
}

#[tauri::command]
fn delete_task(
    app: AppHandle,
    state: State<'_, SharedState>,
    task_id: String,
) -> Result<Vec<ReminderTask>, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    if guard.tasks.iter().any(|t| t.id == task_id && t.builtin) {
        return Err("内置健康模块不可删除，可直接关闭开关停用".to_string());
    }
    guard.tasks.retain(|t| t.id != task_id);
    let now_ts = Local::now().timestamp();
    let tasks_clone = guard.tasks.clone();
    guard.storage.save_tasks(&tasks_clone)?;
    guard.scheduler.sync_tasks(now_ts, &tasks_clone);
    let _ = app.emit("state-changed", ());
    Ok(tasks_clone)
}

#[tauri::command]
fn set_dnd_minutes(
    app: AppHandle,
    state: State<'_, SharedState>,
    minutes: Option<u32>,
) -> Result<SchedulerSnapshot, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let now_ts = Local::now().timestamp();
    guard.scheduler.set_dnd_minutes(now_ts, minutes);
    let snap = guard
        .scheduler
        .snapshot(now_ts, &guard.tasks, get_system_idle_secs());
    let _ = app.emit("state-changed", ());
    Ok(snap)
}

#[tauri::command]
fn trigger_task_now(
    app: AppHandle,
    state: State<'_, SharedState>,
    task_id: String,
    mode_override: Option<String>,
) -> Result<(), String> {
    let payload = {
        let mut guard = state.lock().map_err(|e| e.to_string())?;
        let Some(mut task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() else {
            return Err("未找到指定提醒任务".to_string());
        };
        if let Some(m) = mode_override {
            task.selected_mode_id = Some(m);
        }
        let today = today_key();
        let today_water = guard.stats.get(&today).map(|s| s.water_ml).unwrap_or(0);
        let pro = is_pro_unlocked(&guard.license);
        let trials_rem = FREE_PRO_TRIAL_LIMIT.saturating_sub(guard.license.free_pro_trials_used);
        let p = ActivePopupPayload {
            privacy_mode: pro && guard.settings.privacy_mode,
            is_pro: pro,
            free_pro_trials_remaining: trials_rem,
            today_water_ml: today_water,
            daily_water_goal_ml: guard.settings.daily_water_goal_ml,
            triggered_at: Local::now().format("%H:%M").to_string(),
            preview_only: true,
            task,
        };
        guard.active_popup = Some(p.clone());
        p
    };

    if payload.is_pro && payload.task.popup_intensity == "overlay" {
        show_break_overlay(&app);
    } else {
        show_hud_popup(&app, false);
    }
    Ok(())
}

#[tauri::command]
fn get_active_popup(state: State<'_, SharedState>) -> Result<Option<ActivePopupPayload>, String> {
    let guard = state.lock().map_err(|e| e.to_string())?;
    Ok(guard.active_popup.clone())
}

#[tauri::command]
fn consume_pro_trial(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<LicenseView, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    if is_pro_unlocked(&guard.license) {
        return Ok(to_license_view(&guard.license));
    }
    if guard.license.free_pro_trials_used >= FREE_PRO_TRIAL_LIMIT {
        return Err("免费进阶体验次数（3 次）已用完，升级 Pro 即可永久解锁全部模式".to_string());
    }
    guard.license.free_pro_trials_used += 1;
    let lic_clone = guard.license.clone();
    guard.storage.save_license(&lic_clone)?;
    if let Some(active) = guard.active_popup.as_mut() {
        active.free_pro_trials_remaining =
            FREE_PRO_TRIAL_LIMIT.saturating_sub(lic_clone.free_pro_trials_used);
    }
    let _ = app.emit("state-changed", ());
    Ok(to_license_view(&lic_clone))
}

#[tauri::command]
fn complete_popup_action(
    app: AppHandle,
    state: State<'_, SharedState>,
    task_id: String,
    action: String, // "complete" | "snooze" | "skip"
    snooze_minutes: Option<u32>,
    water_ml_added: Option<u32>,
    trained_seconds: Option<u32>,
) -> Result<(), String> {
    {
        let mut guard = state.lock().map_err(|e| e.to_string())?;
        let now_ts = Local::now().timestamp();
        let today = today_key();

        match action.as_str() {
            "snooze" => {
                let mins = snooze_minutes.unwrap_or(5);
                guard.scheduler.snooze_task(now_ts, &task_id, mins);
            }
            "skip" => {
                if let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() {
                    let disable_countdown = guard.scheduler.mark_completed_or_skipped(now_ts, &task);
                    if disable_countdown {
                        if let Some(t) = guard.tasks.iter_mut().find(|t| t.id == task_id) {
                            t.enabled = false;
                        }
                        let tasks_clone = guard.tasks.clone();
                        let _ = guard.storage.save_tasks(&tasks_clone);
                    }
                }
            }
            _ => {
                let kind = guard
                    .tasks
                    .iter()
                    .find(|t| t.id == task_id)
                    .map(|t| t.kind.clone())
                    .unwrap_or(TaskKind::Custom);

                if let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() {
                    let disable_countdown = guard.scheduler.mark_completed_or_skipped(now_ts, &task);
                    if disable_countdown {
                        if let Some(t) = guard.tasks.iter_mut().find(|t| t.id == task_id) {
                            t.enabled = false;
                        }
                        let tasks_clone = guard.tasks.clone();
                        let _ = guard.storage.save_tasks(&tasks_clone);
                    }
                }

                let updated_history = guard.storage.record_stat_updater(&today, |st| {
                    st.completed_total += 1;
                    st.active_seconds_trained += trained_seconds.unwrap_or(0);
                    match kind {
                        TaskKind::Hydration => {
                            st.water_ml += water_ml_added.unwrap_or(200);
                        }
                        TaskKind::EyeRest => st.eye_rest_count += 1,
                        TaskKind::Standing => st.standing_count += 1,
                        TaskKind::Kegel => st.kegel_count += 1,
                        TaskKind::CalfRaise => st.calf_raise_count += 1,
                        TaskKind::Custom => st.custom_count += 1,
                    }
                })?;
                guard.stats = updated_history;
            }
        }
        guard.active_popup = None;
    }

    hide_hud_popup(&app);
    let _ = app.emit("state-changed", ());
    Ok(())
}

#[tauri::command]
fn quick_log_water(
    app: AppHandle,
    state: State<'_, SharedState>,
    ml: u32,
) -> Result<DailyStats, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let today = today_key();
    let history = guard.storage.record_stat_updater(&today, |st| {
        st.water_ml += ml;
        st.completed_total += 1;
    })?;
    guard.stats = history;
    let today_stat = guard.stats.get(&today).cloned().unwrap_or_default();
    let _ = app.emit("state-changed", ());
    Ok(today_stat)
}

#[tauri::command]
fn set_hud_size(app: AppHandle, width: f64, height: f64) {
    resize_hud_popup(&app, width, height);
}

#[tauri::command]
fn open_dashboard_from_hud(app: AppHandle) {
    open_or_focus_dashboard(&app);
}

#[tauri::command]
async fn activate_pro_license(
    app: AppHandle,
    state: State<'_, SharedState>,
    license_key: String,
    email: Option<String>,
) -> Result<LicenseView, String> {
    let (settings, trials_used) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        (guard.settings.clone(), guard.license.free_pro_trials_used)
    };

    let activated = activate_license_remote(&license_key, email, &settings, trials_used).await?;

    let view = {
        let mut guard = state.lock().map_err(|e| e.to_string())?;
        guard.storage.save_license(&activated)?;
        guard.license = activated;
        to_license_view(&guard.license)
    };

    let _ = app.emit("state-changed", ());
    Ok(view)
}

#[tauri::command]
async fn deactivate_pro_license(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<LicenseView, String> {
    let (current_lic, settings) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        (guard.license.clone(), guard.settings.clone())
    };

    let cleared = deactivate_license_remote(&current_lic, &settings).await?;

    let view = {
        let mut guard = state.lock().map_err(|e| e.to_string())?;
        guard.storage.save_license(&cleared)?;
        guard.license = cleared;
        guard.settings.privacy_mode = false;
        let _ = guard.storage.save_settings(&guard.settings);
        to_license_view(&guard.license)
    };

    let _ = app.emit("state-changed", ());
    Ok(view)
}

#[tauri::command]
fn export_backup_json(state: State<'_, SharedState>) -> Result<String, String> {
    let guard = state.lock().map_err(|e| e.to_string())?;
    if !is_pro_unlocked(&guard.license) {
        return Err("配置与打卡数据备份导出为 Pro 专属功能".to_string());
    }
    let bundle = serde_json::json!({
        "version": 1,
        "exported_at": Local::now().to_rfc3339(),
        "settings": guard.settings,
        "tasks": guard.tasks,
        "stats": guard.stats,
    });
    serde_json::to_string_pretty(&bundle).map_err(|e| e.to_string())
}

// Tray helper functions
pub fn record_quick_water_from_tray(app: &AppHandle, ml: u32) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            let today = today_key();
            if let Ok(h) = guard.storage.record_stat_updater(&today, |st| {
                st.water_ml += ml;
                st.completed_total += 1;
            }) {
                guard.stats = h;
            }
        }
        let _ = app.emit("state-changed", ());
    }
}

pub fn set_dnd_from_tray(app: &AppHandle, minutes: Option<u32>) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            guard
                .scheduler
                .set_dnd_minutes(Local::now().timestamp(), minutes);
        }
        let _ = app.emit("state-changed", ());
    }
}

pub fn trigger_instant_workout_from_tray(app: &AppHandle, task_id: &str) {
    if let Some(state) = app.try_state::<SharedState>() {
        let mut show_ov = false;
        let mut found = false;
        if let Ok(mut guard) = state.lock() {
            if let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() {
                let today = today_key();
                let today_water = guard.stats.get(&today).map(|s| s.water_ml).unwrap_or(0);
                let pro = is_pro_unlocked(&guard.license);
                let trials_rem =
                    FREE_PRO_TRIAL_LIMIT.saturating_sub(guard.license.free_pro_trials_used);
                show_ov = pro && task.popup_intensity == "overlay";
                guard.active_popup = Some(ActivePopupPayload {
                    privacy_mode: pro && guard.settings.privacy_mode,
                    is_pro: pro,
                    free_pro_trials_remaining: trials_rem,
                    today_water_ml: today_water,
                    daily_water_goal_ml: guard.settings.daily_water_goal_ml,
                    triggered_at: Local::now().format("%H:%M").to_string(),
                    preview_only: true,
                    task,
                });
                found = true;
            }
        }
        if found {
            if show_ov {
                show_break_overlay(app);
            } else {
                show_hud_popup(app, false);
            }
        }
    }
}

fn spawn_background_scheduler(app: AppHandle, shared: SharedState) {
    tauri::async_runtime::spawn(async move {
        // Low-frequency silent license validation check on startup
        {
            let (lic, settings) = {
                let guard = shared.lock().unwrap();
                (guard.license.clone(), guard.settings.clone())
            };
            if let Some(updated) = silent_validate_if_due(&lic, &settings).await {
                if let Ok(mut guard) = shared.lock() {
                    let _ = guard.storage.save_license(&updated);
                    guard.license = updated;
                }
            }
        }

        let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
        loop {
            interval.tick().await;

            let now_ts = Local::now().timestamp();
            let idle_secs = get_system_idle_secs();

            let mut fired_payload: Option<(ActivePopupPayload, bool)> = None;
            let mut tray_title = String::new();
            let mut tray_tooltip = "轻刻 DeskPulse".to_string();
            let mut snap_for_main: Option<SchedulerSnapshot> = None;

            if let Ok(mut guard) = shared.lock() {
                let pro = is_pro_unlocked(&guard.license);
                let smart_idle = pro && guard.settings.smart_idle_reset;
                let fullscreen_dnd =
                    pro && guard.settings.smart_fullscreen_dnd && is_fullscreen_busy();
                let idle_thresh = guard.settings.idle_threshold_secs;
                let tasks_clone = guard.tasks.clone();
                let popup_already_open = guard.active_popup.is_some();

                if !popup_already_open {
                    if let Some(due_task) = guard.scheduler.tick(
                        now_ts,
                        &tasks_clone,
                        idle_secs,
                        idle_thresh,
                        smart_idle,
                        fullscreen_dnd,
                    ) {
                        let today = today_key();
                        let today_water = guard.stats.get(&today).map(|s| s.water_ml).unwrap_or(0);
                        let trials_rem = FREE_PRO_TRIAL_LIMIT
                            .saturating_sub(guard.license.free_pro_trials_used);
                        let use_overlay = pro && due_task.popup_intensity == "overlay";
                        let payload = ActivePopupPayload {
                            privacy_mode: pro && guard.settings.privacy_mode,
                            is_pro: pro,
                            free_pro_trials_remaining: trials_rem,
                            today_water_ml: today_water,
                            daily_water_goal_ml: guard.settings.daily_water_goal_ml,
                            triggered_at: Local::now().format("%H:%M").to_string(),
                            preview_only: false,
                            task: due_task,
                        };
                        guard.active_popup = Some(payload.clone());
                        fired_payload = Some((payload, use_overlay));
                    }
                }

                let snap = guard.scheduler.snapshot(now_ts, &guard.tasks, idle_secs);
                if let Some(dnd_rem) = snap.dnd_remaining_secs {
                    if guard.settings.show_menubar_timer {
                        tray_title = format!(" 🔕{}", format_menubar_short(dnd_rem).trim());
                    }
                    tray_tooltip = format!(
                        "轻刻 DeskPulse · 免打扰中（剩余 {}）",
                        format_remaining_cn(dnd_rem)
                    );
                } else if let (Some(title), Some(rem)) =
                    (&snap.nearest_task_title, snap.nearest_seconds)
                {
                    if guard.settings.show_menubar_timer {
                        tray_title = format_menubar_short(rem);
                    }
                    tray_tooltip = format!(
                        "轻刻 DeskPulse · 下次：{}（{}后）",
                        title,
                        format_remaining_cn(rem)
                    );
                }

                if app.get_webview_window(MAIN_WINDOW_LABEL).is_some() {
                    snap_for_main = Some(snap);
                }
            }

            if let Some(tray) = app.tray_by_id(TRAY_ID) {
                #[cfg(target_os = "macos")]
                {
                    let _ = tray.set_title(Some(&tray_title));
                }
                let _ = tray.set_tooltip(Some(&tray_tooltip));
            }

            if let Some(snap) = snap_for_main {
                let _ = app.emit_to(MAIN_WINDOW_LABEL, "scheduler-tick", snap);
            }

            if let Some((_, use_overlay)) = fired_payload {
                if use_overlay {
                    show_break_overlay(&app);
                } else {
                    show_hud_popup(&app, false);
                }
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("deskpulse"));
            let storage = StoragePaths::new(data_dir);
            let settings = storage.load_settings();
            let tasks = storage.load_tasks();
            let stats = storage.load_stats();
            let license = storage.load_license(&get_device_name());
            let scheduler = SchedulerEngine::new(Local::now().timestamp(), &tasks);

            let shared: SharedState = Arc::new(Mutex::new(AppSharedState {
                storage,
                settings,
                tasks,
                stats,
                license,
                scheduler,
                active_popup: None,
            }));

            app.manage(shared.clone());

            setup_tray(app.handle())?;

            if let Some(main_win) = app.get_webview_window(MAIN_WINDOW_LABEL) {
                attach_main_close_destroy_hook(app.handle().clone(), &main_win);
                // If launched with --minimized (autostart), close initial dashboard to save RAM
                if std::env::args().any(|a| a == "--minimized") {
                    let _ = main_win.close();
                }
            }

            spawn_background_scheduler(app.handle().clone(), shared);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_bootstrap_data,
            update_settings,
            save_task,
            delete_task,
            set_dnd_minutes,
            trigger_task_now,
            get_active_popup,
            consume_pro_trial,
            complete_popup_action,
            quick_log_water,
            set_hud_size,
            open_dashboard_from_hud,
            activate_pro_license,
            deactivate_pro_license,
            export_backup_json,
        ])
        .build(tauri::generate_context!())
        .expect("error while building DeskPulse tauri application");

    app.run(|_app_handle, event| {
        if let RunEvent::ExitRequested { api, code, .. } = event {
            // Keep background tray daemon alive when all WebView windows are destroyed to save RAM!
            if !SHOULD_QUIT.load(Ordering::SeqCst) && code.is_none() {
                api.prevent_exit();
            }
        }
    });
}
