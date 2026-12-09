use crate::models::{
    default_builtin_tasks, AppSettings, DailyGoalSpec, DailyStats, PersistedLicense, ReminderTask,
    StatsHistory,
};
use crate::scheduler::PersistedSchedulerState;
use serde::de::DeserializeOwned;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

pub struct StoragePaths {
    pub base_dir: PathBuf,
}

impl StoragePaths {
    pub fn new(base_dir: PathBuf) -> Self {
        let _ = fs::create_dir_all(&base_dir);
        Self { base_dir }
    }

    pub fn settings_file(&self) -> PathBuf {
        self.base_dir.join("settings.json")
    }

    pub fn tasks_file(&self) -> PathBuf {
        self.base_dir.join("tasks.json")
    }

    pub fn stats_file(&self) -> PathBuf {
        self.base_dir.join("stats.json")
    }

    pub fn license_file(&self) -> PathBuf {
        self.base_dir.join("license.json")
    }

    pub fn scheduler_state_file(&self) -> PathBuf {
        self.base_dir.join("scheduler_state.json")
    }

    pub fn media_dir(&self) -> PathBuf {
        let dir = self.base_dir.join("media");
        let _ = fs::create_dir_all(&dir);
        dir
    }

    pub fn user_media_dir(&self) -> PathBuf {
        let dir = self.media_dir().join("user");
        let _ = fs::create_dir_all(&dir);
        dir
    }
}

fn read_json_or<T: DeserializeOwned>(path: &Path, fallback: impl FnOnce() -> T) -> T {
    match fs::read_to_string(path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_else(|_| fallback()),
        Err(_) => fallback(),
    }
}

fn write_json_atomic<T: Serialize>(path: &Path, value: &T) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let tmp_path = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(value).map_err(|e| e.to_string())?;
    fs::write(&tmp_path, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp_path, path).map_err(|e| e.to_string())
}

impl StoragePaths {
    pub fn load_settings(&self) -> AppSettings {
        let mut s: AppSettings = read_json_or(&self.settings_file(), AppSettings::default);
        let mut migrated = false;
        if s.dodo_checkout_url.trim().is_empty()
            || s.dodo_checkout_url == "https://checkout.dodopayments.com/buy/deskpulse-pro"
        {
            s.dodo_checkout_url =
                "https://checkout.dodopayments.com/buy/pdt_0NtU65HRdAl3dm9MdlcK2?quantity=1"
                    .to_string();
            migrated = true;
        }
        if s.dodo_product_id.trim().is_empty()
            && s.dodo_checkout_url.contains("pdt_0NtU65HRdAl3dm9MdlcK2")
        {
            s.dodo_product_id = "pdt_0NtU65HRdAl3dm9MdlcK2".to_string();
            migrated = true;
        }
        if !s.fullscreen_dnd_default_migrated {
            s.smart_fullscreen_dnd = true;
            s.fullscreen_dnd_default_migrated = true;
            migrated = true;
        }
        if migrated {
            let _ = self.save_settings(&s);
        }
        s
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), String> {
        write_json_atomic(&self.settings_file(), settings)
    }

    pub fn load_tasks(&self) -> Vec<ReminderTask> {
        let path = self.tasks_file();
        let defaults = default_builtin_tasks();
        if !path.exists() {
            let _ = self.save_tasks(&defaults);
            return defaults;
        }
        let mut loaded: Vec<ReminderTask> = read_json_or(&path, || defaults.clone());
        let mut mutated = false;

        // Upgrade legacy builtin-standing title/mode when cervical is split into its own module
        for t in loaded.iter_mut() {
            if t.id == "builtin-standing" && t.selected_mode_id.as_deref() == Some("neck-reset") {
                t.title = "起身腰椎减压 & 臀肌唤醒".to_string();
                t.subtitle = "离开座椅做托腰温和后伸与臀肌激活，释放腰椎间盘 1.5 倍坐姿压力".to_string();
                t.selected_mode_id = Some("lumbar-standing".to_string());
                mutated = true;
            }
        }

        // Auto-merge newly introduced built-in modules while preserving user's custom tasks & order
        for def in defaults {
            if !loaded.iter().any(|existing| existing.id == def.id) {
                // Insert new built-ins before custom tasks so the built-in section stays tidy
                let first_custom_pos = loaded.iter().position(|x| !x.builtin).unwrap_or(loaded.len());
                loaded.insert(first_custom_pos, def);
                mutated = true;
            }
        }

        if mutated {
            let _ = self.save_tasks(&loaded);
        }
        loaded
    }

    pub fn migrate_hydration_goal_once(
        &self,
        settings: &mut AppSettings,
        tasks: &mut [ReminderTask],
    ) {
        if settings.hydration_goal_migrated {
            return;
        }
        let mut tasks_changed = false;
        for t in tasks.iter_mut() {
            if t.id == "builtin-hydration" && t.daily_goal.is_none() {
                let target = settings.daily_water_goal_ml.max(200);
                let step = t.water_ml_step.unwrap_or(200).max(1);
                t.daily_goal = Some(DailyGoalSpec::Quota {
                    target,
                    unit: "ml".to_string(),
                    default_step: step,
                    quick_steps: vec![150, 200, 300],
                    stop_when_met: true,
                    reset_timer_on_log: true,
                    ledger_key: Some("hydration".to_string()),
                });
                tasks_changed = true;
            }
        }
        settings.hydration_goal_migrated = true;
        let _ = self.save_settings(settings);
        if tasks_changed {
            let _ = self.save_tasks(tasks);
        }
    }

    pub fn save_tasks(&self, tasks: &[ReminderTask]) -> Result<(), String> {
        write_json_atomic(&self.tasks_file(), &tasks)
    }

    pub fn load_stats(&self) -> StatsHistory {
        read_json_or(&self.stats_file(), StatsHistory::new)
    }

    pub fn save_stats(&self, stats: &StatsHistory) -> Result<(), String> {
        write_json_atomic(&self.stats_file(), stats)
    }

    pub fn load_license(&self, default_device_name: &str) -> PersistedLicense {
        let fallback_name = default_device_name.to_string();
        read_json_or(&self.license_file(), move || PersistedLicense {
            is_pro: false,
            license_key: None,
            instance_id: None,
            customer_email: None,
            device_name: fallback_name,
            activated_at: None,
            last_validated_at: None,
            signature_mac: None,
            free_pro_trials_used: 0,
        })
    }

    pub fn save_license(&self, lic: &PersistedLicense) -> Result<(), String> {
        write_json_atomic(&self.license_file(), lic)
    }

    pub fn load_scheduler_state(&self) -> Option<PersistedSchedulerState> {
        let path = self.scheduler_state_file();
        let raw = fs::read_to_string(path).ok()?;
        serde_json::from_str(&raw).ok()
    }

    pub fn save_scheduler_state(&self, st: &PersistedSchedulerState) -> Result<(), String> {
        write_json_atomic(&self.scheduler_state_file(), st)
    }

    pub fn record_stat_updater(&self, today: &str, update_fn: impl FnOnce(&mut DailyStats)) -> Result<StatsHistory, String> {
        let mut history = self.load_stats();
        let entry = history.entry(today.to_string()).or_insert_with(|| DailyStats {
            date: today.to_string(),
            ..Default::default()
        });
        update_fn(entry);
        // Prune records older than 400 days to keep stats.json ultra-small
        while history.len() > 400 {
            if let Some(first_key) = history.keys().next().cloned() {
                history.remove(&first_key);
            } else {
                break;
            }
        }
        self.save_stats(&history)?;
        Ok(history)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{TaskKind, TriggerConfig};

    #[test]
    fn load_tasks_merges_new_sedentary_builtins_before_custom_rules() {
        let dir = std::env::temp_dir().join(format!(
            "deskpulse-storage-test-{}",
            uuid::Uuid::new_v4()
        ));
        let storage = StoragePaths::new(dir.clone());

        let legacy_tasks = vec![
            ReminderTask {
                id: "builtin-eye-rest".to_string(),
                builtin: true,
                kind: TaskKind::EyeRest,
                title: "20-20-20 远眺护眼".to_string(),
                subtitle: "远眺".to_string(),
                icon: "eye".to_string(),
                enabled: false,
                trigger: TriggerConfig::Interval {
                    every_minutes: 25,
                    reset_on_idle: true,
                },
                popup_intensity: "hud".to_string(),
                sound: "drop".to_string(),
                selected_mode_id: Some("eye-standard".to_string()),
                custom_workout: None,
                water_ml_step: None,
                custom_training: None,
                daily_goal: None,
            },
            ReminderTask {
                id: "custom-user-1".to_string(),
                builtin: false,
                kind: TaskKind::Custom,
                title: "站立喝茶".to_string(),
                subtitle: "休息".to_string(),
                icon: "bell".to_string(),
                enabled: true,
                trigger: TriggerConfig::Interval {
                    every_minutes: 60,
                    reset_on_idle: true,
                },
                popup_intensity: "hud".to_string(),
                sound: "drop".to_string(),
                selected_mode_id: None,
                custom_workout: None,
                water_ml_step: None,
                custom_training: None,
                daily_goal: None,
            },
        ];
        storage.save_tasks(&legacy_tasks).unwrap();

        let merged = storage.load_tasks();
        assert!(merged.iter().any(|t| t.id == "builtin-chair-squat"));
        assert!(merged.iter().any(|t| t.id == "builtin-hip-flexor"));
        assert!(merged.iter().any(|t| t.id == "builtin-thoracic-rotation"));
        assert!(merged.iter().any(|t| t.id == "builtin-ankle-pump"));

        // Preserves user customization on existing built-in
        let eye = merged.iter().find(|t| t.id == "builtin-eye-rest").unwrap();
        assert!(!eye.enabled);

        // Keeps custom task at the end after all built-ins
        assert_eq!(merged.last().unwrap().id, "custom-user-1");

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn legacy_stats_json_deserializes_and_tracks_new_workout_counts() {
        let dir = std::env::temp_dir().join(format!(
            "deskpulse-stats-test-{}",
            uuid::Uuid::new_v4()
        ));
        let storage = StoragePaths::new(dir.clone());

        let legacy_json = r#"{
          "2026-12-07": {
            "date": "2026-12-07",
            "water_ml": 600,
            "completed_total": 3,
            "cervical_count": 2
          }
        }"#;
        fs::write(storage.stats_file(), legacy_json).unwrap();

        let updated = storage
            .record_stat_updater("2026-12-07", |st| {
                st.completed_total += 2;
                st.chair_squat_count += 1;
                st.ankle_pump_count += 1;
            })
            .unwrap();

        let day = updated.get("2026-12-07").unwrap();
        assert_eq!(day.water_ml, 600);
        assert_eq!(day.cervical_count, 2);
        assert_eq!(day.chair_squat_count, 1);
        assert_eq!(day.ankle_pump_count, 1);
        assert_eq!(day.hip_flexor_count, 0);
        assert_eq!(day.thoracic_rotation_count, 0);

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn migrates_legacy_settings_to_enable_fullscreen_dnd_once_while_honoring_opt_out() {
        let dir = std::env::temp_dir().join(format!(
            "deskpulse-settings-mig-{}",
            uuid::Uuid::new_v4()
        ));
        let storage = StoragePaths::new(dir.clone());

        // Simulate legacy <= 0.1.9 settings.json where smart_fullscreen_dnd was false by default
        let legacy_settings = r#"{
          "language": "zh-CN",
          "daily_water_goal_ml": 2000,
          "smart_fullscreen_dnd": false
        }"#;
        fs::write(storage.settings_file(), legacy_settings).unwrap();

        let loaded = storage.load_settings();
        assert!(loaded.smart_fullscreen_dnd);
        assert!(loaded.fullscreen_dnd_default_migrated);

        // If the user explicitly turns it off afterwards, their opt-out must persist across reloads
        let mut user_disabled = loaded;
        user_disabled.smart_fullscreen_dnd = false;
        storage.save_settings(&user_disabled).unwrap();

        let reloaded = storage.load_settings();
        assert!(!reloaded.smart_fullscreen_dnd);
        assert!(reloaded.fullscreen_dnd_default_migrated);

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn migrates_legacy_hydration_task_to_quota_daily_goal_once_and_preserves_user_edits() {
        let dir = std::env::temp_dir().join(format!(
            "deskpulse-hydration-mig-{}",
            uuid::Uuid::new_v4()
        ));
        let storage = StoragePaths::new(dir.clone());

        let legacy_settings = r#"{
          "language": "zh-CN",
          "daily_water_goal_ml": 2400,
          "smart_fullscreen_dnd": true,
          "fullscreen_dnd_default_migrated": true
        }"#;
        fs::write(storage.settings_file(), legacy_settings).unwrap();

        let mut legacy_tasks = default_builtin_tasks();
        for t in &mut legacy_tasks {
            if t.id == "builtin-hydration" {
                t.daily_goal = None;
                t.water_ml_step = Some(250);
            }
        }
        storage.save_tasks(&legacy_tasks).unwrap();

        let mut settings = storage.load_settings();
        let mut tasks = storage.load_tasks();
        assert!(!settings.hydration_goal_migrated);

        storage.migrate_hydration_goal_once(&mut settings, &mut tasks);
        assert!(settings.hydration_goal_migrated);

        let hyd = tasks.iter().find(|t| t.id == "builtin-hydration").unwrap();
        match hyd.daily_goal.as_ref().expect("migrated quota goal") {
            DailyGoalSpec::Quota {
                target,
                unit,
                default_step,
                stop_when_met,
                ..
            } => {
                assert_eq!(*target, 2400);
                assert_eq!(unit, "ml");
                assert_eq!(*default_step, 250);
                assert!(*stop_when_met);
            }
            other => panic!("expected Quota goal, got {other:?}"),
        }

        // If user subsequently switches hydration to No Limit (None), reload must not overwrite it
        for t in &mut tasks {
            if t.id == "builtin-hydration" {
                t.daily_goal = None;
            }
        }
        storage.save_tasks(&tasks).unwrap();

        let mut s2 = storage.load_settings();
        let mut t2 = storage.load_tasks();
        storage.migrate_hydration_goal_once(&mut s2, &mut t2);
        let hyd2 = t2.iter().find(|t| t.id == "builtin-hydration").unwrap();
        assert!(hyd2.daily_goal.is_none());

        let _ = fs::remove_dir_all(dir);
    }
}
