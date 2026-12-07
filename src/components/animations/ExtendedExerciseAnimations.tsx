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

/* ============================================================================
 * 1. 颈椎深度康复操：麦肯基收下巴 / 四向手掌等长抗阻 / 斜方肌与肩胛提肌精准拉伸
 * ============================================================================ */
export const CervicalMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
  en?: boolean;
}> = ({ cue, progress, modeId, phaseIndex = 0, en = false }) => {
  const uid = useId().replace(/:/g, "");
  const wave = Math.sin(progress * Math.PI);

  // Mode D: Suboccipital Skull-Base Release (枕下肌群静压松解)
  if (modeId === "cervical-suboccipital") {
    const press =
      cue === "contract"
        ? easeOutCubic(progress)
        : cue === "hold"
          ? 0.88 + 0.12 * Math.sin(progress * Math.PI * 2)
          : 1 - smoothStep(progress);
    const nodDeg = -press * 4.5; // slight gentle chin nod into thumb cradle

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`subBg-${uid}`} cx="48%" cy="46%" r="48%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#subBg-${uid})`} />

          {/* Upper Torso & Relaxed Neck */}
          <path
            d="M 112 164 C 112 132, 122 116, 138 116 C 154 116, 164 132, 164 164 Z"
            fill="#78827C"
          />
          <line
            x1="138"
            y1="118"
            x2="136"
            y2="72"
            stroke="#87918B"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Glowing Suboccipital Triangle Zone at Skull Base (C0-C1-C2) */}
          <polygon
            points="120,62 135,66 130,82"
            fill="#1E5B49"
            fillOpacity={0.3 + press * 0.52}
          />
          {press > 0.3 && (
            <circle
              cx="127"
              cy="69"
              r={8 + press * 6}
              fill="none"
              stroke="#1E5B49"
              strokeWidth="1.6"
              opacity={0.35 + press * 0.45}
            />
          )}

          {/* Side-Profile Head gently resting back into thumbs */}
          <g
            style={{
              transform: `rotate(${nodDeg.toFixed(2)}deg)`,
              transformOrigin: "136px 70px",
            }}
          >
            <path
              d="M 116 50
                 C 116 30, 148 26, 156 40
                 C 159 46, 164 51, 163 55
                 C 161 58, 159 60, 158 66
                 C 156 72, 144 73, 134 70
                 C 122 68, 116 60, 116 50 Z"
              fill="#525B56"
            />
          </g>

          {/* Interlaced Hands + Thumb Pad gently cradling occipital ridge */}
          <path
            d={`M 134 122 L ${96 + press * 4} 96 L ${112 + press * 2} 54`}
            fill="none"
            stroke="#3E4642"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Thumb pad pressing upward-anteriorly into occipital hollow */}
          <path
            d={`M ${112 + press * 2} 66 L ${123 + press * 2} 67`}
            stroke="#2B6486"
            strokeWidth="5.5"
            strokeLinecap="round"
          />

          <text
            x="198"
            y="68"
            textAnchor="middle"
            className="fill-[#1E5B49] text-[9.5px] font-semibold"
          >
            {en ? "Skull Base" : "颅底松解"}
          </text>
        </svg>
      </div>
    );
  }

  // Mode B: Hand-Head Isometric Resistance (手掌顶头四向等长抗阻)
  if (modeId === "cervical-isometric") {
    const pulse = 0.65 + 0.35 * Math.sin(progress * Math.PI * 3);
    // phaseIndex: 0 = Forehead (前额), 1 = Occiput (脑后), 2 = Left (左侧), 3 = Right (右侧)
    const dirIdx = phaseIndex % 4;

    if (dirIdx <= 1) {
      // Side profile for Forehead (0) vs Back-of-head (1) resistance
      const isFront = dirIdx === 0;
      return (
        <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
          <svg viewBox="0 0 280 184" className="w-full h-full">
            <defs>
              <radialGradient id={`isoBg-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#isoBg-${uid})`} />

            {/* Upright Plumb Line (Head stays stationary!) */}
            <line
              x1="136"
              y1="18"
              x2="136"
              y2="164"
              stroke="#1E5B49"
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* Torso & Neck with glowing isometric muscle shield */}
            <path
              d="M 110 164 C 110 132, 120 116, 136 116 C 152 116, 162 132, 162 164 Z"
              fill="#78827C"
            />
            <line
              x1="136"
              y1="118"
              x2="136"
              y2="72"
              stroke="#1E5B49"
              strokeWidth={11 + pulse * 3}
              strokeOpacity={0.28 + pulse * 0.25}
              strokeLinecap="round"
            />
            <line
              x1="136"
              y1="118"
              x2="136"
              y2="72"
              stroke="#247A60"
              strokeWidth="8.5"
              strokeLinecap="round"
            />

            {/* Side-profile Head (facing right) */}
            <path
              d="M 116 50
                 C 116 30, 148 26, 156 40
                 C 159 46, 164 51, 163 55
                 C 161 58, 159 60, 158 66
                 C 156 72, 144 73, 134 70
                 C 122 68, 116 60, 116 50 Z"
              fill="#525B56"
            />
            <circle cx="136" cy="52" r="3.8" fill="#1E5B49" />

            {/* Stylized Hand Palm + Forearm pressing against Forehead or Occiput */}
            {isFront ? (
              <g>
                {/* Palm at forehead x=163 */}
                <path
                  d="M 164 34 L 164 56 L 184 86 L 154 116"
                  fill="none"
                  stroke="#3B7A9E"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Glowing isometric force collision ripples */}
                <circle
                  cx="162"
                  cy="44"
                  r={6 + pulse * 4}
                  fill="none"
                  stroke="#247A60"
                  strokeWidth="2"
                />
                {/* Opposing force arrows: Head -> <- Hand */}
                <path
                  d="M 142 44 L 156 44 M 151 40 L 156 44 L 151 48"
                  fill="none"
                  stroke="#1E5B49"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 184 44 L 169 44 M 174 40 L 169 44 L 174 48"
                  fill="none"
                  stroke="#2B6486"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g>
                {/* Palm cradling back of head x=114 */}
                <path
                  d="M 113 34 L 113 58 L 92 86 L 120 116"
                  fill="none"
                  stroke="#3B7A9E"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="114"
                  cy="46"
                  r={6 + pulse * 4}
                  fill="none"
                  stroke="#247A60"
                  strokeWidth="2"
                />
                <path
                  d="M 132 46 L 119 46 M 124 42 L 119 46 L 124 50"
                  fill="none"
                  stroke="#1E5B49"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 94 46 L 108 46 M 103 42 L 108 46 L 103 50"
                  fill="none"
                  stroke="#2B6486"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            )}
          </svg>
        </div>
      );
    }

    // Front view for Left (dirIdx === 2) vs Right (dirIdx === 3) Lateral Resistance
    const isLeft = dirIdx === 2;
    const handX = isLeft ? 114 : 166;
    const elbowX = isLeft ? 74 : 206;
    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* Neck with lateral stabilizer glow */}
          <rect
            x="128"
            y="76"
            width="24"
            height="46"
            rx="10"
            fill="#1E5B49"
            fillOpacity={0.22 + pulse * 0.25}
          />
          <rect x="131" y="78" width="18" height="44" rx="9" fill="#6A746E" />
          {/* Head upright */}
          <rect x="118" y="32" width="44" height="52" rx="22" fill="#525B56" />
          {/* Shoulders */}
          <path
            d="M 72 164 C 76 128, 100 116, 140 116 C 180 116, 204 128, 208 164 Z"
            fill="#9BA49E"
          />
          {/* Hand pressing temple */}
          <path
            d={`M ${isLeft ? 104 : 176} 122 L ${elbowX} 92 L ${handX} 44 L ${handX} 64`}
            fill="none"
            stroke="#3B7A9E"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={handX}
            cy="54"
            r={6 + pulse * 3.5}
            fill="none"
            stroke="#247A60"
            strokeWidth="2"
          />
          {/* Opposing force arrows */}
          <path
            d={
              isLeft
                ? "M 136 54 L 121 54 M 126 50 L 121 54 L 126 58"
                : "M 144 54 L 159 54 M 154 50 L 159 54 L 154 58"
            }
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Mode C: Trapezius & Levator Scapulae Stretch (cervical-stretch)
  if (modeId === "cervical-stretch" || cue === "focus") {
    const dir = phaseIndex % 2 === 1 ? 1 : -1; // -1 tilts left (stretches right), +1 tilts right (stretches left)
    const isLevator = cue === "focus" || phaseIndex >= 2;
    const tiltDeg = dir * (9 + wave * 16);
    const nodY = isLevator ? 4 + wave * 5 : 0; // slight 45° downward nod toward armpit
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const shoulderDrop = wave * 4;
    const stretchedSideX = dir < 0 ? 182 : 98;

    const attachLocalX = dir < 0 ? 10 : -10;
    const attachLocalY = -36 + nodY;
    const mastoidX =
      140 + attachLocalX * Math.cos(tiltRad) - attachLocalY * Math.sin(tiltRad);
    const mastoidY =
      118 + attachLocalX * Math.sin(tiltRad) + attachLocalY * Math.cos(tiltRad);
    const acromionX = dir < 0 ? (isLevator ? 168 : 184) : isLevator ? 112 : 96;
    const acromionY = 123 + shoulderDrop;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <g
            style={{
              transform: `translateY(${nodY.toFixed(1)}px) rotate(${tiltDeg.toFixed(1)}deg)`,
              transformOrigin: "140px 118px",
            }}
          >
            <rect x="131" y="76" width="18" height="48" rx="9" fill="#6A746E" />
            <circle cx="116" cy="60" r="4.5" fill="#6A746E" />
            <circle cx="164" cy="60" r="4.5" fill="#6A746E" />
            <rect x="118" y="30" width="44" height="54" rx="22" fill="#525B56" />
            {isLevator && (
              <circle
                cx={dir < 0 ? 130 : 150}
                cy="62"
                r="2.8"
                fill="#35789E"
              />
            )}
          </g>

          <path
            d={`M 68 166
                C 72 ${128 + (dir > 0 ? shoulderDrop : 0)}, 98 116, 140 116
                C 182 116, 208 ${128 + (dir < 0 ? shoulderDrop : 0)}, 212 166 Z`}
            fill="#9BA49E"
          />
          <path
            d="M 96 126 Q 140 133 184 126"
            fill="none"
            stroke="#87918B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Glowing Muscle Band (Upper Trapezius or Deeper Levator Scapulae) */}
          <path
            d={`M ${mastoidX.toFixed(1)} ${mastoidY.toFixed(1)}
                Q ${(mastoidX + acromionX) / 2} ${(mastoidY + acromionY) / 2 + 6}
                  ${acromionX} ${acromionY.toFixed(1)}`}
            fill="none"
            stroke={isLevator ? "#2B6486" : "#1E5B49"}
            strokeWidth={4.8 + wave * 2.2}
            strokeLinecap="round"
          />

          <g transform={`translate(${stretchedSideX}, 134)`}>
            <path
              d="M 0 0 L 0 18 M -4.5 13 L 0 18 L 4.5 13"
              fill="none"
              stroke="#2B6486"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={dir < 0 ? 18 : -18}
              y="13"
              textAnchor="middle"
              className="fill-[#2B6486] text-[9.5px] font-medium"
            >
              {en ? "Drop" : "沉肩"}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  // Default Mode A: McKenzie Horizontal Chin Tuck (麦肯基水平收下巴)
  const retract =
    cue === "contract"
      ? easeOutCubic(Math.min(1, progress * 1.4))
      : cue === "hold"
        ? 1
        : 1 - smoothStep(progress) * 0.65;
  const headShiftX = (1 - retract) * 20;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`ctBg-${uid}`} cx="50%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#ctBg-${uid})`} />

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

        {/* Amber ghost of forward-head "Turtle Neck" */}
        <g opacity="0.26" stroke="#F59E0B" fill="none" strokeWidth="1.6" strokeDasharray="3 3">
          <path d="M 126 116 Q 138 92 148 72" />
          <circle cx="152" cy="50" r="20" />
        </g>

        <path
          d="M 102 164 C 102 130, 112 114, 126 114 C 142 114, 150 132, 150 164 Z"
          fill="#78827C"
        />
        <circle cx="126" cy="122" r="9" fill="#2B6486" fillOpacity="0.45" />

        <path
          d={`M 126 116 Q ${126 + headShiftX * 0.55} 92 ${126 + headShiftX} 70`}
          fill="none"
          stroke="#247A60"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {[0.2, 0.45, 0.7, 0.92].map((t) => (
          <circle
            key={t}
            cx={126 + headShiftX * t}
            cy={114 - t * 42}
            r="2"
            fill="#0F172A"
          />
        ))}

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
          <circle cx="126" cy="50" r="4" fill={retract > 0.75 ? "#1E5B49" : "#2B6486"} />
        </g>

        <g>
          <path
            d="M 188 60 L 160 60 M 167 54 L 160 60 L 167 66"
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="194" y="64" className="fill-[#1E5B49] text-[10px] font-semibold">
            {en ? "Chin Tuck" : "收下巴"}
          </text>
        </g>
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
};

/* ============================================================================
 * 2. 手腕 & 手指腱鞘舒缓操：合十伸腕 / 反向屈腕 / 五指肌腱开合 / 绕腕
 * ============================================================================ */
export const WristMotionSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
}> = ({ cue, progress, modeId, phaseIndex = 0 }) => {
  const uid = useId().replace(/:/g, "");
  const wave = Math.sin(progress * Math.PI);

  // Mode C: Ulnar Nerve (Cubital Tunnel) Glide & De Quervain Thumb Mobility
  if (modeId === "wrist-ulnar-thumb") {
    // Phase 2: Thumb C-Abduction <-> Pinky-Base Opposition
    if (phaseIndex >= 2) {
      const cOpen = 0.5 + 0.5 * Math.cos(progress * Math.PI * 6); // 3 smooth cycles
      // cOpen = 1 -> wide C abduction (-58°); cOpen = 0 -> gentle touch to pinky base (+36°)
      const thumbDeg = 36 - cOpen * 94;
      const thumbRad = ((thumbDeg - 90) * Math.PI) / 180;
      const tbx = 114;
      const tby = 104;
      const ttx = tbx + Math.cos(thumbRad) * 32;
      const tty = tby + Math.sin(thumbRad) * 32;

      return (
        <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
          <svg viewBox="0 0 280 184" className="w-full h-full">
            <defs>
              <radialGradient id={`thBg-${uid}`} cx="50%" cy="54%" r="48%">
                <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#thBg-${uid})`} />

            {/* Forearm & Palm */}
            <rect x="122" y="124" width="32" height="42" rx="10" fill="#87918B" />
            <rect x="114" y="76" width="48" height="50" rx="16" fill="#525B56" />

            {/* 4 Upright Relaxed Fingers (Index -> Pinky) */}
            {[0, 1, 2, 3].map((i) => {
              const fx = 122 + i * 11;
              const flen = [34, 38, 35, 28][i];
              return (
                <line
                  key={i}
                  x1={fx}
                  y1="78"
                  x2={fx}
                  y2={78 - flen}
                  stroke="#525B56"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Glowing Radial Thumb Tendon Sheath (De Quervain relief zone) */}
            <path
              d="M 122 136 Q 114 118 114 104"
              fill="none"
              stroke="#1E5B49"
              strokeWidth="4.8"
              strokeLinecap="round"
            />

            {/* Articulated Thumb sweeping from Wide "C" to Pinky Base */}
            <line
              x1={tbx}
              y1={tby}
              x2={ttx}
              y2={tty}
              stroke="#3E4642"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <circle cx={ttx} cy={tty} r="3.2" fill="#1E5B49" />

            {/* Wide C-Arc Guide */}
            <path
              d="M 86 86 A 34 34 0 0 1 154 98"
              fill="none"
              stroke="#2B6486"
              strokeOpacity="0.38"
              strokeWidth="1.6"
              strokeDasharray="3 3"
            />
          </svg>
        </div>
      );
    }

    // Phases 0 & 1: Left / Right Ulnar Nerve (Cubital Tunnel) Glide
    const isRight = phaseIndex === 1;
    const dir = isRight ? 1 : -1;
    const glide = 0.5 - 0.5 * Math.cos(progress * Math.PI * 4); // smooth rhythmic glide
    const shX = 140 + dir * 28;
    const shY = 114;
    const elbowX = 140 + dir * (54 + glide * 14);
    const elbowY = 122 - glide * 34;
    const handX = 140 + dir * (48 - glide * 20);
    const handY = 78 - glide * 22;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`ulBg-${uid}`} cx="50%" cy="52%" r="50%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#ulBg-${uid})`} />

          {/* Head, Neck & Relaxed Torso */}
          <circle cx="140" cy="54" r="16" fill="#525B56" />
          <rect x="133" y="68" width="14" height="24" rx="7" fill="#6A746E" />
          <path
            d="M 96 164 C 100 124, 116 108, 140 108 C 164 108, 180 124, 184 164 Z"
            fill="#9BA49E"
          />

          {/* Flexing Arm gliding palm toward ear */}
          <path
            d={`M ${shX} ${shY} L ${elbowX.toFixed(1)} ${elbowY.toFixed(1)} L ${handX.toFixed(1)} ${handY.toFixed(1)}`}
            fill="none"
            stroke="#525B56"
            strokeWidth="9.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing Ulnar Nerve Path through Cubital Tunnel (Medial Elbow -> Pinky) */}
          <path
            d={`M ${shX} ${shY + 2} L ${elbowX.toFixed(1)} ${(elbowY + 2).toFixed(1)} L ${handX.toFixed(1)} ${handY.toFixed(1)}`}
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2.8"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <circle
            cx={elbowX}
            cy={elbowY}
            r={5 + glide * 3}
            fill="#1E5B49"
            fillOpacity="0.42"
          />
        </svg>
      </div>
    );
  }

  // Tendon Glide 5-finger Open <-> Fist (cue === "focus" or phaseIndex === 2)
  if (cue === "focus" && modeId !== "wrist-nerve") {
    // Oscillate smoothly between clenched fist and wide-fanned fingers 3 times
    const openAmt = 0.5 + 0.5 * Math.cos(progress * Math.PI * 6);
    const fingerAngles = [-38, -16, 0, 15, 30];
    const fingerBaseLen = [24, 34, 38, 35, 28];

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`wrGlow-${uid}`} cx="50%" cy="56%" r="48%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#wrGlow-${uid})`} />

          {/* Forearm & Carpal Tunnel Band */}
          <rect x="124" y="124" width="32" height="44" rx="10" fill="#87918B" />
          <rect
            x="121"
            y="116"
            width="38"
            height="12"
            rx="6"
            fill="#1E5B49"
            fillOpacity="0.38"
            stroke="#247A60"
            strokeWidth="1.4"
          />

          {/* Palm */}
          <rect x="116" y="76" width="48" height="44" rx="16" fill="#525B56" />

          {/* 5 Articulated Fingers curling & fanning */}
          {fingerAngles.map((deg, idx) => {
            const spreadDeg = deg * (0.35 + openAmt * 0.65);
            const rad = ((spreadDeg - 90) * Math.PI) / 180;
            const len = fingerBaseLen[idx] * (0.28 + openAmt * 0.72);
            const bx = 122 + idx * 9;
            const by = idx === 0 ? 96 : 80;
            const tx = bx + Math.cos(rad) * len;
            const ty = by + Math.sin(rad) * len;
            return (
              <g key={idx}>
                <line
                  x1={bx}
                  y1={by}
                  x2={tx}
                  y2={ty}
                  stroke="#525B56"
                  strokeWidth={idx === 0 ? 8 : 7}
                  strokeLinecap="round"
                />
                {/* Tendon glide line inside palm */}
                <line
                  x1={140}
                  y1={120}
                  x2={bx}
                  y2={by}
                  stroke="#247A60"
                  strokeWidth="1.2"
                  strokeOpacity={0.35 + openAmt * 0.45}
                />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // Prayer Wrist Stretch (phaseIndex === 0 and modeId === "wrist-carpal")
  if (modeId === "wrist-carpal" && phaseIndex === 0) {
    const pressDown = wave * 14;
    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* Left & Right Forearms + Palms pressed together in Prayer Stretch */}
          <g transform={`translate(0, ${pressDown.toFixed(1)})`}>
            {/* Forearms extending outward with glowing flexor stretch */}
            <path
              d="M 52 108 L 134 102 M 228 108 L 146 102"
              stroke="#6A746E"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M 68 114 L 132 108 M 212 114 L 148 108"
              stroke="#1E5B49"
              strokeWidth="4"
              strokeLinecap="round"
              opacity={0.55 + wave * 0.45}
            />
            {/* Pressed Left & Right Palms pointing up */}
            <path
              d="M 135 104 L 135 46 M 145 104 L 145 46"
              stroke="#3E4642"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            {/* Glowing wrist crease */}
            <circle cx="140" cy="103" r="6" fill="#247A60" fillOpacity="0.6" />
          </g>

          {/* Gentle downward press indicator */}
          <path
            d="M 140 132 L 140 152 M 134 146 L 140 152 L 146 146"
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  // Side-profile Forearm + Articulated Wrist Extension / Flexion / Rotation
  const isCircle = modeId === "wrist-carpal" && phaseIndex === 3;
  const wristDeg = isCircle
    ? Math.sin(progress * Math.PI * 2) * 32
    : cue === "contract"
      ? -12 - easeOutCubic(progress) * 38 // extend hand upward (-50°)
      : cue === "hold"
        ? 14 + wave * 34 // flex hand downward (+48°)
        : 22 * Math.sin(progress * Math.PI);

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        {/* Forearm horizontal from left to wrist pivot (156, 98) */}
        <path
          d="M 54 102 L 154 98"
          stroke="#6A746E"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Forearm muscle/nerve highlight */}
        <path
          d={
            wristDeg < 0
              ? "M 72 108 Q 114 112 152 104"
              : "M 72 92 Q 114 88 152 93"
          }
          fill="none"
          stroke="#1E5B49"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Orbital guide ring when doing wrist circles */}
        {isCircle && (
          <circle
            cx="156"
            cy="98"
            r="46"
            fill="none"
            stroke="#2B6486"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* Wrist Pivot Joint */}
        <circle cx="156" cy="98" r="8.5" fill="#1E5B49" fillOpacity="0.35" />
        <circle cx="156" cy="98" r="4.5" fill="#247A60" />

        {/* Articulated Hand + Fingers pivoting smoothly around Wrist (156, 98) */}
        <g
          style={{
            transform: `rotate(${wristDeg.toFixed(1)}deg)`,
            transformOrigin: "156px 98px",
          }}
        >
          <path
            d="M 156 98 L 194 96 L 218 95"
            stroke="#3E4642"
            strokeWidth="11"
            strokeLinecap="round"
          />
          {/* Thumb */}
          <path
            d="M 174 95 L 188 80"
            stroke="#525B56"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 3. W 字夹背 & 胸椎打开：后背视角双肩胛骨向内夹紧 / 坐姿猫牛式胸椎波浪
 * ============================================================================ */
export const UpperBackSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
}> = ({ cue, progress, modeId }) => {
  const uid = useId().replace(/:/g, "");

  // Mode B: Seated Cat-Cow Thoracic Wave (坐姿猫牛式)
  if (modeId === "upper-catcow") {
    const ext = cue === "contract" ? smoothStep(progress) : 1 - smoothStep(progress);
    // ext = 1 -> Cow (chest forward/up, thoracic extension); ext = 0 -> Cat (rounded upper back stretch)
    const spineCtrlX = 96 + (ext - 0.5) * 34;
    const headX = 98 + (ext - 0.5) * 14;
    const headY = 42 - (ext - 0.5) * 8;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* Chair seat */}
          <rect x="78" y="136" width="68" height="8" rx="4" fill="#9BA49E" />
          <line x1="108" y1="144" x2="108" y2="166" stroke="#B4BCB7" strokeWidth="5" />

          {/* Seated Thigh & Lower Leg */}
          <path
            d="M 102 128 L 164 128 L 168 164"
            fill="none"
            stroke="#87918B"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Flexible Thoracic & Lumbar Spine Curve */}
          <path
            d={`M 102 128 Q ${spineCtrlX.toFixed(1)} 88 ${headX.toFixed(1)} ${(headY + 18).toFixed(1)}`}
            fill="none"
            stroke={ext > 0.5 ? "#247A60" : "#2B6486"}
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Arms resting on knees */}
          <path
            d={`M ${headX + 2} ${headY + 24} L 132 104 L 160 124`}
            fill="none"
            stroke="#525B56"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Head */}
          <circle cx={headX + 2} cy={headY} r="11" fill="#525B56" />
        </svg>
      </div>
    );
  }

  // Mode A: Posterior View "W" Scapular Squeeze (后背视角 W 字夹紧肩胛骨缝)
  const squeeze =
    cue === "contract"
      ? easeOutCubic(progress)
      : cue === "hold"
        ? 1
        : 1 - smoothStep(progress);

  const scapShift = squeeze * 9; // left & right shoulder blades glide inward toward spine!
  const elbowDrop = squeeze * 12; // elbows tuck down & inward forming a crisp "W"

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`rhom-${uid}`} cx="50%" cy="55%" r="45%">
            <stop
              offset="0%"
              stopColor="#1E5B49"
              stopOpacity={0.18 + squeeze * 0.42}
            />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#rhom-${uid})`} />

        {/* Head & Neck (Rear View) */}
        <circle cx="140" cy="40" r="15" fill="#6A746E" />
        <rect x="134" y="52" width="12" height="20" rx="6" fill="#87918B" />

        {/* Back Torso Silhouette */}
        <path
          d="M 102 72 Q 140 68 178 72 L 170 162 L 110 162 Z"
          fill="#9BA49E"
        />

        {/* Central Thoracic Spine Line */}
        <line
          x1="140"
          y1="68"
          x2="140"
          y2="156"
          stroke="#87918B"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeDasharray="3 4"
        />

        {/* Glowing Rhomboid / Mid-Trapezius Activation Zone between Shoulder Blades */}
        <ellipse
          cx="140"
          cy="104"
          rx={16 - squeeze * 4}
          ry="24"
          fill="#1E5B49"
          fillOpacity={0.15 + squeeze * 0.55}
        />

        {/* Left & Right Triangular Shoulder Blades (Scapulae) gliding inward */}
        <polygon
          points={`${112 + scapShift},82 ${130 + scapShift},86 ${124 + scapShift},122`}
          fill="rgba(82,91,86,0.14)"
          stroke={squeeze > 0.4 ? "#1E5B49" : "#87918B"}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon
          points={`${168 - scapShift},82 ${150 - scapShift},86 ${156 - scapShift},122`}
          fill="rgba(82,91,86,0.14)"
          stroke={squeeze > 0.4 ? "#1E5B49" : "#87918B"}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Left & Right Bent Arms forming crisp "W" shape */}
        <path
          d={`M 104 78 L ${78 + squeeze * 12} ${110 + elbowDrop} L ${58 + squeeze * 8} ${74 + elbowDrop * 0.5}`}
          fill="none"
          stroke="#525B56"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M 176 78 L ${202 - squeeze * 12} ${110 + elbowDrop} L ${222 - squeeze * 8} ${74 + elbowDrop * 0.5}`}
          fill="none"
          stroke="#525B56"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Inward Scapular Squeeze Arrows */}
        {squeeze > 0.2 && (
          <g stroke="#1E5B49" strokeWidth="2.2" fill="none" strokeLinecap="round">
            <path d="M 114 102 L 132 102 M 127 98 L 132 102 L 127 106" />
            <path d="M 166 102 L 148 102 M 153 98 L 148 102 L 153 106" />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 4. 起身腰椎减压 & 臀肌唤醒：站姿麦肯基托腰后伸 / 夹臀展髋 / 坐姿4字拉臀
 * ============================================================================ */
export const StandingLumbarSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
}> = ({ cue, progress, modeId, phaseIndex = 0 }) => {
  const uid = useId().replace(/:/g, "");
  const wave = Math.sin(progress * Math.PI);

  // Mode B: Seated Pelvic Tilt & Figure-4 Piriformis Stretch (坐姿骨盆前后倾 & 4字拉臀)
  if (modeId === "lumbar-seated") {
    const isFig4 = phaseIndex >= 1;
    const isRightSide = phaseIndex === 2;

    if (isFig4) {
      // Front-view Seated Figure-4 Piriformis Stretch (清晰数字 "4" 翘腿姿态)
      const lean = wave * 5;
      return (
        <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
          <svg viewBox="0 0 280 184" className="w-full h-full">
            {/* Chair seat & stem */}
            <rect x="92" y="126" width="96" height="7" rx="3.5" fill="#9BA49E" />
            <line x1="140" y1="133" x2="140" y2="164" stroke="#B4BCB7" strokeWidth="5" />

            {/* Head, Neck & Upright Leaning Torso */}
            <circle cx="140" cy={38 + lean * 0.8} r="11.5" fill="#525B56" />
            <rect x="135" y={48 + lean * 0.8} width="10" height="12" rx="5" fill="#6A746E" />
            <path
              d={`M 118 ${60 + lean} Q 140 ${56 + lean} 162 ${60 + lean} L 156 122 L 124 122 Z`}
              fill="#78827C"
            />

            {/* Glowing stretched piriformis / deep glute */}
            <circle
              cx={isRightSide ? 152 : 128}
              cy="120"
              r={11 + wave * 3.5}
              fill="#1E5B49"
              fillOpacity="0.58"
            />

            {/* Supporting vertical leg */}
            <path
              d={
                isRightSide
                  ? "M 126 122 L 124 162"
                  : "M 154 122 L 156 162"
              }
              stroke="#87918B"
              strokeWidth="11"
              strokeLinecap="round"
            />

            {/* Crisp Figure-4 Crossed Leg (Thigh flares out to side knee, shin crosses onto opposite knee!) */}
            <path
              d={
                isRightSide
                  ? "M 152 120 L 182 102 L 125 116"
                  : "M 128 120 L 98 102 L 155 116"
              }
              fill="none"
              stroke="#3E4642"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hands resting gently on knee & ankle */}
            <path
              d={
                isRightSide
                  ? `M 158 ${66 + lean} L 176 100 M 122 ${66 + lean} L 126 114`
                  : `M 122 ${66 + lean} L 104 100 M 158 ${66 + lean} L 154 114`
              }
              fill="none"
              stroke="#6A746E"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    }

    // Seated Pelvic Clock Anterior/Posterior Tilt
    const tilt = Math.sin(progress * Math.PI * 2);
    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <rect x="84" y="132" width="68" height="8" rx="4" fill="#9BA49E" />
          <path
            d="M 108 124 L 166 124 L 168 164"
            fill="none"
            stroke="#87918B"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M 108 124 Q ${108 + tilt * 14} 92 108 58`}
            fill="none"
            stroke="#247A60"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="108" cy="42" r="11" fill="#525B56" />
          <circle cx="110" cy="112" r="12" fill="#1E5B49" fillOpacity="0.35" />
        </svg>
      </div>
    );
  }

  // Default Mode A: Standing McKenzie Lumbar Extension / Glute Kickback / Overhead Reach
  if (phaseIndex === 1 || cue === "hold") {
    // Standing Glute Squeeze & Hip Extension (扶桌后摆腿夹臀唤醒)
    const kick = wave * 24;
    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <line x1="44" y1="162" x2="236" y2="162" stroke="#9BA49E" strokeWidth="2.5" />
          <rect x="178" y="92" width="54" height="5.5" rx="2.75" fill="#9BA49E" />
          <line x1="218" y1="97" x2="218" y2="162" stroke="#B4BCB7" strokeWidth="4" />

          <circle cx="136" cy="36" r="10" fill="#525B56" />
          <line x1="134" y1="48" x2="134" y2="92" stroke="#6A746E" strokeWidth="14" strokeLinecap="round" />
          <path d="M 136 56 L 160 76 L 182 92" fill="none" stroke="#525B56" strokeWidth="6" strokeLinecap="round" />

          {/* Standing support leg */}
          <line x1="134" y1="92" x2="134" y2="158" stroke="#87918B" strokeWidth="12" strokeLinecap="round" />
          {/* Active hip-extension leg + glowing Gluteus Maximus */}
          <line
            x1="132"
            y1="92"
            x2={132 - kick}
            y2={156 - kick * 0.25}
            stroke="#525B56"
            strokeWidth="11.5"
            strokeLinecap="round"
          />
          <circle
            cx="125"
            cy="92"
            r={9 + wave * 3}
            fill="#1E5B49"
            fillOpacity={0.55 + wave * 0.4}
          />
        </svg>
      </div>
    );
  }

  if (phaseIndex === 2 || cue === "relax") {
    // Overhead Full-Body Stretch (双手高举拔高侧腰)
    const reach = 0.4 + 0.6 * wave;
    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <circle cx="140" cy="62" r="11" fill="#525B56" />
          <path d="M 124 80 Q 140 76 156 80 L 152 132 L 128 132 Z" fill="#78827C" />
          <line x1="133" y1="132" x2="131" y2="166" stroke="#6A746E" strokeWidth="10" strokeLinecap="round" />
          <line x1="147" y1="132" x2="149" y2="166" stroke="#6A746E" strokeWidth="10" strokeLinecap="round" />
          {/* Arms reaching high overhead */}
          <path
            d={`M 126 82 Q 112 ${56 - reach * 12} 124 ${28 - reach * 8}
                M 154 82 Q 168 ${56 - reach * 12} 156 ${28 - reach * 8}`}
            fill="none"
            stroke="#247A60"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Phase 0: Standing Hands-on-Lower-Back McKenzie Lumbar Extension (面向右侧：双手托后腰温和后伸减压)
  const arch = easeOutCubic(Math.min(1, progress * 1.3)) * 12;
  const hipX = 142 + arch * 0.45;
  const shX = 136 - arch * 0.85;
  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`lumBg-${uid}`} cx="50%" cy="56%" r="48%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#lumBg-${uid})`} />
        <line x1="64" y1="162" x2="216" y2="162" stroke="#9BA49E" strokeWidth="2.5" />

        {/* Standing Legs + Feet facing right */}
        <path
          d={`M ${hipX.toFixed(1)} 106 L 140 158 L 156 159`}
          fill="none"
          stroke="#6A746E"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Glowing Lumbar L1-L5 Disc Decompression Aura on lower back */}
        <circle
          cx={hipX - 7}
          cy="94"
          r={13 + arch * 0.35}
          fill="#1E5B49"
          fillOpacity="0.38"
        />

        {/* Arching Torso & Lumbar Lordosis Curve (chest faces right, back faces left) */}
        <path
          d={`M ${hipX.toFixed(1)} 106 Q ${(hipX + 4).toFixed(1)} 82 ${shX.toFixed(1)} 56`}
          fill="none"
          stroke="#247A60"
          strokeWidth="13.5"
          strokeLinecap="round"
        />

        {/* Side-profile Head facing RIGHT/upward */}
        <g transform={`translate(${(shX - 134).toFixed(1)}, 0)`}>
          <path
            d="M 122 38 C 122 25, 142 23, 147 32 C 149 36, 152 39, 151 42 C 149 45, 146 49, 134 48 C 126 47, 122 43, 122 38 Z"
            fill="#525B56"
          />
        </g>

        {/* Arm & Hand reaching behind to support Lower Back (left side of spine) */}
        <path
          d={`M ${shX.toFixed(1)} 60 L ${(shX - 18).toFixed(1)} 78 L ${(hipX - 7).toFixed(1)} 95`}
          fill="none"
          stroke="#3E4642"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Gentle chest-open extension arc */}
        <path
          d="M 164 68 Q 160 54 150 48 M 156 47 L 150 48 L 152 54"
          fill="none"
          stroke="#1E5B49"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 5. 生理叹息 & 箱式专注呼吸：双段充盈肺叶（80% -> 100% 补吸 -> 6s 慢呼）& 4-4-4-4 方框轨
 * ============================================================================ */
export const BreathingSighSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  modeId?: string | null;
  phaseIndex?: number;
}> = ({ cue, progress, modeId, phaseIndex = 0 }) => {
  const uid = useId().replace(/:/g, "");

  // Mode C: Diaphragmatic Belly Breathing Reset (沉肩静止 + 膈肌下沉腹式呼吸)
  if (modeId === "breath-diaphragm") {
    const bellyExpand =
      cue === "contract"
        ? easeOutCubic(progress)
        : cue === "hold"
          ? 1
          : 1 - smoothStep(progress);

    const diaphragmDrop = bellyExpand * 14;
    const bellyOut = bellyExpand * 16;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          <defs>
            <radialGradient id={`diaBg-${uid}`} cx="50%" cy="56%" r="48%">
              <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#diaBg-${uid})`} />

          {/* Side-Profile Head & Upright Spine (Shoulders Completely Still!) */}
          <circle cx="122" cy="34" r="11" fill="#525B56" />
          <line x1="120" y1="44" x2="120" y2="58" stroke="#6A746E" strokeWidth="7" strokeLinecap="round" />

          {/* Torso Back & Quiet Upper Chest */}
          <path
            d={`M 110 58
                L 108 156
                L 150 156
                Q ${(154 + bellyOut).toFixed(1)} 126 146 96
                Q 145 72 132 58 Z`}
            fill="#87918B"
          />

          {/* Glowing Expanding Abdominal Core */}
          <path
            d={`M 122 98
                Q 136 ${(102 + diaphragmDrop).toFixed(1)} 146 98
                Q ${(156 + bellyOut).toFixed(1)} 126 148 152
                L 122 152 Z`}
            fill="#1E5B49"
            fillOpacity={0.22 + bellyExpand * 0.36}
          />

          {/* Dome-Shaped Diaphragm Muscle Descending on Inhale & Rising on Exhale */}
          <path
            d={`M 114 98 Q 132 ${(82 + diaphragmDrop).toFixed(1)} 148 98`}
            fill="none"
            stroke="#1E5B49"
            strokeWidth="3.8"
            strokeLinecap="round"
          />

          {/* Quiet Upper Chest Anchor Indicator */}
          <circle cx="136" cy="74" r="3.2" fill="#2B6486" />
          <line x1="144" y1="74" x2="168" y2="74" stroke="#2B6486" strokeWidth="1.4" strokeDasharray="2 2" />

          {/* Belly Expansion / Retraction Arrow */}
          <path
            d={
              bellyExpand > 0.45
                ? `M 162 124 L ${(178 + bellyOut * 0.4).toFixed(1)} 124 M ${(173 + bellyOut * 0.4).toFixed(1)} 119 L ${(178 + bellyOut * 0.4).toFixed(1)} 124 L ${(173 + bellyOut * 0.4).toFixed(1)} 129`
                : "M 182 124 L 164 124 M 169 119 L 164 124 L 169 129"
            }
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  // Mode B: 4-4-4-4 Box Breathing Square Pearl Track
  if (modeId === "breath-box") {
    const side = phaseIndex % 4; // 0=top (L->R), 1=right (T->B), 2=bottom (R->L), 3=left (B->T)
    const x0 = 92;
    const y0 = 40;
    const sz = 96;
    let dotX = x0;
    let dotY = y0;
    if (side === 0) {
      dotX = x0 + progress * sz;
      dotY = y0;
    } else if (side === 1) {
      dotX = x0 + sz;
      dotY = y0 + progress * sz;
    } else if (side === 2) {
      dotX = x0 + sz - progress * sz;
      dotY = y0 + sz;
    } else {
      dotX = x0;
      dotY = y0 + sz - progress * sz;
    }

    const coreScale =
      side === 0
        ? 0.62 + 0.38 * smoothStep(progress)
        : side === 1
          ? 1
          : side === 2
            ? 1 - 0.38 * smoothStep(progress)
            : 0.62;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* 4-4-4-4 Box Track */}
          <rect
            x={x0}
            y={y0}
            width={sz}
            height={sz}
            rx="20"
            fill="rgba(255,255,255,0.82)"
            stroke="rgba(56,189,248,0.35)"
            strokeWidth="2.5"
          />
          {/* Inner breathing square */}
          <rect
            x={140 - 30 * coreScale}
            y={88 - 30 * coreScale}
            width={60 * coreScale}
            height={60 * coreScale}
            rx={12 * coreScale}
            fill="#1E5B49"
            fillOpacity="0.24"
            stroke="#247A60"
            strokeWidth="1.8"
          />
          {/* Gliding Pearl */}
          <circle cx={dotX} cy={dotY} r="9" fill="#1E5B49" fillOpacity="0.35" />
          <circle cx={dotX} cy={dotY} r="4.8" fill="#1E5B49" />

          <text x="140" y="160" textAnchor="middle" className="fill-[#1E5B49] text-[10px] font-mono font-semibold">
            4 · 4 · 4 · 4
          </text>
        </svg>
      </div>
    );
  }

  // Default Mode A: Stanford Physiological Sigh (鼻吸 80% -> 短促补吸 100% -> 细长慢呼)
  const lungFill =
    cue === "contract"
      ? 0.25 + 0.55 * easeOutCubic(progress) // Phase 0: 25% -> 80%
      : cue === "hold"
        ? 0.8 + 0.2 * easeOutCubic(progress) // Phase 1: 80% -> 100% top-off pop!
        : 1 - 0.75 * smoothStep(progress); // Phase 2: 100% -> 25% slow exhale

  const scale = 0.78 + lungFill * 0.28;
  const color =
    cue === "hold" ? "#1E5B49" : cue === "contract" ? "#2B6486" : "#4A6B82";

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`sigh-${uid}`} cx="50%" cy="54%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#sigh-${uid})`} />

        {/* Stylized Symmetrical Lungs + Trachea expanding cleanly */}
        <g
          style={{
            transform: `scale(${scale.toFixed(3)})`,
            transformOrigin: "140px 96px",
          }}
        >
          {/* Trachea & Bronchi */}
          <path
            d="M 140 38 L 140 72 M 140 72 L 122 86 M 140 72 L 158 86"
            fill="none"
            stroke="#3B7A9E"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Left Lung Lobe */}
          <path
            d="M 132 62
               C 104 58, 86 86, 88 118
               C 90 134, 114 134, 132 124 Z"
            fill={color}
            fillOpacity={0.22 + lungFill * 0.45}
            stroke={color}
            strokeWidth="2.2"
          />
          {/* Right Lung Lobe */}
          <path
            d="M 148 62
               C 176 58, 194 86, 192 118
               C 190 134, 166 134, 148 124 Z"
            fill={color}
            fillOpacity={0.22 + lungFill * 0.45}
            stroke={color}
            strokeWidth="2.2"
          />
        </g>

        {/* Secondary Top-off Alveoli Pop Ring on Phase 1 ("hold") */}
        {cue === "hold" && (
          <circle
            cx="140"
            cy="90"
            r={48 + progress * 9}
            fill="none"
            stroke="#1E5B49"
            strokeWidth="2"
            opacity={1 - progress * 0.6}
          />
        )}

        <text x="140" y="166" textAnchor="middle" fill={color} className="text-[11px] font-mono font-semibold">
          {`${Math.round(lungFill * 100)}%`}
        </text>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 6. 18秒睑板腺润眼 & 松牙关自查：用力紧闭挤出锁水脂质 + 松开后槽牙沉肩
 * ============================================================================ */
export const MicroCheckSvg: React.FC<{
  cue: PhaseCue;
  progress: number;
  phaseIndex?: number;
}> = ({ cue, progress, phaseIndex = 0 }) => {
  const uid = useId().replace(/:/g, "");

  // Final Phase (cue === "focus" or phaseIndex === 4): Unclench Jaw & Drop Shoulders
  if (cue === "focus" || phaseIndex === 4) {
    const drop = easeOutCubic(Math.min(1, progress * 1.6));
    const jawGap = 2 + drop * 5;
    const shoulderDrop = drop * 8;

    return (
      <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
        <svg viewBox="0 0 280 184" className="w-full h-full">
          {/* Upper Head */}
          <path
            d="M 112 58 C 112 28, 168 28, 168 58 L 164 72 L 116 72 Z"
            fill="#525B56"
          />
          {/* Lower Jaw gently dropping open by a few millimeters (松开后槽牙) */}
          <path
            d={`M 117 ${72 + jawGap} Q 140 ${94 + jawGap} 163 ${72 + jawGap}`}
            fill="#6A746E"
            stroke="#247A60"
            strokeWidth="2"
          />
          {/* Neck */}
          <rect x="132" y="88" width="16" height="32" rx="7" fill="#87918B" />
          {/* Dropping Relaxed Shoulders */}
          <path
            d={`M 72 164 C 78 ${122 + shoulderDrop}, 104 ${114 + shoulderDrop}, 140 ${114 + shoulderDrop}
                C 176 ${114 + shoulderDrop}, 202 ${122 + shoulderDrop}, 208 164 Z`}
            fill="#9BA49E"
          />
          {/* Downward shoulder release arrows */}
          <path
            d="M 92 108 L 92 124 M 88 119 L 92 124 L 96 119 M 188 108 L 188 124 M 184 119 L 188 124 L 192 119"
            fill="none"
            stroke="#2B6486"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Blink Phases: Firmly squeezing eyelids ("contract") vs Smooth open tear-film spread ("relax")
  const isSqueezing = cue === "contract";
  const squeezeAmt = isSqueezing ? easeOutCubic(Math.min(1, progress * 2)) : 0;

  return (
    <div className="relative flex items-center justify-center w-64 h-44 mx-auto select-none">
      <svg viewBox="0 0 280 184" className="w-full h-full">
        <defs>
          <radialGradient id={`meibo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1E5B49" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1E5B49" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="8" y="6" width="264" height="172" rx="18" fill={`url(#meibo-${uid})`} />

        {/* Symmetrical Pair of Eyes */}
        {[94, 186].map((cx) => (
          <g key={cx}>
            {isSqueezing ? (
              <>
                {/* Firmly squeezed shut eyelids with gentle crease lines */}
                <path
                  d={`M ${cx - 28} 86 Q ${cx} ${92 + squeezeAmt * 4} ${cx + 28} 86`}
                  fill="none"
                  stroke="#247A60"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${cx - 24} 81 Q ${cx} 86 ${cx + 24} 81`}
                  fill="none"
                  stroke="#1E5B49"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                {/* Golden-emerald meibomian lipid droplets expressed along lid margin */}
                {[-12, 0, 12].map((dx) => (
                  <circle
                    key={dx}
                    cx={cx + dx}
                    cy={93 + squeezeAmt * 3}
                    r={2 + squeezeAmt * 1.2}
                    fill="#C27D2B"
                  />
                ))}
              </>
            ) : (
              <>
                {/* Refreshed Open Sparkling Eyes coated with tear film */}
                <path
                  d={`M ${cx - 30} 86 Q ${cx} 62 ${cx + 30} 86 Q ${cx} 110 ${cx - 30} 86 Z`}
                  fill="#FFFFFF"
                  stroke="#2B6486"
                  strokeWidth="2.4"
                />
                <circle cx={cx} cy="86" r="10" fill="#35789E" fillOpacity="0.45" />
                <circle cx={cx} cy="86" r="4.8" fill="#0F172A" />
                <circle cx={cx - 2.5} cy="83.5" r="2.2" fill="#F8FAFC" />
              </>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};
