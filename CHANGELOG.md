# Changelog

All notable changes to DeskPulse (轻刻) are documented in this file.

## [0.1.13] - 2026-12-10

- 修复提醒弹窗与跟练节拍无声问题：新增系统原生音频合成与播放引擎（macOS `NSSound` / Windows `PlaySoundW`），摆脱无焦点悬浮窗 WebView 自动播放拦截与跨 IPC 手势失效限制，后台菜单栏守护与全屏空间上方均可准时发声。
- 音量与静音体验优化：右上角悬浮卡与全屏休息遮罩实时同步全局音量及静音设置，悬浮卡内取消静音即时播放轻柔反馈音。

EN:
- Fixed silent reminder popups and guided workout phase cues via a native OS audio synthesizer (macOS `NSSound` / Windows `PlaySoundW`), bypassing unfocused WebView autoplay blocks.
- Synchronized global mute and volume settings across the corner HUD and fullscreen break overlay, with instant audio feedback when unmuting in the HUD.

## [0.1.12] - 2026-12-09

- 新增「每日目标与停止策略」（全员免费开放）：支持「累计总量」（如每日饮水 2000 ml、深蹲 30 个）与「分段打卡」（按间隔不限次数持续提醒，或完成指定次数达标）两种通用目标模式，达标后可自动暂停当日提醒并于次日 00:00 自动恢复。
- 概览页与右上角悬浮卡升级：支持最多 3 档快捷步进打卡、分段胶囊进度条，以及主动记录后自动顺延下一轮循环计时。
- 量纲账本隔离与交互细节修复：同一动作配置不同单位（如组数与次数、毫升与杯数）时独立记账互不干扰；修复带目标悬浮卡首次弹出高度裁切问题，并支持自动同步每次发版更新说明。

EN:
- Free Daily Goal & Stop Policy for all recurring rules: choose Total Quota (e.g. 2000 ml water, 30 reps) or Paced Check-ins (all-day cadence or capped daily sessions), with optional stop-when-met and automatic 00:00 next-day rollover.
- Multi-step quick logging, segmented progress capsules, and optional interval timer reset on manual check-in across Overview and HUD.
- Unit-isolated progress ledgers across shared task types, accurate initial HUD height for goal strips, and dynamic per-version release notes.

## [0.1.11] - 2026-12-09

- 训练库与规则页重构为 6 大身体部位分类（眼与颌、颈肩背、手腕指、腰与髋、腿与活力、核心呼吸），新增开放工位「坐姿隐蔽」筛选、4 套按痛点一键配方案及每小时提醒密度指示。
- 概览页新增「现在哪里累 · 即时自救」部位速启面板与全身照顾覆盖度。
- 新增应用从后台切回前台时的节流静默检查更新机制，并全新改版产品官网叙事与实机界面预览。

## [0.1.10] - 2026-12-08

- 默认开启「全屏免打扰」（观看全屏视频、游戏或演示文稿时自动静默顺延弹窗），并在系统托盘、概览页与设置页提供快捷开关。
