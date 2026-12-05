export type TaskKind =
  | "hydration"
  | "eye_rest"
  | "standing"
  | "kegel"
  | "calf_raise"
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
}

export interface RuntimeTaskStatus {
  task_id: string;
  seconds_remaining: number | null;
  next_fire_label: string;
  snoozed: boolean;
}

export interface SchedulerSnapshot {
  statuses: RuntimeTaskStatus[];
  nearest_task_title: string | null;
  nearest_seconds: number | null;
  dnd_remaining_secs: number | null;
  system_idle_secs: number;
}

export interface AppSettings {
  daily_water_goal_ml: number;
  idle_threshold_secs: number;
  smart_idle_reset: boolean;
  smart_fullscreen_dnd: boolean;
  privacy_mode: boolean;
  sound_enabled: boolean;
  sound_volume: number;
  show_menubar_timer: boolean;
  autostart: boolean;
  theme: "system" | "light" | "dark";
  dodo_checkout_url: string;
  dodo_product_id: string;
  dodo_env: "live" | "test";
}

export interface DailyStats {
  date: string;
  water_ml: number;
  completed_total: number;
  eye_rest_count: number;
  standing_count: number;
  kegel_count: number;
  calf_raise_count: number;
  custom_count: number;
  active_seconds_trained: number;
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
  task: ReminderTask;
  privacy_mode: boolean;
  is_pro: boolean;
  free_pro_trials_remaining: number;
  today_water_ml: number;
  daily_water_goal_ml: number;
  triggered_at: string;
  preview_only: boolean;
}

export interface BootstrapData {
  settings: AppSettings;
  tasks: ReminderTask[];
  today_stats: DailyStats;
  stats_history: StatsHistory;
  license: LicenseView;
  scheduler: SchedulerSnapshot;
}

export type PhaseCue = "contract" | "hold" | "relax" | "focus";

export interface GuidedPhaseSpec {
  label: string;
  privacyLabel: string;
  hint: string;
  privacyHint: string;
  durationSecs: number;
  cue: PhaseCue;
}

export interface WorkoutModeSpec {
  id: string;
  name: string;
  badge: string;
  proOnly: boolean;
  summary: string;
  cycles: number;
  phases: GuidedPhaseSpec[];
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
