import React, { useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  ExternalLink,
  EyeOff,
  Lock,
  Pause,
  Play,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ActivePopupPayload, WorkoutModeSpec } from "../../types";
import { api } from "../../lib/ipc";
import { EXERCISE_GUIDES, resolveWorkoutMode } from "../../lib/builtinTemplates";
import {
  playNotificationSound,
  playPhaseCue,
  SoundPreset,
} from "../../lib/soundSynth";
import { ExerciseVisual } from "../../components/animations/ExerciseAnimations";

export const HudApp: React.FC = () => {
  const [payload, setPayload] = useState<ActivePopupPayload | null>(null);
  const [localPrivacy, setLocalPrivacy] = useState(false);
  const [localAnimStyle, setLocalAnimStyle] = useState<"svg" | "gif">("svg");
  const [muted, setMuted] = useState(false);
  const [modeId, setModeId] = useState<string | null>(null);

  // Guided player & in-place guide state
  const [showGuide, setShowGuide] = useState(false);
  const [guideDemoIdx, setGuideDemoIdx] = useState(0);
  const [guideDemoProg, setGuideDemoProg] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseElapsedMs, setPhaseElapsedMs] = useState(0);
  const [totalTrainedSecs, setTotalTrainedSecs] = useState(0);
  const [finishedBanner, setFinishedBanner] = useState(false);
  const [trialNotice, setTrialNotice] = useState<string | null>(null);

  const volumeRef = useRef(0.72);

  const loadCurrentPopup = async () => {
    const data = await api.getActivePopup();
    if (!data) return;
    setPayload(data);
    setLocalPrivacy(data.privacy_mode);
    setLocalAnimStyle(data.animation_style === "gif" ? "gif" : "svg");
    setModeId(data.task.selected_mode_id ?? null);
    setShowGuide(false);
    setIsPlaying(false);
    setIsPaused(false);
    setCycleIndex(0);
    setPhaseIndex(0);
    setPhaseElapsedMs(0);
    setTotalTrainedSecs(0);
    setFinishedBanner(false);
    setTrialNotice(null);

    try {
      const boot = await api.getBootstrapData();
      volumeRef.current = boot.settings.sound_enabled
        ? boot.settings.sound_volume
        : 0;
      setMuted(!boot.settings.sound_enabled);
      if (boot.settings.sound_enabled && data.task.sound !== "mute") {
        playNotificationSound(
          data.task.sound as SoundPreset,
          boot.settings.sound_volume
        );
      }
    } catch {
      playNotificationSound("drop", 0.65);
    }
  };

  useEffect(() => {
    loadCurrentPopup();
    const unlistenPromise = listen("hud-payload-updated", () => {
      loadCurrentPopup();
    });
    return () => {
      unlistenPromise.then((fn) => fn());
    };
  }, []);

  const guide = payload ? EXERCISE_GUIDES[payload.task.kind] : undefined;
  const activeMode: WorkoutModeSpec | null = useMemo(() => {
    if (!payload) return null;
    return resolveWorkoutMode(
      payload.task.kind,
      modeId ?? payload.task.selected_mode_id,
      payload.task.custom_workout
    );
  }, [payload, modeId]);

  // Lightweight preview loop while the in-HUD Action Guide drawer is open
  useEffect(() => {
    if (!showGuide || isPlaying || !activeMode || activeMode.phases.length === 0) {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    const demoDurMs = Math.min(
      3200,
      Math.max(1500, (activeMode.phases[guideDemoIdx]?.durationSecs ?? 3) * 800)
    );

    const step = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;
      setGuideDemoProg((prev) => {
        const next = prev + dt / demoDurMs;
        if (next >= 1) {
          setGuideDemoIdx((idx) => (idx + 1) % activeMode.phases.length);
          return 0;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [showGuide, isPlaying, activeMode, guideDemoIdx]);

  // Smooth 60fps requestAnimationFrame phase timer while guided workout is playing
  useEffect(() => {
    if (!isPlaying || isPaused || !activeMode || finishedBanner) return;

    const currentPhase = activeMode.phases[phaseIndex];
    if (!currentPhase) return;

    let rafId = 0;
    let lastTs = performance.now();
    let secAccumMs = 0;

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      secAccumMs += dt;
      if (secAccumMs >= 1000) {
        const wholeSecs = Math.floor(secAccumMs / 1000);
        secAccumMs -= wholeSecs * 1000;
        setTotalTrainedSecs((s) => s + wholeSecs);
      }

      setPhaseElapsedMs((prev) => {
        const next = prev + dt;
        const phaseTotalMs = currentPhase.durationSecs * 1000;
        if (next >= phaseTotalMs) {
          if (phaseIndex + 1 < activeMode.phases.length) {
            const nextP = activeMode.phases[phaseIndex + 1];
            setPhaseIndex(phaseIndex + 1);
            if (!muted) playPhaseCue(nextP.cue, volumeRef.current);
          } else if (cycleIndex + 1 < activeMode.cycles) {
            const firstP = activeMode.phases[0];
            setCycleIndex(cycleIndex + 1);
            setPhaseIndex(0);
            if (!muted) playPhaseCue(firstP.cue, volumeRef.current);
          } else {
            if (!muted) playPhaseCue("complete", volumeRef.current);
            setFinishedBanner(true);
          }
          return 0;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isPaused, activeMode, phaseIndex, cycleIndex, muted, finishedBanner]);

  // Auto-submit completion slightly after finishedBanner appears
  useEffect(() => {
    if (!finishedBanner || !payload) return;
    const t = window.setTimeout(() => {
      api.completePopupAction({
        taskId: payload.task.id,
        action: "complete",
        trainedSeconds: Math.max(1, totalTrainedSecs),
        modeName: activeMode?.name ?? null,
      });
    }, 1100);
    return () => window.clearTimeout(t);
  }, [finishedBanner, payload, totalTrainedSecs]);

  if (!payload) {
    return null;
  }

  const { task, is_pro, free_pro_trials_remaining } = payload;

  const handleStartGuided = async () => {
    if (!activeMode) return;
    if (activeMode.proOnly && !is_pro) {
      if (free_pro_trials_remaining > 0) {
        try {
          const updatedLic = await api.consumeProTrial();
          setPayload((prev) =>
            prev
              ? {
                  ...prev,
                  free_pro_trials_remaining:
                    updatedLic.free_pro_trials_remaining,
                }
              : prev
          );
          setTrialNotice(
            `已启用进阶模式免费体验（剩余 ${updatedLic.free_pro_trials_remaining} 次）`
          );
        } catch (err) {
          setTrialNotice(String(err));
          return;
        }
      } else {
        // Switch automatically to starter free mode or open Pro upgrade
        const freeMode = guide?.modes.find((m) => !m.proOnly);
        if (freeMode) {
          setModeId(freeMode.id);
          setTrialNotice("3 次进阶免费体验已用完，已为你切换至免费入门模式");
        }
        return;
      }
    }

    setShowGuide(false);
    await api.setHudSize(392, 508);
    setCycleIndex(0);
    setPhaseIndex(0);
    setPhaseElapsedMs(0);
    setIsPlaying(true);
    setIsPaused(false);
    const firstCue = activeMode.phases[0]?.cue ?? "contract";
    if (!muted) playPhaseCue(firstCue, volumeRef.current);
  };

  const handleOpenGuide = async () => {
    if (!guide) {
      await api.openDashboardFromHud(task.kind);
      return;
    }
    setGuideDemoIdx(0);
    setGuideDemoProg(0);
    await api.setHudSize(392, 520);
    setShowGuide(true);
  };

  const handleCloseGuide = async () => {
    setShowGuide(false);
    await api.setHudSize(392, 276);
  };

  const handleTogglePrivacy = () => {
    if (!is_pro && !localPrivacy && free_pro_trials_remaining === 0) {
      setTrialNotice("工位防窥隐私皮肤为 Pro 专属（¥68 买断解锁）");
      return;
    }
    setLocalPrivacy((v) => !v);
  };

  const displayTitle =
    localPrivacy && guide ? guide.privacyTitle : task.title;
  const displaySubtitle =
    localPrivacy && guide
      ? "跟随呼吸光圈与轻音提示调整节奏，保持平稳自然呼吸"
      : task.subtitle;

  const currentPhase = activeMode?.phases[phaseIndex];
  const phaseProgress = currentPhase
    ? Math.min(1, phaseElapsedMs / (currentPhase.durationSecs * 1000))
    : 0;
  const phaseSecsLeft = currentPhase
    ? Math.max(1, Math.ceil(currentPhase.durationSecs - phaseElapsedMs / 1000))
    : 0;

  return (
    <div className="w-screen h-screen overflow-hidden p-2 flex items-start justify-center">
      <div className="animate-hud-in w-full max-h-full flex flex-col rounded-2xl bg-slate-900/95 text-slate-100 border border-white/12 shadow-2xl backdrop-blur-xl overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-white/8">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-slate-300">
              {localPrivacy ? "轻刻 · 专注节拍" : `轻刻提醒 · ${payload.triggered_at}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(guide || task.kind === "hydration") && (
              <button
                onClick={() =>
                  setLocalAnimStyle((s) => (s === "svg" ? "gif" : "svg"))
                }
                title="切换矢量 SVG / 3D GIF 动图"
                className="px-2 py-0.5 rounded-full text-[10.5px] font-mono bg-white/8 hover:bg-white/14 text-sky-300 transition cursor-pointer"
              >
                {localAnimStyle.toUpperCase()}
              </button>
            )}

            {guide && (
              <button
                onClick={handleTogglePrivacy}
                title="切换工位防窥隐私光圈"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] transition cursor-pointer ${
                  localPrivacy
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : "bg-white/6 text-slate-300 hover:bg-white/12"
                }`}
              >
                {localPrivacy ? (
                  <>
                    <Shield className="w-3 h-3" /> 防窥中
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> 防窥
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? "开启声音" : "静音"}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              onClick={() =>
                api.completePopupAction({
                  taskId: task.id,
                  action: "skip",
                })
              }
              title="跳过本次"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isPlaying && showGuide && guide ? (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Guide Subheader */}
            <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-white/[0.03] border-b border-white/6">
              <button
                onClick={handleCloseGuide}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> 返回提醒
              </button>
              <button
                onClick={() => api.openDashboardFromHud(task.kind)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
                title="打开主界面专项运动馆查看双视图大图与默认模式设置"
              >
                运动馆详情 <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {/* Scrollable Guide Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5">
              {/* Compact Live Animation Preview */}
              <div className="flex items-center gap-3 rounded-xl bg-slate-950/65 border border-white/8 p-2.5">
                <ExerciseVisual
                  kind={task.kind}
                  cue={
                    activeMode?.phases[guideDemoIdx]?.cue ??
                    activeMode?.phases[0]?.cue ??
                    "focus"
                  }
                  phaseProgress={guideDemoProg}
                  privacyMode={localPrivacy}
                  modeId={activeMode?.id}
                  phaseIndex={guideDemoIdx}
                  renderStyle={localAnimStyle}
                  compact
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {guide.name}
                  </div>
                  <div className="text-[11px] text-emerald-300 font-medium">
                    {activeMode?.phases[guideDemoIdx]?.label ?? "动作演示"}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    {activeMode?.phases[guideDemoIdx]?.hint ?? guide.tagline}
                  </p>
                </div>
              </div>

              {/* How-to Steps */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-200">
                  动作发力要领
                </div>
                {guide.howToSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] text-slate-300 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              {/* Cautions */}
              {guide.cautions.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/20 px-2.5 py-2 space-y-1">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                    <AlertCircle className="w-3 h-3" /> 注意事项
                  </div>
                  {guide.cautions.map((c, idx) => (
                    <p
                      key={idx}
                      className="text-[10.5px] text-amber-200/85 leading-relaxed"
                    >
                      • {c}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Sticky Bottom Action */}
            <div className="shrink-0 px-4 py-2.5 border-t border-white/8 bg-slate-900/95 flex items-center gap-2">
              <button
                onClick={handleCloseGuide}
                className="px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-[11px] text-slate-300 transition cursor-pointer"
              >
                收起
              </button>
              <button
                onClick={handleStartGuided}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> 开始跟练 ·{" "}
                {localPrivacy ? "专注节拍" : activeMode?.name}
              </button>
            </div>
          </div>
        ) : !isPlaying ? (
          <div className="px-4 py-3.5 space-y-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-white">
                {displayTitle}
              </h3>
              <p className="text-xs text-slate-300/85 mt-0.5 leading-relaxed line-clamp-2">
                {displaySubtitle}
              </p>
            </div>

            {/* Mode selector pill for guided workouts */}
            {guide && !localPrivacy && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {guide.modes.map((m) => {
                  const selected = activeMode?.id === m.id;
                  const locked =
                    m.proOnly && !is_pro && free_pro_trials_remaining === 0;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setModeId(m.id)}
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                        selected
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-white/6 text-slate-300 hover:bg-white/12"
                      }`}
                    >
                      {locked && <Lock className="w-2.5 h-2.5 opacity-80" />}
                      {m.name}
                    </button>
                  );
                })}
              </div>
            )}

            {trialNotice && (
              <p className="text-[11px] text-amber-300/95 bg-amber-500/10 border border-amber-400/20 rounded-lg px-2.5 py-1">
                {trialNotice}
              </p>
            )}

            {/* Primary Action */}
            {task.kind === "hydration" ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <ExerciseVisual
                    kind="hydration"
                    cue="focus"
                    phaseProgress={0.5}
                    compact
                    renderStyle={localAnimStyle}
                    waterRatio={
                      payload.today_water_ml /
                      Math.max(1, payload.daily_water_goal_ml)
                    }
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        今日已饮水{" "}
                        <strong className="text-sky-300">
                          {payload.today_water_ml}
                        </strong>{" "}
                        / {payload.daily_water_goal_ml} ml
                      </span>
                      <span>
                        {Math.min(
                          100,
                          Math.round(
                            (payload.today_water_ml /
                              Math.max(1, payload.daily_water_goal_ml)) *
                              100
                          )
                        )}
                        %
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            (payload.today_water_ml /
                              Math.max(1, payload.daily_water_goal_ml)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    onClick={() =>
                      api.completePopupAction({
                        taskId: task.id,
                        action: "complete",
                        waterMlAdded: task.water_ml_step ?? 200,
                      })
                    }
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
                  >
                    <Droplets className="w-3.5 h-3.5" /> 喝了一杯 (+
                    {task.water_ml_step ?? 200}ml)
                  </button>
                  <button
                    onClick={() =>
                      api.completePopupAction({
                        taskId: task.id,
                        action: "snooze",
                        snoozeMinutes: 10,
                      })
                    }
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-slate-200 text-xs transition cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" /> 10 分钟后再提醒
                  </button>
                </div>
              </div>
            ) : activeMode ? (
              <div className="space-y-2">
                <button
                  onClick={handleStartGuided}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
                >
                  {activeMode.proOnly && !is_pro ? (
                    free_pro_trials_remaining > 0 ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> 免费体验跟练（剩{" "}
                        {free_pro_trials_remaining} 次）
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" /> 解锁 Pro 或切回免费入门模式
                      </>
                    )
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" /> 开始跟练 ·{" "}
                      {localPrivacy ? "专注节拍" : activeMode.name}
                    </>
                  )}
                </button>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() =>
                      api.completePopupAction({
                        taskId: task.id,
                        action: "complete",
                        trainedSeconds: 20,
                        modeName: activeMode?.name ?? null,
                      })
                    }
                    className="py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] text-slate-300 transition cursor-pointer"
                  >
                    ✓ 直接打卡
                  </button>
                  <button
                    onClick={() =>
                      api.completePopupAction({
                        taskId: task.id,
                        action: "snooze",
                        snoozeMinutes: 5,
                      })
                    }
                    className="py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] text-slate-300 transition cursor-pointer"
                  >
                    推迟 5 分钟
                  </button>
                  <button
                    onClick={handleOpenGuide}
                    className="py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] text-slate-300 transition cursor-pointer"
                  >
                    动作指南
                  </button>
                </div>
              </div>
            ) : (
              /* Simple Custom Reminder */
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() =>
                    api.completePopupAction({
                      taskId: task.id,
                      action: "complete",
                    })
                  }
                  className="col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> 已完成
                </button>
                <button
                  onClick={() =>
                    api.completePopupAction({
                      taskId: task.id,
                      action: "snooze",
                      snoozeMinutes: 5,
                    })
                  }
                  className="py-2 rounded-xl bg-white/8 hover:bg-white/14 text-slate-200 text-xs transition cursor-pointer"
                >
                  推迟 5m
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Expanded In-Place Guided Phase Player */
          <div className="px-4 py-3.5 flex flex-col items-center text-center space-y-2.5">
            {finishedBanner ? (
              <div className="py-12 flex flex-col items-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                  <Check className="w-7 h-7" />
                </div>
                <div className="text-base font-semibold text-white">
                  太棒了！已完成本次健康微运动
                </div>
                <div className="text-xs text-slate-400">
                  已自动记入今日健康习惯统计
                </div>
              </div>
            ) : (
              <>
                <div className="w-full flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {localPrivacy
                      ? "专注节律进行中"
                      : activeMode?.name ?? task.title}
                  </span>
                  <span className="font-mono text-emerald-300">
                    第 {cycleIndex + 1} / {activeMode?.cycles ?? 1} 组
                  </span>
                </div>

                {/* Live Animated Vector Visual / 3D GIF / Privacy Orb */}
                <ExerciseVisual
                  kind={task.kind}
                  cue={currentPhase?.cue ?? "focus"}
                  phaseProgress={phaseProgress}
                  privacyMode={localPrivacy}
                  modeId={activeMode?.id}
                  phaseIndex={phaseIndex}
                  renderStyle={localAnimStyle}
                />

                {/* Current Phase Prompt & Countdown */}
                <div className="space-y-1">
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-lg font-bold text-white">
                      {localPrivacy
                        ? currentPhase?.privacyLabel
                        : currentPhase?.label}
                    </span>
                    <span className="text-2xl font-mono font-bold text-emerald-400">
                      {phaseSecsLeft}s
                    </span>
                  </div>
                  <p className="text-xs text-slate-300/85 max-w-[320px] min-h-[32px]">
                    {localPrivacy
                      ? currentPhase?.privacyHint
                      : currentPhase?.hint}
                  </p>
                </div>

                {/* Smooth Phase Progress Bar */}
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-sky-400"
                    style={{ width: `${phaseProgress * 100}%` }}
                  />
                </div>

                {/* Controls */}
                <div className="w-full grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => setIsPaused((p) => !p)}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-xs text-slate-200 transition cursor-pointer"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5" /> 继续
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" /> 暂停
                      </>
                    )}
                  </button>
                  <button
                    onClick={() =>
                      api.completePopupAction({
                        taskId: task.id,
                        action: "complete",
                        trainedSeconds: Math.max(5, totalTrainedSecs),
                        modeName: activeMode?.name ?? null,
                      })
                    }
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-xs text-emerald-300 font-medium transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> 完成打卡
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
