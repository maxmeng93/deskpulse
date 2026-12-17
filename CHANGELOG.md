# Changelog

All notable changes to DeskPulse (轻刻) are documented in this file.

## [0.1.19] - 2026-12-17

- 修复提醒弹窗开始跟练后切换桌面空间（macOS 触控板横滑切换 Space / 全屏视图 / 调度中心，以及 Windows 虚拟桌面切换 / 窗口遮挡恢复）时运动进度被重置回未开始状态的问题：新增弹窗会话身份守卫，同一 `session_id` 触发 `visibilitychange` 时完整保留进行中的训练进度、动作要领抽屉、模式选择与展开尺寸。
- 优化切屏动画与窗口遮挡期间的倒计时连续性，并加固多屏缩放定位：在 `requestAnimationFrame` 之外增加 `200ms` 定时器兜底，避免 WebView 挂起帧回调导致计时与节拍提示音停顿；已打开的悬浮卡在展开或收起时固定在当前所在显示器，不再跨屏跳动。

EN:
- Fixed active guided workouts in the reminder popup resetting back to the unstarted prompt state when switching Desktop Spaces, Full Screen views, or virtual desktops (macOS trackpad Space swipes / Mission Control and Windows virtual desktop / occlusion transitions): added popup session identity guarding so `visibilitychange` events for an already-active `session_id` preserve workout progress, open form-guide drawers, selected modes, and expanded window dimensions.
- Kept countdowns and audio phase cues continuous across Space transitions and multi-monitor setups: added a `200ms` fallback heartbeat alongside `requestAnimationFrame` so WebView frame-callback throttling never stalls workout timers, and anchored HUD expand/collapse resizing to the window's current monitor.

## [0.1.18] - 2026-12-14

- 修复 Windows 10/11 点击「电源 → 锁定」（及 `Win + L`）后锁屏期间仍会触发定时提醒弹窗与提示音的问题：新增会话锁屏与显示器电源状态监听（`WTSRegisterSessionNotification` / `GUID_CONSOLE_DISPLAY_STATE`）、`WTSSessionInfoEx` 会话状态同步查询、`LockApp.exe` / `LogonUI.exe` / `.scr` 前台锁屏进程识别及输入桌面名称校验。
- 加固锁屏临界竞态与计时冻结机制：在提醒窗口展示与提示音播放入口增加二次锁屏拦截并自动回退重排，锁屏期间冻结循环倒计时并在离开满阈值后自动重置完整周期。

EN:
- Fixed scheduled reminder popups and notification sounds still firing while locked on Windows 10/11 (via Start -> Power -> Lock or `Win + L`): combined WTS session & console display power event notifications (`WTSRegisterSessionNotification` / `GUID_CONSOLE_DISPLAY_STATE`), synchronous `WTSSessionInfoEx` queries, foreground `LockApp.exe` / `LogonUI.exe` / `.scr` detection, and active input desktop verification.
- Hardened lock-boundary race protection and timer freezing: added secondary lock guards right before window presentation and audio playback with automatic re-queue recovery, keeping interval timers frozen during brief locks and resetting them cleanly after long locks.

## [0.1.17] - 2026-12-13

- 修复非全屏观看视频或在线会议时超过 5 分钟未操作键鼠误触发「离开电脑自动重置计时」的问题：新增系统媒体常亮锁检测（Windows `ES_DISPLAY_REQUIRED` / macOS `PreventUserIdleDisplaySleep`），非全屏看剧与开会期间准点弹出护眼与久坐提醒，暂停播放离开工位后依然正常自动重置。
- 修复 Windows「全屏免打扰」在任务栏自动隐藏、无任务栏副屏或 Windows 11 系统壳层焦点下误判常规最大化窗口的问题，仅在真正的无标题栏全屏视频、演示放映或全屏游戏时免打扰顺延。
- 提升 Windows 托盘后台定时可靠性并降低常驻内存：悬浮提醒关闭后及时回收 WebView2 实例并接入异常销毁与超时未响应自愈机制，豁免 Windows 11 `EcoQoS` 后台定时器节流，托盘提示改为异步分钟级刷新并引入 `QueryUnbiasedInterruptTime` 精确区分真实睡眠与线程抖动。

EN:
- Fixed hands-free windowed video playback and online meetings (>= 5 min without keyboard/mouse input) falsely triggering Smart Idle Reset: detected OS media display wake assertions (Windows `ES_DISPLAY_REQUIRED` / macOS `PreventUserIdleDisplaySleep`) so reminders fire on time during non-fullscreen viewing while still resetting when away from the desk.
- Fixed Windows Fullscreen DND misclassifying maximized desktop windows (on auto-hidden taskbars or secondary monitors) and Windows 11 XAML shell surfaces, restricting deferral strictly to true fullscreen video, slideshows, and games.
- Improved Windows background tray timer reliability and lowered idle RAM: closed dismissed HUD WebView2 instances with session-bound crash/timeout self-healing, opted out of Windows 11 `EcoQoS` timer throttling, decoupled non-blocking minute-level tray tooltip updates, and used `QueryUnbiasedInterruptTime` to distinguish real OS sleep from transient thread stalls.

## [0.1.16] - 2026-12-12

- 修复 Windows 定时提醒弹窗触发后主窗口无法从系统托盘或桌面图标重新打开的问题：统一全部窗口的 WebView2 浏览器参数，通过独立工作队列串行化窗口创建，并完善最小化窗口还原与托盘左键唤醒。
- 优化 Windows 冷启动速度与首屏体验：主窗口延后至应用状态就绪后构建并预设暖石底色（`#F5F5F2`），改用进程内注册表接口（`RegGetValueW`）读取设备标识、跳过本地 IPC 代理探测并将低优资源清理延后执行，前端同步增加并行预取与骨架屏过渡。
- 修复 Windows NSIS 安装包与卸载程序显示默认图标的问题，规范化 `.ico` 多尺寸位图编码并支持中英双语安装向导。
- 官网更新：新增 macOS Gatekeeper 与 Windows SmartScreen 首次安装放行指引，优化移动端顶部导航栏排版，并按访问者当前系统自动高亮对应下载按钮。

EN:
- Fixed the main window failing to reopen on Windows after a scheduled reminder popup fired: unified WebView2 browser arguments across all windows, serialized window creation on a dedicated worker queue, and improved minimized window restoration and tray click handling.
- Improved Windows cold-start speed and first-paint polish: created the main window after registering application state with a native Warm Stone (`#F5F5F2`) background, replaced subprocess `reg.exe` fingerprint lookup with in-process `RegGetValueW`, bypassed local IPC proxy probing, and added parallel frontend prefetching with a skeleton state.
- Fixed the Windows NSIS installer and uninstaller using the default NSIS icon, normalized multi-size Win32 DIB `.ico` frames, and enabled bilingual installer UI.
- Website updates: added macOS Gatekeeper and Windows SmartScreen first-install guides, refined the mobile sticky header layout, and dynamically highlighted download buttons for the visitor's detected OS.

## [0.1.15] - 2026-12-12

- 正式版移除「服务与更新源配置」面板，购买页面、授权服务（`api.maxmeng.top`）与更新源固定为官方地址，自定义地址仅在开发构建中生效。
- 官网购买弹窗：扫码支付改为在付款备注中填写邮箱接收激活码，邮箱输入框仅在银行卡支付时显示，并更新收款二维码。

EN:
- Removed the Service & Update Source panel from release builds; purchase page, license API (`api.maxmeng.top`) and update source are pinned to official endpoints, with custom endpoints honored only in development builds.
- Website purchase modal: QR payments now ask for your email in the payment note, the email field appears only for card checkout, and the payment QR code is updated.

## [0.1.14] - 2026-12-12

- 许可证授权迁移至自建统一授权服务：激活、校验与解绑改为对接 `api.maxmeng.top`，按项目标识隔离并上报加盐设备指纹摘要，每枚许可证最多 3 台设备；旧版 Dodo Payments 配置自动迁移。
- 「购买 Pro」改为跳转官网扫码购买弹窗；偏好设置高级面板精简为「购买页面 URL」与「授权服务 API 地址」。
- 官网修复卡支付返回页面后按钮停留在加载状态的问题。

EN:
- Migrated licensing to the self-hosted license service (`api.maxmeng.top`) with project-scoped activation, salted device fingerprint digests and a 3-device limit; legacy Dodo Payments settings migrate automatically.
- "Buy Pro" now opens the website purchase modal; advanced settings simplified to Purchase Page URL and License API Base URL.
- Fixed the website card payment button staying busy after navigating back.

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
