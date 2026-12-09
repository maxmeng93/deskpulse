import React, { useMemo, useState } from "react";
import { Check, Download, Lock, Play, Plus, X } from "lucide-react";
import {
  AppLocale,
  DailyStats,
  LicenseView,
  StatsHistory,
  TaskKind,
} from "../../types";
import { api } from "../../lib/ipc";
import {
  formatDurationCompact,
  getDict,
  getModuleShortName,
  resolveTaskCopy,
} from "../../i18n";
import { ModuleIcon } from "../../components/icons/DeskPulseIcons";

interface Props {
  locale: AppLocale;
  todayStats: DailyStats;
  history: StatsHistory;
  dailyWaterGoalMl: number;
  license: LicenseView;
  onRefresh: () => void;
  onGoUpgrade: () => void;
  onOpenWorkoutKind?: (kind: TaskKind) => void;
}

type RangeKey = "today" | "7d" | "30d" | "all";
type ChartTab = "workout" | "water" | "hourly";

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function countBodyWorkouts(st?: DailyStats): number {
  if (!st) return 0;
  return (
    (st.cervical_count ?? 0) +
    (st.kegel_count ?? 0) +
    (st.calf_raise_count ?? 0) +
    (st.chair_squat_count ?? 0) +
    (st.wrist_count ?? 0) +
    (st.upper_back_count ?? 0) +
    (st.thoracic_rotation_count ?? 0) +
    (st.standing_count ?? 0) +
    (st.hip_flexor_count ?? 0) +
    (st.ankle_pump_count ?? 0) +
    (st.breathing_count ?? 0) +
    (st.eye_rest_count ?? 0) +
    (st.micro_check_count ?? 0)
  );
}

const WORKOUT_CATALOG: {
  kind: TaskKind;
  taskId: string;
  defaultSecs: number;
  getter: (s: DailyStats) => number;
}[] = [
  {
    kind: "cervical",
    taskId: "builtin-cervical",
    defaultSecs: 48,
    getter: (s) => s.cervical_count ?? 0,
  },
  {
    kind: "kegel",
    taskId: "builtin-kegel",
    defaultSecs: 72,
    getter: (s) => s.kegel_count ?? 0,
  },
  {
    kind: "calf_raise",
    taskId: "builtin-calf-raise",
    defaultSecs: 90,
    getter: (s) => s.calf_raise_count ?? 0,
  },
  {
    kind: "eye_rest",
    taskId: "builtin-eye-rest",
    defaultSecs: 20,
    getter: (s) => s.eye_rest_count ?? 0,
  },
  {
    kind: "wrist",
    taskId: "builtin-wrist",
    defaultSecs: 48,
    getter: (s) => s.wrist_count ?? 0,
  },
  {
    kind: "upper_back",
    taskId: "builtin-upper-back",
    defaultSecs: 40,
    getter: (s) => s.upper_back_count ?? 0,
  },
  {
    kind: "standing",
    taskId: "builtin-standing",
    defaultSecs: 45,
    getter: (s) => s.standing_count ?? 0,
  },
  {
    kind: "breathing",
    taskId: "builtin-breathing",
    defaultSecs: 45,
    getter: (s) => s.breathing_count ?? 0,
  },
  {
    kind: "micro_check",
    taskId: "builtin-micro-check",
    defaultSecs: 18,
    getter: (s) => s.micro_check_count ?? 0,
  },
  {
    kind: "chair_squat",
    taskId: "builtin-chair-squat",
    defaultSecs: 50,
    getter: (s) => s.chair_squat_count ?? 0,
  },
  {
    kind: "hip_flexor",
    taskId: "builtin-hip-flexor",
    defaultSecs: 44,
    getter: (s) => s.hip_flexor_count ?? 0,
  },
  {
    kind: "thoracic_rotation",
    taskId: "builtin-thoracic-rotation",
    defaultSecs: 60,
    getter: (s) => s.thoracic_rotation_count ?? 0,
  },
  {
    kind: "ankle_pump",
    taskId: "builtin-ankle-pump",
    defaultSecs: 60,
    getter: (s) => s.ankle_pump_count ?? 0,
  },
];

export const StatsView: React.FC<Props> = ({
  locale,
  todayStats,
  history,
  dailyWaterGoalMl,
  license,
  onRefresh,
  onGoUpgrade,
  onOpenWorkoutKind,
}) => {
  const t = getDict(locale);
  const [range, setRange] = useState<RangeKey>("7d");
  const [chartTab, setChartTab] = useState<ChartTab>("workout");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualKind, setManualKind] = useState<TaskKind>("cervical");
  const [manualSecs, setManualSecs] = useState<number>(48);
  const [exportToast, setExportToast] = useState<string | null>(null);

  const mergedHistory = useMemo<StatsHistory>(() => {
    return {
      ...history,
      [todayStats.date]: todayStats,
    };
  }, [history, todayStats]);

  const analytics = useMemo(() => {
    const now = new Date();
    const todayKey = formatDateKey(now);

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

    const periodDays: { date: string; shortLabel: string; stat: DailyStats }[] =
      [];
    if (range === "today") {
      periodDays.push({
        date: todayKey,
        shortLabel: t.stats.rangeToday,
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
          stat: mergedHistory[k] ?? ({ date: k } as DailyStats),
        });
      }
    } else {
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
                      i === 0
                        ? t.stats.rangeToday
                        : `${d.getMonth() + 1}/${d.getDate()}`,
                    stat: mergedHistory[k] ?? ({ date: k } as DailyStats),
                  });
                }
                return arr;
              })()
            : periodDays;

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

    const maxCatCount = Math.max(1, ...Array.from(catCounts.values()));
    const leaderboard = WORKOUT_CATALOG.map((item) => {
      const count = catCounts.get(item.kind) ?? 0;
      const pct =
        sumWorkoutSets > 0 ? Math.round((count / sumWorkoutSets) * 100) : 0;
      const barWidthPct =
        count > 0 ? Math.max(6, Math.round((count / maxCatCount) * 100)) : 0;
      return {
        ...item,
        label: getModuleShortName(item.kind, locale),
        count,
        pct,
        barWidthPct,
      };
    }).sort((a, b) => b.count - a.count);

    const daysFactor =
      range === "today"
        ? 1
        : range === "7d"
          ? 5
          : range === "30d"
            ? 20
            : Math.max(1, totalActiveDays);

    const scoreNorm = (raw: number, targetPerDay: number) =>
      Math.min(
        100,
        Math.round((raw / Math.max(1, targetPerDay * daysFactor)) * 100)
      );

    const eyesRaw =
      (catCounts.get("eye_rest") ?? 0) + (catCounts.get("micro_check") ?? 0);
    const neckBackRaw =
      (catCounts.get("cervical") ?? 0) +
      (catCounts.get("upper_back") ?? 0) +
      (catCounts.get("thoracic_rotation") ?? 0);
    const wristRaw = catCounts.get("wrist") ?? 0;
    const lumbarHipRaw =
      (catCounts.get("standing") ?? 0) + (catCounts.get("hip_flexor") ?? 0);
    const legsEnergyRaw =
      (catCounts.get("calf_raise") ?? 0) +
      (catCounts.get("ankle_pump") ?? 0) +
      (catCounts.get("chair_squat") ?? 0);
    const coreBreathRaw =
      (catCounts.get("kegel") ?? 0) + (catCounts.get("breathing") ?? 0);

    const radarAxes: {
      key: string;
      label: string;
      score: number;
      raw: number;
      recommendTaskId: string;
      recommendKind: TaskKind;
    }[] = [
      {
        key: "eyes",
        label: t.stats.axes.eyes,
        score: scoreNorm(eyesRaw, 4),
        raw: eyesRaw,
        recommendTaskId: "builtin-eye-rest",
        recommendKind: "eye_rest",
      },
      {
        key: "neck_back",
        label: t.stats.axes.neck_back,
        score: scoreNorm(neckBackRaw, 2),
        raw: neckBackRaw,
        recommendTaskId: "builtin-cervical",
        recommendKind: "cervical",
      },
      {
        key: "wrist_hand",
        label: t.stats.axes.wrist_hand,
        score: scoreNorm(wristRaw, 1),
        raw: wristRaw,
        recommendTaskId: "builtin-wrist",
        recommendKind: "wrist",
      },
      {
        key: "lumbar_hip",
        label: t.stats.axes.lumbar_hip,
        score: scoreNorm(lumbarHipRaw, 1),
        raw: lumbarHipRaw,
        recommendTaskId: "builtin-standing",
        recommendKind: "standing",
      },
      {
        key: "legs_energy",
        label: t.stats.axes.legs_energy,
        score: scoreNorm(legsEnergyRaw, 2),
        raw: legsEnergyRaw,
        recommendTaskId: "builtin-calf-raise",
        recommendKind: "calf_raise",
      },
      {
        key: "core_breath",
        label: t.stats.axes.core_breath,
        score: scoreNorm(coreBreathRaw, 1),
        raw: coreBreathRaw,
        recommendTaskId: "builtin-breathing",
        recommendKind: "breathing",
      },
    ];

    const weakestAxis = [...radarAxes].sort((a, b) => a.score - b.score)[0];

    const heatmapCells: {
      date: string;
      count: number;
      sets: number;
      water: number;
    }[] = [];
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
      sumCompletedAll: Math.max(
        sumCompletedAll,
        sumWorkoutSets + sumCustomCount
      ),
      sumCustomCount,
      sumWaterMl,
      waterGoalMetDays,
      hourlyAgg,
      leaderboard,
      radarAxes,
      weakestAxis,
      heatmapCells,
    };
  }, [mergedHistory, range, dailyWaterGoalMl, todayStats, locale]);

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
    await api.logManualWorkout({
      kind: manualKind,
      title: getModuleShortName(manualKind, locale),
      modeName: locale === "en" ? "Manual" : "手动补记",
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
    const headers =
      locale === "en"
        ? [
            "Date",
            "Total",
            "Seconds",
            "Water(ml)",
            "Cervical",
            "Pelvic",
            "Soleus",
            "Wrist",
            "Thoracic",
            "Lumbar",
            "Sigh",
            "EyeRest",
            "BlinkJaw",
            "ChairSquat",
            "HipFlexor",
            "ThoracicTwist",
            "AnklePump",
            "Custom",
          ]
        : [
            "日期",
            "总打卡",
            "时长(秒)",
            "饮水(ml)",
            "颈椎",
            "凯格尔",
            "提踵",
            "手腕",
            "肩背",
            "腰椎",
            "呼吸",
            "护眼",
            "润眼松颌",
            "椅式起坐",
            "髂腰肌",
            "胸椎旋转",
            "桌下踝泵",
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
          s.chair_squat_count ?? 0,
          s.hip_flexor_count ?? 0,
          s.thoracic_rotation_count ?? 0,
          s.ankle_pump_count ?? 0,
          s.custom_count ?? 0,
        ].join(",");
      });
    const csv = `\uFEFF${headers.join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deskpulse-stats-${todayStats.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportToast(t.stats.csvExported);
    window.setTimeout(() => setExportToast(null), 2400);
  };

  const heatOpacity = (count: number): number => {
    if (count <= 0) return 0;
    if (count <= 2) return 0.25;
    if (count <= 5) return 0.5;
    if (count <= 9) return 0.75;
    return 1;
  };

  const radarGeometry = useMemo(() => {
    const cx = 115;
    const cy = 98;
    const maxR = 64;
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
      const norm = ax.score > 0 ? Math.max(0.18, ax.score / 100) : 0.08;
      return {
        x: cx + Math.cos(angles[idx]) * maxR * norm,
        y: cy + Math.sin(angles[idx]) * maxR * norm,
        lx: cx + Math.cos(angles[idx]) * (maxR + 22),
        ly: cy + Math.sin(angles[idx]) * (maxR + 17),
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
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {t.nav.stats}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {exportToast && (
            <span
              className="text-[12px] font-medium inline-flex items-center gap-1"
              style={{ color: "var(--dp-accent)" }}
            >
              <Check className="w-3.5 h-3.5" />
              {exportToast}
            </span>
          )}

          <div className="dp-segmented">
            {(
              [
                { key: "today", label: t.stats.rangeToday, pro: false },
                { key: "7d", label: t.stats.range7d, pro: false },
                { key: "30d", label: t.stats.range30d, pro: true },
                { key: "all", label: t.stats.rangeAll, pro: true },
              ] as const
            ).map((item) => {
              const locked = item.pro && !license.is_pro;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-active={range === item.key}
                  onClick={() => handleSelectRange(item.key)}
                  className="dp-segmented-item tabular-nums"
                >
                  {locked && <Lock className="w-2.5 h-2.5 opacity-60" />}
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowManualModal(true)}
            className="dp-btn-primary px-3 py-1.5 text-[12px]"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.stats.logSession}
          </button>

          <button
            onClick={handleExportCsv}
            className="dp-btn-secondary px-3 py-1.5 text-[12px]"
          >
            {!license.is_pro && <Lock className="w-3 h-3 opacity-60" />}
            <Download className="w-3.5 h-3.5" />
            {t.stats.exportCsv}
          </button>
        </div>
      </header>

      {/* 4 Restrained Summary KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="dp-card p-4">
          <div className="text-[12px] text-[var(--dp-ink-secondary)]">
            {t.stats.streak}
          </div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-[24px] font-semibold tracking-[-0.02em]">
              {analytics.currentStreak}
            </span>
            <span className="text-[12px] text-[var(--dp-ink-muted)]">
              {t.common.days}
            </span>
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--dp-ink-muted)]">
            {t.stats.bestStreak(analytics.bestStreak, analytics.totalActiveDays)}
          </div>
        </div>

        <div className="dp-card p-4">
          <div className="text-[12px] text-[var(--dp-ink-secondary)]">
            {t.stats.activeTime}
          </div>
          <div className="mt-2 text-[24px] font-semibold tracking-[-0.02em] tabular-nums">
            {formatDurationCompact(analytics.sumTrainedSecs, locale)}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--dp-ink-muted)]">
            {t.stats.dailyAvgSecs(
              Math.round(
                analytics.sumTrainedSecs / Math.max(1, analytics.periodDaysCount)
              )
            )}
          </div>
        </div>

        <div className="dp-card p-4">
          <div className="text-[12px] text-[var(--dp-ink-secondary)]">
            {t.stats.completedSets}
          </div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-[24px] font-semibold tracking-[-0.02em]">
              {analytics.sumWorkoutSets}
            </span>
            <span className="text-[12px] text-[var(--dp-ink-muted)]">
              {t.common.sets}
            </span>
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--dp-ink-muted)]">
            {t.stats.totalCheckins(analytics.sumCompletedAll)}
          </div>
        </div>

        <div className="dp-card p-4">
          <div className="text-[12px] text-[var(--dp-ink-secondary)]">
            {t.stats.waterIntake}
          </div>
          <div className="mt-2 text-[24px] font-semibold tracking-[-0.02em] tabular-nums">
            {analytics.sumWaterMl >= 1000
              ? `${(analytics.sumWaterMl / 1000).toFixed(1)} L`
              : `${analytics.sumWaterMl} ml`}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--dp-ink-muted)] truncate">
            {t.stats.goalMetDays(
              analytics.waterGoalMetDays,
              analytics.periodDaysCount,
              dailyWaterGoalMl
            )}
          </div>
        </div>
      </section>

      {/* Trend Chart + 6-Axis Radar */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Trend Chart */}
        <div className="lg:col-span-3 dp-card p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-[13.5px] font-semibold">
              {chartTab === "workout"
                ? t.stats.trendWorkouts
                : chartTab === "water"
                  ? t.stats.trendWater
                  : t.stats.trendHourly}
            </h3>

            <div className="dp-segmented">
              {(
                [
                  ["workout", t.stats.tabSets],
                  ["water", t.stats.tabWater],
                  ["hourly", t.stats.tabHourly],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  data-active={chartTab === k}
                  onClick={() => {
                    setHoveredBarIdx(null);
                    setChartTab(k);
                  }}
                  className="dp-segmented-item !px-2.5 !py-1 !text-[11.5px]"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {chartTab === "hourly" ? (
            <div className="h-44 flex items-end gap-1.5 pt-4 px-1">
              {Array.from({ length: 16 }, (_, idx) => idx + 8).map((hour) => {
                const val = analytics.hourlyAgg[hour] ?? 0;
                const maxH = Math.max(3, ...analytics.hourlyAgg.slice(8, 24));
                const heightPct = Math.max(6, Math.round((val / maxH) * 100));
                return (
                  <div
                    key={hour}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  >
                    <span className="text-[10px] font-mono tabular-nums text-[var(--dp-ink-muted)] opacity-0 group-hover:opacity-100 transition">
                      {val}
                    </span>
                    <div className="w-full h-32 flex items-end justify-center">
                      <div
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            val > 0
                              ? "var(--dp-accent)"
                              : "var(--dp-surface-subtle)",
                          opacity: val > 0 ? 0.85 : 1,
                        }}
                        className="w-full max-w-[16px] rounded-t-[4px] transition-all"
                      />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
                      {hour}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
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
                    {activeItem && (
                      <div className="dp-subtle px-3 py-2 flex items-center justify-between text-[12px] tabular-nums">
                        <span className="font-medium">{activeItem.date}</span>
                        <span className="text-[var(--dp-ink-secondary)] font-mono">
                          {countBodyWorkouts(activeItem.stat)} {t.common.sets} ·{" "}
                          {formatDurationCompact(
                            activeItem.stat.active_seconds_trained ?? 0,
                            locale
                          )}{" "}
                          · {activeItem.stat.water_ml ?? 0} ml
                        </span>
                      </div>
                    )}

                    <div className="relative h-38 flex items-end gap-2 pt-3 px-1">
                      {chartTab === "water" && (
                        <div
                          style={{
                            bottom: `${Math.min(
                              92,
                              Math.round((dailyWaterGoalMl / maxVal) * 82) + 14
                            )}%`,
                            borderColor: "var(--dp-water)",
                          }}
                          className="absolute inset-x-1 border-t border-dashed opacity-50 pointer-events-none flex justify-end"
                        >
                          <span
                            className="text-[10px] -mt-4 px-1 tabular-nums"
                            style={{
                              backgroundColor: "var(--dp-surface)",
                              color: "var(--dp-water)",
                            }}
                          >
                            {t.stats.goalLine(dailyWaterGoalMl)}
                          </span>
                        </div>
                      )}

                      {series.map((item, idx) => {
                        const v = values[idx];
                        const pct = Math.max(6, Math.round((v / maxVal) * 100));
                        const isSelected = activeIdx === idx;
                        const barColor =
                          chartTab === "workout"
                            ? "var(--dp-accent)"
                            : "var(--dp-water)";
                        return (
                          <div
                            key={item.date}
                            onMouseEnter={() => setHoveredBarIdx(idx)}
                            className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
                          >
                            <div className="w-full h-28 flex items-end justify-center">
                              <div
                                style={{
                                  height: `${pct}%`,
                                  backgroundColor:
                                    v === 0
                                      ? "var(--dp-surface-subtle)"
                                      : barColor,
                                  opacity:
                                    v === 0 ? 1 : isSelected ? 1 : 0.55,
                                }}
                                className="w-full max-w-[22px] rounded-t-[5px] transition-all"
                              />
                            </div>
                            <span
                              className={`text-[10px] font-mono tabular-nums truncate max-w-full ${
                                isSelected
                                  ? "text-[var(--dp-ink)] font-semibold"
                                  : "text-[var(--dp-ink-muted)]"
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

        {/* 6-Axis Radar */}
        <div className="lg:col-span-2 dp-card p-5 flex flex-col justify-between">
          <h3 className="text-[13.5px] font-semibold">
            {t.stats.balanceRadar}
          </h3>

          <div className="my-1 flex items-center justify-center">
            <svg viewBox="0 0 230 196" className="w-54 h-44">
              {radarGeometry.rings.map((pts, i) => (
                <polygon
                  key={i}
                  points={pts}
                  fill="none"
                  stroke="var(--dp-border-strong)"
                  strokeWidth="1"
                />
              ))}
              {radarGeometry.angles.map((a, i) => (
                <line
                  key={i}
                  x1={radarGeometry.cx}
                  y1={radarGeometry.cy}
                  x2={radarGeometry.cx + Math.cos(a) * radarGeometry.maxR}
                  y2={radarGeometry.cy + Math.sin(a) * radarGeometry.maxR}
                  stroke="var(--dp-border)"
                  strokeWidth="1"
                />
              ))}
              <polygon
                points={radarGeometry.polygon}
                fill="var(--dp-accent)"
                fillOpacity="0.18"
                stroke="var(--dp-accent)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {radarGeometry.dataPts.map((pt) => (
                <g key={pt.key}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="2.8"
                    fill="var(--dp-accent)"
                  />
                  <text
                    x={pt.lx}
                    y={pt.ly + 3}
                    textAnchor="middle"
                    fill="var(--dp-ink-secondary)"
                    className="text-[9.5px] font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {analytics.weakestAxis && (
            <div className="dp-subtle px-3 py-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenWorkoutKind?.(analytics.weakestAxis.recommendKind)
                }
                className="text-left text-[12px] min-w-0 truncate hover:text-[var(--dp-accent)] transition cursor-pointer"
              >
                <span className="text-[var(--dp-ink-muted)]">
                  {t.stats.lowestAxis}:{" "}
                </span>
                <span className="font-medium">
                  {analytics.weakestAxis.label}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  api.triggerTaskNow(analytics.weakestAxis.recommendTaskId)
                }
                className="dp-btn-primary shrink-0 px-2.5 py-1 text-[11.5px]"
              >
                <Play className="w-3 h-3 fill-current" />
                {t.stats.practiceNow}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Module Breakdown */}
      <section className="dp-card p-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-[13.5px] font-semibold">
            {t.stats.breakdownTitle}
          </h3>
          {analytics.sumCustomCount > 0 && (
            <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
              {t.stats.customCompletedNote(analytics.sumCustomCount)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
          {analytics.leaderboard.map((item) => (
            <div
              key={item.kind}
              className="flex items-center gap-3 py-1.5 border-b border-[var(--dp-border)] last:border-b-0"
            >
              <span
                className="shrink-0"
                style={{ color: "var(--dp-accent)" }}
              >
                <ModuleIcon kind={item.kind} size={17} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="font-medium truncate">{item.label}</span>
                  <span className="font-mono tabular-nums text-[var(--dp-ink-secondary)]">
                    <strong className="text-[var(--dp-ink)] font-semibold">
                      {item.count}
                    </strong>{" "}
                    ({item.pct}%)
                  </span>
                </div>
                <div className="h-[5px] rounded-full bg-[var(--dp-surface-subtle)] overflow-hidden">
                  <div
                    style={{
                      width: `${item.barWidthPct}%`,
                      backgroundColor: "var(--dp-accent)",
                    }}
                    className="h-full rounded-full transition-all"
                  />
                </div>
              </div>
              <button
                onClick={() => api.triggerTaskNow(item.taskId)}
                className="dp-btn-secondary shrink-0 px-2.5 py-1 text-[11px]"
              >
                {t.common.start}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Today's Log + 16-Week Consistency Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 dp-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13.5px] font-semibold">
              {t.stats.todayTimeline}
            </h3>
            <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
              {t.stats.recordsCount(todayLogs.length)}
            </span>
          </div>

          {todayLogs.length === 0 ? (
            <div className="flex-1 py-8 text-center text-[12px] text-[var(--dp-ink-muted)] flex items-center justify-center">
              {t.stats.emptyTimeline}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {todayLogs.map((log, i) => {
                const resolvedTitle =
                  log.kind === "custom"
                    ? resolveTaskCopy(
                        { id: "", title: log.title, subtitle: "" },
                        locale
                      ).title
                    : getModuleShortName(log.kind, locale);
                return (
                  <div
                    key={`${log.time}-${i}`}
                    className="flex items-center justify-between gap-2 dp-subtle px-3 py-2 text-[12px]"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="font-mono tabular-nums text-[11px] text-[var(--dp-ink-muted)] shrink-0">
                        {log.time}
                      </span>
                      <span className="font-medium truncate">
                        {resolvedTitle}
                      </span>
                    </div>
                    <span
                      className="shrink-0 font-mono tabular-nums text-[11.5px]"
                      style={{
                        color:
                          log.water_ml > 0
                            ? "var(--dp-water)"
                            : "var(--dp-accent)",
                      }}
                    >
                      {log.water_ml > 0
                        ? `+${log.water_ml}ml`
                        : log.duration_secs > 0
                          ? `${log.duration_secs}s`
                          : t.common.done}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 relative dp-card p-5 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13.5px] font-semibold">
              {t.stats.heatmapTitle}
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--dp-ink-muted)]">
              <span>{t.stats.less}</span>
              {[0, 2, 4, 7, 10].map((n) => (
                <span
                  key={n}
                  className="w-3 h-3 rounded-[3px]"
                  style={
                    n === 0
                      ? { backgroundColor: "var(--dp-surface-subtle)" }
                      : {
                          backgroundColor: "var(--dp-accent)",
                          opacity: heatOpacity(n),
                        }
                  }
                />
              ))}
              <span>{t.stats.more}</span>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 overflow-x-auto py-2 ${
              !license.is_pro ? "blur-[2px] opacity-50 pointer-events-none" : ""
            }`}
          >
            <div className="grid grid-rows-7 gap-1.5 text-[9.5px] text-[var(--dp-ink-muted)] pr-1 select-none">
              <span>{locale === "en" ? "M" : "一"}</span>
              <span />
              <span>{locale === "en" ? "W" : "三"}</span>
              <span />
              <span>{locale === "en" ? "F" : "五"}</span>
              <span />
              <span>{locale === "en" ? "S" : "日"}</span>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 justify-start">
              {analytics.heatmapCells.map((c) => {
                const op = heatOpacity(c.count);
                return (
                  <div
                    key={c.date}
                    title={`${c.date}: ${c.sets} ${t.common.sets} · ${c.water} ml`}
                    className="w-3.5 h-3.5 rounded-[3px]"
                    style={
                      op === 0
                        ? { backgroundColor: "var(--dp-surface-subtle)" }
                        : {
                            backgroundColor: "var(--dp-accent)",
                            opacity: op,
                          }
                    }
                  />
                );
              })}
            </div>
          </div>

          {!license.is_pro && (
            <div className="absolute inset-0 bg-[var(--dp-bg)]/60 backdrop-blur-[1.5px] flex items-center justify-center p-4 text-center">
              <div className="dp-card px-5 py-4 max-w-xs space-y-2.5 shadow-lg">
                <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  {t.stats.heatmapProTitle}
                </div>
                <p className="text-[11.5px] text-[var(--dp-ink-secondary)] leading-relaxed">
                  {t.stats.heatmapProDesc}
                </p>
                <button
                  onClick={onGoUpgrade}
                  className="w-full dp-btn-primary py-1.5 text-[12px]"
                >
                  {t.reminders.upgradeAction}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Manual Session Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleManualSubmit}
            className="w-full max-w-sm dp-card !rounded-[14px] overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[var(--dp-border)] flex items-center justify-between">
              <h3 className="font-semibold text-[14px]">
                {t.stats.manualModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="dp-btn-ghost p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[12.5px]">
              <div>
                <label className="block text-[var(--dp-ink-secondary)] mb-1.5">
                  {t.stats.manualExercise}
                </label>
                <select
                  value={manualKind}
                  onChange={(e) => {
                    const nextK = e.target.value as TaskKind;
                    setManualKind(nextK);
                    const found = WORKOUT_CATALOG.find((c) => c.kind === nextK);
                    if (found) setManualSecs(found.defaultSecs);
                  }}
                  className="w-full px-3 py-2 dp-input"
                >
                  {WORKOUT_CATALOG.map((c) => (
                    <option key={c.kind} value={c.kind}>
                      {getModuleShortName(c.kind, locale)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[var(--dp-ink-secondary)] mb-1.5">
                  {t.stats.manualDurationSecs}
                </label>
                <input
                  type="number"
                  min={5}
                  max={1800}
                  value={manualSecs}
                  onChange={(e) =>
                    setManualSecs(Math.max(5, Number(e.target.value) || 30))
                  }
                  className="w-full px-3 py-2 dp-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[var(--dp-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="dp-btn-ghost px-3.5 py-1.5 text-[12.5px]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="dp-btn-primary px-4 py-1.5 text-[12.5px]"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
