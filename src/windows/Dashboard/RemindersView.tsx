import React, { useEffect, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Film,
  Image as ImageIcon,
  Lock,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import {
  AppLocale,
  CustomTrainingPhase,
  CustomTrainingSpec,
  DailyGoalSpec,
  LicenseView,
  MediaAsset,
  OfficePresetSpec,
  PhaseCue,
  ReminderTask,
  RuntimeTaskStatus,
  SchedulerSnapshot,
  TriggerConfig,
} from "../../types";
import { api, isTauriRuntime, resolveMediaUrl } from "../../lib/ipc";
import {
  getOfficePresets,
  getWeekdayLabels,
} from "../../lib/builtinTemplates";
import {
  getSoundPresets,
  playNotificationSound,
  SoundPreset,
} from "../../lib/soundSynth";
import {
  formatTriggerSummary,
  getDict,
  resolveTaskCopy,
} from "../../i18n";
import {
  BODY_ZONES,
  CarePlanSpec,
  estimateHourlyReminders,
  getModuleMeta,
  getPostureLabel,
  PAIN_CARE_PLANS,
  WORKOUT_MODULES,
} from "../../lib/bodyZones";
import {
  ModuleIcon,
  PresetIcon,
  TactileSwitch,
} from "../../components/icons/DeskPulseIcons";

interface Props {
  locale: AppLocale;
  tasks: ReminderTask[];
  scheduler: SchedulerSnapshot;
  license: LicenseView;
  soundVolume: number;
  focusEditTaskId?: string | null;
  focusEditSeq?: number;
  onConsumeFocusEdit?: () => void;
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

function parseQuickStepsInput(raw: string, fallbackStep: number): number[] {
  const nums = raw
    .split(/[,，\s/]+/)
    .map((s) => Math.floor(Number(s.trim())))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 100000);
  const dedup: number[] = [];
  for (const n of nums) {
    if (!dedup.includes(n)) dedup.push(n);
    if (dedup.length >= 3) break;
  }
  return dedup.length > 0 ? dedup : [Math.max(1, fallbackStep)];
}

export const RemindersView: React.FC<Props> = ({
  locale,
  tasks,
  scheduler,
  license,
  soundVolume,
  focusEditTaskId,
  focusEditSeq,
  onConsumeFocusEdit,
  onRefresh,
  onGoUpgrade,
}) => {
  const t = getDict(locale);
  const [editingTask, setEditingTask] = useState<ReminderTask | null>(null);
  const [onlyEnabledFilter, setOnlyEnabledFilter] = useState(false);
  const [applyingPlanId, setApplyingPlanId] = useState<string | null>(null);
  const [newTimeInput, setNewTimeInput] = useState("10:30");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [editorSessionId, setEditorSessionId] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [quickStepsDraft, setQuickStepsDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorSessionRef = useRef(0);

  const uploadingMedia = uploadingCount > 0;

  const openOrCloseEditor = (nextTask: ReminderTask | null) => {
    const nextSession = editorSessionRef.current + 1;
    editorSessionRef.current = nextSession;
    setEditorSessionId(nextSession);
    setUploadingCount(0);
    setDragActive(false);
    setModalError(null);
    if (nextTask?.daily_goal?.mode === "quota") {
      setQuickStepsDraft(nextTask.daily_goal.quick_steps.join(", "));
    } else {
      setQuickStepsDraft("");
    }
    setEditingTask(nextTask);
  };

  const cleanBackendError = (err: unknown): string =>
    String(err)
      .replace("PRO_LIMIT_CUSTOM_3:", "")
      .replace("PRO_CUSTOM_MEDIA:", "");

  const isEditableCustomRule = (task: ReminderTask | null): boolean =>
    Boolean(task && !task.builtin && !task.id.startsWith("preset-"));

  const ensureCustomTraining = (task: ReminderTask): CustomTrainingSpec =>
    task.custom_training ?? {
      mode: "display_only",
      media_assets: [],
      cycles: 1,
      phases: [],
    };

  const appendUploadedAssetsForSession = (
    sessionToken: number,
    incoming: MediaAsset[]
  ) => {
    if (incoming.length === 0 || editorSessionRef.current !== sessionToken) {
      return;
    }
    setEditingTask((prev) => {
      if (!prev || editorSessionRef.current !== sessionToken) return prev;
      const cur = ensureCustomTraining(prev);
      const nextAssets = [...cur.media_assets];
      for (const asset of incoming) {
        if (!nextAssets.some((a) => a.id === asset.id)) {
          nextAssets.push(asset);
        }
      }
      return {
        ...prev,
        custom_training: {
          ...cur,
          media_assets: nextAssets,
        },
      };
    });
  };

  const runSessionScopedImport = async (
    importer: () => Promise<MediaAsset[]>
  ) => {
    const sessionToken = editorSessionRef.current;
    setModalError(null);
    setUploadingCount((c) => c + 1);
    try {
      const added = await importer();
      appendUploadedAssetsForSession(sessionToken, added);
    } catch (err) {
      if (editorSessionRef.current === sessionToken) {
        setModalError(cleanBackendError(err));
      }
    } finally {
      if (editorSessionRef.current === sessionToken) {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    await runSessionScopedImport(async () => {
      const added: MediaAsset[] = [];
      for (const file of arr) {
        const asset = await api.importUserMediaFile(file);
        added.push(asset);
      }
      return added;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (
      !isTauriRuntime() ||
      !license.is_pro ||
      !isEditableCustomRule(editingTask)
    ) {
      return;
    }
    let disposed = false;
    const boundSession = editorSessionRef.current;
    const unlistenPromise = getCurrentWebview().onDragDropEvent(async (ev) => {
      if (disposed || editorSessionRef.current !== boundSession) return;
      if (ev.payload.type === "over" || ev.payload.type === "enter") {
        setDragActive(true);
      } else if (ev.payload.type === "leave") {
        setDragActive(false);
      } else if (ev.payload.type === "drop") {
        setDragActive(false);
        const paths = ev.payload.paths ?? [];
        if (paths.length === 0) return;
        await runSessionScopedImport(async () => {
          const added: MediaAsset[] = [];
          for (const p of paths) {
            const asset = await api.importUserMediaPath(p);
            added.push(asset);
          }
          return added;
        });
      }
    });
    return () => {
      disposed = true;
      setDragActive(false);
      unlistenPromise.then((fn) => fn());
    };
  }, [
    editorSessionId,
    Boolean(editingTask),
    editingTask?.id,
    editingTask?.builtin,
    license.is_pro,
  ]);

  const statusMap = new Map(scheduler.statuses.map((s) => [s.task_id, s]));
  const builtinTasks = tasks.filter((x) => x.builtin);
  const customTasks = tasks.filter((x) => !x.builtin);
  const enabledBuiltinTasks = builtinTasks.filter((x) => x.enabled);
  const enabledCustomCount = customTasks.filter((x) => x.enabled).length;
  const totalEnabledCount = tasks.filter((x) => x.enabled).length;
  const hourlyLoad = estimateHourlyReminders(tasks);
  const isDenseLoad = hourlyLoad > 6.5;

  useEffect(() => {
    if (!focusEditTaskId) return;
    const target = tasks.find((x) => x.id === focusEditTaskId);
    if (target) {
      setErrorBanner(null);
      openOrCloseEditor(structuredClone(target));
    }
    onConsumeFocusEdit?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusEditTaskId, focusEditSeq]);

  const isPlanActive = (plan: CarePlanSpec): boolean => {
    if (enabledBuiltinTasks.length !== plan.enabledTaskIds.length) return false;
    const set = new Set(plan.enabledTaskIds);
    return enabledBuiltinTasks.every((task) => set.has(task.id));
  };

  const handleApplyCarePlan = async (plan: CarePlanSpec) => {
    if (applyingPlanId) return;
    setErrorBanner(null);
    setApplyingPlanId(plan.id);
    try {
      const targetSet = new Set(plan.enabledTaskIds);
      for (const task of builtinTasks) {
        const shouldEnable = targetSet.has(task.id);
        if (task.enabled !== shouldEnable) {
          await api.saveTask({ ...task, enabled: shouldEnable });
        }
      }
      onRefresh();
    } catch (err) {
      setErrorBanner(cleanBackendError(err));
    } finally {
      setApplyingPlanId(null);
    }
  };

  const presets = getOfficePresets(locale);
  const weekdays = getWeekdayLabels(locale);
  const soundPresets = getSoundPresets(locale);

  const openNewCustomModal = () => {
    setErrorBanner(null);
    openOrCloseEditor({
      id: "",
      builtin: false,
      kind: "custom",
      title: "",
      subtitle: "",
      icon: "bell",
      enabled: true,
      trigger: {
        type: "interval",
        every_minutes: 45,
        reset_on_idle: true,
      },
      popup_intensity: "hud",
      sound: "drop",
      selected_mode_id: null,
      custom_workout: null,
      water_ml_step: null,
      custom_training: null,
      daily_goal: null,
    });
  };

  const handleToggleTask = async (task: ReminderTask, nextEnabled: boolean) => {
    setErrorBanner(null);
    try {
      await api.saveTask({ ...task, enabled: nextEnabled });
      onRefresh();
    } catch (err) {
      setErrorBanner(cleanBackendError(err));
    }
  };

  const handleDelete = async (taskId: string) => {
    await api.deleteTask(taskId);
    onRefresh();
  };

  const handleApplyOfficePreset = async (preset: OfficePresetSpec) => {
    setErrorBanner(null);
    const existing = tasks.find((x) => x.id === preset.presetId);
    try {
      if (existing) {
        await api.saveTask({
          ...existing,
          kind: preset.kind ?? existing.kind,
          selected_mode_id:
            preset.selectedModeId !== undefined
              ? preset.selectedModeId
              : existing.selected_mode_id,
          enabled: !existing.enabled,
        });
      } else {
        await api.saveTask({
          id: preset.presetId,
          builtin: false,
          kind: preset.kind ?? "custom",
          title: preset.title,
          subtitle: preset.subtitle,
          icon: preset.iconKey,
          enabled: true,
          trigger: structuredClone(preset.trigger),
          popup_intensity: "hud",
          sound: preset.sound,
          selected_mode_id: preset.selectedModeId ?? null,
          custom_workout: null,
          water_ml_step: null,
        });
      }
      onRefresh();
    } catch (err) {
      setErrorBanner(cleanBackendError(err));
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || uploadingMedia) return;
    const saveSession = editorSessionRef.current;
    setModalError(null);
    const isBuiltinOrPreset =
      editingTask.builtin || editingTask.id.startsWith("preset-");
    if (!isBuiltinOrPreset && !editingTask.title.trim()) {
      setModalError(t.reminders.titleRequired);
      return;
    }
    try {
      await api.saveTask({
        ...editingTask,
        title: editingTask.title.trim(),
        subtitle:
          editingTask.subtitle.trim() || t.reminders.defaultNote,
      });
      if (editorSessionRef.current === saveSession) {
        openOrCloseEditor(null);
      }
      setErrorBanner(null);
      onRefresh();
    } catch (err) {
      if (editorSessionRef.current === saveSession) {
        setModalError(cleanBackendError(err));
      }
    }
  };

  const mediaKindLabel = (asset: MediaAsset): string => {
    if (asset.kind === "video") return t.reminders.mediaKindVideo;
    if (asset.kind === "animated_image") return t.reminders.mediaKindAnim;
    return t.reminders.mediaKindImage;
  };

  const moveMediaAsset = (index: number, delta: -1 | 1) => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    const target = index + delta;
    if (target < 0 || target >= ct.media_assets.length) return;
    const next = [...ct.media_assets];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setEditingTask({
      ...editingTask,
      custom_training: { ...ct, media_assets: next },
    });
  };

  const removeMediaAsset = (assetId: string) => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    const nextAssets = ct.media_assets.filter((a) => a.id !== assetId);
    const nextPhases = ct.phases.map((p) =>
      p.media_id === assetId ? { ...p, media_id: null } : p
    );
    setEditingTask({
      ...editingTask,
      custom_training: {
        ...ct,
        media_assets: nextAssets,
        phases: nextPhases,
      },
    });
  };

  const toggleCustomGuidedMode = (guided: boolean) => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    const defaultPhases: CustomTrainingPhase[] =
      ct.phases.length > 0
        ? ct.phases
        : [
            {
              id: `phase-${Date.now()}`,
              label:
                editingTask.title.trim() ||
                t.reminders.guidedStepLabelPlaceholder(1),
              hint: "",
              duration_secs: 30,
              cue: "focus",
              media_id: null,
            },
          ];
    setEditingTask({
      ...editingTask,
      custom_training: {
        ...ct,
        mode: guided ? "guided" : "display_only",
        cycles: Math.max(1, ct.cycles || 1),
        phases: guided ? defaultPhases : ct.phases,
      },
    });
  };

  const updateGuidedPhase = (
    phaseId: string,
    patch: Partial<CustomTrainingPhase>
  ) => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    setEditingTask({
      ...editingTask,
      custom_training: {
        ...ct,
        phases: ct.phases.map((p) =>
          p.id === phaseId ? { ...p, ...patch } : p
        ),
      },
    });
  };

  const addGuidedPhase = () => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    const nextIdx = ct.phases.length + 1;
    setEditingTask({
      ...editingTask,
      custom_training: {
        ...ct,
        phases: [
          ...ct.phases,
          {
            id: `phase-${Date.now()}-${nextIdx}`,
            label: t.reminders.guidedStepLabelPlaceholder(nextIdx),
            hint: "",
            duration_secs: 20,
            cue: "focus",
            media_id: null,
          },
        ],
      },
    });
  };

  const removeGuidedPhase = (phaseId: string) => {
    if (!editingTask) return;
    const ct = ensureCustomTraining(editingTask);
    if (ct.phases.length <= 1) return;
    setEditingTask({
      ...editingTask,
      custom_training: {
        ...ct,
        phases: ct.phases.filter((p) => p.id !== phaseId),
      },
    });
  };

  const switchTriggerType = (type: TriggerConfig["type"]) => {
    if (!editingTask) return;
    let trigger: TriggerConfig;
    if (type === "interval") {
      trigger = { type: "interval", every_minutes: 45, reset_on_idle: true };
    } else if (type === "fixed_time") {
      trigger = {
        type: "fixed_time",
        times: ["10:30", "15:30"],
        weekdays: [1, 2, 3, 4, 5],
      };
    } else {
      trigger = { type: "countdown", duration_minutes: 25 };
    }
    setEditingTask({
      ...editingTask,
      trigger,
      daily_goal: type === "countdown" ? null : editingTask.daily_goal,
    });
  };

  const switchDailyGoalMode = (mode: "none" | "quota" | "paced") => {
    if (!editingTask) return;
    if (mode === "none") {
      setQuickStepsDraft("");
      setEditingTask({ ...editingTask, daily_goal: null });
      return;
    }
    if (mode === "quota") {
      let nextGoal: DailyGoalSpec;
      if (editingTask.kind === "hydration") {
        const step = editingTask.water_ml_step ?? 200;
        const steps = [150, 200, 300];
        nextGoal = {
          mode: "quota",
          target: 2000,
          unit: "ml",
          default_step: step,
          quick_steps: steps,
          stop_when_met: true,
          reset_timer_on_log: true,
          ledger_key: "hydration",
        };
        setQuickStepsDraft(steps.join(", "));
      } else if (editingTask.builtin) {
        const steps = [1, 2];
        nextGoal = {
          mode: "quota",
          target: 4,
          unit: locale === "en" ? "sets" : "组",
          default_step: 1,
          quick_steps: steps,
          stop_when_met: true,
          reset_timer_on_log: true,
        };
        setQuickStepsDraft(steps.join(", "));
      } else {
        const steps = [10, 15, 20];
        nextGoal = {
          mode: "quota",
          target: 30,
          unit: locale === "en" ? "reps" : "个",
          default_step: 10,
          quick_steps: steps,
          stop_when_met: true,
          reset_timer_on_log: true,
        };
        setQuickStepsDraft(steps.join(", "));
      }
      setEditingTask({ ...editingTask, daily_goal: nextGoal });
      return;
    }
    setQuickStepsDraft("");
    setEditingTask({
      ...editingTask,
      daily_goal: {
        mode: "paced",
        target_count: editingTask.kind === "hydration" ? null : 4,
        stop_when_met: true,
        reset_timer_on_log: true,
        ...(editingTask.kind === "hydration"
          ? { ledger_key: "hydration" }
          : {}),
      },
    });
  };

  const renderTaskGoalBadges = (
    st: RuntimeTaskStatus | undefined,
    enabled: boolean
  ) => {
    if (!st) return null;
    const hasProgress =
      st.progress_current !== undefined && st.progress_current !== null;
    const isMet =
      st.daily_state === "goal_met_paused" ||
      st.daily_state === "goal_met_continuing";

    return (
      <>
        {hasProgress && (
          <span
            className={`dp-badge tabular-nums ${
              isMet ? "dp-badge-accent" : ""
            }`}
          >
            {st.progress_target
              ? `${st.progress_current} / ${st.progress_target} ${
                  st.progress_unit ?? ""
                }`.trim()
              : t.reminders.goalPacedUnlimitedBadge(st.progress_current!)}
          </span>
        )}
        {enabled &&
          (st.daily_state === "goal_met_paused" ? (
            <span className="dp-badge dp-badge-accent">
              {st.next_fire_label}
            </span>
          ) : (
            <span className="text-[11px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
              {st.next_fire_label}
            </span>
          ))}
      </>
    );
  };

  return (
    <div className="space-y-7">
      <header className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {t.nav.reminders}
        </h1>
        <button
          onClick={openNewCustomModal}
          className="dp-btn-primary px-3.5 py-2 text-[12.5px]"
        >
          <Plus className="w-4 h-4" />
          {t.reminders.newRule}
        </button>
      </header>

      {errorBanner && (
        <div
          className="rounded-[10px] px-4 py-3 flex items-center justify-between gap-4 text-[12.5px] border"
          style={{
            backgroundColor: "var(--dp-warn-tint)",
            borderColor: "var(--dp-warn-border)",
            color: "var(--dp-warn)",
          }}
        >
          <span>{errorBanner}</span>
          {!license.is_pro && (
            <button
              onClick={onGoUpgrade}
              className="dp-btn-primary shrink-0 px-3 py-1.5 text-[12px]"
            >
              {t.reminders.upgradeAction}
            </button>
          )}
        </div>
      )}

      {/* Cadence Density Indicator */}
      <div
        className="rounded-[10px] px-4 py-2.5 border flex flex-wrap items-center justify-between gap-2 text-[12px]"
        style={
          totalEnabledCount === 0
            ? {
                backgroundColor: "var(--dp-surface-subtle)",
                borderColor: "var(--dp-border)",
                color: "var(--dp-ink-secondary)",
              }
            : isDenseLoad
              ? {
                  backgroundColor: "var(--dp-warn-tint)",
                  borderColor: "var(--dp-warn-border)",
                  color: "var(--dp-ink)",
                }
              : {
                  backgroundColor: "var(--dp-surface)",
                  borderColor: "var(--dp-border)",
                  color: "var(--dp-ink)",
                }
        }
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                totalEnabledCount === 0
                  ? "var(--dp-border-strong)"
                  : isDenseLoad
                    ? "var(--dp-warn)"
                    : "var(--dp-accent)",
            }}
          />
          <span className="tabular-nums">
            {totalEnabledCount === 0
              ? t.reminders.cadenceEmpty
              : t.reminders.cadenceSummary(totalEnabledCount, hourlyLoad)}
          </span>
        </div>

        {totalEnabledCount > 0 && (
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-medium"
            style={
              isDenseLoad
                ? {
                    backgroundColor: "rgba(122, 84, 25, 0.10)",
                    color: "var(--dp-warn)",
                  }
                : {
                    backgroundColor: "var(--dp-accent-tint)",
                    color: "var(--dp-accent)",
                  }
            }
          >
            {isDenseLoad
              ? t.reminders.cadenceDense
              : t.reminders.cadenceBalanced}
          </span>
        )}
      </div>

      {/* One-Click Pain-Point Care Plans */}
      <section className="space-y-3">
        <div>
          <h2 className="text-[14px] font-semibold">
            {t.reminders.carePlansTitle}
          </h2>
          <p className="text-[12px] text-[var(--dp-ink-secondary)] mt-0.5">
            {t.reminders.carePlansSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PAIN_CARE_PLANS.map((plan) => {
            const matched = isPlanActive(plan);
            return (
              <div
                key={plan.id}
                className="dp-card p-3.5 flex items-start justify-between gap-3"
                style={
                  matched
                    ? { borderColor: "var(--dp-accent)" }
                    : undefined
                }
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="dp-icon-well !w-8 !h-8 shrink-0"
                    style={
                      plan.iconKind === "hydration"
                        ? {
                            backgroundColor: "var(--dp-water-tint)",
                            color: "var(--dp-water)",
                          }
                        : undefined
                    }
                  >
                    <ModuleIcon kind={plan.iconKind} size={17} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[13px] font-semibold">
                        {plan.title[locale]}
                      </span>
                      <span className="dp-badge !text-[10.5px]">
                        {plan.badge[locale]}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[var(--dp-ink-secondary)] leading-relaxed mt-1">
                      {plan.desc[locale]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={matched || applyingPlanId !== null}
                  onClick={() => handleApplyCarePlan(plan)}
                  className={
                    matched
                      ? "dp-btn-secondary shrink-0 px-2.5 py-1.5 text-[11.5px] !cursor-default"
                      : "dp-btn-primary shrink-0 px-2.5 py-1.5 text-[11.5px]"
                  }
                >
                  {matched ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {t.reminders.currentPlan}
                    </>
                  ) : (
                    t.reminders.applyPlan
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Built-in Wellness Modules Grouped by Body Area */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[14px] font-semibold">
              {t.reminders.builtinTitle}
            </h2>
            <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
              {t.reminders.activeCount(
                enabledBuiltinTasks.length,
                builtinTasks.length
              )}
            </span>
          </div>

          <div className="dp-segmented">
            <button
              type="button"
              data-active={!onlyEnabledFilter}
              onClick={() => setOnlyEnabledFilter(false)}
              className="dp-segmented-item !px-2.5 !py-0.5 !text-[11px]"
            >
              {t.reminders.filterAll(builtinTasks.length)}
            </button>
            <button
              type="button"
              data-active={onlyEnabledFilter}
              onClick={() => setOnlyEnabledFilter(true)}
              className="dp-segmented-item !px-2.5 !py-0.5 !text-[11px]"
            >
              {t.reminders.filterEnabled(enabledBuiltinTasks.length)}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {/* Hydration Card */}
          {(() => {
            const hydrationTask = builtinTasks.find(
              (x) => x.kind === "hydration"
            );
            if (!hydrationTask) return null;
            if (onlyEnabledFilter && !hydrationTask.enabled) return null;
            const st = statusMap.get(hydrationTask.id);
            const copy = resolveTaskCopy(hydrationTask, locale);
            return (
              <div className="dp-card overflow-hidden">
                <div className="px-4 py-2 bg-[var(--dp-surface-subtle)] border-b border-[var(--dp-border)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[12.5px] font-semibold text-[var(--dp-ink)]">
                      {t.reminders.hydrationGroupTitle}
                    </span>
                    <span className="text-[11.5px] text-[var(--dp-ink-muted)] truncate">
                      {t.reminders.hydrationGroupSub}
                    </span>
                  </div>
                  <span className="text-[11px] tabular-nums text-[var(--dp-ink-muted)] shrink-0">
                    {hydrationTask.enabled ? "1 / 1" : "0 / 1"}
                  </span>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="dp-icon-well"
                      style={{
                        backgroundColor: "var(--dp-water-tint)",
                        color: "var(--dp-water)",
                      }}
                    >
                      <ModuleIcon kind="hydration" size={19} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-medium truncate">
                          {copy.title}
                        </span>
                        <span className="dp-badge tabular-nums">
                          {formatTriggerSummary(hydrationTask.trigger, locale)}
                        </span>
                        {renderTaskGoalBadges(st, hydrationTask.enabled)}
                      </div>
                      <p className="text-[12px] text-[var(--dp-ink-secondary)] truncate mt-0.5">
                        {copy.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => api.triggerTaskNow(hydrationTask.id)}
                      title={t.common.preview}
                      className="dp-btn-ghost p-2"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorBanner(null);
                        openOrCloseEditor(structuredClone(hydrationTask));
                      }}
                      title={t.common.edit}
                      className="dp-btn-ghost p-2"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <div className="pl-1">
                      <TactileSwitch
                        checked={hydrationTask.enabled}
                        onChange={(next) =>
                          handleToggleTask(hydrationTask, next)
                        }
                        ariaLabel={copy.title}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 6 Body Zones Grouped Cards */}
          {BODY_ZONES.map((zone) => {
            const zoneTaskIds = WORKOUT_MODULES.filter(
              (m) => m.zone === zone.id
            ).map((m) => m.taskId);
            const allZoneTasks = zoneTaskIds
              .map((id) => builtinTasks.find((tItem) => tItem.id === id))
              .filter((x): x is ReminderTask => Boolean(x));
            const shownTasks = onlyEnabledFilter
              ? allZoneTasks.filter((x) => x.enabled)
              : allZoneTasks;

            if (shownTasks.length === 0) return null;
            const enabledInZone = allZoneTasks.filter((x) => x.enabled).length;

            return (
              <div key={zone.id} className="dp-card overflow-hidden">
                <div className="px-4 py-2 bg-[var(--dp-surface-subtle)] border-b border-[var(--dp-border)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[12.5px] font-semibold text-[var(--dp-ink)] shrink-0">
                      {zone.title[locale]}
                    </span>
                    <span className="text-[11.5px] text-[var(--dp-ink-muted)] truncate">
                      {zone.symptomHint[locale]}
                    </span>
                  </div>
                  <span
                    className="text-[11px] tabular-nums shrink-0 font-medium"
                    style={{
                      color:
                        enabledInZone > 0
                          ? "var(--dp-accent)"
                          : "var(--dp-ink-muted)",
                    }}
                  >
                    {enabledInZone} / {allZoneTasks.length}
                  </span>
                </div>

                <div className="divide-y divide-[var(--dp-border)]">
                  {shownTasks.map((task) => {
                    const st = statusMap.get(task.id);
                    const copy = resolveTaskCopy(task, locale);
                    const meta = getModuleMeta(task.kind);
                    return (
                      <div
                        key={task.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="dp-icon-well">
                            <ModuleIcon kind={task.kind} size={19} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13.5px] font-medium truncate">
                                {copy.title}
                              </span>
                              {meta && (
                                <span
                                  className={`dp-badge !text-[10.5px] ${
                                    meta.posture === "seated_discreet"
                                      ? "dp-badge-accent"
                                      : ""
                                  }`}
                                >
                                  {getPostureLabel(meta.posture, locale)}
                                </span>
                              )}
                              <span className="dp-badge tabular-nums">
                                {formatTriggerSummary(task.trigger, locale)}
                              </span>
                              {renderTaskGoalBadges(st, task.enabled)}
                            </div>
                            <p className="text-[12px] text-[var(--dp-ink-secondary)] truncate mt-0.5">
                              {copy.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => api.triggerTaskNow(task.id)}
                            title={t.common.preview}
                            className="dp-btn-ghost p-2"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorBanner(null);
                              openOrCloseEditor(structuredClone(task));
                            }}
                            title={t.common.edit}
                            className="dp-btn-ghost p-2"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                          <div className="pl-1">
                            <TactileSwitch
                              checked={task.enabled}
                              onChange={(next) => handleToggleTask(task, next)}
                              ariaLabel={copy.title}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workday Scenario Presets */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-semibold">
          {t.reminders.presetsTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {presets.map((preset) => {
            const addedTask = tasks.find((x) => x.id === preset.presetId);
            const isActive = Boolean(addedTask?.enabled);
            return (
              <div
                key={preset.presetId}
                className="dp-card p-4 flex flex-col justify-between gap-3"
                style={
                  isActive
                    ? { borderColor: "var(--dp-accent-border)" }
                    : undefined
                }
              >
                <div className="flex items-start gap-3">
                  <span className="dp-icon-well">
                    <PresetIcon iconKey={preset.iconKey} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-medium truncate">
                        {preset.title}
                      </span>
                      <span className="dp-badge shrink-0">{preset.badge}</span>
                    </div>
                    <p className="text-[12px] text-[var(--dp-ink-secondary)] leading-relaxed mt-1">
                      {preset.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--dp-border)]">
                  <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
                    {preset.scheduleSummary}
                  </span>
                  <button
                    onClick={() => handleApplyOfficePreset(preset)}
                    className={
                      isActive
                        ? "dp-btn-secondary px-3 py-1 text-[12px]"
                        : "dp-btn-primary px-3 py-1 text-[12px]"
                    }
                  >
                    {isActive ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t.common.enabled}
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        {t.common.enable}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Rules */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-semibold">
              {t.reminders.customTitle}
            </h2>
            {!license.is_pro && (
              <span className="dp-badge tabular-nums">
                {t.reminders.freeQuota(enabledCustomCount, 3)}
              </span>
            )}
          </div>
        </div>

        {customTasks.length === 0 ? (
          <div className="dp-card py-9 px-4 text-center text-[12.5px] text-[var(--dp-ink-muted)]">
            {t.reminders.emptyCustom}
          </div>
        ) : (
          <div className="dp-card divide-y divide-[var(--dp-border)]">
            {customTasks.map((task) => {
              const st = statusMap.get(task.id);
              const copy = resolveTaskCopy(task, locale);
              return (
                <div
                  key={task.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="dp-icon-well">
                      <ModuleIcon kind={task.kind} size={18} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-medium truncate">
                          {copy.title}
                        </span>
                        <span className="dp-badge tabular-nums">
                          {formatTriggerSummary(task.trigger, locale)}
                        </span>
                        {task.custom_training?.media_assets &&
                          task.custom_training.media_assets.length > 0 && (
                            <span className="dp-badge dp-badge-accent tabular-nums">
                              {t.reminders.mediaCountBadge(
                                task.custom_training.media_assets.length
                              )}
                            </span>
                          )}
                        {task.custom_training?.mode === "guided" &&
                          task.custom_training.phases.length > 0 && (
                            <span className="dp-badge tabular-nums">
                              {t.reminders.guidedBadge(
                                task.custom_training.phases.length,
                                task.custom_training.cycles || 1
                              )}
                            </span>
                          )}
                        {renderTaskGoalBadges(st, task.enabled)}
                      </div>
                      <p className="text-[12px] text-[var(--dp-ink-secondary)] truncate mt-0.5">
                        {copy.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => api.triggerTaskNow(task.id)}
                      title={t.common.preview}
                      className="dp-btn-ghost p-2"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        openOrCloseEditor(structuredClone(task));
                      }}
                      title={t.common.edit}
                      className="dp-btn-ghost p-2"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(task.id)}
                      title={t.common.delete}
                      className="dp-btn-ghost p-2 hover:!text-[var(--dp-danger)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="pl-1">
                      <TactileSwitch
                        checked={task.enabled}
                        onChange={(next) => handleToggleTask(task, next)}
                        ariaLabel={copy.title}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rule Editor Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveModal}
            onPaste={(e) => {
              if (
                !license.is_pro ||
                !isEditableCustomRule(editingTask) ||
                uploadingMedia
              ) {
                return;
              }
              const files = e.clipboardData?.files;
              if (files && files.length > 0) {
                e.preventDefault();
                handleImportFiles(files);
              }
            }}
            className="w-full max-w-[520px] dp-card !rounded-[14px] overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[var(--dp-border)] flex items-center justify-between">
              <h3 className="font-semibold text-[14px]">
                {editingTask.id
                  ? `${t.reminders.editRule} · ${
                      resolveTaskCopy(editingTask, locale).title
                    }`
                  : t.reminders.newRule}
              </h3>
              <button
                type="button"
                onClick={() => openOrCloseEditor(null)}
                className="dp-btn-ghost p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-[12.5px]">
              {modalError && (
                <div
                  className="rounded-[9px] px-3.5 py-2.5 text-[12px] border"
                  style={{
                    backgroundColor: "var(--dp-warn-tint)",
                    borderColor: "var(--dp-warn-border)",
                    color: "var(--dp-warn)",
                  }}
                >
                  {modalError}
                </div>
              )}

              {!editingTask.builtin && !editingTask.id.startsWith("preset-") && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[var(--dp-ink-secondary)] mb-1">
                      {t.reminders.titleField}
                    </label>
                    <input
                      type="text"
                      value={editingTask.title}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          title: e.target.value,
                        })
                      }
                      placeholder={t.reminders.titlePlaceholder}
                      className="w-full px-3 py-2 dp-input text-[13px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--dp-ink-secondary)] mb-1">
                      {t.reminders.noteField}
                    </label>
                    <input
                      type="text"
                      value={editingTask.subtitle}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          subtitle: e.target.value,
                        })
                      }
                      placeholder={t.reminders.notePlaceholder}
                      className="w-full px-3 py-2 dp-input text-[13px]"
                    />
                  </div>

                  {/* Custom Demo Media & Guided Timer Steps (Pro) */}
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--dp-ink-secondary)] font-medium flex items-center gap-1.5">
                        {t.reminders.mediaSectionTitle}
                        <span className="dp-badge !text-[10px]">
                          {!license.is_pro && (
                            <Lock className="w-2.5 h-2.5" />
                          )}
                          {t.common.proBadge}
                        </span>
                      </span>
                    </div>

                    {!license.is_pro ? (
                      <div className="dp-subtle p-3.5 flex items-center justify-between gap-3">
                        <p className="text-[12px] text-[var(--dp-ink-secondary)] leading-relaxed">
                          {t.reminders.mediaProHint}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            openOrCloseEditor(null);
                            onGoUpgrade();
                          }}
                          className="dp-btn-primary shrink-0 px-3 py-1.5 text-[12px]"
                        >
                          {t.reminders.upgradeAction}
                        </button>
                      </div>
                    ) : (
                      <div className="dp-subtle p-3.5 space-y-3">
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,video/quicktime,.png,.jpg,.jpeg,.webp,.gif,.svg,.apng,.mp4,.webm,.mov"
                          onChange={(e) => {
                            if (e.target.files) {
                              handleImportFiles(e.target.files);
                            }
                          }}
                          className="hidden"
                        />

                        {/* Upload / Dropzone */}
                        <div
                          onClick={() => {
                            if (!uploadingMedia) {
                              fileInputRef.current?.click();
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragActive(true);
                          }}
                          onDragLeave={() => setDragActive(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragActive(false);
                            if (
                              !isTauriRuntime() &&
                              e.dataTransfer?.files?.length
                            ) {
                              handleImportFiles(e.dataTransfer.files);
                            }
                          }}
                          className="rounded-[9px] border border-dashed px-3 py-3 text-center transition cursor-pointer"
                          style={{
                            borderColor: dragActive
                              ? "var(--dp-accent)"
                              : "var(--dp-border-strong)",
                            backgroundColor: dragActive
                              ? "var(--dp-accent-tint)"
                              : "var(--dp-surface)",
                          }}
                        >
                          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--dp-ink)]">
                            <Upload className="w-3.5 h-3.5 text-[var(--dp-accent)]" />
                            <span>
                              {uploadingMedia
                                ? t.reminders.mediaUploading
                                : t.reminders.mediaUploadAction}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--dp-ink-muted)] mt-0.5">
                            {t.reminders.mediaFormatHint}
                          </div>
                        </div>

                        {/* Uploaded Media Thumbnails */}
                        {(editingTask.custom_training?.media_assets?.length ??
                          0) > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {editingTask.custom_training!.media_assets.map(
                              (asset, idx) => {
                                const src = resolveMediaUrl(
                                  asset.local_rel_path
                                );
                                const total =
                                  editingTask.custom_training!.media_assets
                                    .length;
                                return (
                                  <div
                                    key={asset.id}
                                    className="relative rounded-[8px] border border-[var(--dp-border)] bg-[var(--dp-surface)] overflow-hidden group"
                                  >
                                    <div
                                      className="h-[68px] w-full flex items-center justify-center overflow-hidden"
                                      style={{
                                        backgroundColor: "var(--dp-stage-bg)",
                                      }}
                                    >
                                      {src ? (
                                        asset.kind === "video" ? (
                                          <video
                                            src={src}
                                            muted
                                            loop
                                            autoPlay
                                            playsInline
                                            className="w-full h-full object-contain"
                                          />
                                        ) : (
                                          <img
                                            src={src}
                                            alt=""
                                            className="w-full h-full object-contain"
                                          />
                                        )
                                      ) : asset.kind === "video" ? (
                                        <Film className="w-4 h-4 text-[var(--dp-ink-muted)]" />
                                      ) : (
                                        <ImageIcon className="w-4 h-4 text-[var(--dp-ink-muted)]" />
                                      )}
                                    </div>

                                    <div className="px-2 py-1 flex items-center justify-between text-[10.5px] border-t border-[var(--dp-border)]">
                                      <span className="font-medium text-[var(--dp-ink-secondary)] truncate">
                                        {idx + 1}. {mediaKindLabel(asset)}
                                      </span>
                                      <div className="flex items-center gap-0.5">
                                        {total > 1 && idx > 0 && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              moveMediaAsset(idx, -1)
                                            }
                                            className="p-0.5 text-[var(--dp-ink-muted)] hover:text-[var(--dp-ink)] cursor-pointer"
                                          >
                                            <ArrowLeft className="w-3 h-3" />
                                          </button>
                                        )}
                                        {total > 1 && idx < total - 1 && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              moveMediaAsset(idx, 1)
                                            }
                                            className="p-0.5 text-[var(--dp-ink-muted)] hover:text-[var(--dp-ink)] cursor-pointer"
                                          >
                                            <ArrowRight className="w-3 h-3" />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeMediaAsset(asset.id)
                                          }
                                          className="p-0.5 text-[var(--dp-ink-muted)] hover:text-[var(--dp-danger)] cursor-pointer"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}

                        {/* Optional Guided Timer Steps Toggle */}
                        <div className="pt-1 border-t border-[var(--dp-border)] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-[var(--dp-ink)]">
                              {t.reminders.guidedToggleLabel}
                            </span>
                            <TactileSwitch
                              checked={
                                editingTask.custom_training?.mode === "guided"
                              }
                              onChange={toggleCustomGuidedMode}
                              ariaLabel={t.reminders.guidedToggleLabel}
                            />
                          </div>

                          {editingTask.custom_training?.mode === "guided" && (
                            <div className="space-y-2.5 pt-1">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11.5px] text-[var(--dp-ink-secondary)]">
                                    {t.reminders.guidedCyclesLabel}
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    value={
                                      editingTask.custom_training.cycles || 1
                                    }
                                    onChange={(e) => {
                                      const ct =
                                        ensureCustomTraining(editingTask);
                                      setEditingTask({
                                        ...editingTask,
                                        custom_training: {
                                          ...ct,
                                          cycles: Math.max(
                                            1,
                                            Math.min(
                                              30,
                                              Number(e.target.value) || 1
                                            )
                                          ),
                                        },
                                      });
                                    }}
                                    className="w-16 px-2 py-1 dp-input !bg-[var(--dp-surface)] text-center font-mono tabular-nums text-[12px]"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={addGuidedPhase}
                                  className="dp-btn-secondary px-2.5 py-1 text-[11.5px]"
                                >
                                  <Plus className="w-3 h-3" />
                                  {t.reminders.guidedAddStep}
                                </button>
                              </div>

                              <div className="space-y-2">
                                {editingTask.custom_training.phases.map(
                                  (phase, pIdx) => {
                                    const assets =
                                      editingTask.custom_training
                                        ?.media_assets ?? [];
                                    return (
                                      <div
                                        key={phase.id}
                                        className="rounded-[8px] p-2.5 border border-[var(--dp-border)] bg-[var(--dp-surface)] space-y-2"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          <span
                                            className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10.5px] font-mono shrink-0"
                                            style={{
                                              backgroundColor:
                                                "var(--dp-accent-tint)",
                                              color: "var(--dp-accent)",
                                            }}
                                          >
                                            {pIdx + 1}
                                          </span>
                                          <input
                                            type="text"
                                            value={phase.label}
                                            onChange={(e) =>
                                              updateGuidedPhase(phase.id, {
                                                label: e.target.value,
                                              })
                                            }
                                            placeholder={t.reminders.guidedStepLabelPlaceholder(
                                              pIdx + 1
                                            )}
                                            className="flex-1 min-w-0 px-2 py-1 dp-input text-[12px]"
                                          />
                                          <div className="flex items-center gap-1 shrink-0">
                                            <input
                                              type="number"
                                              min={1}
                                              max={600}
                                              value={phase.duration_secs}
                                              onChange={(e) =>
                                                updateGuidedPhase(phase.id, {
                                                  duration_secs: Math.max(
                                                    1,
                                                    Math.min(
                                                      600,
                                                      Number(e.target.value) ||
                                                        1
                                                    )
                                                  ),
                                                })
                                              }
                                              className="w-14 px-1.5 py-1 dp-input text-center font-mono tabular-nums text-[12px]"
                                            />
                                            <span className="text-[11px] text-[var(--dp-ink-muted)]">
                                              {t.common.secs}
                                            </span>
                                          </div>
                                          <select
                                            value={phase.cue}
                                            onChange={(e) =>
                                              updateGuidedPhase(phase.id, {
                                                cue: e.target.value as PhaseCue,
                                              })
                                            }
                                            className="px-2 py-1 dp-input text-[11.5px] shrink-0"
                                          >
                                            <option value="focus">
                                              {t.reminders.cueFocus}
                                            </option>
                                            <option value="contract">
                                              {t.reminders.cueContract}
                                            </option>
                                            <option value="hold">
                                              {t.reminders.cueHold}
                                            </option>
                                            <option value="relax">
                                              {t.reminders.cueRelax}
                                            </option>
                                          </select>
                                          {editingTask.custom_training!.phases
                                            .length > 1 && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                removeGuidedPhase(phase.id)
                                              }
                                              className="p-1 text-[var(--dp-ink-muted)] hover:text-[var(--dp-danger)] cursor-pointer"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-2 pl-6">
                                          <input
                                            type="text"
                                            value={phase.hint}
                                            onChange={(e) =>
                                              updateGuidedPhase(phase.id, {
                                                hint: e.target.value,
                                              })
                                            }
                                            placeholder={
                                              t.reminders
                                                .guidedStepHintPlaceholder
                                            }
                                            className="flex-1 min-w-0 px-2 py-1 dp-input text-[11.5px]"
                                          />
                                          {assets.length > 1 && (
                                            <select
                                              value={phase.media_id ?? ""}
                                              onChange={(e) =>
                                                updateGuidedPhase(phase.id, {
                                                  media_id:
                                                    e.target.value || null,
                                                })
                                              }
                                              className="px-2 py-1 dp-input text-[11.5px] max-w-[140px]"
                                            >
                                              <option value="">
                                                {
                                                  t.reminders
                                                    .guidedStepMediaPrimary
                                                }
                                              </option>
                                              {assets.map((a, aIdx) => (
                                                <option key={a.id} value={a.id}>
                                                  {t.reminders.guidedStepMediaIndex(
                                                    aIdx + 1,
                                                    mediaKindLabel(a)
                                                  )}
                                                </option>
                                              ))}
                                            </select>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  }
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Trigger Selector */}
              <div>
                <label className="block text-[var(--dp-ink-secondary)] mb-1.5">
                  {t.reminders.scheduleType}
                </label>
                <div className="dp-segmented w-full grid grid-cols-3">
                  {(
                    [
                      ["interval", t.reminders.typeInterval],
                      ["fixed_time", t.reminders.typeFixed],
                      ["countdown", t.reminders.typeCountdown],
                    ] as const
                  ).map(([tType, label]) => (
                    <button
                      key={tType}
                      type="button"
                      data-active={editingTask.trigger.type === tType}
                      onClick={() => switchTriggerType(tType)}
                      className="dp-segmented-item"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {editingTask.trigger.type === "interval" && (
                <div className="dp-subtle p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--dp-ink-secondary)]">
                      {t.reminders.everyMinutes}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={editingTask.trigger.every_minutes}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          trigger: {
                            type: "interval",
                            every_minutes: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                            reset_on_idle:
                              editingTask.trigger.type === "interval"
                                ? editingTask.trigger.reset_on_idle
                                : true,
                          },
                        })
                      }
                      className="w-20 px-2.5 py-1 dp-input text-center font-mono tabular-nums"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--dp-ink-secondary)] flex items-center gap-1.5">
                      {t.reminders.idleReset}
                      {!license.is_pro && (
                        <span className="dp-badge !text-[10px]">
                          <Lock className="w-2.5 h-2.5" />
                          {t.common.proBadge}
                        </span>
                      )}
                    </span>
                    <TactileSwitch
                      checked={editingTask.trigger.reset_on_idle}
                      onChange={(checked) =>
                        setEditingTask({
                          ...editingTask,
                          trigger: {
                            type: "interval",
                            every_minutes:
                              editingTask.trigger.type === "interval"
                                ? editingTask.trigger.every_minutes
                                : 45,
                            reset_on_idle: checked,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {editingTask.trigger.type === "fixed_time" && (
                <div className="dp-subtle p-3.5 space-y-3">
                  <div>
                    <div className="text-[var(--dp-ink-secondary)] mb-2">
                      {t.reminders.fixedTimes}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {editingTask.trigger.times.map((tm) => (
                        <span
                          key={tm}
                          className="dp-badge dp-badge-accent font-mono tabular-nums"
                        >
                          {tm}
                          <button
                            type="button"
                            onClick={() => {
                              if (editingTask.trigger.type !== "fixed_time")
                                return;
                              setEditingTask({
                                ...editingTask,
                                trigger: {
                                  ...editingTask.trigger,
                                  times: editingTask.trigger.times.filter(
                                    (x) => x !== tm
                                  ),
                                },
                              });
                            }}
                            className="ml-1 hover:opacity-70 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="time"
                        value={newTimeInput}
                        onChange={(e) => setNewTimeInput(e.target.value)}
                        className="px-2.5 py-1 dp-input font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            editingTask.trigger.type !== "fixed_time" ||
                            !newTimeInput
                          )
                            return;
                          if (
                            !editingTask.trigger.times.includes(newTimeInput)
                          ) {
                            setEditingTask({
                              ...editingTask,
                              trigger: {
                                ...editingTask.trigger,
                                times: [
                                  ...editingTask.trigger.times,
                                  newTimeInput,
                                ].sort(),
                              },
                            });
                          }
                        }}
                        className="dp-btn-secondary px-3 py-1 text-[12px]"
                      >
                        + {t.reminders.addTime}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-[var(--dp-ink-secondary)] mb-1.5">
                      {t.reminders.weekdays}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {weekdays.map(({ day, short }) => {
                        const active =
                          editingTask.trigger.type === "fixed_time" &&
                          editingTask.trigger.weekdays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              if (editingTask.trigger.type !== "fixed_time")
                                return;
                              const cur = editingTask.trigger.weekdays;
                              const next = active
                                ? cur.filter((d) => d !== day)
                                : [...cur, day].sort();
                              setEditingTask({
                                ...editingTask,
                                trigger: {
                                  ...editingTask.trigger,
                                  weekdays: next.length ? next : [day],
                                },
                              });
                            }}
                            className={`w-8 h-8 rounded-[7px] text-[12px] font-medium transition cursor-pointer ${
                              active
                                ? "dp-btn-primary"
                                : "dp-btn-secondary !text-[var(--dp-ink-secondary)]"
                            }`}
                          >
                            {short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {editingTask.trigger.type === "countdown" && (
                <div className="dp-subtle p-3.5 flex items-center justify-between">
                  <span className="text-[var(--dp-ink-secondary)]">
                    {t.reminders.countdownMinutes}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={editingTask.trigger.duration_minutes}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        trigger: {
                          type: "countdown",
                          duration_minutes: Math.max(
                            1,
                            Number(e.target.value) || 1
                          ),
                        },
                      })
                    }
                    className="w-20 px-2.5 py-1 dp-input text-center font-mono tabular-nums"
                  />
                </div>
              )}

              {/* Daily Goal & Stop Policy (Free for all users) */}
              {editingTask.trigger.type !== "countdown" && (
                <div className="space-y-2.5">
                  <label className="block text-[var(--dp-ink-secondary)]">
                    {t.reminders.dailyGoalTitle}
                  </label>
                  <div className="dp-segmented w-full grid grid-cols-3">
                    {(
                      [
                        ["none", t.reminders.goalModeNone],
                        ["quota", t.reminders.goalModeQuota],
                        ["paced", t.reminders.goalModePaced],
                      ] as const
                    ).map(([gMode, label]) => {
                      const curMode = editingTask.daily_goal?.mode ?? "none";
                      return (
                        <button
                          key={gMode}
                          type="button"
                          data-active={curMode === gMode}
                          onClick={() => switchDailyGoalMode(gMode)}
                          className="dp-segmented-item"
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {editingTask.daily_goal?.mode === "quota" && (() => {
                    const qGoal = editingTask.daily_goal;
                    return (
                      <div className="dp-subtle p-3.5 space-y-3">
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <span className="block text-[11.5px] text-[var(--dp-ink-secondary)] mb-1">
                              {t.reminders.goalTargetLabel}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={100000}
                              value={qGoal.target}
                              onChange={(e) =>
                                setEditingTask({
                                  ...editingTask,
                                  daily_goal: {
                                    ...qGoal,
                                    target: Math.max(
                                      1,
                                      Math.min(
                                        100000,
                                        Math.floor(Number(e.target.value)) || 1
                                      )
                                    ),
                                  },
                                })
                              }
                              className="w-full px-2.5 py-1 dp-input font-mono tabular-nums text-[12.5px]"
                            />
                          </div>

                          <div>
                            <span className="block text-[11.5px] text-[var(--dp-ink-secondary)] mb-1">
                              {t.reminders.goalUnitLabel}
                            </span>
                            <input
                              type="text"
                              maxLength={12}
                              value={qGoal.unit}
                              placeholder={t.reminders.goalUnitPlaceholder}
                              onChange={(e) =>
                                setEditingTask({
                                  ...editingTask,
                                  daily_goal: {
                                    ...qGoal,
                                    unit: e.target.value,
                                  },
                                })
                              }
                              className="w-full px-2.5 py-1 dp-input text-[12.5px]"
                            />
                          </div>

                          <div>
                            <span className="block text-[11.5px] text-[var(--dp-ink-secondary)] mb-1">
                              {t.reminders.goalStepLabel}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={100000}
                              value={qGoal.default_step}
                              onChange={(e) => {
                                const nextStep = Math.max(
                                  1,
                                  Math.min(
                                    100000,
                                    Math.floor(Number(e.target.value)) || 1
                                  )
                                );
                                setEditingTask({
                                  ...editingTask,
                                  water_ml_step:
                                    editingTask.kind === "hydration" &&
                                    ["ml", "毫升"].includes(
                                      qGoal.unit.trim().toLowerCase()
                                    )
                                      ? nextStep
                                      : editingTask.water_ml_step,
                                  daily_goal: {
                                    ...qGoal,
                                    default_step: nextStep,
                                    quick_steps: parseQuickStepsInput(
                                      quickStepsDraft,
                                      nextStep
                                    ),
                                  },
                                });
                              }}
                              className="w-full px-2.5 py-1 dp-input font-mono tabular-nums text-[12.5px]"
                            />
                          </div>
                        </div>

                        <div>
                          <span className="block text-[11.5px] text-[var(--dp-ink-secondary)] mb-1">
                            {t.reminders.goalQuickStepsLabel}
                          </span>
                          <input
                            type="text"
                            value={quickStepsDraft}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setQuickStepsDraft(raw);
                              setEditingTask({
                                ...editingTask,
                                daily_goal: {
                                  ...qGoal,
                                  quick_steps: parseQuickStepsInput(
                                    raw,
                                    qGoal.default_step
                                  ),
                                },
                              });
                            }}
                            onBlur={() => {
                              const parsed = parseQuickStepsInput(
                                quickStepsDraft,
                                qGoal.default_step
                              );
                              setQuickStepsDraft(parsed.join(", "));
                            }}
                            placeholder="150, 200, 300"
                            className="w-full px-2.5 py-1 dp-input font-mono tabular-nums text-[12px]"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--dp-border)]">
                          <span className="text-[12px] text-[var(--dp-ink-secondary)]">
                            {t.reminders.goalStopWhenMetLabel}
                          </span>
                          <TactileSwitch
                            checked={qGoal.stop_when_met}
                            onChange={(checked) =>
                              setEditingTask({
                                ...editingTask,
                                daily_goal: {
                                  ...qGoal,
                                  stop_when_met: checked,
                                },
                              })
                            }
                            ariaLabel={t.reminders.goalStopWhenMetLabel}
                          />
                        </div>

                        {editingTask.trigger.type === "interval" && (
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[12px] text-[var(--dp-ink-secondary)]">
                              {t.reminders.goalResetTimerOnLogLabel}
                            </span>
                            <TactileSwitch
                              checked={qGoal.reset_timer_on_log}
                              onChange={(checked) =>
                                setEditingTask({
                                  ...editingTask,
                                  daily_goal: {
                                    ...qGoal,
                                    reset_timer_on_log: checked,
                                  },
                                })
                              }
                              ariaLabel={t.reminders.goalResetTimerOnLogLabel}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {editingTask.daily_goal?.mode === "paced" && (() => {
                    const pGoal = editingTask.daily_goal;
                    const isCapped =
                      pGoal.target_count !== null &&
                      pGoal.target_count !== undefined;
                    return (
                      <div className="dp-subtle p-3.5 space-y-3">
                        <div className="dp-segmented w-full grid grid-cols-2">
                          <button
                            type="button"
                            data-active={!isCapped}
                            onClick={() =>
                              setEditingTask({
                                ...editingTask,
                                daily_goal: {
                                  ...pGoal,
                                  target_count: null,
                                },
                              })
                            }
                            className="dp-segmented-item !text-[11.5px]"
                          >
                            {t.reminders.goalPacedUnlimited}
                          </button>
                          <button
                            type="button"
                            data-active={isCapped}
                            onClick={() =>
                              setEditingTask({
                                ...editingTask,
                                daily_goal: {
                                  ...pGoal,
                                  target_count:
                                    pGoal.target_count ??
                                    (editingTask.kind === "hydration" ? 8 : 4),
                                },
                              })
                            }
                            className="dp-segmented-item !text-[11.5px]"
                          >
                            {t.reminders.goalPacedCapped}
                          </button>
                        </div>

                        {isCapped && (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-[12px] text-[var(--dp-ink-secondary)]">
                                {t.reminders.goalPacedCountLabel}
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={200}
                                value={pGoal.target_count ?? 4}
                                onChange={(e) =>
                                  setEditingTask({
                                    ...editingTask,
                                    daily_goal: {
                                      ...pGoal,
                                      target_count: Math.max(
                                        1,
                                        Math.min(
                                          200,
                                          Math.floor(Number(e.target.value)) || 1
                                        )
                                      ),
                                    },
                                  })
                                }
                                className="w-20 px-2.5 py-1 dp-input text-center font-mono tabular-nums text-[12.5px]"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--dp-border)]">
                              <span className="text-[12px] text-[var(--dp-ink-secondary)]">
                                {t.reminders.goalStopWhenMetLabel}
                              </span>
                              <TactileSwitch
                                checked={pGoal.stop_when_met}
                                onChange={(checked) =>
                                  setEditingTask({
                                    ...editingTask,
                                    daily_goal: {
                                      ...pGoal,
                                      stop_when_met: checked,
                                    },
                                  })
                                }
                                ariaLabel={t.reminders.goalStopWhenMetLabel}
                              />
                            </div>
                          </>
                        )}

                        {editingTask.trigger.type === "interval" && (
                          <div
                            className={`flex items-center justify-between gap-3 ${
                              !isCapped
                                ? "pt-1 border-t border-[var(--dp-border)]"
                                : ""
                            }`}
                          >
                            <span className="text-[12px] text-[var(--dp-ink-secondary)]">
                              {t.reminders.goalResetTimerOnLogLabel}
                            </span>
                            <TactileSwitch
                              checked={pGoal.reset_timer_on_log}
                              onChange={(checked) =>
                                setEditingTask({
                                  ...editingTask,
                                  daily_goal: {
                                    ...pGoal,
                                    reset_timer_on_log: checked,
                                  },
                                })
                              }
                              ariaLabel={t.reminders.goalResetTimerOnLogLabel}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Sound & Presentation */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--dp-ink-secondary)] mb-1">
                    {t.reminders.soundField}
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      value={editingTask.sound}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          sound: e.target.value as ReminderTask["sound"],
                        })
                      }
                      className="flex-1 px-2.5 py-1.5 dp-input text-[12px]"
                    >
                      {soundPresets.map((sp) => (
                        <option
                          key={sp.id}
                          value={sp.id}
                          disabled={Boolean(sp.proOnly && !license.is_pro)}
                        >
                          {sp.name}{" "}
                          {sp.proOnly && !license.is_pro ? "(Pro)" : ""}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        playNotificationSound(
                          editingTask.sound as SoundPreset,
                          soundVolume
                        )
                      }
                      className="dp-btn-secondary px-2.5"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--dp-ink-secondary)] mb-1">
                    {t.reminders.popupMode}
                  </label>
                  <select
                    value={editingTask.popup_intensity}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        popup_intensity: e.target.value as "hud" | "overlay",
                      })
                    }
                    className="w-full px-2.5 py-1.5 dp-input text-[12px]"
                  >
                    <option value="hud">{t.reminders.popupHud}</option>
                    <option value="overlay" disabled={!license.is_pro}>
                      {t.reminders.popupOverlay}{" "}
                      {!license.is_pro ? "(Pro)" : ""}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[var(--dp-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openOrCloseEditor(null)}
                className="dp-btn-ghost px-3.5 py-1.5 text-[12.5px]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={uploadingMedia}
                className="dp-btn-primary px-4 py-1.5 text-[12.5px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadingMedia ? t.reminders.mediaUploading : t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
