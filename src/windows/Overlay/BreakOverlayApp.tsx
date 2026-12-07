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

  useEffect(() => {
    api.getActivePopup().then((p) => {
      if (p) {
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
          api.completePopupAction({
            taskId: payload.task.id,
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
        api.completePopupAction({
          taskId: payload.task.id,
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
      className="w-screen h-screen bg-[#111212]/92 backdrop-blur-2xl flex flex-col items-center justify-center text-[#F2F4F3] select-none p-8"
      data-theme="dark"
      lang={locale}
    >
      <div className="max-w-md w-full text-center space-y-6">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[7px] bg-white/6 border border-white/10 text-[#9BA29E] text-[12px]">
          <BrandGlyph size={14} />
          <span>{t.overlay.badge}</span>
        </span>

        <ExerciseVisual
          kind={payload.task.kind}
          cue="focus"
          phaseProgress={(20 - secondsLeft) / 20}
          privacyMode={payload.privacy_mode}
          renderStyle={payload.animation_style === "gif" ? "gif" : "svg"}
          locale={locale}
        />

        <div className="space-y-1.5">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">
            {payload.privacy_mode ? t.overlay.privacyTitle : copy.title}
          </h1>
          <p className="text-[13.5px] text-[#9BA29E] leading-relaxed">
            {payload.privacy_mode ? t.hud.privacyFallbackSub : copy.subtitle}
          </p>
        </div>

        <div className="text-[52px] font-normal tracking-[-0.03em] tabular-nums text-[#58C4A3]">
          {secondsLeft}s
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            onClick={() =>
              api.completePopupAction({
                taskId: payload.task.id,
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
              api.completePopupAction({
                taskId: payload.task.id,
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
            className="relative overflow-hidden px-4 py-2.5 rounded-[8px] bg-white/6 text-[#9BA29E] hover:text-white text-[12px] transition cursor-pointer"
          >
            <span
              className="absolute inset-y-0 left-0 bg-[#E27878]/30 transition-all"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative">{t.overlay.holdToSkip}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
