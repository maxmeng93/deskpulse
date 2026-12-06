import React, { useCallback, useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  Activity,
  BarChart3,
  Bell,
  Crown,
  Dumbbell,
  Settings,
} from "lucide-react";
import { BootstrapData, SchedulerSnapshot, TaskKind } from "../../types";
import { api } from "../../lib/ipc";
import { TodayView } from "./TodayView";
import { RemindersView } from "./RemindersView";
import { WorkoutsView } from "./WorkoutsView";
import { StatsView } from "./StatsView";
import { SettingsLicenseView } from "./SettingsLicenseView";

type TabKey = "today" | "reminders" | "workouts" | "stats" | "settings";

const NAV_ITEMS: { key: TabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: "today", label: "今日概览", icon: Activity },
  { key: "reminders", label: "提醒规则", icon: Bell },
  { key: "workouts", label: "专项运动馆", icon: Dumbbell },
  { key: "stats", label: "锻炼统计", icon: BarChart3 },
  { key: "settings", label: "偏好与授权", icon: Settings },
];

export const DashboardApp: React.FC = () => {
  const [tab, setTab] = useState<TabKey>("today");
  const [data, setData] = useState<BootstrapData | null>(null);
  const [focusWorkoutKind, setFocusWorkoutKind] = useState<TaskKind | null>(
    null
  );
  const [focusWorkoutSeq, setFocusWorkoutSeq] = useState(0);

  const refreshAll = useCallback(async () => {
    try {
      const boot = await api.getBootstrapData();
      setData(boot);
      if (boot.initial_workout_kind) {
        setTab("workouts");
        setFocusWorkoutKind(boot.initial_workout_kind);
        setFocusWorkoutSeq((s) => s + 1);
      }
    } catch (err) {
      console.error("Failed to load bootstrap data:", err);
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

  if (!data) {
    return (
      <div className="w-screen h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-xs text-slate-400">
        正在加载轻刻 DeskPulse...
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-56 shrink-0 bg-white dark:bg-slate-900/90 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between p-4">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              轻
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none">
                轻刻 DeskPulse
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                久坐健康助手 · v{data.app_version ?? "0.1.0"}
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-emerald-500" : "text-slate-400"
                    }`}
                  />
                  <span className="flex-1 text-left">{label}</span>
                  {key === "settings" && data.update_info?.update_available && (
                    <span className="px-1.5 py-0.5 rounded-full bg-sky-500 text-slate-950 text-[9.5px] font-bold">
                      新版本
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom License Badge */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          {data.license.is_pro ? (
            <button
              onClick={() => setTab("settings")}
              className="w-full rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-left transition hover:bg-emerald-500/15 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <Crown className="w-3.5 h-3.5 text-emerald-500" /> Pro 终身会员版
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                已激活：{data.license.device_name}
              </div>
            </button>
          ) : (
            <button
              onClick={() => setTab("settings")}
              className="w-full rounded-xl bg-gradient-to-r from-slate-900 to-emerald-950 text-white p-3 text-left shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <Crown className="w-3.5 h-3.5" /> 升级 Pro 买断版
                </span>
                <span className="text-emerald-300">¥68</span>
              </div>
              <div className="text-[11px] text-slate-300 mt-1">
                一次付费 · 3 台设备永久使用
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Scroll Area */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-7">
        <div className="max-w-4xl mx-auto">
          {tab === "today" && (
            <TodayView
              settings={data.settings}
              tasks={data.tasks}
              todayStats={data.today_stats}
              scheduler={data.scheduler}
              license={data.license}
              onRefresh={refreshAll}
              onNavigateTab={(t) => setTab(t)}
            />
          )}

          {tab === "reminders" && (
            <RemindersView
              tasks={data.tasks}
              scheduler={data.scheduler}
              license={data.license}
              soundVolume={
                data.settings.sound_enabled ? data.settings.sound_volume : 0
              }
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
            />
          )}

          {tab === "workouts" && (
            <WorkoutsView
              tasks={data.tasks}
              settings={data.settings}
              license={data.license}
              focusKind={focusWorkoutKind}
              focusSeq={focusWorkoutSeq}
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
            />
          )}

          {tab === "stats" && (
            <StatsView
              todayStats={data.today_stats}
              history={data.stats_history}
              dailyWaterGoalMl={data.settings.daily_water_goal_ml}
              license={data.license}
              onRefresh={refreshAll}
              onGoUpgrade={() => setTab("settings")}
            />
          )}

          {tab === "settings" && (
            <SettingsLicenseView
              appVersion={data.app_version ?? "0.1.0"}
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
