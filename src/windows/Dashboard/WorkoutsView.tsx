import React, { useEffect, useState } from "react";
import { Check, Lock, Play } from "lucide-react";
import {
  AppLocale,
  AppSettings,
  CustomWorkoutParams,
  LicenseView,
  PhaseCue,
  ReminderTask,
  TaskKind,
} from "../../types";
import { getExerciseGuides } from "../../lib/builtinTemplates";
import { getDict, getModuleShortName } from "../../i18n";
import { ExerciseVisual } from "../../components/animations/ExerciseAnimations";
import { ModuleIcon, NavIcon } from "../../components/icons/DeskPulseIcons";
import { api } from "../../lib/ipc";

interface Props {
  locale: AppLocale;
  tasks: ReminderTask[];
  settings: AppSettings;
  license: LicenseView;
  focusKind?: TaskKind | null;
  focusSeq?: number;
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

const STUDIO_MODULES: { kind: TaskKind; taskId: string }[] = [
  { kind: "cervical", taskId: "builtin-cervical" },
  { kind: "kegel", taskId: "builtin-kegel" },
  { kind: "calf_raise", taskId: "builtin-calf-raise" },
  { kind: "wrist", taskId: "builtin-wrist" },
  { kind: "upper_back", taskId: "builtin-upper-back" },
  { kind: "standing", taskId: "builtin-standing" },
  { kind: "breathing", taskId: "builtin-breathing" },
  { kind: "eye_rest", taskId: "builtin-eye-rest" },
  { kind: "micro_check", taskId: "builtin-micro-check" },
];

export const WorkoutsView: React.FC<Props> = ({
  locale,
  tasks,
  settings,
  license,
  focusKind,
  focusSeq,
  onRefresh,
  onGoUpgrade,
}) => {
  const t = getDict(locale);
  const guides = getExerciseGuides(locale);

  const [selectedKind, setSelectedKind] = useState<TaskKind>(
    focusKind && guides[focusKind] ? focusKind : "cervical"
  );
  const [previewPrivacy, setPreviewPrivacy] = useState(false);
  const [viewStyle, setViewStyle] = useState<"compare" | "svg" | "gif">(
    "compare"
  );
  const [previewModeOverride, setPreviewModeOverride] = useState<string | null>(
    null
  );
  const [demoPhaseIdx, setDemoPhaseIdx] = useState(0);
  const [demoProgress, setDemoProgress] = useState(0);

  const guide = guides[selectedKind];
  const tabMeta =
    STUDIO_MODULES.find((x) => x.kind === selectedKind) ?? STUDIO_MODULES[0];
  const boundTask = tasks.find((x) => x.id === tabMeta.taskId);

  const activePreviewMode =
    guide?.modes.find(
      (m) => m.id === (previewModeOverride ?? boundTask?.selected_mode_id)
    ) ?? guide?.modes[0];

  useEffect(() => {
    if (focusKind && guides[focusKind]) {
      setSelectedKind(focusKind);
    }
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
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {t.nav.workouts}
        </h1>
        <button
          onClick={async () => {
            const nextDefault =
              (settings.animation_style ?? "svg") === "svg" ? "gif" : "svg";
            await api.updateSettings({
              ...settings,
              animation_style: nextDefault,
            });
            onRefresh();
          }}
          className="dp-btn-secondary px-3 py-1.5 text-[11.5px] font-mono"
        >
          {t.workouts.defaultRender(
            (settings.animation_style ?? "svg").toUpperCase()
          )}
        </button>
      </header>

      {/* Module Selector Strip (Zero Emojis — Custom SVGs) */}
      <div className="flex flex-wrap gap-1.5">
        {STUDIO_MODULES.map((m) => {
          const active = selectedKind === m.kind;
          return (
            <button
              key={m.kind}
              onClick={() => setSelectedKind(m.kind)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12px] font-medium transition cursor-pointer border ${
                active
                  ? "bg-[var(--dp-accent)] text-[var(--dp-accent-fg)] border-transparent"
                  : "bg-[var(--dp-surface)] text-[var(--dp-ink-secondary)] border-[var(--dp-border)] hover:text-[var(--dp-ink)] hover:border-[var(--dp-border-strong)]"
              }`}
            >
              <ModuleIcon kind={m.kind} size={15} />
              <span>{getModuleShortName(m.kind, locale)}</span>
            </button>
          );
        })}
      </div>

      {/* Stage + Form Guide */}
      <div
        className={`grid grid-cols-1 ${
          viewStyle === "compare" ? "" : "lg:grid-cols-5"
        } gap-4`}
      >
        {/* Motion Stage (Light Warm Stone) */}
        <div
          className={`${
            viewStyle === "compare" ? "" : "lg:col-span-2"
          } dp-card p-5 flex flex-col justify-between`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="dp-segmented">
              {(
                [
                  ["compare", t.workouts.compareView],
                  ["svg", t.workouts.vectorSvg],
                  ["gif", t.workouts.gif3d],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  data-active={viewStyle === mode}
                  onClick={() => setViewStyle(mode)}
                  className="dp-segmented-item !px-2.5 !py-1 !text-[11.5px]"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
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
            <ExerciseVisual
              kind={selectedKind}
              cue={demoCue}
              phaseProgress={demoProgress}
              privacyMode={previewPrivacy}
              modeId={activePreviewMode?.id}
              phaseIndex={demoPhaseIdx}
              renderStyle={viewStyle}
              locale={locale}
            />
          </div>

          {guide.modes.length > 1 && !previewPrivacy && (
            <div className="flex flex-wrap justify-center gap-1.5 mb-2">
              {guide.modes.map((m) => {
                const active = activePreviewMode?.id === m.id;
                return (
                  <button
                    key={m.id}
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

        {/* Form Cues Card */}
        <div
          className={`${
            viewStyle === "compare" ? "" : "lg:col-span-3"
          } dp-card p-5 space-y-4`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="dp-icon-well !w-8 !h-8">
                <ModuleIcon kind={selectedKind} size={18} />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em]">
                  {guide.name}
                </h2>
                <p className="text-[12px] text-[var(--dp-ink-secondary)]">
                  {guide.tagline}
                </p>
              </div>
            </div>
            <p className="text-[12.5px] text-[var(--dp-ink-secondary)] leading-relaxed pt-1">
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
                          [t.workouts.contract, "contract_secs", customParams.contract_secs],
                          [t.workouts.hold, "hold_secs", customParams.hold_secs],
                          [t.workouts.relax, "relax_secs", customParams.relax_secs],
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
                      onClick={onGoUpgrade}
                      className="flex-1 dp-btn-secondary py-2 text-[12px]"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {t.workouts.unlockPro}
                    </button>
                  ) : (
                    <>
                      <button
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
