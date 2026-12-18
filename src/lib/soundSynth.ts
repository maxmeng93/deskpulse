import { AppLocale, PhaseCue } from "../types";
import { api, isTauriRuntime } from "./ipc";

export function getSoundPresets(locale: AppLocale = "zh-CN"): {
  id: SoundPreset;
  name: string;
}[] {
  switch (locale) {
    case "zh-TW":
      return [
        { id: "drop", name: "清脆水滴" },
        { id: "bowl", name: "頌缽泛音" },
        { id: "woodblock", name: "木魚節拍" },
        { id: "chime", name: "晨露風鈴" },
        { id: "mute", name: "靜音" },
      ];
    case "en":
      return [
        { id: "drop", name: "Water Drop" },
        { id: "bowl", name: "Singing Bowl" },
        { id: "woodblock", name: "Woodblock" },
        { id: "chime", name: "Wind Chime" },
        { id: "mute", name: "Silent" },
      ];
    case "ja":
      return [
        { id: "drop", name: "水滴" },
        { id: "bowl", name: "シンギングボウル" },
        { id: "woodblock", name: "ウッドブロック" },
        { id: "chime", name: "風鈴チャイム" },
        { id: "mute", name: "ミュート" },
      ];
    case "ko":
      return [
        { id: "drop", name: "물방울" },
        { id: "bowl", name: "싱잉볼" },
        { id: "woodblock", name: "우드블록" },
        { id: "chime", name: "풍경 차임" },
        { id: "mute", name: "무음" },
      ];
    case "ru":
      return [
        { id: "drop", name: "Капля воды" },
        { id: "bowl", name: "Поющая чаша" },
        { id: "woodblock", name: "Деревянный блок" },
        { id: "chime", name: "Колокольчик" },
        { id: "mute", name: "Без звука" },
      ];
    default:
      return [
        { id: "drop", name: "清脆水滴" },
        { id: "bowl", name: "颂钵泛音" },
        { id: "woodblock", name: "木鱼节拍" },
        { id: "chime", name: "晨露风铃" },
        { id: "mute", name: "静音" },
      ];
  }
}

let sharedCtx: AudioContext | null = null;

function getOrCreateAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      sharedCtx = new Ctor();
    }
  }
  return sharedCtx;
}

/**
 * Synchronously resumes WebAudio inside a user gesture handler before any async `await`
 * (used as browser preview fallback; Tauri desktop uses native OS audio via `play_synth_audio`).
 */
export function unlockWebAudioOnGesture(): void {
  if (isTauriRuntime()) return;
  const ctx = getOrCreateAudioCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

function withRunningAudioCtx(schedule: (ctx: AudioContext) => void): void {
  const ctx = getOrCreateAudioCtx();
  if (!ctx) return;
  if (ctx.state === "running") {
    schedule(ctx);
    return;
  }
  ctx
    .resume()
    .then(() => {
      if (ctx.state === "running") {
        schedule(ctx);
      }
    })
    .catch(() => {});
}

export type SoundPreset = "bowl" | "drop" | "woodblock" | "chime" | "mute";

export const SOUND_PRESETS: {
  id: SoundPreset;
  name: string;
  desc: string;
}[] = [
  { id: "drop", name: "清脆水滴", desc: "轻盈自然，适合喝水与护眼轻提醒" },
  { id: "bowl", name: "颂钵余韵", desc: "温润低频泛音，不惊扰心流" },
  { id: "woodblock", name: "禅意木鱼", desc: "适合提踵节拍与久坐起身提醒" },
  { id: "chime", name: "晨露风铃", desc: "双音和弦，适合专项训练开启" },
  { id: "mute", name: "静默无声", desc: "仅视觉卡片提醒，零声音输出" },
];

export function playNotificationSound(preset: SoundPreset, volume = 0.7): void {
  if (preset === "mute" || volume <= 0.01) return;
  if (isTauriRuntime()) {
    api.playSynthAudio("preset", preset, volume).catch(() => {});
    return;
  }

  withRunningAudioCtx((ctx) => {
    const now = ctx.currentTime;
    const gainScale = Math.min(1, Math.max(0.05, volume));

    if (preset === "drop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26 * gainScale, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
      return;
    }

    if (preset === "bowl") {
      [220, 440, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        const amp = (0.22 / (idx + 1)) * gainScale;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4 - idx * 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.45);
      });
      return;
    }

    if (preset === "woodblock") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(490, now + 0.065);
      gain.gain.setValueAtTime(0.32 * gainScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    if (preset === "chime") {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18 * gainScale, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    }
  });
}

/**
 * Gentle eyes-free guidance cue so users can follow Kegel, Calf Raises, or 20s Eye Rest
 * without staring at the screen.
 */
export function playPhaseCue(
  cue: PhaseCue | "complete",
  volume = 0.65
): void {
  if (volume <= 0.01) return;
  if (isTauriRuntime()) {
    api.playSynthAudio("cue", cue, volume).catch(() => {});
    return;
  }

  withRunningAudioCtx((ctx) => {
    const now = ctx.currentTime;
    const v = Math.min(1, Math.max(0.05, volume)) * 0.16;

    if (cue === "complete") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.08;
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(v, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.7);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";

    if (cue === "contract") {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.16);
    } else if (cue === "hold") {
      osc.frequency.setValueAtTime(659.25, now);
    } else if (cue === "relax") {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(392.0, now + 0.18);
    } else {
      osc.frequency.setValueAtTime(493.88, now);
    }

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  });
}
