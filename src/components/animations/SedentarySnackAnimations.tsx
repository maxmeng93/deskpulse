import React, { useId } from "react";
import { PhaseCue } from "../../types";

function smoothStep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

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
  const nx = bendSign * uy;
  const ny = -bendSign * ux;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return {
    kx: hx + a * ux + h * nx,
    ky: hy + a * uy + h * ny,
  };
}

/* ============================================================================
 * 1. 餐后椅式起坐控糖 (Chair Sit-to-Stand & Hover Half-Squat)
 * ============================================================================ */
export const ChairSquatSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  en?: boolean;
}> = ({ cue, progress, modeId, en = false }) => {
  const uid = useId().replace(/:/g, "");
  const isHoverMode = modeId === "squat-hover";

  // standRatio: 0 = seated/hover-low, 1 = full standing hip lock
  const standRatio = isHoverMode
    ? cue === "contract"
      ? 1 - 0.72 * easeOutCubic(progress)
      : cue === "hold"
        ? 0.28 + 0.03 * Math.sin(progress * Math.PI * 2)
        : 0.28 + 0.72 * smoothStep(progress)
    : cue === "contract"
      ? easeOutCubic(progress)
      : cue === "hold"
        ? 1
        : 1 - smoothStep(progress);

  // Planted ankle on floor
  const ankleX = 160;
  const ankleY = 152;

  // Hip moves from seated/hover position (108, 108) to tall standing (154, 78)
  const lowHipX = isHoverMode ? 114 : 106;
  const lowHipY = isHoverMode ? 102 : 108;
  const hipX = lowHipX + (154 - lowHipX) * standRatio;
  const hipY = lowHipY + (78 - lowHipY) * standRatio;

  const { kx: kneeX, ky: kneeY } = solveTwoBoneIK(
    hipX,
    hipY,
    ankleX,
    ankleY,
    44,
    44,
    1
  );

  // Torso leans forward slightly during squat counterbalance, stands vertical at top
  const leanX = (1 - standRatio) * 16;
  const shoulderX = hipX + leanX;
  const shoulderY = hipY - 38;

  // Arms reach forward for balance when squatting, relax by sides when standing
  const handX = shoulderX + 12 + (1 - standRatio) * 32;
  const handY = shoulderY + 26 - (1 - standRatio) * 20;
  const elbowX = (shoulderX + handX) / 2 - 4;
  const elbowY = (shoulderY + handY) / 2 + 5;

  const activeMetabolic = isHoverMode ? standRatio < 0.5 : standRatio > 0.65;
  const accent = activeMetabolic ? "#1E5B49" : "#2B6486";

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`sqBg-${uid}`} cx="52%" cy="56%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#sqBg-${uid})`} />

        {/* Mode tag */}
        <g transform="translate(16, 12)">
          <rect
            width="86"
            height="18"
            rx="9"
            fill="rgba(255,255,255,0.88)"
            stroke="rgba(148,163,184,0.22)"
          />
          <text
            x="43"
            y="12.5"
            textAnchor="middle"
            className="fill-[#3C423E] text-[9.5px] font-medium"
          >
            {isHoverMode
              ? en
                ? "45° Hover"
                : "悬停半蹲"
              : en
                ? "Sit-to-Stand"
                : "椅式起坐"}
          </text>
        </g>

        {/* Floor */}
        <line
          x1="34"
          y1="158"
          x2="246"
          y2="158"
          stroke="#9BA49E"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Ergonomic Chair on Left */}
        <g>
          <path
            d="M 68 58 C 65 78, 68 96, 74 114"
            fill="none"
            stroke="#9BA49E"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <rect x="72" y="113" width="52" height="8" rx="4" fill="#9BA49E" />
          <line x1="96" y1="121" x2="96" y2="148" stroke="#B4BCB7" strokeWidth="4.5" />
          <path
            d="M 76 154 L 96 148 L 116 154"
            fill="none"
            stroke="#B4BCB7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>

        {/* Hover gap indicator in Pro Hover mode */}
        {isHoverMode && standRatio < 0.5 && (
          <line
            x1="100"
            y1="110"
            x2="128"
            y2="110"
            stroke="#1E5B49"
            strokeWidth="1.6"
            strokeDasharray="2.5 2.5"
          />
        )}

        {/* Back shadow leg */}
        <path
          d={`M ${(hipX - 4).toFixed(1)} ${(hipY - 2).toFixed(1)} L ${(kneeX - 5).toFixed(1)} ${(kneeY - 2).toFixed(1)} L ${ankleX - 5} ${ankleY}`}
          fill="none"
          stroke="#87918B"
          strokeOpacity="0.45"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Glute activation aura */}
        <circle
          cx={hipX - 4}
          cy={hipY + 2}
          r={activeMetabolic ? 13 : 9}
          fill={accent}
          fillOpacity={activeMetabolic ? 0.36 : 0.14}
        />

        {/* Thigh + Glowing Quadriceps Metabolic Sink */}
        <line
          x1={hipX}
          y1={hipY}
          x2={kneeX}
          y2={kneeY}
          stroke="#525B56"
          strokeWidth="12.5"
          strokeLinecap="round"
        />
        <line
          x1={hipX + 2}
          y1={hipY - 2}
          x2={kneeX + 1}
          y2={kneeY - 2}
          stroke={accent}
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity={activeMetabolic ? 0.92 : 0.45}
        />

        {/* Lower Leg & Planted Foot */}
        <path
          d={`M ${kneeX.toFixed(1)} ${kneeY.toFixed(1)} L ${ankleX} ${ankleY} L ${ankleX + 18} ${ankleY + 2}`}
          fill="none"
          stroke="#525B56"
          strokeWidth="10.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Torso & Head */}
        <line
          x1={hipX}
          y1={hipY}
          x2={shoulderX}
          y2={shoulderY}
          stroke="#6A746E"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        <circle cx={shoulderX + 2} cy={shoulderY - 14} r="9.5" fill="#525B56" />

        {/* Counterbalance Arm */}
        <path
          d={`M ${shoulderX.toFixed(1)} ${(shoulderY + 3).toFixed(1)} L ${elbowX.toFixed(1)} ${elbowY.toFixed(1)} L ${handX.toFixed(1)} ${handY.toFixed(1)}`}
          fill="none"
          stroke="#3E4642"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Vertical Drive / Glute Lock Cue */}
        <g transform="translate(198, 52)">
          <path
            d={
              standRatio > 0.5
                ? "M 12 34 L 12 8 M 7 14 L 12 8 L 17 14"
                : "M 12 8 L 12 34 M 7 28 L 12 34 L 17 28"
            }
            fill="none"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="12"
            y="48"
            textAnchor="middle"
            fill={accent}
            className="text-[9.5px] font-semibold"
          >
            {activeMetabolic ? (en ? "GLUT4" : "臀腿激活") : en ? "Control" : "慢落触椅"}
          </text>
        </g>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 2. 髂腰肌与髋前链松解 (Desk-Assisted Lunge & Seated Edge Hip Drop)
 * ============================================================================ */
export const HipFlexorSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
  en?: boolean;
}> = ({ cue, progress, modeId, phaseIndex = 0, en = false }) => {
  const uid = useId().replace(/:/g, "");
  const isSeatedDrop = modeId === "hip-chair-drop";
  const wave = Math.sin(progress * Math.PI);
  const isSwitchPhase = !isSeatedDrop && cue === "relax";
  const isRightSide = isSeatedDrop ? phaseIndex % 2 === 1 : phaseIndex >= 2;

  const lungeShift = isSwitchPhase ? (1 - smoothStep(progress)) * 4 : 4 + wave * 6;

  if (isSeatedDrop) {
    // Seated on edge of office chair, active leg dropped backward to open anterior hip
    const hipX = 142;
    const hipY = 98;
    const dropKneeX = 120 - wave * 6;
    const dropKneeY = 140 + wave * 4;
    const backFootX = 88 - wave * 5;
    const backFootY = 152;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`hfSeat-${uid}`} cx="50%" cy="56%" r="48%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#hfSeat-${uid})`} />

          {/* Side tag */}
          <g transform="translate(16, 12)">
            <rect
              width="78"
              height="18"
              rx="9"
              fill="rgba(255,255,255,0.88)"
              stroke="rgba(148,163,184,0.22)"
            />
            <text
              x="39"
              y="12.5"
              textAnchor="middle"
              className="fill-[#3C423E] text-[9.5px] font-medium"
            >
              {isRightSide ? (en ? "Right Hip" : "右侧展髋") : en ? "Left Hip" : "左侧展髋"}
            </text>
          </g>

          <line x1="34" y1="158" x2="246" y2="158" stroke="#9BA49E" strokeWidth="2.5" />

          {/* Chair cushion perched on edge */}
          <rect x="104" y="104" width="52" height="8" rx="4" fill="#9BA49E" />
          <line x1="128" y1="112" x2="128" y2="156" stroke="#B4BCB7" strokeWidth="4.5" />

          {/* Supporting front leg planted forward */}
          <path
            d={`M ${hipX} ${hipY} L 184 102 L 188 154 L 202 155`}
            fill="none"
            stroke="#87918B"
            strokeWidth="10.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Dropped trailing leg opening anterior hip */}
          <path
            d={`M ${hipX} ${hipY} L ${dropKneeX.toFixed(1)} ${dropKneeY.toFixed(1)} L ${backFootX.toFixed(1)} ${backFootY}`}
            fill="none"
            stroke="#525B56"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Tall upright torso */}
          <line x1={hipX} y1={hipY} x2={hipX} y2={56} stroke="#6A746E" strokeWidth="13" strokeLinecap="round" />
          <circle cx={hipX + 1} cy={41} r="9.5" fill="#525B56" />

          {/* Glowing Iliopsoas Band (Lumbar -> Anterior Hip -> Upper Thigh) */}
          <path
            d={`M ${hipX - 2} 76 Q ${hipX + 8} 98 ${(dropKneeX + 12).toFixed(1)} 118`}
            fill="none"
            stroke="#1E5B49"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx={hipX + 3} cy={98} r={7 + wave * 2.5} fill="#1E5B49" fillOpacity="0.32" />
        </svg>
      </div>
    );
  }

  // Standing Desk/Chair-Assisted Split Lunge with Posterior Pelvic Tilt cue
  const hipX = 142 + lungeShift;
  const hipY = 94 + lungeShift * 0.35;
  const frontKneeX = 178 + lungeShift * 0.5;
  const frontFootX = 180;
  const backKneeX = 112 + lungeShift * 0.25;
  const backFootX = 82;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`hfBg-${uid}`} cx="50%" cy="56%" r="50%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#hfBg-${uid})`} />

        {/* Side badge */}
        <g transform="translate(16, 12)">
          <rect
            width="82"
            height="18"
            rx="9"
            fill="rgba(255,255,255,0.88)"
            stroke="rgba(148,163,184,0.22)"
          />
          <text
            x="41"
            y="12.5"
            textAnchor="middle"
            className="fill-[#3C423E] text-[9.5px] font-medium"
          >
            {isSwitchPhase
              ? en
                ? "Switch"
                : "换边站稳"
              : isRightSide
                ? en
                  ? "Right Iliopsoas"
                  : "右侧髂腰肌"
                : en
                  ? "Left Iliopsoas"
                  : "左侧髂腰肌"}
          </text>
        </g>

        <line x1="34" y1="158" x2="246" y2="158" stroke="#9BA49E" strokeWidth="2.5" />

        {/* Desk support on Right */}
        <rect x="202" y="88" width="44" height="5" rx="2.5" fill="#9BA49E" />
        <line x1="234" y1="93" x2="234" y2="158" stroke="#B4BCB7" strokeWidth="4" />

        {/* Front support leg */}
        <path
          d={`M ${hipX.toFixed(1)} ${hipY.toFixed(1)} L ${frontKneeX.toFixed(1)} 122 L ${frontFootX} 154 L ${frontFootX + 14} 155`}
          fill="none"
          stroke="#87918B"
          strokeWidth="10.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Trailing stretched leg */}
        <path
          d={`M ${hipX.toFixed(1)} ${hipY.toFixed(1)} L ${backKneeX.toFixed(1)} 128 L ${backFootX} 154`}
          fill="none"
          stroke="#525B56"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Tall neutral torso (no lumbar hyperextension) */}
        <line
          x1={hipX}
          y1={hipY}
          x2={hipX + 1}
          y2={hipY - 40}
          stroke="#6A746E"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        <circle cx={hipX + 3} cy={hipY - 54} r="9.5" fill="#525B56" />

        {/* Light fingertip balance on desk */}
        <path
          d={`M ${(hipX + 3).toFixed(1)} ${(hipY - 34).toFixed(1)} L ${(hipX + 26).toFixed(1)} ${(hipY - 14).toFixed(1)} L 206 88`}
          fill="none"
          stroke="#525B56"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Glowing Stretched Iliopsoas Band across Anterior Hip */}
        <path
          d={`M ${(hipX - 1).toFixed(1)} ${(hipY - 18).toFixed(1)} Q ${(hipX + 5).toFixed(1)} ${(hipY + 2).toFixed(1)} ${(backKneeX + 10).toFixed(1)} 116`}
          fill="none"
          stroke="#1E5B49"
          strokeWidth={4.5 + wave * 1.5}
          strokeLinecap="round"
        />
        <circle cx={hipX + 2} cy={hipY + 2} r={8 + wave * 3} fill="#1E5B49" fillOpacity="0.3" />

        {/* Posterior Pelvic Tilt (Tailbone Tuck) Curved Cue Arrow */}
        <path
          d={`M ${(hipX - 18).toFixed(1)} ${(hipY - 4).toFixed(1)} A 14 14 0 0 0 ${(hipX - 8).toFixed(1)} ${(hipY + 14).toFixed(1)}`}
          fill="none"
          stroke="#2B6486"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x={hipX - 36}
          y={hipY + 2}
          textAnchor="end"
          className="fill-[#2B6486] text-[9.5px] font-semibold"
        >
          {en ? "Tuck Pelvis" : "微卷尾骨"}
        </text>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 3. 胸椎旋转与靠墙天使开胸 (Seated Thoracic Twist & Wall Angel Slide)
 * ============================================================================ */
export const ThoracicRotationSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
  en?: boolean;
}> = ({ cue, progress, modeId, phaseIndex = 0, en = false }) => {
  const uid = useId().replace(/:/g, "");

  // Mode B: Wall Angel Slide (W <-> Y against wall)
  if (modeId === "thoracic-wall-angel") {
    const slideUp =
      cue === "contract" ? smoothStep(progress) : 1 - smoothStep(progress);
    const elbowY = 104 - slideUp * 22;
    const elbowSpread = 40 + slideUp * 6;
    const wristY = 72 - slideUp * 38;
    const wristSpread = 46 + slideUp * 12;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`waBg-${uid}`} cx="50%" cy="52%" r="48%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#waBg-${uid})`} />

          {/* Architectural Wall Grid Lines */}
          {[76, 108, 140, 172, 204].map((wx) => (
            <line
              key={wx}
              x1={wx}
              y1="20"
              x2={wx}
              y2="164"
              stroke="#9BA49E"
              strokeOpacity="0.25"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          ))}

          {/* Torso & Head flush with wall */}
          <circle cx="140" cy="48" r="13" fill="#525B56" />
          <rect x="134" y="60" width="12" height="14" rx="6" fill="#6A746E" />
          <path d="M 110 74 Q 140 70 170 74 L 164 162 L 116 162 Z" fill="#87918B" />

          {/* Pectoral open & lower-trap diamond glow */}
          <polygon
            points="140,80 156,102 140,128 124,102"
            fill="#1E5B49"
            fillOpacity={0.22 + slideUp * 0.35}
          />

          {/* Left & Right Cactus Arms gliding from W to Y along wall */}
          <path
            d={`M 112 80 L ${140 - elbowSpread} ${elbowY.toFixed(1)} L ${140 - wristSpread} ${wristY.toFixed(1)}`}
            fill="none"
            stroke="#3E4642"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M 168 80 L ${140 + elbowSpread} ${elbowY.toFixed(1)} L ${140 + wristSpread} ${wristY.toFixed(1)}`}
            fill="none"
            stroke="#3E4642"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Wall contact wrist points */}
          <circle cx={140 - wristSpread} cy={wristY} r="3.5" fill="#1E5B49" />
          <circle cx={140 + wristSpread} cy={wristY} r="3.5" fill="#1E5B49" />
        </svg>
      </div>
    );
  }

  // Mode A: Seated Cross-Knee Thoracic Rotation (Pelvis Locked, Ribcage Twisting)
  const isTwistPhase = cue === "hold";
  const dir = phaseIndex === 3 ? 1 : phaseIndex === 1 ? -1 : 0; // -1 = Left twist, +1 = Right twist
  const twistAmt = isTwistPhase ? easeOutCubic(Math.min(1, progress * 1.5)) : 0;
  const elongate = !isTwistPhase ? smoothStep(progress) * 5 : 4;

  // Perspective foreshortening of left/right shoulders during rotation
  const leftShoulderX = 110 + dir * twistAmt * 14;
  const rightShoulderX = 170 + dir * twistAmt * 14;
  const shoulderY = 74 - elongate;
  const targetKneeX = dir < 0 ? 120 : 160;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`trBg-${uid}`} cx="50%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#trBg-${uid})`} />

        {/* Central Spinal Axis */}
        <line
          x1="140"
          y1="16"
          x2="140"
          y2="164"
          stroke="#1E5B49"
          strokeOpacity="0.32"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />

        {/* Chair & Locked Pelvis / Forward-Pointing Knees */}
        <rect x="102" y="130" width="76" height="8" rx="4" fill="#9BA49E" />
        <path
          d="M 120 128 L 120 162 M 160 128 L 160 162"
          stroke="#6A746E"
          strokeWidth="11"
          strokeLinecap="round"
        />
        {/* Stationary Pelvis Lock Bar */}
        <rect
          x="114"
          y="118"
          width="52"
          height="12"
          rx="6"
          fill="#2B6486"
          fillOpacity="0.24"
          stroke="#2B6486"
          strokeWidth="1.4"
        />

        {/* Rotating Upper Torso / Ribcage */}
        <polygon
          points={`${leftShoulderX.toFixed(1)},${shoulderY.toFixed(1)} ${rightShoulderX.toFixed(1)},${shoulderY.toFixed(1)} 158,120 122,120`}
          fill="#78827C"
        />

        {/* Helical Thoracic Rotation Orbit Ring */}
        <ellipse
          cx="140"
          cy="95"
          rx="38"
          ry="11"
          fill="none"
          stroke={isTwistPhase ? "#1E5B49" : "#2B6486"}
          strokeWidth="2.2"
          strokeDasharray={isTwistPhase ? "none" : "4 4"}
          opacity={isTwistPhase ? 0.88 : 0.45}
        />
        {isTwistPhase && (
          <circle
            cx={140 + dir * 34}
            cy="95"
            r="4.2"
            fill="#1E5B49"
          />
        )}

        {/* Cross-Body Hand Anchored on Opposite Knee */}
        {isTwistPhase ? (
          <>
            <path
              d={`M ${(dir < 0 ? rightShoulderX : leftShoulderX).toFixed(1)} ${(shoulderY + 4).toFixed(1)} Q 140 104 ${targetKneeX} 128`}
              fill="none"
              stroke="#3E4642"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d={`M ${(dir < 0 ? leftShoulderX : rightShoulderX).toFixed(1)} ${(shoulderY + 4).toFixed(1)} L ${(140 + dir * 44).toFixed(1)} 114`}
              fill="none"
              stroke="#525B56"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d={`M 110 ${(shoulderY + 4).toFixed(1)} L 118 126 M 170 ${(shoulderY + 4).toFixed(1)} L 162 126`}
            fill="none"
            stroke="#525B56"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        )}

        {/* Head turning gently in sync with thoracic spine */}
        <circle
          cx={140 + dir * twistAmt * 9}
          cy={48 - elongate}
          r="12"
          fill="#525B56"
        />
        <circle
          cx={140 + dir * twistAmt * 15}
          cy={48 - elongate}
          r="2.6"
          fill="#1E5B49"
        />

        {/* Pelvis Lock / Axial Lift Label */}
        <text
          x="218"
          y="128"
          textAnchor="middle"
          className="fill-[#2B6486] text-[9.5px] font-semibold"
        >
          {en ? "Pelvis Still" : "骨盆固定"}
        </text>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 4. 桌下踝泵与坐骨神经滑动 (Under-Desk Ankle Pump & Seated Sciatic Flossing)
 * ============================================================================ */
export const AnklePumpSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
  en?: boolean;
}> = ({ cue, progress, modeId, phaseIndex = 0, en = false }) => {
  const uid = useId().replace(/:/g, "");

  // Mode B: Seated Sciatic Nerve Flossing (Knee Extend + Dorsiflex + Chin Lift in Sync)
  if (modeId === "ankle-sciatic-floss") {
    const extend =
      cue === "contract" ? easeOutCubic(progress) : 1 - smoothStep(progress);
    const isRight = phaseIndex >= 2;

    const hipX = 96;
    const hipY = 104;
    const kneeX = 148;
    const kneeY = 104;

    // Shin swings from vertical (90° flexion) to horizontal extended (170°)
    const shinDeg = 82 - extend * 70; // 82° down -> 12° nearly horizontal!
    const shinRad = (shinDeg * Math.PI) / 180;
    const ankleX = kneeX + Math.cos(shinRad) * 48;
    const ankleY = kneeY + Math.sin(shinRad) * 48;

    // Foot dorsiflexes upward relative to shin when extended
    const footRad = shinRad - (0.95 + extend * 0.45);
    const toeX = ankleX + Math.cos(footRad) * 20;
    const toeY = ankleY + Math.sin(footRad) * 20;

    // Head lifts slightly on extend (flossing, NOT tensioning!), nods slightly on relax
    const headPitchY = -extend * 5 + (1 - extend) * 3;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`scBg-${uid}`} cx="52%" cy="54%" r="50%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#scBg-${uid})`} />

          <g transform="translate(168, 12)">
            <rect
              width="92"
              height="18"
              rx="9"
              fill="rgba(255,255,255,0.88)"
              stroke="rgba(148,163,184,0.22)"
            />
            <text
              x="46"
              y="12.5"
              textAnchor="middle"
              className="fill-[#3C423E] text-[9.5px] font-medium"
            >
              {isRight
                ? en
                  ? "Right Sciatic"
                  : "右侧神经滑动"
                : en
                  ? "Left Sciatic"
                  : "左侧神经滑动"}
            </text>
          </g>

          <line x1="32" y1="160" x2="248" y2="160" stroke="#9BA49E" strokeWidth="2.5" />

          {/* Chair */}
          <path d="M 66 52 C 63 74, 66 94, 72 112" fill="none" stroke="#9BA49E" strokeWidth="6" strokeLinecap="round" />
          <rect x="70" y="110" width="58" height="8" rx="4" fill="#9BA49E" />
          <line x1="96" y1="118" x2="96" y2="158" stroke="#B4BCB7" strokeWidth="4.5" />

          {/* Seated Torso & Synced Head Lift */}
          <line x1={hipX} y1={hipY} x2="94" y2="58" stroke="#6A746E" strokeWidth="13" strokeLinecap="round" />
          <circle cx="96" cy={42 + headPitchY} r="10" fill="#525B56" />
          {/* Gaze direction vector showing gentle upward gaze sync */}
          <path
            d={`M 108 ${(41 + headPitchY).toFixed(1)} L 128 ${(41 + headPitchY - extend * 7).toFixed(1)}`}
            stroke="#2B6486"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="2 2"
          />

          {/* Thigh + Extending Shin + Dorsiflexed Foot */}
          <path
            d={`M ${hipX} ${hipY} L ${kneeX} ${kneeY} L ${ankleX.toFixed(1)} ${ankleY.toFixed(1)} L ${toeX.toFixed(1)} ${toeY.toFixed(1)}`}
            fill="none"
            stroke="#525B56"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Continuous Glowing Sciatic Nerve Pathway (Lumbar -> Posterior Thigh -> Ankle) */}
          <path
            d={`M 91 84 Q 90 110 ${kneeX - 2} ${kneeY + 4} L ${(ankleX - 2).toFixed(1)} ${(ankleY + 2).toFixed(1)}`}
            fill="none"
            stroke={extend > 0.4 ? "#1E5B49" : "#2B6486"}
            strokeWidth="2.8"
            strokeDasharray="5 3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Mode A: Under-Desk Bidirectional Ankle Pump (Dorsiflex +28° <-> Plantarflex -34° <-> Circle)
  const isDorsi = cue === "contract";
  const isPlantar = cue === "hold";
  const footDeg = isDorsi
    ? -10 - easeOutCubic(progress) * 28 // pull toes strongly toward shin
    : isPlantar
      ? -38 + easeOutCubic(progress) * 66 // point toes forward/down (+28°)
      : Math.sin(progress * Math.PI * 2) * 24;

  const kneeX = 96;
  const kneeY = 86;
  const ankleX = 166;
  const ankleY = 128;
  const accent = isDorsi ? "#2B6486" : "#1E5B49";

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`apBg-${uid}`} cx="55%" cy="58%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#apBg-${uid})`} />

        {/* Discreet Under-Desk Tag */}
        <g transform="translate(16, 12)">
          <rect
            width="88"
            height="18"
            rx="9"
            fill="rgba(255,255,255,0.88)"
            stroke="rgba(148,163,184,0.22)"
          />
          <text
            x="44"
            y="12.5"
            textAnchor="middle"
            className="fill-[#3C423E] text-[9.5px] font-medium"
          >
            {en ? "Under-Desk" : "桌下隐蔽"}
          </text>
        </g>

        {/* Subtle Desk Overhang & Floor */}
        <rect x="138" y="42" width="114" height="5" rx="2.5" fill="#9BA49E" opacity="0.75" />
        <line x1="238" y1="47" x2="238" y2="158" stroke="#B4BCB7" strokeWidth="4" opacity="0.75" />
        <line x1="28" y1="158" x2="254" y2="158" stroke="#9BA49E" strokeWidth="2.5" />

        {/* Seated Thigh & Extended Shin under desk */}
        <path
          d={`M 48 88 L ${kneeX} ${kneeY} L ${ankleX} ${ankleY}`}
          fill="none"
          stroke="#6A746E"
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Anterior Tibialis (Dorsiflex) vs Posterior Venous Calf Pump (Plantarflex) Glow */}
        <path
          d={
            isDorsi
              ? `M ${kneeX + 10} ${kneeY + 1} Q 136 98 ${ankleX - 4} ${ankleY - 6}`
              : `M ${kneeX + 4} ${kneeY + 10} Q 126 124 ${ankleX - 10} ${ankleY + 4}`
          }
          fill="none"
          stroke={accent}
          strokeWidth="4.8"
          strokeLinecap="round"
        />

        {/* Venous Return Particles streaming up the lower leg */}
        {[0, 1].map((idx) => {
          const t = ((progress + idx * 0.5) % 1);
          const px = ankleX - t * (ankleX - kneeX) * 0.82;
          const py = ankleY - t * (ankleY - kneeY) * 0.82;
          return <circle key={idx} cx={px} cy={py} r="2.3" fill="#1E5B49" opacity={1 - t * 0.5} />;
        })}

        {/* Ankle Circle Guide in Relax Phase */}
        {cue === "relax" && (
          <circle
            cx={ankleX}
            cy={ankleY}
            r="34"
            fill="none"
            stroke="#2B6486"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
        )}

        {/* Articulated Foot Pivoting around Ankle (166, 128) */}
        <g
          style={{
            transform: `rotate(${footDeg.toFixed(1)}deg)`,
            transformOrigin: `${ankleX}px ${ankleY}px`,
          }}
        >
          <path
            d={`M ${ankleX - 6} ${ankleY + 6} L ${ankleX + 32} ${ankleY - 4} Q ${ankleX + 38} ${ankleY - 6} ${ankleX + 36} ${ankleY - 12}`}
            fill="none"
            stroke="#3E4642"
            strokeWidth="10.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <circle cx={ankleX} cy={ankleY} r="4.5" fill={accent} />
      </svg>
    </div>
  );
};
