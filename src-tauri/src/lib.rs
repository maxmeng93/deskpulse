pub mod audio;
pub mod idle_and_dnd;
pub mod license;
pub mod media_store;
pub mod models;
pub mod platform_window;
pub mod scheduler;
pub mod storage;
pub mod tray;
pub mod updater;

use chrono::{Local, Timelike};
use idle_and_dnd::{
    disable_windows_background_power_throttling, get_system_idle_secs, get_unbiased_awake_secs,
    init_windows_session_observer, is_fullscreen_busy, is_media_keeping_display_awake,
    is_session_locked,
};
use license::{
    activate_license_remote, deactivate_license_remote, get_device_name, get_hardware_fingerprint,
    silent_validate_if_due, to_license_view, verify_persisted_license, FREE_PRO_TRIAL_LIMIT,
};
use media_store::{
    gc_orphan_user_media, import_user_media_from_bytes, import_user_media_from_path,
    resolve_safe_media_path, serve_dpmedia_http_request,
};
use models::{
    canonical_ledger_key, canonical_quota_unit, evaluate_task_daily_goal,
    ledger_key_for_builtin_kind, record_ledger_progress, ActivePopupPayload, AppSettings,
    CustomTrainingMode, DailyGoalSpec, DailyStats, LicenseView, MediaAsset, PersistedLicense,
    ReminderTask, SchedulerSnapshot, StatsHistory, TaskKind, TriggerConfig, WorkoutLogItem,
};
use platform_window::{
    attach_main_close_destroy_hook, hide_hud_popup, is_any_popup_window_visible,
    open_or_focus_dashboard, resize_hud_popup, show_break_overlay, show_hud_popup_with_height,
    MAIN_WINDOW_LABEL,
};
use scheduler::{format_menubar_short, format_remaining_localized, SchedulerEngine};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use storage::StoragePaths;
use tauri::{AppHandle, Emitter, Manager, RunEvent, State};
use tray::{refresh_tray_menu, setup_tray, TRAY_ID};
use updater::{check_remote_update, download_and_install_remote_update, UpdateCheckInfo};

pub static SHOULD_QUIT: AtomicBool = AtomicBool::new(false);

pub const AUTO_UPDATE_SUCCESS_COOLDOWN_SECS: i64 = 600; // 10 min between successful silent checks
pub const AUTO_UPDATE_FAILURE_RETRY_SECS: i64 = 60;     // 60 sec retry cooldown after offline/transient failure

#[derive(Debug, Clone, Default)]
pub struct AutoUpdateGate {
    pub in_flight: bool,
    pub last_success_ts: Option<i64>,
    pub last_attempt_ts: Option<i64>,
}

impl AutoUpdateGate {
    pub fn try_acquire(&mut self, now_ts: i64, auto_enabled: bool) -> bool {
        if !auto_enabled || self.in_flight {
            return false;
        }
        if let Some(succ_ts) = self.last_success_ts {
            if now_ts.saturating_sub(succ_ts) < AUTO_UPDATE_SUCCESS_COOLDOWN_SECS {
                return false;
            }
        }
        if let Some(att_ts) = self.last_attempt_ts {
            if now_ts.saturating_sub(att_ts) < AUTO_UPDATE_FAILURE_RETRY_SECS {
                return false;
            }
        }
        self.in_flight = true;
        self.last_attempt_ts = Some(now_ts);
        true
    }

    pub fn finish(&mut self, now_ts: i64, succeeded: bool) {
        self.in_flight = false;
        self.last_attempt_ts = Some(now_ts);
        if succeeded {
            self.last_success_ts = Some(now_ts);
        }
    }

    pub fn record_manual_result(&mut self, now_ts: i64, succeeded: bool) {
        self.last_attempt_ts = Some(now_ts);
        if succeeded {
            self.last_success_ts = Some(now_ts);
        }
    }
}

pub struct AppSharedState {
    pub storage: StoragePaths,
    pub settings: AppSettings,
    pub tasks: Vec<ReminderTask>,
    pub stats: StatsHistory,
    pub license: PersistedLicense,
    pub scheduler: SchedulerEngine,
    pub active_popup: Option<ActivePopupPayload>,
    pub active_popup_since_ts: Option<i64>,
    pub latest_update_info: Option<UpdateCheckInfo>,
    pub auto_update_gate: AutoUpdateGate,
    pub pending_workout_kind: Option<TaskKind>,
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
    pub app_version: String,
    pub settings: AppSettings,
    pub tasks: Vec<ReminderTask>,
    pub today_stats: DailyStats,
    pub stats_history: StatsHistory,
    pub license: LicenseView,
    pub scheduler: SchedulerSnapshot,
    pub update_info: Option<UpdateCheckInfo>,
    pub initial_workout_kind: Option<TaskKind>,
}

#[tauri::command]
fn get_bootstrap_data(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<BootstrapData, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let today = today_key();
    let today_stats = guard.stats.get(&today).cloned().unwrap_or(DailyStats {
        date: today,
        ..Default::default()
    });
    let now_ts = Local::now().timestamp();
    let idle = get_system_idle_secs();
    let lang = guard.settings.language.clone();
    let mut snap = guard.scheduler.snapshot_localized_with_stats(
        now_ts,
        &guard.tasks,
        idle,
        &lang,
        Some(&today_stats),
    );
    snap.fullscreen_busy =
        !snap.screen_locked && guard.settings.smart_fullscreen_dnd && is_fullscreen_busy();
    let initial_workout_kind = guard.pending_workout_kind.take();
    Ok(BootstrapData {
        app_version: app.package_info().version.to_string(),
        settings: guard.settings.clone(),
        tasks: guard.tasks.clone(),
        today_stats,
        stats_history: guard.stats.clone(),
        license: to_license_view(&guard.license),
        scheduler: snap,
        update_info: guard.latest_update_info.clone(),
        initial_workout_kind,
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
        // Gate Pro-only settings cleanly on backend (fullscreen DND is free for all tiers)
        new_settings.privacy_mode = false;
        new_settings.smart_idle_reset = false;
    }
    new_settings.fullscreen_dnd_default_migrated = true;
    new_settings.enforce_release_endpoints();
    let water_goal_changed =
        guard.settings.daily_water_goal_ml != new_settings.daily_water_goal_ml;
    let tray_changed = guard.settings.language != new_settings.language
        || guard.settings.smart_fullscreen_dnd != new_settings.smart_fullscreen_dnd;
    guard.storage.save_settings(&new_settings)?;
    guard.settings = new_settings.clone();

    if water_goal_changed {
        let mut tasks_updated = false;
        for t in guard.tasks.iter_mut() {
            if t.id == "builtin-hydration" {
                if let Some(DailyGoalSpec::Quota {
                    ref mut target,
                    ref unit,
                    ..
                }) = t.daily_goal
                {
                    if canonical_quota_unit(unit) == "ml" {
                        *target = new_settings.daily_water_goal_ml.max(200);
                        tasks_updated = true;
                    }
                }
            }
        }
        if tasks_updated {
            let tasks_clone = guard.tasks.clone();
            let _ = guard.storage.save_tasks(&tasks_clone);
        }
    }

    if tray_changed {
        refresh_tray_menu(
            &app,
            &new_settings.language,
            new_settings.smart_fullscreen_dnd,
        );
    }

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

    // User-uploaded media and custom guided training are restricted to non-builtin custom reminders
    if task.builtin {
        task.custom_training = None;
    } else if let Some(ref ct) = task.custom_training {
        let is_effectively_empty =
            ct.mode == CustomTrainingMode::DisplayOnly && ct.media_assets.is_empty();
        if is_effectively_empty {
            task.custom_training = None;
        }
    }

    // Sanitize daily_goal (free for all tiers; one-shot Countdowns do not use recurring daily goals)
    if matches!(task.trigger, TriggerConfig::Countdown { .. }) {
        task.daily_goal = None;
    } else if let Some(ref mut goal) = task.daily_goal {
        match goal {
            DailyGoalSpec::Quota {
                target,
                unit,
                default_step,
                quick_steps,
                ..
            } => {
                *target = (*target).max(1);
                *default_step = (*default_step).max(1);
                *unit = unit.trim().to_string();
                quick_steps.retain(|&s| s > 0);
                quick_steps.dedup();
                if task.id == "builtin-hydration" && canonical_quota_unit(unit) == "ml" {
                    task.water_ml_step = Some(*default_step);
                    if guard.settings.daily_water_goal_ml != *target {
                        guard.settings.daily_water_goal_ml = *target;
                        let _ = guard.storage.save_settings(&guard.settings);
                    }
                }
            }
            DailyGoalSpec::Paced { target_count, .. } => {
                if let Some(c) = target_count {
                    if *c == 0 {
                        *target_count = None;
                    }
                }
            }
        }
    }

    let now_ts = Local::now().timestamp();
    let existing_idx = guard.tasks.iter().position(|t| t.id == task.id);

    if !pro && task.custom_training.is_some() {
        let unchanged_existing = existing_idx
            .and_then(|idx| guard.tasks.get(idx))
            .map(|prev| prev.custom_training == task.custom_training)
            .unwrap_or(false);
        if !unchanged_existing {
            let msg = if guard.settings.language == "en" {
                "PRO_CUSTOM_MEDIA:Custom training media and guided steps require DeskPulse Pro."
            } else {
                "PRO_CUSTOM_MEDIA:自定义示例媒体与分段计时跟练为 Pro 专属权益，升级后即可解锁。"
            };
            return Err(msg.to_string());
        }
    }

    if !task.builtin && task.enabled && !pro {
        let enabled_custom_count = guard
            .tasks
            .iter()
            .filter(|t| !t.builtin && t.enabled && t.id != task.id)
            .count();
        if enabled_custom_count >= 3 {
            let msg = if guard.settings.language == "en" {
                "PRO_LIMIT_CUSTOM_3:Free tier supports up to 3 active custom rules. Upgrade to Pro for unlimited rules."
            } else {
                "PRO_LIMIT_CUSTOM_3:免费版最多同时启用 3 条自定义规则，升级 Pro 解锁无限制"
            };
            return Err(msg.to_string());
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
    gc_orphan_user_media(&guard.storage, &tasks_clone, 1800);
    guard.scheduler.reschedule_task(now_ts, &task);
    let _ = guard
        .storage
        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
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
        return Err(if guard.settings.language == "en" {
            "Built-in modules cannot be deleted.".to_string()
        } else {
            "内置模块不可删除。".to_string()
        });
    }
    let removed_task = guard.tasks.iter().find(|t| t.id == task_id).cloned();
    guard.tasks.retain(|t| t.id != task_id);
    let now_ts = Local::now().timestamp();
    let tasks_clone = guard.tasks.clone();
    guard.storage.save_tasks(&tasks_clone)?;

    // Immediately clean up user-uploaded media files that belonged exclusively to the deleted task
    if let Some(deleted) = removed_task {
        if let Some(ct) = deleted.custom_training {
            let media_root = guard.storage.media_dir();
            for asset in ct.media_assets {
                if let Some(rel) = asset.local_rel_path {
                    let still_used = tasks_clone.iter().any(|t| {
                        t.custom_training
                            .as_ref()
                            .map(|other_ct| {
                                other_ct
                                    .media_assets
                                    .iter()
                                    .any(|a| a.local_rel_path.as_deref() == Some(rel.as_str()))
                            })
                            .unwrap_or(false)
                    });
                    if !still_used {
                        if let Some(safe_path) = resolve_safe_media_path(&media_root, &rel) {
                            let _ = std::fs::remove_file(safe_path);
                        }
                    }
                }
            }
        }
    }
    gc_orphan_user_media(&guard.storage, &tasks_clone, 1800);

    guard.scheduler.sync_tasks(now_ts, &tasks_clone);
    let _ = guard
        .storage
        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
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
    let _ = guard
        .storage
        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
    let lang = guard.settings.language.clone();
    let today = today_key();
    let today_stat = guard.stats.get(&today);
    let snap = guard.scheduler.snapshot_localized_with_stats(
        now_ts,
        &guard.tasks,
        get_system_idle_secs(),
        &lang,
        today_stat,
    );
    let _ = app.emit("state-changed", ());
    Ok(snap)
}

fn new_popup_session_id() -> String {
    uuid::Uuid::new_v4().to_string()
}

fn build_active_popup_payload(
    guard: &AppSharedState,
    task: ReminderTask,
    preview_only: bool,
) -> ActivePopupPayload {
    let today = today_key();
    let today_stat = guard.stats.get(&today);
    let today_water = today_stat.map(|s| s.water_ml).unwrap_or(0);
    let pro = is_pro_unlocked(&guard.license);
    let trials_rem = FREE_PRO_TRIAL_LIMIT.saturating_sub(guard.license.free_pro_trials_used);
    let eval = evaluate_task_daily_goal(&task, today_stat, &guard.settings.language);
    ActivePopupPayload {
        session_id: new_popup_session_id(),
        language: guard.settings.language.clone(),
        privacy_mode: pro && guard.settings.privacy_mode,
        animation_style: guard.settings.animation_style.clone(),
        sound_enabled: guard.settings.sound_enabled,
        sound_volume: guard.settings.sound_volume,
        is_pro: pro,
        free_pro_trials_remaining: trials_rem,
        today_water_ml: today_water,
        daily_water_goal_ml: guard.settings.daily_water_goal_ml,
        goal_progress_current: eval.current,
        goal_progress_target: eval.target,
        goal_progress_unit: eval.unit,
        triggered_at: Local::now().format("%H:%M").to_string(),
        preview_only,
        task,
    }
}

fn initial_hud_height_for_task(task: &ReminderTask) -> f64 {
    let goal_extra = if task.daily_goal.is_some() && task.kind != TaskKind::Hydration {
        34.0
    } else {
        0.0
    };
    if !task.builtin {
        if let Some(ref ct) = task.custom_training {
            if !ct.media_assets.is_empty() {
                if ct.mode == CustomTrainingMode::Guided && !ct.phases.is_empty() {
                    return 472.0 + goal_extra;
                }
                return 444.0 + goal_extra;
            }
        }
    }
    276.0 + goal_extra
}

/// When an unacknowledged scheduled popup (`preview_only == false`) is preempted by a manual
/// preview/workout launch, re-queue it (`+60s`, `snoozed = true`) so one-shot Countdowns or due
/// reminders never become orphaned with `next_fire_ts == None` ("Pending").
fn retire_replaced_active_popup(guard: &mut AppSharedState, now_ts: i64) {
    guard.active_popup_since_ts = None;
    if let Some(prev) = guard.active_popup.take() {
        if !prev.preview_only {
            guard.scheduler.requeue_interrupted_due_task(now_ts, &prev.task);
            let _ = guard
                .storage
                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
        }
    }
}

/// When the user explicitly jumps from an active scheduled popup to the Dashboard Studio
/// (or closes a popup window externally via `Alt+F4`), finalize that reminder's lifecycle.
fn acknowledge_popup_on_dashboard_jump(guard: &mut AppSharedState, now_ts: i64) {
    guard.active_popup_since_ts = None;
    if let Some(prev) = guard.active_popup.take() {
        if !prev.preview_only {
            let task_id = prev.task.id.clone();
            let matched = guard
                .tasks
                .iter()
                .find(|t| t.id == task_id)
                .cloned()
                .unwrap_or(prev.task);
            let disable_countdown = guard.scheduler.mark_completed_or_skipped(now_ts, &matched);
            if disable_countdown {
                if let Some(t) = guard.tasks.iter_mut().find(|t| t.id == task_id) {
                    t.enabled = false;
                }
                let tasks_clone = guard.tasks.clone();
                let _ = guard.storage.save_tasks(&tasks_clone);
            }
            let _ = guard
                .storage
                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
        }
    }
}

/// Called if building a popup WebView window fails so `active_popup` is immediately cleared and
/// re-queued (`+60s`) rather than permanently blocking future reminders.
pub fn recover_failed_popup_presentation(app: &AppHandle, failed_session_id: &str) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            let matches = guard
                .active_popup
                .as_ref()
                .map(|p| failed_session_id.is_empty() || p.session_id == failed_session_id)
                .unwrap_or(false);
            if matches {
                let now_ts = Local::now().timestamp();
                retire_replaced_active_popup(&mut guard, now_ts);
            }
        }
    }
}

/// Called when `reminder-hud` or `break-overlay` is destroyed (e.g. `Alt+F4` or WebView crash).
/// Normal button actions already consume `active_popup` beforehand, so this is a no-op except when
/// a popup window was closed externally without calling `complete_popup_action`.
pub fn on_popup_window_destroyed(app: &AppHandle, destroyed_session_id: &str) {
    if destroyed_session_id.is_empty() {
        return;
    }
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            let matches = guard
                .active_popup
                .as_ref()
                .map(|p| p.session_id == destroyed_session_id)
                .unwrap_or(false);
            if matches {
                let now_ts = Local::now().timestamp();
                acknowledge_popup_on_dashboard_jump(&mut guard, now_ts);
            }
        }
    }
}

fn present_active_popup(app: &AppHandle, payload: &ActivePopupPayload) {
    if !payload.preview_only && is_session_locked() {
        recover_failed_popup_presentation(app, &payload.session_id);
        return;
    }
    let sid = payload.session_id.clone();
    if payload.is_pro && payload.task.popup_intensity == "overlay" {
        show_break_overlay(app, sid);
    } else {
        show_hud_popup_with_height(app, initial_hud_height_for_task(&payload.task), sid);
    }
    if payload.sound_enabled && payload.task.sound != "mute" {
        audio::play_notification_sound(app, &payload.task.sound, payload.sound_volume);
    }
}

fn format_tray_tooltip_remaining(secs: i64, lang: &str) -> String {
    if cfg!(target_os = "macos") {
        return format_remaining_localized(secs, lang);
    }
    let en = lang == "en";
    if secs <= 0 {
        if en {
            "due now".to_string()
        } else {
            "即将提醒".to_string()
        }
    } else if secs < 60 {
        if en {
            "< 1 min".to_string()
        } else {
            "< 1 分钟".to_string()
        }
    } else if secs < 3600 {
        let mins = (secs + 59) / 60;
        if en {
            format!("{mins} min")
        } else {
            format!("{mins} 分钟")
        }
    } else {
        format_remaining_localized(secs, lang)
    }
}

#[tauri::command]
fn play_synth_audio(app: AppHandle, kind: String, id: String, volume: f32) {
    if is_session_locked() {
        return;
    }
    if kind == "cue" {
        audio::play_phase_cue(&app, &id, volume);
    } else {
        audio::play_notification_sound(&app, &id, volume);
    }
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
            return Err(if guard.settings.language == "en" {
                "Task not found.".to_string()
            } else {
                "未找到对应提醒。".to_string()
            });
        };
        let now_ts = Local::now().timestamp();
        retire_replaced_active_popup(&mut guard, now_ts);

        if let Some(m) = mode_override {
            task.selected_mode_id = Some(m);
        }
        let p = build_active_popup_payload(&guard, task, true);
        guard.active_popup = Some(p.clone());
        guard.active_popup_since_ts = Some(now_ts);
        p
    };

    present_active_popup(&app, &payload);
    let _ = app.emit("state-changed", ());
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
        let msg = if guard.settings.language == "en" {
            "3 free Pro trials used. Upgrade to Pro to unlock all modes."
        } else {
            "3 次免费体验已用完，升级 Pro 解锁全部进阶模式"
        };
        return Err(msg.to_string());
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

fn append_stat_log_and_hour(st: &mut DailyStats, hour: usize, item: WorkoutLogItem) {
    if st.hourly_counts.len() < 24 {
        st.hourly_counts.resize(24, 0);
    }
    if hour < 24 {
        st.hourly_counts[hour] += 1;
    }
    st.logs.push(item);
    if st.logs.len() > 60 {
        let excess = st.logs.len() - 60;
        st.logs.drain(0..excess);
    }
}

fn consume_matching_popup_session(
    slot: &mut Option<ActivePopupPayload>,
    session_id: Option<&str>,
    task_id: &str,
) -> Option<ActivePopupPayload> {
    let active = slot.as_ref()?;
    if active.task.id != task_id {
        return None;
    }
    if !active.session_id.is_empty() {
        let req_sid = session_id.map(str::trim).filter(|s| !s.is_empty())?;
        if active.session_id != req_sid {
            return None;
        }
    }
    slot.take()
}

fn apply_completed_popup_timer_policy(
    scheduler: &mut SchedulerEngine,
    storage: &StoragePaths,
    tasks: &mut [ReminderTask],
    now_ts: i64,
    task_id: &str,
    ledger_key: &str,
    preview_only: bool,
) {
    if !preview_only {
        if let Some(task) = tasks.iter().find(|t| t.id == task_id).cloned() {
            let disable_countdown = scheduler.mark_completed_or_skipped(now_ts, &task);
            if disable_countdown {
                if let Some(t) = tasks.iter_mut().find(|t| t.id == task_id) {
                    t.enabled = false;
                }
                let _ = storage.save_tasks(tasks);
            }
        }
    }
    // Reset running interval timers for tasks sharing `ledger_key` that opt into `reset_timer_on_log`.
    // For manually launched sessions (`preview_only == true`), tasks with `reset_timer_on_log == false`
    // keep their existing countdown untouched.
    scheduler.reset_intervals_for_ledger(now_ts, tasks, ledger_key);
}

#[tauri::command]
fn complete_popup_action(
    app: AppHandle,
    state: State<'_, SharedState>,
    session_id: Option<String>,
    task_id: String,
    action: String, // "complete" | "snooze" | "skip"
    snooze_minutes: Option<u32>,
    water_ml_added: Option<u32>,
    progress_delta: Option<u32>,
    trained_seconds: Option<u32>,
    mode_name: Option<String>,
) -> Result<(), String> {
    {
        let mut guard = state.lock().map_err(|e| e.to_string())?;
        // Atomically validate and consume the active popup session once (idempotent against
        // duplicate clicks or late completion timers firing after close/replacement).
        let Some(consumed) =
            consume_matching_popup_session(&mut guard.active_popup, session_id.as_deref(), &task_id)
        else {
            return Ok(());
        };
        guard.active_popup_since_ts = None;

        let now_ts = Local::now().timestamp();
        let today = today_key();

        match action.as_str() {
            "snooze" => {
                let mins = snooze_minutes.unwrap_or(5);
                guard.scheduler.snooze_task(now_ts, &task_id, mins);
            }
            "skip" => {
                if !consumed.preview_only {
                    if let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() {
                        let disable_countdown =
                            guard.scheduler.mark_completed_or_skipped(now_ts, &task);
                        if disable_countdown {
                            if let Some(t) = guard.tasks.iter_mut().find(|t| t.id == task_id) {
                                t.enabled = false;
                            }
                            let tasks_clone = guard.tasks.clone();
                            let _ = guard.storage.save_tasks(&tasks_clone);
                        }
                    }
                }
            }
            _ => {
                let matched_task = guard.tasks.iter().find(|t| t.id == task_id).cloned();
                let kind = matched_task
                    .as_ref()
                    .map(|t| t.kind.clone())
                    .unwrap_or(TaskKind::Custom);
                let task_title = matched_task
                    .as_ref()
                    .map(|t| t.title.clone())
                    .unwrap_or_else(|| "健康打卡".to_string());
                let ledger_key = matched_task
                    .as_ref()
                    .map(canonical_ledger_key)
                    .unwrap_or_else(|| task_id.clone());
                let default_step = matched_task
                    .as_ref()
                    .and_then(|t| t.daily_goal.as_ref().map(|g| g.default_delta()))
                    .unwrap_or_else(|| {
                        if kind == TaskKind::Hydration {
                            matched_task
                                .as_ref()
                                .and_then(|t| t.water_ml_step)
                                .unwrap_or(200)
                        } else {
                            1
                        }
                    });

                let AppSharedState {
                    ref mut scheduler,
                    ref storage,
                    ref mut tasks,
                    ..
                } = *guard;
                apply_completed_popup_timer_policy(
                    scheduler,
                    storage,
                    tasks,
                    now_ts,
                    &task_id,
                    &ledger_key,
                    consumed.preview_only,
                );

                let now_dt = Local::now();
                let hour = now_dt.hour() as usize;
                let time_str = now_dt.format("%H:%M").to_string();
                let dur = trained_seconds.unwrap_or(0);
                let resolved_delta = progress_delta.or(water_ml_added).unwrap_or(default_step);
                let is_ml_hydration_ledger =
                    kind == TaskKind::Hydration && ledger_key == "hydration";
                let water_added = if kind == TaskKind::Hydration {
                    if let Some(ml) = water_ml_added {
                        ml
                    } else if is_ml_hydration_ledger {
                        progress_delta.unwrap_or_else(|| {
                            matched_task
                                .as_ref()
                                .and_then(|t| t.water_ml_step)
                                .unwrap_or(200)
                        })
                    } else {
                        matched_task
                            .as_ref()
                            .and_then(|t| t.water_ml_step)
                            .unwrap_or(200)
                    }
                } else {
                    0
                };

                let updated_history = guard.storage.record_stat_updater(&today, |st| {
                    st.completed_total += 1;
                    st.active_seconds_trained += dur;
                    match kind {
                        TaskKind::Hydration => {
                            st.water_ml += water_added;
                        }
                        TaskKind::EyeRest => st.eye_rest_count += 1,
                        TaskKind::Cervical => st.cervical_count += 1,
                        TaskKind::Wrist => st.wrist_count += 1,
                        TaskKind::UpperBack => st.upper_back_count += 1,
                        TaskKind::Standing => st.standing_count += 1,
                        TaskKind::Kegel => st.kegel_count += 1,
                        TaskKind::CalfRaise => st.calf_raise_count += 1,
                        TaskKind::Breathing => st.breathing_count += 1,
                        TaskKind::MicroCheck => st.micro_check_count += 1,
                        TaskKind::ChairSquat => st.chair_squat_count += 1,
                        TaskKind::HipFlexor => st.hip_flexor_count += 1,
                        TaskKind::ThoracicRotation => st.thoracic_rotation_count += 1,
                        TaskKind::AnklePump => st.ankle_pump_count += 1,
                        TaskKind::Custom => st.custom_count += 1,
                    }
                    let ledger_val = if is_ml_hydration_ledger {
                        water_added
                    } else {
                        resolved_delta
                    };
                    record_ledger_progress(st, &ledger_key, ledger_val, &time_str);
                    append_stat_log_and_hour(
                        st,
                        hour,
                        WorkoutLogItem {
                            time: time_str,
                            kind,
                            title: task_title,
                            mode_name,
                            duration_secs: dur,
                            water_ml: water_added,
                        },
                    );
                })?;
                guard.stats = updated_history;
            }
        }
        let _ = guard
            .storage
            .save_scheduler_state(&guard.scheduler.export_state(now_ts));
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
    let now_dt = Local::now();
    let now_ts = now_dt.timestamp();
    let today = today_key();
    let hour = now_dt.hour() as usize;
    let time_str = now_dt.format("%H:%M").to_string();
    let water_title = if guard.settings.language == "en" {
        "Hydration".to_string()
    } else {
        "饮水记录".to_string()
    };
    let history = guard.storage.record_stat_updater(&today, |st| {
        st.water_ml += ml;
        st.completed_total += 1;
        record_ledger_progress(st, "hydration", ml, &time_str);
        append_stat_log_and_hour(
            st,
            hour,
            WorkoutLogItem {
                time: time_str,
                kind: TaskKind::Hydration,
                title: water_title,
                mode_name: None,
                duration_secs: 0,
                water_ml: ml,
            },
        );
    })?;
    guard.stats = history;
    let tasks_clone = guard.tasks.clone();
    guard
        .scheduler
        .reset_intervals_for_ledger(now_ts, &tasks_clone, "hydration");
    let _ = guard
        .storage
        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
    let today_stat = guard.stats.get(&today).cloned().unwrap_or_default();
    let _ = app.emit("state-changed", ());
    Ok(today_stat)
}

#[tauri::command]
fn quick_log_task_progress(
    app: AppHandle,
    state: State<'_, SharedState>,
    task_id: String,
    delta: Option<u32>,
) -> Result<DailyStats, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() else {
        return Err("Task not found".to_string());
    };
    let now_dt = Local::now();
    let now_ts = now_dt.timestamp();
    let today = today_key();
    let hour = now_dt.hour() as usize;
    let time_str = now_dt.format("%H:%M").to_string();
    let ledger_key = canonical_ledger_key(&task);
    let step = delta.unwrap_or_else(|| {
        task.daily_goal
            .as_ref()
            .map(|g| g.default_delta())
            .unwrap_or_else(|| {
                if task.kind == TaskKind::Hydration {
                    task.water_ml_step.unwrap_or(200)
                } else {
                    1
                }
            })
    });
    let is_ml_hydration_ledger =
        task.kind == TaskKind::Hydration && ledger_key == "hydration";
    let water_added = if task.kind == TaskKind::Hydration {
        if is_ml_hydration_ledger {
            match task.daily_goal {
                Some(DailyGoalSpec::Quota { .. }) | None => step,
                Some(DailyGoalSpec::Paced { .. }) => task.water_ml_step.unwrap_or(200),
            }
        } else {
            task.water_ml_step.unwrap_or(200)
        }
    } else {
        0
    };
    let kind = task.kind.clone();
    let title = task.title.clone();

    let history = guard.storage.record_stat_updater(&today, |st| {
        st.completed_total += 1;
        match kind {
            TaskKind::Hydration => st.water_ml += water_added,
            TaskKind::EyeRest => st.eye_rest_count += 1,
            TaskKind::Cervical => st.cervical_count += 1,
            TaskKind::Wrist => st.wrist_count += 1,
            TaskKind::UpperBack => st.upper_back_count += 1,
            TaskKind::Standing => st.standing_count += 1,
            TaskKind::Kegel => st.kegel_count += 1,
            TaskKind::CalfRaise => st.calf_raise_count += 1,
            TaskKind::Breathing => st.breathing_count += 1,
            TaskKind::MicroCheck => st.micro_check_count += 1,
            TaskKind::ChairSquat => st.chair_squat_count += 1,
            TaskKind::HipFlexor => st.hip_flexor_count += 1,
            TaskKind::ThoracicRotation => st.thoracic_rotation_count += 1,
            TaskKind::AnklePump => st.ankle_pump_count += 1,
            TaskKind::Custom => st.custom_count += 1,
        }
        let ledger_val = if is_ml_hydration_ledger {
            water_added
        } else {
            step.max(1)
        };
        record_ledger_progress(st, &ledger_key, ledger_val, &time_str);
        append_stat_log_and_hour(
            st,
            hour,
            WorkoutLogItem {
                time: time_str,
                kind,
                title,
                mode_name: None,
                duration_secs: 0,
                water_ml: water_added,
            },
        );
    })?;
    guard.stats = history;
    let tasks_clone = guard.tasks.clone();
    guard
        .scheduler
        .reset_intervals_for_ledger(now_ts, &tasks_clone, &ledger_key);
    let _ = guard
        .storage
        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
    let today_stat = guard.stats.get(&today).cloned().unwrap_or_default();
    let _ = app.emit("state-changed", ());
    Ok(today_stat)
}

#[tauri::command]
fn log_manual_workout(
    app: AppHandle,
    state: State<'_, SharedState>,
    kind: TaskKind,
    title: String,
    mode_name: Option<String>,
    duration_secs: u32,
) -> Result<DailyStats, String> {
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let now_dt = Local::now();
    let now_ts = now_dt.timestamp();
    let today = today_key();
    let hour = now_dt.hour() as usize;
    let time_str = now_dt.format("%H:%M").to_string();
    let builtin_ledger = ledger_key_for_builtin_kind(&kind);

    let history = guard.storage.record_stat_updater(&today, |st| {
        st.completed_total += 1;
        st.active_seconds_trained += duration_secs;
        match kind {
            TaskKind::Hydration => st.water_ml += 200,
            TaskKind::EyeRest => st.eye_rest_count += 1,
            TaskKind::Cervical => st.cervical_count += 1,
            TaskKind::Wrist => st.wrist_count += 1,
            TaskKind::UpperBack => st.upper_back_count += 1,
            TaskKind::Standing => st.standing_count += 1,
            TaskKind::Kegel => st.kegel_count += 1,
            TaskKind::CalfRaise => st.calf_raise_count += 1,
            TaskKind::Breathing => st.breathing_count += 1,
            TaskKind::MicroCheck => st.micro_check_count += 1,
            TaskKind::ChairSquat => st.chair_squat_count += 1,
            TaskKind::HipFlexor => st.hip_flexor_count += 1,
            TaskKind::ThoracicRotation => st.thoracic_rotation_count += 1,
            TaskKind::AnklePump => st.ankle_pump_count += 1,
            TaskKind::Custom => st.custom_count += 1,
        }
        if let Some(lkey) = builtin_ledger {
            let val = if kind == TaskKind::Hydration { 200 } else { 1 };
            record_ledger_progress(st, lkey, val, &time_str);
        }
        append_stat_log_and_hour(
            st,
            hour,
            WorkoutLogItem {
                time: time_str,
                kind,
                title,
                mode_name,
                duration_secs,
                water_ml: 0,
            },
        );
    })?;
    guard.stats = history;
    if let Some(lkey) = builtin_ledger {
        let tasks_clone = guard.tasks.clone();
        guard
            .scheduler
            .reset_intervals_for_ledger(now_ts, &tasks_clone, lkey);
        let _ = guard
            .storage
            .save_scheduler_state(&guard.scheduler.export_state(now_ts));
    }
    let today_stat = guard.stats.get(&today).cloned().unwrap_or_default();
    let _ = app.emit("state-changed", ());
    Ok(today_stat)
}

#[tauri::command]
fn import_user_media_path(
    state: State<'_, SharedState>,
    source_path: String,
) -> Result<MediaAsset, String> {
    let (base_dir, lang) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        if !is_pro_unlocked(&guard.license) {
            return Err(if guard.settings.language == "en" {
                "PRO_CUSTOM_MEDIA:Custom training media requires DeskPulse Pro.".to_string()
            } else {
                "PRO_CUSTOM_MEDIA:上传自定义示例媒体为 Pro 专属权益。".to_string()
            });
        }
        (guard.storage.base_dir.clone(), guard.settings.language.clone())
    };
    let storage = StoragePaths::new(base_dir);
    import_user_media_from_path(&storage, std::path::Path::new(&source_path), &lang)
}

#[tauri::command]
fn import_user_media_raw(
    state: State<'_, SharedState>,
    request: tauri::ipc::Request<'_>,
) -> Result<MediaAsset, String> {
    let (base_dir, lang) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        if !is_pro_unlocked(&guard.license) {
            return Err(if guard.settings.language == "en" {
                "PRO_CUSTOM_MEDIA:Custom training media requires DeskPulse Pro.".to_string()
            } else {
                "PRO_CUSTOM_MEDIA:上传自定义示例媒体为 Pro 专属权益。".to_string()
            });
        }
        (guard.storage.base_dir.clone(), guard.settings.language.clone())
    };

    let filename_hint = request
        .headers()
        .get("x-file-name")
        .and_then(|v| v.to_str().ok())
        .map(|s| {
            url::form_urlencoded::parse(format!("f={s}").as_bytes())
                .next()
                .map(|(_, val)| val.into_owned())
                .unwrap_or_else(|| s.to_string())
        });

    let storage = StoragePaths::new(base_dir);
    match request.body() {
        tauri::ipc::InvokeBody::Raw(bytes) => {
            import_user_media_from_bytes(&storage, bytes, filename_hint.as_deref(), &lang)
        }
        tauri::ipc::InvokeBody::Json(val) => {
            if let Some(arr) = val.get("bytes").and_then(|b| b.as_array()) {
                let mut raw = Vec::with_capacity(arr.len());
                for item in arr {
                    let b = item.as_u64().unwrap_or(0) as u8;
                    raw.push(b);
                }
                import_user_media_from_bytes(&storage, &raw, filename_hint.as_deref(), &lang)
            } else {
                Err(if lang == "en" {
                    "Invalid binary upload payload.".to_string()
                } else {
                    "无效的媒体上传数据。".to_string()
                })
            }
        }
    }
}

#[tauri::command]
fn set_hud_size(app: AppHandle, width: f64, height: f64) {
    resize_hud_popup(&app, width, height);
}

#[tauri::command]
fn open_dashboard_from_hud(
    app: AppHandle,
    state: State<'_, SharedState>,
    kind: Option<TaskKind>,
) {
    if let Ok(mut guard) = state.lock() {
        let now_ts = Local::now().timestamp();
        guard.pending_workout_kind = kind.clone();
        acknowledge_popup_on_dashboard_jump(&mut guard, now_ts);
    }
    hide_hud_popup(&app);
    open_or_focus_dashboard(&app);
    let _ = app.emit("state-changed", ());
    if let Some(k) = kind {
        let app_clone = app.clone();
        tauri::async_runtime::spawn(async move {
            tokio::time::sleep(std::time::Duration::from_millis(120)).await;
            let _ = app_clone.emit("navigate-to-workout", k);
        });
    }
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
        return Err(if guard.settings.language == "en" {
            "Data export requires Pro.".to_string()
        } else {
            "数据导出为 Pro 功能。".to_string()
        });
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

#[tauri::command]
async fn check_app_update(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<UpdateCheckInfo, String> {
    let (mirror, lang) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        let mirror = guard.settings.update_mirror_override();
        (mirror, guard.settings.language.clone())
    };
    let info = check_remote_update(&app, mirror, &lang).await;
    if let Ok(mut guard) = state.lock() {
        let now_ts = Local::now().timestamp();
        guard
            .auto_update_gate
            .record_manual_result(now_ts, info.error_hint.is_none());
        guard.latest_update_info = Some(info.clone());
    }
    let _ = app.emit("state-changed", ());
    Ok(info)
}

#[tauri::command]
async fn install_app_update(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<String, String> {
    let (mirror, lang) = {
        let guard = state.lock().map_err(|e| e.to_string())?;
        let mirror = guard.settings.update_mirror_override();
        (mirror, guard.settings.language.clone())
    };
    download_and_install_remote_update(&app, mirror, &lang).await
}

#[tauri::command]
fn quit_and_restart_app(app: AppHandle, state: State<'_, SharedState>) {
    if let Ok(guard) = state.lock() {
        let now_ts = Local::now().timestamp();
        let _ = guard
            .storage
            .save_scheduler_state(&guard.scheduler.export_state(now_ts));
    }
    // Release the menu-bar exit lock first so Tauri allows clean daemon shutdown before restarting
    SHOULD_QUIT.store(true, Ordering::SeqCst);
    app.restart();
}

pub fn trigger_update_check_from_tray(app: &AppHandle) {
    open_or_focus_dashboard(app);
    let app_clone = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_millis(260)).await;
        let _ = app_clone.emit("navigate-to-updater", ());
        if let Some(shared) = app_clone.try_state::<SharedState>() {
            let (mirror, lang) = shared
                .lock()
                .ok()
                .map(|g| {
                    let mirror = g.settings.update_mirror_override();
                    (mirror, g.settings.language.clone())
                })
                .unwrap_or_else(|| (None, "zh-CN".to_string()));
            let info = check_remote_update(&app_clone, mirror, &lang).await;
            if let Ok(mut g) = shared.lock() {
                let now_ts = Local::now().timestamp();
                g.auto_update_gate
                    .record_manual_result(now_ts, info.error_hint.is_none());
                g.latest_update_info = Some(info);
            }
            let _ = app_clone.emit("state-changed", ());
        }
    });
}

/// Runs a non-intrusive, throttled background update check (on launch and whenever the user
/// brings DeskPulse to the foreground after cooldown).
pub fn maybe_trigger_silent_update_check(app: &AppHandle, delay_ms: u64) {
    let app_bg = app.clone();
    tauri::async_runtime::spawn(async move {
        if delay_ms > 0 {
            tokio::time::sleep(std::time::Duration::from_millis(delay_ms)).await;
        }
        let Some(shared) = app_bg.try_state::<SharedState>() else {
            return;
        };
        let check_params = {
            let Ok(mut g) = shared.lock() else {
                return;
            };
            let now_ts = Local::now().timestamp();
            let auto_enabled = g.settings.auto_check_updates;
            if !g.auto_update_gate.try_acquire(now_ts, auto_enabled) {
                return;
            }
            let mirror = g.settings.update_mirror_override();
            (mirror, g.settings.language.clone())
        };

        let info = check_remote_update(&app_bg, check_params.0, &check_params.1).await;
        let succeeded = info.error_hint.is_none();
        let mut should_emit = false;
        if let Ok(mut g) = shared.lock() {
            let done_ts = Local::now().timestamp();
            g.auto_update_gate.finish(done_ts, succeeded);
            if succeeded {
                g.latest_update_info = Some(info);
                should_emit = true;
            }
        }
        if should_emit {
            let _ = app_bg.emit("state-changed", ());
        }
    });
}

// Tray helper functions
pub fn record_quick_water_from_tray(app: &AppHandle, ml: u32) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            let now_dt = Local::now();
            let now_ts = now_dt.timestamp();
            let today = today_key();
            let hour = now_dt.hour() as usize;
            let time_str = now_dt.format("%H:%M").to_string();
            let water_title = if guard.settings.language == "en" {
                "Hydration".to_string()
            } else {
                "饮水记录".to_string()
            };
            if let Ok(h) = guard.storage.record_stat_updater(&today, |st| {
                st.water_ml += ml;
                st.completed_total += 1;
                record_ledger_progress(st, "hydration", ml, &time_str);
                append_stat_log_and_hour(
                    st,
                    hour,
                    WorkoutLogItem {
                        time: time_str,
                        kind: TaskKind::Hydration,
                        title: water_title,
                        mode_name: None,
                        duration_secs: 0,
                        water_ml: ml,
                    },
                );
            }) {
                guard.stats = h;
            }
            let tasks_clone = guard.tasks.clone();
            guard
                .scheduler
                .reset_intervals_for_ledger(now_ts, &tasks_clone, "hydration");
            let _ = guard
                .storage
                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
        }
        let _ = app.emit("state-changed", ());
    }
}

pub fn set_dnd_from_tray(app: &AppHandle, minutes: Option<u32>) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(mut guard) = state.lock() {
            let now_ts = Local::now().timestamp();
            guard.scheduler.set_dnd_minutes(now_ts, minutes);
            let _ = guard
                .storage
                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
        }
        let _ = app.emit("state-changed", ());
    }
}

pub fn toggle_fullscreen_dnd_from_tray(app: &AppHandle) {
    if let Some(state) = app.try_state::<SharedState>() {
        let mut refresh_args: Option<(String, bool)> = None;
        if let Ok(mut guard) = state.lock() {
            guard.settings.smart_fullscreen_dnd = !guard.settings.smart_fullscreen_dnd;
            guard.settings.fullscreen_dnd_default_migrated = true;
            let _ = guard.storage.save_settings(&guard.settings);
            refresh_args = Some((
                guard.settings.language.clone(),
                guard.settings.smart_fullscreen_dnd,
            ));
        }
        if let Some((lang, enabled)) = refresh_args {
            refresh_tray_menu(app, &lang, enabled);
        }
        let _ = app.emit("state-changed", ());
    }
}

pub fn persist_scheduler_on_exit(app: &AppHandle) {
    if let Some(state) = app.try_state::<SharedState>() {
        if let Ok(guard) = state.lock() {
            let now_ts = Local::now().timestamp();
            let _ = guard
                .storage
                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
        }
    }
}

pub fn trigger_instant_workout_from_tray(app: &AppHandle, task_id: &str) {
    if let Some(state) = app.try_state::<SharedState>() {
        let mut fired: Option<ActivePopupPayload> = None;
        if let Ok(mut guard) = state.lock() {
            if let Some(task) = guard.tasks.iter().find(|t| t.id == task_id).cloned() {
                let now_ts = Local::now().timestamp();
                retire_replaced_active_popup(&mut guard, now_ts);

                let payload = build_active_popup_payload(&guard, task, true);
                guard.active_popup = Some(payload.clone());
                guard.active_popup_since_ts = Some(now_ts);
                fired = Some(payload);
            }
        }
        if let Some(ref payload) = fired {
            present_active_popup(app, payload);
        }
    }
}

fn spawn_background_scheduler(app: AppHandle, shared: SharedState) {
    // Non-intrusive background update check 10s after launch
    maybe_trigger_silent_update_check(&app, 10_000);

    // Defer low-priority orphan media GC and 7-day silent license revalidation by 5s so
    // cold-start disk & network I/O never competes with initial Dashboard rendering.
    let shared_for_maint = shared.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_secs(5)).await;
        let (storage_dir, tasks_snapshot, lic, settings) = {
            let Ok(guard) = shared_for_maint.lock() else {
                return;
            };
            (
                guard.storage.base_dir.clone(),
                guard.tasks.clone(),
                guard.license.clone(),
                guard.settings.clone(),
            )
        };
        gc_orphan_user_media(&StoragePaths::new(storage_dir), &tasks_snapshot, 1800);
        if let Some(updated) = silent_validate_if_due(&lic, &settings).await {
            if let Ok(mut guard) = shared_for_maint.lock() {
                let _ = guard.storage.save_license(&updated);
                guard.license = updated;
            }
        }
    });

    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
        let mut checkpoint_ticks: u32 = 0;
        let mut last_tray_title: Option<String> = None;
        let mut last_tray_tooltip: Option<String> = None;
        loop {
            interval.tick().await;
            checkpoint_ticks = checkpoint_ticks.wrapping_add(1);

            let now_ts = Local::now().timestamp();
            let idle_secs = get_system_idle_secs();
            let awake_secs = get_unbiased_awake_secs();
            let screen_locked = is_session_locked();

            let mut fired_payload: Option<(ActivePopupPayload, bool)> = None;
            let mut dismiss_stale_popup = false;
            let mut tray_title = String::new();
            let mut tray_tooltip = "轻刻 DeskPulse".to_string();
            let mut snap_for_main: Option<SchedulerSnapshot> = None;

            if let Ok(mut guard) = shared.lock() {
                // Self-heal orphaned or long-unattended popups so `active_popup` can never
                // permanently block future reminders if a window failed to show, was hidden,
                // or sat untouched/buried (e.g. Win+D) for >= 15 minutes.
                if guard.active_popup.is_some() {
                    let popup_age = guard
                        .active_popup_since_ts
                        .map(|ts| (now_ts - ts).max(0))
                        .unwrap_or(0);
                    if popup_age >= 15 && !is_any_popup_window_visible(&app) {
                        retire_replaced_active_popup(&mut guard, now_ts);
                    } else if popup_age >= 900 {
                        let is_recurring_scheduled = guard
                            .active_popup
                            .as_ref()
                            .map(|p| {
                                !p.preview_only
                                    && !matches!(p.task.trigger, TriggerConfig::Countdown { .. })
                            })
                            .unwrap_or(false);
                        if is_recurring_scheduled {
                            guard.active_popup = None;
                            guard.active_popup_since_ts = None;
                            dismiss_stale_popup = true;
                        }
                    }
                }

                let pro = is_pro_unlocked(&guard.license);
                let idle_thresh = guard.settings.idle_threshold_secs;
                // When the user is watching a windowed (non-fullscreen) video/TV show or attending a
                // video meeting without touching mouse/keyboard for >= 5m (up to 45m cap), the player
                // holds `ES_DISPLAY_REQUIRED` / `PreventUserIdleDisplaySleep`. Do not treat hands-free
                // viewing as "walked away from computer" so sedentary & eye-rest reminders still fire.
                let hands_free_media_active = !screen_locked
                    && idle_secs >= (idle_thresh as u64)
                    && idle_secs < 2700
                    && is_media_keeping_display_awake();
                let smart_idle =
                    pro && guard.settings.smart_idle_reset && !hands_free_media_active;
                let fullscreen_dnd = !screen_locked
                    && guard.settings.smart_fullscreen_dnd
                    && is_fullscreen_busy();
                let tasks_clone = guard.tasks.clone();
                let popup_already_open = guard.active_popup.is_some();
                let today = today_key();
                let today_stat_clone = guard.stats.get(&today).cloned();

                // Always advance scheduler clock & maintenance even while a popup is open or
                // screen is locked so `last_tick_ts` never drifts into a false wake reset.
                if let Some(due_task) = guard.scheduler.tick_with_lock_stats_and_awake(
                    now_ts,
                    &tasks_clone,
                    idle_secs,
                    idle_thresh,
                    smart_idle,
                    fullscreen_dnd,
                    screen_locked,
                    !popup_already_open,
                    today_stat_clone.as_ref(),
                    awake_secs,
                ) {
                    let use_overlay = pro && due_task.popup_intensity == "overlay";
                    let payload = build_active_popup_payload(&guard, due_task, false);
                    guard.active_popup = Some(payload.clone());
                    guard.active_popup_since_ts = Some(now_ts);
                    fired_payload = Some((payload, use_overlay));
                    let _ = guard
                        .storage
                        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
                }

                // If an unattended scheduled interval/fixed reminder was left open before the user
                // locked the screen for >= idle_thresh (e.g. overnight without system sleep),
                // retire it cleanly without recording fake stats so unlocking starts fresh.
                if screen_locked
                    && guard.scheduler.continuous_locked_secs(now_ts)
                        >= (idle_thresh.max(60) as u64)
                {
                    let should_retire = guard
                        .active_popup
                        .as_ref()
                        .map(|p| {
                            !p.preview_only
                                && !matches!(p.task.trigger, TriggerConfig::Countdown { .. })
                        })
                        .unwrap_or(false);
                    if should_retire {
                        if let Some(stale) = guard.active_popup.take() {
                            guard.active_popup_since_ts = None;
                            let _ = guard.scheduler.mark_completed_or_skipped(now_ts, &stale.task);
                            let _ = guard
                                .storage
                                .save_scheduler_state(&guard.scheduler.export_state(now_ts));
                            dismiss_stale_popup = true;
                        }
                    }
                }

                if checkpoint_ticks % 30 == 0 {
                    let _ = guard
                        .storage
                        .save_scheduler_state(&guard.scheduler.export_state(now_ts));
                }

                let lang = guard.settings.language.clone();
                let en = lang == "en";
                let mut snap = guard.scheduler.snapshot_localized_with_stats(
                    now_ts,
                    &guard.tasks,
                    idle_secs,
                    &lang,
                    today_stat_clone.as_ref(),
                );
                snap.fullscreen_busy = fullscreen_dnd;
                if let Some(dnd_rem) = snap.dnd_remaining_secs {
                    if guard.settings.show_menubar_timer {
                        tray_title = format!(" || {}", format_menubar_short(dnd_rem).trim());
                    }
                    tray_tooltip = if en {
                        format!(
                            "DeskPulse · Paused ({})",
                            format_tray_tooltip_remaining(dnd_rem, &lang)
                        )
                    } else {
                        format!(
                            "轻刻 DeskPulse · 已暂停（{}）",
                            format_tray_tooltip_remaining(dnd_rem, &lang)
                        )
                    };
                } else if let (Some(title), Some(rem)) =
                    (&snap.nearest_task_title, snap.nearest_seconds)
                {
                    if guard.settings.show_menubar_timer {
                        tray_title = if snap.screen_locked {
                            format!(" || {}", format_menubar_short(rem).trim())
                        } else {
                            format_menubar_short(rem)
                        };
                    }
                    tray_tooltip = if en {
                        format!(
                            "DeskPulse · Next: {} ({})",
                            title,
                            format_tray_tooltip_remaining(rem, &lang)
                        )
                    } else {
                        format!(
                            "轻刻 DeskPulse · 下次：{}（{}）",
                            title,
                            format_tray_tooltip_remaining(rem, &lang)
                        )
                    };
                } else if en {
                    tray_tooltip = "DeskPulse".to_string();
                }

                if app.get_webview_window(MAIN_WINDOW_LABEL).is_some() {
                    snap_for_main = Some(snap);
                }
            }

            if dismiss_stale_popup {
                hide_hud_popup(&app);
            }

            if let Some((ref payload, _use_overlay)) = fired_payload {
                present_active_popup(&app, payload);
            }

            if let Some(snap) = snap_for_main {
                let _ = app.emit_to(MAIN_WINDOW_LABEL, "scheduler-tick", snap);
            }

            // Update tray title/tooltip asynchronously on the main thread without blocking the
            // Tokio scheduler loop (prevents Windows Shell_NotifyIconW stalls from causing >45s jumps).
            let update_title = if cfg!(target_os = "macos")
                && last_tray_title.as_deref() != Some(tray_title.as_str())
            {
                last_tray_title = Some(tray_title.clone());
                Some(tray_title)
            } else {
                None
            };
            let update_tooltip = if last_tray_tooltip.as_deref() != Some(tray_tooltip.as_str()) {
                last_tray_tooltip = Some(tray_tooltip.clone());
                Some(tray_tooltip)
            } else {
                None
            };
            if update_title.is_some() || update_tooltip.is_some() {
                let app_for_tray = app.clone();
                let _ = app.run_on_main_thread(move || {
                    if let Some(tray) = app_for_tray.tray_by_id(TRAY_ID) {
                        #[cfg(target_os = "macos")]
                        if let Some(ref t) = update_title {
                            let _ = tray.set_title(Some(t));
                        }
                        #[cfg(not(target_os = "macos"))]
                        let _ = &update_title;
                        if let Some(ref tip) = update_tooltip {
                            let _ = tray.set_tooltip(Some(tip));
                        }
                    }
                });
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            open_or_focus_dashboard(app);
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .register_uri_scheme_protocol("dpmedia", |ctx, request| {
            let media_root = ctx
                .app_handle()
                .try_state::<SharedState>()
                .and_then(|st| st.lock().ok().map(|g| g.storage.media_dir()))
                .unwrap_or_else(|| {
                    ctx.app_handle()
                        .path()
                        .app_data_dir()
                        .unwrap_or_else(|_| std::env::temp_dir().join("deskpulse"))
                        .join("media")
                });
            serve_dpmedia_http_request(&media_root, &request)
        })
        .setup(|app| {
            disable_windows_background_power_throttling();
            init_windows_session_observer();
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("deskpulse"));
            let storage = StoragePaths::new(data_dir);
            let mut settings = storage.load_settings();
            let mut tasks = storage.load_tasks();
            storage.migrate_hydration_goal_once(&mut settings, &mut tasks);
            let stats = storage.load_stats();
            // Warm in-process hardware fingerprint cache (~5µs via RegGetValueW on Windows)
            // before registering state or opening any WebView.
            let _ = get_hardware_fingerprint();
            let license = storage.load_license(&get_device_name());
            let now_ts = Local::now().timestamp();
            let persisted_sched = storage.load_scheduler_state();
            let scheduler = SchedulerEngine::from_persisted(now_ts, &tasks, persisted_sched);
            let _ = storage.save_scheduler_state(&scheduler.export_state(now_ts));

            let initial_lang = settings.language.clone();
            let initial_fullscreen_dnd = settings.smart_fullscreen_dnd;
            let shared: SharedState = Arc::new(Mutex::new(AppSharedState {
                storage,
                settings,
                tasks,
                stats,
                license,
                scheduler,
                active_popup: None,
                active_popup_since_ts: None,
                latest_update_info: None,
                auto_update_gate: AutoUpdateGate::default(),
                pending_workout_kind: None,
            }));

            // Register SharedState BEFORE creating the initial main window so WebView2's very first
            // `get_bootstrap_data` IPC call on Windows never races ahead of `app.manage(...)`.
            app.manage(shared.clone());

            setup_tray(app.handle(), &initial_lang, initial_fullscreen_dnd)?;

            let launched_minimized = std::env::args().any(|a| a == "--minimized");
            if launched_minimized {
                #[cfg(target_os = "macos")]
                {
                    let _ = app
                        .handle()
                        .set_activation_policy(tauri::ActivationPolicy::Accessory);
                }
            } else if let Some(main_cfg) = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == MAIN_WINDOW_LABEL)
            {
                match tauri::WebviewWindowBuilder::from_config(app.handle(), main_cfg)
                    .and_then(|b| b.build())
                {
                    Ok(main_win) => {
                        attach_main_close_destroy_hook(app.handle().clone(), &main_win);
                    }
                    Err(err) => {
                        eprintln!("[DeskPulse] failed to create initial main window: {err}");
                    }
                }
            } else {
                open_or_focus_dashboard(app.handle());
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
            play_synth_audio,
            get_active_popup,
            consume_pro_trial,
            complete_popup_action,
            quick_log_water,
            quick_log_task_progress,
            log_manual_workout,
            import_user_media_path,
            import_user_media_raw,
            set_hud_size,
            open_dashboard_from_hud,
            activate_pro_license,
            deactivate_pro_license,
            export_backup_json,
            check_app_update,
            install_app_update,
            quit_and_restart_app,
        ])
        .build(tauri::generate_context!())
        .expect("error while building DeskPulse tauri application");

    app.run(|app_handle, event| match event {
        RunEvent::ExitRequested { api, code, .. } => {
            // Keep background tray daemon alive when all WebView windows are destroyed to save RAM!
            if !SHOULD_QUIT.load(Ordering::SeqCst) && code.is_none() {
                api.prevent_exit();
            }
        }
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => {
            open_or_focus_dashboard(app_handle);
        }
        _ => {
            let _ = app_handle;
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::PersistedLicense;

    fn make_test_state_with_countdown() -> (AppSharedState, std::path::PathBuf) {
        let dir = std::env::temp_dir().join(format!("deskpulse-test-{}", uuid::Uuid::new_v4()));
        let storage = StoragePaths::new(dir.clone());
        let cd_task = ReminderTask {
            id: "cd-once".to_string(),
            builtin: false,
            kind: TaskKind::Custom,
            title: "10m Countdown".to_string(),
            subtitle: String::new(),
            icon: "timer".to_string(),
            enabled: true,
            trigger: TriggerConfig::Countdown {
                duration_minutes: 10,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: None,
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
            daily_goal: None,
        };
        let tasks = vec![cd_task];
        let scheduler = SchedulerEngine::new(1_765_000_000, &tasks);
        let state = AppSharedState {
            storage,
            settings: AppSettings::default(),
            tasks,
            stats: StatsHistory::new(),
            license: PersistedLicense {
                is_pro: false,
                license_key: None,
                instance_id: None,
                customer_email: None,
                device_name: "TestMac".to_string(),
                activated_at: None,
                last_validated_at: None,
                signature_mac: None,
                free_pro_trials_used: 0,
            },
            scheduler,
            active_popup: None,
            active_popup_since_ts: None,
            latest_update_info: None,
            auto_update_gate: AutoUpdateGate::default(),
            pending_workout_kind: None,
        };
        (state, dir)
    }

    #[test]
    fn replacing_fired_countdown_popup_requeues_instead_of_orphaning_pending() {
        let (mut state, dir) = make_test_state_with_countdown();
        let t0 = 1_765_000_000;
        let fire_ts = t0 + 600;
        let tasks_clone = state.tasks.clone();
        let due = state
            .scheduler
            .tick(fire_ts, &tasks_clone, 0, 300, false, false, true)
            .expect("countdown should fire at +600s");

        state.active_popup = Some(ActivePopupPayload {
            session_id: "sess-1".to_string(),
            task: due,
            language: "zh-CN".to_string(),
            privacy_mode: false,
            animation_style: "svg".to_string(),
            sound_enabled: true,
            sound_volume: 0.72,
            is_pro: false,
            free_pro_trials_remaining: 3,
            today_water_ml: 0,
            daily_water_goal_ml: 2000,
            goal_progress_current: None,
            goal_progress_target: None,
            goal_progress_unit: None,
            triggered_at: "10:10".to_string(),
            preview_only: false,
        });

        // Preempting the open popup with another action must re-queue the unacknowledged countdown (+60s)
        retire_replaced_active_popup(&mut state, fire_ts + 5);
        let snap = state.scheduler.snapshot(fire_ts + 5, &state.tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(60));
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn jumping_to_dashboard_from_hud_disables_fired_one_shot_countdown() {
        let (mut state, dir) = make_test_state_with_countdown();
        let t0 = 1_765_000_000;
        let fire_ts = t0 + 600;
        let tasks_clone = state.tasks.clone();
        let due = state
            .scheduler
            .tick(fire_ts, &tasks_clone, 0, 300, false, false, true)
            .unwrap();

        state.active_popup = Some(ActivePopupPayload {
            session_id: "sess-2".to_string(),
            task: due,
            language: "zh-CN".to_string(),
            privacy_mode: false,
            animation_style: "svg".to_string(),
            sound_enabled: true,
            sound_volume: 0.72,
            is_pro: false,
            free_pro_trials_remaining: 3,
            today_water_ml: 0,
            daily_water_goal_ml: 2000,
            goal_progress_current: None,
            goal_progress_target: None,
            goal_progress_unit: None,
            triggered_at: "10:10".to_string(),
            preview_only: false,
        });

        acknowledge_popup_on_dashboard_jump(&mut state, fire_ts + 10);
        assert!(state.active_popup.is_none());
        assert!(!state.tasks[0].enabled, "one-shot countdown must auto-disable once acknowledged");
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn popup_session_consumption_is_idempotent_and_rejects_stale_timers() {
        let (state, dir) = make_test_state_with_countdown();
        let mut slot = Some(ActivePopupPayload {
            session_id: "sess-live".to_string(),
            task: state.tasks[0].clone(),
            language: "zh-CN".to_string(),
            privacy_mode: false,
            animation_style: "svg".to_string(),
            sound_enabled: true,
            sound_volume: 0.72,
            is_pro: false,
            free_pro_trials_remaining: 3,
            today_water_ml: 0,
            daily_water_goal_ml: 2000,
            goal_progress_current: None,
            goal_progress_target: None,
            goal_progress_unit: None,
            triggered_at: "10:10".to_string(),
            preview_only: false,
        });

        // Stale timer with old session_id or missing session_id must NOT consume or clear current popup
        assert!(consume_matching_popup_session(&mut slot, Some("sess-old"), "cd-once").is_none());
        assert!(consume_matching_popup_session(&mut slot, None, "cd-once").is_none());
        assert!(slot.is_some());

        // Matching session_id consumes atomically once
        assert!(consume_matching_popup_session(&mut slot, Some("sess-live"), "cd-once").is_some());
        // Duplicate click / 1s banner auto-complete timer after consumption is a safe no-op
        assert!(consume_matching_popup_session(&mut slot, Some("sess-live"), "cd-once").is_none());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn initial_hud_height_adapts_to_custom_media_and_guided_modes() {
        let (mut state, dir) = make_test_state_with_countdown();
        let mut task = state.tasks.remove(0);
        assert_eq!(initial_hud_height_for_task(&task), 276.0);

        let dummy_asset = crate::models::MediaAsset {
            id: "usr_demo".to_string(),
            kind: crate::models::MediaKind::Image,
            source: crate::models::MediaSource::UserUpload,
            mime: Some("image/png".to_string()),
            local_rel_path: Some("user/demo.png".to_string()),
            builtin_ref: None,
            poster_rel_path: None,
            sha256: None,
            size_bytes: Some(128),
            width: None,
            height: None,
            loop_playback: true,
            muted: true,
        };

        task.custom_training = Some(crate::models::CustomTrainingSpec {
            mode: CustomTrainingMode::DisplayOnly,
            media_assets: vec![dummy_asset.clone()],
            cycles: 1,
            phases: vec![],
        });
        assert_eq!(initial_hud_height_for_task(&task), 444.0);

        task.custom_training = Some(crate::models::CustomTrainingSpec {
            mode: CustomTrainingMode::Guided,
            media_assets: vec![dummy_asset],
            cycles: 2,
            phases: vec![crate::models::CustomTrainingPhase {
                id: "p1".to_string(),
                label: "Hold".to_string(),
                hint: String::new(),
                duration_secs: 20,
                cue: "hold".to_string(),
                media_id: None,
            }],
        });
        assert_eq!(initial_hud_height_for_task(&task), 472.0);

        // Built-in tasks never inflate compact prompt height via user custom_training
        task.builtin = true;
        assert_eq!(initial_hud_height_for_task(&task), 276.0);

        // Non-hydration tasks with daily_goal add +34px for the top goal progress strip
        task.daily_goal = Some(DailyGoalSpec::Quota {
            target: 4,
            unit: "sets".to_string(),
            default_step: 1,
            quick_steps: vec![1, 2],
            stop_when_met: true,
            reset_timer_on_log: true,
            ledger_key: None,
        });
        assert_eq!(initial_hud_height_for_task(&task), 310.0);

        task.builtin = false;
        assert_eq!(initial_hud_height_for_task(&task), 506.0);

        // Hydration renders progress inline in its own body without extra +34px header strip
        task.builtin = true;
        task.kind = TaskKind::Hydration;
        assert_eq!(initial_hud_height_for_task(&task), 276.0);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn quota_ledgers_isolate_incompatible_units_while_sharing_matching_units() {
        use crate::models::DailyTaskState;

        let (mut state, dir) = make_test_state_with_countdown();
        let base_task = state.tasks.remove(0);

        let mut builtin_squat = ReminderTask {
            id: "builtin-chair-squat".to_string(),
            builtin: true,
            kind: TaskKind::ChairSquat,
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 4,
                unit: "sets".to_string(),
                default_step: 1,
                quick_steps: vec![1, 2],
                stop_when_met: true,
                reset_timer_on_log: true,
                ledger_key: None,
            }),
            ..base_task.clone()
        };

        let preset_squat = ReminderTask {
            id: "preset-post-lunch-glucose".to_string(),
            builtin: false,
            kind: TaskKind::ChairSquat,
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 30,
                unit: "reps".to_string(),
                default_step: 10,
                quick_steps: vec![10, 15, 20],
                stop_when_met: true,
                reset_timer_on_log: true,
                ledger_key: None,
            }),
            ..base_task.clone()
        };

        assert_ne!(
            canonical_ledger_key(&builtin_squat),
            canonical_ledger_key(&preset_squat)
        );

        // Logging 10 reps on the preset must NOT satisfy the 4-set built-in goal
        let mut today_stats = DailyStats::default();
        let preset_key = canonical_ledger_key(&preset_squat);
        record_ledger_progress(&mut today_stats, &preset_key, 10, "12:30");

        let eval_preset = evaluate_task_daily_goal(&preset_squat, Some(&today_stats), "en");
        assert_eq!(eval_preset.current, Some(10));
        assert_eq!(eval_preset.target, Some(30));
        assert_eq!(eval_preset.daily_state, DailyTaskState::Active);

        let eval_builtin = evaluate_task_daily_goal(&builtin_squat, Some(&today_stats), "en");
        assert_eq!(eval_builtin.current, Some(0));
        assert_eq!(eval_builtin.target, Some(4));
        assert_eq!(eval_builtin.daily_state, DailyTaskState::Active);

        // Localized equivalent unit ("组" == "sets") shares the native set ledger
        let builtin_key = canonical_ledger_key(&builtin_squat);
        record_ledger_progress(&mut today_stats, &builtin_key, 2, "14:00");
        if let Some(DailyGoalSpec::Quota { ref mut unit, .. }) = builtin_squat.daily_goal {
            *unit = "组".to_string();
        }
        let eval_zh_sets = evaluate_task_daily_goal(&builtin_squat, Some(&today_stats), "zh-CN");
        assert_eq!(eval_zh_sets.current, Some(2));

        // Hydration configured in cups ("杯") is isolated from raw milliliter water_ml logs
        let hydration_cups = ReminderTask {
            id: "builtin-hydration".to_string(),
            builtin: true,
            kind: TaskKind::Hydration,
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 8,
                unit: "杯".to_string(),
                default_step: 1,
                quick_steps: vec![1, 2],
                stop_when_met: true,
                reset_timer_on_log: true,
                ledger_key: Some("hydration".to_string()),
            }),
            ..base_task
        };
        today_stats.water_ml = 400;
        record_ledger_progress(&mut today_stats, "hydration", 400, "15:00");
        let eval_cups = evaluate_task_daily_goal(&hydration_cups, Some(&today_stats), "zh-CN");
        assert_eq!(eval_cups.current, Some(0));
        assert_eq!(eval_cups.daily_state, DailyTaskState::Active);

        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn preview_session_completion_honors_reset_timer_on_log_preference() {
        let dir = std::env::temp_dir().join(format!("deskpulse-prev-test-{}", uuid::Uuid::new_v4()));
        let storage = StoragePaths::new(dir.clone());
        let t0 = 1_765_000_000;

        let no_reset_task = ReminderTask {
            id: "custom-no-reset".to_string(),
            builtin: false,
            kind: TaskKind::Custom,
            title: "Keep Cadence".to_string(),
            subtitle: String::new(),
            icon: "bell".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 45,
                reset_on_idle: false,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: None,
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 30,
                unit: "reps".to_string(),
                default_step: 10,
                quick_steps: vec![10, 15],
                stop_when_met: true,
                reset_timer_on_log: false,
                ledger_key: None,
            }),
        };

        let auto_reset_task = ReminderTask {
            id: "custom-auto-reset".to_string(),
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 30,
                unit: "reps".to_string(),
                default_step: 10,
                quick_steps: vec![10, 15],
                stop_when_met: true,
                reset_timer_on_log: true,
                ledger_key: None,
            }),
            ..no_reset_task.clone()
        };

        let mut tasks = vec![no_reset_task, auto_reset_task];
        let mut scheduler = SchedulerEngine::new(t0, &tasks);

        // 20 minutes into the 45-minute cycle (1500s left), user manually launches & completes both
        let t_manual = t0 + 1200;
        let key_no_reset = canonical_ledger_key(&tasks[0]);
        apply_completed_popup_timer_policy(
            &mut scheduler,
            &storage,
            &mut tasks,
            t_manual,
            "custom-no-reset",
            &key_no_reset,
            true,
        );

        let key_auto_reset = canonical_ledger_key(&tasks[1]);
        apply_completed_popup_timer_policy(
            &mut scheduler,
            &storage,
            &mut tasks,
            t_manual,
            "custom-auto-reset",
            &key_auto_reset,
            true,
        );

        let snap = scheduler.snapshot(t_manual, &tasks, 0);
        let rem_no_reset = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "custom-no-reset")
            .unwrap()
            .seconds_remaining;
        let rem_auto_reset = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "custom-auto-reset")
            .unwrap()
            .seconds_remaining;

        // reset_timer_on_log == false preserves remaining 1500s on preview completion
        assert_eq!(rem_no_reset, Some(1500));
        // reset_timer_on_log == true resets to full 2700s on preview completion
        assert_eq!(rem_auto_reset, Some(2700));

        // Completing a real scheduled occurrence (preview_only == false) always advances the due timer
        apply_completed_popup_timer_policy(
            &mut scheduler,
            &storage,
            &mut tasks,
            t0 + 2700,
            "custom-no-reset",
            &key_no_reset,
            false,
        );
        let snap_after_due = scheduler.snapshot(t0 + 2700, &tasks, 0);
        let rem_after_due = snap_after_due
            .statuses
            .iter()
            .find(|s| s.task_id == "custom-no-reset")
            .unwrap()
            .seconds_remaining;
        assert_eq!(rem_after_due, Some(2700));

        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn auto_update_gate_throttles_rapid_focus_and_allows_foreground_recheck() {
        let mut gate = AutoUpdateGate::default();
        let t0 = 1_765_000_000;

        // Disabled setting blocks auto checks
        assert!(!gate.try_acquire(t0, false));
        assert!(!gate.in_flight);

        // First foreground/launch check acquires lock
        assert!(gate.try_acquire(t0, true));
        assert!(gate.in_flight);
        // Concurrent focus event while in-flight is deduplicated
        assert!(!gate.try_acquire(t0 + 1, true));

        // Simulate transient offline failure -> allows retry after 60s (not 10m)
        gate.finish(t0 + 2, false);
        assert!(!gate.try_acquire(t0 + 30, true));
        assert!(gate.try_acquire(t0 + 65, true));

        // Simulate successful check -> suppresses rapid Cmd+Tab focus checks within 10m
        gate.finish(t0 + 66, true);
        assert!(!gate.try_acquire(t0 + 120, true));
        assert!(!gate.try_acquire(t0 + 665, true));

        // Opening app from background after 10m cooldown triggers fresh check
        assert!(gate.try_acquire(t0 + 666, true));
        gate.finish(t0 + 667, true);
    }
}
