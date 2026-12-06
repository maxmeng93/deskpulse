use crate::models::{
    default_builtin_tasks, AppSettings, DailyStats, PersistedLicense, ReminderTask, StatsHistory,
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
