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
      "zh-TW": "頸肩與上背",
      en: "Neck & Upper Back",
      ja: "首・肩・上背部",
      ko: "목·어깨·상부 등",
      ru: "Шея, плечи и верх спины",
    },
    shortTitle: {
      "zh-CN": "颈肩背",
      "zh-TW": "頸肩背",
      en: "Neck & Back",
      ja: "首・肩・背中",
      ko: "목·어깨·등",
      ru: "Шея и спина",
    },
    painTitle: {
      "zh-CN": "脖子肩膀僵",
      "zh-TW": "脖子肩膀僵",
      en: "Stiff Neck & Back",
      ja: "首・肩のこり",
      ko: "목·어깨 뻐근함",
      ru: "Затекли шея и плечи",
    },
    symptomHint: {
      "zh-CN": "低头探颈 · 耸肩圆肩 · 中背发紧",
      "zh-TW": "低頭探頸 · 聳肩圓肩 · 中背發緊",
      en: "Forward head · Rounded shoulders · Tight mid-back",
      ja: "ストレートネック · 巻き肩 · 背中の張り",
      ko: "거북목 · 라운드 숄더 · 등 중앙 긴장",
      ru: "Наклон головы · Сутулость · Зажим между лопатками",
    },
  },
  {
    id: "wrist_hand",
    representativeKind: "wrist",
    primaryTaskId: "builtin-wrist",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "手腕与指腱",
      "zh-TW": "手腕與指腱",
      en: "Wrist & Hand",
      ja: "手首・手指の腱",
      ko: "손목 및 손가락 힘줄",
      ru: "Запястья и кисти",
    },
    shortTitle: {
      "zh-CN": "手腕指",
      "zh-TW": "手腕指",
      en: "Wrist & Hand",
      ja: "手首・指",
      ko: "손목·손가락",
      ru: "Запястья",
    },
    painTitle: {
      "zh-CN": "手腕手指酸",
      "zh-TW": "手腕手指痠",
      en: "Aching Wrists",
      ja: "手首・指のだるさ",
      ko: "손목·손가락 시큰함",
      ru: "Устали запястья",
    },
    symptomHint: {
      "zh-CN": "高频码字鼠标手 · 腕管指节酸麻",
      "zh-TW": "高頻打字滑鼠手 · 腕隧道指節痠麻",
      en: "Keyboard strain · Carpal tension · Finger numbness",
      ja: "タイピング・マウス疲れ · 手根管の張り",
      ko: "키보드·마우스 과사용 · 손목터널 긴장",
      ru: "Нагрузка от клавиатуры и мыши · Зажим запястья",
    },
  },
  {
    id: "lumbar_hip",
    representativeKind: "standing",
    primaryTaskId: "builtin-standing",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "腰椎与髋臀",
      "zh-TW": "腰椎與髖臀",
      en: "Lumbar & Hips",
      ja: "腰椎・股関節",
      ko: "요추 및 고관절",
      ru: "Поясница и таз",
    },
    shortTitle: {
      "zh-CN": "腰与髋",
      "zh-TW": "腰與髖",
      en: "Lumbar & Hip",
      ja: "腰・股関節",
      ko: "허리·고관절",
      ru: "Поясница и таз",
    },
    painTitle: {
      "zh-CN": "久坐腰背酸",
      "zh-TW": "久坐腰背痠",
      en: "Lower-Back Ache",
      ja: "長時間の腰の重さ",
      ko: "오래 앉아 허리 뻐근함",
      ru: "Ноет поясница",
    },
    symptomHint: {
      "zh-CN": "椎间盘久坐受压 · 髋前侧缩短拉扯",
      "zh-TW": "椎間盤久坐受壓 · 髖前側縮短拉扯",
      en: "Seated disc load · Shortened hip flexors",
      ja: "座位での椎間板負荷 · 股関節前面の縮み",
      ko: "착석 디스크 압박 · 짧아진 고관절 굴곡근",
      ru: "Нагрузка на диски сидя · Укорочение сгибателей бедра",
    },
  },
  {
    id: "legs_energy",
    representativeKind: "calf_raise",
    primaryTaskId: "builtin-calf-raise",
    radarTargetPerDay: 2,
    title: {
      "zh-CN": "下肢与活力",
      "zh-TW": "下肢與活力",
      en: "Legs & Energy",
      ja: "脚の血流・食後代謝",
      ko: "하체 순환 및 활력",
      ru: "Ноги и бодрость",
    },
    shortTitle: {
      "zh-CN": "腿与活力",
      "zh-TW": "腿與活力",
      en: "Legs & Flow",
      ja: "脚・血流",
      ko: "하체·활력",
      ru: "Ноги и тонус",
    },
    painTitle: {
      "zh-CN": "腿麻饭后困",
      "zh-TW": "腿麻飯後睏",
      en: "Heavy Legs & Slump",
      ja: "脚のむくみ・食後の眠気",
      ko: "다리 저림·식후 졸음",
      ru: "Тяжесть в ногах и сонливость",
    },
    symptomHint: {
      "zh-CN": "小腿淤胀发麻 · 午饭后血糖犯困",
      "zh-TW": "小腿腫脹發麻 · 午飯後血糖犯睏",
      en: "Leg swelling · Venous stasis · Post-meal fog",
      ja: "ふくらはぎのむくみ · 昼食後のだるさ",
      ko: "종아리 부종·저림 · 점심 식사 후 식곤증",
      ru: "Застой в голенях · Сонливость после обеда",
    },
  },
  {
    id: "eyes",
    representativeKind: "eye_rest",
    primaryTaskId: "builtin-eye-rest",
    radarTargetPerDay: 4,
    title: {
      "zh-CN": "眼部与松颌",
      "zh-TW": "眼部與鬆頜",
      en: "Eyes & Jaw",
      ja: "目と顎のリラックス",
      ko: "눈 및 턱 이완",
      ru: "Глаза и челюсть",
    },
    shortTitle: {
      "zh-CN": "眼与颌",
      "zh-TW": "眼與頜",
      en: "Eyes & Jaw",
      ja: "目・顎",
      ko: "눈·턱",
      ru: "Глаза и челюсть",
    },
    painTitle: {
      "zh-CN": "眼睛干涩胀",
      "zh-TW": "眼睛乾澀脹",
      en: "Dry Strained Eyes",
      ja: "目の乾き・かすみ",
      ko: "눈 건조·피로감",
      ru: "Сухость и усталость глаз",
    },
    symptomHint: {
      "zh-CN": "盯屏干涩模糊 · 不自觉紧咬牙关",
      "zh-TW": "盯螢幕乾澀模糊 · 不自覺緊咬牙關",
      en: "Blurred dry gaze · Unconscious jaw clenching",
      ja: "画面凝視による乾燥 · 無意識の食いしばり",
      ko: "모니터 응시 안구 건조 · 무의식적 어금니 악물기",
      ru: "Сухость от экрана · Непроизвольное сжатие челюсти",
    },
  },
  {
    id: "core_breath",
    representativeKind: "breathing",
    primaryTaskId: "builtin-breathing",
    radarTargetPerDay: 1,
    title: {
      "zh-CN": "核心与呼吸",
      "zh-TW": "核心與呼吸",
      en: "Core & Breath",
      ja: "体幹・自律神経呼吸",
      ko: "코어 및 호흡",
      ru: "Кор и дыхание",
    },
    shortTitle: {
      "zh-CN": "核心呼吸",
      "zh-TW": "核心呼吸",
      en: "Core & Breath",
      ja: "体幹・呼吸",
      ko: "코어·호흡",
      ru: "Кор и дыхание",
    },
    painTitle: {
      "zh-CN": "憋气与核心",
      "zh-TW": "憋氣與核心",
      en: "Breath & Core",
      ja: "浅い呼吸・体幹ケア",
      ko: "얕은 호흡·코어 약화",
      ru: "Поверхностное дыхание",
    },
    symptomHint: {
      "zh-CN": "盯屏浅呼吸紧绷 · 久坐盆底支撑",
      "zh-TW": "盯螢幕淺呼吸緊繃 · 久坐骨盆底支撐",
      en: "Screen-apnea tension · Seated pelvic support",
      ja: "集中時の呼吸の浅さ · 骨盤底のサポート",
      ko: "집중 시 숨 참기 긴장 · 착석 골반 코어 지지",
      ru: "Задержка дыхания у экрана · Тонус глубокого кора",
    },
  },
];

export const PAIN_CARE_PLANS: CarePlanSpec[] = [
  {
    id: "plan-coder-neck-wrist",
    iconKind: "cervical",
    title: {
      "zh-CN": "码字护颈腕",
      "zh-TW": "打字護頸腕",
      en: "Coder Neck & Wrist",
      ja: "開発・タイピング首手首ケア",
      ko: "개발·타이핑 목·손목 케어",
      ru: "Защита шеи и запястий",
    },
    badge: {
      "zh-CN": "键鼠高频",
      "zh-TW": "鍵鼠高頻",
      en: "Heavy Typing",
      ja: "PC集中作業",
      ko: "키보드 집중",
      ru: "Много текста",
    },
    desc: {
      "zh-CN": "开启护眼、颈椎复位、腕指舒缓与饮水，专注保护重度键鼠部位",
      "zh-TW": "開啟護眼、頸椎復位、腕指舒緩與飲水，專注保護重度鍵鼠部位",
      en: "Enables Eye Rest, Cervical Reset, Wrist Glide & Hydration for heavy keyboard work",
      ja: "遠望アイケア、頸椎リセット、手首グライド、水分補給を有効化",
      ko: "눈 휴식, 경추 리셋, 손목 글라이드 및 수분 보충을 한 번에 활성화",
      ru: "Включает отдых для глаз, разгрузку шеи, разминку запястий и воду",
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
      "zh-TW": "久坐護腰腿",
      en: "Lumbar & Leg Relief",
      ja: "長時間着席・腰脚ケア",
      ko: "장시간 착석 허리·하체 케어",
      ru: "Разгрузка поясницы и ног",
    },
    badge: {
      "zh-CN": "护腰防麻",
      "zh-TW": "護腰防麻",
      en: "Back & Flow",
      ja: "腰痛・むくみ対策",
      ko: "허리·순환",
      ru: "Спина и кровоток",
    },
    desc: {
      "zh-CN": "开启腰椎减压、髂腰肌松解、桌下踝泵、护眼与饮水，卸载腰腿坐压",
      "zh-TW": "開啟腰椎減壓、髂腰肌鬆解、桌下踝泵、護眼與飲水，卸載腰腿坐壓",
      en: "Enables Lumbar Relief, Hip Flexor, Ankle Pump, Eye Rest & Hydration",
      ja: "腰椎減圧、腸腰筋ストレッチ、足首ポンプ、アイケア、水分補給を有効化",
      ko: "요추 감압, 장요근 이완, 발목 펌프, 눈 휴식 및 수분 보충 활성화",
      ru: "Включает поясницу, сгибатели бедра, голеностоп, отдых глаз и воду",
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
      "zh-TW": "開放座位防睏",
      en: "Discreet Office & Energy",
      ja: "オフィス静音・眠気対策",
      ko: "오픈 오피스 조용한 활력",
      ru: "Тихий офис и бодрость",
    },
    badge: {
      "zh-CN": "低调清醒",
      "zh-TW": "低調清醒",
      en: "Open Office",
      ja: "周囲に目立たない",
      ko: "조용한 루틴",
      ru: "Незаметно",
    },
    desc: {
      "zh-CN": "精选不张扬的护眼、颈椎、坐姿提踵、餐后起坐、生理叹息与饮水",
      "zh-TW": "精選不張揚的護眼、頸椎、坐姿提踵、餐後起坐、生理嘆息與飲水",
      en: "Subtle Eye Rest, Cervical, Seated Calf, Post-Meal Squat, Sigh & Hydration",
      ja: "目立たないアイケア、頸椎、座りかかと上げ、食後スクワット、呼吸と水分補給",
      ko: "눈에 띄지 않는 눈 휴식, 경추, 착석 뒤꿈치 들기, 식후 스쿼트, 호흡 및 수분",
      ru: "Незаметные разминки для глаз, шеи, икр сидя, дыхание, присед и вода",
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
      "zh-TW": "極簡低打擾",
      en: "Minimal Low-Interrupt",
      ja: "ミニマル集中モード",
      ko: "미니멀 저방해 집중",
      ru: "Минимум уведомлений",
    },
    badge: {
      "zh-CN": "深度心流",
      "zh-TW": "深度心流",
      en: "Deep Focus",
      ja: "ディープフォーカス",
      ko: "깊은 몰입",
      ru: "Глубокий фокус",
    },
    desc: {
      "zh-CN": "仅保留饮水、颈椎复位与腰椎减压 3 项底线提醒，最大程度减少弹窗",
      "zh-TW": "僅保留飲水、頸椎復位與腰椎減壓 3 項底線提醒，最大程度減少彈窗",
      en: "Keeps only Hydration, Cervical Reset & Lumbar Relief for ultra-quiet focus",
      ja: "水分補給・頸椎リセット・腰椎減圧の3項目のみに絞り、通知を最小化",
      ko: "수분 보충, 경추 리셋, 요추 감압 3가지 핵심 알림만 남겨 몰입을 유지합니다",
      ru: "Оставляет только воду, шею и поясницу для максимальной концентрации",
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
  switch (locale) {
    case "zh-TW":
      switch (posture) {
        case "seated_discreet":
          return "坐姿隱蔽";
        case "seated_active":
          return "坐姿舒展";
        case "stand_up":
          return "起身舒展";
      }
      break;
    case "en":
      switch (posture) {
        case "seated_discreet":
          return "Seated · Discreet";
        case "seated_active":
          return "Seated · Active";
        case "stand_up":
          return "Stand Up";
      }
      break;
    case "ja":
      switch (posture) {
        case "seated_discreet":
          return "着席・静音";
        case "seated_active":
          return "着席ストレッチ";
        case "stand_up":
          return "立位ストレッチ";
      }
      break;
    case "ko":
      switch (posture) {
        case "seated_discreet":
          return "착석 · 조용함";
        case "seated_active":
          return "착석 스트레칭";
        case "stand_up":
          return "일어서서 수행";
      }
      break;
    case "ru":
      switch (posture) {
        case "seated_discreet":
          return "Сидя · Незаметно";
        case "seated_active":
          return "Сидя · Разминка";
        case "stand_up":
          return "Стоя";
      }
      break;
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
