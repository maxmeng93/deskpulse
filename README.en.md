# DeskPulse

[简体中文](./README.md) | **English**

A **free and open-source** sedentary break reminder and guided micro-workout desktop assistant built for desk workers (supports **macOS 11+** and **Windows 10/11**, licensed under **GPL-3.0**).

- **Official Website**: https://deskpulse.maxmeng.top
- **GitHub Repository**: https://github.com/maxmeng93/deskpulse
- **Downloads**: [GitHub Releases](https://github.com/maxmeng93/deskpulse/releases) · [macOS Universal (.dmg)](https://r2.maxmeng.top/deskpulse/download/DeskPulse-macOS.dmg) · [Windows 10/11 (.exe)](https://r2.maxmeng.top/deskpulse/download/DeskPulse-Windows-Setup.exe)

![DeskPulse Workout Studio Preview](./website/assets/screenshots/studio.png)

## Key Features

- **Tiny Footprint & Minimal RAM Usage**: Built with `Tauri v2 (Rust) + React 19 + TypeScript + Tailwind CSS v4` without bundling Chromium. Closing the main dashboard automatically disposes the WebView to free memory, leaving only a lightweight native Rust background scheduler and menu bar / system tray countdown.
- **Non-Intrusive Corner HUD (No-Activate)**: Slides onto whichever monitor currently holds your cursor, staying visible on top while **never stealing keyboard input focus**; also supports an immersive fullscreen break overlay mode.
- **6 Body Zones · 13 Evidence-Based Vector Guided Exercises + Office Discreet Orb**:
  - **Neck, Shoulders & Back**: McKenzie chin tucks & 4-way isometric resistance, W-shape scapular retraction, seated thoracic rotation;
  - **Eyes & Jaw**: 20-20-20 far-gaze eye rest & 45-second ocular circles, blink & jaw tension release (with synthesized overtone cues for eyes-closed guidance);
  - **Wrists & Hands**: Wrist extensor/flexor stretches and finger tendon glides;
  - **Waist & Hips**: Standing lumbar extension decompression, hip flexor lunge release;
  - **Legs & Metabolism**: Seated/standing soleus push-ups (calf raises), under-desk ankle pumps & sciatic nerve glides, post-meal chair sit-to-stands;
  - **Core & Breathing**: Rhythmic Kegel pelvic floor training (customizable contract/hold/relax durations), physiological sigh to calm heart rate;
  - **Open-Office Discreet Mode**: One-click toggle to replace anatomical exercise visuals with a minimal abstract breathing orb.
- **Flexible Schedules & Custom Media Timers**: Supports recurring intervals, daily multi-time schedules, and one-shot countdowns; configurable daily quota goals (e.g., 2000 ml water) or paced check-in targets that auto-pause reminders once met; import local images, GIFs, or videos to create custom multi-step guided timers.
- **Zero-Permission Smart Do-Not-Disturb**: Requires no Accessibility or keystroke monitoring permissions—automatically pauses while the screen is locked, resets interval timers after stepping away from your desk, and defers popups during fullscreen videos, games, or presentations (while keeping reminders active during hands-free windowed video playback or online meetings).
- **100% Local-First & Zero Telemetry**: No account required, no paywalls or device limits, and no hardware fingerprinting. All settings, custom media, and check-in history (including a 6-zone body balance radar chart, 16-week activity heatmap, and CSV/JSON export) are stored strictly on your local machine.
- **Native 6-Language Support**: Full localization across UI, exercise guides, system tray menus, and Windows installer in **Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), English (`en`), Japanese (`ja`), Korean (`ko`), and Russian (`ru`)**, automatically matching your OS language on first launch (falling back to Simplified Chinese when unmatched).

## Local Development & Build

### Prerequisites
- **Node.js** 20+ and **pnpm** 9+
- **Rust** stable toolchain (`rustup`)
- Platform-specific dependencies per the [Tauri v2 Prerequisites Guide](https://v2.tauri.app/start/prerequisites/)

### Common Commands

```bash
# 1. Install frontend dependencies
pnpm install

# 2. Start desktop app in live development mode
pnpm tauri dev

# 3. Frontend type-check and production build
pnpm build

# 4. Run Rust core unit tests
cargo test --manifest-path src-tauri/Cargo.toml

# 5. Build production installers (.dmg / .exe)
pnpm tauri build
```

## Project Structure

- `src/` — React 19 multi-window frontend views (`Dashboard` main panel, `HudPopup` non-activating corner HUD, `Overlay` fullscreen break screen), custom vector SVG workout animations, and 6-language dictionaries & exercise templates
- `src-tauri/` — Rust core daemon (high-precision scheduler, native macOS/Windows screen-lock, fullscreen, idle, and system-locale detection, synthesized WAV audio engine, atomic JSON storage, and secure local media protocol `dpmedia://`)
- `website/` — Pure static 6-language official product website (Simplified Chinese / Traditional Chinese / English / Japanese / Korean / Russian)

## License

Released for free under the [GNU General Public License v3.0 (GPL-3.0)](./LICENSE).

## Links

- [LINUX DO](https://linux.do/)
- [MAX MENG](https://www.maxmeng.top/)
