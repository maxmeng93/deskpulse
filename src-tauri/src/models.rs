use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TaskKind {
    Hydration,
    EyeRest,
    Cervical,
    Wrist,
    UpperBack,
    Standing,
    Kegel,
    CalfRaise,
    Breathing,
    MicroCheck,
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

fn default_anim_style() -> String {
    "svg".to_string()
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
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
    #[serde(default = "default_anim_style")]
    pub animation_style: String, // "svg" | "gif"
    #[serde(default = "default_true")]
    pub auto_check_updates: bool,
    #[serde(default)]
    pub update_endpoint_override: String,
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
            animation_style: "svg".to_string(),
            auto_check_updates: true,
            update_endpoint_override: String::new(),
            dodo_checkout_url:
                "https://checkout.dodopayments.com/buy/pdt_0NtU65HRdAl3dm9MdlcK2?quantity=1"
                    .to_string(),
            dodo_product_id: "pdt_0NtU65HRdAl3dm9MdlcK2".to_string(),
            dodo_env: "live".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkoutLogItem {
    pub time: String,              // "HH:MM"
    pub kind: TaskKind,
    pub title: String,
    pub mode_name: Option<String>,
    pub duration_secs: u32,
    pub water_ml: u32,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct DailyStats {
    pub date: String,
    pub water_ml: u32,
    pub completed_total: u32,
    pub eye_rest_count: u32,
    pub cervical_count: u32,
    pub wrist_count: u32,
    pub upper_back_count: u32,
    pub standing_count: u32,
    pub kegel_count: u32,
    pub calf_raise_count: u32,
    pub breathing_count: u32,
    pub micro_check_count: u32,
    pub custom_count: u32,
    pub active_seconds_trained: u32,
    pub hourly_counts: Vec<u32>,   // length 24 (0..23h) when populated
    pub logs: Vec<WorkoutLogItem>, // recent chronological logs for that day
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
    #[serde(default = "default_anim_style")]
    pub animation_style: String,
    pub is_pro: bool,
    pub free_pro_trials_remaining: u32,
    pub today_water_ml: u32,
    pub daily_water_goal_ml: u32,
    pub triggered_at: String,
    pub preview_only: bool,
}

pub fn default_builtin_tasks() -> Vec<ReminderTask> {
    vec![
        // --- Core 5 Enabled Out-of-the-Box ---
        ReminderTask {
            id: "builtin-eye-rest".to_string(),
            builtin: true,
            kind: TaskKind::EyeRest,
            title: "20-20-20 护眼远眺".to_string(),
            subtitle: "将视线投向 6 米外景物 20 秒，解除睫状肌痉挛".to_string(),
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
            id: "builtin-cervical".to_string(),
            builtin: true,
            kind: TaskKind::Cervical,
            title: "颈椎深度康复操".to_string(),
            subtitle: "坐姿即可完成麦肯基水平收下巴、手掌等长抗阻与斜方肌舒展".to_string(),
            icon: "cervical".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 50,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("cervical-chintuck".to_string()),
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
        // --- Extended Sedentary Recovery Library (Toggle ON anytime or practice in Studio) ---
        ReminderTask {
            id: "builtin-standing".to_string(),
            builtin: true,
            kind: TaskKind::Standing,
            title: "起身腰椎减压 & 臀肌唤醒".to_string(),
            subtitle: "离开座椅做托腰温和后伸与臀肌激活，释放腰椎间盘 1.5 倍坐姿压力".to_string(),
            icon: "accessibility".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 60,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("lumbar-standing".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-wrist".to_string(),
            builtin: true,
            kind: TaskKind::Wrist,
            title: "手腕 & 手指腱鞘舒缓操".to_string(),
            subtitle: "专为高频码字与鼠标党设计，合十伸屈腕与五指肌腱滑动预防鼠标手".to_string(),
            icon: "wrist".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 90,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "chime".to_string(),
            selected_mode_id: Some("wrist-carpal".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-upper-back".to_string(),
            builtin: true,
            kind: TaskKind::UpperBack,
            title: "W 字夹背 & 胸椎打开".to_string(),
            subtitle: "外旋夹紧肩胛骨缝与坐姿猫牛式，告别圆肩驼背与后背膏肓酸痛".to_string(),
            icon: "upper_back".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 75,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "woodblock".to_string(),
            selected_mode_id: Some("upper-w-squeeze".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-breathing".to_string(),
            builtin: true,
            kind: TaskKind::Breathing,
            title: "45 秒生理叹息 & 专注呼吸".to_string(),
            subtitle: "消除盯屏浅呼吸缺氧与午后脑雾，快速平复心率与改 Bug 烦躁感".to_string(),
            icon: "wind".to_string(),
            enabled: false,
            trigger: TriggerConfig::FixedTime {
                times: vec!["13:50".to_string(), "16:30".to_string()],
                weekdays: vec![1, 2, 3, 4, 5],
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("breath-sigh".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
        ReminderTask {
            id: "builtin-micro-check".to_string(),
            builtin: true,
            kind: TaskKind::MicroCheck,
            title: "18 秒睑板腺润眼 & 松牙关".to_string(),
            subtitle: "用力闭眼挤出锁水脂质防干眼，顺带松开紧咬的后槽牙与耸起的肩膀".to_string(),
            icon: "sparkle".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 40,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: Some("micro-blink-jaw".to_string()),
            custom_workout: None,
            water_ml_step: None,
        },
    ]
}
