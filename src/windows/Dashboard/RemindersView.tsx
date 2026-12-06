import React, { useState } from "react";
import {
  Check,
  Clock,
  Edit3,
  Lock,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  LicenseView,
  OfficePresetSpec,
  ReminderTask,
  SchedulerSnapshot,
  TriggerConfig,
} from "../../types";
import { api } from "../../lib/ipc";
import {
  OFFICE_SCENE_PRESETS,
  WEEKDAY_LABELS,
} from "../../lib/builtinTemplates";
import {
  playNotificationSound,
  SOUND_PRESETS,
  SoundPreset,
} from "../../lib/soundSynth";

interface Props {
  tasks: ReminderTask[];
  scheduler: SchedulerSnapshot;
  license: LicenseView;
  soundVolume: number;
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

export const RemindersView: React.FC<Props> = ({
  tasks,
  scheduler,
  license,
  soundVolume,
  onRefresh,
  onGoUpgrade,
}) => {
  const [editingTask, setEditingTask] = useState<ReminderTask | null>(null);
  const [newTimeInput, setNewTimeInput] = useState("10:30");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const statusMap = new Map(scheduler.statuses.map((s) => [s.task_id, s]));
  const builtinTasks = tasks.filter((t) => t.builtin);
  const customTasks = tasks.filter((t) => !t.builtin);
  const enabledCustomCount = customTasks.filter((t) => t.enabled).length;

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

  const handleToggleTask = async (task: ReminderTask) => {
    setErrorBanner(null);
    try {
      await api.saveTask({ ...task, enabled: !task.enabled });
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
    const existing = tasks.find((t) => t.id === preset.presetId);
    try {
      if (existing) {
        await api.saveTask({ ...existing, enabled: !existing.enabled });
      } else {
        await api.saveTask({
          id: preset.presetId,
          builtin: false,
          kind: "custom",
          title: preset.title,
          subtitle: preset.subtitle,
          icon: "bell",
          enabled: true,
          trigger: structuredClone(preset.trigger),
          popup_intensity: "hud",
          sound: preset.sound,
          selected_mode_id: null,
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
    if (!editingTask.title.trim()) {
      setErrorBanner("请填写提醒标题");
      return;
    }
    try {
      await api.saveTask({
        ...editingTask,
        title: editingTask.title.trim(),
        subtitle:
          editingTask.subtitle.trim() || "到点啦，停下来照顾一下自己吧",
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
    <div className="space-y-6">
      {errorBanner && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex items-center justify-between gap-4 text-xs text-amber-700 dark:text-amber-300">
          <span>{errorBanner}</span>
          {!license.is_pro && (
            <button
              onClick={onGoUpgrade}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold cursor-pointer"
            >
              升级 Pro 解锁
            </button>
          )}
        </div>
      )}

      {/* Built-in Health Reminders */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              内置久坐健康微习惯（共 {builtinTasks.length} 项）
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              默认精简开启核心 5 项免打扰，其余专项康复模块可按个人痛点随时开启或调整间隔
            </p>
          </div>
          <span className="shrink-0 text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 font-medium">
            运行中 {builtinTasks.filter((t) => t.enabled).length} / {builtinTasks.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {builtinTasks.map((task) => {
            const st = statusMap.get(task.id);
            return (
              <div
                key={task.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-4 shadow-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {task.title}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                      {task.trigger.type === "interval"
                        ? `每隔 ${task.trigger.every_minutes} 分钟`
                        : task.trigger.type === "fixed_time"
                          ? `定点 ${task.trigger.times.join(", ")}`
                          : `${task.trigger.duration_minutes} 分钟后`}
                    </span>
                    {task.enabled && st && (
                      <span className="text-[11px] font-mono text-slate-400">
                        ({st.next_fire_label})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {task.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => api.triggerTaskNow(task.id)}
                    title="立即弹出体验"
                    className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setErrorBanner(null);
                      setEditingTask(structuredClone(task));
                    }}
                    title="调整定时规则"
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggleTask(task)}
                    aria-label="切换开关"
                    className={`w-11 h-6 rounded-full transition relative cursor-pointer ${
                      task.enabled
                        ? "bg-emerald-500"
                        : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        task.enabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* One-Click Office Scenario Presets */}
      <section className="space-y-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              办公场景快捷预设（一键启用）
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            无需手动构思时间，一键添加针对升降桌、餐后抗食困、翘二郎腿自查与走动接水的黄金提醒
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {OFFICE_SCENE_PRESETS.map((preset) => {
            const addedTask = tasks.find((t) => t.id === preset.presetId);
            const isActive = Boolean(addedTask?.enabled);
            return (
              <div
                key={preset.presetId}
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  isActive
                    ? "bg-emerald-500/6 border-emerald-500/60 dark:bg-emerald-500/10"
                    : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {preset.emoji} {preset.title}
                    </span>
                    <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-300 font-medium">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {preset.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-[11px] text-slate-400">
                    {preset.scheduleSummary}
                  </span>
                  <button
                    onClick={() => handleApplyOfficePreset(preset)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 hover:opacity-90"
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> 已启用
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> 一键启用
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Reminders */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                自定义提醒
              </h2>
              {!license.is_pro && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                  免费版已启用 {enabledCustomCount} / 3 条
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              吃药、拿外卖、写日报、番茄钟倒计时……支持定点闹钟与开机循环间隔
            </p>
          </div>

          <button
            onClick={openNewCustomModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> 新建自定义提醒
          </button>
        </div>

        {customTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
            <Clock className="w-6 h-6 text-slate-400 mx-auto" />
            <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
              还没有自定义提醒
            </div>
            <p className="text-xs text-slate-400">
              点击右上角「新建自定义提醒」，支持设置每天几点几分或每隔多久弹窗提醒
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {customTasks.map((task) => {
              const st = statusMap.get(task.id);
              return (
                <div
                  key={task.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {task.title}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-300">
                        {task.trigger.type === "interval"
                          ? `每 ${task.trigger.every_minutes} 分钟`
                          : task.trigger.type === "fixed_time"
                            ? `定点 ${task.trigger.times.join(", ")}`
                            : `单次 ${task.trigger.duration_minutes} 分钟`}
                      </span>
                      {task.enabled && st && (
                        <span className="text-[11px] font-mono text-slate-400">
                          ({st.next_fire_label})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {task.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => api.triggerTaskNow(task.id)}
                      title="立即测试弹窗"
                      className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingTask(structuredClone(task))}
                      title="编辑"
                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(task.id)}
                      title="删除"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleTask(task)}
                      className={`w-11 h-6 rounded-full transition relative cursor-pointer ${
                        task.enabled
                          ? "bg-emerald-500"
                          : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          task.enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Task Editor Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                {editingTask.id ? `编辑提醒：${editingTask.title}` : "新建自定义提醒"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    提醒标题
                  </label>
                  <input
                    type="text"
                    value={editingTask.title}
                    disabled={editingTask.builtin}
                    onChange={(e) =>
                      setEditingTask({ ...editingTask, title: e.target.value })
                    }
                    placeholder="例如：吃维生素 / 站起来接杯水 / 提交日报"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    提示说明语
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
                    placeholder="弹窗展示的一句话温馨备注"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Trigger Mode Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  定时方式
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["interval", "间隔多久循环"],
                      ["fixed_time", "每天定点时刻"],
                      ["countdown", "单次倒计时"],
                    ] as const
                  ).map(([tType, label]) => (
                    <button
                      key={tType}
                      type="button"
                      onClick={() => switchTriggerType(tType)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border transition cursor-pointer ${
                        editingTask.trigger.type === tType
                          ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trigger Specific Controls */}
              {editingTask.trigger.type === "interval" && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      循环间隔（分钟，从软件启动开始计时）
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
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-center font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      离开电脑空闲时自动重置本周期
                      {!license.is_pro && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                          <Lock className="w-2.5 h-2.5" /> Pro
                        </span>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={editingTask.trigger.reset_on_idle}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          trigger: {
                            type: "interval",
                            every_minutes:
                              editingTask.trigger.type === "interval"
                                ? editingTask.trigger.every_minutes
                                : 45,
                            reset_on_idle: e.target.checked,
                          },
                        })
                      }
                      className="accent-emerald-500"
                    />
                  </label>
                </div>
              )}

              {editingTask.trigger.type === "fixed_time" && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-3">
                  <div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                      提醒时刻（可添加多个时间点）
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {editingTask.trigger.times.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-mono"
                        >
                          {t}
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
                                    (x) => x !== t
                                  ),
                                },
                              });
                            }}
                            className="hover:text-rose-500 cursor-pointer"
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
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            editingTask.trigger.type !== "fixed_time" ||
                            !newTimeInput
                          )
                            return;
                          if (!editingTask.trigger.times.includes(newTimeInput)) {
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
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs cursor-pointer"
                      >
                        + 添加时刻
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      重复星期
                    </div>
                    <div className="flex items-center gap-1.5">
                      {WEEKDAY_LABELS.map(({ day, short }) => {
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
                            className={`w-8 h-8 rounded-lg text-xs font-semibold transition cursor-pointer ${
                              active
                                ? "bg-emerald-500 text-slate-950"
                                : "bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700"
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
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    倒计时分钟数（触发一次后自动停用）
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
                    className="w-24 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-center font-mono text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {/* Sound & Popup Style */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    提醒音效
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
                      className="flex-1 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    >
                      {SOUND_PRESETS.map((sp) => (
                        <option
                          key={sp.id}
                          value={sp.id}
                          disabled={Boolean(sp.proOnly && !license.is_pro)}
                        >
                          {sp.name} {sp.proOnly && !license.is_pro ? "(Pro)" : ""}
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
                      title="试听音效"
                      className="px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    弹窗强度
                  </label>
                  <select
                    value={editingTask.popup_intensity}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        popup_intensity: e.target.value as "hud" | "overlay",
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="hud">角落无焦点悬浮卡（推荐）</option>
                    <option value="overlay" disabled={!license.is_pro}>
                      全屏模糊沉浸休息遮罩 {!license.is_pro ? "(Pro 专属)" : ""}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="px-4 py-2 rounded-xl text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                保存规则
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
