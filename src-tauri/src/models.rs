use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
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
    ChairSquat,
    HipFlexor,
    ThoracicRotation,
    AnklePump,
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

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MediaKind {
    VectorSvg,
    Image,
    AnimatedImage,
    Video,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MediaSource {
    BuiltinSvg,
    BundledAsset,
    UserUpload,
}

fn default_one() -> u32 {
    1
}

fn default_focus_cue() -> String {
    "focus".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct MediaAsset {
    pub id: String,
    pub kind: MediaKind,
    pub source: MediaSource,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mime: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub local_rel_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub builtin_ref: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub poster_rel_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sha256: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub size_bytes: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
    #[serde(default = "default_true")]
    pub loop_playback: bool,
    #[serde(default = "default_true")]
    pub muted: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CustomTrainingMode {
    DisplayOnly,
    Guided,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CustomTrainingPhase {
    pub id: String,
    pub label: String,
    #[serde(default)]
    pub hint: String,
    pub duration_secs: u32,
    #[serde(default = "default_focus_cue")]
    pub cue: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub media_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CustomTrainingSpec {
    pub mode: CustomTrainingMode,
    #[serde(default)]
    pub media_assets: Vec<MediaAsset>,
    #[serde(default = "default_one")]
    pub cycles: u32,
    #[serde(default)]
    pub phases: Vec<CustomTrainingPhase>,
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
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub custom_training: Option<CustomTrainingSpec>,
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
    #[serde(default)]
    pub screen_locked: bool,
    #[serde(default)]
    pub fullscreen_busy: bool,
}

fn default_language() -> String {
    if let Ok(lang) = std::env::var("LANG") {
        let lower = lang.to_lowercase();
        if lower.starts_with("en") {
            return "en".to_string();
        }
    }
    "zh-CN".to_string()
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
    #[serde(default = "default_language")]
    pub language: String, // "zh-CN" | "en"
    pub daily_water_goal_ml: u32,
    pub idle_threshold_secs: u32,
    pub smart_idle_reset: bool,
    #[serde(default = "default_true")]
    pub smart_fullscreen_dnd: bool,
    #[serde(default)]
    pub fullscreen_dnd_default_migrated: bool,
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
            language: default_language(),
            daily_water_goal_ml: 2000,
            idle_threshold_secs: 300,
            smart_idle_reset: true,
            smart_fullscreen_dnd: true,
            fullscreen_dnd_default_migrated: true,
            privacy_mode: false,
            sound_enabled: true,
            sound_volume: 0.72,
            show_menubar_timer: true,
            autostart: false,
            theme: "light".to_string(),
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
    pub chair_squat_count: u32,
    pub hip_flexor_count: u32,
    pub thoracic_rotation_count: u32,
    pub ankle_pump_count: u32,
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
    #[serde(default)]
    pub session_id: String,
    pub task: ReminderTask,
    #[serde(default = "default_language")]
    pub language: String,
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

pub fn localized_builtin_title<'a>(task_id: &str, fallback: &'a str, lang: &str) -> &'a str {
    if lang == "en" {
        match task_id {
            "builtin-eye-rest" => "20-20-20 Eye Rest",
            "builtin-hydration" => "Hydration",
            "builtin-cervical" => "Cervical Reset",
            "builtin-kegel" => "Pelvic Floor Rhythm",
            "builtin-calf-raise" => "Soleus Calf Raise",
            "builtin-standing" => "Lumbar Decompress",
            "builtin-wrist" => "Wrist & Tendon Glide",
            "builtin-upper-back" => "Thoracic W-Open",
            "builtin-breathing" => "Physiological Sigh",
            "builtin-micro-check" => "Blink & Jaw Release",
            "builtin-chair-squat" => "Chair Sit-to-Stand",
            "builtin-hip-flexor" => "Hip Flexor Release",
            "builtin-thoracic-rotation" => "Thoracic Rotation",
            "builtin-ankle-pump" => "Ankle Pump & Glide",
            "preset-sit-stand-desk" => "Sit-Stand Alternation",
            "preset-post-lunch-glucose" => "Post-Meal Sit-to-Stand",
            "preset-posture-legs" => "Posture Alignment",
            "preset-walk-restroom" => "Step Away Break",
            _ => fallback,
        }
    } else {
        match task_id {
            "builtin-eye-rest" => "20-20-20 远眺护眼",
            "builtin-hydration" => "饮水补给",
            "builtin-cervical" => "颈椎复位",
            "builtin-kegel" => "凯格尔训练",
            "builtin-calf-raise" => "比目鱼肌提踵",
            "builtin-standing" => "腰椎减压",
            "builtin-wrist" => "腕指舒缓",
            "builtin-upper-back" => "肩背展开",
            "builtin-breathing" => "生理叹息",
            "builtin-micro-check" => "润眼松颌",
            "builtin-chair-squat" => "餐后椅式起坐",
            "builtin-hip-flexor" => "髂腰肌松解",
            "builtin-thoracic-rotation" => "胸椎旋转开胸",
            "builtin-ankle-pump" => "桌下踝泵滑动",
            "preset-sit-stand-desk" => "升降桌交替",
            "preset-post-lunch-glucose" => "餐后控糖起坐",
            "preset-posture-legs" => "坐姿归正",
            "preset-walk-restroom" => "离座走动",
            _ => fallback,
        }
    }
}

pub fn default_builtin_tasks() -> Vec<ReminderTask> {
    vec![
        // --- Core 5 Enabled Out-of-the-Box ---
        ReminderTask {
            id: "builtin-eye-rest".to_string(),
            builtin: true,
            kind: TaskKind::EyeRest,
            title: "20-20-20 远眺护眼".to_string(),
            subtitle: "视线移向 6 米外，自然眨眼 20 秒".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-hydration".to_string(),
            builtin: true,
            kind: TaskKind::Hydration,
            title: "饮水补给".to_string(),
            subtitle: "小口慢饮温水，保持身体水分平衡".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-cervical".to_string(),
            builtin: true,
            kind: TaskKind::Cervical,
            title: "颈椎复位".to_string(),
            subtitle: "水平收下巴与静力抗阻，缓解探颈负荷".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-kegel".to_string(),
            builtin: true,
            kind: TaskKind::Kegel,
            title: "凯格尔训练".to_string(),
            subtitle: "坐姿节律收放，激活盆底核心肌群".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-calf-raise".to_string(),
            builtin: true,
            kind: TaskKind::CalfRaise,
            title: "比目鱼肌提踵".to_string(),
            subtitle: "规律抬放脚跟，加速下肢静脉回流".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-standing".to_string(),
            builtin: true,
            kind: TaskKind::Standing,
            title: "腰椎减压".to_string(),
            subtitle: "起身托腰后展与收臀，释放椎间盘压力".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-wrist".to_string(),
            builtin: true,
            kind: TaskKind::Wrist,
            title: "腕指舒缓".to_string(),
            subtitle: "伸屈腕与五指肌腱滑动，减轻腕管紧绷".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-upper-back".to_string(),
            builtin: true,
            kind: TaskKind::UpperBack,
            title: "肩背展开".to_string(),
            subtitle: "外旋后夹肩胛与胸椎延展，改善圆肩内扣".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-breathing".to_string(),
            builtin: true,
            kind: TaskKind::Breathing,
            title: "生理叹息".to_string(),
            subtitle: "双吸一长呼，45 秒平复心率与盯屏屏气".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-micro-check".to_string(),
            builtin: true,
            kind: TaskKind::MicroCheck,
            title: "润眼松颌".to_string(),
            subtitle: "完全闭眼润泽泪膜，放松后槽牙与双肩".to_string(),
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
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-chair-squat".to_string(),
            builtin: true,
            kind: TaskKind::ChairSquat,
            title: "餐后椅式起坐".to_string(),
            subtitle: "激活臀腿大肌群代谢糖原，平抑餐后困倦".to_string(),
            icon: "chair_squat".to_string(),
            enabled: false,
            trigger: TriggerConfig::FixedTime {
                times: vec!["12:45".to_string(), "15:30".to_string()],
                weekdays: vec![1, 2, 3, 4, 5],
            },
            popup_intensity: "hud".to_string(),
            sound: "woodblock".to_string(),
            selected_mode_id: Some("squat-chair".to_string()),
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-hip-flexor".to_string(),
            builtin: true,
            kind: TaskKind::HipFlexor,
            title: "髂腰肌松解".to_string(),
            subtitle: "伸展缩短髋前侧，解除骨盆前倾腰椎拉力".to_string(),
            icon: "hip_flexor".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 80,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("hip-lunge".to_string()),
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-thoracic-rotation".to_string(),
            builtin: true,
            kind: TaskKind::ThoracicRotation,
            title: "胸椎旋转开胸".to_string(),
            subtitle: "固定骨盆向侧后旋转胸廓，减少颈腰代偿".to_string(),
            icon: "thoracic_rotation".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 70,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "bowl".to_string(),
            selected_mode_id: Some("thoracic-seated-twist".to_string()),
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
        },
        ReminderTask {
            id: "builtin-ankle-pump".to_string(),
            builtin: true,
            kind: TaskKind::AnklePump,
            title: "桌下踝泵滑动".to_string(),
            subtitle: "勾绷踝泵与坐骨神经滑动，预防下肢淤胀麻木".to_string(),
            icon: "ankle_pump".to_string(),
            enabled: false,
            trigger: TriggerConfig::Interval {
                every_minutes: 55,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "chime".to_string(),
            selected_mode_id: Some("ankle-dvt-pump".to_string()),
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
        },
    ]
}
