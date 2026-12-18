import { AppLocale, ReminderTask, TaskKind, TriggerConfig } from "../types";
import { JA_DICT } from "./locales/ja";
import { KO_DICT } from "./locales/ko";
import { RU_DICT } from "./locales/ru";
import { ZH_TW_DICT } from "./locales/zh-TW";

export const SUPPORTED_LOCALES: {
  code: AppLocale;
  label: string;
  shortLabel: string;
}[] = [
  { code: "zh-CN", label: "简体中文", shortLabel: "简体" },
  { code: "zh-TW", label: "繁體中文", shortLabel: "繁體" },
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "ja", label: "日本語", shortLabel: "日本語" },
  { code: "ko", label: "한국어", shortLabel: "한국어" },
  { code: "ru", label: "Русский", shortLabel: "RU" },
];

export function matchSupportedLocale(raw?: string | null): AppLocale | null {
  if (!raw) return null;
  const base = raw
    .trim()
    .split(/[.,@:]/)[0]
    .replace(/_/g, "-")
    .toLowerCase();
  if (!base || base === "c" || base === "posix") return null;
  if (base === "zh" || base.startsWith("zh-")) {
    const isTrad =
      base.includes("-hant") ||
      base === "zh-tw" ||
      base.startsWith("zh-tw-") ||
      base === "zh-hk" ||
      base.startsWith("zh-hk-") ||
      base === "zh-mo" ||
      base.startsWith("zh-mo-");
    return isTrad ? "zh-TW" : "zh-CN";
  }
  if (base === "en" || base.startsWith("en-")) return "en";
  if (base === "ja" || base.startsWith("ja-")) return "ja";
  if (base === "ko" || base.startsWith("ko-")) return "ko";
  if (base === "ru" || base.startsWith("ru-")) return "ru";
  return null;
}

export function detectSystemLocale(): AppLocale {
  if (typeof navigator !== "undefined") {
    const primary = navigator.language || (navigator.languages && navigator.languages[0]);
    const matched = matchSupportedLocale(primary);
    if (matched) return matched;
  }
  return "zh-CN";
}

export function normalizeLocale(raw?: string | null): AppLocale {
  return matchSupportedLocale(raw) ?? "zh-CN";
}

export interface UIDict {
  brand: {
    name: string;
    editionOpenSource: string;
    privacyPromise: string;
  };
  nav: {
    today: string;
    reminders: string;
    workouts: string;
    stats: string;
    settings: string;
    updateBadge: string;
  };
  common: {
    preview: string;
    start: string;
    pause: string;
    resume: string;
    done: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    enable: string;
    enabled: string;
    defaultBadge: string;
    setDefault: string;
    snoozed: string;
    mins: string;
    secs: string;
    sets: string;
    days: string;
  };
  today: {
    statusActive: string;
    statusPaused: string;
    statusFullscreenDnd: string;
    idleLabel: string;
    nextUp: string;
    noActiveRules: string;
    pauseLabel: string;
    pause30m: string;
    pause1h: string;
    pause3h: string;
    resumeNow: string;
    fullscreenDndShort: string;
    hydration: string;
    vision: string;
    upperBody: string;
    circulation: string;
    sessionsUnit: string;
    activeQueue: string;
    allRules: string;
    startEye20s: string;
    cervicalShort: string;
    kegelShort: string;
    calfShort: string;
    breathShort: string;
    instantReliefTitle: string;
    instantReliefSub: string;
    zonesCared: string;
    zonesCoveredMeta: (covered: number, total: number) => string;
    viewStats: string;
    goalMetStopped: string;
    goalMetContinuing: string;
    pacedCompletedCount: (n: number) => string;
    logHydrationSip: string;
  };
  reminders: {
    builtinTitle: string;
    activeCount: (on: number, total: number) => string;
    carePlansTitle: string;
    carePlansSub: string;
    applyPlan: string;
    currentPlan: string;
    cadenceEmpty: string;
    cadenceSummary: (count: number, perHour: number) => string;
    cadenceBalanced: string;
    cadenceDense: string;
    filterAll: (n: number) => string;
    filterEnabled: (n: number) => string;
    hydrationGroupTitle: string;
    hydrationGroupSub: string;
    presetsTitle: string;
    dailyGoalTitle: string;
    goalModeNone: string;
    goalModeQuota: string;
    goalModePaced: string;
    goalTargetLabel: string;
    goalUnitLabel: string;
    goalUnitPlaceholder: string;
    goalStepLabel: string;
    goalQuickStepsLabel: string;
    goalPacedUnlimited: string;
    goalPacedCapped: string;
    goalPacedCountLabel: string;
    goalStopWhenMetLabel: string;
    goalResetTimerOnLogLabel: string;
    goalDoneTodayBadge: string;
    goalPacedUnlimitedBadge: (n: number) => string;
    customTitle: string;
    newRule: string;
    emptyCustom: string;
    editRule: string;
    titleField: string;
    titlePlaceholder: string;
    noteField: string;
    notePlaceholder: string;
    defaultNote: string;
    titleRequired: string;
    scheduleType: string;
    typeInterval: string;
    typeFixed: string;
    typeCountdown: string;
    everyMinutes: string;
    idleReset: string;
    fixedTimes: string;
    addTime: string;
    weekdays: string;
    countdownMinutes: string;
    soundField: string;
    popupMode: string;
    popupHud: string;
    popupOverlay: string;
    mediaSectionTitle: string;
    mediaUploadAction: string;
    mediaFormatHint: string;
    mediaUploading: string;
    mediaKindImage: string;
    mediaKindAnim: string;
    mediaKindVideo: string;
    guidedToggleLabel: string;
    guidedCyclesLabel: string;
    guidedAddStep: string;
    guidedStepLabelPlaceholder: (i: number) => string;
    guidedStepHintPlaceholder: string;
    guidedStepMediaPrimary: string;
    guidedStepMediaIndex: (i: number, kindLabel: string) => string;
    cueFocus: string;
    cueContract: string;
    cueHold: string;
    cueRelax: string;
    guidedBadge: (steps: number, cycles: number) => string;
    mediaCountBadge: (count: number) => string;
  };
  workouts: {
    compareView: string;
    vectorSvg: string;
    richMedia: string;
    privacySkin: string;
    privacyActive: string;
    formKeyPoints: string;
    cautionsTitle: string;
    modesTitle: string;
    contract: string;
    hold: string;
    relax: string;
    cycles: string;
    filterAllZones: string;
    filterDiscreetOnly: (n: number) => string;
    discreetBannerTitle: string;
    discreetBannerSub: string;
    zoneActiveBadge: (on: number, total: number) => string;
    scheduleGuardLabel: string;
    scheduleGuardOn: (summary: string) => string;
    scheduleGuardOff: (summary: string) => string;
    editInSchedule: string;
  };
  stats: {
    rangeToday: string;
    range7d: string;
    range30d: string;
    rangeAll: string;
    logSession: string;
    exportCsv: string;
    csvExported: string;
    streak: string;
    bestStreak: (best: number, active: number) => string;
    activeTime: string;
    dailyAvgSecs: (secs: number) => string;
    completedSets: string;
    totalCheckins: (n: number) => string;
    waterIntake: string;
    goalMetDays: (met: number, total: number, goal: number) => string;
    trendWorkouts: string;
    trendWater: string;
    trendHourly: string;
    tabSets: string;
    tabWater: string;
    tabHourly: string;
    goalLine: (ml: number) => string;
    balanceRadar: string;
    lowestAxis: string;
    practiceNow: string;
    breakdownTitle: string;
    customCompletedNote: (n: number) => string;
    todayTimeline: string;
    recordsCount: (n: number) => string;
    emptyTimeline: string;
    heatmapTitle: string;
    less: string;
    more: string;
    manualModalTitle: string;
    manualExercise: string;
    manualDurationSecs: string;
    axes: {
      eyes: string;
      neck_back: string;
      wrist_hand: string;
      lumbar_hip: string;
      legs_energy: string;
      core_breath: string;
    };
  };
  settings: {
    openSourceBadge: string;
    openSourceTitle: string;
    openSourceDesc: string;
    githubRepoBtn: string;
    reportIssueBtn: string;
    updatesTitle: string;
    newVersionBadge: (v: string) => string;
    checkUpdate: string;
    checking: string;
    restartApp: string;
    readyToRestart: string;
    restartToFinish: string;
    installingUpdate: string;
    downloadingUpdate: string;
    installNow: string;
    upToDate: (v: string) => string;
    checkedAt: (t: string) => string;
    autoCheckUpdates: string;
    preferencesTitle: string;
    languageLabel: string;
    autostartLabel: string;
    menubarTimerLabel: string;
    defaultPrivacyLabel: string;
    idleResetLabel: string;
    idle3m: string;
    idle5m: string;
    idle10m: string;
    fullscreenDndLabel: string;
    waterGoalLabel: string;
    soundVolumeLabel: string;
    backupLabel: string;
    exportJson: string;
    advancedEndpoints: string;
    mirrorUrlLabel: string;
  };
  hud: {
    focusCadence: string;
    reminderHeader: (t: string) => string;
    privacyOn: string;
    privacyOff: string;
    back: string;
    openStudio: string;
    collapse: string;
    startGuided: string;
    logCup: (ml: number) => string;
    drankOnceBtn: string;
    quotaAddBtn: (step: number, unit: string) => string;
    pacedProgress: (cur: number, target: number) => string;
    pacedUnlimitedProgress: (cur: number) => string;
    snooze10m: string;
    snooze5m: string;
    checkIn: string;
    guideBtn: string;
    cycleProgress: (cur: number, total: number) => string;
    sessionComplete: string;
    privacyFallbackSub: string;
  };
  overlay: {
    badge: string;
    privacyTitle: string;
    completeBtn: string;
    snooze5m: string;
    holdToSkip: string;
  };
}

const ZH_DICT: UIDict = {
  brand: {
    name: "轻刻 DeskPulse",
    editionOpenSource: "免费开源 · GPL-3.0",
    privacyPromise: "纯本地 · 零遥测",
  },
  nav: {
    today: "概览",
    reminders: "规则",
    workouts: "训练库",
    stats: "统计",
    settings: "设置",
    updateBadge: "更新",
  },
  common: {
    preview: "预览",
    start: "开始",
    pause: "暂停",
    resume: "继续",
    done: "完成",
    save: "保存",
    cancel: "取消",
    edit: "编辑",
    delete: "删除",
    enable: "启用",
    enabled: "已启用",
    defaultBadge: "默认",
    setDefault: "设为默认",
    snoozed: "已推迟",
    mins: "分钟",
    secs: "秒",
    sets: "组",
    days: "天",
  },
  today: {
    statusActive: "守护中",
    statusPaused: "已暂停",
    statusFullscreenDnd: "全屏免打扰中",
    idleLabel: "空闲",
    nextUp: "下次提醒",
    noActiveRules: "暂无启用的提醒",
    pauseLabel: "免打扰",
    pause30m: "30 分钟",
    pause1h: "1 小时",
    pause3h: "3 小时",
    resumeNow: "恢复提醒",
    fullscreenDndShort: "全屏免打扰",
    hydration: "今日饮水",
    vision: "视觉放松",
    upperBody: "颈腕与核心",
    circulation: "循环与呼吸",
    sessionsUnit: "次",
    activeQueue: "当前队列",
    allRules: "全部规则",
    startEye20s: "20s 远眺",
    cervicalShort: "颈椎复位",
    kegelShort: "凯格尔",
    calfShort: "提踵",
    breathShort: "生理叹息",
    instantReliefTitle: "现在哪里累？· 即时自救",
    instantReliefSub: "不等倒计时，点击酸痛部位立即开启 30–90 秒跟练放松",
    zonesCared: "今日全身照顾",
    zonesCoveredMeta: (covered, total) => `已照顾 ${covered} / ${total} 个部位`,
    viewStats: "查看均衡度",
    goalMetStopped: "今日已达标 · 已停止今日提醒",
    goalMetContinuing: "今日已达标",
    pacedCompletedCount: (n) => `今日已打卡 ${n} 次`,
    logHydrationSip: "喝过了 (+1 次)",
  },
  reminders: {
    builtinTitle: "按身体部位配置提醒",
    activeCount: (on, total) => `${on} / ${total} 已启用`,
    carePlansTitle: "按痛点一键配方案",
    carePlansSub: "无需逐条纠结，按你最明显的久坐困扰一键启用合适组合",
    applyPlan: "一键套用",
    currentPlan: "当前方案",
    cadenceEmpty: "当前未启用定时提醒，可点击上方痛点方案一键开启",
    cadenceSummary: (count, perHour) =>
      `已启用 ${count} 项守护 · 预计工作时段每小时提醒约 ${perHour} 次`,
    cadenceBalanced: "节奏适中",
    cadenceDense: "提醒较密，建议保留 4–6 项核心痛点",
    filterAll: (n) => `全部 (${n})`,
    filterEnabled: (n) => `仅看已启用 (${n})`,
    hydrationGroupTitle: "日常水分补给",
    hydrationGroupSub: "忙碌屏蔽口渴信号 · 定时小口慢饮保持清醒代谢",
    presetsTitle: "办公习惯预设",
    dailyGoalTitle: "每日目标与停止策略",
    goalModeNone: "不限目标",
    goalModeQuota: "累计总量",
    goalModePaced: "分段打卡",
    goalTargetLabel: "每日总目标",
    goalUnitLabel: "单位",
    goalUnitPlaceholder: "ml / 个 / 分钟",
    goalStepLabel: "单次默认量",
    goalQuickStepsLabel: "快捷档位（逗号分隔，最多 3 档）",
    goalPacedUnlimited: "不封顶（全天按节奏一直提醒）",
    goalPacedCapped: "完成指定次数达标",
    goalPacedCountLabel: "每日目标次数",
    goalStopWhenMetLabel: "达标后停止今日提醒（次日 00:00 自动恢复）",
    goalResetTimerOnLogLabel: "主动补记或打卡后顺延下一轮间隔",
    goalDoneTodayBadge: "今日已达标",
    goalPacedUnlimitedBadge: (n) => `今日 ${n} 次`,
    customTitle: "自定义规则",
    newRule: "新建规则",
    emptyCustom: "暂无自定义规则",
    editRule: "编辑规则",
    titleField: "标题",
    titlePlaceholder: "例如：站立办公 / 服用维生素",
    noteField: "备注",
    notePlaceholder: "简短提示语（选填）",
    defaultNote: "稍作停顿，照顾身体状态",
    titleRequired: "请输入标题",
    scheduleType: "触发方式",
    typeInterval: "循环间隔",
    typeFixed: "每日定点",
    typeCountdown: "单次倒计时",
    everyMinutes: "间隔（分钟）",
    idleReset: "离开电脑自动重置计时",
    fixedTimes: "时刻",
    addTime: "添加",
    weekdays: "星期",
    countdownMinutes: "时长（分钟）",
    soundField: "提示音",
    popupMode: "展示形式",
    popupHud: "右上角悬浮卡",
    popupOverlay: "全屏沉浸遮罩",
    mediaSectionTitle: "示例资料与跟练",
    mediaUploadAction: "添加图片 / 动图 / 视频",
    mediaFormatHint: "支持 PNG、JPG、WebP、SVG、GIF、MP4、WebM、MOV，可拖拽或粘贴",
    mediaUploading: "导入中…",
    mediaKindImage: "图片",
    mediaKindAnim: "动图",
    mediaKindVideo: "视频",
    guidedToggleLabel: "启用计时跟练步骤",
    guidedCyclesLabel: "循环组数",
    guidedAddStep: "添加步骤",
    guidedStepLabelPlaceholder: (i) => `步骤 ${i}`,
    guidedStepHintPlaceholder: "动作提示语（选填）",
    guidedStepMediaPrimary: "默认主素材",
    guidedStepMediaIndex: (i, kindLabel) => `素材 ${i} · ${kindLabel}`,
    cueFocus: "专注",
    cueContract: "发力",
    cueHold: "保持",
    cueRelax: "放松",
    guidedBadge: (steps, cycles) => `${steps}步×${cycles}组`,
    mediaCountBadge: (count) => `${count} 个示例`,
  },
  workouts: {
    compareView: "双视图",
    vectorSvg: "矢量 SVG",
    richMedia: "富媒体演示",
    privacySkin: "防窥模式",
    privacyActive: "防窥中",
    formKeyPoints: "动作要领",
    cautionsTitle: "注意",
    modesTitle: "训练模式",
    contract: "收缩(s)",
    hold: "保持(s)",
    relax: "放松(s)",
    cycles: "组数",
    filterAllZones: "按 6 大部位浏览",
    filterDiscreetOnly: (n) => `仅看坐姿隐蔽 (${n})`,
    discreetBannerTitle: "开放工位 · 坐姿隐蔽动作合集",
    discreetBannerSub: "全部动作坐着不动声色即可完成，旁人视线几乎无感",
    zoneActiveBadge: (on, total) => `${on}/${total} 守护`,
    scheduleGuardLabel: "定时提醒",
    scheduleGuardOn: (summary) => `已开启 · ${summary}`,
    scheduleGuardOff: (summary) => `未开启（默认 ${summary}）`,
    editInSchedule: "调整时间",
  },
  stats: {
    rangeToday: "今日",
    range7d: "7 天",
    range30d: "30 天",
    rangeAll: "全部",
    logSession: "补记训练",
    exportCsv: "导出 CSV",
    csvExported: "已导出 CSV",
    streak: "连续打卡",
    bestStreak: (best, active) => `最长 ${best} 天 · 共 ${active} 天`,
    activeTime: "训练时长",
    dailyAvgSecs: (secs) => `日均 ${secs}s`,
    completedSets: "完成组数",
    totalCheckins: (n) => `总打卡 ${n} 次`,
    waterIntake: "饮水总量",
    goalMetDays: (met, total, goal) => `达标 ${met}/${total} 天 · 目标 ${goal}ml`,
    trendWorkouts: "每日训练组数",
    trendWater: "每日饮水量",
    trendHourly: "活跃时段 (08:00–23:00)",
    tabSets: "训练",
    tabWater: "饮水",
    tabHourly: "时段",
    goalLine: (ml) => `目标 ${ml}ml`,
    balanceRadar: "六维均衡度",
    lowestAxis: "待加强",
    practiceNow: "开始",
    breakdownTitle: "分项统计",
    customCompletedNote: (n) => `自定义提醒 ${n} 次`,
    todayTimeline: "今日记录",
    recordsCount: (n) => `${n} 条`,
    emptyTimeline: "今日暂无记录",
    heatmapTitle: "16 周记录",
    less: "少",
    more: "多",
    manualModalTitle: "补记训练",
    manualExercise: "训练项目",
    manualDurationSecs: "时长（秒）",
    axes: {
      eyes: "眼与颌",
      neck_back: "颈肩背",
      wrist_hand: "手腕指",
      lumbar_hip: "腰与髋",
      legs_energy: "腿与活力",
      core_breath: "核心呼吸",
    },
  },
  settings: {
    openSourceBadge: "开源免费 · GPL-3.0",
    openSourceTitle: "轻刻 DeskPulse · 全功能免费开放",
    openSourceDesc:
      "所有健康提醒、矢量微运动跟练、自定义媒体规则、防窥光圈与统计导出均完全免费开放。100% 本地运行，无账号、无硬件指纹、零数据上传。",
    githubRepoBtn: "GitHub 仓库",
    reportIssueBtn: "问题反馈",
    updatesTitle: "版本与更新",
    newVersionBadge: (v) => `新版本 v${v}`,
    checkUpdate: "检查更新",
    checking: "检查中…",
    restartApp: "重启",
    readyToRestart: "更新已就绪",
    restartToFinish: "立即重启生效",
    installingUpdate: "正在安装更新…",
    downloadingUpdate: "正在下载更新…",
    installNow: "下载并安装",
    upToDate: (v) => `v${v} 已是最新版本`,
    checkedAt: (t) => `检查于 ${t}`,
    autoCheckUpdates: "启动与唤醒主面板时静默检查更新",
    preferencesTitle: "通用偏好",
    languageLabel: "界面语言",
    autostartLabel: "登录时自动启动",
    menubarTimerLabel: "菜单栏显示倒计时",
    defaultPrivacyLabel: "默认开启防窥模式",
    idleResetLabel: "离开电脑自动重置计时",
    idle3m: "3 分钟",
    idle5m: "5 分钟",
    idle10m: "10 分钟",
    fullscreenDndLabel: "全屏免打扰（看视频 / 游戏 / 演示时不弹窗）",
    waterGoalLabel: "每日饮水目标 (ml)",
    soundVolumeLabel: "提示音与音量",
    backupLabel: "本地数据备份",
    exportJson: "导出 JSON",
    advancedEndpoints: "更新源调试配置",
    mirrorUrlLabel: "自定义更新源 URL（留空使用默认 R2 源）",
  },
  hud: {
    focusCadence: "轻刻 · 节律",
    reminderHeader: (t) => `轻刻 · ${t}`,
    privacyOn: "防窥中",
    privacyOff: "防窥",
    back: "返回",
    openStudio: "在训练库打开",
    collapse: "收起",
    startGuided: "开始跟练",
    logCup: (ml) => `记录饮水 +${ml}ml`,
    drankOnceBtn: "喝过了 (+1 次)",
    quotaAddBtn: (step, unit) => `+${step} ${unit}`,
    pacedProgress: (cur, target) => `今日进度 ${cur} / ${target} 次`,
    pacedUnlimitedProgress: (cur) => `今日已完成 ${cur} 次`,
    snooze10m: "10 分钟后",
    snooze5m: "推迟 5m",
    checkIn: "直接打卡",
    guideBtn: "要领",
    cycleProgress: (cur, total) => `${cur} / ${total}`,
    sessionComplete: "已完成本次训练",
    privacyFallbackSub: "跟随光圈节律平稳呼吸",
  },
  overlay: {
    badge: "微休息",
    privacyTitle: "静息放松",
    completeBtn: "完成休息",
    snooze5m: "推迟 5 分钟",
    holdToSkip: "长按跳过",
  },
};

const EN_DICT: UIDict = {
  brand: {
    name: "DeskPulse",
    editionOpenSource: "Free & Open Source",
    privacyPromise: "Local-First · Zero Telemetry",
  },
  nav: {
    today: "Overview",
    reminders: "Schedule",
    workouts: "Studio",
    stats: "Analytics",
    settings: "Settings",
    updateBadge: "Update",
  },
  common: {
    preview: "Preview",
    start: "Start",
    pause: "Pause",
    resume: "Resume",
    done: "Done",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    enable: "Enable",
    enabled: "Enabled",
    defaultBadge: "Default",
    setDefault: "Set Default",
    snoozed: "Snoozed",
    mins: "min",
    secs: "s",
    sets: "sets",
    days: "d",
  },
  today: {
    statusActive: "Active",
    statusPaused: "Paused",
    statusFullscreenDnd: "Fullscreen DND",
    idleLabel: "Idle",
    nextUp: "Next reminder",
    noActiveRules: "No active schedules",
    pauseLabel: "Pause",
    pause30m: "30 min",
    pause1h: "1 hour",
    pause3h: "3 hours",
    resumeNow: "Resume",
    fullscreenDndShort: "Fullscreen Silence",
    hydration: "Hydration",
    vision: "Eye Relief",
    upperBody: "Neck & Core",
    circulation: "Flow & Breath",
    sessionsUnit: "sessions",
    activeQueue: "Active Queue",
    allRules: "All Rules",
    startEye20s: "20s Gaze",
    cervicalShort: "Cervical",
    kegelShort: "Pelvic",
    calfShort: "Soleus",
    breathShort: "Sigh",
    instantReliefTitle: "Where Does It Feel Tight?",
    instantReliefSub: "No need to wait for a timer — start a 30–90s reset for any sore area now",
    zonesCared: "Today's Body Coverage",
    zonesCoveredMeta: (covered, total) => `${covered} of ${total} body areas cared for`,
    viewStats: "Body Radar",
    goalMetStopped: "Goal met · Paused until tomorrow",
    goalMetContinuing: "Goal met",
    pacedCompletedCount: (n) => `${n} check-ins today`,
    logHydrationSip: "Drank Water (+1)",
  },
  reminders: {
    builtinTitle: "Reminders by Body Area",
    activeCount: (on, total) => `${on} of ${total} active`,
    carePlansTitle: "One-Click Pain-Point Plans",
    carePlansSub: "Pick a balanced schedule tailored to your primary desk strain",
    applyPlan: "Apply Plan",
    currentPlan: "Active Plan",
    cadenceEmpty: "No reminders active — apply a care plan above to begin",
    cadenceSummary: (count, perHour) =>
      `${count} active rules · ~${perHour} reminders/hr during work`,
    cadenceBalanced: "Balanced cadence",
    cadenceDense: "Dense cadence — consider keeping 4–6 core rules",
    filterAll: (n) => `All (${n})`,
    filterEnabled: (n) => `Active (${n})`,
    hydrationGroupTitle: "Daily Hydration",
    hydrationGroupSub: "Gentle timed water sips before thirst sets in",
    presetsTitle: "Workday Habit Presets",
    dailyGoalTitle: "Daily Goal & Stop Policy",
    goalModeNone: "No Limit",
    goalModeQuota: "Total Quota",
    goalModePaced: "Paced Check-ins",
    goalTargetLabel: "Daily target",
    goalUnitLabel: "Unit",
    goalUnitPlaceholder: "ml / reps / min",
    goalStepLabel: "Default step",
    goalQuickStepsLabel: "Quick steps (comma-separated, up to 3)",
    goalPacedUnlimited: "Unlimited (keep reminding all day)",
    goalPacedCapped: "Target daily sessions",
    goalPacedCountLabel: "Target sessions / day",
    goalStopWhenMetLabel: "Stop reminders for today once met (resumes at 00:00)",
    goalResetTimerOnLogLabel: "Reset running interval after manual check-in",
    goalDoneTodayBadge: "Done today",
    goalPacedUnlimitedBadge: (n) => `${n}x today`,
    customTitle: "Custom Rules",
    newRule: "New Rule",
    emptyCustom: "No custom rules yet",
    editRule: "Edit Rule",
    titleField: "Title",
    titlePlaceholder: "e.g., Stand up / Take vitamins",
    noteField: "Note",
    notePlaceholder: "Short prompt (optional)",
    defaultNote: "Take a brief pause and reset",
    titleRequired: "Title is required",
    scheduleType: "Trigger",
    typeInterval: "Interval",
    typeFixed: "Fixed Time",
    typeCountdown: "Countdown",
    everyMinutes: "Every (minutes)",
    idleReset: "Auto-reset when away from desk",
    fixedTimes: "Times",
    addTime: "Add",
    weekdays: "Days",
    countdownMinutes: "Duration (minutes)",
    soundField: "Sound",
    popupMode: "Presentation",
    popupHud: "Corner HUD",
    popupOverlay: "Fullscreen Break",
    mediaSectionTitle: "Demo Media & Guided Steps",
    mediaUploadAction: "Add Image / GIF / Video",
    mediaFormatHint: "PNG, JPG, WebP, SVG, GIF, MP4, WebM, MOV — drag or paste",
    mediaUploading: "Importing…",
    mediaKindImage: "Image",
    mediaKindAnim: "GIF",
    mediaKindVideo: "Video",
    guidedToggleLabel: "Enable guided timer steps",
    guidedCyclesLabel: "Cycles",
    guidedAddStep: "Add Step",
    guidedStepLabelPlaceholder: (i) => `Step ${i}`,
    guidedStepHintPlaceholder: "Short form cue (optional)",
    guidedStepMediaPrimary: "Primary media",
    guidedStepMediaIndex: (i, kindLabel) => `Media ${i} · ${kindLabel}`,
    cueFocus: "Focus",
    cueContract: "Engage",
    cueHold: "Hold",
    cueRelax: "Release",
    guidedBadge: (steps, cycles) => `${steps} steps × ${cycles}`,
    mediaCountBadge: (count) => `${count} media`,
  },
  workouts: {
    compareView: "Side-by-Side",
    vectorSvg: "Vector SVG",
    richMedia: "Rich Demo",
    privacySkin: "Discreet Orb",
    privacyActive: "Discreet On",
    formKeyPoints: "Form Cues",
    cautionsTitle: "Notes",
    modesTitle: "Routines",
    contract: "Contract(s)",
    hold: "Hold(s)",
    relax: "Relax(s)",
    cycles: "Cycles",
    filterAllZones: "Browse 6 Body Areas",
    filterDiscreetOnly: (n) => `Seated · Discreet (${n})`,
    discreetBannerTitle: "Open-Office Seated & Discreet Routines",
    discreetBannerSub: "Subtle movements done quietly in your chair without drawing attention",
    zoneActiveBadge: (on, total) => `${on}/${total} on`,
    scheduleGuardLabel: "Auto Reminder",
    scheduleGuardOn: (summary) => `Active · ${summary}`,
    scheduleGuardOff: (summary) => `Off (default ${summary})`,
    editInSchedule: "Adjust",
  },
  stats: {
    rangeToday: "Today",
    range7d: "7D",
    range30d: "30D",
    rangeAll: "All",
    logSession: "Log Session",
    exportCsv: "Export CSV",
    csvExported: "CSV exported",
    streak: "Current Streak",
    bestStreak: (best, active) => `Best ${best}d · ${active}d active`,
    activeTime: "Guided Time",
    dailyAvgSecs: (secs) => `${secs}s / day`,
    completedSets: "Completed Sets",
    totalCheckins: (n) => `${n} total check-ins`,
    waterIntake: "Water Intake",
    goalMetDays: (met, total, goal) => `${met}/${total}d met · ${goal}ml goal`,
    trendWorkouts: "Daily Guided Sets",
    trendWater: "Daily Water Intake",
    trendHourly: "Active Hours (08:00–23:00)",
    tabSets: "Sets",
    tabWater: "Water",
    tabHourly: "Hours",
    goalLine: (ml) => `Goal ${ml}ml`,
    balanceRadar: "Body Balance",
    lowestAxis: "Focus area",
    practiceNow: "Start",
    breakdownTitle: "By Module",
    customCompletedNote: (n) => `${n} custom check-ins`,
    todayTimeline: "Today's Log",
    recordsCount: (n) => `${n}`,
    emptyTimeline: "No sessions logged today",
    heatmapTitle: "16-Week Consistency",
    less: "Less",
    more: "More",
    manualModalTitle: "Log Session",
    manualExercise: "Module",
    manualDurationSecs: "Duration (seconds)",
    axes: {
      eyes: "Eyes & Jaw",
      neck_back: "Neck & Back",
      wrist_hand: "Wrist & Hand",
      lumbar_hip: "Lumbar & Hip",
      legs_energy: "Legs & Flow",
      core_breath: "Core & Breath",
    },
  },
  settings: {
    openSourceBadge: "Open Source · GPL-3.0",
    openSourceTitle: "DeskPulse · All Features Free",
    openSourceDesc:
      "Every reminder schedule, vector guided routine, custom media timer, discreet orb, and analytics export is completely free. 100% local execution with zero accounts or telemetry.",
    githubRepoBtn: "GitHub Repository",
    reportIssueBtn: "Report Issue",
    updatesTitle: "Software Update",
    newVersionBadge: (v) => `v${v} available`,
    checkUpdate: "Check for Updates",
    checking: "Checking…",
    restartApp: "Restart",
    readyToRestart: "Update ready",
    restartToFinish: "Restart Now",
    installingUpdate: "Installing update…",
    downloadingUpdate: "Downloading update…",
    installNow: "Download & Install",
    upToDate: (v) => `v${v} is up to date`,
    checkedAt: (t) => `Checked ${t}`,
    autoCheckUpdates:
      "Automatically check for updates on launch and when opened",
    preferencesTitle: "Preferences",
    languageLabel: "Language",
    autostartLabel: "Launch at login",
    menubarTimerLabel: "Show countdown in menu bar",
    defaultPrivacyLabel: "Enable discreet privacy orb by default",
    idleResetLabel: "Reset intervals when away from computer",
    idle3m: "3 min",
    idle5m: "5 min",
    idle10m: "10 min",
    fullscreenDndLabel:
      "Silence during fullscreen video, games & presentations",
    waterGoalLabel: "Daily water target (ml)",
    soundVolumeLabel: "Sound & volume",
    backupLabel: "Local backup",
    exportJson: "Export JSON",
    advancedEndpoints: "Update Source Override",
    mirrorUrlLabel: "Custom Update Mirror URL (optional)",
  },
  hud: {
    focusCadence: "DeskPulse · Cadence",
    reminderHeader: (t) => `DeskPulse · ${t}`,
    privacyOn: "Discreet",
    privacyOff: "Discreet",
    back: "Back",
    openStudio: "Open in Studio",
    collapse: "Close",
    startGuided: "Start",
    logCup: (ml) => `Log +${ml}ml`,
    drankOnceBtn: "Drank Water (+1)",
    quotaAddBtn: (step, unit) => `+${step} ${unit}`,
    pacedProgress: (cur, target) => `Today ${cur} / ${target} sessions`,
    pacedUnlimitedProgress: (cur) => `${cur} check-ins today`,
    snooze10m: "In 10m",
    snooze5m: "Snooze 5m",
    checkIn: "Done",
    guideBtn: "Form",
    cycleProgress: (cur, total) => `${cur} / ${total}`,
    sessionComplete: "Session recorded",
    privacyFallbackSub: "Follow the orb cadence and breathe steadily",
  },
  overlay: {
    badge: "Break",
    privacyTitle: "Quiet Reset",
    completeBtn: "Complete",
    snooze5m: "Snooze 5m",
    holdToSkip: "Hold to skip",
  },
};

export function getDict(locale: AppLocale): UIDict {
  switch (locale) {
    case "zh-TW":
      return ZH_TW_DICT;
    case "en":
      return EN_DICT;
    case "ja":
      return JA_DICT;
    case "ko":
      return KO_DICT;
    case "ru":
      return RU_DICT;
    default:
      return ZH_DICT;
  }
}

const BUILTIN_TASK_COPY: Record<
  string,
  Record<AppLocale, { title: string; subtitle: string }>
> = {
  "builtin-eye-rest": {
    "zh-CN": {
      title: "20-20-20 远眺护眼",
      subtitle: "视线移向 6 米外，自然眨眼 20 秒",
    },
    "zh-TW": {
      title: "20-20-20 遠眺護眼",
      subtitle: "視線移向 6 公尺外，自然眨眼 20 秒",
    },
    en: {
      title: "20-20-20 Eye Rest",
      subtitle: "Look 6m+ away and blink softly for 20s",
    },
    ja: {
      title: "20-20-20 遠望アイケア",
      subtitle: "6m以上先を見て、20秒間ゆっくりまばたき",
    },
    ko: {
      title: "20-20-20 눈 휴식",
      subtitle: "6m 이상 먼 곳을 바라보며 20초간 부드럽게 깜빡이기",
    },
    ru: {
      title: "Отдых для глаз 20-20-20",
      subtitle: "Посмотрите вдаль (6+ м) и мягко поморгайте 20 секунд",
    },
  },
  "builtin-hydration": {
    "zh-CN": {
      title: "饮水补给",
      subtitle: "小口慢饮温水，保持水分平衡",
    },
    "zh-TW": {
      title: "飲水補給",
      subtitle: "小口慢飲溫水，保持水分平衡",
    },
    en: {
      title: "Hydration",
      subtitle: "Sip water steadily to stay hydrated",
    },
    ja: {
      title: "水分補給",
      subtitle: "こまめに水を飲んで水分バランスを維持",
    },
    ko: {
      title: "수분 보충",
      subtitle: "천천히 물을 마시며 수분 밸런스를 유지하세요",
    },
    ru: {
      title: "Водный баланс",
      subtitle: "Выпейте несколько глотков воды для поддержания тонуса",
    },
  },
  "builtin-cervical": {
    "zh-CN": {
      title: "颈椎复位",
      subtitle: "水平收下巴与静力抗阻，减轻探颈负荷",
    },
    "zh-TW": {
      title: "頸椎復位",
      subtitle: "水平收下巴與靜力抗阻，減輕探頸負荷",
    },
    en: {
      title: "Cervical Reset",
      subtitle: "Chin tucks and gentle isometrics for neck alignment",
    },
    ja: {
      title: "頸椎リセット",
      subtitle: "チンタックと等尺性抵抗でストレートネックの負担を軽減",
    },
    ko: {
      title: "경추 리셋",
      subtitle: "턱 당기기와 등척성 저항으로 거북목 부담 완화",
    },
    ru: {
      title: "Разгрузка шеи",
      subtitle: "Ретракция подбородка и мягкая изометрия для оси шеи",
    },
  },
  "builtin-kegel": {
    "zh-CN": {
      title: "凯格尔训练",
      subtitle: "坐姿节律收放，激活盆底核心肌群",
    },
    "zh-TW": {
      title: "凱格爾訓練",
      subtitle: "坐姿節律收放，啟動骨盆底核心肌群",
    },
    en: {
      title: "Pelvic Floor Rhythm",
      subtitle: "Seated cadence to strengthen pelvic core support",
    },
    ja: {
      title: "骨盤底筋トレーニング",
      subtitle: "座ったままリズムよく収縮・弛緩し、体幹深層をサポート",
    },
    ko: {
      title: "케겔 골반저근 운동",
      subtitle: "앉은 자세에서 리듬에 맞춰 골반 코어 근육 활성화",
    },
    ru: {
      title: "Ритм мышц тазового дна",
      subtitle: "Ритмичные сокращения сидя для укрепления глубокого кора",
    },
  },
  "builtin-calf-raise": {
    "zh-CN": {
      title: "比目鱼肌提踵",
      subtitle: "规律抬放脚跟，促进下肢静脉回流",
    },
    "zh-TW": {
      title: "比目魚肌提踵",
      subtitle: "規律抬放腳跟，促進下肢靜脈回流",
    },
    en: {
      title: "Soleus Calf Raise",
      subtitle: "Controlled heel lifts to boost venous return",
    },
    ja: {
      title: "ヒラメ筋かかと上げ",
      subtitle: "かかとの上下運動でふくらはぎの静脈還流を促進",
    },
    ko: {
      title: "가자미근 뒤꿈치 들기",
      subtitle: "규칙적인 뒤꿈치 들기로 하체 정맥 순환 촉진",
    },
    ru: {
      title: "Подъём на носки (камбаловидная)",
      subtitle: "Плавные подъёмы пяток для улучшения венозного оттока",
    },
  },
  "builtin-standing": {
    "zh-CN": {
      title: "腰椎减压",
      subtitle: "起身托腰后展与收臀，释放椎间盘压力",
    },
    "zh-TW": {
      title: "腰椎減壓",
      subtitle: "起身托腰後展與收臀，釋放椎間盤壓力",
    },
    en: {
      title: "Lumbar Decompress",
      subtitle: "Standing lumbar extension and glute activation",
    },
    ja: {
      title: "腰椎減圧ストレッチ",
      subtitle: "立ち上がって腰を優しく反らし、椎間板の圧力を解放",
    },
    ko: {
      title: "요추 감압 스트레칭",
      subtitle: "자리에서 일어나 허리 신전과 둔근 수축으로 디스크 압력 해소",
    },
    ru: {
      title: "Декомпрессия поясницы",
      subtitle: "Мягкое разгибание поясницы стоя и активация ягодиц",
    },
  },
  "builtin-wrist": {
    "zh-CN": {
      title: "腕指舒缓",
      subtitle: "伸屈腕与肌腱滑动，缓解键鼠腕管紧绷",
    },
    "zh-TW": {
      title: "腕指舒緩",
      subtitle: "伸屈腕與肌腱滑動，緩解鍵鼠腕隧道緊繃",
    },
    en: {
      title: "Wrist & Tendon Glide",
      subtitle: "Carpal stretch and finger tendon glides",
    },
    ja: {
      title: "手首・腱グライド",
      subtitle: "手首のストレッチと指の腱グライドでタイピング疲れを緩和",
    },
    ko: {
      title: "손목·힘줄 글라이드",
      subtitle: "손목 스트레칭과 손가락 힘줄 슬라이딩으로 타이핑 피로 완화",
    },
    ru: {
      title: "Разминка запястий и сухожилий",
      subtitle: "Растяжка запястного канала и скольжение сухожилий пальцев",
    },
  },
  "builtin-upper-back": {
    "zh-CN": {
      title: "肩背展开",
      subtitle: "W 字外旋夹肩胛，改善圆肩内扣",
    },
    "zh-TW": {
      title: "肩背展開",
      subtitle: "W 字外旋夾肩胛，改善圓肩內扣",
    },
    en: {
      title: "Thoracic W-Open",
      subtitle: "Scapular retraction to counter rounded shoulders",
    },
    ja: {
      title: "肩甲骨Wオープン",
      subtitle: "W字に外旋して肩甲骨を寄せ、巻き肩をリセット",
    },
    ko: {
      title: "등·어깨 W 오픈",
      subtitle: "W자 외회전으로 날개뼈를 모아 라운드 숄더 교정",
    },
    ru: {
      title: "W-раскрытие плеч и лопаток",
      subtitle: "Сведение лопаток для коррекции сутулости плеч",
    },
  },
  "builtin-breathing": {
    "zh-CN": {
      title: "生理叹息",
      subtitle: "双吸一长呼，45 秒平复心率与盯屏屏气",
    },
    "zh-TW": {
      title: "生理嘆息",
      subtitle: "雙吸一長呼，45 秒平復心率與盯螢幕憋氣",
    },
    en: {
      title: "Physiological Sigh",
      subtitle: "Double inhale and long exhale to calm heart rate",
    },
    ja: {
      title: "生理的ため息",
      subtitle: "2回吸って長く吐く呼吸で、45秒で心拍と緊張を鎮める",
    },
    ko: {
      title: "생리적 한숨 호흡",
      subtitle: "두 번 들이마시고 길게 내쉬며 45초 만에 긴장과 심박 안정",
    },
    ru: {
      title: "Физиологический вздох",
      subtitle: "Двойной вдох и длинный выдох для снижения пульса за 45 с",
    },
  },
  "builtin-micro-check": {
    "zh-CN": {
      title: "润眼松颌",
      subtitle: "完全闭眼润泽泪膜，松开后槽牙与双肩",
    },
    "zh-TW": {
      title: "潤眼鬆頜",
      subtitle: "完全閉眼潤澤淚膜，鬆開後臼齒與雙肩",
    },
    en: {
      title: "Blink & Jaw Release",
      subtitle: "Full blink squeeze and unclench jaw & shoulders",
    },
    ja: {
      title: "まばたき・顎リラックス",
      subtitle: "目をしっかり閉じて涙膜を潤し、奥歯と肩の力を抜く",
    },
    ko: {
      title: "눈 깜빡임·턱 이완",
      subtitle: "눈을 감아 눈물막을 적시고 어금니와 어깨 긴장 풀기",
    },
    ru: {
      title: "Моргание и расслабление челюсти",
      subtitle: "Полное моргание для увлажнения глаз и снятие зажима челюсти",
    },
  },
  "builtin-chair-squat": {
    "zh-CN": {
      title: "餐后椅式起坐",
      subtitle: "激活臀腿大肌群代谢糖原，平抑餐后困倦",
    },
    "zh-TW": {
      title: "餐後椅式起坐",
      subtitle: "啟動臀腿大肌群代謝肝醣，平抑餐後困倦",
    },
    en: {
      title: "Chair Sit-to-Stand",
      subtitle: "Engage quads and glutes to clear post-meal glucose",
    },
    ja: {
      title: "食後の椅子スクワット",
      subtitle: "太ももと臀部の大筋群を動かし、食後の眠気を防ぐ",
    },
    ko: {
      title: "식후 의자 스쿼트",
      subtitle: "하체 대근육을 활성화해 식후 혈당 스파이크와 졸음 완화",
    },
    ru: {
      title: "Приседания со стулом",
      subtitle: "Активация мышц ног и ягодиц против сонливости после еды",
    },
  },
  "builtin-hip-flexor": {
    "zh-CN": {
      title: "髂腰肌松解",
      subtitle: "伸展缩短髋前侧，解除骨盆前倾腰椎拉力",
    },
    "zh-TW": {
      title: "髂腰肌鬆解",
      subtitle: "伸展縮短髖前側，解除骨盆前傾腰椎拉力",
    },
    en: {
      title: "Hip Flexor Release",
      subtitle: "Lengthen shortened anterior hips to unload the lumbar spine",
    },
    ja: {
      title: "腸腰筋ストレッチ",
      subtitle: "縮んだ股関節前面を伸ばし、反り腰と腰椎の負担を軽減",
    },
    ko: {
      title: "장요근 이완 스트레칭",
      subtitle: "짧아진 고관절 앞쪽을 늘려 골반 전방경사와 허리 당김 해소",
    },
    ru: {
      title: "Растяжка сгибателей бедра",
      subtitle: "Растяжение передней поверхности бедра для разгрузки поясницы",
    },
  },
  "builtin-thoracic-rotation": {
    "zh-CN": {
      title: "胸椎旋转开胸",
      subtitle: "固定骨盆向侧后旋转胸廓，减少颈腰代偿",
    },
    "zh-TW": {
      title: "胸椎旋轉開胸",
      subtitle: "固定骨盆向側後旋轉胸廓，減少頸腰代償",
    },
    en: {
      title: "Thoracic Rotation",
      subtitle: "Rotate upper spine with pelvis anchored to restore mobility",
    },
    ja: {
      title: "胸椎ローテーション",
      subtitle: "骨盤を安定させて胸郭を回旋し、背中の可動域を回復",
    },
    ko: {
      title: "흉추 회전 스트레칭",
      subtitle: "골반을 고정하고 흉곽을 회전해 목·허리 보상 부담 감소",
    },
    ru: {
      title: "Ротация грудного отдела",
      subtitle: "Повороты грудной клетки при неподвижном тазе для гибкости спины",
    },
  },
  "builtin-ankle-pump": {
    "zh-CN": {
      title: "桌下踝泵滑动",
      subtitle: "勾绷踝泵与坐骨神经滑动，预防下肢淤胀麻木",
    },
    "zh-TW": {
      title: "桌下踝泵滑動",
      subtitle: "勾繃踝泵與坐骨神經滑動，預防下肢腫脹麻木",
    },
    en: {
      title: "Ankle Pump & Glide",
      subtitle: "Under-desk ankle pumps and sciatic glides for leg flow",
    },
    ja: {
      title: "足首ポンプ・神経グライド",
      subtitle: "デスク下の足首曲げ伸ばしで脚のむくみ・しびれを予防",
    },
    ko: {
      title: "책상 아래 발목 펌프",
      subtitle: "발목 펌핑과 좌골신경 슬라이딩으로 다리 부종·저림 예방",
    },
    ru: {
      title: "Голеностопный насос",
      subtitle: "Движения стопами под столом против отёков и онемения ног",
    },
  },
  "preset-sit-stand-desk": {
    "zh-CN": {
      title: "升降桌交替",
      subtitle: "已坐满 45 分钟，切换站立姿态 15 分钟",
    },
    "zh-TW": {
      title: "升降桌交替",
      subtitle: "已坐滿 45 分鐘，切換站立姿態 15 分鐘",
    },
    en: {
      title: "Sit-Stand Alternation",
      subtitle: "45m seated — raise desk for 15m standing work",
    },
    ja: {
      title: "昇降デスク切り替え",
      subtitle: "45分着席しました — 15分間立ち姿勢に切り替えましょう",
    },
    ko: {
      title: "모션데스크 교대",
      subtitle: "45분 착석 완료 — 15분간 서서 일하는 자세로 전환하세요",
    },
    ru: {
      title: "Чередование сидя / стоя",
      subtitle: "45 мин сидя — поднимите стол для работы стоя на 15 мин",
    },
  },
  "preset-post-lunch-glucose": {
    "zh-CN": {
      title: "餐后控糖起坐",
      subtitle: "餐后 10 次椅式起坐，激活臀腿平抑血糖困倦",
    },
    "zh-TW": {
      title: "餐後控糖起坐",
      subtitle: "餐後 10 次椅式起坐，啟動臀腿平抑血糖困倦",
    },
    en: {
      title: "Post-Meal Sit-to-Stand",
      subtitle: "10 controlled chair squats after lunch to curb afternoon fog",
    },
    ja: {
      title: "食後血糖ケアスクワット",
      subtitle: "昼食後に椅子スクワット10回で午後の眠気を予防",
    },
    ko: {
      title: "식후 혈당 스쿼트",
      subtitle: "식후 의자 스쿼트 10회로 오후 식곤증을 예방하세요",
    },
    ru: {
      title: "Разминка после обеда",
      subtitle: "10 плавных приседаний со стулом против дневной сонливости",
    },
  },
  "preset-posture-legs": {
    "zh-CN": {
      title: "坐姿归正",
      subtitle: "放下二郎腿，双脚平踩地面，坐骨坐稳椅面",
    },
    "zh-TW": {
      title: "坐姿歸正",
      subtitle: "放下翹腳，雙腳平踩地面，坐骨坐穩椅面",
    },
    en: {
      title: "Posture Alignment",
      subtitle: "Uncross legs, plant feet flat, and align pelvis",
    },
    ja: {
      title: "座り姿勢リセット",
      subtitle: "組んだ足を戻し、足裏を床につけて坐骨で座る",
    },
    ko: {
      title: "바른 착석 자세",
      subtitle: "꼰 다리를 풀고 발바닥을 바닥에 평평히 두어 골반 정렬",
    },
    ru: {
      title: "Проверка осанки",
      subtitle: "Не скрещивайте ноги, поставьте стопы ровно и выровняйте таз",
    },
  },
  "preset-walk-restroom": {
    "zh-CN": {
      title: "离座走动",
      subtitle: "离开工位接水或去洗手间，活动下肢循环",
    },
    "zh-TW": {
      title: "離座走動",
      subtitle: "離開座位裝水或去洗手間，活動下肢循環",
    },
    en: {
      title: "Step Away Break",
      subtitle: "Leave the desk briefly for water and circulation",
    },
    ja: {
      title: "離席ウォーキング",
      subtitle: "席を立って水を取りに行くなど、軽く歩いて血流を促す",
    },
    ko: {
      title: "자리 비우기 걸음",
      subtitle: "잠시 자리에서 일어나 물을 떠 오며 하체 순환을 깨우세요",
    },
    ru: {
      title: "Короткая прогулка",
      subtitle: "Отойдите от стола на пару минут за водой и разомните ноги",
    },
  },
};

export function resolveTaskCopy(
  task: Pick<ReminderTask, "id" | "title" | "subtitle">,
  locale: AppLocale
): { title: string; subtitle: string } {
  const entry = BUILTIN_TASK_COPY[task.id]?.[locale];
  if (entry) return entry;
  return { title: task.title, subtitle: task.subtitle };
}

export function formatTriggerSummary(
  trigger: TriggerConfig,
  locale: AppLocale
): string {
  if (trigger.type === "interval") {
    switch (locale) {
      case "zh-TW":
        return `每 ${trigger.every_minutes} 分鐘`;
      case "en":
        return `Every ${trigger.every_minutes}m`;
      case "ja":
        return `${trigger.every_minutes}分ごと`;
      case "ko":
        return `${trigger.every_minutes}분마다`;
      case "ru":
        return `Каждые ${trigger.every_minutes} мин`;
      default:
        return `每 ${trigger.every_minutes} 分钟`;
    }
  }
  if (trigger.type === "fixed_time") {
    return trigger.times.join(", ");
  }
  switch (locale) {
    case "zh-TW":
      return `單次 ${trigger.duration_minutes} 分鐘`;
    case "en":
      return `Once · ${trigger.duration_minutes}m`;
    case "ja":
      return `単発 · ${trigger.duration_minutes}分`;
    case "ko":
      return `1회 · ${trigger.duration_minutes}분`;
    case "ru":
      return `Разово · ${trigger.duration_minutes} мин`;
    default:
      return `单次 ${trigger.duration_minutes} 分钟`;
  }
}

export function formatDurationCompact(
  totalSecs: number,
  locale: AppLocale
): string {
  if (totalSecs <= 0) {
    switch (locale) {
      case "zh-TW":
        return "0 分鐘";
      case "en":
        return "0m";
      case "ja":
        return "0分";
      case "ko":
        return "0분";
      case "ru":
        return "0 мин";
      default:
        return "0 分钟";
    }
  }
  if (totalSecs < 60) {
    switch (locale) {
      case "ja":
        return `${totalSecs}秒`;
      case "ko":
        return `${totalSecs}초`;
      case "ru":
        return `${totalSecs} с`;
      default:
        return `${totalSecs}s`;
    }
  }
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  if (mins < 60) {
    switch (locale) {
      case "zh-TW":
        return secs > 0 ? `${mins}分${secs}秒` : `${mins} 分鐘`;
      case "en":
        return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
      case "ja":
        return secs > 0 ? `${mins}分${secs}秒` : `${mins}分`;
      case "ko":
        return secs > 0 ? `${mins}분 ${secs}초` : `${mins}분`;
      case "ru":
        return secs > 0 ? `${mins} мин ${secs} с` : `${mins} мин`;
      default:
        return secs > 0 ? `${mins}分${secs}秒` : `${mins} 分钟`;
    }
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  switch (locale) {
    case "zh-TW":
      return `${hrs}小時${remMins}分`;
    case "en":
      return `${hrs}h ${remMins}m`;
    case "ja":
      return `${hrs}時間${remMins}分`;
    case "ko":
      return `${hrs}시간 ${remMins}분`;
    case "ru":
      return `${hrs} ч ${remMins} мин`;
    default:
      return `${hrs}小时${remMins}分`;
  }
}

export function getModuleShortName(kind: TaskKind, locale: AppLocale): string {
  const table: Record<AppLocale, Record<TaskKind, string>> = {
    "zh-CN": {
      cervical: "颈椎复位",
      kegel: "凯格尔",
      calf_raise: "比目鱼肌提踵",
      chair_squat: "椅式起坐",
      wrist: "腕指舒缓",
      upper_back: "肩背展开",
      thoracic_rotation: "胸椎旋转",
      standing: "腰椎减压",
      hip_flexor: "髂腰肌松解",
      ankle_pump: "桌下踝泵",
      breathing: "生理叹息",
      eye_rest: "20-20-20 护眼",
      micro_check: "润眼松颌",
      hydration: "饮水补给",
      custom: "自定义",
    },
    "zh-TW": {
      cervical: "頸椎復位",
      kegel: "凱格爾",
      calf_raise: "比目魚肌提踵",
      chair_squat: "椅式起坐",
      wrist: "腕指舒緩",
      upper_back: "肩背展開",
      thoracic_rotation: "胸椎旋轉",
      standing: "腰椎減壓",
      hip_flexor: "髂腰肌鬆解",
      ankle_pump: "桌下踝泵",
      breathing: "生理嘆息",
      eye_rest: "20-20-20 護眼",
      micro_check: "潤眼鬆頜",
      hydration: "飲水補給",
      custom: "自訂",
    },
    en: {
      cervical: "Cervical Reset",
      kegel: "Pelvic Floor",
      calf_raise: "Soleus Raise",
      chair_squat: "Sit-to-Stand",
      wrist: "Wrist Glide",
      upper_back: "Thoracic Open",
      thoracic_rotation: "Thoracic Twist",
      standing: "Lumbar Relief",
      hip_flexor: "Hip Flexor",
      ankle_pump: "Ankle Pump",
      breathing: "Physiological Sigh",
      eye_rest: "20-20-20 Gaze",
      micro_check: "Blink & Jaw",
      hydration: "Hydration",
      custom: "Custom",
    },
    ja: {
      cervical: "頸椎リセット",
      kegel: "骨盤底筋",
      calf_raise: "かかと上げ",
      chair_squat: "椅子スクワット",
      wrist: "手首グライド",
      upper_back: "肩甲骨オープン",
      thoracic_rotation: "胸椎回旋",
      standing: "腰椎減圧",
      hip_flexor: "腸腰筋",
      ankle_pump: "足首ポンプ",
      breathing: "生理的ため息",
      eye_rest: "20-20-20 遠望",
      micro_check: "まばたき・顎",
      hydration: "水分補給",
      custom: "カスタム",
    },
    ko: {
      cervical: "경추 리셋",
      kegel: "케겔 코어",
      calf_raise: "뒤꿈치 들기",
      chair_squat: "의자 스쿼트",
      wrist: "손목 글라이드",
      upper_back: "등·어깨 오픈",
      thoracic_rotation: "흉추 회전",
      standing: "요추 감압",
      hip_flexor: "장요근 이완",
      ankle_pump: "발목 펌프",
      breathing: "생리적 한숨",
      eye_rest: "20-20-20 눈 휴식",
      micro_check: "눈 깜빡임·턱",
      hydration: "수분 보충",
      custom: "사용자 지정",
    },
    ru: {
      cervical: "Разгрузка шеи",
      kegel: "Тазовое дно",
      calf_raise: "Подъём пяток",
      chair_squat: "Присед со стулом",
      wrist: "Запястья",
      upper_back: "Лопатки W",
      thoracic_rotation: "Ротация спины",
      standing: "Поясница",
      hip_flexor: "Сгибатели бедра",
      ankle_pump: "Стопы и голень",
      breathing: "Вздох-релакс",
      eye_rest: "Зрение 20-20-20",
      micro_check: "Глаза и челюсть",
      hydration: "Вода",
      custom: "Своё",
    },
  };
  return (table[locale] ?? table["zh-CN"])[kind];
}
