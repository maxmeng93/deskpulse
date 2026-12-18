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

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "mode", rename_all = "snake_case")]
pub enum DailyGoalSpec {
    /// Cumulative quantity goal (e.g. 2000 ml water, 60 squats, 60 min standing)
    Quota {
        target: u32,
        #[serde(default)]
        unit: String,
        #[serde(default = "default_one")]
        default_step: u32,
        #[serde(default)]
        quick_steps: Vec<u32>,
        #[serde(default = "default_true")]
        stop_when_met: bool,
        #[serde(default = "default_true")]
        reset_timer_on_log: bool,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        ledger_key: Option<String>,
    },
    /// Segmented / Paced cadence ("do once per interval without worrying about amount")
    Paced {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        target_count: Option<u32>,
        #[serde(default = "default_true")]
        stop_when_met: bool,
        #[serde(default = "default_true")]
        reset_timer_on_log: bool,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        ledger_key: Option<String>,
    },
}

impl DailyGoalSpec {
    pub fn reset_timer_on_log(&self) -> bool {
        match self {
            DailyGoalSpec::Quota {
                reset_timer_on_log, ..
            }
            | DailyGoalSpec::Paced {
                reset_timer_on_log, ..
            } => *reset_timer_on_log,
        }
    }

    pub fn default_delta(&self) -> u32 {
        match self {
            DailyGoalSpec::Quota { default_step, .. } => (*default_step).max(1),
            DailyGoalSpec::Paced { .. } => 1,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DailyTaskState {
    #[default]
    Active,
    GoalMetPaused,
    GoalMetContinuing,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default)]
pub struct LedgerEntry {
    pub value: u32,
    pub checkins: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub last_logged_at: Option<String>,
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
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub daily_goal: Option<DailyGoalSpec>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeTaskStatus {
    pub task_id: String,
    pub seconds_remaining: Option<i64>,
    pub next_fire_label: String,
    pub snoozed: bool,
    #[serde(default)]
    pub daily_state: DailyTaskState,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub progress_current: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub progress_target: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub progress_unit: Option<String>,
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

pub fn match_supported_lang(raw: &str) -> Option<&'static str> {
    // Handle colon-separated LANGUAGE lists (e.g. "zh_TW:zh:en") by taking the first non-empty tag
    let first = raw
        .split(':')
        .map(str::trim)
        .find(|s| !s.is_empty())?;
    let base = first
        .split(['.', '@'])
        .next()
        .unwrap_or("")
        .trim()
        .replace('_', "-")
        .to_lowercase();

    if base.is_empty() || base == "c" || base == "posix" {
        return None;
    }

    if base == "zh" || base.starts_with("zh-") {
        let is_traditional = base.contains("-hant")
            || base == "zh-tw"
            || base.starts_with("zh-tw-")
            || base == "zh-hk"
            || base.starts_with("zh-hk-")
            || base == "zh-mo"
            || base.starts_with("zh-mo-");
        if is_traditional {
            Some("zh-TW")
        } else {
            Some("zh-CN")
        }
    } else if base == "en" || base.starts_with("en-") {
        Some("en")
    } else if base == "ja" || base.starts_with("ja-") {
        Some("ja")
    } else if base == "ko" || base.starts_with("ko-") {
        Some("ko")
    } else if base == "ru" || base.starts_with("ru-") {
        Some("ru")
    } else {
        None
    }
}

pub fn normalize_lang(raw: &str) -> &'static str {
    match_supported_lang(raw).unwrap_or("zh-CN")
}

pub fn localized_brand_title(lang: &str) -> &'static str {
    match normalize_lang(lang) {
        "zh-CN" => "轻刻 DeskPulse",
        "zh-TW" => "輕刻 DeskPulse",
        _ => "DeskPulse",
    }
}

#[cfg(target_os = "macos")]
fn platform_primary_locale() -> Option<String> {
    use std::ffi::{c_char, c_void, CStr};
    type CFArrayRef = *const c_void;
    type CFStringRef = *const c_void;
    type CFIndex = isize;
    type CFStringEncoding = u32;
    const K_CF_STRING_ENCODING_UTF8: CFStringEncoding = 0x0800_0100;

    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        fn CFLocaleCopyPreferredLanguages() -> CFArrayRef;
        fn CFArrayGetCount(the_array: CFArrayRef) -> CFIndex;
        fn CFArrayGetValueAtIndex(the_array: CFArrayRef, idx: CFIndex) -> *const c_void;
        fn CFStringGetCString(
            the_string: CFStringRef,
            buffer: *mut c_char,
            buffer_size: CFIndex,
            encoding: CFStringEncoding,
        ) -> u8;
        fn CFRelease(cf: *const c_void);
    }

    unsafe {
        let arr = CFLocaleCopyPreferredLanguages();
        if arr.is_null() {
            return None;
        }
        let mut primary = None;
        let count = CFArrayGetCount(arr);
        let mut buf = [0 as c_char; 128];
        for i in 0..count {
            let item = CFArrayGetValueAtIndex(arr, i);
            if !item.is_null()
                && CFStringGetCString(
                    item,
                    buf.as_mut_ptr(),
                    buf.len() as CFIndex,
                    K_CF_STRING_ENCODING_UTF8,
                ) != 0
            {
                if let Ok(s) = CStr::from_ptr(buf.as_ptr()).to_str() {
                    let trimmed = s.trim();
                    if !trimmed.is_empty() {
                        primary = Some(trimmed.to_string());
                        break;
                    }
                }
            }
        }
        CFRelease(arr);
        primary
    }
}

#[cfg(target_os = "windows")]
fn platform_primary_locale() -> Option<String> {
    const MUI_LANGUAGE_NAME: u32 = 0x8;
    #[link(name = "kernel32")]
    extern "system" {
        fn GetUserPreferredUILanguages(
            dw_flags: u32,
            pul_num_languages: *mut u32,
            pwsz_languages_buffer: *mut u16,
            pcch_languages_buffer: *mut u32,
        ) -> i32;
        fn GetUserDefaultLocaleName(lp_locale_name: *mut u16, cch_locale_name: i32) -> i32;
    }

    unsafe {
        let mut num_langs: u32 = 0;
        let mut cch_buf: u32 = 0;
        if GetUserPreferredUILanguages(
            MUI_LANGUAGE_NAME,
            &mut num_langs,
            std::ptr::null_mut(),
            &mut cch_buf,
        ) != 0
            && cch_buf > 0
        {
            let mut buf = vec![0u16; cch_buf as usize];
            if GetUserPreferredUILanguages(
                MUI_LANGUAGE_NAME,
                &mut num_langs,
                buf.as_mut_ptr(),
                &mut cch_buf,
            ) != 0
            {
                for part in buf.split(|&ch| ch == 0) {
                    if part.is_empty() {
                        continue;
                    }
                    let s = String::from_utf16_lossy(part);
                    let trimmed = s.trim();
                    if !trimmed.is_empty() {
                        return Some(trimmed.to_string());
                    }
                }
            }
        }

        let mut loc_buf = [0u16; 85];
        let len = GetUserDefaultLocaleName(loc_buf.as_mut_ptr(), loc_buf.len() as i32);
        if len > 1 {
            let s = String::from_utf16_lossy(&loc_buf[..(len as usize - 1)]);
            let trimmed = s.trim();
            if !trimmed.is_empty() {
                return Some(trimmed.to_string());
            }
        }
    }
    None
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn platform_primary_locale() -> Option<String> {
    None
}

pub fn detect_system_language() -> &'static str {
    if let Some(os_locale) = platform_primary_locale() {
        return match_supported_lang(&os_locale).unwrap_or("zh-CN");
    }
    for key in ["LC_ALL", "LC_MESSAGES", "LANGUAGE", "LANG"] {
        if let Ok(val) = std::env::var(key) {
            let trimmed = val.trim();
            if !trimmed.is_empty() && !trimmed.eq_ignore_ascii_case("C") && !trimmed.eq_ignore_ascii_case("POSIX") {
                return match_supported_lang(trimmed).unwrap_or("zh-CN");
            }
        }
    }
    "zh-CN"
}

fn default_language() -> String {
    detect_system_language().to_string()
}

fn default_anim_style() -> String {
    "svg".to_string()
}

fn default_true() -> bool {
    true
}

fn default_sound_volume() -> f32 {
    0.72
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct AppSettings {
    #[serde(default = "default_language")]
    pub language: String, // "zh-CN" | "zh-TW" | "en" | "ja" | "ko" | "ru"
    pub daily_water_goal_ml: u32,
    pub idle_threshold_secs: u32,
    pub smart_idle_reset: bool,
    #[serde(default = "default_true")]
    pub smart_fullscreen_dnd: bool,
    #[serde(default)]
    pub fullscreen_dnd_default_migrated: bool,
    #[serde(default)]
    pub hydration_goal_migrated: bool,
    pub privacy_mode: bool,
    pub sound_enabled: bool,
    pub sound_volume: f32,
    pub show_menubar_timer: bool,
    pub autostart: bool,
    pub theme: String,
    #[serde(default = "default_anim_style")]
    pub animation_style: String, // "svg"
    #[serde(default = "default_true")]
    pub auto_check_updates: bool,
    #[serde(default)]
    pub update_endpoint_override: String,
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
            hydration_goal_migrated: true,
            privacy_mode: false,
            sound_enabled: true,
            sound_volume: 0.72,
            show_menubar_timer: true,
            autostart: false,
            theme: "light".to_string(),
            animation_style: "svg".to_string(),
            auto_check_updates: true,
            update_endpoint_override: String::new(),
        }
    }
}

impl AppSettings {
    /// Release builds pin the update source to official endpoints; custom mirror overrides are
    /// only honored in debug/test builds. Returns true if anything changed.
    pub fn enforce_release_endpoints(&mut self) -> bool {
        #[cfg(not(any(debug_assertions, test)))]
        {
            if !self.update_endpoint_override.is_empty() {
                self.update_endpoint_override.clear();
                return true;
            }
            false
        }
        #[cfg(any(debug_assertions, test))]
        {
            false
        }
    }

    /// Effective custom update mirror; always `None` in release builds.
    pub fn update_mirror_override(&self) -> Option<String> {
        #[cfg(not(any(debug_assertions, test)))]
        {
            None
        }
        #[cfg(any(debug_assertions, test))]
        {
            let m = self.update_endpoint_override.trim();
            if m.is_empty() {
                None
            } else {
                Some(m.to_string())
            }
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
    #[serde(default)]
    pub progress_ledger: BTreeMap<String, LedgerEntry>,
}

pub type StatsHistory = BTreeMap<String, DailyStats>;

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
    #[serde(default = "default_true")]
    pub sound_enabled: bool,
    #[serde(default = "default_sound_volume")]
    pub sound_volume: f32,
    pub today_water_ml: u32,
    pub daily_water_goal_ml: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub goal_progress_current: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub goal_progress_target: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub goal_progress_unit: Option<String>,
    pub triggered_at: String,
    pub preview_only: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EvaluatedGoal {
    pub daily_state: DailyTaskState,
    pub current: Option<u32>,
    pub target: Option<u32>,
    pub unit: Option<String>,
}

pub fn ledger_key_for_builtin_kind(kind: &TaskKind) -> Option<&'static str> {
    match kind {
        TaskKind::Hydration => Some("hydration"),
        TaskKind::EyeRest => Some("kind:eye_rest"),
        TaskKind::Cervical => Some("kind:cervical"),
        TaskKind::Wrist => Some("kind:wrist"),
        TaskKind::UpperBack => Some("kind:upper_back"),
        TaskKind::Standing => Some("kind:standing"),
        TaskKind::Kegel => Some("kind:kegel"),
        TaskKind::CalfRaise => Some("kind:calf_raise"),
        TaskKind::Breathing => Some("kind:breathing"),
        TaskKind::MicroCheck => Some("kind:micro_check"),
        TaskKind::ChairSquat => Some("kind:chair_squat"),
        TaskKind::HipFlexor => Some("kind:hip_flexor"),
        TaskKind::ThoracicRotation => Some("kind:thoracic_rotation"),
        TaskKind::AnklePump => Some("kind:ankle_pump"),
        TaskKind::Custom => None,
    }
}

pub fn canonical_quota_unit(raw_unit: &str) -> String {
    let trimmed = raw_unit.trim();
    if trimmed.is_empty() {
        return "default".to_string();
    }
    let lower = trimmed.to_lowercase();
    match lower.as_str() {
        "ml" | "毫升" | "мл" => "ml".to_string(),
        "set" | "sets" | "组" | "組" | "セット" | "세트" | "подх" | "подх." | "подход" | "подхода" | "подходов" => {
            "set".to_string()
        }
        "rep" | "reps" | "个" | "個" | "回" | "회" | "повтор" | "повтора" | "повторов" | "повторений" => {
            "rep".to_string()
        }
        "min" | "mins" | "minute" | "minutes" | "分钟" | "分鐘" | "分" | "분" | "мин" | "мин." => {
            "min".to_string()
        }
        "sec" | "secs" | "second" | "seconds" | "秒" | "초" | "сек" | "сек." => "sec".to_string(),
        "cup" | "cups" | "杯" | "잔" | "стакан" | "стакана" | "чашка" => "cup".to_string(),
        "time" | "times" | "session" | "sessions" | "x" | "次" | "раз" => "checkin".to_string(),
        _ => lower,
    }
}

pub fn base_ledger_key(task: &ReminderTask) -> String {
    if let Some(ref goal) = task.daily_goal {
        let explicit = match goal {
            DailyGoalSpec::Quota { ledger_key, .. } | DailyGoalSpec::Paced { ledger_key, .. } => {
                ledger_key.as_deref()
            }
        };
        if let Some(k) = explicit.map(str::trim).filter(|s| !s.is_empty()) {
            return k.to_string();
        }
    }
    ledger_key_for_builtin_kind(&task.kind)
        .map(str::to_string)
        .unwrap_or_else(|| task.id.clone())
}

pub fn canonical_ledger_key(task: &ReminderTask) -> String {
    let base = base_ledger_key(task);
    match task.daily_goal {
        Some(DailyGoalSpec::Quota { ref unit, .. }) => {
            let norm_unit = canonical_quota_unit(unit);
            let is_native = (base == "hydration" && norm_unit == "ml")
                || (base.starts_with("kind:") && norm_unit == "set");
            if is_native {
                base
            } else {
                format!("{base}#unit:{norm_unit}")
            }
        }
        _ => base,
    }
}

pub fn builtin_kind_stat_count(kind: &TaskKind, st: &DailyStats) -> u32 {
    match kind {
        TaskKind::Hydration => st
            .logs
            .iter()
            .filter(|l| l.kind == TaskKind::Hydration)
            .count() as u32,
        TaskKind::EyeRest => st.eye_rest_count,
        TaskKind::Cervical => st.cervical_count,
        TaskKind::Wrist => st.wrist_count,
        TaskKind::UpperBack => st.upper_back_count,
        TaskKind::Standing => st.standing_count,
        TaskKind::Kegel => st.kegel_count,
        TaskKind::CalfRaise => st.calf_raise_count,
        TaskKind::Breathing => st.breathing_count,
        TaskKind::MicroCheck => st.micro_check_count,
        TaskKind::ChairSquat => st.chair_squat_count,
        TaskKind::HipFlexor => st.hip_flexor_count,
        TaskKind::ThoracicRotation => st.thoracic_rotation_count,
        TaskKind::AnklePump => st.ankle_pump_count,
        TaskKind::Custom => 0,
    }
}

pub fn record_ledger_progress(
    st: &mut DailyStats,
    ledger_key: &str,
    added_value: u32,
    time_str: &str,
) {
    let entry = st
        .progress_ledger
        .entry(ledger_key.to_string())
        .or_default();
    entry.value = entry.value.saturating_add(added_value);
    entry.checkins = entry.checkins.saturating_add(1);
    entry.last_logged_at = Some(time_str.to_string());
}

pub fn evaluate_task_daily_goal(
    task: &ReminderTask,
    today_stats: Option<&DailyStats>,
    lang: &str,
) -> EvaluatedGoal {
    let Some(ref goal) = task.daily_goal else {
        return EvaluatedGoal {
            daily_state: DailyTaskState::Active,
            current: None,
            target: None,
            unit: None,
        };
    };

    let key = canonical_ledger_key(task);
    let norm_lang = normalize_lang(lang);

    match goal {
        DailyGoalSpec::Quota {
            target,
            unit,
            stop_when_met,
            ..
        } => {
            let ledger_val = today_stats
                .and_then(|s| s.progress_ledger.get(&key))
                .map(|e| e.value)
                .unwrap_or(0);
            let cur = if key == "hydration" {
                today_stats
                    .map(|s| s.water_ml)
                    .unwrap_or(0)
                    .max(ledger_val)
            } else {
                ledger_val
            };
            let tgt = (*target).max(1);
            let met = cur >= tgt;
            let daily_state = if !met {
                DailyTaskState::Active
            } else if *stop_when_met {
                DailyTaskState::GoalMetPaused
            } else {
                DailyTaskState::GoalMetContinuing
            };
            let unit_label = if unit.trim().is_empty() {
                match norm_lang {
                    "en" => "units",
                    "ja" => "回",
                    "ko" => "회",
                    "ru" => "ед.",
                    _ => "次",
                }
                .to_string()
            } else {
                unit.trim().to_string()
            };
            EvaluatedGoal {
                daily_state,
                current: Some(cur),
                target: Some(tgt),
                unit: Some(unit_label),
            }
        }
        DailyGoalSpec::Paced {
            target_count,
            stop_when_met,
            ..
        } => {
            let ledger_cnt = today_stats
                .and_then(|s| s.progress_ledger.get(&key))
                .map(|e| e.checkins)
                .unwrap_or(0);
            let fallback_cnt = today_stats
                .map(|s| {
                    if ledger_key_for_builtin_kind(&task.kind) == Some(key.as_str()) {
                        builtin_kind_stat_count(&task.kind, s)
                    } else {
                        0
                    }
                })
                .unwrap_or(0);
            let cur = ledger_cnt.max(fallback_cnt);
            let unit_label = match norm_lang {
                "en" => "x",
                "ja" => "回",
                "ko" => "회",
                "ru" => "раз",
                _ => "次",
            }
            .to_string();

            if let Some(raw_tgt) = target_count {
                let tgt = (*raw_tgt).max(1);
                let met = cur >= tgt;
                let daily_state = if !met {
                    DailyTaskState::Active
                } else if *stop_when_met {
                    DailyTaskState::GoalMetPaused
                } else {
                    DailyTaskState::GoalMetContinuing
                };
                EvaluatedGoal {
                    daily_state,
                    current: Some(cur),
                    target: Some(tgt),
                    unit: Some(unit_label),
                }
            } else {
                EvaluatedGoal {
                    daily_state: DailyTaskState::Active,
                    current: Some(cur),
                    target: None,
                    unit: Some(unit_label),
                }
            }
        }
    }
}

pub fn localized_builtin_title<'a>(task_id: &str, fallback: &'a str, lang: &str) -> &'a str {
    match normalize_lang(lang) {
        "en" => match task_id {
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
        },
        "ja" => match task_id {
            "builtin-eye-rest" => "20-20-20 遠望アイケア",
            "builtin-hydration" => "水分補給",
            "builtin-cervical" => "頸椎リセット",
            "builtin-kegel" => "骨盤底筋トレーニング",
            "builtin-calf-raise" => "ヒラメ筋かかと上げ",
            "builtin-standing" => "腰椎減圧ストレッチ",
            "builtin-wrist" => "手首・腱グライド",
            "builtin-upper-back" => "肩甲骨Wオープン",
            "builtin-breathing" => "生理的ため息",
            "builtin-micro-check" => "まばたき・顎リラックス",
            "builtin-chair-squat" => "食後の椅子スクワット",
            "builtin-hip-flexor" => "腸腰筋ストレッチ",
            "builtin-thoracic-rotation" => "胸椎ローテーション",
            "builtin-ankle-pump" => "足首ポンプ・神経グライド",
            "preset-sit-stand-desk" => "昇降デスク切り替え",
            "preset-post-lunch-glucose" => "食後血糖ケアスクワット",
            "preset-posture-legs" => "座り姿勢リセット",
            "preset-walk-restroom" => "離席ウォーキング",
            _ => fallback,
        },
        "ko" => match task_id {
            "builtin-eye-rest" => "20-20-20 눈 휴식",
            "builtin-hydration" => "수분 보충",
            "builtin-cervical" => "경추 리셋",
            "builtin-kegel" => "케겔 골반저근 운동",
            "builtin-calf-raise" => "가자미근 뒤꿈치 들기",
            "builtin-standing" => "요추 감압 스트레칭",
            "builtin-wrist" => "손목·힘줄 글라이드",
            "builtin-upper-back" => "등·어깨 W 오픈",
            "builtin-breathing" => "생리적 한숨 호흡",
            "builtin-micro-check" => "눈 깜빡임·턱 이완",
            "builtin-chair-squat" => "식후 의자 스쿼트",
            "builtin-hip-flexor" => "장요근 이완 스트레칭",
            "builtin-thoracic-rotation" => "흉추 회전 스트레칭",
            "builtin-ankle-pump" => "책상 아래 발목 펌프",
            "preset-sit-stand-desk" => "모션데스크 교대",
            "preset-post-lunch-glucose" => "식후 혈당 스쿼트",
            "preset-posture-legs" => "바른 착석 자세",
            "preset-walk-restroom" => "자리 비우기 걸음",
            _ => fallback,
        },
        "ru" => match task_id {
            "builtin-eye-rest" => "Отдых для глаз 20-20-20",
            "builtin-hydration" => "Водный баланс",
            "builtin-cervical" => "Разгрузка шеи",
            "builtin-kegel" => "Ритм мышц тазового дна",
            "builtin-calf-raise" => "Подъём на носки (камбаловидная)",
            "builtin-standing" => "Декомпрессия поясницы",
            "builtin-wrist" => "Разминка запястий и сухожилий",
            "builtin-upper-back" => "W-раскрытие плеч и лопаток",
            "builtin-breathing" => "Физиологический вздох",
            "builtin-micro-check" => "Моргание и расслабление челюсти",
            "builtin-chair-squat" => "Приседания со стулом",
            "builtin-hip-flexor" => "Растяжка сгибателей бедра",
            "builtin-thoracic-rotation" => "Ротация грудного отдела",
            "builtin-ankle-pump" => "Голеностопный насос",
            "preset-sit-stand-desk" => "Чередование сидя / стоя",
            "preset-post-lunch-glucose" => "Разминка после обеда",
            "preset-posture-legs" => "Проверка осанки",
            "preset-walk-restroom" => "Короткая прогулка",
            _ => fallback,
        },
        "zh-TW" => match task_id {
            "builtin-eye-rest" => "20-20-20 遠眺護眼",
            "builtin-hydration" => "飲水補給",
            "builtin-cervical" => "頸椎復位",
            "builtin-kegel" => "凱格爾訓練",
            "builtin-calf-raise" => "比目魚肌提踵",
            "builtin-standing" => "腰椎減壓",
            "builtin-wrist" => "腕指舒緩",
            "builtin-upper-back" => "肩背展開",
            "builtin-breathing" => "生理嘆息",
            "builtin-micro-check" => "潤眼鬆頜",
            "builtin-chair-squat" => "餐後椅式起坐",
            "builtin-hip-flexor" => "髂腰肌鬆解",
            "builtin-thoracic-rotation" => "胸椎旋轉開胸",
            "builtin-ankle-pump" => "桌下踝泵滑動",
            "preset-sit-stand-desk" => "升降桌交替",
            "preset-post-lunch-glucose" => "餐後控糖起坐",
            "preset-posture-legs" => "坐姿歸正",
            "preset-walk-restroom" => "離座走動",
            _ => fallback,
        },
        _ => match task_id {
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
        },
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
            daily_goal: None,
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
            daily_goal: Some(DailyGoalSpec::Quota {
                target: 2000,
                unit: "ml".to_string(),
                default_step: 200,
                quick_steps: vec![150, 200, 300],
                stop_when_met: true,
                reset_timer_on_log: true,
                ledger_key: Some("hydration".to_string()),
            }),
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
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
            daily_goal: None,
        },
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn match_and_normalize_lang_distinguishes_simp_and_trad_chinese_with_zh_cn_fallback() {
        // Simplified Chinese variants
        assert_eq!(match_supported_lang("zh"), Some("zh-CN"));
        assert_eq!(match_supported_lang("zh-CN"), Some("zh-CN"));
        assert_eq!(match_supported_lang("zh_CN.UTF-8"), Some("zh-CN"));
        assert_eq!(match_supported_lang("zh-Hans"), Some("zh-CN"));
        assert_eq!(match_supported_lang("zh-Hans-CN"), Some("zh-CN"));
        assert_eq!(match_supported_lang("zh-SG"), Some("zh-CN"));

        // Traditional Chinese variants
        assert_eq!(match_supported_lang("zh-TW"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh_TW.UTF-8"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh-Hant"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh-Hant-TW"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh-Hant-HK"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh-HK"), Some("zh-TW"));
        assert_eq!(match_supported_lang("zh_MO"), Some("zh-TW"));

        // Other supported locales
        assert_eq!(match_supported_lang("en-US"), Some("en"));
        assert_eq!(match_supported_lang("ja_JP.UTF-8"), Some("ja"));
        assert_eq!(match_supported_lang("ko-KR"), Some("ko"));
        assert_eq!(match_supported_lang("ru_RU.UTF-8"), Some("ru"));

        // Unmatched / C / empty fall back to Simplified Chinese (zh-CN)
        assert_eq!(match_supported_lang("fr-FR"), None);
        assert_eq!(match_supported_lang("de_DE.UTF-8"), None);
        assert_eq!(match_supported_lang("C"), None);
        assert_eq!(match_supported_lang(""), None);
        assert_eq!(normalize_lang("fr-FR"), "zh-CN");
        assert_eq!(normalize_lang(""), "zh-CN");
        assert_eq!(normalize_lang("zh-Hant-HK"), "zh-TW");
    }

    #[test]
    fn localized_titles_and_units_support_traditional_chinese() {
        assert_eq!(localized_brand_title("zh-CN"), "轻刻 DeskPulse");
        assert_eq!(localized_brand_title("zh-TW"), "輕刻 DeskPulse");
        assert_eq!(localized_brand_title("en"), "DeskPulse");
        assert_eq!(
            localized_builtin_title("builtin-eye-rest", "fallback", "zh-TW"),
            "20-20-20 遠眺護眼"
        );
        assert_eq!(canonical_quota_unit("組"), "set");
        assert_eq!(canonical_quota_unit("分鐘"), "min");
    }
}
