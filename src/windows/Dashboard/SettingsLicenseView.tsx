import React, { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-shell";
import {
  enable as enableAutostart,
  disable as disableAutostart,
} from "@tauri-apps/plugin-autostart";
import {
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Lock,
  RefreshCw,
  RotateCcw,
  Unlink,
  Volume2,
} from "lucide-react";
import {
  AppLocale,
  AppSettings,
  LicenseView,
  UpdateCheckInfo,
  UpdateProgressEvent,
} from "../../types";
import { api } from "../../lib/ipc";
import { getDict } from "../../i18n";
import { playNotificationSound } from "../../lib/soundSynth";
import { NavIcon, TactileSwitch } from "../../components/icons/DeskPulseIcons";

interface Props {
  locale: AppLocale;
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
  locale,
  appVersion,
  updateInfo,
  settings,
  license,
  onRefresh,
}) => {
  const t = getDict(locale);
  const [keyInput, setKeyInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [showMerchantConfig, setShowMerchantConfig] = useState(false);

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
      // Ignore in dev mode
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
      setFeedback({ ok: true, msg: t.settings.activatedMsg });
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
      setFeedback({ ok: true, msg: t.settings.deactivatedMsg });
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
      a.download = `deskpulse-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ ok: false, msg: String(err) });
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {t.nav.settings}
        </h1>
      </header>

      {/* Pro License Section */}
      <section className="dp-card p-5 space-y-4">
        {license.is_pro ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="dp-badge dp-badge-accent">
                  <NavIcon name="privacy" size={13} />
                  {t.settings.proActiveBadge}
                </span>
                <h2 className="text-[16px] font-semibold pt-1">
                  {t.settings.proActiveTitle}
                </h2>
              </div>

              <button
                onClick={handleDeactivate}
                disabled={busy}
                className="dp-btn-secondary px-3 py-1.5 text-[12px]"
              >
                <Unlink className="w-3.5 h-3.5" />
                {t.settings.deactivateDevice}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="dp-subtle p-3">
                <div className="text-[11px] text-[var(--dp-ink-muted)]">
                  {t.settings.boundDevice}
                </div>
                <div className="text-[12.5px] font-medium mt-0.5 truncate">
                  {license.device_name}
                </div>
              </div>
              <div className="dp-subtle p-3">
                <div className="text-[11px] text-[var(--dp-ink-muted)]">
                  {t.settings.licenseSlot(license.max_devices)}
                </div>
                <div
                  className="text-[12.5px] font-mono tabular-nums font-medium mt-0.5"
                  style={{ color: "var(--dp-accent)" }}
                >
                  {license.license_key_masked}
                </div>
              </div>
              <div className="dp-subtle p-3">
                <div className="text-[11px] text-[var(--dp-ink-muted)]">
                  {t.settings.emailLabel}
                </div>
                <div className="text-[12.5px] font-medium mt-0.5 truncate">
                  {license.customer_email || t.settings.boundKeyFallback}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <span className="dp-badge dp-badge-accent">
                  {t.settings.upgradeBadge}
                </span>
                <h2 className="text-[17px] font-semibold pt-1">
                  {t.settings.upgradeTitle}
                </h2>
                <p className="text-[12.5px] text-[var(--dp-ink-secondary)] leading-relaxed">
                  {t.settings.upgradeDesc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => open(settings.dodo_checkout_url)}
                className="dp-btn-primary px-4 py-2 text-[12.5px] shrink-0"
              >
                {t.settings.buyNow}
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <form
              onSubmit={handleActivate}
              className="dp-subtle p-3.5 space-y-2.5"
            >
              <div className="text-[12px] font-medium text-[var(--dp-ink-secondary)] flex items-center gap-1.5">
                <NavIcon name="license" size={15} />
                <span>{t.settings.activatePrompt(license.device_name)}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.settings.emailOptionalPlaceholder}
                  className="sm:col-span-4 px-3 py-1.5 dp-input !bg-[var(--dp-surface)] text-[12.5px]"
                />
                <input
                  type="text"
                  required
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder={t.settings.keyPlaceholder}
                  className="sm:col-span-5 px-3 py-1.5 dp-input !bg-[var(--dp-surface)] text-[12.5px] font-mono"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-3 py-1.5 dp-btn-primary text-[12.5px]"
                >
                  {busy ? t.settings.activating : t.settings.activateBtn}
                </button>
              </div>
            </form>
          </div>
        )}

        {feedback && (
          <div
            className="px-3.5 py-2.5 rounded-[8px] text-[12px] flex items-center gap-2 border"
            style={
              feedback.ok
                ? {
                    backgroundColor: "var(--dp-accent-tint)",
                    color: "var(--dp-accent)",
                    borderColor: "var(--dp-accent-border)",
                  }
                : {
                    backgroundColor: "var(--dp-danger-tint)",
                    color: "var(--dp-danger)",
                    borderColor: "rgba(180,62,62,0.2)",
                  }
            }
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback.msg}</span>
          </div>
        )}
      </section>

      {/* General Preferences */}
      <section className="dp-card px-5 py-4">
        <h3 className="text-[14px] font-semibold pb-2 border-b border-[var(--dp-border)]">
          {t.settings.preferencesTitle}
        </h3>

        <div className="divide-y divide-[var(--dp-border)] text-[12.5px]">
          {/* Language */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium">{t.settings.languageLabel}</span>
            <div className="dp-segmented">
              <button
                type="button"
                data-active={locale === "zh-CN"}
                onClick={() => patchSettings({ language: "zh-CN" })}
                className="dp-segmented-item"
              >
                中文
              </button>
              <button
                type="button"
                data-active={locale === "en"}
                onClick={() => patchSettings({ language: "en" })}
                className="dp-segmented-item"
              >
                English
              </button>
            </div>
          </div>

          {/* Appearance Theme */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium">{t.settings.themeLabel}</span>
            <div className="dp-segmented">
              {(
                [
                  ["system", t.settings.themeSystem],
                  ["light", t.settings.themeLight],
                  ["dark", t.settings.themeDark],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  data-active={(settings.theme ?? "system") === mode}
                  onClick={() => patchSettings({ theme: mode })}
                  className="dp-segmented-item"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Default Motion Engine */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium">{t.settings.animStyleLabel}</span>
            <div className="dp-segmented">
              <button
                type="button"
                data-active={(settings.animation_style ?? "svg") === "svg"}
                onClick={() => patchSettings({ animation_style: "svg" })}
                className="dp-segmented-item"
              >
                {t.settings.animSvgOption}
              </button>
              <button
                type="button"
                data-active={settings.animation_style === "gif"}
                onClick={() => patchSettings({ animation_style: "gif" })}
                className="dp-segmented-item"
              >
                {t.settings.animGifOption}
              </button>
            </div>
          </div>

          {/* Autostart */}
          <div className="py-3 flex items-center justify-between">
            <span className="font-medium">{t.settings.autostartLabel}</span>
            <TactileSwitch
              checked={settings.autostart}
              onChange={handleToggleAutostart}
              ariaLabel={t.settings.autostartLabel}
            />
          </div>

          {/* Menu Bar Countdown */}
          <div className="py-3 flex items-center justify-between">
            <span className="font-medium">{t.settings.menubarTimerLabel}</span>
            <TactileSwitch
              checked={settings.show_menubar_timer}
              onChange={(checked) =>
                patchSettings({ show_menubar_timer: checked })
              }
              ariaLabel={t.settings.menubarTimerLabel}
            />
          </div>

          {/* Default Discreet Orb */}
          <div className="py-3 flex items-center justify-between">
            <span className="font-medium flex items-center gap-1.5">
              {t.settings.defaultPrivacyLabel}
              {!license.is_pro && (
                <span className="dp-badge !text-[10px]">
                  <Lock className="w-2.5 h-2.5" />
                  {t.common.proBadge}
                </span>
              )}
            </span>
            <TactileSwitch
              disabled={!license.is_pro}
              checked={license.is_pro && settings.privacy_mode}
              onChange={(checked) => patchSettings({ privacy_mode: checked })}
              ariaLabel={t.settings.defaultPrivacyLabel}
            />
          </div>

          {/* Smart Idle Reset */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium flex items-center gap-1.5">
              {t.settings.idleResetLabel}
              {!license.is_pro && (
                <span className="dp-badge !text-[10px]">
                  <Lock className="w-2.5 h-2.5" />
                  {t.common.proBadge}
                </span>
              )}
            </span>
            <div className="flex items-center gap-2.5">
              <select
                disabled={!license.is_pro}
                value={settings.idle_threshold_secs}
                onChange={(e) =>
                  patchSettings({
                    idle_threshold_secs: Number(e.target.value),
                  })
                }
                className="px-2.5 py-1 dp-input text-[12px] disabled:opacity-40"
              >
                <option value={180}>{t.settings.idle3m}</option>
                <option value={300}>{t.settings.idle5m}</option>
                <option value={600}>{t.settings.idle10m}</option>
              </select>
              <TactileSwitch
                disabled={!license.is_pro}
                checked={license.is_pro && settings.smart_idle_reset}
                onChange={(checked) =>
                  patchSettings({ smart_idle_reset: checked })
                }
                ariaLabel={t.settings.idleResetLabel}
              />
            </div>
          </div>

          {/* Fullscreen DND */}
          <div className="py-3 flex items-center justify-between">
            <span className="font-medium flex items-center gap-1.5">
              {t.settings.fullscreenDndLabel}
              {!license.is_pro && (
                <span className="dp-badge !text-[10px]">
                  <Lock className="w-2.5 h-2.5" />
                  {t.common.proBadge}
                </span>
              )}
            </span>
            <TactileSwitch
              disabled={!license.is_pro}
              checked={license.is_pro && settings.smart_fullscreen_dnd}
              onChange={(checked) =>
                patchSettings({ smart_fullscreen_dnd: checked })
              }
              ariaLabel={t.settings.fullscreenDndLabel}
            />
          </div>

          {/* Daily Water Goal */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium">{t.settings.waterGoalLabel}</span>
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
              className="w-24 px-2.5 py-1 dp-input text-center font-mono tabular-nums"
            />
          </div>

          {/* Sound & Volume */}
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="font-medium">{t.settings.soundVolumeLabel}</span>
            <div className="flex items-center gap-2.5">
              <TactileSwitch
                checked={settings.sound_enabled}
                onChange={(checked) =>
                  patchSettings({ sound_enabled: checked })
                }
                ariaLabel={t.settings.soundVolumeLabel}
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
                style={{ accentColor: "var(--dp-accent)" }}
                className="w-24 disabled:opacity-40"
              />
              <button
                type="button"
                onClick={() =>
                  playNotificationSound("bowl", settings.sound_volume)
                }
                className="dp-btn-secondary p-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Local Backup */}
          <div className="py-3 flex items-center justify-between">
            <span className="font-medium flex items-center gap-1.5">
              {t.settings.backupLabel}
              {!license.is_pro && (
                <span className="dp-badge !text-[10px]">
                  <Lock className="w-2.5 h-2.5" />
                  {t.common.proBadge}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={handleExportBackup}
              className="dp-btn-secondary px-3 py-1.5 text-[12px]"
            >
              <Download className="w-3.5 h-3.5" />
              {t.settings.exportJson}
            </button>
          </div>
        </div>
      </section>

      {/* Software Update Card */}
      <section className="dp-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold">
              {t.settings.updatesTitle}
            </h3>
            <span className="dp-badge font-mono tabular-nums">
              v{appVersion}
            </span>
            {localUpdateInfo?.update_available &&
              localUpdateInfo.latest_version && (
                <span className="dp-badge dp-badge-accent tabular-nums">
                  {t.settings.newVersionBadge(localUpdateInfo.latest_version)}
                </span>
              )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={checkingUpdate || installingUpdate}
              onClick={handleCheckUpdate}
              className="dp-btn-primary px-3 py-1.5 text-[12px]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  checkingUpdate ? "animate-spin" : ""
                }`}
              />
              {checkingUpdate ? t.settings.checking : t.settings.checkUpdate}
            </button>

            <button
              type="button"
              onClick={() => api.quitAndRestartApp()}
              className="dp-btn-secondary px-3 py-1.5 text-[12px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.settings.restartApp}
            </button>
          </div>
        </div>

        {dlProgress?.phase === "ready_to_restart" ? (
          <div
            className="rounded-[9px] p-3.5 flex items-center justify-between gap-3 border"
            style={{
              backgroundColor: "var(--dp-accent-tint)",
              borderColor: "var(--dp-accent-border)",
            }}
          >
            <span
              className="text-[12.5px] font-medium"
              style={{ color: "var(--dp-accent)" }}
            >
              {t.settings.readyToRestart}
            </span>
            <button
              type="button"
              onClick={() => api.quitAndRestartApp()}
              className="dp-btn-primary px-3.5 py-1.5 text-[12px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.settings.restartToFinish}
            </button>
          </div>
        ) : dlProgress ? (
          <div className="dp-subtle p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span>
                {dlProgress.phase === "installing"
                  ? t.settings.installingUpdate
                  : t.settings.downloadingUpdate}
              </span>
              <span className="font-mono tabular-nums text-[var(--dp-ink-secondary)]">
                {dlProgress.total_bytes
                  ? `${formatBytesMb(dlProgress.downloaded_bytes)} / ${formatBytesMb(
                      dlProgress.total_bytes
                    )} (${dlProgress.percent ?? 0}%)`
                  : formatBytesMb(dlProgress.downloaded_bytes)}
              </span>
            </div>
            <div className="h-[5px] rounded-full bg-[var(--dp-border)] overflow-hidden">
              <div
                style={{
                  width: `${dlProgress.percent ?? 35}%`,
                  backgroundColor: "var(--dp-accent)",
                }}
                className="h-full transition-all duration-150"
              />
            </div>
          </div>
        ) : localUpdateInfo?.update_available ? (
          <div className="dp-subtle p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium tabular-nums">
                v{localUpdateInfo.latest_version}
              </span>
              <button
                type="button"
                disabled={installingUpdate}
                onClick={handleDownloadAndInstall}
                className="dp-btn-primary px-3 py-1.5 text-[12px]"
              >
                <Download className="w-3.5 h-3.5" />
                {t.settings.installNow}
              </button>
            </div>
            {localUpdateInfo.release_notes && (
              <pre className="text-[12px] text-[var(--dp-ink-secondary)] whitespace-pre-wrap font-sans max-h-32 overflow-y-auto">
                {localUpdateInfo.release_notes}
              </pre>
            )}
          </div>
        ) : localUpdateInfo ? (
          <div className="dp-subtle px-3.5 py-2 flex items-center justify-between text-[12px] text-[var(--dp-ink-secondary)]">
            <span>
              {localUpdateInfo.error_hint
                ? localUpdateInfo.error_hint
                : t.settings.upToDate(appVersion)}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
              {t.settings.checkedAt(localUpdateInfo.checked_at)}
            </span>
          </div>
        ) : null}

        {updateError && (
          <div
            className="rounded-[8px] px-3.5 py-2 text-[12px]"
            style={{
              backgroundColor: "var(--dp-danger-tint)",
              color: "var(--dp-danger)",
            }}
          >
            {updateError}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--dp-border)] flex items-center justify-between text-[12.5px]">
          <span className="text-[var(--dp-ink-secondary)]">
            {t.settings.autoCheckUpdates}
          </span>
          <TactileSwitch
            checked={settings.auto_check_updates ?? true}
            onChange={(checked) =>
              patchSettings({ auto_check_updates: checked })
            }
            ariaLabel={t.settings.autoCheckUpdates}
          />
        </div>
      </section>

      {/* Collapsible Advanced Endpoints */}
      <section className="dp-card px-5 py-3.5">
        <button
          type="button"
          onClick={() => setShowMerchantConfig((s) => !s)}
          className="w-full flex items-center justify-between text-[12px] font-medium text-[var(--dp-ink-secondary)] hover:text-[var(--dp-ink)] cursor-pointer"
        >
          <span>{t.settings.advancedEndpoints}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${
              showMerchantConfig ? "rotate-180" : ""
            }`}
          />
        </button>

        {showMerchantConfig && (
          <div className="mt-3 pt-3 border-t border-[var(--dp-border)] grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
            <div className="sm:col-span-2">
              <label className="block text-[var(--dp-ink-muted)] mb-1">
                {t.settings.checkoutUrlLabel}
              </label>
              <input
                type="url"
                value={settings.dodo_checkout_url}
                onChange={(e) =>
                  patchSettings({ dodo_checkout_url: e.target.value })
                }
                className="w-full px-2.5 py-1.5 dp-input font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--dp-ink-muted)] mb-1">
                {t.settings.apiEnvLabel}
              </label>
              <select
                value={settings.dodo_env}
                onChange={(e) =>
                  patchSettings({
                    dodo_env: e.target.value as "live" | "test",
                  })
                }
                className="w-full px-2.5 py-1.5 dp-input"
              >
                <option value="live">{t.settings.envLive}</option>
                <option value="test">{t.settings.envTest}</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[var(--dp-ink-muted)] mb-1">
                {t.settings.productIdLabel}
              </label>
              <input
                type="text"
                placeholder="pdt_..."
                value={settings.dodo_product_id}
                onChange={(e) =>
                  patchSettings({ dodo_product_id: e.target.value })
                }
                className="w-full px-2.5 py-1.5 dp-input font-mono"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[var(--dp-ink-muted)] mb-1">
                {t.settings.mirrorUrlLabel}
              </label>
              <input
                type="url"
                value={settings.update_endpoint_override ?? ""}
                onChange={(e) =>
                  patchSettings({ update_endpoint_override: e.target.value })
                }
                className="w-full px-2.5 py-1.5 dp-input font-mono"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
