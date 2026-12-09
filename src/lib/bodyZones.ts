import { AppLocale, DailyStats, ReminderTask, TaskKind } from "../types";

export type BodyZoneId =
  | "eyes"
  | "neck_back"
  | "wrist_hand"
  | "lumbar_hip"
  | "legs_energy"
  | "core_breath";

export type PostureTag = "seated_discreet" | "seated_active" | "stand_up";

export interface WorkoutModuleMeta {
  kind: TaskKind;
  taskId: string;
  zone: BodyZoneId;
  posture: PostureTag;
}

export interface BodyZoneSpec {
  id: BodyZoneId;
  representativeKind: TaskKind;
  primaryTaskId: string;
  radarTargetPerDay: number;
  title: Record<AppLocale, string>;
  shortTitle: Record<AppLocale, string>;
  painTitle: Record<AppLocale, string>;
  symptomHint: Record<AppLocale, string>;
}

export interface CarePlanSpec {
  id: string;
  iconKind: TaskKind;
  title: Record<AppLocale, string>;
  badge: Record<AppLocale, string>;
  desc: Record<AppLocale, string>;
  enabledTaskIds: string[];
}

export const WORKOUT_MODULES: WorkoutModuleMeta[] = [
  // 1. Eyes & Gaze
  {
    kind: "eye_rest",
    taskId: "builtin-eye-rest",
    zone: "eyes",
    posture: "seated_discreet",
  },
  {
    kind: "micro_check",
    taskId: "builtin-micro-check",
    zone: "eyes",
    posture: "seated_discreet",
  },

  // 2. Neck, Shoulders & Upper Back
  {
    kind: "cervical",
    taskId: "builtin-cervical",
    zone: "neck_back",
    posture: "seated_discreet",
  },
  {
    kind: "upper_back",
    taskId: "builtin-upper-back",
    zone: "neck_back",
    posture: "seated_active",
  },
  {
    kind: "thoracic_rotation",
    taskId: "builtin-thoracic-rotation",
    zone: "neck_back",
    posture: "seated_active",
  },

  // 3. Wrist & Hand
  {
    kind: "wrist",
    taskId: "builtin-wrist",
    zone: "wrist_hand",
    posture: "seated_active",
  },

  // 4. Lumbar & Hips
  {
    kind: "standing",
    taskId: "builtin-standing",
    zone: "lumbar_hip",
    posture: "stand_up",
  },
  {
    kind: "hip_flexor",
    taskId: "builtin-hip-flexor",
    zone: "lumbar_hip",
    posture: "stand_up",
  },

  // 5. Legs & Post-Meal Energy
  {
    kind: "calf_raise",
    taskId: "builtin-calf-raise",
    zone: "legs_energy",
    posture: "seated_discreet",
  },
  {
    kind: "ankle_pump",
    taskId: "builtin-ankle-pump",
    zone: "legs_energy",
    posture: "seated_discreet",
  },
  {
    kind: "chair_squat",
    taskId: "builtin-chair-squat",
    zone: "legs_energy",
    posture: "stand_up",
  },

  // 6. Core & Breath
  {
    kind: "kegel",
    taskId: "builtin-kegel",
    zone: "core_breath",
    posture: "seated_discreet",
  },
  {
    kind: "breathing",
    taskId: "builtin-breathing",
    zone: "core_breath",
    posture: "seated_discreet",
  },
];

export const BODY_ZONES: BodyZoneSpec[] = [
  {
    id: "neck_back",
    representativeKind: "cervical",
    primaryTaskId: "builtin-cervical",
    radarTargetPerDay: 2,
    title: {
      "zh-CN": "颈肩与上背",
      en: "Neck & Upper Back",
    },
    shortTitle: {
      "zh-CN": "颈肩背",
      en: "Neck & Back",
    },
    painTitle: {
      "zh-CN": "脖子肩膀僵",
      en: "Stiff Neck & Back",
    },
    symptomHint: {
      "zh-CN": "低头探颈 · 耸肩圆肩 · 中背发紧",
      en: "Forward head · Rounded shoulders · Tight mid-back",
    },
  },
  {
    id: "wrist_hand",
    representativeKind: "wrist",
    primaryTaskId: "builtin-wrist",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "手腕与指腱",
      en: "Wrist & Hand",
    },
    shortTitle: {
      "zh-CN": "手腕指",
      en: "Wrist & Hand",
    },
    painTitle: {
      "zh-CN": "手腕手指酸",
      en: "Aching Wrists",
    },
    symptomHint: {
      "zh-CN": "高频码字鼠标手 · 腕管指节酸麻",
      en: "Keyboard strain · Carpal tension · Finger numbness",
    },
  },
  {
    id: "lumbar_hip",
    representativeKind: "standing",
    primaryTaskId: "builtin-standing",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "腰椎与髋臀",
      en: "Lumbar & Hips",
    },
    shortTitle: {
      "zh-CN": "腰与髋",
      en: "Lumbar & Hip",
    },
    painTitle: {
      "zh-CN": "久坐腰背酸",
      en: "Lower-Back Ache",
    },
    symptomHint: {
      "zh-CN": "椎间盘久坐受压 · 髋前侧缩短拉扯",
      en: "Seated disc load · Shortened hip flexors",
    },
  },
  {
    id: "legs_energy",
    representativeKind: "calf_raise",
    primaryTaskId: "builtin-calf-raise",
    radarTargetPerDay: 2,
    title: {
      "zh-CN": "下肢与活力",
      en: "Legs & Energy",
    },
    shortTitle: {
      "zh-CN": "腿与活力",
      en: "Legs & Flow",
    },
    painTitle: {
      "zh-CN": "腿麻饭后困",
      en: "Heavy Legs & Slump",
    },
    symptomHint: {
      "zh-CN": "小腿淤胀发麻 · 午饭后血糖犯困",
      en: "Leg swelling · Venous stasis · Post-meal fog",
    },
  },
  {
    id: "eyes",
    representativeKind: "eye_rest",
    primaryTaskId: "builtin-eye-rest",
    radarTargetPerDay: 4,
    title: {
      "zh-CN": "眼部与松颌",
      en: "Eyes & Jaw",
    },
    shortTitle: {
      "zh-CN": "眼与颌",
      en: "Eyes & Jaw",
    },
    painTitle: {
      "zh-CN": "眼睛干涩胀",
      en: "Dry Strained Eyes",
    },
    symptomHint: {
      "zh-CN": "盯屏干涩模糊 · 不自觉紧咬牙关",
      en: "Blurred dry gaze · Unconscious jaw clenching",
    },
  },
  {
    id: "core_breath",
    representativeKind: "breathing",
    primaryTaskId: "builtin-breathing",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "核心与呼吸",
      en: "Core & Breath",
    },
    shortTitle: {
      "zh-CN": "核心呼吸",
      en: "Core & Breath",
    },
    painTitle: {
      "zh-CN": "憋气与核心",
      en: "Breath & Core",
    },
    symptomHint: {
      "zh-CN": "盯屏浅呼吸紧绷 · 久坐盆底支撑",
      en: "Screen-apnea tension · Seated pelvic support",
    },
  },
];

export const PAIN_CARE_PLANS: CarePlanSpec[] = [
  {
    id: "plan-coder-neck-wrist",
    iconKind: "cervical",
    title: {
      "zh-CN": "码字护颈腕",
      en: "Coder Neck & Wrist",
    },
    badge: {
      "zh-CN": "键鼠高频",
      en: "Heavy Typing",
    },
    desc: {
      "zh-CN": "开启护眼、颈椎复位、腕指舒缓与饮水，专注保护重度键鼠部位",
      en: "Enables Eye Rest, Cervical Reset, Wrist Glide & Hydration for heavy keyboard work",
    },
    enabledTaskIds: [
      "builtin-eye-rest",
      "builtin-cervical",
      "builtin-wrist",
      "builtin-hydration",
    ],
  },
  {
    id: "plan-lumbar-legs",
    iconKind: "standing",
    title: {
      "zh-CN": "久坐护腰腿",
      en: "Lumbar & Leg Relief",
    },
    badge: {
      "zh-CN": "护腰防麻",
      en: "Back & Flow",
    },
    desc: {
      "zh-CN": "开启腰椎减压、髂腰肌松解、桌下踝泵、护眼与饮水，卸载腰腿坐压",
      en: "Enables Lumbar Relief, Hip Flexor, Ankle Pump, Eye Rest & Hydration",
    },
    enabledTaskIds: [
      "builtin-standing",
      "builtin-hip-flexor",
      "builtin-ankle-pump",
      "builtin-eye-rest",
      "builtin-hydration",
    ],
  },
  {
    id: "plan-discreet-office",
    iconKind: "calf_raise",
    title: {
      "zh-CN": "开放工位防困",
      en: "Discreet Office & Energy",
    },
    badge: {
      "zh-CN": "低调清醒",
      en: "Open Office",
    },
    desc: {
      "zh-CN": "精选不张扬的护眼、颈椎、坐姿提踵、餐后起坐、生理叹息与饮水",
      en: "Subtle Eye Rest, Cervical, Seated Calf, Post-Meal Squat, Sigh & Hydration",
    },
    enabledTaskIds: [
      "builtin-eye-rest",
      "builtin-cervical",
      "builtin-calf-raise",
      "builtin-chair-squat",
      "builtin-breathing",
      "builtin-hydration",
    ],
  },
  {
    id: "plan-minimal-focus",
    iconKind: "hydration",
    title: {
      "zh-CN": "极简低打扰",
      en: "Minimal Low-Interrupt",
    },
    badge: {
      "zh-CN": "深度心流",
      en: "Deep Focus",
    },
    desc: {
      "zh-CN": "仅保留饮水、颈椎复位与腰椎减压 3 项底线提醒，最大程度减少弹窗",
      en: "Keeps only Hydration, Cervical Reset & Lumbar Relief for ultra-quiet focus",
    },
    enabledTaskIds: [
      "builtin-hydration",
      "builtin-cervical",
      "builtin-standing",
    ],
  },
];

export function getModuleMeta(kind: TaskKind): WorkoutModuleMeta | undefined {
  return WORKOUT_MODULES.find((m) => m.kind === kind);
}

export function getZoneForKind(kind: TaskKind): BodyZoneSpec {
  const meta = getModuleMeta(kind);
  const found = meta ? BODY_ZONES.find((z) => z.id === meta.zone) : undefined;
  return found ?? BODY_ZONES[0];
}

export function getPostureLabel(
  posture: PostureTag,
  locale: AppLocale
): string {
  if (locale === "en") {
    switch (posture) {
      case "seated_discreet":
        return "Seated · Discreet";
      case "seated_active":
        return "Seated · Active";
      case "stand_up":
        return "Stand Up";
    }
  }
  switch (posture) {
    case "seated_discreet":
      return "坐姿隐蔽";
    case "seated_active":
      return "坐姿舒展";
    case "stand_up":
      return "起身舒展";
  }
}

export function countZoneSets(zoneId: BodyZoneId, st?: DailyStats): number {
  if (!st) return 0;
  switch (zoneId) {
    case "eyes":
      return (st.eye_rest_count ?? 0) + (st.micro_check_count ?? 0);
    case "neck_back":
      return (
        (st.cervical_count ?? 0) +
        (st.upper_back_count ?? 0) +
        (st.thoracic_rotation_count ?? 0)
      );
    case "wrist_hand":
      return st.wrist_count ?? 0;
    case "lumbar_hip":
      return (st.standing_count ?? 0) + (st.hip_flexor_count ?? 0);
    case "legs_energy":
      return (
        (st.calf_raise_count ?? 0) +
        (st.ankle_pump_count ?? 0) +
        (st.chair_squat_count ?? 0)
      );
    case "core_breath":
      return (st.kegel_count ?? 0) + (st.breathing_count ?? 0);
  }
}

/**
 * Estimates average reminders per workday hour across currently enabled rules.
 */
export function estimateHourlyReminders(tasks: ReminderTask[]): number {
  let perHour = 0;
  for (const task of tasks) {
    if (!task.enabled) continue;
    const trig = task.trigger;
    if (trig.type === "interval") {
      const mins = Math.max(1, trig.every_minutes || 45);
      perHour += 60 / mins;
    } else if (trig.type === "fixed_time") {
      perHour += (trig.times?.length || 0) / 8;
    } else if (trig.type === "countdown") {
      perHour += 0.25;
    }
  }
  return Math.round(perHour * 10) / 10;
}
