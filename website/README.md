# 轻刻 DeskPulse 官方网站 (`website/`)

纯静态、零构建依赖的产品官网与支付渠道合规协议站点（中英双语自动识别与一键切换，采用与客户端一致的 **Warm Stone Light** 设计系统）。

## 1. 目录结构

- `index.html` — 产品首页（核心特性、5 视图高清实机界面切换、13 项微运动矩阵、macOS Universal & Windows x64 直链下载、CN¥68 买断定价、即时数字交付流程、FAQ）
- `terms.html` — 服务条款与最终用户软件许可协议（Terms of Service & EULA，含 Dodo Payments MoR 声明与运动健康免责声明）
- `privacy.html` — 隐私政策（Privacy Policy，明确 100% 本地数据存储、零权限锁屏/空闲检测与支付信息边界）
- `refund.html` — 退款政策与产品交付说明（Refund, Cancellation & Delivery Policy，明确非订阅一次性买断、License Key 即时交付与 14 天全额原路退款机制）
- `styles.css` / `site.js` — 共享样式与中英双语/截图切换脚本
- `assets/` — 品牌矢量图标与 `v0.1.8` 2x 高清实机界面截图

## 2. 本地预览与自动部署

### 本地预览
```bash
python3 -m http.server 4173 --directory website
# 访问 http://localhost:4173 （英文审核视角可访问 http://localhost:4173/?lang=en）
```

### GitHub Actions 自动部署至 1Panel 服务器
工作流文件：`.github/workflows/deploy-website.yml`
- **触发时机**：`main` 分支上 `website/**` 发生变更推送时自动触发，或前往 GitHub Actions 页面点击 **Run workflow** 手动触发。
- **目标路径**：`/opt/1panel/www/sites/deskpulse.maxmeng.top/index`（自动保留 1Panel 的 `.user.ini`、`.htaccess` 与 `.well-known` 证书校验目录，并自动修正静态文件可读权限）。
- **需在 GitHub 仓库配置的 Secrets**（`Settings → Secrets and variables → Actions`）：
  - `DEPLOY_SSH_HOST`：目标服务器 IP 或主机名
  - `DEPLOY_SSH_USER`：SSH 登录用户名（如 `root`）
  - `DEPLOY_SSH_PASS`：SSH 登录密码
  - `DEPLOY_SSH_PORT`：（可选）SSH 端口，不配置则默认使用 `22`

## 3. Dodo Payments 商户审核（产品信息）填写参考

- **产品网站 URL**：部署后的线上域名（如 `https://deskpulse.maxmeng.top`）
- **产品功能简述**：
  > DeskPulse（轻刻）是一款面向 macOS 与 Windows 的久坐健康提醒与引导式微运动桌面软件，提供非抢焦悬浮提醒、13 项循证矢量动作跟练、饮水打卡与本地健康统计。核心功能免费下载使用，Pro 终身版（CN¥68 一次性买断）解锁全部进阶康复模式、防窥模式、无限自定义规则与最多 3 台设备激活授权。
- **客户付款后如何获得产品**：勾选 **即时访问（登录、下载等）** + **电子邮件交付（附件、许可证密钥等）**
- **交付流程说明**：
  > 客户可直接在官网免费下载并安装 macOS (.dmg) 或 Windows (.exe) 桌面客户端；通过 Dodo Payments 完成一次性付款后，结账成功页即时显示专属 Pro 许可证密钥（License Key）并同步发送至客户购买邮箱。客户在客户端「设置 → 授权激活」中粘贴该密钥即可立即在线激活解锁全部 Pro 功能（最多支持 3 台设备并支持自助解绑换机）。
