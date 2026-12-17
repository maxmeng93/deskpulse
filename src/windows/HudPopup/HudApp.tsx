import React, { useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Lock,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  ActivePopupPayload,
  AppLocale,
  ReminderTask,
  WorkoutModeSpec,
} from "../../types";
import { api, isTauriRuntime } from "../../lib/ipc";
import {
  getDict,
  normalizeLocale,
  resolveTaskCopy,
} from "../../i18n";
import { resolveTaskTraining } from "../../lib/trainingResolver";
import {
  decidePopupFetchDisposition,
  resolvePopupSessionKey,
} from "../../lib/popupSessionGuard";
import { useResolvedTheme } from "../../lib/useTheme";
import {
  playNotificationSound,
  playPhaseCue,
  SoundPreset,
  unlockWebAudioOnGesture,
} from "../../lib/soundSynth";
import { TrainingVisualStage } from "../../components/animations/TrainingVisualStage";
import {
  BrandGlyph,
  ModuleIcon,
  NavIcon,
} from "../../components/icons/DeskPulseIcons";

export function computeCompactHudHeight(task: ReminderTask): number {
  const hasInlineCustomMedia =
    !task.builtin && (task.custom_training?.media_assets?.length ?? 0) > 0;
  const hasCustomGuided =
    !task.builtin &&
    task.custom_training?.mode === "guided" &&
    (task.custom_training?.phases?.length ?? 0) > 0;
  const baseHeight = hasInlineCustomMedia
    ? hasCustomGuided
      ? 472
      : 444
    : 276;
  const goalExtra = task.daily_goal && task.kind !== "hydration" ? 34 : 0;
  return baseHeight + goalExtra;
}

export const HudApp: React.FC = () => {
  const [payload, setPayload] = useState<ActivePopupPayload | null>(null);
  const [themeSetting, setThemeSetting] = useState<"system" | "light" | "dark">(
    "system"
  );
  const [localPrivacy, setLocalPrivacy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [modeId, setModeId] = useState<string | null>(null);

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
  const activeSessionRef = useRef<string | null>(null);
  const submittedSessionRef = useRef<string | null>(null);
  const playedArrivalSessionRef = useRef<string | null>(null);
  const phaseElapsedRef = useRef(0);
  const secAccumRef = useRef(0);

  const clearHudSession = () => {
    activeSessionRef.current = null;
    phaseElapsedRef.current = 0;
    secAccumRef.current = 0;
    setIsPlaying(false);
    setIsPaused(false);
    setShowGuide(false);
    setFinishedBanner(false);
    setPayload(null);
  };

  const submitPopupAction = (params: {
    action: "complete" | "snooze" | "skip";
    snoozeMinutes?: number;
    waterMlAdded?: number;
    progressDelta?: number;
    trainedSeconds?: number;
    modeName?: string | null;
  }) => {
    if (!payload) return;
    const sid = resolvePopupSessionKey(payload);
    if (submittedSessionRef.current === sid) return;
    submittedSessionRef.current = sid;
    const sessionId = payload.session_id ?? null;
    const taskId = payload.task.id;
    // Immediately unmount stage media so unmuted <video> stops before the reusable HUD window hides
    clearHudSession();
    api.completePopupAction({
      sessionId,
      taskId,
      ...params,
    });
  };

  useResolvedTheme(themeSetting);

  const loadCurrentPopup = async () => {
    const retryDelaysMs = [0, 120, 300];
    let data: ActivePopupPayload | null = null;
    let succeeded = false;
    for (let i = 0; i < retryDelaysMs.length; i++) {
      if (retryDelaysMs[i] > 0) {
        await new Promise((r) => setTimeout(r, retryDelaysMs[i]));
      }
      try {
        data = await api.getActivePopup();
        succeeded = true;
        break;
      } catch (err) {
        if (i === retryDelaysMs.length - 1) {
          console.error("Failed to fetch active popup:", err);
        }
      }
    }
    if (!succeeded) {
      return;
    }

    const decision = decidePopupFetchDisposition({
      incoming: data,
      activeSessionKey: activeSessionRef.current,
      submittedSessionKey: submittedSessionRef.current,
    });

    if (decision.kind === "clear") {
      clearHudSession();
      return;
    }
    if (decision.kind === "ignore_submitted") {
      return;
    }
    if (decision.kind === "preserve_active") {
      setPayload((prev) =>
        prev &&
        data &&
        resolvePopupSessionKey(prev) === decision.sessionKey
          ? {
              ...prev,
              is_pro: data.is_pro,
              free_pro_trials_remaining: data.free_pro_trials_remaining,
            }
          : prev
      );
      return;
    }

    const nextPayload = decision.payload;
    const sid = decision.sessionKey;
    activeSessionRef.current = sid;
    submittedSessionRef.current = null;
    phaseElapsedRef.current = 0;
    secAccumRef.current = 0;

    setPayload(nextPayload);
    setLocalPrivacy(nextPayload.privacy_mode);
    setModeId(nextPayload.task.selected_mode_id ?? null);
    setShowGuide(false);
    setIsPlaying(false);
    setIsPaused(false);
    setCycleIndex(0);
    setPhaseIndex(0);
    setPhaseElapsedMs(0);
    setTotalTrainedSecs(0);
    setFinishedBanner(false);
    setTrialNotice(null);

    const soundEnabled = nextPayload.sound_enabled ?? true;
    const configuredVol = Math.max(0.05, nextPayload.sound_volume ?? 0.72);
    volumeRef.current = configuredVol;
    setMuted(!soundEnabled);

    await api.setHudSize(392, computeCompactHudHeight(nextPayload.task));

    // In Tauri desktop runtime, Rust `present_active_popup` plays the arrival chime natively
    // the instant the popup opens; only invoke JS fallback in standalone browser dev mode.
    if (!isTauriRuntime() && playedArrivalSessionRef.current !== sid) {
      playedArrivalSessionRef.current = sid;
      if (soundEnabled && nextPayload.task.sound !== "mute") {
        playNotificationSound(
          nextPayload.task.sound as SoundPreset,
          configuredVol
        );
      }
    }

    try {
      const boot = await api.getBootstrapData();
      setThemeSetting(boot.settings.theme ?? "system");
    } catch {
      // Theme defaults to light Warm Stone
    }
  };

  useEffect(() => {
    loadCurrentPopup();
    const unlistenHud = listen("hud-payload-updated", () => {
      loadCurrentPopup();
    });
    const unlistenDismissed = listen("hud-dismissed", () => {
      clearHudSession();
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        loadCurrentPopup();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unlistenHud.then((fn) => fn());
      unlistenDismissed.then((fn) => fn());
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (payload) return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      loadCurrentPopup();
      if (attempts >= 10) {
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [payload]);

  const locale: AppLocale = normalizeLocale(payload?.language);
  const t = getDict(locale);

  const { guide, activeMode, displayMedia }: {
    guide: ReturnType<typeof resolveTaskTraining>["guide"];
    activeMode: WorkoutModeSpec | null;
    displayMedia: ReturnType<typeof resolveTaskTraining>["displayMedia"];
  } = useMemo(() => {
    if (!payload) {
      return { guide: null, activeMode: null, displayMedia: [] };
    }
    return resolveTaskTraining({
      task: payload.task,
      modeOverride: modeId,
      locale,
    });
  }, [payload, modeId, locale]);

  useEffect(() => {
    if (
      !showGuide ||
      isPlaying ||
      !activeMode ||
      activeMode.phases.length === 0
    ) {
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

  useEffect(() => {
    if (!isPlaying || isPaused || !activeMode || finishedBanner) return;

    const currentPhase = activeMode.phases[phaseIndex];
    if (!currentPhase) return;

    let rafId = 0;
    let transitioned = false;
    let lastTs = performance.now();

    const advance = (now: number) => {
      if (transitioned) return;
      const dt = Math.min(1500, Math.max(0, now - lastTs));
      if (dt <= 0) return;
      lastTs = now;

      secAccumRef.current += dt;
      if (secAccumRef.current >= 1000) {
        const wholeSecs = Math.floor(secAccumRef.current / 1000);
        secAccumRef.current -= wholeSecs * 1000;
        setTotalTrainedSecs((s) => s + wholeSecs);
      }

      const next = phaseElapsedRef.current + dt;
      const phaseTotalMs = currentPhase.durationSecs * 1000;
      if (next >= phaseTotalMs) {
        transitioned = true;
        const carryMs = Math.min(200, Math.max(0, next - phaseTotalMs));
        if (phaseIndex + 1 < activeMode.phases.length) {
          const nextP = activeMode.phases[phaseIndex + 1];
          phaseElapsedRef.current = carryMs;
          setPhaseElapsedMs(carryMs);
          setPhaseIndex(phaseIndex + 1);
          if (!muted) playPhaseCue(nextP.cue, volumeRef.current);
        } else if (cycleIndex + 1 < activeMode.cycles) {
          const firstP = activeMode.phases[0];
          phaseElapsedRef.current = carryMs;
          setPhaseElapsedMs(carryMs);
          setCycleIndex(cycleIndex + 1);
          setPhaseIndex(0);
          if (!muted) playPhaseCue(firstP.cue, volumeRef.current);
        } else {
          phaseElapsedRef.current = 0;
          setPhaseElapsedMs(0);
          if (!muted) playPhaseCue("complete", volumeRef.current);
          setFinishedBanner(true);
        }
        return;
      }

      phaseElapsedRef.current = next;
      setPhaseElapsedMs(next);
    };

    const tick = (now: number) => {
      advance(now);
      if (!transitioned) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    // Backup 200ms heartbeat keeps phase countdown and audio cues advancing seamlessly
    // even while macOS WKWebView suspends `requestAnimationFrame` during Space swipes.
    const backupTimer = window.setInterval(() => {
      advance(performance.now());
    }, 200);

    return () => {
      transitioned = true;
      window.cancelAnimationFrame(rafId);
      window.clearInterval(backupTimer);
    };
  }, [
    isPlaying,
    isPaused,
    activeMode,
    phaseIndex,
    cycleIndex,
    muted,
    finishedBanner,
  ]);

  useEffect(() => {
    if (!finishedBanner || !payload) return;
    const timer = window.setTimeout(() => {
      submitPopupAction({
        action: "complete",
        trainedSeconds: Math.max(1, totalTrainedSecs),
        modeName: activeMode?.name ?? null,
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [finishedBanner, payload, totalTrainedSecs]);

  if (!payload) return null;

  const { task, is_pro, free_pro_trials_remaining } = payload;
  const resolvedCopy = resolveTaskCopy(task, locale);

  const handleStartGuided = async () => {
    if (!activeMode) return;
    if (!muted) {
      unlockWebAudioOnGesture();
    }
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
            t.hud.trialStartedNotice(updatedLic.free_pro_trials_remaining)
          );
        } catch (err) {
          setTrialNotice(String(err));
          return;
        }
      } else {
        const freeMode = guide?.modes.find((m) => !m.proOnly);
        if (freeMode) {
          setModeId(freeMode.id);
          setTrialNotice(t.hud.switchedFreeNotice);
        }
        return;
      }
    }

    setShowGuide(false);
    await api.setHudSize(392, 508);
    phaseElapsedRef.current = 0;
    secAccumRef.current = 0;
    setCycleIndex(0);
    setPhaseIndex(0);
    setPhaseElapsedMs(0);
    setTotalTrainedSecs(0);
    setFinishedBanner(false);
    setIsPlaying(true);
    setIsPaused(false);
    const firstCue = activeMode.phases[0]?.cue ?? "contract";
    if (!muted) playPhaseCue(firstCue, volumeRef.current);
  };

  const handleOpenStudioFromHud = async () => {
    submittedSessionRef.current = resolvePopupSessionKey(payload);
    const targetKind = task.kind;
    clearHudSession();
    await api.openDashboardFromHud(targetKind);
  };

  const handleOpenGuide = async () => {
    if (!guide) {
      await handleOpenStudioFromHud();
      return;
    }
    setGuideDemoIdx(0);
    setGuideDemoProg(0);
    await api.setHudSize(392, 520);
    setShowGuide(true);
  };

  const compactPromptHeight = computeCompactHudHeight(task);

  const handleCloseGuide = async () => {
    setShowGuide(false);
    await api.setHudSize(392, compactPromptHeight);
  };

  const handleTogglePrivacy = () => {
    if (!is_pro && !localPrivacy && free_pro_trials_remaining === 0) {
      setTrialNotice(t.hud.privacyProNotice);
      return;
    }
    setLocalPrivacy((v) => !v);
  };

  const displayTitle = localPrivacy
    ? guide?.privacyTitle ?? t.overlay.privacyTitle
    : resolvedCopy.title;
  const displaySubtitle = localPrivacy
    ? t.hud.privacyFallbackSub
    : resolvedCopy.subtitle;

  const currentPhase = activeMode?.phases[phaseIndex];
  const phaseProgress = currentPhase
    ? Math.min(1, phaseElapsedMs / (currentPhase.durationSecs * 1000))
    : 0;
  const phaseSecsLeft = currentPhase
    ? Math.max(1, Math.ceil(currentPhase.durationSecs - phaseElapsedMs / 1000))
    : 0;

  return (
    <div
      className="w-screen h-screen overflow-hidden p-2 flex items-start justify-center select-none"
      lang={locale}
    >
      <div
        className="animate-hud-in w-full max-h-full flex flex-col rounded-[16px] backdrop-blur-xl overflow-hidden"
        style={{
          backgroundColor: "var(--dp-hud-bg)",
          color: "var(--dp-hud-ink)",
          border: "1px solid var(--dp-hud-border)",
          boxShadow: "var(--dp-shadow-hud)",
        }}
      >
        {/* Top Chrome */}
        <div
          className="flex items-center justify-between px-4 pt-3 pb-2.5 border-b"
          style={{ borderColor: "var(--dp-hud-border)" }}
        >
          <div className="flex items-center gap-2">
            <BrandGlyph size={15} />
            <span
              className="text-[11.5px] font-medium tabular-nums"
              style={{ color: "var(--dp-hud-muted)" }}
            >
              {localPrivacy
                ? t.hud.focusCadence
                : t.hud.reminderHeader(payload.triggered_at)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {(guide || displayMedia.length > 0) && (
              <button
                onClick={handleTogglePrivacy}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] transition cursor-pointer"
                style={
                  localPrivacy
                    ? {
                        backgroundColor: "var(--dp-accent-tint)",
                        color: "var(--dp-accent)",
                      }
                    : {
                        backgroundColor: "var(--dp-hud-subtle)",
                        color: "var(--dp-hud-muted)",
                      }
                }
              >
                <NavIcon name="privacy" size={12} />
                <span>
                  {localPrivacy ? t.hud.privacyOn : t.hud.privacyOff}
                </span>
              </button>
            )}

            <button
              onClick={() =>
                setMuted((prev) => {
                  const next = !prev;
                  if (!next) {
                    unlockWebAudioOnGesture();
                    playPhaseCue("focus", volumeRef.current);
                  }
                  return next;
                })
              }
              className="p-1 rounded-[6px] transition cursor-pointer hover:opacity-80"
              style={{ color: "var(--dp-hud-muted)" }}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              onClick={() =>
                submitPopupAction({
                  action: "skip",
                })
              }
              className="p-1 rounded-[6px] transition cursor-pointer hover:opacity-80"
              style={{ color: "var(--dp-hud-muted)" }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Form Drawer State */}
        {!isPlaying && showGuide && guide ? (
          <div className="flex flex-col flex-1 min-h-0">
            <div
              className="shrink-0 flex items-center justify-between px-4 py-2 border-b"
              style={{ borderColor: "var(--dp-hud-border)" }}
            >
              <button
                onClick={handleCloseGuide}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium cursor-pointer hover:opacity-80"
                style={{ color: "var(--dp-hud-muted)" }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.hud.back}
              </button>
              {task.kind !== "custom" && (
                <button
                  onClick={handleOpenStudioFromHud}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium cursor-pointer hover:opacity-80"
                  style={{ color: "var(--dp-accent)" }}
                >
                  {t.hud.openStudio}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
              <div
                className="flex items-center gap-3 rounded-[10px] p-2.5 border border-[var(--dp-border)] text-[var(--dp-ink)]"
                style={{ backgroundColor: "var(--dp-stage-bg)" }}
              >
                <TrainingVisualStage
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
                  locale={locale}
                  media={
                    activeMode?.phases[guideDemoIdx]?.visual ??
                    activeMode?.coverVisual ??
                    null
                  }
                  compact
                />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="text-[12px] font-semibold truncate">
                    {guide.name}
                  </div>
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: "var(--dp-accent)" }}
                  >
                    {activeMode?.phases[guideDemoIdx]?.label ?? guide.name}
                  </div>
                  <p
                    className="text-[11px] leading-snug line-clamp-2"
                    style={{ color: "var(--dp-ink-secondary)" }}
                  >
                    {activeMode?.phases[guideDemoIdx]?.hint ?? guide.tagline}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11.5px] font-semibold">
                  {t.workouts.formKeyPoints}
                </div>
                {guide.howToSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-[11.5px] leading-relaxed"
                    style={{ color: "var(--dp-hud-muted)" }}
                  >
                    <span
                      className="mt-0.5 inline-flex w-4 h-4 rounded-full items-center justify-center text-[10px] font-mono shrink-0"
                      style={{
                        backgroundColor: "var(--dp-accent-tint)",
                        color: "var(--dp-accent)",
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              {guide.cautions.length > 0 && (
                <div
                  className="rounded-[9px] px-3 py-2 space-y-1 border"
                  style={{
                    backgroundColor: "var(--dp-warn-tint)",
                    borderColor: "var(--dp-warn-border)",
                  }}
                >
                  {guide.cautions.map((c, idx) => (
                    <p
                      key={idx}
                      className="text-[11px] leading-relaxed"
                      style={{ color: "var(--dp-warn)" }}
                    >
                      {c}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div
              className="shrink-0 px-4 py-2.5 border-t flex items-center gap-2"
              style={{ borderColor: "var(--dp-hud-border)" }}
            >
              <button
                onClick={handleCloseGuide}
                className="dp-btn-secondary px-3 py-2 text-[11.5px]"
              >
                {t.hud.collapse}
              </button>
              <button
                onClick={handleStartGuided}
                className="flex-1 dp-btn-primary py-2 text-[12px]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {t.hud.startGuided}
              </button>
            </div>
          </div>
        ) : !isPlaying ? (
          /* Compact Reminder Prompt State */
          <div className="px-4 py-3.5 space-y-3">
            <div className="flex items-start gap-3">
              <span
                className="dp-icon-well !w-9 !h-9"
                style={
                  task.kind === "hydration"
                    ? {
                        backgroundColor: "var(--dp-water-tint)",
                        color: "var(--dp-water)",
                      }
                    : undefined
                }
              >
                <ModuleIcon kind={task.kind} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold tracking-[-0.015em] leading-snug truncate">
                  {displayTitle}
                </h3>
                <p
                  className="text-[12px] mt-0.5 leading-snug line-clamp-2"
                  style={{ color: "var(--dp-hud-muted)" }}
                >
                  {displaySubtitle}
                </p>
              </div>
            </div>

            {!task.builtin && displayMedia.length > 0 && (
              <div
                className="rounded-[10px] p-2 border border-[var(--dp-border)]"
                style={{ backgroundColor: "var(--dp-stage-bg)" }}
              >
                <TrainingVisualStage
                  kind={task.kind}
                  cue="focus"
                  phaseProgress={0.5}
                  privacyMode={localPrivacy}
                  locale={locale}
                  mediaGallery={displayMedia}
                  maxHeightClass="h-[148px]"
                />
              </div>
            )}

            {guide && !localPrivacy && guide.modes.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {guide.modes.map((m) => {
                  const selected = activeMode?.id === m.id;
                  const locked =
                    m.proOnly && !is_pro && free_pro_trials_remaining === 0;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setModeId(m.id)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer"
                      style={
                        selected
                          ? {
                              backgroundColor: "var(--dp-accent-tint)",
                              color: "var(--dp-accent)",
                            }
                          : {
                              backgroundColor: "var(--dp-hud-subtle)",
                              color: "var(--dp-hud-muted)",
                            }
                      }
                    >
                      {locked && <Lock className="w-2.5 h-2.5 opacity-70" />}
                      {m.name}
                    </button>
                  );
                })}
              </div>
            )}

            {trialNotice && (
              <p
                className="text-[11px] rounded-[7px] px-2.5 py-1 border"
                style={{
                  backgroundColor: "var(--dp-warn-tint)",
                  borderColor: "var(--dp-warn-border)",
                  color: "var(--dp-warn)",
                }}
              >
                {trialNotice}
              </p>
            )}

            {/* Universal Daily Goal Progress Strip (for non-hydration tasks with daily_goal) */}
            {task.kind !== "hydration" && task.daily_goal && (
              <div className="space-y-1.5">
                {task.daily_goal.mode === "quota" ? (
                  <>
                    <div
                      className="flex items-center justify-between text-[11px] tabular-nums"
                      style={{ color: "var(--dp-hud-muted)" }}
                    >
                      <span>
                        <strong
                          className="font-semibold"
                          style={{ color: "var(--dp-hud-ink)" }}
                        >
                          {payload.goal_progress_current ?? 0}
                        </strong>{" "}
                        / {task.daily_goal.target}{" "}
                        {payload.goal_progress_unit ?? task.daily_goal.unit}
                      </span>
                      <span>
                        {Math.min(
                          100,
                          Math.round(
                            ((payload.goal_progress_current ?? 0) /
                              Math.max(1, task.daily_goal.target)) *
                              100
                          )
                        )}
                        %
                      </span>
                    </div>
                    <div
                      className="h-[4px] rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--dp-hud-subtle)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            ((payload.goal_progress_current ?? 0) /
                              Math.max(1, task.daily_goal.target)) *
                              100
                          )}%`,
                          backgroundColor: "var(--dp-accent)",
                        }}
                      />
                    </div>
                  </>
                ) : task.daily_goal.target_count ? (
                  <>
                    <div
                      className="flex items-center justify-between text-[11px] tabular-nums"
                      style={{ color: "var(--dp-hud-muted)" }}
                    >
                      <span>
                        {t.hud.pacedProgress(
                          payload.goal_progress_current ?? 0,
                          task.daily_goal.target_count
                        )}
                      </span>
                    </div>
                    {task.daily_goal.target_count <= 12 ? (
                      <div className="flex items-center gap-1">
                        {Array.from({
                          length: task.daily_goal.target_count,
                        }).map((_, idx) => (
                          <span
                            key={idx}
                            className="h-[5px] flex-1 rounded-full"
                            style={{
                              backgroundColor:
                                idx < (payload.goal_progress_current ?? 0)
                                  ? "var(--dp-accent)"
                                  : "var(--dp-hud-subtle)",
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="h-[4px] rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--dp-hud-subtle)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              ((payload.goal_progress_current ?? 0) /
                                Math.max(1, task.daily_goal.target_count)) *
                                100
                            )}%`,
                            backgroundColor: "var(--dp-accent)",
                          }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    className="text-[11px] tabular-nums"
                    style={{ color: "var(--dp-hud-muted)" }}
                  >
                    {t.hud.pacedUnlimitedProgress(
                      payload.goal_progress_current ?? 0
                    )}
                  </div>
                )}
              </div>
            )}

            {task.kind === "hydration" ? (
              task.daily_goal?.mode === "paced" ? (
                <div className="space-y-2.5">
                  {task.daily_goal.target_count ? (
                    <div className="space-y-1.5">
                      <div
                        className="flex items-center justify-between text-[11.5px] tabular-nums"
                        style={{ color: "var(--dp-hud-muted)" }}
                      >
                        <span>
                          {t.hud.pacedProgress(
                            payload.goal_progress_current ?? 0,
                            task.daily_goal.target_count
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({
                          length: Math.min(16, task.daily_goal.target_count),
                        }).map((_, idx) => (
                          <span
                            key={idx}
                            className="h-[5px] flex-1 rounded-full"
                            style={{
                              backgroundColor:
                                idx < (payload.goal_progress_current ?? 0)
                                  ? "var(--dp-water)"
                                  : "var(--dp-hud-subtle)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      className="text-[11.5px] tabular-nums"
                      style={{ color: "var(--dp-hud-muted)" }}
                    >
                      {t.hud.pacedUnlimitedProgress(
                        payload.goal_progress_current ?? 0
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() =>
                        submitPopupAction({
                          action: "complete",
                          waterMlAdded: task.water_ml_step ?? 200,
                          progressDelta: 1,
                        })
                      }
                      className="dp-btn-primary py-2 text-[12px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t.hud.drankOnceBtn}
                    </button>
                    <button
                      onClick={() =>
                        submitPopupAction({
                          action: "snooze",
                          snoozeMinutes: 10,
                        })
                      }
                      className="dp-btn-secondary py-2 text-[12px]"
                    >
                      {t.hud.snooze10m}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(() => {
                    const quotaUnit =
                      task.daily_goal?.mode === "quota"
                        ? task.daily_goal.unit.trim() || "ml"
                        : "ml";
                    const isMlQuota = ["ml", "毫升"].includes(
                      quotaUnit.toLowerCase()
                    );
                    const curWater =
                      payload.goal_progress_current ?? payload.today_water_ml;
                    const targetWater =
                      (task.daily_goal?.mode === "quota"
                        ? task.daily_goal.target
                        : null) ?? payload.daily_water_goal_ml;
                    const quickSteps =
                      task.daily_goal?.mode === "quota" &&
                      task.daily_goal.quick_steps.length > 0
                        ? task.daily_goal.quick_steps.slice(0, 3)
                        : [];
                    const defaultCup =
                      (task.daily_goal?.mode === "quota"
                        ? task.daily_goal.default_step
                        : null) ??
                      task.water_ml_step ??
                      200;
                    const fallbackCupMl = task.water_ml_step ?? 200;

                    return (
                      <>
                        <div className="space-y-1.5">
                          <div
                            className="flex items-center justify-between text-[11.5px] tabular-nums"
                            style={{ color: "var(--dp-hud-muted)" }}
                          >
                            <span>
                              <strong
                                className="font-semibold"
                                style={{ color: "var(--dp-hud-ink)" }}
                              >
                                {curWater}
                              </strong>{" "}
                              / {targetWater} {isMlQuota ? "ml" : quotaUnit}
                            </span>
                            <span>
                              {Math.min(
                                100,
                                Math.round(
                                  (curWater / Math.max(1, targetWater)) * 100
                                )
                              )}
                              %
                            </span>
                          </div>
                          <div
                            className="h-[5px] rounded-full overflow-hidden"
                            style={{ backgroundColor: "var(--dp-hud-subtle)" }}
                          >
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(
                                  100,
                                  (curWater / Math.max(1, targetWater)) * 100
                                )}%`,
                                backgroundColor: "var(--dp-water)",
                              }}
                            />
                          </div>
                        </div>

                        {quickSteps.length > 1 ? (
                          <div className="flex items-center gap-1.5">
                            {quickSteps.map((stepVal) => {
                              const isPrimary = stepVal === defaultCup;
                              return (
                                <button
                                  key={stepVal}
                                  onClick={() =>
                                    submitPopupAction({
                                      action: "complete",
                                      waterMlAdded: isMlQuota
                                        ? stepVal
                                        : fallbackCupMl,
                                      progressDelta: stepVal,
                                    })
                                  }
                                  className={`flex-1 py-2 text-[11.5px] tabular-nums ${
                                    isPrimary
                                      ? "dp-btn-primary"
                                      : "dp-btn-secondary"
                                  }`}
                                >
                                  {isMlQuota
                                    ? `+${stepVal}ml`
                                    : t.hud.quotaAddBtn(stepVal, quotaUnit)}
                                </button>
                              );
                            })}
                            <button
                              onClick={() =>
                                submitPopupAction({
                                  action: "snooze",
                                  snoozeMinutes: 10,
                                })
                              }
                              className="dp-btn-secondary px-2.5 py-2 text-[11.5px] shrink-0"
                            >
                              {t.hud.snooze10m}
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() =>
                                submitPopupAction({
                                  action: "complete",
                                  waterMlAdded: isMlQuota
                                    ? defaultCup
                                    : fallbackCupMl,
                                  progressDelta: defaultCup,
                                })
                              }
                              className="dp-btn-primary py-2 text-[12px] tabular-nums"
                            >
                              {isMlQuota
                                ? t.hud.logCup(defaultCup)
                                : t.hud.quotaAddBtn(defaultCup, quotaUnit)}
                            </button>
                            <button
                              onClick={() =>
                                submitPopupAction({
                                  action: "snooze",
                                  snoozeMinutes: 10,
                                })
                              }
                              className="dp-btn-secondary py-2 text-[12px]"
                            >
                              {t.hud.snooze10m}
                            </button>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )
            ) : activeMode ? (
              <div className="space-y-2">
                <button
                  onClick={handleStartGuided}
                  className="w-full dp-btn-primary py-2.5 text-[12.5px]"
                >
                  {activeMode.proOnly && !is_pro ? (
                    free_pro_trials_remaining > 0 ? (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {t.hud.freeTrialBtn(free_pro_trials_remaining)}
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        {t.reminders.upgradeAction}
                      </>
                    )
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {t.hud.startGuided}
                    </>
                  )}
                </button>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() =>
                      submitPopupAction({
                        action: "complete",
                        trainedSeconds: 20,
                        modeName: activeMode?.name ?? null,
                      })
                    }
                    className="dp-btn-secondary py-1.5 text-[11.5px]"
                  >
                    {t.hud.checkIn}
                  </button>
                  <button
                    onClick={() =>
                      submitPopupAction({
                        action: "snooze",
                        snoozeMinutes: 5,
                      })
                    }
                    className="dp-btn-secondary py-1.5 text-[11.5px]"
                  >
                    {t.hud.snooze5m}
                  </button>
                  <button
                    onClick={handleOpenGuide}
                    className="dp-btn-secondary py-1.5 text-[11.5px]"
                  >
                    {t.hud.guideBtn}
                  </button>
                </div>
              </div>
            ) : (() => {
              const quotaGoal =
                task.daily_goal?.mode === "quota" &&
                task.daily_goal.quick_steps.length > 1
                  ? task.daily_goal
                  : null;
              if (!quotaGoal) return null;
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {quotaGoal.quick_steps.slice(0, 3).map((stepVal) => {
                    const isPrimary = stepVal === quotaGoal.default_step;
                    return (
                      <button
                        key={stepVal}
                        onClick={() =>
                          submitPopupAction({
                            action: "complete",
                            progressDelta: stepVal,
                          })
                        }
                        className={`flex-1 py-2 text-[11.5px] tabular-nums ${
                          isPrimary ? "dp-btn-primary" : "dp-btn-secondary"
                        }`}
                      >
                        {t.hud.quotaAddBtn(stepVal, quotaGoal.unit)}
                      </button>
                    );
                  })}
                  <button
                    onClick={() =>
                      submitPopupAction({
                        action: "snooze",
                        snoozeMinutes: 5,
                      })
                    }
                    className="dp-btn-secondary px-2.5 py-2 text-[11.5px] shrink-0"
                  >
                    {t.hud.snooze5m}
                  </button>
                </div>
              );
            })() ?? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() =>
                    submitPopupAction({
                      action: "complete",
                    })
                  }
                  className="col-span-2 dp-btn-primary py-2 text-[12px]"
                >
                  <Check className="w-3.5 h-3.5" />
                  {task.daily_goal?.mode === "quota"
                    ? t.hud.quotaAddBtn(
                        task.daily_goal.default_step,
                        task.daily_goal.unit
                      )
                    : t.common.done}
                </button>
                <button
                  onClick={() =>
                    submitPopupAction({
                      action: "snooze",
                      snoozeMinutes: 5,
                    })
                  }
                  className="dp-btn-secondary py-2 text-[12px]"
                >
                  {t.hud.snooze5m}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Guided Session Player State */
          <div className="px-4 py-3.5 flex flex-col items-center text-center space-y-2.5">
            {finishedBanner ? (
              <div className="py-14 flex flex-col items-center space-y-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--dp-accent-tint)",
                    color: "var(--dp-accent)",
                  }}
                >
                  <Check className="w-6 h-6" />
                </div>
                <div className="text-[14.5px] font-semibold">
                  {t.hud.sessionComplete}
                </div>
              </div>
            ) : (
              <>
                <div
                  className="w-full flex items-center justify-between text-[11.5px]"
                  style={{ color: "var(--dp-hud-muted)" }}
                >
                  <span className="truncate">
                    {localPrivacy
                      ? t.hud.focusCadence
                      : activeMode?.name ?? resolvedCopy.title}
                  </span>
                  <span
                    className="font-mono tabular-nums font-medium"
                    style={{ color: "var(--dp-accent)" }}
                  >
                    {t.hud.cycleProgress(
                      cycleIndex + 1,
                      activeMode?.cycles ?? 1
                    )}
                  </span>
                </div>

                <div
                  className="w-full rounded-[12px] py-1 border border-[var(--dp-border)]"
                  style={{ backgroundColor: "var(--dp-stage-bg)" }}
                >
                  <TrainingVisualStage
                    kind={task.kind}
                    cue={currentPhase?.cue ?? "focus"}
                    phaseProgress={phaseProgress}
                    privacyMode={localPrivacy}
                    modeId={activeMode?.id}
                    phaseIndex={phaseIndex}
                    locale={locale}
                    media={
                      currentPhase?.visual ?? activeMode?.coverVisual ?? null
                    }
                    paused={isPaused}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-baseline justify-center gap-2.5">
                    <span className="text-[16px] font-semibold">
                      {localPrivacy
                        ? currentPhase?.privacyLabel
                        : currentPhase?.label}
                    </span>
                    <span
                      className="text-[24px] font-mono tabular-nums font-semibold"
                      style={{ color: "var(--dp-accent)" }}
                    >
                      {phaseSecsLeft}s
                    </span>
                  </div>
                  <p
                    className="text-[12px] max-w-[320px] min-h-[30px]"
                    style={{ color: "var(--dp-hud-muted)" }}
                  >
                    {localPrivacy
                      ? currentPhase?.privacyHint
                      : currentPhase?.hint}
                  </p>
                </div>

                <div
                  className="w-full h-[4px] rounded-full overflow-hidden"
                  style={{ backgroundColor: "var(--dp-hud-subtle)" }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${phaseProgress * 100}%`,
                      backgroundColor: "var(--dp-accent)",
                    }}
                  />
                </div>

                <div className="w-full grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => setIsPaused((p) => !p)}
                    className="dp-btn-secondary py-2 text-[12px]"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        {t.common.resume}
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        {t.common.pause}
                      </>
                    )}
                  </button>
                  <button
                    onClick={() =>
                      submitPopupAction({
                        action: "complete",
                        trainedSeconds: Math.max(5, totalTrainedSecs),
                        modeName: activeMode?.name ?? null,
                      })
                    }
                    className="dp-btn-primary py-2 text-[12px]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t.common.done}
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
