# 轻刻 DeskPulse 官方网站 (`website/`)

纯静态、零构建依赖的产品官网（支持简体中文、繁体中文、英语、日语、韩语、俄语 6 种语言自动匹配系统环境与一键切换，未匹配语言默认回退简体中文，采用与桌面客户端一致的 **Warm Stone Light** 设计系统）。

## 1. 目录结构

- `index.html` — 产品首页（核心特性、5 视图高清实机界面切换、13 项微运动矩阵、macOS Universal & Windows x64 直链下载、GPL-3.0 免费开源与本地隐私说明、FAQ）
- `terms.html` — 服务条款、GNU GPL v3.0 开源许可说明与运动健康免责声明（6 语完整版本）
- `privacy.html` — 隐私政策（明确 100% 本地数据存储、零账号、零硬件指纹采集与零权限锁屏/空闲检测边界，6 语完整版本）
- `styles.css` / `site.js` — 共享样式与 6 语切换/截图切换脚本
- `assets/` — 品牌矢量图标与高清实机界面截图

## 2. 本地预览与自动部署

### 本地预览
```bash
python3 -m http.server 4173 --directory website
# 访问 http://localhost:4173 （可通过 ?lang=zh / zh-TW / en / ja / ko / ru 预览对应语言）
```

### GitHub Actions 自动部署至 1Panel 服务器
工作流文件：`.github/workflows/deploy-website.yml`
- **触发时机**：`main` 分支上 `website/**` 发生变更推送时自动触发，或前往 GitHub Actions 页面点击 **Run workflow** 手动触发。
- **目标路径**：`/opt/1panel/www/sites/deskpulse.maxmeng.top/index`（自动保留 1Panel 的 `.user.ini`、`.htaccess` 与 `.well-known` 证书校验目录，并自动修正静态文件可读权限）。
- **需在 GitHub 仓库配置的 Secrets**（`Settings → Secrets and variables → Actions`）：
  - `DEPLOY_SSH_HOST`：目标服务器 IP 或主机名
  - `DEPLOY_SSH_USER`：SSH 登录用户名
  - `DEPLOY_SSH_PASS`：SSH 登录密码
  - `DEPLOY_SSH_PORT`：（可选）SSH 端口，不配置则默认使用 `22`
