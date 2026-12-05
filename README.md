# 轻刻 DeskPulse

面向长期久坐电脑前办公人群的轻量级健康提醒与引导式微运动桌面助手（支持 **macOS 11+** 与 **Windows 10/11**）。

## 核心特性

- **超小安装包与低内存占用**：基于 `Tauri v2 (Rust) + React 19 + TypeScript + Tailwind CSS` 构建，无捆绑 Chromium 内核，关闭主面板后自动销毁 WebView 释放内存，仅保留轻量级 Rust 守护进程与菜单栏/托盘倒计时。
- **双端无焦点灵动弹窗（No-Activate HUD）**：到点滑出时自动定位到当前鼠标所在屏幕，置顶展示但**绝不抢占当前打字焦点**。
- **内置科学微运动跟练器 + 工位防窥皮肤**：
  - **凯格尔盆底肌训练**：含新手入门、标准耐力、快缩爆发、自定义节奏 4 种模式 + 发力解剖说明 + **工位防窥隐私呼吸光圈**。
  - **提踵比目鱼肌激活**：含坐姿桌下提踵与站姿提踵节拍引导。
  - **20-20-20 护眼远眺**：20 秒远景放松与 45 秒眼球环视温养，支持听觉泛音盲跟。
  - **起身站立 & 颈肩复位**、**科学饮水打卡**，以及**高自由度自定义提醒**（间隔循环 / 每日定点多时刻 / 单次倒计时）。
- **智能免打扰感知**：零权限检测系统键鼠空闲自动重置久坐计时（避免离开工位回来刚坐下就弹窗）、全屏演示/游戏自动推迟。
- **极简买断制商业闭环（Mole 同款 Dodo Payments）**：无需自建服务器与账号密码体系，客户端直接对接 Dodo Payments 公开许可证接口（`activate` / `validate` / `deactivate`），支持 **¥68 终身买断（最多 3 台设备）**、本机硬件指纹离线验签与自助解绑换机。

## 本地开发与构建

```bash
# 安装前端依赖
pnpm install

# 启动桌面端实时开发调试模式
export PATH="$HOME/.cargo/bin:$PATH"
pnpm tauri dev

# 运行 Rust 核心单元测试
cd src-tauri && cargo test --lib

# 构建生产环境安装包 (.dmg / .exe)
pnpm tauri build
```

## 上线接入 Dodo Payments 步骤

1. 注册并登录 `https://dodopayments.com`（选择 **Individual 个人开发者** 完成实名认证）。
2. 创建一次性付费商品（如定价 `¥68`），开启 **License Key Entitlement**，设置 `Activation Limit = 3`、`Expires = Never`。
3. 将生成的购买链接填入 `src-tauri/src/models.rs` 中 `AppSettings::default()` 的 `dodo_checkout_url`（也可直接在软件「偏好与授权」底部面板修改验证）。
