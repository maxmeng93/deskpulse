import React, { useEffect, useRef, useState } from "react";
import { Check, Clock } from "lucide-react";
import { ActivePopupPayload } from "../../types";
import { api } from "../../lib/ipc";
import { ExerciseVisual } from "../../components/animations/ExerciseAnimations";
import { playNotificationSound, playPhaseCue } from "../../lib/soundSynth";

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
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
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
    return () => window.clearInterval(t);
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

  return (
    <div className="w-screen h-screen bg-slate-950/88 backdrop-blur-2xl flex flex-col items-center justify-center text-white select-none p-8">
      <div className="max-w-md w-full text-center space-y-6">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-xs">
          沉浸护眼与微休息模式
        </span>

        <ExerciseVisual
          kind={payload.task.kind}
          cue="focus"
          phaseProgress={(20 - secondsLeft) / 20}
          privacyMode={payload.privacy_mode}
          renderStyle={payload.animation_style === "gif" ? "gif" : "svg"}
        />

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {payload.privacy_mode ? "片刻静息放松" : payload.task.title}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {payload.task.subtitle}
          </p>
        </div>

        <div className="text-5xl font-mono font-bold text-emerald-400">
          {secondsLeft}s
        </div>

        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            onClick={() =>
              api.completePopupAction({
                taskId: payload.task.id,
                action: "complete",
                trainedSeconds: 20 - secondsLeft,
              })
            }
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
          >
            <Check className="w-4 h-4" /> 已休息完成
          </button>

          <button
            onClick={() =>
              api.completePopupAction({
                taskId: payload.task.id,
                action: "snooze",
                snoozeMinutes: 5,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-sm transition cursor-pointer"
          >
            <Clock className="w-4 h-4" /> 推迟 5 分钟
          </button>

          <button
            onMouseDown={startEmergencyHold}
            onMouseUp={stopEmergencyHold}
            onMouseLeave={stopEmergencyHold}
            className="relative overflow-hidden px-4 py-2.5 rounded-xl bg-white/6 text-slate-400 hover:text-slate-200 text-xs transition cursor-pointer"
          >
            <span
              className="absolute inset-y-0 left-0 bg-rose-500/30 transition-all"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative">长按 1.2s 紧急跳过</span>
          </button>
        </div>
      </div>
    </div>
  );
};
