import React, { useState } from "react";
import { Check, Lock, Play, Plus, SlidersHorizontal, Trash2, Volume2, X } from "lucide-react";
import {
  AppLocale,
  LicenseView,
  OfficePresetSpec,
  ReminderTask,
  SchedulerSnapshot,
  TriggerConfig,
} from "../../types";
import { api } from "../../lib/ipc";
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
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

export const RemindersView: React.FC<Props> = ({
  locale,
  tasks,
  scheduler,
  license,
  soundVolume,
  onRefresh,
  onGoUpgrade,
}) => {
  const t = getDict(locale);
  const [editingTask, setEditingTask] = useState<ReminderTask | null>(null);
  const [newTimeInput, setNewTimeInput] = useState("10:30");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const statusMap = new Map(scheduler.statuses.map((s) => [s.task_id, s]));
  const builtinTasks = tasks.filter((x) => x.builtin);
  const customTasks = tasks.filter((x) => !x.builtin);
  const enabledCustomCount = customTasks.filter((x) => x.enabled).length;

  const presets = getOfficePresets(locale);
  const weekdays = getWeekdayLabels(locale);
  const soundPresets = getSoundPresets(locale);

  const openNewCustomModal = () => {
    setErrorBanner(null);
    setEditingTask({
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
    });
  };

  const handleToggleTask = async (task: ReminderTask, nextEnabled: boolean) => {
    setErrorBanner(null);
    try {
      await api.saveTask({ ...task, enabled: nextEnabled });
      onRefresh();
    } catch (err) {
      setErrorBanner(String(err).replace("PRO_LIMIT_CUSTOM_3:", ""));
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
      setErrorBanner(String(err).replace("PRO_LIMIT_CUSTOM_3:", ""));
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const isBuiltinOrPreset =
      editingTask.builtin || editingTask.id.startsWith("preset-");
    if (!isBuiltinOrPreset && !editingTask.title.trim()) {
      setErrorBanner(t.reminders.titleRequired);
      return;
    }
    try {
      await api.saveTask({
        ...editingTask,
        title: editingTask.title.trim(),
        subtitle:
          editingTask.subtitle.trim() || t.reminders.defaultNote,
      });
      setEditingTask(null);
      setErrorBanner(null);
      onRefresh();
    } catch (err) {
      setErrorBanner(String(err).replace("PRO_LIMIT_CUSTOM_3:", ""));
    }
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
    setEditingTask({ ...editingTask, trigger });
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

      {/* Built-in Wellness Modules */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">
            {t.reminders.builtinTitle}
          </h2>
          <span className="text-[11.5px] tabular-nums text-[var(--dp-ink-muted)]">
            {t.reminders.activeCount(
              builtinTasks.filter((x) => x.enabled).length,
              builtinTasks.length
            )}
          </span>
        </div>

        <div className="dp-card divide-y divide-[var(--dp-border)]">
          {builtinTasks.map((task) => {
            const st = statusMap.get(task.id);
            const copy = resolveTaskCopy(task, locale);
            return (
              <div
                key={task.id}
                className="px-4 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="dp-icon-well"
                    style={
                      task.kind === "hydration"
                        ? {
                            backgroundColor: "var(--dp-water-tint)",
                            color: "var(--dp-water)",
                          }
                        : undefined
                    }
                  >
                    <ModuleIcon kind={task.kind} size={19} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-medium truncate">
                        {copy.title}
                      </span>
                      <span className="dp-badge tabular-nums">
                        {formatTriggerSummary(task.trigger, locale)}
                      </span>
                      {task.enabled && st && (
                        <span className="text-[11px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
                          {st.next_fire_label}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--dp-ink-secondary)] truncate mt-0.5">
                      {copy.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => api.triggerTaskNow(task.id)}
                    title={t.common.preview}
                    className="dp-btn-ghost p-2"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setErrorBanner(null);
                      setEditingTask(structuredClone(task));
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
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px] font-medium truncate">
                          {copy.title}
                        </span>
                        <span className="dp-badge tabular-nums">
                          {formatTriggerSummary(task.trigger, locale)}
                        </span>
                        {task.enabled && st && (
                          <span className="text-[11px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
                            {st.next_fire_label}
                          </span>
                        )}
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
                      onClick={() => setEditingTask(structuredClone(task))}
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
            className="w-full max-w-[460px] dp-card !rounded-[14px] overflow-hidden shadow-2xl"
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
                onClick={() => setEditingTask(null)}
                className="dp-btn-ghost p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto text-[12.5px]">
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
                onClick={() => setEditingTask(null)}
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
