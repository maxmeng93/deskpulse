import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { Check } from "lucide-react";
import { ActivePopupPayload, AppLocale, GuidedPhaseSpec } from "../../types";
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
import { TrainingVisualStage } from "../../components/animations/TrainingVisualStage";
import { playNotificationSound, playPhaseCue, SoundPreset } from "../../lib/soundSynth";
import { BrandGlyph } from "../../components/icons/DeskPulseIcons";

const DEFAULT_OVERLAY_BREAK_MS = 20_000;

interface DerivedTimingState {
  cycleIndex: number;
  totalCycles: number;
  phaseIndex: number;
  currentPhase: GuidedPhaseSpec | null;
  phaseProgress: number;
  phaseSecsLeft: number;
  totalSecsLeft: number;
  overallProgress: number;
}

export const BreakOverlayApp: React.FC = () => {
  const [payload, setPayload] = useState<ActivePopupPayload | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const activeSessionRef = useRef<string | null>(null);
  const submittedSessionRef = useRef<string | null>(null);
  const playedArrivalSessionRef = useRef<string | null>(null);
  const lastCueKeyRef = useRef<string>("0:0");

  const locale: AppLocale = normalizeLocale(payload?.language);

  const { activeMode, displayMedia } = useMemo(() => {
    if (!payload) {
      return { activeMode: null, displayMedia: [] };
    }
    const resolved = resolveTaskTraining({
      task: payload.task,
      locale,
    });
    return {
      activeMode: resolved.activeMode,
      displayMedia: resolved.displayMedia,
    };
  }, [payload, locale]);

  const { totalDurationMs, cycleDurationMs, totalCycles } = useMemo(() => {
    if (activeMode && activeMode.phases.length > 0) {
      const cycles = Math.max(1, activeMode.cycles || 1);
      const oneCycleMs = activeMode.phases.reduce(
        (acc, p) => acc + Math.max(1, p.durationSecs) * 1000,
        0
      );
      return {
        totalCycles: cycles,
        cycleDurationMs: oneCycleMs,
        totalDurationMs: cycles * oneCycleMs,
      };
    }
    return {
      totalCycles: 1,
      cycleDurationMs: DEFAULT_OVERLAY_BREAK_MS,
      totalDurationMs: DEFAULT_OVERLAY_BREAK_MS,
    };
  }, [activeMode]);

  const latestRef = useRef({ payload, activeMode });
  latestRef.current = { payload, activeMode };

  const submitOverlayAction = useCallback(
    (params: {
      action: "complete" | "snooze" | "skip";
      snoozeMinutes?: number;
      trainedSeconds?: number;
      modeName?: string | null;
    }) => {
      const curPayload = latestRef.current.payload;
      if (!curPayload) return;
      const sid = resolvePopupSessionKey(curPayload);
      if (submittedSessionRef.current === sid) return;
      submittedSessionRef.current = sid;
      activeSessionRef.current = null;
      api.completePopupAction({
        sessionId: curPayload.session_id ?? null,
        taskId: curPayload.task.id,
        ...params,
      });
    },
    []
  );

  const loadOverlayPopup = useCallback(async () => {
    const retryDelaysMs = [0, 120, 300];
    let p: ActivePopupPayload | null = null;
    let succeeded = false;
    for (let i = 0; i < retryDelaysMs.length; i++) {
      if (retryDelaysMs[i] > 0) {
        await new Promise((r) => setTimeout(r, retryDelaysMs[i]));
      }
      try {
        p = await api.getActivePopup();
        succeeded = true;
        break;
      } catch (err) {
        if (i === retryDelaysMs.length - 1) {
          console.error("Failed to fetch overlay popup:", err);
        }
      }
    }
    if (!succeeded) {
      return;
    }

    const decision = decidePopupFetchDisposition({
      incoming: p,
      activeSessionKey: activeSessionRef.current,
      submittedSessionKey: submittedSessionRef.current,
    });

    if (decision.kind === "clear") {
      activeSessionRef.current = null;
      setPayload(null);
      return;
    }
    if (
      decision.kind === "ignore_submitted" ||
      decision.kind === "preserve_active"
    ) {
      return;
    }

    const nextPayload = decision.payload;
    const sid = decision.sessionKey;
    activeSessionRef.current = sid;
    submittedSessionRef.current = null;
    lastCueKeyRef.current = "0:0";
    setElapsedMs(0);
    setHoldProgress(0);
    setPayload(nextPayload);
    if (!isTauriRuntime() && playedArrivalSessionRef.current !== sid) {
      playedArrivalSessionRef.current = sid;
      if (
        (nextPayload.sound_enabled ?? true) &&
        nextPayload.task.sound !== "mute"
      ) {
        playNotificationSound(
          (nextPayload.task.sound as SoundPreset) || "bowl",
          Math.max(0.05, nextPayload.sound_volume ?? 0.65)
        );
      }
    }
  }, []);

  useEffect(() => {
    loadOverlayPopup();
    const unlisten = listen("hud-payload-updated", () => {
      loadOverlayPopup();
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        loadOverlayPopup();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unlisten.then((fn) => fn());
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadOverlayPopup]);

  useEffect(() => {
    if (payload) return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      loadOverlayPopup();
      if (attempts >= 10) {
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [payload, loadOverlayPopup]);

  useEffect(() => {
    if (!payload) return;
    setElapsedMs(0);
    lastCueKeyRef.current = "0:0";

    let rafId = 0;
    let finished = false;
    let lastTs = performance.now();
    let accMs = 0;

    const advance = (now: number) => {
      if (finished) return;
      const dt = Math.min(1500, Math.max(0, now - lastTs));
      if (dt <= 0) return;
      lastTs = now;
      accMs += dt;
      if (accMs >= totalDurationMs) {
        finished = true;
        setElapsedMs(totalDurationMs);
        const cur = latestRef.current.payload;
        if (cur && (cur.sound_enabled ?? true)) {
          playPhaseCue("complete", Math.max(0.05, cur.sound_volume ?? 0.7));
        }
        submitOverlayAction({
          action: "complete",
          trainedSeconds: Math.max(1, Math.round(totalDurationMs / 1000)),
          modeName: latestRef.current.activeMode?.name ?? null,
        });
        return;
      }
      setElapsedMs(accMs);
    };

    const tick = (now: number) => {
      advance(now);
      if (!finished) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const backupTimer = window.setInterval(() => {
      advance(performance.now());
    }, 200);

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.clearInterval(backupTimer);
    };
  }, [payload?.session_id, payload?.task.id, totalDurationMs, submitOverlayAction]);

  const timing: DerivedTimingState = useMemo(() => {
    const clampedElapsed = Math.max(0, Math.min(totalDurationMs, elapsedMs));
    const totalSecsLeft = Math.max(
      0,
      Math.ceil((totalDurationMs - clampedElapsed) / 1000)
    );
    const overallProgress =
      totalDurationMs > 0 ? clampedElapsed / totalDurationMs : 0;

    if (!activeMode || activeMode.phases.length === 0) {
      return {
        cycleIndex: 0,
        totalCycles: 1,
        phaseIndex: 0,
        currentPhase: null,
        phaseProgress: overallProgress,
        phaseSecsLeft: totalSecsLeft,
        totalSecsLeft,
        overallProgress,
      };
    }

    const rawCycleIdx =
      cycleDurationMs > 0 ? Math.floor(clampedElapsed / cycleDurationMs) : 0;
    const cycleIndex = Math.min(totalCycles - 1, rawCycleIdx);
    const withinCycleMs =
      clampedElapsed >= totalDurationMs
        ? cycleDurationMs
        : clampedElapsed - cycleIndex * cycleDurationMs;

    let cursorMs = 0;
    let resolvedIdx = activeMode.phases.length - 1;
    let phaseElapsed = 0;
    let resolvedPhase = activeMode.phases[resolvedIdx];

    for (let i = 0; i < activeMode.phases.length; i += 1) {
      const p = activeMode.phases[i];
      const durMs = Math.max(1, p.durationSecs) * 1000;
      if (withinCycleMs < cursorMs + durMs || i === activeMode.phases.length - 1) {
        resolvedIdx = i;
        resolvedPhase = p;
        phaseElapsed = Math.min(durMs, Math.max(0, withinCycleMs - cursorMs));
        break;
      }
      cursorMs += durMs;
    }

    const phaseDurMs = Math.max(1, resolvedPhase.durationSecs) * 1000;
    const phaseProgress = Math.min(1, phaseElapsed / phaseDurMs);
    const phaseSecsLeft =
      clampedElapsed >= totalDurationMs
        ? 0
        : Math.max(1, Math.ceil((phaseDurMs - phaseElapsed) / 1000));

    return {
      cycleIndex,
      totalCycles,
      phaseIndex: resolvedIdx,
      currentPhase: resolvedPhase,
      phaseProgress,
      phaseSecsLeft,
      totalSecsLeft,
      overallProgress,
    };
  }, [activeMode, cycleDurationMs, elapsedMs, totalCycles, totalDurationMs]);

  useEffect(() => {
    if (!payload || !activeMode || elapsedMs >= totalDurationMs) return;
    const key = `${timing.cycleIndex}:${timing.phaseIndex}`;
    if (lastCueKeyRef.current !== key) {
      lastCueKeyRef.current = key;
      const cue = timing.currentPhase?.cue ?? "focus";
      if (payload.sound_enabled ?? true) {
        playPhaseCue(cue, Math.max(0.05, payload.sound_volume ?? 0.7));
      }
    }
  }, [
    payload,
    activeMode,
    elapsedMs,
    totalDurationMs,
    timing.cycleIndex,
    timing.phaseIndex,
    timing.currentPhase,
  ]);

  const startEmergencyHold = () => {
    if (!payload) return;
    const start = Date.now();
    holdTimer.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / 1200) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        if (holdTimer.current) window.clearInterval(holdTimer.current);
        submitOverlayAction({
          action: "skip",
        });
      }
    }, 40);
  };

  const stopEmergencyHold = () => {
    if (holdTimer.current) window.clearInterval(holdTimer.current);
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (holdTimer.current) window.clearInterval(holdTimer.current);
    };
  }, []);

  if (!payload) return null;

  const t = getDict(locale);
  const copy = resolveTaskCopy(payload.task, locale);
  const hasMultiStepOrCycle =
    Boolean(activeMode) &&
    ((activeMode?.phases.length ?? 0) > 1 || timing.totalCycles > 1);
  const phaseVisual =
    timing.currentPhase?.visual ?? activeMode?.coverVisual ?? null;

  const activeStepTitle = timing.currentPhase
    ? payload.privacy_mode
      ? timing.currentPhase.privacyLabel
      : timing.currentPhase.label
    : null;
  const activeStepHint = timing.currentPhase
    ? payload.privacy_mode
      ? timing.currentPhase.privacyHint
      : timing.currentPhase.hint
    : payload.privacy_mode
      ? t.hud.privacyFallbackSub
      : copy.subtitle;

  return (
    <div
      className="w-screen h-screen bg-[#F5F5F2]/95 backdrop-blur-2xl flex flex-col items-center justify-center text-[var(--dp-ink)] select-none p-8"
      data-theme="light"
      lang={locale}
    >
      <div className="max-w-md w-full text-center space-y-5">
        <div className="inline-flex items-center gap-2">
          <span className="dp-badge dp-badge-accent px-3 py-1 text-[12px]">
            <BrandGlyph size={14} />
            <span>{t.overlay.badge}</span>
          </span>
          {hasMultiStepOrCycle && (
            <span className="dp-badge px-2.5 py-1 text-[11.5px] font-mono tabular-nums">
              {t.hud.cycleProgress(timing.cycleIndex + 1, timing.totalCycles)}
            </span>
          )}
          {payload.goal_progress_current !== undefined &&
            payload.goal_progress_current !== null && (
              <span className="dp-badge px-2.5 py-1 text-[11.5px] font-mono tabular-nums">
                {payload.goal_progress_target
                  ? `${payload.goal_progress_current} / ${payload.goal_progress_target} ${
                      payload.goal_progress_unit ?? ""
                    }`
                  : t.hud.pacedUnlimitedProgress(payload.goal_progress_current)}
              </span>
            )}
        </div>

        <div
          className="rounded-[14px] p-4 border border-[var(--dp-border)] mx-auto max-w-[360px]"
          style={{ backgroundColor: "var(--dp-stage-bg)" }}
        >
          <TrainingVisualStage
            kind={payload.task.kind}
            cue={timing.currentPhase?.cue ?? "focus"}
            phaseProgress={timing.phaseProgress}
            privacyMode={payload.privacy_mode}
            modeId={activeMode?.id}
            phaseIndex={timing.phaseIndex}
            locale={locale}
            media={phaseVisual}
            mediaGallery={displayMedia}
            maxHeightClass="h-[220px]"
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
            {payload.privacy_mode ? t.overlay.privacyTitle : copy.title}
          </h1>
          {activeStepTitle && activeStepTitle !== copy.title && (
            <div
              className="text-[14px] font-semibold"
              style={{ color: "var(--dp-accent)" }}
            >
              {activeStepTitle}
            </div>
          )}
          <p className="text-[13.5px] text-[var(--dp-ink-secondary)] leading-relaxed">
            {activeStepHint}
          </p>
        </div>

        <div className="space-y-2">
          <div
            className="text-[50px] leading-none font-normal tracking-[-0.03em] tabular-nums"
            style={{ color: "var(--dp-accent)" }}
          >
            {timing.phaseSecsLeft}s
          </div>
          {hasMultiStepOrCycle && (
            <div className="max-w-[240px] mx-auto space-y-1.5">
              <div className="h-[4px] rounded-full bg-[var(--dp-border)] overflow-hidden">
                <div
                  className="h-full transition-none"
                  style={{
                    width: `${Math.min(100, timing.overallProgress * 100)}%`,
                    backgroundColor: "var(--dp-accent)",
                  }}
                />
              </div>
              <div className="text-[11.5px] font-mono tabular-nums text-[var(--dp-ink-muted)]">
                {timing.totalSecsLeft}s
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            onClick={() =>
              submitOverlayAction({
                action: "complete",
                trainedSeconds: Math.max(1, Math.round(elapsedMs / 1000)),
                modeName: activeMode?.name ?? null,
              })
            }
            className="dp-btn-primary px-5 py-2.5 text-[13px]"
          >
            <Check className="w-4 h-4" />
            {t.overlay.completeBtn}
          </button>

          <button
            onClick={() =>
              submitOverlayAction({
                action: "snooze",
                snoozeMinutes: 5,
              })
            }
            className="dp-btn-secondary px-4 py-2.5 text-[13px]"
          >
            {t.overlay.snooze5m}
          </button>

          <button
            onMouseDown={startEmergencyHold}
            onMouseUp={stopEmergencyHold}
            onMouseLeave={stopEmergencyHold}
            className="relative overflow-hidden dp-btn-secondary px-4 py-2.5 text-[12px] text-[var(--dp-ink-secondary)]"
          >
            <span
              className="absolute inset-y-0 left-0 bg-[#B43E3E]/18 transition-all"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative">{t.overlay.holdToSkip}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
