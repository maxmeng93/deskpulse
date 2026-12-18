import React from "react";
import { TaskKind } from "../../types";

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * DeskPulse Brand Mark — Concentric open pulse ring, mineral sage inner arc, and horizon wave.
 */
export const BrandMark: React.FC<{ className?: string; size?: number }> = ({
  className = "",
  size = 28,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="1.5"
      y="1.5"
      width="37"
      height="37"
      rx="9.5"
      fill="#17332B"
      stroke="rgba(255,255,255,0.14)"
      strokeWidth="1"
    />
    <path
      d="M 25.2 10.6 A 10.4 10.4 0 1 0 25.2 29.4"
      stroke="#F4F6F4"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M 23.4 13.7 A 6.9 6.9 0 1 0 23.4 26.3"
      stroke="#58C4A3"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M 16.5 21.4 H 18.4 C 19.4 21.4 19.7 18.6 20.6 18.6 S 21.8 21.4 22.8 21.4 H 29.2"
      stroke="#F4F6F4"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="20.6" cy="16.0" r="1.15" fill="#58C4A3" />
  </svg>
);

/**
 * Minimalist inline mark for subtle HUD / Overlay headers (no squircle tile).
 */
export const BrandGlyph: React.FC<IconProps> = ({
  className = "",
  size = 16,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M 16.2 5.2 A 8 8 0 1 0 16.2 18.8"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M 14.6 8.0 A 4.8 4.8 0 1 0 14.6 16.0"
      stroke="var(--dp-accent)"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path
      d="M 10.8 12.6 H 12.0 C 12.8 12.6 12.9 10.4 13.6 10.4 S 14.4 12.6 15.2 12.6 H 20.0"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const BaseSvg: React.FC<
  IconProps & { children: React.ReactNode }
> = ({ className = "", size = 20, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {children}
  </svg>
);

/**
 * Bespoke 24x24 duotone/stroke icons for all 11 DeskPulse Wellness Modules (zero emojis).
 */
export const ModuleIcon: React.FC<{
  kind: TaskKind;
  className?: string;
  size?: number;
}> = ({ kind, className = "", size = 20 }) => {
  switch (kind) {
    case "cervical":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="12" cy="5" r="2.5" />
          <path d="M10 9v4l-5 3v4m9-11v4l5 3v4M9 20h6" />
          <path
            d="M10 9h4v4l-2 2-2-2z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
        </BaseSvg>
      );
    case "kegel":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M5 9c0 5 3 9 7 11 4-2 7-6 7-11l-7 3z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M5 4v5c0 5 3 9 7 11 4-2 7-6 7-11V4M8 7c2 2 6 2 8 0M12 16v-5m-2 2 2-2 2 2" />
        </BaseSvg>
      );
    case "calf_raise":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="m10 11-3 7c-.5 1.5.5 3 2 3h10v-3l-5-2z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M10 3v8l-3 7c-.5 1.5.5 3 2 3h10v-3l-5-2 2-6V3M4 13V7m-2 2 2-2 2 2" />
        </BaseSvg>
      );
    case "eye_rest":
      return (
        <BaseSvg size={size} className={className}>
          <path d="M2 12c2.5-4 5.8-6 10-6s7.5 2 10 6c-2.5 4-5.8 6-10 6S4.5 16 2 12Z" />
          <circle
            cx="12"
            cy="12"
            r="3"
            fill="currentColor"
            fillOpacity="0.16"
          />
        </BaseSvg>
      );
    case "hydration":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M5 15a7 7 0 0 0 14 0c0-1-.3-2-1-3H6c-.7 1-1 2-1 3Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="none"
          />
          <path d="M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12Z" />
          <path d="M8.5 15a3.8 3.8 0 0 0 3.5 3.5" />
        </BaseSvg>
      );
    case "wrist":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M8 15.5h10.5v5H8z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M8 21v-6L5 9a1.5 1.5 0 0 1 2.5-1.5L10 11V4a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5l-3 5v3" />
        </BaseSvg>
      );
    case "upper_back":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M8 8h8v11H8z"
            fill="currentColor"
            fillOpacity="0.13"
            stroke="none"
          />
          <path d="M8 4 5 6 3 13l3 1 2-5v11m8-16 3 2 2 7-3 1-2-5v11M8 4c2 2 6 2 8 0M12 9v8m-3-5 3 3 3-3" />
        </BaseSvg>
      );
    case "standing":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M9 9h6l.4 5H8.6z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <circle cx="12" cy="4" r="2" />
          <path d="M8 21 9 9h6l1 12M9 9l-4 5m10-5 4 5M12 14v7" />
        </BaseSvg>
      );
    case "breathing":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M12 12c0 5 3 8 6 8s3-4 1-9c-2-5-4-7-7-2Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M12 3v9m0-3c-3-5-5-3-7 2-2 5-2 9 1 9s6-3 6-8c0 5 3 8 6 8s3-4 1-9c-2-5-4-7-7-2" />
        </BaseSvg>
      );
    case "micro_check":
      return (
        <BaseSvg size={size} className={className}>
          <circle
            cx="12"
            cy="12"
            r="8"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path d="m8.5 12 2.5 2.5 4.5-5" />
        </BaseSvg>
      );
    case "chair_squat":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M4 14h6.5v2.5H4z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="none"
          />
          <path d="M4 7v9.5h6.5M4 16.5V21m6.5-4.5V21" />
          <circle cx="15" cy="4.5" r="1.9" />
          <path d="M15 8v5l-2.5 3.5V21m2.5-8 2.8 3.5V21M19.5 11V5.5m-2 2 2-2 2 2" />
        </BaseSvg>
      );
    case "hip_flexor":
      return (
        <BaseSvg size={size} className={className}>
          <circle
            cx="12.5"
            cy="12"
            r="3.6"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="none"
          />
          <circle cx="13" cy="4.5" r="2" />
          <path d="M13 8v4.5L17.5 15v5.5M13 12.5 7.5 17 5 20.5" />
          <path d="M9.5 10.5a4.2 4.2 0 0 0 4.5 4.5" />
        </BaseSvg>
      );
    case "thoracic_rotation":
      return (
        <BaseSvg size={size} className={className}>
          <ellipse
            cx="12"
            cy="12.5"
            rx="7.5"
            ry="3.4"
            fill="currentColor"
            fillOpacity="0.13"
            stroke="none"
          />
          <circle cx="12" cy="4.5" r="2" />
          <path d="M12 7.5v13" />
          <path d="M19.5 12.2c0 1.9-3.4 3.5-7.5 3.5S4.5 14.1 4.5 12.2c0-1.4 1.8-2.6 4.4-3.2" />
          <path d="m17 14.8 2.6-2.3-.7 3.3" />
        </BaseSvg>
      );
    case "ankle_pump":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M8.5 15.5 17 13l1.5 3.2-9.5 2.8z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="none"
          />
          <path d="M8.5 4v12.5a2 2 0 0 0 2.4 1.9l7.6-2.2" />
          <path d="M16.5 7.5c2 1.8 2.8 4.4 2.4 7.2m-2.4-7.2-.4 2.7m.4-2.7 2.6.8" />
        </BaseSvg>
      );
    default:
      return (
        <BaseSvg size={size} className={className}>
          <circle
            cx="12"
            cy="12"
            r="8"
            fill="currentColor"
            fillOpacity="0.10"
          />
          <path d="M12 7.5v4.8l3.2 1.8" />
        </BaseSvg>
      );
  }
};

/**
 * Bespoke 24x24 SVG icons for the 4 Workday Scenario Presets (zero emojis).
 */
export const PresetIcon: React.FC<{
  iconKey: "sit_stand" | "post_lunch" | "posture_align" | "walk_break";
  className?: string;
  size?: number;
}> = ({ iconKey, className = "", size = 20 }) => {
  switch (iconKey) {
    case "sit_stand":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M4 10h8v3H4z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M4 3v10h8v8M4 17h8M4 13v8M17 18V5m-3 3 3-3 3 3" />
        </BaseSvg>
      );
    case "post_lunch":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="M17 10c0-3 1-7 4-7v10h-4z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <path d="M3 3v5a3 3 0 0 0 6 0V3M6 3v18M17 3v10h4V3c-3 0-4 4-4 7m4 3v8" />
        </BaseSvg>
      );
    case "posture_align":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="12" cy="4" r="2" />
          <path d="M12 8c-3 3 3 5 0 8v5M6 8H3v13h3M18 8h3v13h-3" />
          <path d="M8 12h8" strokeDasharray="1.5 2.5" />
        </BaseSvg>
      );
    case "walk_break":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="m11 13 2-5 2 5-2 2z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="none"
          />
          <circle cx="14" cy="4" r="2" />
          <path d="m6 21 5-8 4 3 1 5M11 13l2-5-4 1-3 4m7-5 3 4h4" />
        </BaseSvg>
      );
  }
};

/**
 * Navigation & system icons matching the 1.6px architectural stroke language.
 */
export const NavIcon: React.FC<{
  name:
    | "overview"
    | "schedule"
    | "studio"
    | "analytics"
    | "settings"
    | "privacy"
    | "opensource";
  className?: string;
  size?: number;
}> = ({ name, className = "", size = 18 }) => {
  switch (name) {
    case "overview":
      return (
        <BaseSvg size={size} className={className}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect
            x="13.5"
            y="13.5"
            width="6.5"
            height="6.5"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.15"
          />
        </BaseSvg>
      );
    case "schedule":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7.5v4.5l3 2" />
        </BaseSvg>
      );
    case "studio":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="12" cy="4.5" r="2" />
          <path d="M5.5 9.5h13M10 9.5l-.8 10.5m4.8-10.5.8 10.5M10 14.5h4" />
        </BaseSvg>
      );
    case "analytics":
      return (
        <BaseSvg size={size} className={className}>
          <path d="M4 4.5v15h16M8.5 15.5v-4m4.5 4V7.5m4.5 8v-5.5" />
        </BaseSvg>
      );
    case "settings":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3.5v2m0 13v2M3.5 12h2m13 0h2m-14.5-6 1.4 1.4m9.2 9.2 1.4 1.4m0-12-1.4 1.4m-9.2 9.2L6 18" />
        </BaseSvg>
      );
    case "privacy":
      return (
        <BaseSvg size={size} className={className}>
          <path
            d="m12 2.5 7.5 2.8v5.7c0 4.8-3.8 7.6-7.5 10.5-3.7-2.9-7.5-5.7-7.5-10.5V5.3z"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path d="m8.8 11.8 2.2 2.2 4.2-4.4" />
        </BaseSvg>
      );
    case "opensource":
      return (
        <BaseSvg size={size} className={className}>
          <circle cx="6.5" cy="6.5" r="2.2" />
          <circle cx="6.5" cy="17.5" r="2.2" />
          <circle
            cx="17.5"
            cy="9.5"
            r="2.2"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M6.5 8.7v6.6M15.3 9.5H11c-2.5 0-4.5 2-4.5 4.5" />
        </BaseSvg>
      );
  }
};

/**
 * Tactile native-style toggle switch matching the Quiet Precision design system.
 */
export const TactileSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
}> = ({ checked, disabled = false, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full transition-colors duration-150 ${
      disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
    }`}
    style={{
      backgroundColor: checked ? "var(--dp-accent)" : "var(--dp-switch-off)",
    }}
  >
    <span
      className={`inline-block h-[18px] w-[18px] rounded-full transition-transform duration-150 ${
        checked ? "translate-x-[18px]" : "translate-x-[2px]"
      }`}
      style={{
        backgroundColor: checked ? "var(--dp-switch-knob-on)" : "#FFFFFF",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.18)",
      }}
    />
  </button>
);
