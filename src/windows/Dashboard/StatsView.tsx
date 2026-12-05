import React, { useMemo } from "react";
import { Award, Calendar, Droplets, Flame, Lock, Timer } from "lucide-react";
import { DailyStats, LicenseView, StatsHistory } from "../../types";

interface Props {
  todayStats: DailyStats;
  history: StatsHistory;
  license: LicenseView;
  onGoUpgrade: () => void;
}

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const StatsView: React.FC<Props> = ({
  todayStats,
  history,
  license,
  onGoUpgrade,
}) => {
  const {
    cells,
    totalCompleted,
    totalWaterLiters,
    totalMinutes,
    streakDays,
  } = useMemo(() => {
    const days = 112; // 16 weeks clean grid (16 cols x 7 rows)
    const now = new Date();
    const grid: { date: string; count: number; water: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = formatDateKey(d);
      const st = history[k];
      grid.push({
        date: k,
        count: st?.completed_total ?? 0,
        water: st?.water_ml ?? 0,
      });
    }

    let sumCompleted = 0;
    let sumWaterMl = 0;
    let sumSecs = 0;
    Object.values(history).forEach((st) => {
      sumCompleted += st.completed_total;
      sumWaterMl += st.water_ml;
      sumSecs += st.active_seconds_trained;
    });

    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = formatDateKey(d);
      if ((history[k]?.completed_total ?? 0) > 0) {
        streak += 1;
      } else if (i > 0) {
        break;
      }
    }

    return {
      cells: grid,
      totalCompleted: sumCompleted,
      totalWaterLiters: (sumWaterMl / 1000).toFixed(1),
      totalMinutes: Math.max(
        1,
        Math.round(sumSecs / 60)
      ),
      streakDays: streak,
    };
  }, [history]);

  const levelClass = (count: number) => {
    if (count <= 0) return "bg-slate-100 dark:bg-slate-800/80";
    if (count <= 2) return "bg-emerald-200 dark:bg-emerald-900/70";
    if (count <= 5) return "bg-emerald-400 dark:bg-emerald-700";
    if (count <= 9) return "bg-emerald-500 dark:bg-emerald-500";
    return "bg-emerald-600 dark:bg-emerald-400";
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>连续健康打卡</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {streakDays} <span className="text-xs font-normal text-slate-400">天</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>累计完成微习惯</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalCompleted}{" "}
            <span className="text-xs font-normal text-slate-400">次</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>累计饮水总量</span>
            <Droplets className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalWaterLiters}{" "}
            <span className="text-xs font-normal text-slate-400">升 (L)</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>专项跟练时长</span>
            <Timer className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {Object.values(history).some((h) => h.active_seconds_trained > 0)
              ? totalMinutes
              : 0}{" "}
            <span className="text-xs font-normal text-slate-400">分钟</span>
          </div>
        </div>
      </div>

      {/* Today Breakdown */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
          今日各项目完成明细（{todayStats.date}）
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {[
            ["饮水累计", `${todayStats.water_ml} ml`, "text-sky-500"],
            ["护眼远眺", `${todayStats.eye_rest_count} 次`, "text-emerald-500"],
            ["凯格尔训练", `${todayStats.kegel_count} 组`, "text-violet-500"],
            ["提踵激活", `${todayStats.calf_raise_count} 组`, "text-amber-500"],
            [
              "起身 & 自定义",
              `${todayStats.standing_count + todayStats.custom_count} 次`,
              "text-rose-500",
            ],
          ].map(([label, val, color]) => (
            <div
              key={label}
              className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"
            >
              <div className={`text-lg font-bold ${color}`}>{val}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 16-Week Habit Heatmap (Pro Feature with clean preview) */}
      <div className="relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              近 16 周健康微习惯热力图
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>少</span>
            {[0, 1, 4, 7, 10].map((n) => (
              <span
                key={n}
                className={`w-3 h-3 rounded-xs ${levelClass(n)}`}
              />
            ))}
            <span>多</span>
          </div>
        </div>

        <div
          className={`grid grid-flow-col grid-rows-7 gap-1.5 justify-start overflow-x-auto py-1 ${
            !license.is_pro ? "blur-[2px] opacity-60 pointer-events-none" : ""
          }`}
        >
          {cells.map((c) => (
            <div
              key={c.date}
              title={`${c.date}：完成 ${c.count} 次 · 饮水 ${c.water} ml`}
              className={`w-3.5 h-3.5 rounded-[3px] transition ${levelClass(
                c.count
              )}`}
            />
          ))}
        </div>

        {!license.is_pro && (
          <div className="absolute inset-0 bg-white/45 dark:bg-slate-950/55 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl px-6 py-4 max-w-sm space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                <Lock className="w-3.5 h-3.5" /> Pro 专属长期健康趋势与热力图
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                一次买断 ¥68（支持 3 台设备），永久解锁完整历史统计热力图、防窥光圈与全部进阶训练模式。
              </p>
              <button
                onClick={onGoUpgrade}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                前往解锁 Pro 终身版
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
