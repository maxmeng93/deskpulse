import React, { useEffect, useMemo, useState } from "react";
import { Check, Lock, Play, SlidersHorizontal } from "lucide-react";
import {
  AppLocale,
  AppSettings,
  CustomWorkoutParams,
  LicenseView,
  PhaseCue,
  ReminderTask,
  TaskKind,
} from "../../types";
import { resolveBuiltinExerciseGuide } from "../../lib/trainingResolver";
import {
  formatTriggerSummary,
  getDict,
  getModuleShortName,
} from "../../i18n";
import {
  BODY_ZONES,
  BodyZoneId,
  getPostureLabel,
  getZoneForKind,
  WORKOUT_MODULES,
} from "../../lib/bodyZones";
import { TrainingVisualStage } from "../../components/animations/TrainingVisualStage";
import {
  ModuleIcon,
  NavIcon,
  TactileSwitch,
} from "../../components/icons/DeskPulseIcons";
import { api } from "../../lib/ipc";

interface Props {
  locale: AppLocale;
  tasks: ReminderTask[];
  settings: AppSettings;
  license: LicenseView;
  focusKind?: TaskKind | null;
  focusSeq?: number;
  onConsumeFocusKind?: () => void;
  onRefresh: () => void;
  onGoUpgrade: () => void;
  onOpenScheduleRule?: (taskId: string) => void;
}

export const WorkoutsView: React.FC<Props> = ({
  locale,
  tasks,
  settings: _settings,
  license,
  focusKind,
  focusSeq,
  onConsumeFocusKind,
  onRefresh,
  onGoUpgrade,
  onOpenScheduleRule,
}) => {
  const t = getDict(locale);

  const initialKind: TaskKind =
    focusKind && WORKOUT_MODULES.some((m) => m.kind === focusKind)
      ? focusKind
      : "cervical";

  const [selectedKind, setSelectedKind] = useState<TaskKind>(initialKind);
  const [selectedZone, setSelectedZone] = useState<BodyZoneId>(
    () => getZoneForKind(initialKind).id
  );
  const [discreetOnly, setDiscreetOnly] = useState(false);
  const [previewPrivacy, setPreviewPrivacy] = useState(false);
  const [previewModeOverride, setPreviewModeOverride] = useState<string | null>(
    null
  );
  const [demoPhaseIdx, setDemoPhaseIdx] = useState(0);
  const [demoProgress, setDemoProgress] = useState(0);

  const discreetModules = useMemo(
    () => WORKOUT_MODULES.filter((m) => m.posture === "seated_discreet"),
    []
  );

  const visibleModules = useMemo(
    () =>
      discreetOnly
        ? discreetModules
        : WORKOUT_MODULES.filter((m) => m.zone === selectedZone),
    [discreetOnly, discreetModules, selectedZone]
  );

  const taskMap = useMemo(
    () => new Map(tasks.map((task) => [task.id, task])),
    [tasks]
  );

  const guide = useMemo(
    () => resolveBuiltinExerciseGuide(selectedKind, locale),
    [selectedKind, locale]
  );
  const tabMeta =
    WORKOUT_MODULES.find((x) => x.kind === selectedKind) ?? WORKOUT_MODULES[0];
  const boundTask = taskMap.get(tabMeta.taskId);

  const activePreviewMode =
    guide?.modes.find(
      (m) => m.id === (previewModeOverride ?? boundTask?.selected_mode_id)
    ) ?? guide?.modes[0];

  useEffect(() => {
    if (!focusKind) return;
    if (WORKOUT_MODULES.some((m) => m.kind === focusKind)) {
      setSelectedKind(focusKind);
      setSelectedZone(getZoneForKind(focusKind).id);
      setDiscreetOnly(false);
    }
    onConsumeFocusKind?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKind, focusSeq]);

  useEffect(() => {
    setPreviewModeOverride(null);
    setDemoPhaseIdx(0);
    setDemoProgress(0);
  }, [selectedKind]);

  useEffect(() => {
    if (!activePreviewMode || activePreviewMode.phases.length === 0) return;

    let rafId = 0;
    let lastTs = performance.now();
    const phasePreviewDurationMs = Math.min(
      3600,
      Math.max(
        1600,
        (activePreviewMode.phases[demoPhaseIdx]?.durationSecs ?? 3) * 850
      )
    );

    const step = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;
      setDemoProgress((prev) => {
        const next = prev + dt / phasePreviewDurationMs;
        if (next >= 1) {
          setDemoPhaseIdx((idx) => (idx + 1) % activePreviewMode.phases.length);
          return 0;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activePreviewMode, demoPhaseIdx]);

  const currentDemoPhase =
    activePreviewMode?.phases[demoPhaseIdx] ?? activePreviewMode?.phases[0];
  const demoCue: PhaseCue = currentDemoPhase?.cue ?? "contract";

  const customParams: CustomWorkoutParams = boundTask?.custom_workout ?? {
    contract_secs: 4,
    hold_secs: 3,
    relax_secs: 4,
    cycles: 10,
  };

  const handleSelectZone = (zoneId: BodyZoneId) => {
    setDiscreetOnly(false);
    setSelectedZone(zoneId);
    const inZone = WORKOUT_MODULES.filter((m) => m.zone === zoneId);
    if (inZone.length > 0 && !inZone.some((m) => m.kind === selectedKind)) {
      setSelectedKind(inZone[0].kind);
    }
  };

  const handleToggleDiscreetMode = (nextDiscreet: boolean) => {
    setDiscreetOnly(nextDiscreet);
    if (nextDiscreet) {
      if (!discreetModules.some((m) => m.kind === selectedKind)) {
        setSelectedKind(discreetModules[0].kind);
      }
    } else {
      setSelectedZone(getZoneForKind(selectedKind).id);
    }
  };

  const handleToggleScheduledReminder = async (nextEnabled: boolean) => {
    if (!boundTask) return;
    await api.saveTask({
      ...boundTask,
      enabled: nextEnabled,
    });
    onRefresh();
  };

  const handleSelectDefaultMode = async (modeId: string) => {
    if (!boundTask) return;
    await api.saveTask({
      ...boundTask,
      selected_mode_id: modeId,
    });
    onRefresh();
  };

  const handleSaveCustomKegel = async (patch: Partial<CustomWorkoutParams>) => {
    if (!boundTask) return;
    const next = { ...customParams, ...patch };
    await api.saveTask({
      ...boundTask,
      selected_mode_id: "kegel-custom",
      custom_workout: next,
    });
    onRefresh();
  };

  if (!guide) return null;

  return (
    <div className="space-y-5">
      {/* Header + Browse Mode Filter */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {t.nav.workouts}
        </h1>

        <div className="dp-segmented">
          <button
            type="button"
            data-active={!discreetOnly}
            onClick={() => handleToggleDiscreetMode(false)}
            className="dp-segmented-item !px-3 !py-1 !text-[11.5px]"
          >
            {t.workouts.filterAllZones}
          </button>
          <button
            type="button"
            data-active={discreetOnly}
            onClick={() => handleToggleDiscreetMode(true)}
            className="dp-segmented-item !px-3 !py-1 !text-[11.5px]"
          >
            {t.workouts.filterDiscreetOnly(discreetModules.length)}
          </button>
        </div>
      </header>

      {/* 6 Body Zones Grid (or Discreet Office Banner) */}
      {!discreetOnly ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BODY_ZONES.map((zone) => {
            const active = selectedZone === zone.id;
            const zoneMods = WORKOUT_MODULES.filter((m) => m.zone === zone.id);
            const enabledInZone = zoneMods.filter(
              (m) => taskMap.get(m.taskId)?.enabled
            ).length;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleSelectZone(zone.id)}
                className={`text-left rounded-[11px] px-3.5 py-3 transition cursor-pointer border ${
                  active
                    ? "bg-[var(--dp-surface)] border-[var(--dp-accent)] shadow-[0_1px_3px_rgba(30,91,73,0.10)]"
                    : "bg-[var(--dp-surface)] border-[var(--dp-border)] hover:border-[var(--dp-border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="inline-flex w-7 h-7 rounded-[7px] items-center justify-center shrink-0 border"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--dp-accent)",
                              borderColor: "var(--dp-accent)",
                              color: "var(--dp-accent-fg)",
                            }
                          : {
                              backgroundColor: "var(--dp-surface-subtle)",
                              borderColor: "var(--dp-border)",
                              color: "var(--dp-accent)",
                            }
                      }
                    >
                      <ModuleIcon kind={zone.representativeKind} size={15} />
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--dp-ink)] truncate">
                      {zone.title[locale]}
                    </span>
                  </div>

                  {enabledInZone > 0 && (
                    <span
                      className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10.5px] font-medium tabular-nums"
                      style={{
                        backgroundColor: "var(--dp-accent-tint)",
                        color: "var(--dp-accent)",
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: "var(--dp-accent)" }}
                      />
                      {t.workouts.zoneActiveBadge(
                        enabledInZone,
                        zoneMods.length
                      )}
                    </span>
                  )}
                </div>

                <p className="text-[11.5px] text-[var(--dp-ink-secondary)] truncate mt-1.5">
                  {zone.symptomHint[locale]}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className="rounded-[11px] px-4 py-3 border flex items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--dp-accent-tint)",
            borderColor: "var(--dp-accent-border)",
          }}
        >
          <div>
            <div
              className="text-[13px] font-semibold"
              style={{ color: "var(--dp-accent)" }}
            >
              {t.workouts.discreetBannerTitle}
            </div>
            <div className="text-[11.5px] text-[var(--dp-ink-secondary)] mt-0.5">
              {t.workouts.discreetBannerSub}
            </div>
          </div>
        </div>
      )}

      {/* Focused Module Strip within Active Body Zone */}
      <div className="flex flex-wrap gap-2">
        {visibleModules.map((m) => {
          const active = selectedKind === m.kind;
          const isScheduled = Boolean(taskMap.get(m.taskId)?.enabled);
          return (
            <button
              key={m.kind}
              type="button"
              onClick={() => {
                setSelectedKind(m.kind);
                if (!discreetOnly) {
                  setSelectedZone(m.zone);
                }
              }}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer border ${
                active
                  ? "bg-[var(--dp-accent)] text-[var(--dp-accent-fg)] border-transparent"
                  : "bg-[var(--dp-surface)] text-[var(--dp-ink)] border-[var(--dp-border)] hover:border-[var(--dp-border-strong)]"
              }`}
            >
              <ModuleIcon kind={m.kind} size={15} />
              <span>{getModuleShortName(m.kind, locale)}</span>
              <span
                className={`px-1.5 py-0.2 rounded-[5px] text-[10.5px] font-normal ${
                  active
                    ? "bg-white/18 text-[var(--dp-accent-fg)]"
                    : "bg-[var(--dp-surface-subtle)] text-[var(--dp-ink-secondary)]"
                }`}
              >
                {getPostureLabel(m.posture, locale)}
              </span>
              {isScheduled && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: active
                      ? "var(--dp-accent-fg)"
                      : "var(--dp-accent)",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Stage + Form Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Motion Stage (Light Warm Stone · Vector SVG) */}
        <div className="lg:col-span-2 dp-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--dp-ink-secondary)]">
              {currentDemoPhase?.visual || activePreviewMode?.coverVisual
                ? t.workouts.richMedia
                : t.workouts.vectorSvg}
            </span>

            <button
              type="button"
              onClick={() => setPreviewPrivacy((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[11.5px] font-medium transition cursor-pointer border ${
                previewPrivacy
                  ? "bg-[var(--dp-accent-tint)] text-[var(--dp-accent)] border-[var(--dp-accent-border)]"
                  : "bg-[var(--dp-surface-subtle)] text-[var(--dp-ink-secondary)] border-[var(--dp-border)] hover:text-[var(--dp-ink)]"
              }`}
            >
              <NavIcon name="privacy" size={14} />
              <span>
                {previewPrivacy
                  ? t.workouts.privacyActive
                  : t.workouts.privacySkin}
              </span>
            </button>
          </div>

          <div
            className="my-4 rounded-[10px] p-3 border border-[var(--dp-border)]"
            style={{ backgroundColor: "var(--dp-stage-bg)" }}
          >
            <TrainingVisualStage
              kind={selectedKind}
              cue={demoCue}
              phaseProgress={demoProgress}
              privacyMode={previewPrivacy}
              modeId={activePreviewMode?.id}
              phaseIndex={demoPhaseIdx}
              locale={locale}
              media={
                currentDemoPhase?.visual ??
                activePreviewMode?.coverVisual ??
                null
              }
              maxHeightClass="h-[208px]"
            />
          </div>

          {guide.modes.length > 1 && !previewPrivacy && (
            <div className="flex flex-wrap justify-center gap-1.5 mb-2">
              {guide.modes.map((m) => {
                const active = activePreviewMode?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPreviewModeOverride(m.id);
                      setDemoPhaseIdx(0);
                      setDemoProgress(0);
                    }}
                    className={`px-2.5 py-0.5 rounded-[6px] text-[11px] font-medium transition cursor-pointer border ${
                      active
                        ? "bg-[var(--dp-accent-tint)] text-[var(--dp-accent)] border-[var(--dp-accent-border)]"
                        : "bg-[var(--dp-surface-subtle)] text-[var(--dp-ink-secondary)] border-[var(--dp-border)] hover:text-[var(--dp-ink)]"
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          )}

          <div className="text-center">
            <div className="text-[13px] font-semibold text-[var(--dp-ink)]">
              {previewPrivacy
                ? currentDemoPhase?.privacyLabel
                : currentDemoPhase?.label}
            </div>
            <div className="text-[11.5px] text-[var(--dp-ink-secondary)] mt-0.5">
              {previewPrivacy
                ? currentDemoPhase?.privacyHint
                : currentDemoPhase?.hint}
            </div>
          </div>
        </div>

        {/* Form Cues + Integrated Reminder Switch */}
        <div className="lg:col-span-3 dp-card p-5 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="dp-icon-well !w-8 !h-8 shrink-0">
                  <ModuleIcon kind={selectedKind} size={18} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[16px] font-semibold tracking-[-0.015em]">
                      {guide.name}
                    </h2>
                    <span
                      className={`dp-badge ${
                        tabMeta.posture === "seated_discreet"
                          ? "dp-badge-accent"
                          : ""
                      }`}
                    >
                      {getPostureLabel(tabMeta.posture, locale)}
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--dp-ink-secondary)] mt-0.5">
                    {guide.tagline}
                  </p>
                </div>
              </div>
            </div>

            {/* Direct Schedule Guard Toggle inside Studio */}
            {boundTask && (
              <div className="rounded-[9px] px-3 py-2 bg-[var(--dp-surface-subtle)] border border-[var(--dp-border)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 text-[12px]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: boundTask.enabled
                        ? "var(--dp-accent)"
                        : "var(--dp-border-strong)",
                    }}
                  />
                  <span className="font-medium text-[var(--dp-ink)] shrink-0">
                    {t.workouts.scheduleGuardLabel}
                  </span>
                  <span className="text-[var(--dp-ink-secondary)] truncate tabular-nums">
                    {boundTask.enabled
                      ? t.workouts.scheduleGuardOn(
                          formatTriggerSummary(boundTask.trigger, locale)
                        )
                      : t.workouts.scheduleGuardOff(
                          formatTriggerSummary(boundTask.trigger, locale)
                        )}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {onOpenScheduleRule && (
                    <button
                      type="button"
                      onClick={() => onOpenScheduleRule(boundTask.id)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--dp-ink-secondary)] hover:text-[var(--dp-ink)] transition cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>{t.workouts.editInSchedule}</span>
                    </button>
                  )}
                  <TactileSwitch
                    checked={boundTask.enabled}
                    onChange={handleToggleScheduledReminder}
                    ariaLabel={guide.name}
                  />
                </div>
              </div>
            )}

            <p className="text-[12.5px] text-[var(--dp-ink-secondary)] leading-relaxed">
              {guide.whyItMatters}
            </p>
          </div>

          <div className="space-y-2 pt-1 border-t border-[var(--dp-border)]">
            <div className="text-[12px] font-semibold text-[var(--dp-ink)]">
              {t.workouts.formKeyPoints}
            </div>
            <div className="space-y-1.5">
              {guide.howToSteps.map((step, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 text-[12.5px] text-[var(--dp-ink-secondary)] leading-relaxed"
                >
                  <span
                    className="mt-1 inline-flex w-4 h-4 rounded-full items-center justify-center text-[10px] font-mono shrink-0"
                    style={{
                      backgroundColor: "var(--dp-accent-tint)",
                      color: "var(--dp-accent)",
                    }}
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          {guide.cautions.length > 0 && (
            <div
              className="rounded-[9px] px-3.5 py-2.5 space-y-1 border"
              style={{
                backgroundColor: "var(--dp-warn-tint)",
                borderColor: "var(--dp-warn-border)",
              }}
            >
              <div
                className="text-[11.5px] font-semibold"
                style={{ color: "var(--dp-warn)" }}
              >
                {t.workouts.cautionsTitle}
              </div>
              {guide.cautions.map((c, i) => (
                <p
                  key={i}
                  className="text-[11.5px] text-[var(--dp-ink-secondary)] leading-relaxed"
                >
                  {c}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Routines Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-semibold">{t.workouts.modesTitle}</h3>
          {!license.is_pro && (
            <span className="text-[12px] tabular-nums text-[var(--dp-ink-muted)]">
              {t.workouts.trialsRemaining(license.free_pro_trials_remaining)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {guide.modes.map((mode) => {
            const isDefault =
              (boundTask?.selected_mode_id ?? guide.modes[0].id) === mode.id;
            const locked =
              mode.proOnly &&
              !license.is_pro &&
              license.free_pro_trials_remaining === 0;

            return (
              <div
                key={mode.id}
                className="dp-card p-4 flex flex-col justify-between gap-3.5"
                style={
                  isDefault
                    ? { borderColor: "var(--dp-accent-border)" }
                    : undefined
                }
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[13.5px]">
                        {mode.name}
                      </span>
                      <span
                        className={`dp-badge ${
                          mode.proOnly ? "" : "dp-badge-accent"
                        }`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                    {isDefault && (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium"
                        style={{ color: "var(--dp-accent)" }}
                      >
                        <Check className="w-3 h-3" />
                        {t.common.defaultBadge}
                      </span>
                    )}
                  </div>

                  <p className="text-[12px] text-[var(--dp-ink-secondary)] tabular-nums">
                    {mode.id === "kegel-custom"
                      ? `${customParams.contract_secs}s · ${customParams.hold_secs}s · ${customParams.relax_secs}s × ${customParams.cycles}`
                      : mode.summary}
                  </p>

                  {mode.id === "kegel-custom" && (
                    <div className="pt-2 grid grid-cols-4 gap-2">
                      {(
                        [
                          [
                            t.workouts.contract,
                            "contract_secs",
                            customParams.contract_secs,
                          ],
                          [t.workouts.hold, "hold_secs", customParams.hold_secs],
                          [
                            t.workouts.relax,
                            "relax_secs",
                            customParams.relax_secs,
                          ],
                          [t.workouts.cycles, "cycles", customParams.cycles],
                        ] as const
                      ).map(([lbl, key, val]) => (
                        <div key={key}>
                          <label className="block text-[10.5px] text-[var(--dp-ink-muted)] mb-1">
                            {lbl}
                          </label>
                          <input
                            type="number"
                            min={key === "hold_secs" ? 0 : 1}
                            max={30}
                            disabled={!license.is_pro}
                            value={val}
                            onChange={(e) =>
                              handleSaveCustomKegel({
                                [key]: Math.max(
                                  key === "hold_secs" ? 0 : 1,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-full px-2 py-1 dp-input text-[12px] font-mono tabular-nums text-center disabled:opacity-45"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {locked ? (
                    <button
                      type="button"
                      onClick={onGoUpgrade}
                      className="flex-1 dp-btn-secondary py-2 text-[12px]"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {t.workouts.unlockPro}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          api.triggerTaskNow(tabMeta.taskId, mode.id)
                        }
                        className="flex-1 dp-btn-primary py-2 text-[12px]"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {mode.proOnly && !license.is_pro
                          ? t.workouts.tryFree
                          : t.common.start}
                      </button>
                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSelectDefaultMode(mode.id)}
                          className="dp-btn-secondary px-3 py-2 text-[12px]"
                        >
                          {t.common.setDefault}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
