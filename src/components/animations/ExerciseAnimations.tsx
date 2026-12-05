import React from "react";
import { PhaseCue, TaskKind } from "../../types";

interface AnimProps {
  kind: TaskKind;
  cue: PhaseCue;
  phaseProgress: number; // 0..1 within current phase
  privacyMode?: boolean;
  waterRatio?: number;
}

export const ExerciseVisual: React.FC<AnimProps> = ({
  kind,
  cue,
  phaseProgress,
  privacyMode = false,
  waterRatio = 0.5,
}) => {
  if (privacyMode) {
    return <PrivacyOrbSvg cue={cue} progress={phaseProgress} />;
  }

  switch (kind) {
    case "kegel":
      return <KegelMotionSvg cue={cue} progress={phaseProgress} />;
    case "calf_raise":
      return <CalfRaiseMotionSvg cue={cue} progress={phaseProgress} />;
    case "eye_rest":
      return <EyeRestMotionSvg cue={cue} progress={phaseProgress} />;
    case "standing":
      return <StandingNeckSvg cue={cue} progress={phaseProgress} />;
    case "hydration":
      return <HydrationCupSvg ratio={waterRatio} />;
    default:
      return <PrivacyOrbSvg cue={cue} progress={phaseProgress} />;
  }
};

/**
 * Discreet geometric mindfulness orb for open-office Privacy Skin (zero sensitive anatomy/labels).
 */
export const PrivacyOrbSvg: React.FC<{ cue: PhaseCue; progress: number }> = ({
  cue,
  progress,
}) => {
  const scale =
    cue === "contract"
      ? 1 - 0.28 * progress
      : cue === "hold"
        ? 0.72
        : cue === "relax"
          ? 0.72 + 0.28 * progress
          : 0.9;

  const ringColor =
    cue === "contract"
      ? "#10B981"
      : cue === "hold"
        ? "#0EA5E9"
        : "#8B5CF6";

  return (
    <div className="relative flex items-center justify-center w-36 h-36 mx-auto">
      <svg viewBox="0 0 160 160" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id="orbGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={ringColor} stopOpacity="0.45" />
            <stop offset="70%" stopColor={ringColor} stopOpacity="0.14" />
            <stop offset="100%" stopColor={ringColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx="80"
          cy="80"
          r="66"
          fill="none"
          stroke="currentColor"
          className="text-slate-400/20"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <g
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "80px 80px",
            transition: "transform 180ms linear",
          }}
        >
          <circle cx="80" cy="80" r="60" fill="url(#orbGrad)" />
          <circle
            cx="80"
            cy="80"
            r="44"
            fill="none"
            stroke={ringColor}
            strokeWidth="3"
            opacity="0.85"
          />
          <circle
            cx="80"
            cy="80"
            r="26"
            fill={ringColor}
            fillOpacity="0.22"
            stroke={ringColor}
            strokeWidth="2"
          />
        </g>
        <circle cx="80" cy="80" r="5" fill={ringColor} />
      </svg>
    </div>
  );
};

/**
 * Anatomical & clean vector diagram of pelvic floor hammock contraction (lift) vs relaxation.
 */
export const KegelMotionSvg: React.FC<{ cue: PhaseCue; progress: number }> = ({
  cue,
  progress,
}) => {
  // Lift amount: 0 = neutral relaxed (y=108), 1 = peak lifted contraction (y=74)
  const lift =
    cue === "contract"
      ? progress
      : cue === "hold"
        ? 1
        : cue === "relax"
          ? 1 - progress
          : 0.3;

  const ctrlY = 112 - lift * 36;
  const glowOpacity = 0.2 + lift * 0.55;
  const strokeColor =
    cue === "relax" ? "#38BDF8" : cue === "hold" ? "#10B981" : "#34D399";

  return (
    <div className="relative flex items-center justify-center w-44 h-36 mx-auto">
      <svg viewBox="0 0 200 150" className="w-full h-full">
        <defs>
          <linearGradient id="pfGlow" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.05" />
            <stop
              offset="100%"
              stopColor={strokeColor}
              stopOpacity={glowOpacity}
            />
          </linearGradient>
        </defs>

        {/* Subtle pelvic arch outline */}
        <path
          d="M 32 54 C 24 88, 44 122, 68 122 M 168 54 C 176 88, 156 122, 132 122"
          fill="none"
          stroke="currentColor"
          className="text-slate-400/35"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Baseline relaxed reference curve */}
        <path
          d="M 48 96 Q 100 116 152 96"
          fill="none"
          stroke="currentColor"
          className="text-slate-400/25"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Active Pelvic Floor Muscle Hammock */}
        <path
          d={`M 48 96 Q 100 ${ctrlY.toFixed(1)} 152 96 L 152 116 Q 100 124 48 116 Z`}
          fill="url(#pfGlow)"
        />
        <path
          d={`M 48 96 Q 100 ${ctrlY.toFixed(1)} 152 96`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Anchor nodes */}
        <circle cx="48" cy="96" r="4.5" fill={strokeColor} />
        <circle cx="152" cy="96" r="4.5" fill={strokeColor} />

        {/* Direction indicator arrow */}
        {cue === "contract" && (
          <g className="text-emerald-400" opacity="0.9">
            <path
              d="M 100 72 L 100 44 M 91 53 L 100 44 L 109 53"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
        {cue === "hold" && (
          <circle
            cx="100"
            cy={ctrlY + 14}
            r="6"
            fill="#10B981"
            className="animate-ping"
          />
        )}
        {cue === "relax" && (
          <g className="text-sky-400" opacity="0.85">
            <path
              d="M 100 56 L 100 82 M 92 74 L 100 82 L 108 74"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * Soleus / Calf Raise vector animation: ankle pivots on ball of foot, heel lifts & soleus lights up.
 */
export const CalfRaiseMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
}> = ({ cue, progress }) => {
  const lift =
    cue === "contract"
      ? progress
      : cue === "hold"
        ? 1
        : cue === "relax"
          ? 1 - progress
          : 0;

  const heelLiftDeg = -lift * 22; // pivot around forefoot (132, 122)
  const muscleColor = lift > 0.5 ? "#10B981" : "#38BDF8";

  return (
    <div className="relative flex items-center justify-center w-44 h-36 mx-auto">
      <svg viewBox="0 0 200 150" className="w-full h-full">
        {/* Floor line */}
        <line
          x1="36"
          y1="126"
          x2="168"
          y2="126"
          stroke="currentColor"
          className="text-slate-400/35"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Animated Lower Leg + Heel pivoting around ball of foot (132, 122) */}
        <g
          style={{
            transform: `rotate(${heelLiftDeg.toFixed(1)}deg)`,
            transformOrigin: "132px 122px",
            transition: "transform 140ms linear",
          }}
        >
          {/* Shin / Tibia line */}
          <path
            d="M 88 26 L 84 108"
            stroke="currentColor"
            className="text-slate-300"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Soleus / Calf muscle belly highlight */}
          <path
            d="M 84 36 C 62 54, 64 82, 82 102"
            fill="none"
            stroke={muscleColor}
            strokeWidth={7 + lift * 3}
            strokeLinecap="round"
            opacity={0.55 + lift * 0.45}
          />
          {/* Foot silhouette from heel (76,120) to ball (132,122) */}
          <path
            d="M 76 118 L 132 121"
            stroke={muscleColor}
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>

        {/* Forefoot / Toes planted firmly on floor */}
        <path
          d="M 130 121 L 154 122"
          stroke={muscleColor}
          strokeWidth="9"
          strokeLinecap="round"
        />

        {/* Heel height indicator */}
        <text
          x="42"
          y="78"
          className="fill-emerald-400 text-[11px] font-medium"
          opacity={lift > 0.2 ? 0.95 : 0.35}
        >
          {cue === "hold" ? "顶峰收紧" : cue === "contract" ? "抬起↑" : "慢落↓"}
        </text>
      </svg>
    </div>
  );
};

/**
 * 20-20-20 Eye Rest soothing horizon & orbital gaze animation.
 */
export const EyeRestMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
}> = ({ cue, progress }) => {
  const angle = progress * Math.PI * 2;
  const dotX = cue === "contract" ? 100 + Math.cos(angle) * 34 : 100;
  const dotY = cue === "contract" ? 74 + Math.sin(angle) * 18 : 66;

  return (
    <div className="relative flex items-center justify-center w-44 h-36 mx-auto">
      <svg viewBox="0 0 200 150" className="w-full h-full">
        {/* Soft eye contour */}
        <path
          d="M 34 75 Q 100 28 166 75 Q 100 122 34 75 Z"
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
          opacity={cue === "relax" ? 0.25 : 0.75}
        />
        {cue === "relax" ? (
          /* Closed resting eyelid curve */
          <path
            d="M 42 76 Q 100 98 158 76"
            fill="none"
            stroke="#34D399"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ) : (
          <>
            <circle
              cx={dotX}
              cy={dotY}
              r="16"
              fill="#10B981"
              fillOpacity="0.22"
              stroke="#34D399"
              strokeWidth="2"
            />
            <circle cx={dotX} cy={dotY} r="6" fill="#34D399" />
          </>
        )}
        <text
          x="100"
          y="136"
          textAnchor="middle"
          className="fill-emerald-400/80 text-[11px]"
        >
          6m+ 远景放松 · 听提示音即可回看
        </text>
      </svg>
    </div>
  );
};

/**
 * Posture / Chin-Tuck & Neck Stretch illustration.
 */
export const StandingNeckSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
}> = ({ cue, progress }) => {
  const tilt =
    cue === "hold" ? Math.sin(progress * Math.PI) * 14 : 0;
  const chinShift = cue === "contract" ? -progress * 6 : 0;

  return (
    <div className="relative flex items-center justify-center w-44 h-36 mx-auto">
      <svg viewBox="0 0 200 150" className="w-full h-full">
        {/* Vertical plumb line */}
        <line
          x1="100"
          y1="18"
          x2="100"
          y2="134"
          stroke="currentColor"
          className="text-emerald-400/30"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {/* Shoulders & Torso */}
        <path
          d="M 54 124 C 60 98, 140 98, 146 124"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Neck & Head */}
        <g
          style={{
            transform: `translateX(${chinShift}px) rotate(${tilt}deg)`,
            transformOrigin: "100px 96px",
            transition: "transform 180ms linear",
          }}
        >
          <line
            x1="100"
            y1="96"
            x2="100"
            y2="68"
            stroke="#34D399"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle
            cx="100"
            cy="48"
            r="19"
            fill="#10B981"
            fillOpacity="0.2"
            stroke="#34D399"
            strokeWidth="3.5"
          />
        </g>
      </svg>
    </div>
  );
};

/**
 * Hydration glass progress illustration.
 */
export const HydrationCupSvg: React.FC<{ ratio: number }> = ({ ratio }) => {
  const clamped = Math.min(1, Math.max(0.08, ratio));
  const waterTop = 114 - clamped * 68;

  return (
    <div className="relative flex items-center justify-center w-32 h-28 mx-auto">
      <svg viewBox="0 0 140 130" className="w-full h-full">
        <defs>
          <clipPath id="cupClip">
            <polygon points="40,32 100,32 91,114 49,114" />
          </clipPath>
        </defs>
        <g clipPath="url(#cupClip)">
          <rect
            x="36"
            y={waterTop}
            width="68"
            height="90"
            fill="#0EA5E9"
            fillOpacity="0.45"
          />
        </g>
        <polygon
          points="40,32 100,32 91,114 49,114"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
