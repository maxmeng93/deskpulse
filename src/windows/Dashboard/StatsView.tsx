import React, { useMemo, useState } from "react";
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Droplets,
  Flame,
  Lock,
  Play,
  Plus,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import {
  DailyStats,
  LicenseView,
  StatsHistory,
  TaskKind,
} from "../../types";
import { api } from "../../lib/ipc";
import { EXERCISE_GUIDES } from "../../lib/builtinTemplates";

interface Props {
  todayStats: DailyStats;
  history: StatsHistory;
  dailyWaterGoalMl: number;
  license: LicenseView;
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

type RangeKey = "today" | "7d" | "30d" | "all";
type ChartTab = "workout" | "water" | "hourly";

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDurationReadable(totalSecs: number): string {
  if (totalSecs <= 0) return "0 分钟";
  if (totalSecs < 60) return `${totalSecs} 秒`;
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  if (mins < 60) {
    return secs > 0 ? `${mins}分${secs}秒` : `${mins} 分钟`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}小时${remMins}分`;
}

function countBodyWorkouts(st?: DailyStats): number {
  if (!st) return 0;
  return (
    (st.cervical_count ?? 0) +
    (st.kegel_count ?? 0) +
    (st.calf_raise_count ?? 0) +
    (st.wrist_count ?? 0) +
    (st.upper_back_count ?? 0) +
    (st.standing_count ?? 0) +
    (st.breathing_count ?? 0) +
    (st.eye_rest_count ?? 0) +
    (st.micro_check_count ?? 0)
  );
}

const WORKOUT_CATALOG: {
  kind: TaskKind;
  taskId: string;
  label: string;
  emoji: string;
  barClass: string;
  defaultSecs: number;
  getter: (s: DailyStats) => number;
}[] = [
  {
    kind: "cervical",
    taskId: "builtin-cervical",
    label: "颈椎深度康复",
    emoji: "🧘",
    barClass: "from-emerald-500 to-teal-400",
    defaultSecs: 48,
    getter: (s) => s.cervical_count ?? 0,
  },
  {
    kind: "kegel",
    taskId: "builtin-kegel",
    label: "凯格尔盆底肌",
    emoji: "✨",
    barClass: "from-violet-500 to-purple-400",
    defaultSecs: 72,
    getter: (s) => s.kegel_count ?? 0,
  },
  {
    kind: "calf_raise",
    taskId: "builtin-calf-raise",
    label: "提踵比目鱼肌",
    emoji: "🦶",
    barClass: "from-amber-500 to-orange-400",
    defaultSecs: 90,
    getter: (s) => s.calf_raise_count ?? 0,
  },
  {
    kind: "eye_rest",
    taskId: "builtin-eye-rest",
    label: "20-20-20 护眼远眺",
    emoji: "👀",
    barClass: "from-sky-500 to-cyan-400",
    defaultSecs: 20,
    getter: (s) => s.eye_rest_count ?? 0,
  },
  {
    kind: "wrist",
    taskId: "builtin-wrist",
    label: "手腕腱鞘舒缓",
    emoji: "🖐️",
    barClass: "from-indigo-500 to-sky-400",
    defaultSecs: 48,
    getter: (s) => s.wrist_count ?? 0,
  },
  {
    kind: "upper_back",
    taskId: "builtin-upper-back",
    label: "W 字夹背开胸",
    emoji: "🦅",
    barClass: "from-teal-500 to-emerald-400",
    defaultSecs: 40,
    getter: (s) => s.upper_back_count ?? 0,
  },
  {
    kind: "standing",
    taskId: "builtin-standing",
    label: "腰椎减压唤臀",
    emoji: "🦴",
    barClass: "from-rose-500 to-pink-400",
    defaultSecs: 45,
    getter: (s) => s.standing_count ?? 0,
  },
  {
    kind: "breathing",
    taskId: "builtin-breathing",
    label: "生理叹息呼吸",
    emoji: "🌬️",
    barClass: "from-cyan-500 to-blue-400",
    defaultSecs: 45,
    getter: (s) => s.breathing_count ?? 0,
  },
  {
    kind: "micro_check",
    taskId: "builtin-micro-check",
    label: "睑板腺润眼松颌",
    emoji: "😌",
    barClass: "from-lime-500 to-emerald-400",
    defaultSecs: 18,
    getter: (s) => s.micro_check_count ?? 0,
  },
];

export const StatsView: React.FC<Props> = ({
  todayStats,
  history,
  dailyWaterGoalMl,
  license,
  onRefresh,
  onGoUpgrade,
}) => {
  const [range, setRange] = useState<RangeKey>("7d");
  const [chartTab, setChartTab] = useState<ChartTab>("workout");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualKind, setManualKind] = useState<TaskKind>("cervical");
  const [manualSecs, setManualSecs] = useState<number>(48);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Merge todayStats into history map so today's live changes are always reflected
  const mergedHistory = useMemo<StatsHistory>(() => {
    return {
      ...history,
      [todayStats.date]: todayStats,
    };
  }, [history, todayStats]);

  // Compute streaks, period slice, daily series, category totals, 6-axis radar & hourly histogram
  const analytics = useMemo(() => {
    const now = new Date();
    const todayKey = formatDateKey(now);

    // 1. Current & Best Streaks + Active Days
    let currentStreak = 0;
    for (let i = 0; i < 400; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = formatDateKey(d);
      if ((mergedHistory[k]?.completed_total ?? 0) > 0) {
        currentStreak += 1;
      } else if (i > 0) {
        break;
      }
    }

    const sortedKeys = Object.keys(mergedHistory).sort();
    let bestStreak = currentStreak;
    let running = 0;
    let prevDate: Date | null = null;
    let totalActiveDays = 0;

    sortedKeys.forEach((k) => {
      const st = mergedHistory[k];
      if ((st?.completed_total ?? 0) > 0) {
        totalActiveDays += 1;
        const curDate = new Date(`${k}T00:00:00`);
        if (
          prevDate &&
          Math.round((curDate.getTime() - prevDate.getTime()) / 86400000) === 1
        ) {
          running += 1;
        } else {
          running = 1;
        }
        if (running > bestStreak) bestStreak = running;
        prevDate = curDate;
      } else {
        running = 0;
        prevDate = null;
      }
    });

    // 2. Collect DailyStats records within selected range
    const periodDays: { date: string; shortLabel: string; stat: DailyStats }[] =
      [];
    if (range === "today") {
      periodDays.push({
        date: todayKey,
        shortLabel: "今日",
        stat: mergedHistory[todayKey] ?? todayStats,
      });
    } else if (range === "7d" || range === "30d") {
      const len = range === "7d" ? 7 : 30;
      for (let i = len - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const k = formatDateKey(d);
        periodDays.push({
          date: k,
          shortLabel: `${d.getMonth() + 1}/${d.getDate()}`,
          stat: mergedHistory[k] ?? {
            date: k,
            water_ml: 0,
            completed_total: 0,
            eye_rest_count: 0,
            cervical_count: 0,
            wrist_count: 0,
            upper_back_count: 0,
            standing_count: 0,
            kegel_count: 0,
            calf_raise_count: 0,
            breathing_count: 0,
            micro_check_count: 0,
            custom_count: 0,
            active_seconds_trained: 0,
          },
        });
      }
    } else {
      // "all": show last 14 days in bar chart, aggregate all history for totals
      const keys = sortedKeys.length > 0 ? sortedKeys : [todayKey];
      keys.forEach((k) => {
        const [, m, day] = k.split("-");
        periodDays.push({
          date: k,
          shortLabel: `${Number(m)}/${Number(day)}`,
          stat: mergedHistory[k],
        });
      });
    }

    // 14-day or 7-day chart series (always crisp to visualize)
    const chartSeriesDays =
      range === "30d"
        ? periodDays.slice(-14)
        : range === "all"
          ? (() => {
              const arr = [];
              for (let i = 13; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(now.getDate() - i);
                const k = formatDateKey(d);
                arr.push({
                  date: k,
                  shortLabel: `${d.getMonth() + 1}/${d.getDate()}`,
                  stat: mergedHistory[k] ?? ({ date: k } as DailyStats),
                });
              }
              return arr;
            })()
          : range === "today"
            ? (() => {
                const arr = [];
                for (let i = 6; i >= 0; i--) {
                  const d = new Date(now);
                  d.setDate(now.getDate() - i);
                  const k = formatDateKey(d);
                  arr.push({
                    date: k,
                    shortLabel:
                      i === 0 ? "今日" : `${d.getMonth() + 1}/${d.getDate()}`,
                    stat: mergedHistory[k] ?? ({ date: k } as DailyStats),
                  });
                }
                return arr;
              })()
            : periodDays;

    // 3. Aggregate Period Totals
    let sumTrainedSecs = 0;
    let sumWorkoutSets = 0;
    let sumCompletedAll = 0;
    let sumWaterMl = 0;
    let waterGoalMetDays = 0;
    const hourlyAgg = new Array<number>(24).fill(0);

    const catCounts = new Map<TaskKind, number>();
    WORKOUT_CATALOG.forEach((c) => catCounts.set(c.kind, 0));
    let sumCustomCount = 0;

    periodDays.forEach(({ stat }) => {
      sumTrainedSecs += stat.active_seconds_trained ?? 0;
      sumWorkoutSets += countBodyWorkouts(stat);
      sumCompletedAll += stat.completed_total ?? 0;
      sumWaterMl += stat.water_ml ?? 0;
      if ((stat.water_ml ?? 0) >= Math.max(500, dailyWaterGoalMl)) {
        waterGoalMetDays += 1;
      }
      sumCustomCount += stat.custom_count ?? 0;

      WORKOUT_CATALOG.forEach((c) => {
        catCounts.set(c.kind, (catCounts.get(c.kind) ?? 0) + c.getter(stat));
      });

      if (stat.hourly_counts && stat.hourly_counts.length > 0) {
        stat.hourly_counts.forEach((cnt, h) => {
          if (h < 24) hourlyAgg[h] += cnt;
        });
      }
    });

    // 4. Category Leaderboard rows (bar scaled relative to top category for crisp visual contrast)
    const maxCatCount = Math.max(
      1,
      ...Array.from(catCounts.values())
    );
    const leaderboard = WORKOUT_CATALOG.map((item) => {
      const count = catCounts.get(item.kind) ?? 0;
      const pct =
        sumWorkoutSets > 0 ? Math.round((count / sumWorkoutSets) * 100) : 0;
      const barWidthPct =
        count > 0 ? Math.max(8, Math.round((count / maxCatCount) * 100)) : 0;
      return {
        ...item,
        count,
        pct,
        barWidthPct,
      };
    }).sort((a, b) => b.count - a.count);

    // 5. 6-Axis Body Guard Radar Scores (0..100 normalized against healthy target for the range)
    const daysFactor =
      range === "today" ? 1 : range === "7d" ? 5 : range === "30d" ? 20 : Math.max(1, totalActiveDays);

    const scoreNorm = (raw: number, targetPerDay: number) =>
      Math.min(100, Math.round((raw / Math.max(1, targetPerDay * daysFactor)) * 100));

    const eyeRaw =
      (catCounts.get("eye_rest") ?? 0) + (catCounts.get("micro_check") ?? 0);
    const neckWristRaw =
      (catCounts.get("cervical") ?? 0) + (catCounts.get("wrist") ?? 0);
    const upperBackRaw = catCounts.get("upper_back") ?? 0;
    const lumbarRaw = catCounts.get("standing") ?? 0;
    const pelvicRaw = catCounts.get("kegel") ?? 0;
    const lowerBreathRaw =
      (catCounts.get("calf_raise") ?? 0) + (catCounts.get("breathing") ?? 0);

    const radarAxes = [
      {
        key: "eye",
        label: "视觉护眼",
        score: scoreNorm(eyeRaw, 4),
        raw: eyeRaw,
        recommendTaskId: "builtin-eye-rest",
      },
      {
        key: "neck_wrist",
        label: "颈椎手腕",
        score: scoreNorm(neckWristRaw, 2),
        raw: neckWristRaw,
        recommendTaskId: "builtin-cervical",
      },
      {
        key: "thoracic",
        label: "胸背体态",
        score: scoreNorm(upperBackRaw, 1),
        raw: upperBackRaw,
        recommendTaskId: "builtin-upper-back",
      },
      {
        key: "lumbar",
        label: "腰臀减压",
        score: scoreNorm(lumbarRaw, 1),
        raw: lumbarRaw,
        recommendTaskId: "builtin-standing",
      },
      {
        key: "pelvic",
        label: "盆底核心",
        score: scoreNorm(pelvicRaw, 2),
        raw: pelvicRaw,
        recommendTaskId: "builtin-kegel",
      },
      {
        key: "circulation",
        label: "下肢与呼吸",
        score: scoreNorm(lowerBreathRaw, 2),
        raw: lowerBreathRaw,
        recommendTaskId: "builtin-calf-raise",
      },
    ];

    const weakestAxis = [...radarAxes].sort((a, b) => a.score - b.score)[0];

    // 6. 16-week Heatmap (112 days)
    const heatmapCells: { date: string; count: number; sets: number; water: number }[] = [];
    for (let i = 111; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = formatDateKey(d);
      const st = mergedHistory[k];
      heatmapCells.push({
        date: k,
        count: st?.completed_total ?? 0,
        sets: countBodyWorkouts(st),
        water: st?.water_ml ?? 0,
      });
    }

    return {
      currentStreak,
      bestStreak,
      totalActiveDays,
      periodDaysCount: periodDays.length,
      chartSeriesDays,
      sumTrainedSecs,
      sumWorkoutSets,
      sumCompletedAll: Math.max(sumCompletedAll, sumWorkoutSets + sumCustomCount),
      sumCustomCount,
      sumWaterMl,
      waterGoalMetDays,
      hourlyAgg,
      leaderboard,
      radarAxes,
      weakestAxis,
      heatmapCells,
    };
  }, [mergedHistory, range, dailyWaterGoalMl, todayStats]);

  const handleSelectRange = (nextRange: RangeKey) => {
    if ((nextRange === "30d" || nextRange === "all") && !license.is_pro) {
      onGoUpgrade();
      return;
    }
    setHoveredBarIdx(null);
    setRange(nextRange);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const spec = WORKOUT_CATALOG.find((c) => c.kind === manualKind);
    const guide = EXERCISE_GUIDES[manualKind];
    await api.logManualWorkout({
      kind: manualKind,
      title: spec?.label ?? guide?.name ?? "自主加练",
      modeName: "手动补记打卡",
      durationSecs: Math.max(5, manualSecs),
    });
    setShowManualModal(false);
    onRefresh();
  };

  const handleExportCsv = () => {
    if (!license.is_pro) {
      onGoUpgrade();
      return;
    }
    const headers = [
      "日期",
      "总打卡次数",
      "锻炼时长(秒)",
      "饮水(ml)",
      "颈椎康复",
      "凯格尔",
      "提踵激活",
      "手腕腱鞘",
      "W字夹背",
      "腰臀减压",
      "生理叹息",
      "护眼远眺",
      "润眼松颌",
      "自定义",
    ];
    const rows = Object.keys(mergedHistory)
      .sort()
      .map((k) => {
        const s = mergedHistory[k];
        return [
          k,
          s.completed_total ?? 0,
          s.active_seconds_trained ?? 0,
          s.water_ml ?? 0,
          s.cervical_count ?? 0,
          s.kegel_count ?? 0,
          s.calf_raise_count ?? 0,
          s.wrist_count ?? 0,
          s.upper_back_count ?? 0,
          s.standing_count ?? 0,
          s.breathing_count ?? 0,
          s.eye_rest_count ?? 0,
          s.micro_check_count ?? 0,
          s.custom_count ?? 0,
        ].join(",");
      });
    const csv = `\uFEFF${headers.join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deskpulse-workout-stats-${todayStats.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportToast("已导出锻炼统计 CSV 报表");
    window.setTimeout(() => setExportToast(null), 2600);
  };

  const levelClass = (count: number) => {
    if (count <= 0) return "bg-slate-100 dark:bg-slate-800/80";
    if (count <= 2) return "bg-emerald-200 dark:bg-emerald-900/70";
    if (count <= 5) return "bg-emerald-400 dark:bg-emerald-700";
    if (count <= 9) return "bg-emerald-500 dark:bg-emerald-500";
    return "bg-emerald-600 dark:bg-emerald-400";
  };

  // Hexagonal Radar Polygon Helper (center 110, 102, radius 68)
  const radarGeometry = useMemo(() => {
    const cx = 115;
    const cy = 100;
    const maxR = 66;
    const angles = analytics.radarAxes.map(
      (_, idx) => -Math.PI / 2 + (idx * Math.PI * 2) / 6
    );

    const ringPoints = (frac: number) =>
      angles
        .map(
          (a) =>
            `${(cx + Math.cos(a) * maxR * frac).toFixed(1)},${(
              cy +
              Math.sin(a) * maxR * frac
            ).toFixed(1)}`
        )
        .join(" ");

    const dataPts = analytics.radarAxes.map((ax, idx) => {
      // Minimum visual floor 12% when raw > 0 or 8% baseline so polygon shape is visible
      const norm = ax.score > 0 ? Math.max(0.18, ax.score / 100) : 0.08;
      return {
        x: cx + Math.cos(angles[idx]) * maxR * norm,
        y: cy + Math.sin(angles[idx]) * maxR * norm,
        lx: cx + Math.cos(angles[idx]) * (maxR + 22),
        ly: cy + Math.sin(angles[idx]) * (maxR + 18),
        ...ax,
      };
    });

    return {
      cx,
      cy,
      angles,
      maxR,
      rings: [0.33, 0.66, 1].map(ringPoints),
      polygon: dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      dataPts,
    };
  }, [analytics.radarAxes]);

  const todayLogs = useMemo(
    () => [...(todayStats.logs ?? [])].reverse(),
    [todayStats.logs]
  );

  return (
    <div className="space-y-5">
      {/* Top Control Bar: Time Range Filter + Manual Log & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          {(
            [
              { key: "today", label: "今日", pro: false },
              { key: "7d", label: "近 7 天", pro: false },
              { key: "30d", label: "近 30 天", pro: true },
              { key: "all", label: "全部累计", pro: true },
            ] as const
          ).map((item) => {
            const active = range === item.key;
            const locked = item.pro && !license.is_pro;
            return (
              <button
                key={item.key}
                onClick={() => handleSelectRange(item.key)}
                className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {locked && <Lock className="w-3 h-3 opacity-70" />}
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {exportToast && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              ✓ {exportToast}
            </span>
          )}
          <button
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> 补记一次训练
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            {!license.is_pro && <Lock className="w-3 h-3 text-amber-500" />}
            <Download className="w-3.5 h-3.5" /> 导出 CSV
          </button>
        </div>
      </div>

      {/* 4 High-Signal KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>连续健康打卡</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.currentStreak}{" "}
            <span className="text-xs font-normal text-slate-400">天</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            最长纪录 {analytics.bestStreak} 天 · 累计活跃 {analytics.totalActiveDays} 天
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>专项锻炼时长</span>
            <Timer className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatDurationReadable(analytics.sumTrainedSecs)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            日均跟练{" "}
            {Math.round(
              analytics.sumTrainedSecs / Math.max(1, analytics.periodDaysCount)
            )}
            s · 精准改善久坐僵硬
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>完成锻炼总组数</span>
            <Award className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.sumWorkoutSets}{" "}
            <span className="text-xs font-normal text-slate-400">组动作</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            含自定义提醒共完成 {analytics.sumCompletedAll} 次微习惯
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>周期饮水与达标</span>
            <Droplets className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.sumWaterMl >= 1000
              ? `${(analytics.sumWaterMl / 1000).toFixed(1)} L`
              : `${analytics.sumWaterMl} ml`}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            达标 {analytics.waterGoalMetDays} / {analytics.periodDaysCount} 天（目标{" "}
            {dailyWaterGoalMl}ml/日）
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Trend Bar Chart (Left 3/5) + 6-Axis Body Guard Radar (Right 2/5) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left 3/5: Multi-Mode Trend Chart */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {chartTab === "workout"
                  ? "每日专项锻炼趋势"
                  : chartTab === "water"
                    ? "每日饮水达标趋势"
                    : "工位全天活跃时段分布 (08:00~23:00)"}
              </h3>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px]">
              {(
                [
                  ["workout", "锻炼组数"],
                  ["water", "饮水毫升"],
                  ["hourly", "时段节律"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => {
                    setHoveredBarIdx(null);
                    setChartTab(k);
                  }}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    chartTab === k
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {chartTab === "hourly" ? (
            /* Hourly Distribution Histogram (8:00 to 23:00 office hours) */
            <div className="space-y-3">
              <div className="h-44 flex items-end gap-1.5 pt-6 px-1">
                {Array.from({ length: 16 }, (_, idx) => idx + 8).map((hour) => {
                  const val = analytics.hourlyAgg[hour] ?? 0;
                  const maxH = Math.max(
                    3,
                    ...analytics.hourlyAgg.slice(8, 24)
                  );
                  const heightPct = Math.max(6, Math.round((val / maxH) * 100));
                  return (
                    <div
                      key={hour}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      <span className="text-[10px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition">
                        {val}
                      </span>
                      <div className="w-full h-32 flex items-end justify-center">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full max-w-[18px] rounded-t-md transition-all ${
                            val > 0
                              ? "bg-gradient-to-t from-emerald-500 to-teal-300"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {hour}h
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 text-center">
                展示每天 08:00 ~ 23:00 各整点完成的健康微运动与补水频次，帮你发现久坐不动盲区
              </p>
            </div>
          ) : (
            /* Daily Workout Sets or Water Bar Chart */
            <div className="space-y-3">
              {(() => {
                const series = analytics.chartSeriesDays;
                const values = series.map((d) =>
                  chartTab === "workout"
                    ? countBodyWorkouts(d.stat)
                    : d.stat.water_ml ?? 0
                );
                const maxVal =
                  chartTab === "workout"
                    ? Math.max(5, ...values)
                    : Math.max(dailyWaterGoalMl, ...values, 1000);
                const activeIdx =
                  hoveredBarIdx !== null ? hoveredBarIdx : series.length - 1;
                const activeItem = series[activeIdx];

                return (
                  <>
                    {/* Hover Inspector Pill */}
                    {activeItem && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {activeItem.date}（{activeItem.shortLabel}）
                        </span>
                        <span className="text-slate-500 dark:text-slate-300 font-mono">
                          锻炼{" "}
                          <strong className="text-emerald-500">
                            {countBodyWorkouts(activeItem.stat)}
                          </strong>{" "}
                          组 · 时长{" "}
                          <strong className="text-emerald-500">
                            {formatDurationReadable(
                              activeItem.stat.active_seconds_trained ?? 0
                            )}
                          </strong>{" "}
                          · 饮水{" "}
                          <strong className="text-sky-500">
                            {activeItem.stat.water_ml ?? 0}ml
                          </strong>
                        </span>
                      </div>
                    )}

                    <div className="relative h-40 flex items-end gap-2 pt-3 px-1">
                      {/* Water Goal Dashed Reference Line */}
                      {chartTab === "water" && (
                        <div
                          style={{
                            bottom: `${Math.min(
                              92,
                              Math.round((dailyWaterGoalMl / maxVal) * 82) + 14
                            )}%`,
                          }}
                          className="absolute inset-x-1 border-t border-dashed border-sky-400/50 pointer-events-none flex justify-end"
                        >
                          <span className="text-[9px] text-sky-400 -mt-3.5 bg-white dark:bg-slate-900 px-1">
                            目标 {dailyWaterGoalMl}ml
                          </span>
                        </div>
                      )}

                      {series.map((item, idx) => {
                        const v = values[idx];
                        const pct = Math.max(6, Math.round((v / maxVal) * 100));
                        const isSelected = activeIdx === idx;
                        return (
                          <div
                            key={item.date}
                            onMouseEnter={() => setHoveredBarIdx(idx)}
                            className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
                          >
                            <div className="w-full h-28 flex items-end justify-center">
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full max-w-[24px] rounded-t-lg transition-all ${
                                  v === 0
                                    ? "bg-slate-100 dark:bg-slate-800"
                                    : chartTab === "workout"
                                      ? isSelected
                                        ? "bg-gradient-to-t from-emerald-500 to-emerald-300 shadow-sm"
                                        : "bg-emerald-500/70 hover:bg-emerald-500"
                                      : isSelected
                                        ? "bg-gradient-to-t from-sky-500 to-cyan-300 shadow-sm"
                                        : "bg-sky-500/70 hover:bg-sky-500"
                                }`}
                              />
                            </div>
                            <span
                              className={`text-[10px] font-mono truncate max-w-full ${
                                isSelected
                                  ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                                  : "text-slate-400"
                              }`}
                            >
                              {item.shortLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* Right 2/5: 6-Axis Sedentary Body Guard Radar + Smart Coach Tip */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900 text-white p-5 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold">久坐六维身体守护雷达</h3>
            </div>
            <span className="text-[10px] text-slate-400">均衡度评估</span>
          </div>

          <div className="my-1 flex items-center justify-center">
            <svg viewBox="0 0 230 200" className="w-56 h-48">
              {/* Concentric Hexagonal Webs */}
              {radarGeometry.rings.map((pts, i) => (
                <polygon
                  key={i}
                  points={pts}
                  fill="none"
                  stroke="rgba(148,163,184,0.2)"
                  strokeWidth="1"
                />
              ))}
              {/* 6 Spokes */}
              {radarGeometry.angles.map((a, i) => (
                <line
                  key={i}
                  x1={radarGeometry.cx}
                  y1={radarGeometry.cy}
                  x2={radarGeometry.cx + Math.cos(a) * radarGeometry.maxR}
                  y2={radarGeometry.cy + Math.sin(a) * radarGeometry.maxR}
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="1"
                />
              ))}
              {/* Active Radar Area */}
              <polygon
                points={radarGeometry.polygon}
                fill="rgba(16,185,129,0.28)"
                stroke="#34D399"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Vertices & Labels */}
              {radarGeometry.dataPts.map((pt) => (
                <g key={pt.key}>
                  <circle cx={pt.x} cy={pt.y} r="3.2" fill="#6EE7B7" />
                  <text
                    x={pt.lx}
                    y={pt.ly + 3}
                    textAnchor="middle"
                    className="fill-slate-300 text-[9.5px] font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Actionable Weak-Spot Coach Card */}
          {analytics.weakestAxis && (
            <div className="rounded-xl bg-white/6 border border-white/10 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-300">
                  短板提醒：{analytics.weakestAxis.label}（{analytics.weakestAxis.raw} 次）
                </div>
                <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                  点击右侧练一组即可补齐全身防护均衡度
                </p>
              </div>
              <button
                onClick={() =>
                  api.triggerTaskNow(analytics.weakestAxis.recommendTaskId)
                }
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-semibold transition cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" /> 练一组
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 9-Category Exercise Breakdown Leaderboard */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              各部位专项锻炼完成分布
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              统计周期内全部 9 大专项跟练动作的累计组数与构成比例，支持一键发起跟练
            </p>
          </div>
          {analytics.sumCustomCount > 0 && (
            <span className="text-xs text-slate-400">
              另完成场景/自定义提醒 {analytics.sumCustomCount} 次
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
          {analytics.leaderboard.map((item) => (
            <div
              key={item.kind}
              className="flex items-center gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
            >
              <span className="text-base shrink-0">{item.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.label}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-900 dark:text-white">
                      {item.count}
                    </strong>{" "}
                    组 ({item.pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{
                      width: `${item.barWidthPct}%`,
                    }}
                    className={`h-full rounded-full bg-gradient-to-r ${item.barClass} transition-all`}
                  />
                </div>
              </div>
              <button
                onClick={() => api.triggerTaskNow(item.taskId)}
                title={`立即跟练 ${item.label}`}
                className="shrink-0 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-300 text-[11px] text-slate-600 dark:text-slate-300 transition cursor-pointer"
              >
                去练
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Split: Today's Chronological Workout Feed + 16-Week Habit Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Today's Workout Log Timeline (2/5) */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                今日锻炼流水（{todayStats.date}）
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">
              共 {todayLogs.length} 条记录
            </span>
          </div>

          {todayLogs.length === 0 ? (
            <div className="flex-1 py-8 text-center flex flex-col items-center justify-center space-y-2 text-slate-400">
              <Clock className="w-6 h-6 opacity-60" />
              <p className="text-xs">今天还没有产生跟练或补水流水记录</p>
              <button
                onClick={() => setShowManualModal(true)}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                + 补记刚刚完成的一组动作
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {todayLogs.map((log, i) => (
                <div
                  key={`${log.time}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {log.time}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {log.title}
                      </div>
                      {log.mode_name && (
                        <div className="text-[10px] text-slate-400 truncate">
                          {log.mode_name}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    {log.water_ml > 0
                      ? `+${log.water_ml}ml`
                      : log.duration_secs > 0
                        ? `${log.duration_secs}s`
                        : "已打卡"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 16-Week Habit Heatmap (3/5) */}
        <div className="lg:col-span-3 relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                近 16 周长期坚持热力图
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
            className={`flex items-center gap-2 overflow-x-auto py-2 ${
              !license.is_pro ? "blur-[2px] opacity-60 pointer-events-none" : ""
            }`}
          >
            <div className="grid grid-rows-7 gap-1.5 text-[9px] text-slate-400 pr-1 select-none">
              <span>一</span>
              <span></span>
              <span>三</span>
              <span></span>
              <span>五</span>
              <span></span>
              <span>日</span>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 justify-start">
              {analytics.heatmapCells.map((c) => (
                <div
                  key={c.date}
                  title={`${c.date}：锻炼 ${c.sets} 组 · 总打卡 ${c.count} 次 · 饮水 ${c.water} ml`}
                  className={`w-3.5 h-3.5 rounded-[3px] transition ${levelClass(
                    c.count
                  )}`}
                />
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-2">
            每一个亮起的绿色方块，都代表你在繁忙工作里认真照顾了一次自己的脊椎、眼睛与血液循环
          </p>

          {!license.is_pro && (
            <div className="absolute inset-0 bg-white/45 dark:bg-slate-950/55 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl px-5 py-3.5 max-w-xs space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                  <Lock className="w-3.5 h-3.5" /> 解锁年度热力图 & 30天/全量报表
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  今日与近 7 天锻炼统计永久免费；¥68 买断 Pro 解锁完整热力图、CSV 导出与全部进阶模式。
                </p>
                <button
                  onClick={onGoUpgrade}
                  className="w-full py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  前往解锁 Pro 终身版
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Manual Workout Log Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleManualSubmit}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                手动补记一次自主训练
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  选择刚刚完成的锻炼项目
                </label>
                <select
                  value={manualKind}
                  onChange={(e) => {
                    const nextK = e.target.value as TaskKind;
                    setManualKind(nextK);
                    const found = WORKOUT_CATALOG.find((c) => c.kind === nextK);
                    if (found) setManualSecs(found.defaultSecs);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                >
                  {WORKOUT_CATALOG.map((c) => (
                    <option key={c.kind} value={c.kind}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  训练时长（秒）
                </label>
                <input
                  type="number"
                  min={5}
                  max={1800}
                  value={manualSecs}
                  onChange={(e) =>
                    setManualSecs(Math.max(5, Number(e.target.value) || 30))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="px-4 py-1.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                记入今日统计
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
