import { AppLocale, ReminderTask, TaskKind, TriggerConfig } from "../types";

export function normalizeLocale(raw?: string | null): AppLocale {
  if (!raw) return "zh-CN";
  return raw.toLowerCase().startsWith("en") ? "en" : "zh-CN";
}

export interface UIDict {
  brand: {
    name: string;
    editionPro: string;
    editionStandard: string;
    upgradePrice: string;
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
    proBadge: string;
    freeBadge: string;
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
    freeQuota: (used: number, max: number) => string;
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
    upgradeAction: string;
    mediaSectionTitle: string;
    mediaUploadAction: string;
    mediaFormatHint: string;
    mediaUploading: string;
    mediaKindImage: string;
    mediaKindAnim: string;
    mediaKindVideo: string;
    mediaProHint: string;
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
    gif3d: string;
    defaultRender: (mode: string) => string;
    privacySkin: string;
    privacyActive: string;
    formKeyPoints: string;
    cautionsTitle: string;
    modesTitle: string;
    trialsRemaining: (n: number) => string;
    tryFree: string;
    unlockPro: string;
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
    heatmapProTitle: string;
    heatmapProDesc: string;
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
    proActiveBadge: string;
    proActiveTitle: string;
    deactivateDevice: string;
    boundDevice: string;
    licenseSlot: (max: number) => string;
    emailLabel: string;
    boundKeyFallback: string;
    upgradeBadge: string;
    upgradeTitle: string;
    upgradeDesc: string;
    buyNow: string;
    activatePrompt: (device: string) => string;
    emailOptionalPlaceholder: string;
    keyPlaceholder: string;
    activating: string;
    activateBtn: string;
    activatedMsg: string;
    deactivatedMsg: string;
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
    themeLabel: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    animStyleLabel: string;
    animSvgOption: string;
    animGifOption: string;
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
    checkoutUrlLabel: string;
    apiEnvLabel: string;
    envLive: string;
    envTest: string;
    productIdLabel: string;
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
    freeTrialBtn: (n: number) => string;
    trialStartedNotice: (n: number) => string;
    switchedFreeNotice: string;
    privacyProNotice: string;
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
    editionPro: "Pro 终身版",
    editionStandard: "标准版",
    upgradePrice: "¥68",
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
    proBadge: "Pro",
    freeBadge: "基础",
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
    freeQuota: (used, max) => `${used}/${max}`,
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
    upgradeAction: "解锁 Pro",
    mediaSectionTitle: "示例资料与跟练",
    mediaUploadAction: "添加图片 / 动图 / 视频",
    mediaFormatHint: "支持 PNG、JPG、WebP、SVG、GIF、MP4、WebM、MOV，可拖拽或粘贴",
    mediaUploading: "导入中…",
    mediaKindImage: "图片",
    mediaKindAnim: "动图",
    mediaKindVideo: "视频",
    mediaProHint: "升级 Pro 可为自定义规则上传图片、动图、视频示例，并配置分段计时跟练。",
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
    gif3d: "3D 动图",
    defaultRender: (m) => `默认 ${m}`,
    privacySkin: "防窥模式",
    privacyActive: "防窥中",
    formKeyPoints: "动作要领",
    cautionsTitle: "注意",
    modesTitle: "训练模式",
    trialsRemaining: (n) => `剩余 ${n} 次体验`,
    tryFree: "体验跟练",
    unlockPro: "解锁 Pro（¥68）",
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
    heatmapProTitle: "解锁长期趋势与数据导出",
    heatmapProDesc: "包含 16 周热力图、30 天与全量统计及 CSV 报表导出。",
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
    proActiveBadge: "Pro 终身授权",
    proActiveTitle: "全部高级特性已解锁",
    deactivateDevice: "解绑此设备",
    boundDevice: "当前设备",
    licenseSlot: (max) => `授权码（最多 ${max} 台）`,
    emailLabel: "绑定邮箱",
    boundKeyFallback: "已绑定",
    upgradeBadge: "终身买断 · 3 台设备",
    upgradeTitle: "升级轻刻 Pro · ¥68",
    upgradeDesc:
      "一次买断，解锁无限自定义规则、自定义示例媒体与分段跟练、全部进阶训练模式、防窥模式、离开自动重置及长期统计导出。",
    buyNow: "前往购买 (¥68)",
    activatePrompt: (device) => `激活当前设备（${device}）`,
    emailOptionalPlaceholder: "邮箱（选填）",
    keyPlaceholder: "输入 License Key",
    activating: "验证中…",
    activateBtn: "激活",
    activatedMsg: "已成功激活 Pro 终身版。",
    deactivatedMsg: "已解绑此设备，释放 1 个授权名额。",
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
    themeLabel: "外观主题",
    themeSystem: "跟随系统",
    themeLight: "浅色",
    themeDark: "深色",
    animStyleLabel: "默认演示引擎",
    animSvgOption: "矢量运动 SVG",
    animGifOption: "3D 循环动图",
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
    advancedEndpoints: "服务与更新源配置",
    checkoutUrlLabel: "Checkout URL",
    apiEnvLabel: "授权环境",
    envLive: "正式环境 (Live)",
    envTest: "测试环境 (Test)",
    productIdLabel: "产品 ID",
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
    freeTrialBtn: (n) => `免费体验 (${n})`,
    trialStartedNotice: (n) => `已启用免费体验（剩余 ${n} 次）`,
    switchedFreeNotice: "体验次数已用完，已切换为基础模式",
    privacyProNotice: "防窥模式为 Pro 功能",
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
    editionPro: "Pro Lifetime",
    editionStandard: "Standard",
    upgradePrice: "CN¥68",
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
    proBadge: "Pro",
    freeBadge: "Core",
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
    freeQuota: (used, max) => `${used}/${max}`,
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
    upgradeAction: "Unlock Pro",
    mediaSectionTitle: "Demo Media & Guided Steps",
    mediaUploadAction: "Add Image / GIF / Video",
    mediaFormatHint: "PNG, JPG, WebP, SVG, GIF, MP4, WebM, MOV — drag or paste",
    mediaUploading: "Importing…",
    mediaKindImage: "Image",
    mediaKindAnim: "GIF",
    mediaKindVideo: "Video",
    mediaProHint:
      "Upgrade to Pro to attach custom images, GIFs, or videos and configure multi-step guided timers.",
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
    gif3d: "3D Loop",
    defaultRender: (m) => `Default: ${m}`,
    privacySkin: "Discreet Orb",
    privacyActive: "Discreet On",
    formKeyPoints: "Form Cues",
    cautionsTitle: "Notes",
    modesTitle: "Routines",
    trialsRemaining: (n) => `${n} trials left`,
    tryFree: "Try Routine",
    unlockPro: "Unlock Pro (CN¥68)",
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
    heatmapProTitle: "Unlock Long-Term Analytics & Export",
    heatmapProDesc: "Includes 16-week consistency grid, 30-day & all-time history, and CSV export.",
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
    proActiveBadge: "Pro Lifetime",
    proActiveTitle: "All Pro capabilities unlocked",
    deactivateDevice: "Deactivate Device",
    boundDevice: "Device",
    licenseSlot: (max) => `License (up to ${max} devices)`,
    emailLabel: "Email",
    boundKeyFallback: "Bound",
    upgradeBadge: "One-time purchase · 3 devices",
    upgradeTitle: "Upgrade to DeskPulse Pro · CN¥68",
    upgradeDesc:
      "Unlock unlimited custom schedules, custom demo media & guided timers, all advanced routines, discreet privacy orb, smart idle reset, and full analytics export.",
    buyNow: "Buy License (CN¥68)",
    activatePrompt: (device) => `Activate on ${device}`,
    emailOptionalPlaceholder: "Email (optional)",
    keyPlaceholder: "Paste License Key",
    activating: "Verifying…",
    activateBtn: "Activate",
    activatedMsg: "DeskPulse Pro activated on this device.",
    deactivatedMsg: "Device deactivated. 1 license slot freed.",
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
    themeLabel: "Appearance",
    themeSystem: "System",
    themeLight: "Light",
    themeDark: "Dark",
    animStyleLabel: "Default Motion Engine",
    animSvgOption: "Kinematic Vector SVG",
    animGifOption: "3D Character Loop",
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
    advancedEndpoints: "Service & Update Endpoints",
    checkoutUrlLabel: "Checkout URL",
    apiEnvLabel: "Environment",
    envLive: "Live",
    envTest: "Sandbox",
    productIdLabel: "Product ID",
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
    freeTrialBtn: (n) => `Try Free (${n})`,
    trialStartedNotice: (n) => `Pro trial active (${n} left)`,
    switchedFreeNotice: "Trials used — switched to core mode",
    privacyProNotice: "Discreet mode requires Pro",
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
  return locale === "en" ? EN_DICT : ZH_DICT;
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
    en: {
      title: "20-20-20 Eye Rest",
      subtitle: "Look 6m+ away and blink softly for 20s",
    },
  },
  "builtin-hydration": {
    "zh-CN": {
      title: "饮水补给",
      subtitle: "小口慢饮温水，保持水分平衡",
    },
    en: {
      title: "Hydration",
      subtitle: "Sip water steadily to stay hydrated",
    },
  },
  "builtin-cervical": {
    "zh-CN": {
      title: "颈椎复位",
      subtitle: "水平收下巴与静力抗阻，减轻探颈负荷",
    },
    en: {
      title: "Cervical Reset",
      subtitle: "Chin tucks and gentle isometrics for neck alignment",
    },
  },
  "builtin-kegel": {
    "zh-CN": {
      title: "凯格尔训练",
      subtitle: "坐姿节律收放，激活盆底核心肌群",
    },
    en: {
      title: "Pelvic Floor Rhythm",
      subtitle: "Seated cadence to strengthen pelvic core support",
    },
  },
  "builtin-calf-raise": {
    "zh-CN": {
      title: "比目鱼肌提踵",
      subtitle: "规律抬放脚跟，促进下肢静脉回流",
    },
    en: {
      title: "Soleus Calf Raise",
      subtitle: "Controlled heel lifts to boost venous return",
    },
  },
  "builtin-standing": {
    "zh-CN": {
      title: "腰椎减压",
      subtitle: "起身托腰后展与收臀，释放椎间盘压力",
    },
    en: {
      title: "Lumbar Decompress",
      subtitle: "Standing lumbar extension and glute activation",
    },
  },
  "builtin-wrist": {
    "zh-CN": {
      title: "腕指舒缓",
      subtitle: "伸屈腕与肌腱滑动，缓解键鼠腕管紧绷",
    },
    en: {
      title: "Wrist & Tendon Glide",
      subtitle: "Carpal stretch and finger tendon glides",
    },
  },
  "builtin-upper-back": {
    "zh-CN": {
      title: "肩背展开",
      subtitle: "W 字外旋夹肩胛，改善圆肩内扣",
    },
    en: {
      title: "Thoracic W-Open",
      subtitle: "Scapular retraction to counter rounded shoulders",
    },
  },
  "builtin-breathing": {
    "zh-CN": {
      title: "生理叹息",
      subtitle: "双吸一长呼，45 秒平复心率与盯屏屏气",
    },
    en: {
      title: "Physiological Sigh",
      subtitle: "Double inhale and long exhale to calm heart rate",
    },
  },
  "builtin-micro-check": {
    "zh-CN": {
      title: "润眼松颌",
      subtitle: "完全闭眼润泽泪膜，松开后槽牙与双肩",
    },
    en: {
      title: "Blink & Jaw Release",
      subtitle: "Full blink squeeze and unclench jaw & shoulders",
    },
  },
  "builtin-chair-squat": {
    "zh-CN": {
      title: "餐后椅式起坐",
      subtitle: "激活臀腿大肌群代谢糖原，平抑餐后困倦",
    },
    en: {
      title: "Chair Sit-to-Stand",
      subtitle: "Engage quads and glutes to clear post-meal glucose",
    },
  },
  "builtin-hip-flexor": {
    "zh-CN": {
      title: "髂腰肌松解",
      subtitle: "伸展缩短髋前侧，解除骨盆前倾腰椎拉力",
    },
    en: {
      title: "Hip Flexor Release",
      subtitle: "Lengthen shortened anterior hips to unload the lumbar spine",
    },
  },
  "builtin-thoracic-rotation": {
    "zh-CN": {
      title: "胸椎旋转开胸",
      subtitle: "固定骨盆向侧后旋转胸廓，减少颈腰代偿",
    },
    en: {
      title: "Thoracic Rotation",
      subtitle: "Rotate upper spine with pelvis anchored to restore mobility",
    },
  },
  "builtin-ankle-pump": {
    "zh-CN": {
      title: "桌下踝泵滑动",
      subtitle: "勾绷踝泵与坐骨神经滑动，预防下肢淤胀麻木",
    },
    en: {
      title: "Ankle Pump & Glide",
      subtitle: "Under-desk ankle pumps and sciatic glides for leg flow",
    },
  },
  "preset-sit-stand-desk": {
    "zh-CN": {
      title: "升降桌交替",
      subtitle: "已坐满 45 分钟，切换站立姿态 15 分钟",
    },
    en: {
      title: "Sit-Stand Alternation",
      subtitle: "45m seated — raise desk for 15m standing work",
    },
  },
  "preset-post-lunch-glucose": {
    "zh-CN": {
      title: "餐后控糖起坐",
      subtitle: "餐后 10 次椅式起坐，激活臀腿平抑血糖困倦",
    },
    en: {
      title: "Post-Meal Sit-to-Stand",
      subtitle: "10 controlled chair squats after lunch to curb afternoon fog",
    },
  },
  "preset-posture-legs": {
    "zh-CN": {
      title: "坐姿归正",
      subtitle: "放下二郎腿，双脚平踩地面，坐骨坐稳椅面",
    },
    en: {
      title: "Posture Alignment",
      subtitle: "Uncross legs, plant feet flat, and align pelvis",
    },
  },
  "preset-walk-restroom": {
    "zh-CN": {
      title: "离座走动",
      subtitle: "离开工位接水或去洗手间，活动下肢循环",
    },
    en: {
      title: "Step Away Break",
      subtitle: "Leave the desk briefly for water and circulation",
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
    return locale === "en"
      ? `Every ${trigger.every_minutes}m`
      : `每 ${trigger.every_minutes} 分钟`;
  }
  if (trigger.type === "fixed_time") {
    return trigger.times.join(", ");
  }
  return locale === "en"
    ? `Once · ${trigger.duration_minutes}m`
    : `单次 ${trigger.duration_minutes} 分钟`;
}

export function formatDurationCompact(
  totalSecs: number,
  locale: AppLocale
): string {
  if (totalSecs <= 0) return locale === "en" ? "0m" : "0 分钟";
  if (totalSecs < 60) return `${totalSecs}s`;
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  if (mins < 60) {
    if (locale === "en") return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
    return secs > 0 ? `${mins}分${secs}秒` : `${mins} 分钟`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return locale === "en" ? `${hrs}h ${remMins}m` : `${hrs}小时${remMins}分`;
}

export function getModuleShortName(kind: TaskKind, locale: AppLocale): string {
  const zh: Record<TaskKind, string> = {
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
  };
  const en: Record<TaskKind, string> = {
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
  };
  return locale === "en" ? en[kind] : zh[kind];
}
