import {
  ActivePopupPayload,
  AppSettings,
  BootstrapData,
  DailyStats,
  ReminderTask,
  SchedulerSnapshot,
  StatsHistory,
  UpdateCheckInfo,
} from "../types";
import { detectSystemLocale } from "../i18n";

function buildDemoTasks(): ReminderTask[] {
  return [
    {
      id: "builtin-eye-rest",
      builtin: true,
      kind: "eye_rest",
      title: "20-20-20 远眺护眼",
      subtitle: "视线移向 6 米外，自然眨眼 20 秒",
      icon: "eye",
      enabled: true,
      trigger: { type: "interval", every_minutes: 20, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "drop",
      selected_mode_id: "eye-standard",
    },
    {
      id: "builtin-hydration",
      builtin: true,
      kind: "hydration",
      title: "饮水补给",
      subtitle: "小口慢饮温水，保持身体水分平衡",
      icon: "droplet",
      enabled: true,
      trigger: { type: "interval", every_minutes: 45, reset_on_idle: false },
      popup_intensity: "hud",
      sound: "drop",
      water_ml_step: 200,
      daily_goal: {
        mode: "quota",
        target: 2000,
        unit: "ml",
        default_step: 200,
        quick_steps: [150, 200, 300],
        stop_when_met: true,
        reset_timer_on_log: true,
        ledger_key: "hydration",
      },
    },
    {
      id: "builtin-cervical",
      builtin: true,
      kind: "cervical",
      title: "颈椎复位",
      subtitle: "水平收下巴与静力抗阻，缓解探颈负荷",
      icon: "cervical",
      enabled: true,
      trigger: { type: "interval", every_minutes: 50, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "bowl",
      selected_mode_id: "cervical-chintuck",
    },
    {
      id: "builtin-wrist",
      builtin: true,
      kind: "wrist",
      title: "腕指舒缓",
      subtitle: "伸屈腕与五指肌腱滑动，减轻腕管紧绷",
      icon: "wrist",
      enabled: true,
      trigger: { type: "interval", every_minutes: 90, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "chime",
      selected_mode_id: "wrist-carpal",
    },
    {
      id: "builtin-kegel",
      builtin: true,
      kind: "kegel",
      title: "凯格尔训练",
      subtitle: "坐姿节律收放，激活盆底核心肌群",
      icon: "sparkles",
      enabled: false,
      trigger: {
        type: "fixed_time",
        times: ["11:00", "16:00"],
        weekdays: [1, 2, 3, 4, 5],
      },
      popup_intensity: "hud",
      sound: "chime",
      selected_mode_id: "kegel-starter",
      custom_workout: {
        contract_secs: 4,
        hold_secs: 3,
        relax_secs: 4,
        cycles: 10,
      },
    },
    {
      id: "builtin-calf-raise",
      builtin: true,
      kind: "calf_raise",
      title: "比目鱼肌提踵",
      subtitle: "规律抬放脚跟，加速下肢静脉回流",
      icon: "footprints",
      enabled: false,
      trigger: {
        type: "fixed_time",
        times: ["14:30", "17:15"],
        weekdays: [1, 2, 3, 4, 5],
      },
      popup_intensity: "hud",
      sound: "woodblock",
      selected_mode_id: "calf-seated",
    },
    {
      id: "builtin-standing",
      builtin: true,
      kind: "standing",
      title: "腰椎减压",
      subtitle: "起身托腰后展与收臀，释放椎间盘压力",
      icon: "accessibility",
      enabled: false,
      trigger: { type: "interval", every_minutes: 60, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "bowl",
      selected_mode_id: "lumbar-standing",
    },
    {
      id: "builtin-upper-back",
      builtin: true,
      kind: "upper_back",
      title: "肩背展开",
      subtitle: "外旋后夹肩胛与胸椎延展，改善圆肩内扣",
      icon: "upper_back",
      enabled: false,
      trigger: { type: "interval", every_minutes: 75, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "woodblock",
      selected_mode_id: "upper-w-squeeze",
    },
    {
      id: "builtin-breathing",
      builtin: true,
      kind: "breathing",
      title: "生理叹息",
      subtitle: "双吸一长呼，45 秒平复心率与盯屏屏气",
      icon: "wind",
      enabled: false,
      trigger: {
        type: "fixed_time",
        times: ["13:50", "16:30"],
        weekdays: [1, 2, 3, 4, 5],
      },
      popup_intensity: "hud",
      sound: "bowl",
      selected_mode_id: "breath-sigh",
    },
    {
      id: "builtin-micro-check",
      builtin: true,
      kind: "micro_check",
      title: "润眼松颌",
      subtitle: "完全闭眼润泽泪膜，放松后槽牙与双肩",
      icon: "sparkle",
      enabled: false,
      trigger: { type: "interval", every_minutes: 40, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "drop",
      selected_mode_id: "micro-blink-jaw",
    },
    {
      id: "builtin-chair-squat",
      builtin: true,
      kind: "chair_squat",
      title: "餐后椅式起坐",
      subtitle: "激活臀腿大肌群代谢糖原，平抑餐后困倦",
      icon: "chair_squat",
      enabled: false,
      trigger: {
        type: "fixed_time",
        times: ["12:45", "15:30"],
        weekdays: [1, 2, 3, 4, 5],
      },
      popup_intensity: "hud",
      sound: "woodblock",
      selected_mode_id: "squat-chair",
    },
    {
      id: "builtin-hip-flexor",
      builtin: true,
      kind: "hip_flexor",
      title: "髂腰肌松解",
      subtitle: "伸展缩短髋前侧，解除骨盆前倾腰椎拉力",
      icon: "hip_flexor",
      enabled: false,
      trigger: { type: "interval", every_minutes: 80, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "bowl",
      selected_mode_id: "hip-lunge",
    },
    {
      id: "builtin-thoracic-rotation",
      builtin: true,
      kind: "thoracic_rotation",
      title: "胸椎旋转开胸",
      subtitle: "固定骨盆向侧后旋转胸廓，减少颈腰代偿",
      icon: "thoracic_rotation",
      enabled: false,
      trigger: { type: "interval", every_minutes: 70, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "bowl",
      selected_mode_id: "thoracic-seated-twist",
    },
    {
      id: "builtin-ankle-pump",
      builtin: true,
      kind: "ankle_pump",
      title: "桌下踝泵滑动",
      subtitle: "勾绷踝泵与坐骨神经滑动，预防下肢淤胀麻木",
      icon: "ankle_pump",
      enabled: false,
      trigger: { type: "interval", every_minutes: 55, reset_on_idle: true },
      popup_intensity: "hud",
      sound: "chime",
      selected_mode_id: "ankle-dvt-pump",
    },
  ];
}

function formatDateKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildDemoStatsHistory(): {
  today: DailyStats;
  history: StatsHistory;
} {
  const history: StatsHistory = {};
  for (let i = 10; i >= 0; i--) {
    const date = formatDateKey(i);
    const isToday = i === 0;
    const water = isToday ? 1600 : 1800 + ((i % 3) * 200);
    const st: DailyStats = {
      date,
      water_ml: water,
      completed_total: isToday ? 18 : 15 + (i % 5),
      eye_rest_count: isToday ? 4 : 4 + (i % 2),
      cervical_count: isToday ? 3 : 2 + (i % 2),
      wrist_count: 1,
      upper_back_count: 1,
      standing_count: 1,
      kegel_count: 1,
      calf_raise_count: 2,
      breathing_count: 1,
      micro_check_count: 1,
      chair_squat_count: 1,
      hip_flexor_count: 1,
      thoracic_rotation_count: 0,
      ankle_pump_count: 1,
      custom_count: 0,
      active_seconds_trained: isToday ? 680 : 620 + i * 18,
      hourly_counts: [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 2, 1, 2, 3, 2, 2, 1, 0, 0, 0, 0, 0, 0,
      ],
      logs: isToday
        ? [
            {
              time: "09:45",
              kind: "eye_rest",
              title: "20-20-20 远眺护眼",
              mode_name: "20 秒远眺放松",
              duration_secs: 20,
              water_ml: 0,
            },
            {
              time: "10:30",
              kind: "cervical",
              title: "颈椎复位",
              mode_name: "麦肯基收下巴",
              duration_secs: 48,
              water_ml: 0,
            },
            {
              time: "11:15",
              kind: "hydration",
              title: "饮水记录",
              mode_name: null,
              duration_secs: 0,
              water_ml: 200,
            },
          ]
        : [],
      progress_ledger: {
        hydration: {
          value: water,
          checkins: Math.round(water / 200),
          last_logged_at: "11:15",
        },
      },
    };
    history[date] = st;
  }
  return { today: history[formatDateKey(0)], history };
}

let mockData: BootstrapData | null = null;

function ensureMockData(): BootstrapData {
  if (mockData) return mockData;
  const tasks = buildDemoTasks();
  const { today, history } = buildDemoStatsHistory();
  const settings: AppSettings = {
    language: detectSystemLocale(),
    daily_water_goal_ml: 2000,
    idle_threshold_secs: 300,
    smart_idle_reset: true,
    smart_fullscreen_dnd: true,
    privacy_mode: false,
    sound_enabled: true,
    sound_volume: 0.72,
    show_menubar_timer: true,
    autostart: false,
    theme: "light",
    animation_style: "svg",
    auto_check_updates: true,
    update_endpoint_override: "",
  };
  const scheduler: SchedulerSnapshot = {
    statuses: tasks.map((t) => {
      if (!t.enabled) {
        return {
          task_id: t.id,
          seconds_remaining: null,
          next_fire_label: "已暂停",
          snoozed: false,
          daily_state: "active",
        };
      }
      const remMap: Record<string, [number, string]> = {
        "builtin-cervical": [386, "06:26"],
        "builtin-eye-rest": [740, "12:20"],
        "builtin-hydration": [1320, "22:00"],
        "builtin-wrist": [2480, "41:20"],
      };
      const [secs, lbl] = remMap[t.id] ?? [900, "15:00"];
      return {
        task_id: t.id,
        seconds_remaining: secs,
        next_fire_label: lbl,
        snoozed: false,
        daily_state: "active",
        ...(t.id === "builtin-hydration"
          ? {
              progress_current: today.water_ml,
              progress_target: settings.daily_water_goal_ml,
              progress_unit: "ml",
            }
          : {}),
      };
    }),
    nearest_task_title: "颈椎复位",
    nearest_seconds: 386,
    dnd_remaining_secs: null,
    system_idle_secs: 3,
    screen_locked: false,
    fullscreen_busy: false,
  };
  mockData = {
    app_version: "0.2.0",
    settings,
    tasks,
    today_stats: today,
    stats_history: history,
    scheduler,
    update_info: null,
    initial_workout_kind: null,
  };
  return mockData;
}

export const browserMockApi = {
  getBootstrapData: async (): Promise<BootstrapData> => {
    const d = ensureMockData();
    return structuredClone(d);
  },
  updateSettings: async (newSettings: AppSettings): Promise<AppSettings> => {
    const d = ensureMockData();
    d.settings = { ...newSettings };
    return structuredClone(d.settings);
  },
  saveTask: async (task: ReminderTask): Promise<ReminderTask[]> => {
    const d = ensureMockData();
    const idx = d.tasks.findIndex((t) => t.id === task.id);
    if (idx >= 0) d.tasks[idx] = { ...task };
    else d.tasks.push({ ...task });
    return structuredClone(d.tasks);
  },
  deleteTask: async (taskId: string): Promise<ReminderTask[]> => {
    const d = ensureMockData();
    d.tasks = d.tasks.filter((t) => t.id !== taskId || t.builtin);
    return structuredClone(d.tasks);
  },
  setDndMinutes: async (minutes: number | null): Promise<SchedulerSnapshot> => {
    const d = ensureMockData();
    d.scheduler.dnd_remaining_secs = minutes ? minutes * 60 : null;
    return structuredClone(d.scheduler);
  },
  getActivePopup: async (): Promise<ActivePopupPayload | null> => null,
  quickLogWater: async (ml: number): Promise<DailyStats> => {
    const d = ensureMockData();
    d.today_stats.water_ml += ml;
    d.today_stats.completed_total += 1;
    return structuredClone(d.today_stats);
  },
  exportBackupJson: async (): Promise<string> =>
    JSON.stringify(ensureMockData(), null, 2),
  checkAppUpdate: async (): Promise<UpdateCheckInfo> => ({
    current_version: "0.2.0",
    update_available: false,
    latest_version: null,
    release_notes: null,
    published_at: null,
    checked_at: "12:00:00",
    error_hint: null,
  }),
};
