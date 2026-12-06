import React, { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-shell";
import { enable as enableAutostart, disable as disableAutostart } from "@tauri-apps/plugin-autostart";
import {
  ArrowUpCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  KeyRound,
  Laptop,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Unlink,
  Volume2,
} from "lucide-react";
import {
  AppSettings,
  LicenseView,
  UpdateCheckInfo,
  UpdateProgressEvent,
} from "../../types";
import { api } from "../../lib/ipc";
import { playNotificationSound } from "../../lib/soundSynth";

interface Props {
  appVersion: string;
  updateInfo: UpdateCheckInfo | null;
  settings: AppSettings;
  license: LicenseView;
  onRefresh: () => void;
}

function formatBytesMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsLicenseView: React.FC<Props> = ({
  appVersion,
  updateInfo,
  settings,
  license,
  onRefresh,
}) => {
  const [keyInput, setKeyInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [showMerchantConfig, setShowMerchantConfig] = useState(false);

  // OTA Updater states
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [localUpdateInfo, setLocalUpdateInfo] =
    useState<UpdateCheckInfo | null>(updateInfo);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [dlProgress, setDlProgress] = useState<UpdateProgressEvent | null>(
    null
  );
  const [updateError, setUpdateError] = useState<string | null>(null);

  useEffect(() => {
    if (updateInfo) setLocalUpdateInfo(updateInfo);
  }, [updateInfo]);

  useEffect(() => {
    const unlistenPromise = listen<UpdateProgressEvent>(
      "updater-progress",
      (ev) => {
        setDlProgress(ev.payload);
      }
    );
    return () => {
      unlistenPromise.then((fn) => fn());
    };
  }, []);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const info = await api.checkAppUpdate();
      setLocalUpdateInfo(info);
    } catch (err) {
      setUpdateError(String(err));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleDownloadAndInstall = async () => {
    setInstallingUpdate(true);
    setUpdateError(null);
    setDlProgress({
      phase: "downloading",
      downloaded_bytes: 0,
      total_bytes: null,
      percent: 0,
    });
    try {
      await api.installAppUpdate();
    } catch (err) {
      setUpdateError(String(err));
      setDlProgress(null);
    } finally {
      setInstallingUpdate(false);
    }
  };

  const patchSettings = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    await api.updateSettings(next);
    onRefresh();
  };

  const handleToggleAutostart = async (checked: boolean) => {
    try {
      if (checked) {
        await enableAutostart();
      } else {
        await disableAutostart();
      }
    } catch {
      // Ignore in dev mode if bundle is not registered yet
    }
    await patchSettings({ autostart: checked });
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await api.activateProLicense(keyInput.trim(), emailInput.trim());
      setKeyInput("");
      setFeedback({
        ok: true,
        msg: "激活成功！已在本机永久解锁全部 Pro 功能（支持离线启动验证）。",
      });
      onRefresh();
    } catch (err) {
      setFeedback({ ok: false, msg: String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await api.deactivateProLicense();
      setFeedback({
        ok: true,
        msg: "已成功解绑此电脑，你的激活码已释放出 1 个设备名额，可在新电脑上激活。",
      });
      onRefresh();
    } catch (err) {
      setFeedback({ ok: false, msg: String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const json = await api.exportBackupJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `deskpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ ok: false, msg: String(err) });
    }
  };

  return (
    <div className="space-y-6">
      {/* Pro Lifetime License Card (Mole / Dodo Payments Style) */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-6 border border-slate-800 shadow-lg">
        {license.is_pro ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4" /> Pro 终身买断版 · 已激活
                </div>
                <h2 className="text-xl font-bold pt-1">
                  感谢支持独立软件！全部高级健康特性已永久解锁
                </h2>
                <p className="text-xs text-slate-300/80">
                  已通过本机硬件指纹完成离线加密绑定，无网络环境下依然永久有效。
                </p>
              </div>

              <button
                onClick={handleDeactivate}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-200 border border-white/10 text-xs transition cursor-pointer disabled:opacity-50"
              >
                <Unlink className="w-3.5 h-3.5" /> 停用本机并腾出名额
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl bg-white/6 p-3">
                <div className="text-[11px] text-slate-400">当前绑定电脑</div>
                <div className="text-xs font-semibold mt-0.5 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-emerald-400" />
                  {license.device_name}
                </div>
              </div>
              <div className="rounded-xl bg-white/6 p-3">
                <div className="text-[11px] text-slate-400">授权码（共支持 {license.max_devices} 台设备）</div>
                <div className="text-xs font-mono font-semibold mt-0.5 text-emerald-300">
                  {license.license_key_masked}
                </div>
              </div>
              <div className="rounded-xl bg-white/6 p-3">
                <div className="text-[11px] text-slate-400">接收邮箱</div>
                <div className="text-xs font-semibold mt-0.5 truncate">
                  {license.customer_email || "已绑定激活码"}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5" /> 无需注册账号 · 填邮箱付款即发激活码
                </div>
                <h2 className="text-xl font-bold">
                  升级轻刻 Pro 终身版 · ¥68 一次买断
                </h2>
                <p className="text-xs text-slate-300/85 leading-relaxed">
                  支持最多 <strong>3 台设备</strong>（macOS / Windows 通用，随时自助换机解绑）。解锁无限条自定义提醒、凯格尔/提踵全进阶模式、工位防窥隐私光圈、离开空闲自动重置、全屏开会免打扰与年度健康热力图。
                </p>
              </div>

              <button
                type="button"
                onClick={() => open(settings.dodo_checkout_url)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                立即买断获取激活码 (¥68) <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <form
              onSubmit={handleActivate}
              className="rounded-xl bg-white/6 border border-white/10 p-4 space-y-3"
            >
              <div className="text-xs font-medium text-slate-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                  已有激活码？粘贴后一键解锁本机（{license.device_name}）
                </span>
                <span className="text-[11px] text-slate-400">
                  开发沙盒测试码：<code className="text-emerald-300">TEST-PRO-2026</code>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="购买邮箱（选填）"
                  className="sm:col-span-4 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/12 text-xs text-white placeholder:text-slate-500"
                />
                <input
                  type="text"
                  required
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="粘贴邮件中的 License Key（例如 7b3bc538-...）"
                  className="sm:col-span-5 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/12 text-xs font-mono text-white placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-3 py-2 rounded-xl bg-white text-slate-950 hover:bg-emerald-300 font-semibold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {busy ? "验证中..." : "激活此设备"}
                </button>
              </div>
            </form>
            <div className="sm:col-span-3">
              <label className="block text-slate-500 mb-1">
                自定义更新源覆盖地址（选填，留空默认优先走 https://r2.maxmeng.top/deskpulse/latest.json 并以 GitHub 兜底）
              </label>
              <input
                type="url"
                placeholder="默认已内置 https://r2.maxmeng.top/deskpulse/latest.json"
                value={settings.update_endpoint_override ?? ""}
                onChange={(e) =>
                  patchSettings({ update_endpoint_override: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-4 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 ${
              feedback.ok
                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                : "bg-rose-500/20 text-rose-200 border border-rose-400/30"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.msg}</span>
            <div className="sm:col-span-3">
              <label className="block text-slate-500 mb-1">
                自定义更新源覆盖地址（选填，留空默认优先走 https://r2.maxmeng.top/deskpulse/latest.json 并以 GitHub 兜底）
              </label>
              <input
                type="url"
                placeholder="默认已内置 https://r2.maxmeng.top/deskpulse/latest.json"
                value={settings.update_endpoint_override ?? ""}
                onChange={(e) =>
                  patchSettings({ update_endpoint_override: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        )}
      </div>

      {/* Software Version & OTA Auto-Updater Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                软件版本与在线更新
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                v{appVersion}
              </span>
              {localUpdateInfo?.update_available && (
                <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold text-[11px]">
                  发现新版本 v{localUpdateInfo.latest_version}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              内置 Ed25519 数字签名校验 · 支持流式下载覆盖安装与一键无感重启
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={checkingUpdate || installingUpdate}
              onClick={handleCheckUpdate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold text-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
              />
              {checkingUpdate ? "正在检查..." : "检查更新"}
            </button>

            <button
              type="button"
              onClick={() => api.quitAndRestartApp()}
              title="安全释放菜单栏常驻锁并立即重启应用"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 重启应用
            </button>
          </div>
        </div>

        {/* Ready to Restart Banner */}
        {dlProgress?.phase === "ready_to_restart" ? (
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> 新版本已下载并通过签名验证！
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                点击右侧按钮将在 1 秒内自动退出当前进程并启动新版轻刻 DeskPulse。
              </p>
            </div>
            <button
              type="button"
              onClick={() => api.quitAndRestartApp()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 立即重启完成升级
            </button>
          </div>
        ) : dlProgress ? (
          /* Downloading / Installing Progress Bar */
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {dlProgress.phase === "installing"
                  ? "正在验证数字签名并替换应用文件..."
                  : "正在高速下载更新包..."}
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {dlProgress.total_bytes
                  ? `${formatBytesMb(dlProgress.downloaded_bytes)} / ${formatBytesMb(
                      dlProgress.total_bytes
                    )} (${dlProgress.percent ?? 0}%)`
                  : formatBytesMb(dlProgress.downloaded_bytes)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                style={{ width: `${dlProgress.percent ?? 35}%` }}
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-150"
              />
            </div>
          </div>
        ) : localUpdateInfo?.update_available ? (
          /* New Update Available Card with Release Notes */
          <div className="rounded-xl bg-sky-500/8 border border-sky-500/25 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <ArrowUpCircle className="w-4 h-4" /> 新版本 v
                {localUpdateInfo.latest_version} 可供升级
                {localUpdateInfo.published_at && (
                  <span className="text-[11px] font-normal text-slate-400">
                    （发布于 {localUpdateInfo.published_at}）
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={installingUpdate}
                onClick={handleDownloadAndInstall}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> 立即下载并安装
              </button>
            </div>
            {localUpdateInfo.release_notes && (
              <pre className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap font-sans bg-white/60 dark:bg-slate-900/60 rounded-lg p-3 border border-slate-200/60 dark:border-slate-800 max-h-36 overflow-y-auto">
                {localUpdateInfo.release_notes}
              </pre>
            )}
          </div>
        ) : localUpdateInfo ? (
          /* Up to Date or Friendly Info Notice */
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>
              {localUpdateInfo.error_hint
                ? localUpdateInfo.error_hint
                : `✓ 当前 v${appVersion} 已是最新版本`}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              检查于 {localUpdateInfo.checked_at}
            </span>
          </div>
        ) : null}

        {updateError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-300">
            {updateError}
          </div>
        )}

        <label className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs cursor-pointer">
          <span className="text-slate-600 dark:text-slate-300">
            启动软件时在后台静默检查新版本（有更新仅显示侧边栏角标，不弹窗打扰办公）
          </span>
          <input
            type="checkbox"
            checked={settings.auto_check_updates ?? true}
            onChange={(e) =>
              patchSettings({ auto_check_updates: e.target.checked })
            }
            className="w-4 h-4 accent-emerald-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Preferences & Smart Perception */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          智能感知与桌面常驻偏好
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                跟练提醒默认动画风格（SVG 矢量 / 3D GIF 动图）
              </div>
              <div className="text-slate-500 mt-0.5">
                两套动画完整共存，也可在「专项运动馆」开启同屏对比或在弹窗右上角实时切换
              </div>
            </div>
            <select
              value={settings.animation_style ?? "svg"}
              onChange={(e) =>
                patchSettings({
                  animation_style: e.target.value as "svg" | "gif",
                })
              }
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
            >
              <option value="svg">60fps 运动学矢量 SVG（精准卡秒数）</option>
              <option value="gif">3D 角色循环动图 GIF</option>
            </select>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                开机自动静默启动
              </div>
              <div className="text-slate-500 mt-0.5">
                登录电脑后自动驻留顶部菜单栏 / 右下角托盘，不弹主窗口打扰
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autostart}
              onChange={(e) => handleToggleAutostart(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                macOS 顶部菜单栏显示倒计时数字
              </div>
              <div className="text-slate-500 mt-0.5">
                在菜单栏图标旁实时展示距离最近一次提醒的剩余分秒
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.show_menubar_timer}
              onChange={(e) =>
                patchSettings({ show_menubar_timer: e.target.checked })
              }
              className="w-4 h-4 accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                默认启用「工位防窥隐私皮肤」
                {!license.is_pro && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    <Lock className="w-2.5 h-2.5" /> Pro
                  </span>
                )}
              </div>
              <div className="text-slate-500 mt-0.5">
                弹窗时自动将凯格尔等训练替换为无敏感字样的抽象呼吸光圈
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!license.is_pro}
              checked={license.is_pro && settings.privacy_mode}
              onChange={(e) =>
                patchSettings({ privacy_mode: e.target.checked })
              }
              className="w-4 h-4 accent-emerald-500 cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                键鼠离开空闲自动暂停并重置久坐计时
                {!license.is_pro && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    <Lock className="w-2.5 h-2.5" /> Pro
                  </span>
                )}
              </div>
              <div className="text-slate-500 mt-0.5">
                离开工位去开会或吃饭达到设定时长后自动视为已休息，绝不刚坐下就弹窗
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                disabled={!license.is_pro}
                value={settings.idle_threshold_secs}
                onChange={(e) =>
                  patchSettings({
                    idle_threshold_secs: Number(e.target.value),
                  })
                }
                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-40"
              >
                <option value={180}>离开 3 分钟</option>
                <option value={300}>离开 5 分钟</option>
                <option value={600}>离开 10 分钟</option>
              </select>
              <input
                type="checkbox"
                disabled={!license.is_pro}
                checked={license.is_pro && settings.smart_idle_reset}
                onChange={(e) =>
                  patchSettings({ smart_idle_reset: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-500 cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                全屏演示 / 游戏时自动免打扰推迟
                {!license.is_pro && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    <Lock className="w-2.5 h-2.5" /> Pro
                  </span>
                )}
              </div>
              <div className="text-slate-500 mt-0.5">
                检测到独占全屏显示时自动静默延后 5 分钟，避免投屏社死
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!license.is_pro}
              checked={license.is_pro && settings.smart_fullscreen_dnd}
              onChange={(e) =>
                patchSettings({ smart_fullscreen_dnd: e.target.checked })
              }
              className="w-4 h-4 accent-emerald-500 cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                每日目标饮水量（ml）
              </div>
              <div className="text-slate-500 mt-0.5">
                用于计算今日饮水进度环百分比
              </div>
            </div>
            <input
              type="number"
              step={100}
              min={800}
              max={5000}
              value={settings.daily_water_goal_ml}
              onChange={(e) =>
                patchSettings({
                  daily_water_goal_ml: Math.max(
                    500,
                    Number(e.target.value) || 2000
                  ),
                })
              }
              className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center font-mono text-slate-900 dark:text-white"
            />
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                合成提示音与跟练音量
              </div>
              <div className="text-slate-500 mt-0.5">
                Web Audio 实时自然泛音合成，零外部音频资源体积
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={settings.sound_enabled}
                onChange={(e) =>
                  patchSettings({ sound_enabled: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-500 cursor-pointer"
              />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                disabled={!settings.sound_enabled}
                value={settings.sound_volume}
                onChange={(e) =>
                  patchSettings({ sound_volume: Number(e.target.value) })
                }
                className="w-24 accent-emerald-500"
              />
              <button
                type="button"
                onClick={() =>
                  playNotificationSound("bowl", settings.sound_volume)
                }
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-900 dark:text-white">
                导出配置与健康打卡备份（JSON）
              </div>
              <div className="text-slate-500 mt-0.5">
                所有数据 100% 存储在本地电脑，可随时导出备份存档
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> 导出 JSON
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Dodo Payments Endpoint Config for Indie Deployment */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <button
          type="button"
          onClick={() => setShowMerchantConfig((s) => !s)}
          className="w-full flex items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          <span>收款通道与更新镜像参数（Dodo Payments & Updater Mirror）</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${
              showMerchantConfig ? "rotate-180" : ""
            }`}
          />
        </button>

        {showMerchantConfig && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-slate-500 mb-1">
                购买收银台链接（Checkout URL）
              </label>
              <input
                type="url"
                value={settings.dodo_checkout_url}
                onChange={(e) =>
                  patchSettings({ dodo_checkout_url: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">API 环境</label>
              <select
                value={settings.dodo_env}
                onChange={(e) =>
                  patchSettings({
                    dodo_env: e.target.value as "live" | "test",
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="live">正式环境 (live.dodopayments.com)</option>
                <option value="test">测试沙盒 (test.dodopayments.com)</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-slate-500 mb-1">
                自定义更新源覆盖地址（选填，留空默认优先走 https://r2.maxmeng.top/deskpulse/latest.json 并以 GitHub 兜底）
              </label>
              <input
                type="url"
                placeholder="默认已内置 https://r2.maxmeng.top/deskpulse/latest.json"
                value={settings.update_endpoint_override ?? ""}
                onChange={(e) =>
                  patchSettings({ update_endpoint_override: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
