import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { ActivePopupPayload, AppLocale } from "../../types";
import { api } from "../../lib/ipc";
import {
  getDict,
  normalizeLocale,
  resolveTaskCopy,
} from "../../i18n";
import { ExerciseVisual } from "../../components/animations/ExerciseAnimations";
import { playNotificationSound, playPhaseCue } from "../../lib/soundSynth";
import { BrandGlyph } from "../../components/icons/DeskPulseIcons";

export const BreakOverlayApp: React.FC = () => {
  const [payload, setPayload] = useState<ActivePopupPayload | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const submittedSessionRef = useRef<string | null>(null);

  const submitOverlayAction = (params: {
    action: "complete" | "snooze" | "skip";
    snoozeMinutes?: number;
    trainedSeconds?: number;
  }) => {
    if (!payload) return;
    const sid = payload.session_id ?? `${payload.task.id}@${payload.triggered_at}`;
    if (submittedSessionRef.current === sid) return;
    submittedSessionRef.current = sid;
    api.completePopupAction({
      sessionId: payload.session_id ?? null,
      taskId: payload.task.id,
      ...params,
    });
  };

  useEffect(() => {
    api.getActivePopup().then((p) => {
      if (p) {
        submittedSessionRef.current = null;
        setPayload(p);
        playNotificationSound("bowl", 0.65);
      }
    });
  }, []);

  useEffect(() => {
    if (!payload) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          playPhaseCue("complete", 0.7);
          submitOverlayAction({
            action: "complete",
            trainedSeconds: 20,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [payload]);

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

  if (!payload) return null;

  const locale: AppLocale = normalizeLocale(payload.language);
  const t = getDict(locale);
  const copy = resolveTaskCopy(payload.task, locale);

  return (
    <div
      className="w-screen h-screen bg-[#F5F5F2]/95 backdrop-blur-2xl flex flex-col items-center justify-center text-[var(--dp-ink)] select-none p-8"
      data-theme="light"
      lang={locale}
    >
      <div className="max-w-md w-full text-center space-y-6">
        <span className="dp-badge dp-badge-accent px-3 py-1 text-[12px]">
          <BrandGlyph size={14} />
          <span>{t.overlay.badge}</span>
        </span>

        <div
          className="rounded-[14px] p-4 border border-[var(--dp-border)] mx-auto max-w-[340px]"
          style={{ backgroundColor: "var(--dp-stage-bg)" }}
        >
          <ExerciseVisual
            kind={payload.task.kind}
            cue="focus"
            phaseProgress={(20 - secondsLeft) / 20}
            privacyMode={payload.privacy_mode}
            locale={locale}
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">
            {payload.privacy_mode ? t.overlay.privacyTitle : copy.title}
          </h1>
          <p className="text-[13.5px] text-[var(--dp-ink-secondary)] leading-relaxed">
            {payload.privacy_mode ? t.hud.privacyFallbackSub : copy.subtitle}
          </p>
        </div>

        <div
          className="text-[52px] font-normal tracking-[-0.03em] tabular-nums"
          style={{ color: "var(--dp-accent)" }}
        >
          {secondsLeft}s
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            onClick={() =>
              submitOverlayAction({
                action: "complete",
                trainedSeconds: 20 - secondsLeft,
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
