import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  EyeOff,
  Lock,
  Play,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  AppSettings,
  CustomWorkoutParams,
  LicenseView,
  PhaseCue,
  ReminderTask,
  TaskKind,
} from "../../types";
import { EXERCISE_GUIDES } from "../../lib/builtinTemplates";
import { ExerciseVisual } from "../../components/animations/ExerciseAnimations";
import { api } from "../../lib/ipc";

interface Props {
  tasks: ReminderTask[];
  settings: AppSettings;
  license: LicenseView;
  focusKind?: TaskKind | null;
  focusSeq?: number;
  onRefresh: () => void;
  onGoUpgrade: () => void;
}

const STUDIO_TABS: { kind: TaskKind; taskId: string; label: string }[] = [
  { kind: "cervical", taskId: "builtin-cervical", label: "🧘 颈椎深度康复" },
  { kind: "kegel", taskId: "builtin-kegel", label: "✨ 凯格尔训练" },
  { kind: "calf_raise", taskId: "builtin-calf-raise", label: "🦶 提踵激活" },
  { kind: "wrist", taskId: "builtin-wrist", label: "🖐️ 手腕腱鞘操" },
  { kind: "upper_back", taskId: "builtin-upper-back", label: "🦅 W 字夹背开胸" },
  { kind: "standing", taskId: "builtin-standing", label: "🦴 腰椎减压唤臀" },
  { kind: "breathing", taskId: "builtin-breathing", label: "🌬️ 生理叹息呼吸" },
  { kind: "eye_rest", taskId: "builtin-eye-rest", label: "👀 20-20-20 护眼" },
  { kind: "micro_check", taskId: "builtin-micro-check", label: "😌 润眼 & 松牙关" },
];

export const WorkoutsView: React.FC<Props> = ({
  tasks,
  settings,
  license,
  focusKind,
  focusSeq,
  onRefresh,
  onGoUpgrade,
}) => {
  const [selectedKind, setSelectedKind] = useState<TaskKind>(
    focusKind && EXERCISE_GUIDES[focusKind] ? focusKind : "cervical"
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

  const guide = EXERCISE_GUIDES[selectedKind];
  const tabMeta =
    STUDIO_TABS.find((t) => t.kind === selectedKind) ?? STUDIO_TABS[0];
  const boundTask = tasks.find((t) => t.id === tabMeta.taskId);

  const activePreviewMode =
    guide?.modes.find(
      (m) => m.id === (previewModeOverride ?? boundTask?.selected_mode_id)
    ) ?? guide?.modes[0];

  useEffect(() => {
    if (focusKind && EXERCISE_GUIDES[focusKind]) {
      setSelectedKind(focusKind);
    }
  }, [focusKind, focusSeq]);

  useEffect(() => {
    setPreviewModeOverride(null);
    setDemoPhaseIdx(0);
    setDemoProgress(0);
  }, [selectedKind]);

  // Smooth 60fps studio preview loop driven by the active mode's real phases
  useEffect(() => {
    if (!activePreviewMode || activePreviewMode.phases.length === 0) return;

    let rafId = 0;
    let lastTs = performance.now();
    // Speed up long 15s-20s rest phases slightly in studio preview so user sees full cycle quickly
    const phasePreviewDurationMs = Math.min(
      3600,
      Math.max(1600, (activePreviewMode.phases[demoPhaseIdx]?.durationSecs ?? 3) * 850)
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
    <div className="space-y-5">
      {/* Sub-navigation pills */}
      <div className="flex flex-wrap gap-2">
        {STUDIO_TABS.map((t) => (
          <button
            key={t.kind}
            onClick={() => setSelectedKind(t.kind)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedKind === t.kind
                ? "bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Top Split: Live Vector / GIF Motion Preview + Anatomical Guide */}
      <div
        className={`grid grid-cols-1 ${
          viewStyle === "compare" ? "" : "lg:grid-cols-5"
        } gap-4`}
      >
        {/* Left / Top: Live Vector vs 3D GIF Animation Box */}
        <div
          className={`${
            viewStyle === "compare" ? "" : "lg:col-span-2"
          } rounded-2xl bg-slate-900 text-white p-5 flex flex-col justify-between border border-slate-800`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg bg-white/8 p-0.5 text-[11px]">
              {(
                [
                  ["compare", "同屏对比"],
                  ["svg", "矢量 SVG"],
                  ["gif", "3D 动图 GIF"],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  onClick={() => setViewStyle(mode)}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    viewStyle === mode
                      ? "bg-emerald-500 text-slate-950 font-semibold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={async () => {
                  const nextDefault =
                    (settings.animation_style ?? "svg") === "svg"
                      ? "gif"
                      : "svg";
                  await api.updateSettings({
                    ...settings,
                    animation_style: nextDefault,
                  });
                  onRefresh();
                }}
                className="px-2.5 py-1 rounded-full text-[11px] bg-white/10 hover:bg-white/15 text-sky-300 transition cursor-pointer"
                title="切换提醒弹窗默认使用的动画风格"
              >
                弹窗默认：{(settings.animation_style ?? "svg").toUpperCase()}（点此切换）
              </button>

              <button
                onClick={() => setPreviewPrivacy((p) => !p)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] transition cursor-pointer ${
                  previewPrivacy
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : "bg-white/10 text-slate-300 hover:bg-white/15"
                }`}
              >
                {previewPrivacy ? (
                  <>
                    <Shield className="w-3 h-3" /> 防窥已开启
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> 防窥皮肤
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="my-3">
            <ExerciseVisual
              kind={selectedKind}
              cue={demoCue}
              phaseProgress={demoProgress}
              privacyMode={previewPrivacy}
              modeId={activePreviewMode?.id}
              phaseIndex={demoPhaseIdx}
              renderStyle={viewStyle}
            />
          </div>

          {/* Quick mode preview switcher right inside the animation box */}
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
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] transition cursor-pointer ${
                      active
                        ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40"
                        : "bg-white/6 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          )}

          <div className="text-center space-y-1">
            <div className="text-sm font-semibold text-emerald-300">
              {previewPrivacy
                ? currentDemoPhase?.privacyLabel ?? "专注呼吸节律"
                : `${currentDemoPhase?.label ?? "动作演示"} · ${
                    currentDemoPhase?.hint ?? ""
                  }`}
            </div>
            <p className="text-[11px] text-slate-400">
              60fps 运动学实时渲染 · 严格同步自定义倒计时秒数与暂停状态
            </p>
          </div>
        </div>

        {/* Right / Bottom: Scientific Principle & Correct Form Guide */}
        <div
          className={`${
            viewStyle === "compare" ? "" : "lg:col-span-3"
          } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs`}
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {guide.name}
            </h2>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
              {guide.tagline}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
              {guide.whyItMatters}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              动作发力要领
            </div>
            {guide.howToSteps.map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{step}</span>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-amber-500/8 border border-amber-500/20 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-3.5 h-3.5" /> 常见误区与注意事项
            </div>
            {guide.cautions.map((c, i) => (
              <p
                key={i}
                className="text-[11px] text-amber-800/90 dark:text-amber-200/85 pl-5"
              >
                • {c}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Cards & Custom Rhythm Builder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            选择默认跟练模式（到点弹窗将默认使用所选模式）
          </h3>
          {!license.is_pro && (
            <span className="text-xs text-slate-500">
              Pro 进阶模式剩余免费体验：
              <strong className="text-emerald-600 dark:text-emerald-400 mx-1">
                {license.free_pro_trials_remaining}
              </strong>
              次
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
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  isDefault
                    ? "bg-emerald-500/6 border-emerald-500 dark:bg-emerald-500/10"
                    : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {mode.name}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          mode.proOnly
                            ? "bg-violet-500/15 text-violet-600 dark:text-violet-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                    {isDefault && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        当前默认
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {mode.id === "kegel-custom"
                      ? `当前自定义：收缩 ${customParams.contract_secs}s · 保持 ${customParams.hold_secs}s · 放松 ${customParams.relax_secs}s × ${customParams.cycles} 组`
                      : mode.summary}
                  </p>

                  {/* Custom Kegel Rhythm Sliders */}
                  {mode.id === "kegel-custom" && (
                    <div className="pt-2 grid grid-cols-4 gap-2">
                      {(
                        [
                          ["收缩(s)", "contract_secs", customParams.contract_secs],
                          ["保持(s)", "hold_secs", customParams.hold_secs],
                          ["放松(s)", "relax_secs", customParams.relax_secs],
                          ["组数", "cycles", customParams.cycles],
                        ] as const
                      ).map(([lbl, key, val]) => (
                        <div key={key}>
                          <label className="block text-[10px] text-slate-400 mb-0.5">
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
                            className="w-full px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-center text-slate-900 dark:text-white disabled:opacity-50"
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
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" /> 升级 Pro 解锁（¥68 买断）
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() =>
                          api.triggerTaskNow(tabMeta.taskId, mode.id)
                        }
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition cursor-pointer"
                      >
                        {mode.proOnly && !license.is_pro ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5" /> 免费体验跟练
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" /> 立即跟练
                          </>
                        )}
                      </button>
                      {!isDefault && (
                        <button
                          onClick={() => handleSelectDefaultMode(mode.id)}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          设为默认
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
