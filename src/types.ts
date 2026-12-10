export type TaskKind =
  | "hydration"
  | "eye_rest"
  | "cervical"
  | "wrist"
  | "upper_back"
  | "standing"
  | "kegel"
  | "calf_raise"
  | "breathing"
  | "micro_check"
  | "chair_squat"
  | "hip_flexor"
  | "thoracic_rotation"
  | "ankle_pump"
  | "custom";

export type TriggerConfig =
  | {
      type: "interval";
      every_minutes: number;
      reset_on_idle: boolean;
    }
  | {
      type: "fixed_time";
      times: string[];
      weekdays: number[]; // 1 = Mon .. 7 = Sun
    }
  | {
      type: "countdown";
      duration_minutes: number;
    };

export interface CustomWorkoutParams {
  contract_secs: number;
  hold_secs: number;
  relax_secs: number;
  cycles: number;
}

export type MediaKind =
  | "vector_svg"
  | "image"
  | "animated_image"
  | "video";

export type MediaSource =
  | "builtin_svg"
  | "bundled_asset"
  | "user_upload";

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  source: MediaSource;
  mime?: string | null;
  local_rel_path?: string | null;
  builtin_ref?: string | null;
  poster_rel_path?: string | null;
  sha256?: string | null;
  size_bytes?: number | null;
  width?: number | null;
  height?: number | null;
  loop_playback?: boolean;
  muted?: boolean;
}

export type CustomTrainingMode = "display_only" | "guided";

export interface CustomTrainingPhase {
  id: string;
  label: string;
  hint: string;
  duration_secs: number;
  cue: PhaseCue;
  media_id?: string | null;
}

export interface CustomTrainingSpec {
  mode: CustomTrainingMode;
  media_assets: MediaAsset[];
  cycles: number;
  phases: CustomTrainingPhase[];
}

export type DailyGoalSpec =
  | {
      mode: "quota";
      target: number;
      unit: string;
      default_step: number;
      quick_steps: number[];
      stop_when_met: boolean;
      reset_timer_on_log: boolean;
      ledger_key?: string | null;
    }
  | {
      mode: "paced";
      target_count?: number | null;
      stop_when_met: boolean;
      reset_timer_on_log: boolean;
      ledger_key?: string | null;
    };

export type DailyTaskState =
  | "active"
  | "goal_met_paused"
  | "goal_met_continuing";

export interface LedgerEntry {
  value: number;
  checkins: number;
  last_logged_at?: string | null;
}

export interface ReminderTask {
  id: string;
  builtin: boolean;
  kind: TaskKind;
  title: string;
  subtitle: string;
  icon: string;
  enabled: boolean;
  trigger: TriggerConfig;
  popup_intensity: "hud" | "overlay";
  sound: "bowl" | "drop" | "woodblock" | "chime" | "mute";
  selected_mode_id?: string | null;
  custom_workout?: CustomWorkoutParams | null;
  water_ml_step?: number | null;
  custom_training?: CustomTrainingSpec | null;
  daily_goal?: DailyGoalSpec | null;
}

export interface RuntimeTaskStatus {
  task_id: string;
  seconds_remaining: number | null;
  next_fire_label: string;
  snoozed: boolean;
  daily_state?: DailyTaskState;
  progress_current?: number | null;
  progress_target?: number | null;
  progress_unit?: string | null;
}

export interface SchedulerSnapshot {
  statuses: RuntimeTaskStatus[];
  nearest_task_title: string | null;
  nearest_seconds: number | null;
  dnd_remaining_secs: number | null;
  system_idle_secs: number;
  screen_locked?: boolean;
  fullscreen_busy?: boolean;
}

export type AppLocale = "zh-CN" | "en";

export interface AppSettings {
  language?: AppLocale;
  daily_water_goal_ml: number;
  idle_threshold_secs: number;
  smart_idle_reset: boolean;
  smart_fullscreen_dnd: boolean;
  fullscreen_dnd_default_migrated?: boolean;
  hydration_goal_migrated?: boolean;
  privacy_mode: boolean;
  sound_enabled: boolean;
  sound_volume: number;
  show_menubar_timer: boolean;
  autostart: boolean;
  theme: "system" | "light" | "dark";
  animation_style?: "svg" | "gif";
  auto_check_updates?: boolean;
  update_endpoint_override?: string;
  dodo_checkout_url: string;
  dodo_product_id: string;
  dodo_env: "live" | "test";
}

export interface WorkoutLogItem {
  time: string;
  kind: TaskKind;
  title: string;
  mode_name?: string | null;
  duration_secs: number;
  water_ml: number;
}

export interface DailyStats {
  date: string;
  water_ml: number;
  completed_total: number;
  eye_rest_count: number;
  cervical_count: number;
  wrist_count: number;
  upper_back_count: number;
  standing_count: number;
  kegel_count: number;
  calf_raise_count: number;
  breathing_count: number;
  micro_check_count: number;
  chair_squat_count?: number;
  hip_flexor_count?: number;
  thoracic_rotation_count?: number;
  ankle_pump_count?: number;
  custom_count: number;
  active_seconds_trained: number;
  hourly_counts?: number[];
  logs?: WorkoutLogItem[];
  progress_ledger?: Record<string, LedgerEntry>;
}

export type StatsHistory = Record<string, DailyStats>;

export interface LicenseView {
  is_pro: boolean;
  license_key_masked: string | null;
  instance_id: string | null;
  customer_email: string | null;
  device_name: string;
  activated_at: string | null;
  last_validated_at: string | null;
  free_pro_trials_remaining: number;
  max_devices: number;
}

export interface ActivePopupPayload {
  session_id?: string;
  task: ReminderTask;
  language?: AppLocale;
  privacy_mode: boolean;
  animation_style?: "svg" | "gif";
  sound_enabled?: boolean;
  sound_volume?: number;
  is_pro: boolean;
  free_pro_trials_remaining: number;
  today_water_ml: number;
  daily_water_goal_ml: number;
  goal_progress_current?: number | null;
  goal_progress_target?: number | null;
  goal_progress_unit?: string | null;
  triggered_at: string;
  preview_only: boolean;
}

export interface UpdateCheckInfo {
  current_version: string;
  update_available: boolean;
  latest_version: string | null;
  release_notes: string | null;
  published_at: string | null;
  checked_at: string;
  error_hint: string | null;
}

export interface UpdateProgressEvent {
  phase: "downloading" | "installing" | "ready_to_restart";
  downloaded_bytes: number;
  total_bytes: number | null;
  percent: number | null;
}

export interface BootstrapData {
  app_version?: string;
  settings: AppSettings;
  tasks: ReminderTask[];
  today_stats: DailyStats;
  stats_history: StatsHistory;
  license: LicenseView;
  scheduler: SchedulerSnapshot;
  update_info?: UpdateCheckInfo | null;
  initial_workout_kind?: TaskKind | null;
}

export type PhaseCue = "contract" | "hold" | "relax" | "focus";

export interface GuidedPhaseSpec {
  label: string;
  privacyLabel: string;
  hint: string;
  privacyHint: string;
  durationSecs: number;
  cue: PhaseCue;
  visual?: MediaAsset | null;
}

export interface WorkoutModeSpec {
  id: string;
  name: string;
  badge: string;
  proOnly: boolean;
  summary: string;
  cycles: number;
  phases: GuidedPhaseSpec[];
  coverVisual?: MediaAsset | null;
}

export interface ExerciseGuideInfo {
  kind: TaskKind;
  name: string;
  privacyTitle: string;
  tagline: string;
  whyItMatters: string;
  howToSteps: string[];
  cautions: string[];
  modes: WorkoutModeSpec[];
}

export interface OfficePresetSpec {
  presetId: string;
  badge: string;
  iconKey: "sit_stand" | "post_lunch" | "posture_align" | "walk_break";
  kind?: TaskKind;
  selectedModeId?: string | null;
  title: string;
  subtitle: string;
  scheduleSummary: string;
  sound: ReminderTask["sound"];
  trigger: TriggerConfig;
}
