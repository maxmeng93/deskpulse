use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TaskKind {
    Hydration,
    EyeRest,
    Standing,
    Kegel,
    CalfRaise,
    Custom,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum TriggerConfig {
    Interval {
        every_minutes: u32,
        reset_on_idle: bool,
    },
    FixedTime {
        times: Vec<String>,
        weekdays: Vec<u8>, // 1 = Mon .. 7 = Sun
    },
    Countdown {
        duration_minutes: u32,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CustomWorkoutParams {
    pub contract_secs: u32,
    pub hold_secs: u32,
    pub relax_secs: u32,
    pub cycles: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReminderTask {
    pub id: String,
    pub builtin: bool,
    pub kind: TaskKind,
    pub title: String,
    pub subtitle: String,
    pub icon: String,
    pub enabled: bool,
    pub trigger: TriggerConfig,
    pub popup_intensity: String, // "hud" | "overlay"
    pub sound: String,           // "bowl" | "drop" | "woodblock" | "chime" | "mute"
    pub selected_mode_id: Option<String>,
    pub custom_workout: Option<CustomWorkoutParams>,
    pub water_ml_step: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeTaskStatus {
    pub task_id: String,
    pub seconds_remaining: Option<i64>,
    pub next_fire_label: String,
    pub snoozed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SchedulerSnapshot {
    pub statuses: Vec<RuntimeTaskStatus>,
    pub nearest_task_title: Option<String>,
    pub nearest_seconds: Option<i64>,
    pub dnd_remaining_secs: Option<i64>,
    pub system_idle_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub daily_water_goal_ml: u32,
    pub idle_threshold_secs: u32,
    pub smart_idle_reset: bool,
    pub smart_fullscreen_dnd: bool,
    pub privacy_mode: bool,
    pub sound_enabled: bool,
    pub sound_volume: f32,
    pub show_menubar_timer: bool,
    pub autostart: bool,
    pub theme: String,
    pub dodo_checkout_url: String,
    pub dodo_product_id: String,
    pub dodo_env: String, // "live" | "test"
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            daily_water_goal_ml: 2000,
            idle_threshold_secs: 300,
            smart_idle_reset: true,
            smart_fullscreen_dnd: true,
            privacy_mode: false,
            sound_enabled: true,
            sound_volume: 0.72,
            show_menubar_timer: true,
            autostart: false,
            theme: "system".to_string(),
            dodo_checkout_url: "https://checkout.dodopayments.com/buy/deskpulse-pro".to_string(),
            dodo_product_id: String::new(),
            dodo_env: "live".to_string(),
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct DailyStats {
    pub date: String,
    pub water_ml: u32,
    pub completed_total: u32,
    pub eye_rest_count: u32,
    pub standing_count: u32,
    pub kegel_count: u32,
    pub calf_raise_count: u32,
    pub custom_count: u32,
    pub active_seconds_trained: u32,
}

pub type StatsHistory = BTreeMap<String, DailyStats>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersistedLicense {
    pub is_pro: bool,
    pub license_key: Option<String>,
    pub instance_id: Option<String>,
    pub customer_email: Option<String>,
    pub device_name: String,
    pub activated_at: Option<String>,
    pub last_validated_at: Option<String>,
    pub signature_mac: Option<String>,
    pub free_pro_trials_used: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LicenseView {
    pub is_pro: bool,
    pub license_key_masked: Option<String>,
    pub instance_id: Option<String>,
    pub customer_email: Option<String>,
    pub device_name: String,
    pub activated_at: Option<String>,
    pub last_validated_at: Option<String>,
    pub free_pro_trials_remaining: u32,
    pub max_devices: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActivePopupPayload {
    pub task: ReminderTask,
    pub privacy_mode: bool,
    pub is_pro: bool,
    pub free_pro_trials_remaining: u32,
    pub today_water_ml: u32,
    pub daily_water_goal_ml: u32,
    pub triggered_at: String,
    pub preview_only: bool,
}

pub fn default_builtin_tasks() -> Vec<ReminderTask> {
    vec![
        ReminderTask {
            id: "builtin-eye-rest".to_string(),
            builtin: true,
            kind: TaskKind::EyeRest,
            title: "20-20-20 护眼远眺".to_string(),
            subtitle: "将视线投向 6 米外景物 20 秒，放松睫状肌".to_string(),
            icon: "eye".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 20,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: Some("eye-standard".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-hydration".to_string(),
            builtin: true,
            kind: TaskKind::Hydration,
            title: "喝口温水".to_string(),
            subtitle: "小口慢饮补充水分，维持大脑清醒与代谢效率".to_string(),
            icon: "droplet".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 45,
                reset_on_idle: false,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: None,
            custom_workout: None,
            water_ml_step: Some(200),
        },
        ReminderTask {
            id: "builtin-standing".to_string(),
            builtin: true,
            kind: TaskKind::Standing,
            title: "起身站立 & 颈肩复位".to_string(),
            subtitle: "离开座椅活动 1 分钟，做收下巴与斜方肌舒展".to_string(),
            icon: "accessibility".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 60,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("neck-reset".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-kegel".to_string(),
            builtin: true,
            kind: TaskKind::Kegel,
            title: "凯格尔盆底肌训练".to_string(),
            subtitle: "激活核心底盘肌群，支持多种训练模式与工位防窥光圈".to_string(),
            icon: "sparkles".to_string(),
            enabled: true,
            trigger: TriggerConfig::FixedTime {
                times: vec!["11:00".to_string(), "16:00".to_string()],
                weekdays: vec![1, 2, 3, 4, 5],
            },
            popup_intensity: "hud".to_string(),
            sound: "chime".to_string(),
            selected_mode_id: Some("kegel-starter".to_string()),
            custom_workout: Some(CustomWorkoutParams {
                contract_secs: 4,
                hold_secs: 3,
                relax_secs: 4,
                cycles: 10,
            }),
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-calf-raise".to_string(),
            builtin: true,
            kind: TaskKind::CalfRaise,
            title: "提踵比目鱼肌激活".to_string(),
            subtitle: "桌下坐姿或站姿提踵，促进下肢静脉回流、缓解餐后困倦".to_string(),
            icon: "footprints".to_string(),
            enabled: true,
            trigger: TriggerConfig::FixedTime {
                times: vec!["14:30".to_string(), "17:15".to_string()],
                weekdays: vec![1, 2, 3, 4, 5],
            },
            popup_intensity: "hud".to_string(),
            sound: "woodblock".to_string(),
            selected_mode_id: Some("calf-seated".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
    ]
}
