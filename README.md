# 轻刻 DeskPulse

**简体中文** | [English](./README.en.md)

面向长期伏案办公人群的**免费开源**久坐健康提醒与引导式微运动桌面助手（支持 **macOS 11+** 与 **Windows 10/11**，遵循 **GPL-3.0** 协议）。

- **官方网站**：https://deskpulse.maxmeng.top
- **开源仓库**：https://github.com/maxmeng93/deskpulse
- **安装包下载**：[GitHub Releases](https://github.com/maxmeng93/deskpulse/releases) · [macOS Universal (.dmg)](https://r2.maxmeng.top/deskpulse/download/DeskPulse-macOS.dmg) · [Windows 10/11 (.exe)](https://r2.maxmeng.top/deskpulse/download/DeskPulse-Windows-Setup.exe)

![轻刻 DeskPulse 训练库预览](./website/assets/screenshots/studio.png)

## 核心特性

- **超小体积与极低内存占用**：基于 `Tauri v2 (Rust) + React 19 + TypeScript + Tailwind CSS v4` 构建，不捆绑 Chromium 内核。关闭主面板后自动销毁 WebView 释放内存，仅保留轻量 Rust 后台调度守护进程与菜单栏/托盘倒计时。
- **双端无焦点角落提醒（No-Activate HUD）**：到点滑出时自动定位至当前鼠标所在显示器，置顶展示但**绝不抢占键盘输入焦点**；同时支持全屏沉浸休息遮罩模式。
- **6 大身体部位 · 13 项科学微运动矢量跟练 + 工位防窥光圈**：
  - **颈肩背**：颈椎麦肯基收下巴与四向静力抗阻、肩背 W 字展开、坐姿胸椎旋转开胸；
  - **眼与颌**：20-20-20 远眺护眼与 45 秒眼球环视、润眼松颌微放松（支持合成泛音听觉盲跟）；
  - **手腕指**：伸屈腕与手指肌腱滑动；
  - **腰与髋**：起身腰椎后伸减压、髂腰肌弓步松解；
  - **下肢与代谢**：坐/站姿比目鱼肌提踵、桌下踝泵与坐骨神经滑动、餐后椅式控糖起坐；
  - **核心与呼吸**：凯格尔盆底肌节律训练（支持自定义收缩/保持/放松秒数）、生理叹息平复心率；
  - **开放工位防窥模式**：一键将解剖动作演示切换为极简抽象呼吸节律光圈。
- **高自由度规则与自定义媒体跟练**：支持循环间隔、每日多时刻定点、单次倒计时三种触发器，支持每日总量配额（如饮水 2000 ml）或分段打卡达标自动停提醒，并可为自定义规则导入本地图片、GIF 或视频配置多步计时跟练。
- **零权限智能免打扰感知**：无需辅助功能（Accessibility）或键盘监听权限，自动感知系统锁屏暂停、离开工位空闲自动重置计时、全屏观影/游戏/投屏演示自动静默（同时识别免手操作窗口观影/会议不误重置计时）。
- **100% 本地优先与零遥测**：无需注册账号，无付费墙或设备限制，不采集硬件指纹，所有配置、媒体与打卡历史（含六维身体均衡雷达图、16 周热力图及 CSV/JSON 导出）完全存储于本机。
- **6 种语言原生支持**：内置**简体中文（`zh-CN`）、繁体中文（`zh-TW`）、英语（`en`）、日语（`ja`）、韩语（`ko`）、俄语（`ru`）**全量界面、动作指引、系统托盘菜单与 Windows 安装引导；首次运行自动匹配系统环境语言（未匹配时默认回退简体中文）。

## 本地开发与构建

### 环境要求
- **Node.js** 20+ 与 **pnpm** 9+
- **Rust** stable 工具链（`rustup`）
- 平台系统依赖遵循 [Tauri v2 官方前置指南](https://v2.tauri.app/start/prerequisites/)

### 常用命令

```bash
# 1. 安装前端依赖
pnpm install

# 2. 启动桌面端实时开发调试模式
pnpm tauri dev

# 3. 前端类型检查与生产构建
pnpm build

# 4. 运行 Rust 核心单元测试
cargo test --manifest-path src-tauri/Cargo.toml

# 5. 构建生产环境安装包 (.dmg / .exe)
pnpm tauri build
```

## 项目结构

- `src/` — React 19 前端多窗口视图（`Dashboard` 主面板、`HudPopup` 无焦点角落悬浮窗、`Overlay` 全屏休息遮罩）、定制矢量运动 SVG 动画与 6 语词典/动作模板
- `src-tauri/` — Rust 核心守护进程（高精度调度器、macOS/Windows 原生锁屏与全屏/空闲/系统语言检测、合成 WAV 音频引擎、原子 JSON 存储与安全本地媒体协议 `dpmedia://`）
- `website/` — 纯静态 6 语产品官网（简中 / 繁中 / 英 / 日 / 韩 / 俄）

## 开源协议

本项目基于 [GNU General Public License v3.0 (GPL-3.0)](./LICENSE) 免费开源。

## 友情链接

- [LINUX DO](https://linux.do/)
- [MAX MENG](https://www.maxmeng.top/)