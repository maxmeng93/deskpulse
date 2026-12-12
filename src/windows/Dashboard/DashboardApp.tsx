import React, { useCallback, useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  AppLocale,
  BootstrapData,
  SchedulerSnapshot,
  TaskKind,
} from "../../types";
import { api, isTauriRuntime } from "../../lib/ipc";
import { getDict, normalizeLocale } from "../../i18n";
import { useResolvedTheme } from "../../lib/useTheme";
import { BrandMark, NavIcon } from "../../components/icons/DeskPulseIcons";
import { TodayView } from "./TodayView";
import { RemindersView } from "./RemindersView";
import { WorkoutsView } from "./WorkoutsView";
import { StatsView } from "./StatsView";
import { SettingsLicenseView } from "./SettingsLicenseView";

type TabKey = "today" | "reminders" | "workouts" | "stats" | "settings";

function isDashboardHashRoute(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hash.replace(/^#\/?/, "");
  return !h.startsWith("hud") && !h.startsWith("overlay");
}

// Kick off initial bootstrap IPC immediately in parallel with React's initial mount on the Dashboard route
let initialBootstrapInflight: Promise<BootstrapData> | null =
  isTauriRuntime() && isDashboardHashRoute()
    ? api.getBootstrapData().finally(() => {
        initialBootstrapInflight = null;
      })
    : null;

function consumeOrFetchBootstrap(): Promise<BootstrapData> {
  if (initialBootstrapInflight) {
    return initialBootstrapInflight;
  }
  return api.getBootstrapData();
}

export const DashboardApp: React.FC = () => {
  const [tab, setTab] = useState<TabKey>("today");
  const [data, setData] = useState<BootstrapData | null>(null);
  const [focusWorkoutKind, setFocusWorkoutKind] = useState<TaskKind | null>(
    null
  );
  const [focusWorkoutSeq, setFocusWorkoutSeq] = useState(0);
  const [focusEditTaskId, setFocusEditTaskId] = useState<string | null>(null);
  const [focusEditSeq, setFocusEditSeq] = useState(0);

  const openWorkoutByKind = useCallback((kind: TaskKind) => {
    setFocusWorkoutKind(kind);
    setFocusWorkoutSeq((s) => s + 1);
    setTab("workouts");
  }, []);

  const openScheduleRuleById = useCallback((taskId: string) => {
    setFocusEditTaskId(taskId);
    setFocusEditSeq((s) => s + 1);
    setTab("reminders");
  }, []);

  const consumeFocusWorkout = useCallback(() => {
    setFocusWorkoutKind(null);
  }, []);

  const consumeFocusEdit = useCallback(() => {
    setFocusEditTaskId(null);
  }, []);

  const refreshAll = useCallback(async () => {
    const retryDelaysMs = [0, 100, 240, 500];
    for (let attempt = 0; attempt < retryDelaysMs.length; attempt++) {
      if (retryDelaysMs[attempt] > 0) {
        await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
      }
      try {
        const boot =
          attempt === 0
            ? await consumeOrFetchBootstrap()
            : await api.getBootstrapData();
        setData(boot);
        if (boot.initial_workout_kind) {
          setTab("workouts");
          setFocusWorkoutKind(boot.initial_workout_kind);
          setFocusWorkoutSeq((s) => s + 1);
        }
        return;
      } catch (err) {
        if (attempt === retryDelaysMs.length - 1) {
          console.error("Failed to load bootstrap data:", err);
        }
      }
    }
  }, []);

  useEffect(() => {
    refreshAll();
    const unlistenTick = listen<SchedulerSnapshot>("scheduler-tick", (ev) => {
      setData((prev) => (prev ? { ...prev, scheduler: ev.payload } : prev));
    });
    const unlistenChanged = listen("state-changed", () => {
      refreshAll();
    });
    const unlistenNavUpdater = listen("navigate-to-updater", () => {
      setTab("settings");
      refreshAll();
    });
    const unlistenNavWorkout = listen<TaskKind>(
      "navigate-to-workout",
      (ev) => {
        if (ev.payload) {
          setTab("workouts");
          setFocusWorkoutKind(ev.payload);
          setFocusWorkoutSeq((s) => s + 1);
        }
      }
    );
    return () => {
      unlistenTick.then((fn) => fn());
      unlistenChanged.then((fn) => fn());
      unlistenNavUpdater.then((fn) => fn());
      unlistenNavWorkout.then((fn) => fn());
    };
  }, [refreshAll]);

  useResolvedTheme(data?.settings.theme);

  const locale: AppLocale = normalizeLocale(data?.settings.language);
  const t = getDict(locale);

  const handleSwitchLanguage = async (nextLang: AppLocale) => {
    if (!data || nextLang === locale) return;
    await api.updateSettings({ ...data.settings, language: nextLang });
    refreshAll();
  };

  if (!data) {
    return (
      <div className="dp-shell w-screen h-screen flex overflow-hidden select-none">
        <aside className="dp-sidebar w-[212px] shrink-0 flex flex-col justify-between px-3.5 py-4">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-2 pt-0.5">
              <BrandMark size={28} />
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold tracking-[-0.015em] leading-tight truncate">
                  {t.brand.name}
                </div>
              </div>
            </div>
            <div className="space-y-1.5 px-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-[34px] rounded-[8px]"
                  style={{
                    backgroundColor:
                      idx === 0
                        ? "var(--dp-surface)"
                        : "rgba(21, 23, 22, 0.035)",
                  }}
                />
              ))}
            </div>
          </div>
        </aside>
        <main className="flex-1 overflow-hidden px-7 py-6">
          <div className="max-w-[860px] mx-auto space-y-4">
            <div className="dp-card h-[108px]" />
            <div className="grid grid-cols-3 gap-3.5">
              <div className="dp-card h-[92px]" />
              <div className="dp-card h-[92px]" />
              <div className="dp-card h-[92px]" />
            </div>
            <div className="dp-card h-[220px]" />
          </div>
        </main>
      </div>
    );
  }

  const activeRuleCount = data.tasks.filter((x) => x.enabled).length;

  const navItems: {
    key: TabKey;
    label: string;
    icon: "overview" | "schedule" | "studio" | "analytics" | "settings";
    count?: number;
  }[] = [
    { key: "today", label: t.nav.today, icon: "overview" },
    {
      key: "reminders",
      label: t.nav.reminders,
      icon: "schedule",
      count: activeRuleCount,
    },
    { key: "workouts", label: t.nav.workouts, icon: "studio" },
    { key: "stats", label: t.nav.stats, icon: "analytics" },
    { key: "settings", label: t.nav.settings, icon: "settings" },
  ];

  return (
    <div
      className="dp-shell w-screen h-screen flex overflow-hidden select-none"
      lang={locale}
    >
      {/* Left Tactile Sidebar */}
      <aside className="dp-sidebar w-[212px] shrink-0 flex flex-col justify-between px-3.5 py-4">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-2.5 px-2 pt-0.5">
            <BrandMark size={28} />
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold tracking-[-0.015em] leading-tight truncate">
                {t.brand.name}
              </div>
              <div className="text-[11px] text-[var(--dp-ink-muted)] tabular-nums mt-0.5">
                v{data.app_version ?? "0.1.3"}
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12.5px] transition-colors duration-140 cursor-pointer ${
                    active
                      ? "bg-[var(--dp-surface)] text-[var(--dp-ink)] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[var(--dp-border)]"
                      : "text-[var(--dp-ink-secondary)] hover:bg-[var(--dp-surface-hover)] hover:text-[var(--dp-ink)] border border-transparent"
                  }`}
                >
                  <span
                    style={{
                      color: active
                        ? "var(--dp-accent)"
                        : "var(--dp-ink-muted)",
                    }}
                  >
                    <NavIcon name={item.icon} size={17} />
                  </span>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="text-[11px] tabular-nums text-[var(--dp-ink-muted)]">
                      {item.count}
                    </span>
                  )}
                  {item.key === "settings" &&
                    data.update_info?.update_available && (
                      <span
                        className="px-1.5 py-0.5 rounded-[5px] text-[10px] font-medium"
                        style={{
                          backgroundColor: "var(--dp-accent-tint)",
                          color: "var(--dp-accent)",
                        }}
                      >
                        {t.nav.updateBadge}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Language Switcher & Compact License Status */}
        <div className="space-y-2.5 pt-3 border-t border-[var(--dp-border)]">
          {/* Quick Bilingual Segmented Toggle */}
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] text-[var(--dp-ink-muted)]">
              {locale === "en" ? "Lang" : "语言"}
            </span>
            <div className="dp-segmented">
              <button
                type="button"
                data-active={locale === "zh-CN"}
                onClick={() => handleSwitchLanguage("zh-CN")}
                className="dp-segmented-item !px-2 !py-0.5 !text-[11px]"
              >
                中文
              </button>
              <button
                type="button"
                data-active={locale === "en"}
                onClick={() => handleSwitchLanguage("en")}
                className="dp-segmented-item !px-2 !py-0.5 !text-[11px]"
              >
                EN
              </button>
            </div>
          </div>

          {/* Subtle License Row */}
          <button
            onClick={() => setTab("settings")}
            className="w-full dp-card !rounded-[10px] px-3 py-2.5 text-left transition hover:border-[var(--dp-border-strong)] cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0 flex items-center gap-2">
              <span style={{ color: "var(--dp-accent)" }}>
                <NavIcon
                  name={data.license.is_pro ? "privacy" : "license"}
                  size={16}
                />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-medium leading-tight truncate">
                  {data.license.is_pro
                    ? t.brand.editionPro
                    : t.brand.editionStandard}
                </div>
                <div className="text-[10.5px] text-[var(--dp-ink-muted)] truncate mt-0.5">
                  {data.license.device_name}
                </div>
              </div>
            </div>
            {!data.license.is_pro && (
              <span
                className="shrink-0 px-1.5 py-0.5 rounded-[5px] text-[11px] font-medium tabular-nums"
                style={{
                  backgroundColor: "var(--dp-accent-tint)",
                  color: "var(--dp-accent)",
                }}
              >
                {t.brand.upgradePrice}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-7 py-6">
        <div className="max-w-[860px] mx-auto">
          {tab === "today" && (
            <TodayView
              locale={locale}
              settings={data.settings}
              tasks={data.tasks}
              todayStats={data.today_stats}
              scheduler={data.scheduler}
              license={data.license}
              onRefresh={refreshAll}
              onNavigateTab={(next) => setTab(next)}
              onOpenWorkoutKind={openWorkoutByKind}
            />
          )}

          {tab === "reminders" && (
            <RemindersView
              locale={locale}
              tasks={data.tasks}
              scheduler={data.scheduler}
              license={data.license}
              soundVolume={
                data.settings.sound_enabled ? data.settings.sound_volume : 0
              }
              focusEditTaskId={focusEditTaskId}
              focusEditSeq={focusEditSeq}
              onConsumeFocusEdit={consumeFocusEdit}
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
            />
          )}

          {tab === "workouts" && (
            <WorkoutsView
              locale={locale}
              tasks={data.tasks}
              settings={data.settings}
              license={data.license}
              focusKind={focusWorkoutKind}
              focusSeq={focusWorkoutSeq}
              onConsumeFocusKind={consumeFocusWorkout}
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
              onOpenScheduleRule={openScheduleRuleById}
            />
          )}

          {tab === "stats" && (
            <StatsView
              locale={locale}
              todayStats={data.today_stats}
              history={data.stats_history}
              dailyWaterGoalMl={data.settings.daily_water_goal_ml}
              license={data.license}
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
              onOpenWorkoutKind={openWorkoutByKind}
            />
          )}

          {tab === "settings" && (
            <SettingsLicenseView
              locale={locale}
              appVersion={data.app_version ?? "0.1.3"}
              updateInfo={data.update_info ?? null}
              settings={data.settings}
              license={data.license}
              onRefresh={refreshAll}
            />
          )}
        </div>
      </main>
    </div>
  );
};
