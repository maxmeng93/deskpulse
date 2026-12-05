use crate::models::{
    default_builtin_tasks, AppSettings, DailyStats, PersistedLicense, ReminderTask, StatsHistory,
};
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
        read_json_or(&self.settings_file(), AppSettings::default)
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), String> {
        write_json_atomic(&self.settings_file(), settings)
    }

    pub fn load_tasks(&self) -> Vec<ReminderTask> {
        let path = self.tasks_file();
        if !path.exists() {
            let defaults = default_builtin_tasks();
            let _ = self.save_tasks(&defaults);
            return defaults;
        }
        read_json_or(&path, default_builtin_tasks)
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
