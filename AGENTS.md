# AGENTS.md — 轻刻 DeskPulse 协作与发版规范

## 1. 版本升级与发布审批铁律（必须严格遵守）

- **未经用户明确同意，严禁升级或修改版本号**：不得擅自修改 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 中的 `version` 字段。
- **未经用户明确同意，严禁执行发布操作**：
  - 禁止创建或推送发版 Git Tag（如 `v*`）及触发 GitHub Actions / Releases 发布流程；
  - 禁止运行 `pnpm release:r2` 或 `node scripts/publish-r2.mjs` 上传产物或更新远程 `latest.json` 清单；
  - 禁止在未获用户确认前自行执行“升版 + 构建 + 发布”连带操作。
- **正式发布统一通过 Git Tag 触发 GitHub Actions 双端自动构建**：
  - 获用户明确同意发布新版后，标准发版流程固定为：**同步更新三处 `version`（及官网版本号展示）与面向普通用户的 `CHANGELOG.md` 本次版本更新说明，并通过测试校验 → 提交并推送至 `main` → 创建并推送 `v<version>` Git Tag（`git tag v<version> && git push origin v<version>`）**；
  - 统一由 `.github/workflows/release.yml` 自动并行构建 **macOS Universal（`darwin-aarch64` + `darwin-x86_64`）** 与 **Windows（`windows-x86_64`）** 安装包及签名热更新包，并汇总发布至 GitHub Releases 与 Cloudflare R2；
  - **禁止再使用本地单机运行 `pnpm release:r2` 直接发版**，以免单机单架构覆盖线上三架构 `latest.json` 清单。
- **本地打包与正式发布分离**：当用户仅要求“打包”或本地实机验证时，保持当前版本号不变，仅在本地执行构建（必要时同步至 `/Applications/DeskPulse.app`），绝不推送 `v*` Tag 或触碰远程更新源。

## 2. 设计、视觉与文案约束

- **单一浅色主题**：全应用固定采用浅色暖石设计系统（Warm Stone Light：`#F5F5F2` / `#FFFFFF` / `#EFEFE9` / `#1E5B49`），不提供深色模式或深色舞台容器。
- **零 Emoji 与纯矢量 SVG**：前端、后端及系统托盘菜单严禁出现 Emoji，亦不内置 GIF 动图；所有图标与动作演示统一使用定制矢量 SVG（`src/components/icons/DeskPulseIcons.tsx` 与 `src/components/animations/`）。
- **克制精准的多语言支持（6 语）**：所有文案需简练准确，不写重复解释或注释性提示语，首次启动自动检测系统语言环境匹配（未匹配时默认回退 `zh-CN`），并同步维护 `zh-CN`（简体中文）、`zh-TW`（繁体中文）、`en`（英语）、`ja`（日语）、`ko`（韩语）、`ru`（俄语）（`src/i18n/`、`src/lib/builtinTemplates.ts`、`src/lib/templates/`、`src-tauri/src/models.rs`、`src-tauri/src/tray.rs` 及 `website/`）。
- **面向普通用户的更新日志（去技术化）**：每次发版编写 `CHANGELOG.md` 时，必须站在普通用户视角，用通俗直白的语言说明新增了什么功能、修复了什么问题、体验有哪些优化，让用户一眼看懂这一版改了什么；**严禁堆砌底层技术细节、系统 API 名称、框架/协议术语或代码函数与字段名**（`CHANGELOG.md` 内容会直接展示在应用内更新弹窗与 GitHub Releases 页面）。

## 3. 安全与质量红线

- **开源纯粹性与密钥安全**：全应用基于 `GPL-3.0` 免费开源，严禁引入付费墙、硬件指纹采集或用户行为遥测；严禁提交或泄露 `.env.local` 与 `~/.tauri/deskpulse.key`。
- **构建前校验**：变更代码后需确保 `pnpm build`（`tsc --noEmit && vite build`）与 `cargo test --manifest-path src-tauri/Cargo.toml` 全部通过。
