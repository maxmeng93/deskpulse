import React, { useId } from "react";
import { AppLocale, PhaseCue, TaskKind } from "../../types";
import {
  BreathingSighSvg,
  CervicalMotionSvg,
  MicroCheckSvg,
  StandingLumbarSvg,
  UpperBackSvg,
  WristMotionSvg,
} from "./ExtendedExerciseAnimations";
import {
  AnklePumpSvg,
  ChairSquatSvg,
  HipFlexorSvg,
  ThoracicRotationSvg,
} from "./SedentarySnackAnimations";

export interface AnimProps {
  kind: TaskKind;
  cue: PhaseCue;
  phaseProgress: number; // 0..1 within current phase (60fps)
  privacyMode?: boolean;
  waterRatio?: number;
  modeId?: string | null;
  phaseIndex?: number;
  compact?: boolean;
  locale?: AppLocale;
}

/** Smooth cubic ease-in-out for natural human movement instead of robotic linear motion */
function smoothStep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** Ease-out cubic for crisp concentric lift */
function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

/** 2-bone analytical inverse kinematics (solves exact Knee position from Hip & Ankle) */
function solveTwoBoneIK(
  hx: number,
  hy: number,
  ax: number,
  ay: number,
  l1: number,
  l2: number,
  bendSign: 1 | -1 = 1
): { kx: number; ky: number } {
  const dx = ax - hx;
  const dy = ay - hy;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(l1 + l2 - 0.5, Math.max(Math.abs(l1 - l2) + 0.5, rawDist));
  const ux = dx / rawDist;
  const uy = dy / rawDist;
  // Normal vector: bendSign = 1 bends counter-clockwise (up-right for seated thigh/shin)
  const nx = bendSign * uy;
  const ny = -bendSign * ux;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return {
    kx: hx + a * ux + h * nx,
    ky: hy + a * uy + h * ny,
  };
}

export const ExerciseVisual: React.FC<AnimProps> = ({
  kind,
  cue,
  phaseProgress,
  privacyMode = false,
  waterRatio = 0.5,
  modeId = null,
  phaseIndex = 0,
  compact = false,
  locale = "zh-CN",
}) => {
  const en = locale !== "zh-CN" && locale !== "zh-TW";
  if (privacyMode) {
    return <PrivacyOrbSvg cue={cue} progress={phaseProgress} />;
  }

  switch (kind) {
    case "kegel":
      return <KegelMotionSvg cue={cue} progress={phaseProgress} en={en} />;
    case "calf_raise":
      return (
        <CalfRaiseMotionSvg
          cue={cue}
          progress={phaseProgress}
          standing={modeId === "calf-standing"}
          en={en}
        />
      );
    case "cervical":
      return (
        <CervicalMotionSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
          en={en}
        />
      );
    case "wrist":
      return (
        <WristMotionSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
        />
      );
    case "upper_back":
      return (
        <UpperBackSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
        />
      );
    case "eye_rest":
      return (
        <EyeRestMotionSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
          en={en}
        />
      );
    case "chair_squat":
      return (
        <ChairSquatSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          en={en}
        />
      );
    case "hip_flexor":
      return (
        <HipFlexorSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
          en={en}
        />
      );
    case "thoracic_rotation":
      return (
        <ThoracicRotationSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
          en={en}
        />
      );
    case "ankle_pump":
      return (
        <AnklePumpSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
          en={en}
        />
      );
    case "standing":
      return (
        <StandingLumbarSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
        />
      );
    case "breathing":
      return (
        <BreathingSighSvg
          cue={cue}
          progress={phaseProgress}
          modeId={modeId}
          phaseIndex={phaseIndex}
        />
      );
    case "micro_check":
      return (
        <MicroCheckSvg
          cue={cue}
          progress={phaseProgress}
          phaseIndex={phaseIndex}
        />
      );
    case "hydration":
      return <HydrationCupSvg ratio={waterRatio} compact={compact} />;
    default:
      return <PrivacyOrbSvg cue={cue} progress={phaseProgress} />;
  }
};

/* ============================================================================
 * 1. 工位防窥皮肤：Apple Watch Mindfulness 风格多层极光呼吸莲花
 * ============================================================================ */
export const PrivacyOrbSvg: React.FC<{ cue: PhaseCue; progress: number }> = ({
  cue,
  progress,
}) => {
  const uid = useId().replace(/:/g, "");
  const eased = smoothStep(progress);

  // Scale: contract gathers inward into a dense luminous core; hold breathes gently; relax blossoms wide
  const contraction =
    cue === "contract"
      ? eased
      : cue === "hold"
        ? 1 - 0.04 * Math.sin(progress * Math.PI * 2)
        : cue === "relax"
          ? 1 - eased
          : 0.45 + 0.25 * Math.sin(progress * Math.PI * 2);

  const petalSpread = 22 - contraction * 14; // distance of petal centers from origin
  const petalRadius = 31 - contraction * 6;
  const rotationDeg =
    cue === "contract"
      ? eased * 32
      : cue === "hold"
        ? 32 + progress * 12
        : 44 - eased * 44;

  const primary =
    cue === "contract"
      ? "#1E5B49"
      : cue === "hold"
        ? "#35789E"
        : cue === "relax"
          ? "#4A6B82"
          : "#14B8A6";
  const secondary =
    cue === "contract"
      ? "#2B6486"
      : cue === "hold"
        ? "#247A60"
        : cue === "relax"
          ? "#2B6486"
          : "#1E5B49";

  const petals = [0, 60, 120, 180, 240, 300];

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`amb-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.34" />
            <stop offset="58%" stopColor={secondary} stopOpacity="0.10" />
            <stop offset="100%" stopColor={primary} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`petal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.58" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Ambient halo */}
        <circle cx="140" cy="92" r="84" fill={`url(#amb-${uid})`} />

        {/* Outer guide ring */}
        <circle
          cx="140"
          cy="92"
          r="68"
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />

        {/* Progress arc on outer guide ring */}
        <circle
          cx="140"
          cy="92"
          r="68"
          fill="none"
          stroke={primary}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={`${(progress * 427).toFixed(1)} 430`}
          transform="rotate(-90 140 92)"
          opacity="0.7"
        />

        {/* 6-petal harmonic lotus */}
        <g transform={`translate(140 92) rotate(${rotationDeg.toFixed(2)})`}>
          {petals.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const px = Math.cos(rad) * petalSpread;
            const py = Math.sin(rad) * petalSpread;
            return (
              <circle
                key={deg}
                cx={px}
                cy={py}
                r={petalRadius}
                fill={`url(#petal-${uid})`}
                stroke={secondary}
                strokeOpacity="0.35"
                strokeWidth="1"
                style={{ mixBlendMode: "screen" }}
              />
            );
          })}
        </g>

        {/* Luminous core jewel */}
        <circle
          cx="140"
          cy="92"
          r={10 + contraction * 6}
          fill={primary}
          fillOpacity="0.35"
          stroke={secondary}
          strokeWidth="1.8"
        />
        <circle cx="140" cy="92" r="4" fill="#F8FAFC" opacity="0.9" />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 2. 提踵比目鱼肌激活：支持「坐姿桌下真运动学模型」与「站姿扶桌全身泵血模型」
 * ============================================================================ */
export const CalfRaiseMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  standing?: boolean;
  en?: boolean;
}> = ({ cue, progress, standing = false, en = false }) => {
  const uid = useId().replace(/:/g, "");

  const lift =
    cue === "contract"
      ? easeOutCubic(progress)
      : cue === "hold"
        ? 1
        : cue === "relax"
          ? 1 - smoothStep(progress)
          : 0.35;

  if (standing) {
    return <StandingCalfRaiseSvg uid={uid} cue={cue} lift={lift} progress={progress} en={en} />;
  }

  // --- Seated Under-Desk Soleus Pushup (2-bone IK + anatomical calf/foot) ---
  // Forefoot / MTP joint planted firmly on floor
  const ballX = 182;
  const ballY = 152;
  const theta = lift * ((28 * Math.PI) / 180); // 0° -> 28° heel lift
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const rotateAroundBall = (dx: number, dy: number) => ({
    x: ballX + dx * cosT - dy * sinT,
    y: ballY + dx * sinT + dy * cosT,
  });

  // Ankle & Heel coordinates rotating cleanly around ball of foot
  const ankle = rotateAroundBall(-33, -13);
  const heelBottom = rotateAroundBall(-40, 5);
  const heelBack = rotateAroundBall(-43, -4);
  const archMid = rotateAroundBall(-16, 4);
  const instepMid = rotateAroundBall(-14, -7);

  // Hip resting on ergonomic chair cushion
  const hipX = 82;
  const hipY = 92;

  // Exact knee joint via 2-bone IK (thigh=68, shin=56)
  const { kx: kneeX, ky: kneeY } = solveTwoBoneIK(
    hipX,
    hipY,
    ankle.x,
    ankle.y,
    68,
    56,
    1
  );

  // Back shadow leg slightly offset for 3D depth
  const backLift = lift * 0.65;
  const backTheta = backLift * ((24 * Math.PI) / 180);
  const backAnkle = {
    x: 174 + -33 * Math.cos(backTheta) - -13 * Math.sin(backTheta),
    y: 150 + -33 * Math.sin(backTheta) + -13 * Math.cos(backTheta),
  };
  const { kx: backKneeX, ky: backKneeY } = solveTwoBoneIK(
    hipX - 4,
    hipY - 3,
    backAnkle.x,
    backAnkle.y,
    67,
    55,
    1
  );

  // Unit vectors along Shin (Knee -> Ankle) to sculpt realistic calf + soleus muscle
  const sdx = ankle.x - kneeX;
  const sdy = ankle.y - kneeY;
  const sLen = Math.hypot(sdx, sdy) || 1;
  const sx = sdx / sLen;
  const sy = sdy / sLen;
  // Anterior normal (front of shin, pointing right) & Posterior normal (calf muscle, pointing left)
  const fx = sy;
  const fy = -sx;
  const bx = -sy;
  const by = sx;

  const legPt = (along: number, normalOffset: number) => ({
    x: kneeX + sx * (sLen * along) + bx * normalOffset,
    y: kneeY + sy * (sLen * along) + by * normalOffset,
  });

  // Sculpted lower-leg contour points (anterior tibia + posterior gastroc/soleus bulge)
  const calfBulge = 15.5 + lift * 4.2; // muscle swells slightly when contracted
  const shinTop = { x: kneeX + fx * 6.5, y: kneeY + fy * 6.5 };
  const shinBot = { x: ankle.x + fx * 5.2, y: ankle.y + fy * 5.2 };
  const calfTop = legPt(0.06, 7.5);
  const calfCtrl1 = legPt(0.28, calfBulge);
  const calfCtrl2 = legPt(0.66, calfBulge * 0.82);
  const achilles = legPt(0.94, 5.2);

  // Deep Soleus muscle belly highlight zone (34%..84% down posterior leg)
  const solTop = legPt(0.28, 4.5);
  const solOuter1 = legPt(0.42, calfBulge - 1.2);
  const solOuter2 = legPt(0.72, calfBulge * 0.78);
  const solBot = legPt(0.88, 4.2);
  const solInner = legPt(0.58, 2.2);

  // Thigh sculpted polygon (Hip -> Knee)
  const tdx = kneeX - hipX;
  const tdy = kneeY - hipY;
  const tLen = Math.hypot(tdx, tdy) || 1;
  const tunx = tdy / tLen; // upward normal of thigh
  const tuny = -tdx / tLen;

  const activeGlow = lift > 0.45 ? "#1E5B49" : "#2B6486";
  const soleusColor =
    cue === "hold" ? "#1E5B49" : lift > 0.35 ? "#247A60" : "#2B6486";
  const heelGapMm = Math.round(lift * 65);
  const pulseOffset = (progress * 24) % 16;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`calfBg-${uid}`} cx="56%" cy="62%" r="52%">
            <stop offset="0%" stopColor={activeGlow} stopOpacity="0.18" />
            <stop offset="100%" stopColor={activeGlow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`limb-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#525B56" />
            <stop offset="100%" stopColor="#87918B" />
          </linearGradient>
          <linearGradient id={`soleus-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#35789E" stopOpacity="0.65" />
            <stop
              offset="100%"
              stopColor={soleusColor}
              stopOpacity={0.55 + lift * 0.45}
            />
          </linearGradient>
        </defs>

        {/* Soft ambient stage glow */}
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#calfBg-${uid})`} />

        {/* Scene tag positioned in open upper-center space (zero overlap with head) */}
        <g transform="translate(114, 10)">
          <rect
            width="84"
            height="18"
            rx="9"
            fill="rgba(255,255,255,0.88)"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
          />
          <text
            x="42"
            y="12.5"
            textAnchor="middle"
            className="fill-[#3C423E] text-[9.5px] font-medium"
          >
            {en ? "Seated" : "坐姿"}
          </text>
        </g>

        {/* Office Desk Context (Right side: ergonomic height y=62 + laptop + monitor) */}
        <g opacity="0.88">
          {/* Sleek monitor on desk */}
          <path
            d="M 232 32 L 228 62 M 218 62 L 238 62"
            stroke="#78827C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect
            x="227"
            y="22"
            width="5.5"
            height="28"
            rx="2.5"
            transform="rotate(-8 230 36)"
            fill="#78827C"
          />
          {/* Laptop / keyboard resting on desk */}
          <path
            d="M 160 61 L 188 61 L 195 45"
            fill="none"
            stroke="#87918B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Desk tabletop */}
          <rect x="152" y="62" width="108" height="5.5" rx="2.75" fill="#9BA49E" />
          {/* Desk leg */}
          <line
            x1="246"
            y1="67"
            x2="246"
            y2="158"
            stroke="#B4BCB7"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>

        {/* Floor line */}
        <line
          x1="24"
          y1="158"
          x2="258"
          y2="158"
          stroke="#9BA49E"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Ergonomic Office Chair (Left side) */}
        <g>
          {/* Chair backrest */}
          <path
            d="M 46 36 C 42 62, 48 84, 54 104"
            fill="none"
            stroke="#9BA49E"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Chair seat cushion */}
          <rect x="50" y="101" width="64" height="9" rx="4.5" fill="#9BA49E" />
          {/* Gas lift & 5-star caster base */}
          <line x1="80" y1="110" x2="80" y2="147" stroke="#B4BCB7" strokeWidth="5" />
          <path
            d="M 54 154 L 80 146 L 106 154"
            fill="none"
            stroke="#B4BCB7"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="54" cy="156" r="2.5" fill="#78827C" />
          <circle cx="106" cy="156" r="2.5" fill="#78827C" />
        </g>

        {/* Back leg silhouette (subtle darker layer for 3D depth) */}
        <g opacity="0.32">
          <path
            d={`M ${hipX - 4} ${hipY - 3} L ${backKneeX.toFixed(1)} ${backKneeY.toFixed(1)} L ${backAnkle.x.toFixed(1)} ${backAnkle.y.toFixed(1)}`}
            fill="none"
            stroke="#78827C"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Upper Body Torso & Arm typing naturally on desk keyboard */}
        <g>
          {/* Head */}
          <circle cx="76" cy="28" r="10" fill="#6A746E" />
          {/* Neck */}
          <line x1="76" y1="36" x2="76" y2="44" stroke="#87918B" strokeWidth="6" strokeLinecap="round" />
          {/* Torso */}
          <path
            d="M 72 41 C 64 58, 65 78, 74 94 C 84 99, 94 96, 94 84 C 94 66, 90 48, 82 41 Z"
            fill="#87918B"
          />
          {/* Upper arm & forearm reaching keyboard on desk */}
          <path
            d="M 82 48 L 112 66 L 164 60"
            fill="none"
            stroke="#6A746E"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Dynamic floor shadow under heel (shrinks & fades as heel lifts) */}
        <ellipse
          cx={heelBottom.x + 14}
          cy="158"
          rx={24 - lift * 9}
          ry="2.5"
          fill="#EFEFE9"
          opacity={0.45 - lift * 0.25}
        />

        {/* Front Thigh (sculpted anatomical taper from Hip to Knee) */}
        <path
          d={`M ${hipX - tunx * 10} ${hipY - tuny * 10}
              Q ${(hipX + kneeX) / 2 + tunx * 13} ${(hipY + kneeY) / 2 + tuny * 13} ${kneeX + tunx * 7.5} ${kneeY + tuny * 7.5}
              A 7.5 7.5 0 0 1 ${kneeX - tunx * 7.5} ${kneeY - tuny * 7.5}
              Q ${(hipX + kneeX) / 2 - tunx * 11} ${(hipY + kneeY) / 2 - tuny * 11} ${hipX - tunx * 11} ${hipY + tuny * 11} Z`}
          fill="#6A746E"
        />
        <circle cx={hipX} cy={hipY} r="11" fill="#6A746E" />

        {/* Sculpted Lower Leg (Shin + Calf silhouette) */}
        <path
          d={`M ${shinTop.x.toFixed(1)} ${shinTop.y.toFixed(1)}
              L ${shinBot.x.toFixed(1)} ${shinBot.y.toFixed(1)}
              L ${achilles.x.toFixed(1)} ${achilles.y.toFixed(1)}
              C ${calfCtrl2.x.toFixed(1)} ${calfCtrl2.y.toFixed(1)},
                ${calfCtrl1.x.toFixed(1)} ${calfCtrl1.y.toFixed(1)},
                ${calfTop.x.toFixed(1)} ${calfTop.y.toFixed(1)} Z`}
          fill={`url(#limb-${uid})`}
        />
        {/* Knee cap joint highlight */}
        <circle cx={kneeX} cy={kneeY} r="7.2" fill="#525B56" />

        {/* Glowing Deep Soleus Muscle (比目鱼肌热力区) */}
        <path
          d={`M ${solTop.x.toFixed(1)} ${solTop.y.toFixed(1)}
              C ${solOuter1.x.toFixed(1)} ${solOuter1.y.toFixed(1)},
                ${solOuter2.x.toFixed(1)} ${solOuter2.y.toFixed(1)},
                ${solBot.x.toFixed(1)} ${solBot.y.toFixed(1)}
              Q ${solInner.x.toFixed(1)} ${solInner.y.toFixed(1)} ${solTop.x.toFixed(1)} ${solTop.y.toFixed(1)} Z`}
          fill={`url(#soleus-${uid})`}
          stroke={soleusColor}
          strokeWidth="1.4"
        />

        {/* Venous Return Pump Chevrons rising up the calf during contraction / hold */}
        {lift > 0.25 && (
          <g opacity={0.35 + lift * 0.65}>
            {[0, 1].map((idx) => {
              const frac = Math.max(
                0.22,
                0.78 - ((pulseOffset + idx * 8) / 24) * 0.55
              );
              const p = legPt(frac, 9);
              return (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={2.2}
                  fill="#1E5B49"
                />
              );
            })}
          </g>
        )}

        {/* Seamless Ankle bridge + Articulated Foot */}
        <circle cx={ankle.x} cy={ankle.y} r="5.8" fill="#6A746E" />
        <path
          d={`M ${ankle.x + 5.2} ${ankle.y - 3}
              Q ${instepMid.x.toFixed(1)} ${instepMid.y.toFixed(1)} ${ballX + 4} ${ballY - 4}
              Q ${ballX + 18} ${ballY - 3} ${ballX + 23} ${ballY + 3}
              Q ${ballX + 23} ${ballY + 5.5} ${ballX + 2} ${ballY + 5.5}
              Q ${archMid.x.toFixed(1)} ${archMid.y.toFixed(1)} ${heelBottom.x.toFixed(1)} ${heelBottom.y.toFixed(1)}
              Q ${heelBack.x.toFixed(1)} ${heelBack.y.toFixed(1)} ${ankle.x - 5.2} ${ankle.y - 1} Z`}
          fill="#525B56"
          stroke={soleusColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Ankle malleolus joint dot */}
        <circle cx={ankle.x} cy={ankle.y + 1} r="3.2" fill={soleusColor} />
        {/* Forefoot pivot anchor glow on floor */}
        <circle
          cx={ballX + 4}
          cy={ballY + 4}
          r="3.5"
          fill="#2B6486"
          opacity="0.85"
        />

        {/* Clear Heel-Lift Gap Indicator & Callout */}
        {lift > 0.12 && (
          <g>
            {/* Vertical lift gap bracket under heel */}
            <line
              x1={heelBottom.x - 8}
              y1={heelBottom.y + 1}
              x2={heelBottom.x - 8}
              y2={156}
              stroke="#1E5B49"
              strokeWidth="2"
              strokeDasharray="2 2"
            />
            <path
              d={`M ${heelBottom.x - 12} ${heelBottom.y + 6} L ${heelBottom.x - 8} ${heelBottom.y + 1} L ${heelBottom.x - 4} ${heelBottom.y + 6}`}
              fill="none"
              stroke="#1E5B49"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Muscle & Heel Status Callout */}
        <g transform="translate(194, 118)">
          <rect
            x="0"
            y="0"
            width="72"
            height="22"
            rx="7"
            fill={lift > 0.45 ? "rgba(16,185,129,0.18)" : "rgba(56,189,248,0.14)"}
            stroke={soleusColor}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <text
            x="36"
            y="14.5"
            textAnchor="middle"
            fill={lift > 0.45 ? "#1E5B49" : "#2B6486"}
            className="text-[10px] font-semibold"
          >
            {cue === "hold"
              ? en
                ? "Soleus"
                : "比目鱼肌"
              : `+${heelGapMm}mm`}
          </text>
        </g>
      </svg>
    </div>
  );
};

/** Standing Desk-Side Calf Raise variant (Mode: calf-standing) */
const StandingCalfRaiseSvg: React.FC<{
  uid: string;
  cue: PhaseCue;
  lift: number;
  progress: number;
  en?: boolean;
}> = ({ uid, cue, lift, progress, en = false }) => {
  const bodyRise = lift * 13; // comfortable headroom at peak tiptoe
  const ballX = 150;
  const ballY = 153;
  const theta = lift * ((25 * Math.PI) / 180);
  const heelX = ballX - 31 * Math.cos(theta) - 4 * Math.sin(theta);
  const heelY = ballY - 31 * Math.sin(theta) + 4 * Math.cos(theta);
  const ankleX = ballX - 23 * Math.cos(theta) + 11 * Math.sin(theta);
  const ankleY = ballY - 23 * Math.sin(theta) - 11 * Math.cos(theta);

  const kneeX = 135;
  const kneeY = 112 - bodyRise;
  const hipX = 131;
  const hipY = 77 - bodyRise;
  const shoulderX = 131;
  const shoulderY = 46 - bodyRise * 0.92;

  const soleusColor =
    cue === "hold" ? "#1E5B49" : lift > 0.35 ? "#247A60" : "#2B6486";
  const pulseY = (progress * 16) % 12;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`stBg-${uid}`} cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor={soleusColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={soleusColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#stBg-${uid})`} />

        {/* Mode tag */}
        <g transform="translate(18, 14)">
          <rect
            width="84"
            height="18"
            rx="9"
            fill="rgba(255,255,255,0.88)"
            stroke="rgba(148,163,184,0.22)"
          />
          <text
            x="42"
            y="12.5"
            textAnchor="middle"
            className="fill-[#3C423E] text-[9.5px] font-medium"
          >
            {en ? "Standing" : "站姿"}
          </text>
        </g>

        {/* Floor & Desk edge to hold */}
        <line
          x1="36"
          y1="158"
          x2="246"
          y2="158"
          stroke="#9BA49E"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <rect x="184" y="88" width="58" height="5.5" rx="2.75" fill="#9BA49E" />
        <line x1="228" y1="93" x2="228" y2="158" stroke="#B4BCB7" strokeWidth="4" />

        {/* Head, Neck & Standing Torso */}
        <circle cx={shoulderX + 2} cy={shoulderY - 15} r="9" fill="#525B56" />
        <line
          x1={shoulderX + 1}
          y1={shoulderY - 7}
          x2={shoulderX}
          y2={shoulderY + 2}
          stroke="#6A746E"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d={`M ${shoulderX} ${shoulderY} L ${hipX} ${hipY}`}
          stroke="#6A746E"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Hand lightly touching desk edge */}
        <path
          d={`M ${shoulderX + 2} ${shoulderY + 4} L 156 ${shoulderY + 24} L 188 88`}
          fill="none"
          stroke="#525B56"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Thigh + Knee bridge */}
        <path
          d={`M ${hipX} ${hipY} L ${kneeX} ${kneeY}`}
          stroke="#6A746E"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <circle cx={kneeX} cy={kneeY} r="6.2" fill="#525B56" />

        {/* Sculpted Standing Calf + Glowing Gastrocnemius/Soleus */}
        <path
          d={`M ${kneeX + 5} ${kneeY}
              L ${ankleX + 4.5} ${ankleY}
              L ${ankleX - 4.5} ${ankleY + 1}
              C ${kneeX - 15 - lift * 3.5} ${kneeY + 28},
                ${kneeX - 17 - lift * 3.5} ${kneeY + 11},
                ${kneeX - 5} ${kneeY} Z`}
          fill="#525B56"
        />
        <path
          d={`M ${kneeX - 3} ${kneeY + 6}
              C ${kneeX - 15 - lift * 3.5} ${kneeY + 14},
                ${kneeX - 13 - lift * 3} ${kneeY + 28},
                ${ankleX - 3} ${ankleY - 3}
              Q ${kneeX - 3} ${kneeY + 21} ${kneeX - 3} ${kneeY + 6} Z`}
          fill={soleusColor}
          fillOpacity={0.55 + lift * 0.42}
          stroke={soleusColor}
          strokeWidth="1.2"
        />
        {lift > 0.3 && (
          <circle
            cx={kneeX - 8.5}
            cy={ankleY - 6 - pulseY}
            r="2.2"
            fill="#1E5B49"
          />
        )}

        {/* Seamless ankle bridge + Foot rising onto tiptoes */}
        <circle cx={ankleX} cy={ankleY} r="4.8" fill="#525B56" />
        <path
          d={`M ${ankleX + 4.5} ${ankleY - 2}
              L ${ballX + 4} ${ballY - 3}
              L ${ballX + 19} ${ballY + 3}
              L ${ballX + 2} ${ballY + 4.5}
              L ${heelX} ${heelY}
              L ${ankleX - 4.5} ${ankleY} Z`}
          fill="#3E4642"
          stroke={soleusColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Upward body alignment arrow */}
        <g transform="translate(66, 98)">
          <path
            d="M 16 42 L 16 8 M 10 15 L 16 8 L 22 15"
            fill="none"
            stroke={soleusColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.45 + lift * 0.55}
          />
        </g>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 3. 凯格尔盆底肌训练：直观优雅的骨盆轮廓 + 多层盆底肌吊床提拉 + 自然呼吸提示
 * ============================================================================ */
export const KegelMotionSvg: React.FC<{ cue: PhaseCue; progress: number; en?: boolean }> = ({
  cue,
  progress,
  en = false,
}) => {
  const uid = useId().replace(/:/g, "");

  const lift =
    cue === "contract"
      ? easeOutCubic(progress)
      : cue === "hold"
        ? 1 - 0.03 * Math.sin(progress * Math.PI * 2)
        : cue === "relax"
          ? 1 - smoothStep(progress)
          : 0.25;

  // Pelvic floor hammock control point: relaxed y=144 -> contracted peak y=94
  const ctrlY = 144 - lift * 50;
  const thickness = 8 + lift * 5;
  const hipPinch = lift * 4; // subtle inward engagement without glute squeezing

  const mainColor =
    cue === "relax" ? "#2B6486" : cue === "hold" ? "#1E5B49" : "#247A60";
  const breathScale = 1 + 0.06 * Math.sin(progress * Math.PI * 2);

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`kegelCore-${uid}`} cx="50%" cy="56%" r="48%">
            <stop
              offset="0%"
              stopColor={mainColor}
              stopOpacity={0.18 + lift * 0.28}
            />
            <stop offset="100%" stopColor={mainColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sling-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={mainColor} stopOpacity="0.35" />
            <stop offset="50%" stopColor={mainColor} stopOpacity="0.98" />
            <stop offset="100%" stopColor={mainColor} stopOpacity="0.35" />
          </linearGradient>
        </defs>

        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#kegelCore-${uid})`} />

        {/* Subtle Chair Seat Cushion underneath pelvis (grounds the anatomy) */}
        <rect
          x="64"
          y="153"
          width="152"
          height="7"
          rx="3.5"
          fill="rgba(30,91,73,0.10)"
        />

        {/* Outer Waist / Hip Torso Contour */}
        <path
          d="M 74 24 C 66 56, 56 96, 68 138 M 206 24 C 214 56, 224 96, 212 138"
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Upper Diaphragm Natural Breathing Indicator (reminds user NOT to hold breath!) */}
        <g
          style={{
            transform: `scale(${breathScale.toFixed(3)})`,
            transformOrigin: "140px 38px",
          }}
        >
          <path
            d="M 102 42 Q 140 28 178 42"
            fill="none"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <text
            x="140"
            y="24"
            textAnchor="middle"
            className="fill-[#5C625E] text-[9.5px]"
          >
            {en ? "Pelvic Floor" : "盆底肌"}
          </text>
        </g>

        {/* Stylized Anatomical Pelvic Girdle (Left & Right Ilium Wings + Sit-bones) */}
        <path
          d="M 116 54
             C 92 42, 68 58, 72 88
             C 75 112, 86 138, 104 142
             C 116 144, 124 130, 126 118
             M 164 54
             C 188 42, 212 58, 208 88
             C 205 112, 194 138, 176 142
             C 164 144, 156 130, 154 118"
          fill="rgba(148,163,184,0.08)"
          stroke="rgba(148,163,184,0.38)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dashed Relaxed Baseline Reference */}
        <path
          d="M 90 118 Q 140 146 190 118"
          fill="none"
          stroke="rgba(148,163,184,0.28)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />

        {/* Multi-layered Pelvic Floor Muscle Hammock (PC Muscle Sling) */}
        {/* Deep energy dome */}
        <path
          d={`M ${90 + hipPinch} 118
              Q 140 ${(ctrlY - 10).toFixed(1)} ${190 - hipPinch} 118
              Q 140 148 ${90 + hipPinch} 118 Z`}
          fill={mainColor}
          fillOpacity={0.1 + lift * 0.18}
        />

        {/* Thick Muscular Hammock Band */}
        <path
          d={`M ${88 + hipPinch} 118
              Q 140 ${ctrlY.toFixed(1)} ${192 - hipPinch} 118
              Q 140 ${(ctrlY + thickness).toFixed(1)} ${88 + hipPinch} 118 Z`}
          fill={`url(#sling-${uid})`}
        />
        {/* Secondary muscle fiber striation lines */}
        <path
          d={`M ${92 + hipPinch} 118 Q 140 ${ctrlY.toFixed(1)} ${188 - hipPinch} 118`}
          fill="none"
          stroke={mainColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={`M ${96 + hipPinch} 121 Q 140 ${(ctrlY + thickness * 0.75).toFixed(1)} ${184 - hipPinch} 121`}
          fill="none"
          stroke="#3E4642"
          strokeOpacity={0.28 + lift * 0.35}
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Sit-bone (Ischial) Attachment Nodes & Clear Labels */}
        <circle cx={88 + hipPinch} cy="118" r="4.5" fill={mainColor} />
        <circle cx={192 - hipPinch} cy="118" r="4.5" fill={mainColor} />

        {/* Dynamic Biomechanical Direction Cues */}
        {cue === "contract" && (
          <g opacity={0.45 + lift * 0.55}>
            {/* Three converging upward-inward arrows */}
            <path
              d={`M 140 ${98 - lift * 14} L 140 ${70 - lift * 10}
                  M 133 ${77 - lift * 10} L 140 ${70 - lift * 10} L 147 ${77 - lift * 10}`}
              fill="none"
              stroke="#1E5B49"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 112 98 L 122 82 M 168 98 L 158 82"
              stroke="#247A60"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        )}

        {cue === "hold" && (
          <g>
            <circle
              cx="140"
              cy={(ctrlY + 144) / 2 - 10}
              r={10 + 3 * Math.sin(progress * Math.PI * 4)}
              fill="none"
              stroke="#1E5B49"
              strokeWidth="1.8"
              opacity="0.75"
            />
            <circle
              cx="140"
              cy={(ctrlY + 144) / 2 - 10}
              r="4.5"
              fill="#1E5B49"
            />
          </g>
        )}

        {cue === "relax" && (
          <g opacity="0.85">
            <path
              d={`M 140 ${74 + (1 - lift) * 12} L 140 ${98 + (1 - lift) * 12}
                  M 133 ${91 + (1 - lift) * 12} L 140 ${98 + (1 - lift) * 12} L 147 ${91 + (1 - lift) * 12}`}
              fill="none"
              stroke="#2B6486"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 4. 20-20-20 护眼远眺：远山窗景景深定焦 / 眼球顺滑环视 / 闭目泪膜温养
 * ============================================================================ */
export const EyeRestMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
  en?: boolean;
}> = ({ cue, progress, modeId, phaseIndex = 0, en = false }) => {
  const uid = useId().replace(/:/g, "");

  // Mode 3: Near-Far Accommodation Switching & Warm Palm Cover (远近变焦与搓掌温敷)
  if (modeId === "eye-focus-palm") {
    // Final Phase (phaseIndex === 6 or cue === "relax"): Warm Palming over Closed Eye Sockets
    if (cue === "relax" || phaseIndex >= 6) {
      const warmth = 0.6 + 0.4 * Math.sin(progress * Math.PI * 2);
      return (
        <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
          <svg viewBox="0 0 280 184" className="w-full h-full">
            <defs>
              <radialGradient id={`palmGlow-${uid}`} cx="50%" cy="52%" r="50%">
                <stop offset="0%" stopColor="#C27D2B" stopOpacity={0.18 + warmth * 0.14} />
                <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#palmGlow-${uid})`} />

            {/* Pair of Closed Relaxed Eyes */}
            {[102, 178].map((cx) => (
              <path
                key={cx}
                d={`M ${cx - 22} 84 Q ${cx} 96 ${cx + 22} 84`}
                fill="none"
                stroke="#1E5B49"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            ))}

            {/* Cupped Warm Palms Resting Lightly Over Orbital Bones (No Eyeball Pressure) */}
            <path
              d="M 64 144 C 66 96, 82 54, 118 52 C 132 52, 136 74, 132 144"
              fill="rgba(82,91,86,0.16)"
              stroke="#525B56"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M 216 144 C 214 96, 198 54, 162 52 C 148 52, 144 74, 148 144"
              fill="rgba(82,91,86,0.16)"
              stroke="#525B56"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Gentle Thermal Soothing Waves */}
            {[102, 178].map((cx) => (
              <circle
                key={`w-${cx}`}
                cx={cx}
                cy="86"
                r={18 + warmth * 8}
                fill="none"
                stroke="#C27D2B"
                strokeOpacity={0.35 + warmth * 0.25}
                strokeWidth="1.6"
                strokeDasharray="3 3"
              />
            ))}
          </svg>
        </div>
      );
    }

    // Near (30cm, cue === "contract") <-> Far (6m+, cue === "focus") Optical Accommodation
    const isNear = cue === "contract";
    const shift = easeOutCubic(Math.min(1, progress * 2.2));
    const nearRatio = isNear ? shift : 1 - shift;
    const targetX = 236 - nearRatio * 102; // 134 (30cm near) <-> 236 (6m+ far)
    const lensRx = 5.2 + nearRatio * 3.6; // lens thickens on near focus, flattens on far relax!

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`accBg-${uid}`} cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#accBg-${uid})`} />

          {/* Optical Eye Profile + Dynamic Crystalline Lens on Left */}
          <path
            d="M 74 64 A 30 30 0 1 0 74 120"
            fill="rgba(255,255,255,0.85)"
            stroke="#525B56"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="72"
            cy="92"
            rx={lensRx}
            ry="18"
            fill={isNear ? "#2B6486" : "#1E5B49"}
            fillOpacity="0.32"
            stroke={isNear ? "#2B6486" : "#1E5B49"}
            strokeWidth="2.2"
          />

          {/* Dynamic Focal Rays Converging on Active Target */}
          <path
            d={`M 74 76 L ${targetX.toFixed(1)} 92 L 74 108`}
            fill="none"
            stroke={isNear ? "#2B6486" : "#1E5B49"}
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />

          {/* Near Target (30cm Pin) & Far Target (6m+ Horizon Marker) */}
          <g opacity={isNear ? 1 : 0.35}>
            <line x1="134" y1="76" x2="134" y2="112" stroke="#2B6486" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="134" cy="92" r="5" fill="#2B6486" />
            <text x="134" y="128" textAnchor="middle" className="fill-[#2B6486] text-[9.5px] font-mono font-semibold">
              30cm
            </text>
          </g>

          <g opacity={!isNear ? 1 : 0.35}>
            <circle cx="236" cy="92" r="11" fill="none" stroke="#1E5B49" strokeWidth="2" />
            <circle cx="236" cy="92" r="3.5" fill="#1E5B49" />
            <text x="236" y="128" textAnchor="middle" className="fill-[#1E5B49] text-[9.5px] font-mono font-semibold">
              6m+
            </text>
          </g>

          <text
            x="156"
            y="36"
            textAnchor="middle"
            fill={isNear ? "#2B6486" : "#1E5B49"}
            className="text-[10px] font-semibold"
          >
            {isNear
              ? en
                ? "Near Focus · 30cm"
                : "近点定焦 · 30cm"
              : en
                ? "Far Relax · 6m+"
                : "远景释放 · 6m+"}
          </text>
        </svg>
      </div>
    );
  }

  // Mode 1: Distant Window Landscape ("focus")
  if (cue === "focus") {
    // Periodic natural blink wave every ~0.25 of progress
    const blinkCycle = (progress * 4) % 1;
    const blink =
      blinkCycle > 0.88 ? Math.sin(((blinkCycle - 0.88) / 0.12) * Math.PI) : 0;
    const cloudShift = progress * 18;
    const bracketScale = 0.88 + 0.12 * easeOutCubic(Math.min(1, progress * 3));

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <linearGradient id={`sky-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DCE8F0" />
              <stop offset="58%" stopColor="#E7EFEA" />
              <stop offset="100%" stopColor="#D5E4DC" />
            </linearGradient>
            <clipPath id={`win-${uid}`}>
              <rect x="34" y="18" width="212" height="132" rx="16" />
            </clipPath>
          </defs>

          {/* Framed Distant Window */}
          <g clipPath={`url(#win-${uid})`}>
            <rect x="34" y="18" width="212" height="132" fill={`url(#sky-${uid})`} />

            {/* Soft distant sun/moon */}
            <circle cx="196" cy="50" r="14" fill="#FDE68A" fillOpacity="0.22" />
            <circle cx="196" cy="50" r="8" fill="#FDE68A" fillOpacity="0.65" />

            {/* Drifting clouds */}
            <path
              d={`M ${68 + cloudShift} 46 Q ${78 + cloudShift} 38 ${90 + cloudShift} 46 Z`}
              fill="#3B7A9E"
              opacity="0.3"
            />

            {/* Far mountain ridge (6m+ infinity) */}
            <path
              d="M 30 124 L 84 78 L 128 106 L 176 68 L 224 102 L 252 84 L 252 154 L 30 154 Z"
              fill="#0F766E"
              fillOpacity="0.42"
            />
            {/* Closer lush hills */}
            <path
              d="M 30 134 Q 92 98 152 124 T 252 114 L 252 154 L 30 154 Z"
              fill="#1E5B49"
              fillOpacity="0.38"
            />

            {/* Infinity Focus Reticle locked onto distant horizon */}
            <g
              transform={`translate(140 76) scale(${bracketScale.toFixed(3)})`}
              stroke="#1E5B49"
              strokeWidth="1.8"
              fill="none"
            >
              <path d="M -22 -14 L -22 -20 L -15 -20" strokeLinecap="round" />
              <path d="M 22 -14 L 22 -20 L 15 -20" strokeLinecap="round" />
              <path d="M -22 14 L -22 20 L -15 20" strokeLinecap="round" />
              <path d="M 22 14 L 22 20 L 15 20" strokeLinecap="round" />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                stroke="none"
                fill="#1E5B49"
                className="text-[11px] font-semibold font-mono"
              >
                6m+
              </text>
            </g>

            {/* Gentle natural blink curtain cue */}
            {blink > 0.02 && (
              <rect
                x="34"
                y="18"
                width="212"
                height={66 * blink}
                fill="#E5E6E0"
                opacity="0.82"
              />
            )}
          </g>

          {/* Window frame border */}
          <rect
            x="34"
            y="18"
            width="212"
            height="132"
            rx="16"
            fill="none"
            stroke="rgba(148,163,184,0.3)"
            strokeWidth="2"
          />
        </svg>
      </div>
    );
  }

  // Mode 2 ("contract" = Orbital Eye Roll) & Mode 3 ("relax" = Closed-Eye Tear Film Rest)
  const angle = progress * Math.PI * 2 - Math.PI / 2;
  const irisX = 140 + Math.cos(angle) * 34;
  const irisY = 88 + Math.sin(angle) * 15;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`eyeGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="140" cy="88" r="82" fill={`url(#eyeGlow-${uid})`} />

        {cue === "relax" ? (
          /* Serene Closed Eye with Moistening Shimmer */
          <g>
            {/* Eyebrow */}
            <path
              d="M 68 54 Q 140 34 212 54"
              fill="none"
              stroke="rgba(148,163,184,0.4)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Closed gentle eyelid curve */}
            <path
              d="M 62 86 Q 140 124 218 86"
              fill="none"
              stroke="#247A60"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Relaxed eyelashes */}
            {[86, 112, 140, 168, 194].map((lx, idx) => {
              const ly = idx === 2 ? 106 : idx === 1 || idx === 3 ? 103 : 96;
              const tilt = (idx - 2) * 4;
              return (
                <line
                  key={lx}
                  x1={lx}
                  y1={ly}
                  x2={lx + tilt}
                  y2={ly + 9}
                  stroke="#1E5B49"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              );
            })}
            {/* Soothing tear-film wave */}
            <path
              d="M 88 128 Q 140 138 192 128"
              fill="none"
              stroke="#2B6486"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              opacity={0.45 + 0.35 * Math.sin(progress * Math.PI * 2)}
            />
          </g>
        ) : (
          /* Expressive Open Eye with Smooth Orbital Guide Track */
          <g>
            {/* Eyebrow */}
            <path
              d="M 66 44 Q 140 24 214 44"
              fill="none"
              stroke="rgba(148,163,184,0.42)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Almond Sclera Outline */}
            <path
              d="M 56 88 Q 140 36 224 88 Q 140 140 56 88 Z"
              fill="#FFFFFF"
              stroke="#247A60"
              strokeWidth="2.6"
            />
            {/* Orbital rotation guide ellipse */}
            <ellipse
              cx="140"
              cy="88"
              rx="34"
              ry="15"
              fill="none"
              stroke="rgba(56,189,248,0.32)"
              strokeWidth="1.4"
              strokeDasharray="3 4"
            />
            {/* Detailed Iris + Pupil + Catchlight */}
            <circle
              cx={irisX}
              cy={irisY}
              r="18"
              fill="#35789E"
              fillOpacity="0.28"
              stroke="#2B6486"
              strokeWidth="2.2"
            />
            <circle cx={irisX} cy={irisY} r="8.5" fill="#0F172A" />
            <circle cx={irisX - 3.5} cy={irisY - 3.5} r="3" fill="#F8FAFC" />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 5. 起身颈肩复位：分阶段精准呈现「水平收下巴告别乌龟颈 / 左右斜方肌侧倾 / 开胸展肩」
 * ============================================================================ */
export const StandingNeckSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  phaseIndex?: number;
}> = ({ cue, progress, phaseIndex = 0 }) => {
  const uid = useId().replace(/:/g, "");
  const wave = Math.sin(progress * Math.PI); // 0 -> 1 -> 0 smooth hold arc
  const retract = cue === "contract" ? easeOutCubic(Math.min(1, progress * 1.4)) : 1;

  // Phase 0 (or contract): Side-profile Chin Tuck (告别乌龟颈水平收下巴)
  if (cue === "contract" || (phaseIndex === 0 && cue !== "hold" && cue !== "relax")) {
    const headShiftX = (1 - retract) * 20; // starts +20px forward (turtle neck), glides back to 0 (aligned!)

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`neckBg-${uid}`} cx="50%" cy="52%" r="50%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#neckBg-${uid})`} />

          {/* Plumb alignment line passing vertically through shoulder & ear */}
          <line
            x1="126"
            y1="14"
            x2="126"
            y2="168"
            stroke="#1E5B49"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeDasharray="4 4"
          />

          {/* Ghost silhouette of forward-head "Turtle Neck" posture for clear contrast */}
          <g opacity="0.26" stroke="#F59E0B" fill="none" strokeWidth="1.6" strokeDasharray="3 3">
            <path d="M 126 116 Q 138 92 148 72" />
            <circle cx="152" cy="50" r="20" />
          </g>

          {/* Torso & Shoulder (Side Profile facing right) */}
          <path
            d="M 102 164 C 102 130, 112 114, 126 114 C 142 114, 150 132, 150 164 Z"
            fill="#78827C"
          />
          <circle cx="126" cy="122" r="9" fill="#2B6486" fillOpacity="0.45" />

          {/* Cervical Spine C1-C7 curve moving from forward-slouched to tall-aligned */}
          <path
            d={`M 126 116 Q ${126 + headShiftX * 0.55} 92 ${126 + headShiftX} 70`}
            fill="none"
            stroke="#247A60"
            strokeWidth="9"
            strokeLinecap="round"
          />
          {/* Cervical vertebrae dots */}
          {[0.2, 0.45, 0.7, 0.92].map((t) => {
            const vx = 126 + headShiftX * t;
            const vy = 114 - t * 42;
            return <circle key={t} cx={vx} cy={vy} r="2" fill="#0F172A" />;
          })}

          {/* Side-profile Human Head with Nose/Chin contour + Ear alignment dot */}
          <g transform={`translate(${headShiftX.toFixed(1)}, 0)`}>
            <path
              d="M 106 48
                 C 106 28, 138 24, 146 38
                 C 149 44, 154 49, 153 53
                 C 151 56, 149 58, 148 64
                 C 146 70, 134 71, 124 68
                 C 112 66, 106 58, 106 48 Z"
              fill="#525B56"
            />
            {/* Ear canal marker (lines up with shoulder plumb line when retracted!) */}
            <circle
              cx="126"
              cy="50"
              r="4"
              fill={retract > 0.8 ? "#1E5B49" : "#2B6486"}
            />
          </g>

          {/* Horizontal Chin-Tuck Arrow */}
          <g>
            <path
              d="M 188 60 L 160 60 M 167 54 L 160 60 L 167 66"
              fill="none"
              stroke="#1E5B49"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Crown upward elongation cue */}
          <path
            d="M 126 24 L 126 14 M 122 18 L 126 14 L 130 18"
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Phase 1 & Phase 2 ("hold"): Lateral Trapezius Neck Stretch (左右斜方肌舒展)
  if (cue === "hold") {
    // phaseIndex === 2 tilts right (+1), default/phaseIndex === 1 tilts left (-1)
    const dir = phaseIndex === 2 ? 1 : -1;
    const tiltDeg = dir * (8 + wave * 16);
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const shoulderDrop = wave * 4;
    const stretchedSideX = dir < 0 ? 182 : 98;

    // Exact mastoid attachment on the stretched side of the tilted head/neck (pivot at 140, 118)
    const attachLocalX = dir < 0 ? 10 : -10;
    const attachLocalY = -36;
    const mastoidX =
      140 + attachLocalX * Math.cos(tiltRad) - attachLocalY * Math.sin(tiltRad);
    const mastoidY =
      118 + attachLocalX * Math.sin(tiltRad) + attachLocalY * Math.cos(tiltRad);
    const acromionX = dir < 0 ? 184 : 96;
    const acromionY = 123 + shoulderDrop;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* Tilting Neck & Head anchored deep inside torso collar (zero gap!) */}
          <g
            style={{
              transform: `rotate(${tiltDeg.toFixed(1)}deg)`,
              transformOrigin: "140px 118px",
            }}
          >
            <rect x="131" y="76" width="18" height="48" rx="9" fill="#6A746E" />
            {/* Ears */}
            <circle cx="116" cy="60" r="4.5" fill="#6A746E" />
            <circle cx="164" cy="60" r="4.5" fill="#6A746E" />
            {/* Head */}
            <rect x="118" y="30" width="44" height="54" rx="22" fill="#525B56" />
          </g>

          {/* Shoulders & Clavicles (Front View overlapping neck base smoothly) */}
          <path
            d={`M 68 166
                C 72 ${128 + (dir > 0 ? shoulderDrop : 0)}, 98 116, 140 116
                C 182 116, 208 ${128 + (dir < 0 ? shoulderDrop : 0)}, 212 166 Z`}
            fill="#9BA49E"
          />
          {/* Clavicle line */}
          <path
            d="M 96 126 Q 140 133 184 126"
            fill="none"
            stroke="#87918B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Glowing Stretched Upper Trapezius Muscle Band hugging neck-to-shoulder */}
          <path
            d={`M ${mastoidX.toFixed(1)} ${mastoidY.toFixed(1)}
                Q ${(mastoidX + acromionX) / 2 + (dir < 0 ? -4 : 4)} ${(mastoidY + acromionY) / 2 + 6}
                  ${acromionX} ${acromionY.toFixed(1)}`}
            fill="none"
            stroke="#1E5B49"
            strokeWidth={4.8 + wave * 2.2}
            strokeLinecap="round"
            opacity={0.68 + wave * 0.32}
          />

          {/* Opposite Shoulder Downward Depression Cue */}
          <g transform={`translate(${stretchedSideX}, 134)`}>
            <path
              d="M 0 0 L 0 18 M -4.5 13 L 0 18 L 4.5 13"
              fill="none"
              stroke="#2B6486"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    );
  }

  // Phase 3 ("relax"): Chest Opener & Scapular Retraction (十指交扣扩胸展肩)
  const openAmt = 0.35 + 0.65 * Math.sin(progress * Math.PI);

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        {/* Expanding Chest Breath Halo */}
        <circle
          cx="140"
          cy="116"
          r={36 + openAmt * 22}
          fill="#1E5B49"
          fillOpacity={0.12 + openAmt * 0.12}
        />

        {/* Neck & Head seamlessly connected */}
        <rect x="132" y="64" width="16" height="34" rx="8" fill="#6A746E" />
        <circle cx="140" cy="48" r="19" fill="#525B56" />

        {/* Rounded Upper Torso */}
        <path
          d="M 104 164 L 106 104 Q 108 90 124 90 L 156 90 Q 172 90 174 104 L 176 164 Z"
          fill="#78827C"
        />

        {/* Arms opening wide & rolling shoulders back */}
        <path
          d={`M 112 98 Q ${82 - openAmt * 18} 106 ${66 - openAmt * 14} ${126 - openAmt * 12}`}
          fill="none"
          stroke="#525B56"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={`M 168 98 Q ${198 + openAmt * 18} 106 ${214 + openAmt * 14} ${126 - openAmt * 12}`}
          fill="none"
          stroke="#525B56"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Chest expansion arrows */}
        <path
          d={`M 126 116 L ${104 - openAmt * 8} 116 M ${110 - openAmt * 8} 111 L ${104 - openAmt * 8} 116 L ${110 - openAmt * 8} 121`}
          fill="none"
          stroke="#1E5B49"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M 154 116 L ${176 + openAmt * 8} 116 M ${170 + openAmt * 8} 111 L ${176 + openAmt * 8} 116 L ${170 + openAmt * 8} 121`}
          fill="none"
          stroke="#1E5B49"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 6. 科学饮水打卡：立体高透玻璃水杯 + 双层流体波浪 + 气泡升腾
 * ============================================================================ */
export const HydrationCupSvg: React.FC<{ ratio: number; compact?: boolean }> = ({
  ratio,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, "");
  const clamped = Math.min(1, Math.max(0.12, ratio));
  const waterTop = 122 - clamped * 76;

  return (
    <div
      className={`relative flex items-center justify-center mx-auto select-none ${
        compact ? "w-16 h-16 shrink-0" : "w-44 h-36"
      }`}
    >
      <svg viewBox="0 0 160 150" className="w-full h-full">
        <defs>
          <clipPath id={`glass-${uid}`}>
            <path d="M 42 26 L 118 26 L 106 122 Q 104 130 95 130 L 65 130 Q 56 130 54 122 Z" />
          </clipPath>
          <linearGradient id={`water-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2B6486" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Liquid + dual wave layers clipped to glass interior */}
        <g clipPath={`url(#glass-${uid})`}>
          {/* Back wave */}
          <path
            d={`M 30 ${waterTop} Q 62 ${waterTop - 6} 88 ${waterTop} T 136 ${waterTop} L 136 140 L 30 140 Z`}
            fill="#35789E"
            fillOpacity="0.45"
          />
          {/* Front wave */}
          <path
            d={`M 30 ${waterTop + 2} Q 58 ${waterTop + 7} 86 ${waterTop + 1} T 136 ${waterTop + 2} L 136 140 L 30 140 Z`}
            fill={`url(#water-${uid})`}
          />
          {/* Rising water bubbles */}
          <circle cx="72" cy={Math.min(120, waterTop + 22)} r="2.6" fill="#E0F2FE" opacity="0.65" />
          <circle cx="88" cy={Math.min(122, waterTop + 36)} r="1.8" fill="#E0F2FE" opacity="0.55" />
          <circle cx="78" cy={Math.min(124, waterTop + 48)} r="2.2" fill="#E0F2FE" opacity="0.45" />
        </g>

        {/* Glass tumbler body outline */}
        <path
          d="M 42 26 L 118 26 L 106 122 Q 104 130 95 130 L 65 130 Q 56 130 54 122 Z"
          fill="rgba(255,255,255,0.55)"
          stroke="#2B6486"
          strokeOpacity="0.7"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Top glass rim ellipse */}
        <ellipse
          cx="80"
          cy="26"
          rx="38"
          ry="5.5"
          fill="rgba(186,230,253,0.12)"
          stroke="#3B7A9E"
          strokeOpacity="0.75"
          strokeWidth="2"
        />
        {/* Specular glass reflection highlight */}
        <path
          d="M 52 38 L 60 116"
          stroke="#FFFFFF"
          strokeOpacity="0.75"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
