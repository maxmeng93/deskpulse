# Changelog

轻刻 DeskPulse 版本更新记录。

## [0.2.0] - 2026-12-18

- 全面免费开源：移除所有功能限制与激活步骤，安装即享不限数量的定时提醒、每日目标、全屏休息遮罩、隐私圆点及数据导出功能。
- 新增多语言支持：现已支持简体中文、繁体中文、英语、日语、韩语、俄语共 6 种语言，首次打开自动匹配电脑系统语言，也可在侧边栏或设置中随时切换。
- 纯净本地隐私体验：所有运动与饮水记录仅保存在本机，无需注册账号，不收集任何个人数据。
- 产品官网同步升级多语言界面，并提供更清晰的下载与首次安装指引。

EN:
- Now 100% free and open-source: all features—unlimited reminders, daily goals, fullscreen break overlay, discreet orb, and data export—are unlocked out of the box with no activation required.
- Added 6-language support: Simplified Chinese, Traditional Chinese, English, Japanese, Korean, and Russian, automatically matching your system language on first launch.
- Local-only privacy: all workout and hydration records stay strictly on your device with no account required.
- Updated the official website with 6-language support and clearer download and setup guides.

## [0.1.19] - 2026-12-17

- 修复在提醒弹窗跟练中途切换桌面或全屏应用时，运动进度被意外重置的问题。
- 优化窗口被遮挡或切换桌面时的倒计时与节拍提示音连续性，不再出现卡顿或停顿。
- 多显示器连接时，展开或收起右上角提醒卡片将始终固定在当前屏幕上，不再跨屏跳动。

EN:
- Fixed guided workout progress resetting when switching desktops or fullscreen apps mid-session.
- Kept countdown timers and audio cues smooth and uninterrupted when switching windows or spaces.
- Kept the corner reminder popup anchored to its current display on multi-monitor setups when expanding or collapsing.

## [0.1.18] - 2026-12-14

- 修复 Windows 电脑锁屏期间仍可能弹出定时提醒或播放提示音的问题。
- 锁屏期间自动暂停倒计时，长时间离开电脑回到工位后自动重新开始新一轮计时。

EN:
- Fixed scheduled reminder popups and sounds firing while a Windows PC is locked.
- Automatically pauses timers during brief screen locks and resets to a fresh cycle after extended time away.

## [0.1.17] - 2026-12-13

- 优化「离开电脑自动重置计时」识别逻辑：窗口化看视频或参加在线会议期间（即使未操作键鼠）也能准时弹出护眼与久坐提醒，真正离开座位后仍会自动重置。
- 修复 Windows 下普通最大化窗口有时被误判为全屏状态的问题，仅在全屏看视频、演示文稿或全屏游戏时自动免打扰顺延。
- 提升 Windows 后台常驻稳定性并降低内存占用。

EN:
- Smarter idle detection: reminders now fire on time while watching windowed videos or attending online meetings hands-free, while still resetting when you step away from your desk.
- Improved Fullscreen Do-Not-Disturb on Windows so regular maximized windows no longer suppress reminders—only true fullscreen videos, slideshows, and games do.
- Improved background reliability and reduced memory usage on Windows.

## [0.1.16] - 2026-12-12

- 修复 Windows 下弹出定时提醒后，偶尔无法从系统托盘或桌面图标重新打开主界面的问题。
- 加快 Windows 版启动速度，减少打开主界面时的等待感。
- 修复 Windows 安装与卸载向导的图标显示，并完善官网首次安装放行说明。

EN:
- Fixed an issue on Windows where the main window could fail to reopen from the system tray or desktop shortcut after a reminder popup appeared.
- Faster startup and smoother window opening on Windows.
- Fixed installer and uninstaller icons on Windows and added clearer first-install guides on the website.

## [0.1.13] - 2026-12-10

- 修复部分场景下提醒弹窗与跟练节拍没有提示音的问题，后台与全屏应用上方均可准时发声。
- 右上角提醒卡与全屏休息页面实时同步音量与静音开关，取消静音时提供轻柔的音量试听反馈。

EN:
- Fixed missing notification sounds and guided workout audio cues when running in the background or over fullscreen apps.
- Synced volume and mute controls across the corner reminder popup and fullscreen break screen, with gentle audio feedback when unmuting.

## [0.1.12] - 2026-12-09

- 新增「每日目标」功能：支持按每日总量（如每天喝水 2000 毫升、深蹲 30 次）或按打卡次数设定目标，达标后可自动停止当天提醒并在次日零点恢复。
- 概览页与提醒弹窗支持一键快捷记录进度，打卡后可自动顺延下一轮提醒时间。
- 支持应用内检查更新时直接查看新版本更新内容。

EN:
- Added Daily Goals: set daily total targets (e.g. 2000 ml water, 30 squats) or session check-in goals, with optional auto-pause once met and automatic reset at midnight.
- Added quick progress logging buttons in Overview and reminder popups, with optional timer reset after manual check-ins.
- Added version release notes preview directly inside the in-app updater.

## [0.1.11] - 2026-12-09

- 动作库与提醒规则按 6 大身体部位重新整理（眼与颌、颈肩背、手腕指、腰与髋、腿与活力、核心呼吸），新增办公室「坐姿隐蔽」筛选与 4 套一键配置方案。
- 概览页新增「现在哪里累 · 即时自救」快捷入口与全身部位照顾进度概览。
- 全新改版产品官网界面与实机预览。

EN:
- Reorganized exercises and rules into 6 body zones (Eyes & Jaw, Neck & Back, Wrists & Hands, Waist & Hips, Legs & Energy, Core & Breathing), plus a "Seated & Discreet" office filter and 4 one-click presets.
- Added an instant relief quick-start panel and full-body care coverage overview on the Overview tab.
- Redesigned the official website with interactive product previews.

## [0.1.10] - 2026-12-08

- 默认开启「全屏免打扰」：全屏看视频、玩游戏或放映演示文稿时自动顺延弹窗不打断，也可在系统托盘、概览页或设置页随时开关。

EN:
- Enabled Fullscreen Do-Not-Disturb by default to quietly defer popups during fullscreen videos, games, and presentations, with quick toggles in the tray menu, Overview, and Settings.
