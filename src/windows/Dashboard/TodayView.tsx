import React from "react";
import { ArrowRight, Check, Play } from "lucide-react";
import {
  AppLocale,
  AppSettings,
  DailyStats,
  ReminderTask,
  SchedulerSnapshot,
  TaskKind,
} from "../../types";
import { api } from "../../lib/ipc";
import {
  formatTriggerSummary,
  getDict,
  getModuleShortName,
  resolveTaskCopy,
} from "../../i18n";
import { BODY_ZONES, countZoneSets } from "../../lib/bodyZones";
import {
  ModuleIcon,
  TactileSwitch,
} from "../../components/icons/DeskPulseIcons";

interface Props {
  locale: AppLocale;
  settings: AppSettings;
  tasks: ReminderTask[];
  todayStats: DailyStats;
  scheduler: SchedulerSnapshot;
  onRefresh: () => void;
  onNavigateTab: (tab: "reminders" | "workouts" | "stats" | "settings") => void;
  onOpenWorkoutKind?: (kind: TaskKind) => void;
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
  locale,
  settings,
  tasks,
  todayStats,
  scheduler,
  onRefresh,
  onNavigateTab,
  onOpenWorkoutKind,
}) => {
  const t = getDict(locale);
  const statusMap = new Map(
    scheduler.statuses.map((st) => [st.task_id, st])
  );

  const hydrationTask = tasks.find((x) => x.id === "builtin-hydration");
  const hydrationStatus = statusMap.get("builtin-hydration");
  const hydrationGoal = hydrationTask?.daily_goal ?? null;
  const hydrationQuotaUnit =
    hydrationGoal?.mode === "quota"
      ? hydrationGoal.unit.trim() || "ml"
      : "ml";
  const isMlHydrationQuota = ["ml", "毫升", "мл"].includes(
    hydrationQuotaUnit.toLowerCase()
  );
  const waterTargetMl =
    (hydrationGoal?.mode === "quota" ? hydrationGoal.target : null) ??
    settings.daily_water_goal_ml;
  const waterCurMl =
    hydrationGoal?.mode === "quota"
      ? hydrationStatus?.progress_current ??
        (isMlHydrationQuota ? todayStats.water_ml : 0)
      : todayStats.water_ml;
  const waterPct = Math.min(
    100,
    Math.round((waterCurMl / Math.max(1, waterTargetMl)) * 100)
  );
  const waterQuickSteps =
    hydrationGoal?.mode === "quota" && hydrationGoal.quick_steps.length > 0
      ? hydrationGoal.quick_steps.slice(0, 3)
      : [150, 250];

  const handleQuickWater = async (ml: number) => {
    await api.quickLogWater(ml);
    onRefresh();
  };

  const handleQuickTaskProgress = async (taskId: string, delta?: number) => {
    await api.quickLogTaskProgress(taskId, delta ?? null);
    onRefresh();
  };

  const handleDnd = async (mins: number | null) => {
    await api.setDndMinutes(mins);
    onRefresh();
  };

  const handleToggleFullscreenDnd = async (checked: boolean) => {
    await api.updateSettings({
      ...settings,
      smart_fullscreen_dnd: checked,
    });
    onRefresh();
  };

  const enabledTasks = tasks.filter((x) => x.enabled);
  const nearestTask = enabledTasks.reduce<{
    task: ReminderTask;
    secs: number;
  } | null>((best, cur) => {
    const rem = statusMap.get(cur.id)?.seconds_remaining;
    if (rem === null || rem === undefined) return best;
    if (!best || rem < best.secs) return { task: cur, secs: rem };
    return best;
  }, null);

  const nearestCopy = nearestTask
    ? resolveTaskCopy(nearestTask.task, locale)
    : null;

  const zoneProgress = BODY_ZONES.map((zone) => ({
    zone,
    sets: countZoneSets(zone.id, todayStats),
  }));
  const coveredZoneCount = zoneProgress.filter((z) => z.sets > 0).length;
  const totalBodySets = zoneProgress.reduce((acc, z) => acc + z.sets, 0);

  const intlLocaleMap: Record<AppLocale, string> = {
    "zh-CN": "zh-CN",
    "zh-TW": "zh-TW",
    en: "en-US",
    ja: "ja-JP",
    ko: "ko-KR",
    ru: "ru-RU",
  };

  const dateHeading = new Intl.DateTimeFormat(
    intlLocaleMap[locale] ?? "zh-CN",
    {
      month: "short",
      day: "numeric",
      weekday: "long",
    }
  ).format(new Date());

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--dp-ink-muted)]">
            {dateHeading}
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] mt-0.5">
            {t.nav.today}
          </h1>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-2 text-[12px] text-[var(--dp-ink-secondary)]">
          <span
            className="inline-block w-2 h-2 rounded-full"
            style={{
              backgroundColor:
                scheduler.dnd_remaining_secs || scheduler.fullscreen_busy
                  ? "var(--dp-warn)"
                  : "var(--dp-accent)",
            }}
          />
          <span className="tabular-nums">
            {scheduler.dnd_remaining_secs
              ? `${t.today.statusPaused} · ${formatSecsClock(
                  scheduler.dnd_remaining_secs
                )}`
              : scheduler.fullscreen_busy
                ? t.today.statusFullscreenDnd
                : `${t.today.statusActive} · ${t.today.idleLabel} ${scheduler.system_idle_secs}s`}
          </span>
        </div>
      </header>

      {/* Primary Next-Break Card */}
      <section className="dp-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="text-[11.5px] font-medium text-[var(--dp-ink-muted)]">
              {t.today.nextUp}
            </div>
            <div className="flex items-center gap-3">
              {nearestTask && (
                <span className="dp-icon-well">
                  <ModuleIcon kind={nearestTask.task.kind} size={20} />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] truncate">
                  {nearestCopy ? nearestCopy.title : t.today.noActiveRules}
                </h2>
                {nearestCopy && (
                  <p className="text-[12.5px] text-[var(--dp-ink-secondary)] truncate mt-0.5">
                    {nearestCopy.subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <div className="text-right">
              <div
                className="text-[40px] leading-none font-normal tracking-[-0.03em] tabular-nums"
                style={{ color: "var(--dp-ink)" }}
              >
                {formatSecsClock(scheduler.nearest_seconds)}
              </div>
            </div>
            {nearestTask && (
              <button
                type="button"
                onClick={() => api.triggerTaskNow(nearestTask.task.id)}
                className="dp-btn-primary px-4 py-2.5 text-[12.5px]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {t.common.start}
              </button>
            )}
          </div>
        </div>

        {/* Quiet Pause Controls */}
        <div className="mt-5 pt-4 border-t border-[var(--dp-border)] flex flex-wrap items-center justify-between gap-3 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="text-[var(--dp-ink-muted)] mr-1">
              {t.today.pauseLabel}
            </span>
            {scheduler.dnd_remaining_secs ? (
              <button
                type="button"
                onClick={() => handleDnd(null)}
                className="dp-btn-primary px-3 py-1 text-[12px]"
              >
                {t.today.resumeNow}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleDnd(30)}
                  className="dp-btn-secondary px-2.5 py-1 text-[11.5px]"
                >
                  {t.today.pause30m}
                </button>
                <button
                  type="button"
                  onClick={() => handleDnd(60)}
                  className="dp-btn-secondary px-2.5 py-1 text-[11.5px]"
                >
                  {t.today.pause1h}
                </button>
                <button
                  type="button"
                  onClick={() => handleDnd(180)}
                  className="dp-btn-secondary px-2.5 py-1 text-[11.5px]"
                >
                  {t.today.pause3h}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-2">
              <span className="text-[var(--dp-ink-secondary)]">
                {t.today.fullscreenDndShort}
              </span>
              <TactileSwitch
                checked={settings.smart_fullscreen_dnd}
                onChange={handleToggleFullscreenDnd}
                ariaLabel={t.today.fullscreenDndShort}
              />
            </div>

            <span className="h-3.5 w-[1px] bg-[var(--dp-border)]" />

            <button
              type="button"
              onClick={() => onNavigateTab("workouts")}
              className="inline-flex items-center gap-1 text-[12px] font-medium hover:opacity-80 transition cursor-pointer"
              style={{ color: "var(--dp-accent)" }}
            >
              {t.nav.workouts}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Instant Symptom Self-Rescue ("Where Does It Feel Tight?") */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold">
              {t.today.instantReliefTitle}
            </h3>
            <p className="text-[12px] text-[var(--dp-ink-secondary)] mt-0.5">
              {t.today.instantReliefSub}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {zoneProgress.map(({ zone, sets }) => (
            <div
              key={zone.id}
              className="dp-card p-3.5 flex flex-col justify-between gap-2.5"
            >
              <button
                type="button"
                onClick={() =>
                  onOpenWorkoutKind
                    ? onOpenWorkoutKind(zone.representativeKind)
                    : onNavigateTab("workouts")
                }
                className="text-left group cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="dp-icon-well !w-7 !h-7 !rounded-[7px] shrink-0">
                      <ModuleIcon kind={zone.representativeKind} size={15} />
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--dp-ink)] group-hover:text-[var(--dp-accent)] transition truncate">
                      {zone.painTitle[locale]}
                    </span>
                  </div>
                  {sets > 0 && (
                    <span
                      className="shrink-0 px-1.5 py-0.5 rounded-full text-[10.5px] font-medium tabular-nums"
                      style={{
                        backgroundColor: "var(--dp-accent-tint)",
                        color: "var(--dp-accent)",
                      }}
                    >
                      {sets} {t.common.sets}
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-[var(--dp-ink-secondary)] truncate mt-1.5">
                  {zone.symptomHint[locale]}
                </p>
              </button>

              <div className="pt-2 border-t border-[var(--dp-border)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--dp-ink-muted)] truncate">
                  {getModuleShortName(zone.representativeKind, locale)}
                </span>
                <button
                  type="button"
                  onClick={() => api.triggerTaskNow(zone.primaryTaskId)}
                  className="dp-btn-secondary !px-2.5 !py-1 !text-[11px] shrink-0"
                >
                  <Play className="w-3 h-3 fill-current" />
                  {t.common.start}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hydration & Daily 6-Zone Coverage Summary */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Hydration */}
        <div className="dp-card p-4 flex flex-col justify-between">
          {hydrationGoal?.mode === "paced" ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-medium text-[var(--dp-ink-secondary)]">
                      {t.today.hydration}
                    </span>
                    {hydrationStatus?.daily_state === "goal_met_paused" && (
                      <span className="dp-badge dp-badge-accent !text-[10.5px]">
                        {t.reminders.goalDoneTodayBadge}
                      </span>
                    )}
                  </div>
                  <span style={{ color: "var(--dp-water)" }}>
                    <ModuleIcon kind="hydration" size={18} />
                  </span>
                </div>

                {(() => {
                  const pacedCur = hydrationStatus?.progress_current ?? 0;
                  const pacedTarget = hydrationGoal.target_count ?? null;
                  return (
                    <>
                      <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
                        <span className="text-[24px] font-semibold tracking-[-0.02em]">
                          {pacedCur}
                        </span>
                        <span className="text-[11.5px] text-[var(--dp-ink-muted)]">
                          {pacedTarget
                            ? `/ ${pacedTarget} ${t.today.sessionsUnit}`
                            : t.today.sessionsUnit}
                        </span>
                      </div>

                      {pacedTarget ? (
                        pacedTarget <= 16 ? (
                          <div className="mt-2.5 flex items-center gap-1">
                            {Array.from({ length: pacedTarget }).map(
                              (_, idx) => (
                                <span
                                  key={idx}
                                  className="h-[5px] flex-1 rounded-full transition-colors"
                                  style={{
                                    backgroundColor:
                                      idx < pacedCur
                                        ? "var(--dp-water)"
                                        : "var(--dp-surface-subtle)",
                                  }}
                                />
                              )
                            )}
                          </div>
                        ) : (
                          <div className="mt-2.5 h-[5px] rounded-full bg-[var(--dp-surface-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    (pacedCur / Math.max(1, pacedTarget)) * 100
                                  )
                                )}%`,
                                backgroundColor: "var(--dp-water)",
                              }}
                            />
                          </div>
                        )
                      ) : (
                        <div className="mt-2 text-[11.5px] text-[var(--dp-ink-muted)] tabular-nums">
                          {t.today.pacedCompletedCount(pacedCur)}
                          {todayStats.water_ml > 0
                            ? ` · ${todayStats.water_ml} ml`
                            : ""}
                        </div>
                      )}

                      {hydrationStatus?.daily_state === "goal_met_paused" && (
                        <div
                          className="mt-1.5 text-[11px] font-medium"
                          style={{ color: "var(--dp-accent)" }}
                        >
                          {t.today.goalMetStopped}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-[var(--dp-border)]">
                <button
                  type="button"
                  onClick={() => handleQuickTaskProgress("builtin-hydration", 1)}
                  className="w-full dp-btn-secondary py-1 text-[11.5px]"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t.today.logHydrationSip}
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-medium text-[var(--dp-ink-secondary)]">
                      {t.today.hydration}
                    </span>
                    {hydrationStatus?.daily_state === "goal_met_paused" && (
                      <span className="dp-badge dp-badge-accent !text-[10.5px]">
                        {t.reminders.goalDoneTodayBadge}
                      </span>
                    )}
                  </div>
                  <span style={{ color: "var(--dp-water)" }}>
                    <ModuleIcon kind="hydration" size={18} />
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-[24px] font-semibold tracking-[-0.02em]">
                    {waterCurMl}
                  </span>
                  <span className="text-[11.5px] text-[var(--dp-ink-muted)]">
                    / {waterTargetMl}{" "}
                    {isMlHydrationQuota ? "ml" : hydrationQuotaUnit}
                  </span>
                </div>
                <div className="mt-2.5 h-[5px] rounded-full bg-[var(--dp-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${waterPct}%`,
                      backgroundColor: "var(--dp-water)",
                    }}
                  />
                </div>
                {hydrationStatus?.daily_state === "goal_met_paused" && (
                  <div
                    className="mt-1.5 text-[11px] font-medium"
                    style={{ color: "var(--dp-accent)" }}
                  >
                    {t.today.goalMetStopped}
                  </div>
                )}
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-[var(--dp-border)] flex items-center gap-2">
                {waterQuickSteps.map((stepVal) => (
                  <button
                    key={stepVal}
                    type="button"
                    onClick={() =>
                      isMlHydrationQuota
                        ? handleQuickWater(stepVal)
                        : handleQuickTaskProgress("builtin-hydration", stepVal)
                    }
                    className="flex-1 dp-btn-secondary py-1 text-[11.5px] tabular-nums"
                  >
                    +{stepVal}{" "}
                    {isMlHydrationQuota ? "ml" : hydrationQuotaUnit}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Daily Body Coverage */}
        <div className="dp-card p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[var(--dp-ink-secondary)]">
                {t.today.zonesCared}
              </span>
              <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
                {t.today.zonesCoveredMeta(coveredZoneCount, BODY_ZONES.length)}
              </span>
            </div>

            <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[24px] font-semibold tracking-[-0.02em]">
                {totalBodySets}
              </span>
              <span className="text-[11.5px] text-[var(--dp-ink-muted)]">
                {t.common.sets}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {zoneProgress.map(({ zone, sets }) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() =>
                    onOpenWorkoutKind
                      ? onOpenWorkoutKind(zone.representativeKind)
                      : onNavigateTab("workouts")
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium transition cursor-pointer border"
                  style={
                    sets > 0
                      ? {
                          backgroundColor: "var(--dp-accent-tint)",
                          borderColor: "var(--dp-accent-border)",
                          color: "var(--dp-accent)",
                        }
                      : {
                          backgroundColor: "var(--dp-surface-subtle)",
                          borderColor: "var(--dp-border)",
                          color: "var(--dp-ink-muted)",
                        }
                  }
                >
                  <span>{zone.shortTitle[locale]}</span>
                  {sets > 0 && <span className="tabular-nums">{sets}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3.5 pt-2.5 border-t border-[var(--dp-border)] flex justify-end">
            <button
              type="button"
              onClick={() => onNavigateTab("stats")}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium hover:opacity-80 transition cursor-pointer"
              style={{ color: "var(--dp-accent)" }}
            >
              {t.today.viewStats}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Active Queue List */}
      <section className="dp-card px-5 py-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--dp-border)]">
          <h3 className="text-[13.5px] font-semibold">{t.today.activeQueue}</h3>
          <button
            type="button"
            onClick={() => onNavigateTab("reminders")}
            className="inline-flex items-center gap-1 text-[12px] text-[var(--dp-ink-secondary)] hover:text-[var(--dp-ink)] transition cursor-pointer"
          >
            {t.today.allRules}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {enabledTasks.length === 0 ? (
          <div className="py-8 text-center text-[12.5px] text-[var(--dp-ink-muted)]">
            {t.today.noActiveRules}
          </div>
        ) : (
          <div className="divide-y divide-[var(--dp-border)]">
            {enabledTasks.map((task) => {
              const st = statusMap.get(task.id);
              const copy = resolveTaskCopy(task, locale);
              const hasProgress =
                st?.progress_current !== undefined &&
                st?.progress_current !== null;
              const isMet =
                st?.daily_state === "goal_met_paused" ||
                st?.daily_state === "goal_met_continuing";
              const quickStepLabel =
                task.kind !== "hydration" && task.daily_goal
                  ? task.daily_goal.mode === "quota"
                    ? `+${task.daily_goal.default_step} ${task.daily_goal.unit}`.trim()
                    : "+1"
                  : null;
              return (
                <div
                  key={task.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="dp-icon-well !w-8 !h-8 !rounded-[8px]">
                      <ModuleIcon kind={task.kind} size={17} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-medium truncate">
                          {copy.title}
                        </span>
                        {hasProgress && st && (
                          <span
                            className={`dp-badge !text-[10.5px] tabular-nums ${
                              isMet ? "dp-badge-accent" : ""
                            }`}
                          >
                            {st.progress_target
                              ? `${st.progress_current} / ${
                                  st.progress_target
                                } ${st.progress_unit ?? ""}`.trim()
                              : t.reminders.goalPacedUnlimitedBadge(
                                  st.progress_current!
                                )}
                          </span>
                        )}
                        {st?.snoozed && (
                          <span
                            className="dp-badge !text-[10px]"
                            style={{
                              backgroundColor: "var(--dp-warn-tint)",
                              color: "var(--dp-warn)",
                              borderColor: "var(--dp-warn-border)",
                            }}
                          >
                            {t.common.snoozed}
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-[var(--dp-ink-muted)] truncate mt-0.5">
                        {formatTriggerSummary(task.trigger, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {st?.daily_state === "goal_met_paused" ? (
                      <span className="dp-badge dp-badge-accent">
                        {st.next_fire_label}
                      </span>
                    ) : (
                      <span className="text-[12px] font-mono tabular-nums text-[var(--dp-ink-secondary)] px-2 py-0.5 rounded-[6px] bg-[var(--dp-surface-subtle)]">
                        {st?.next_fire_label ?? "--"}
                      </span>
                    )}
                    {quickStepLabel && (
                      <button
                        type="button"
                        onClick={() => handleQuickTaskProgress(task.id)}
                        className="dp-btn-secondary px-2 py-1 text-[11.5px] tabular-nums"
                      >
                        {quickStepLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => api.triggerTaskNow(task.id)}
                      className="dp-btn-secondary px-2.5 py-1 text-[11.5px]"
                    >
                      {t.common.preview}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
