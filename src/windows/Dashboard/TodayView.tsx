import React from "react";
import {
  BellOff,
  BellRing,
  Clock,
  Droplets,
  Eye,
  Footprints,
  Play,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  AppSettings,
  DailyStats,
  LicenseView,
  ReminderTask,
  SchedulerSnapshot,
} from "../../types";
import { api } from "../../lib/ipc";

interface Props {
  settings: AppSettings;
  tasks: ReminderTask[];
  todayStats: DailyStats;
  scheduler: SchedulerSnapshot;
  license: LicenseView;
  onRefresh: () => void;
  onNavigateTab: (tab: "reminders" | "workouts" | "stats" | "settings") => void;
}

function formatSecsClock(secs: number | null): string {
  if (secs === null) return "--:--";
  if (secs < 3600) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export const TodayView: React.FC<Props> = ({
  settings,
  tasks,
  todayStats,
  scheduler,
  license,
  onRefresh,
  onNavigateTab,
}) => {
  const waterPct = Math.min(
    100,
    Math.round(
      (todayStats.water_ml / Math.max(1, settings.daily_water_goal_ml)) * 100
    )
  );

  const statusMap = new Map(
    scheduler.statuses.map((st) => [st.task_id, st])
  );

  const handleQuickWater = async (ml: number) => {
    await api.quickLogWater(ml);
    onRefresh();
  };

  const handleDnd = async (mins: number | null) => {
    await api.setDndMinutes(mins);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner: Next Reminder & Quick DND */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-6 shadow-lg border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
              {scheduler.dnd_remaining_secs ? (
                <>
                  <BellOff className="w-3.5 h-3.5" /> 专注免打扰中 · 剩余{" "}
                  {formatSecsClock(scheduler.dnd_remaining_secs)}
                </>
              ) : (
                <>
                  <Timer className="w-3.5 h-3.5" /> 后台守护运行中 · 键鼠空闲{" "}
                  {scheduler.system_idle_secs}s
                </>
              )}
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              {scheduler.nearest_task_title
                ? `下次提醒：${scheduler.nearest_task_title}`
                : "当前暂无启用中的定时任务"}
            </h2>
            <p className="text-xs text-slate-300/80">
              {license.is_pro && settings.smart_idle_reset
                ? `智能感知已开启：离开电脑超过 ${Math.round(
                    settings.idle_threshold_secs / 60
                  )} 分钟将自动重置久坐间隔`
                : "弹窗置顶但绝不抢占打字焦点，关闭此窗口后依然在菜单栏/托盘极省内存运行"}
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                倒计时
              </div>
              <div className="text-4xl font-mono font-bold text-emerald-400">
                {formatSecsClock(scheduler.nearest_seconds)}
              </div>
            </div>
          </div>
        </div>

        {/* Quick DND Action Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">快捷免打扰：</span>
            {scheduler.dnd_remaining_secs ? (
              <button
                onClick={() => handleDnd(null)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" /> 立即恢复提醒
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleDnd(30)}
                  className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 transition cursor-pointer"
                >
                  暂停 30 分钟
                </button>
                <button
                  onClick={() => handleDnd(60)}
                  className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 transition cursor-pointer"
                >
                  开会免打扰 1 小时
                </button>
                <button
                  onClick={() => handleDnd(180)}
                  className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 transition cursor-pointer"
                >
                  暂停 3 小时
                </button>
              </>
            )}
          </div>

          {!license.is_pro && (
            <button
              onClick={() => onNavigateTab("settings")}
              className="text-xs text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
            >
              升级 Pro 解锁全屏会议自动静默 & 防窥光圈（¥68 终身买断）→
            </button>
          )}
        </div>
      </div>

      {/* 4 Core Daily Health Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Hydration Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                今日饮水进度
              </span>
              <Droplets className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {todayStats.water_ml}
              </span>
              <span className="text-xs text-slate-400">
                / {settings.daily_water_goal_ml} ml ({waterPct}%)
              </span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full transition-all"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex gap-2">
            <button
              onClick={() => handleQuickWater(150)}
              className="flex-1 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-100 dark:hover:bg-sky-500/20 text-sky-600 dark:text-sky-300 text-xs font-medium transition cursor-pointer"
            >
              +150ml
            </button>
            <button
              onClick={() => handleQuickWater(250)}
              className="flex-1 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-100 dark:hover:bg-sky-500/20 text-sky-600 dark:text-sky-300 text-xs font-medium transition cursor-pointer"
            >
              +250ml
            </button>
          </div>
        </div>

        {/* Eye & Micro-Blink Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                护眼远眺 & 润眼
              </span>
              <Eye className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {todayStats.eye_rest_count + (todayStats.micro_check_count ?? 0)}
              </span>
              <span className="text-xs text-slate-400">次眼部舒缓</span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              20-20-20 远眺放松睫状肌 + 18s 睑板腺挤脂润眼
            </p>
          </div>
          <button
            onClick={() => api.triggerTaskNow("builtin-eye-rest")}
            className="mt-3 w-full py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium transition cursor-pointer"
          >
            立即开启 20s 远眺
          </button>
        </div>

        {/* Cervical, Wrist & Kegel Core Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                颈椎 / 凯格尔 / 手腕
              </span>
              <Sparkles className="w-4 h-4 text-violet-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {(todayStats.cervical_count ?? 0) +
                  todayStats.kegel_count +
                  (todayStats.wrist_count ?? 0)}
              </span>
              <span className="text-xs text-slate-400">
                组（颈椎 {todayStats.cervical_count ?? 0} · 凯格尔{" "}
                {todayStats.kegel_count}）
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              收下巴与手掌抗阻护颈 · 多模式凯格尔防窥跟练
            </p>
          </div>
          <div className="mt-3 flex gap-1.5">
            <button
              onClick={() => api.triggerTaskNow("builtin-cervical")}
              className="flex-1 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-medium transition cursor-pointer"
            >
              练颈椎
            </button>
            <button
              onClick={() => api.triggerTaskNow("builtin-kegel")}
              className="flex-1 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-medium transition cursor-pointer"
            >
              练凯格尔
            </button>
          </div>
        </div>

        {/* Calf Raise, Back, Lumbar & Breathing Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                提踵 / 肩背 / 腰臀 / 呼吸
              </span>
              <Footprints className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {todayStats.calf_raise_count +
                  todayStats.standing_count +
                  (todayStats.upper_back_count ?? 0) +
                  (todayStats.breathing_count ?? 0)}
              </span>
              <span className="text-xs text-slate-400">
                次全身循环激活
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              比目鱼肌静脉泵 · W 字夹背 · 生理叹息抗脑雾
            </p>
          </div>
          <div className="mt-3 flex gap-1.5">
            <button
              onClick={() => api.triggerTaskNow("builtin-calf-raise")}
              className="flex-1 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium transition cursor-pointer"
            >
              坐姿提踵
            </button>
            <button
              onClick={() => api.triggerTaskNow("builtin-breathing")}
              className="flex-1 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium transition cursor-pointer"
            >
              生理叹息
            </button>
          </div>
        </div>
      </div>

      {/* Active Tasks Live Queue */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              运行中的提醒队列
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              点击右侧「弹窗预览」可立即测试右上角无焦点提醒卡片效果
            </p>
          </div>
          <button
            onClick={() => onNavigateTab("reminders")}
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            管理全部规则 →
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {tasks
            .filter((t) => t.enabled)
            .map((task) => {
              const st = statusMap.get(task.id);
              return (
                <div
                  key={task.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </span>
                      {st?.snoozed && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px]">
                          已推迟
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {task.trigger.type === "interval"
                        ? `每 ${task.trigger.every_minutes} 分钟循环`
                        : task.trigger.type === "fixed_time"
                          ? `定点提醒：${task.trigger.times.join("、")}`
                          : `单次倒计时 ${task.trigger.duration_minutes} 分钟`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                      <Clock className="w-3 h-3 text-emerald-500" />
                      {st?.next_fire_label ?? "--"}
                    </span>
                    <button
                      onClick={() => api.triggerTaskNow(task.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 transition cursor-pointer"
                    >
                      <Play className="w-3 h-3" /> 弹窗预览
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
