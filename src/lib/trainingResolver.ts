import {
  AppLocale,
  ExerciseGuideInfo,
  GuidedPhaseSpec,
  MediaAsset,
  PhaseCue,
  ReminderTask,
  TaskKind,
  WorkoutModeSpec,
} from "../types";
import { getExerciseGuides, resolveWorkoutMode } from "./builtinTemplates";

const VALID_CUES: PhaseCue[] = ["contract", "hold", "relax", "focus"];

function normalizePhaseCue(raw?: string | null): PhaseCue {
  if (raw && (VALID_CUES as string[]).includes(raw)) {
    return raw as PhaseCue;
  }
  return "focus";
}

/**
 * Resolves a built-in exercise guide, propagating any bundled mode-level `coverVisual`
 * to phases that do not specify their own dedicated `visual` (falling back to 60fps vector SVG).
 */
export function resolveBuiltinExerciseGuide(
  kind: TaskKind,
  locale: AppLocale
): ExerciseGuideInfo | null {
  const base = getExerciseGuides(locale)[kind];
  if (!base) return null;

  const modes: WorkoutModeSpec[] = base.modes.map((m) => ({
    ...m,
    phases: m.phases.map((p) => ({
      ...p,
      visual: p.visual ?? m.coverVisual ?? null,
    })),
  }));

  return {
    ...base,
    modes,
  };
}

export interface ResolvedTaskTraining {
  guide: ExerciseGuideInfo | null;
  activeMode: WorkoutModeSpec | null;
  /** Media gallery attached to custom reminders (or bundled cover visual) */
  displayMedia: MediaAsset[];
}

/**
 * Unified training & media resolver for ANY `ReminderTask`:
 * - Built-in modules use packaged vector SVGs (or packaged `bundled_asset` media if attached);
 * - User custom reminders render user-uploaded media and user-entered text verbatim
 *   (no i18n translation layer applied to user-authored text).
 */
export function resolveTaskTraining(params: {
  task: ReminderTask;
  modeOverride?: string | null;
  locale: AppLocale;
}): ResolvedTaskTraining {
  const { task, modeOverride, locale } = params;
  const privacyCadenceLabel =
    locale === "en"
      ? "Steady Cadence"
      : locale === "ja"
        ? "一定リズム"
        : locale === "ko"
          ? "일정 리듬"
          : locale === "ru"
            ? "Ровный ритм"
            : "节律保持";
  const privacyCadenceHint =
    locale === "en"
      ? "Follow the orb cadence and breathe steadily"
      : locale === "ja"
        ? "光のリングに合わせてゆったり呼吸しましょう"
        : locale === "ko"
          ? "오브의 리듬에 맞춰 편안하게 호흡하세요"
          : locale === "ru"
            ? "Дышите ровно в ритме световой сферы"
            : "跟随光圈节律平稳呼吸";
  const guidedBadgeLabel =
    locale === "en"
      ? "Guided"
      : locale === "ja"
        ? "ガイド"
        : locale === "ko"
          ? "가이드"
          : locale === "ru"
            ? "Гид"
            : "跟练";
  const privacyFocusTitle =
    locale === "en"
      ? "Focus Reset"
      : locale === "ja"
        ? "静かなリセット"
        : locale === "ko"
          ? "조용한 리셋"
          : locale === "ru"
            ? "Тихая пауза"
            : "轻刻节律";

  // 1. User Custom Reminder (user text is preserved verbatim regardless of language)
  if (!task.builtin && task.custom_training) {
    const ct = task.custom_training;
    const assets = ct.media_assets ?? [];
    const primaryAsset = assets[0] ?? null;

    if (ct.mode === "guided" && ct.phases && ct.phases.length > 0) {
      const cycles = Math.max(1, ct.cycles || 1);
      const phases: GuidedPhaseSpec[] = ct.phases.map((p, idx) => {
        const boundVisual =
          (p.media_id ? assets.find((a) => a.id === p.media_id) : null) ??
          primaryAsset;
        const label = p.label.trim() || `#${idx + 1}`;
        return {
          label,
          privacyLabel: privacyCadenceLabel,
          hint: p.hint.trim() || task.subtitle,
          privacyHint: privacyCadenceHint,
          durationSecs: Math.max(1, p.duration_secs || 15),
          cue: normalizePhaseCue(p.cue),
          visual: boundVisual,
        };
      });

      const summaryParts = phases
        .slice(0, 3)
        .map((p) => `${p.label} ${p.durationSecs}s`)
        .join(" · ");
      const summary = `${summaryParts}${phases.length > 3 ? " …" : ""} × ${cycles}`;

      const customMode: WorkoutModeSpec = {
        id: "custom-guided",
        name: task.title,
        badge: guidedBadgeLabel,
        summary,
        cycles,
        phases,
        coverVisual: primaryAsset,
      };

      const stepLines = phases.map((p) =>
        p.hint
          ? `${p.label} (${p.durationSecs}s) · ${p.hint}`
          : `${p.label} (${p.durationSecs}s)`
      );

      const customGuide: ExerciseGuideInfo = {
        kind: "custom",
        name: task.title,
        privacyTitle: privacyFocusTitle,
        tagline: task.subtitle,
        whyItMatters: "",
        howToSteps: stepLines,
        cautions: [],
        modes: [customMode],
      };

      return {
        guide: customGuide,
        activeMode: customMode,
        displayMedia: assets,
      };
    }

    return {
      guide: null,
      activeMode: null,
      displayMedia: assets,
    };
  }

  // 2. Built-in Wellness Module (or Scenario Preset referencing a built-in TaskKind)
  const guide = resolveBuiltinExerciseGuide(task.kind, locale);
  if (!guide) {
    return { guide: null, activeMode: null, displayMedia: [] };
  }

  const baseMode = resolveWorkoutMode(
    task.kind,
    modeOverride ?? task.selected_mode_id,
    task.custom_workout,
    locale
  );
  if (!baseMode) {
    return { guide, activeMode: null, displayMedia: [] };
  }

  const activeMode: WorkoutModeSpec = {
    ...baseMode,
    phases: baseMode.phases.map((p) => ({
      ...p,
      visual: p.visual ?? baseMode.coverVisual ?? null,
    })),
  };

  return {
    guide,
    activeMode,
    displayMedia: activeMode.coverVisual ? [activeMode.coverVisual] : [],
  };
}
