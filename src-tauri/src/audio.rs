use std::f32::consts::TAU;
use tauri::AppHandle;

const SAMPLE_RATE: u32 = 44_100;

struct ToneNote {
    start_sec: f32,
    duration_sec: f32,
    freq_start_hz: f32,
    freq_end_hz: f32,
    freq_ramp_sec: f32,
    peak_amp: f32,
    attack_sec: f32,
    triangle: bool,
}

fn render_notes_to_wav(notes: &[ToneNote], total_duration_sec: f32, volume: f32) -> Vec<u8> {
    let gain_scale = volume.clamp(0.05, 1.0);
    let num_samples = ((total_duration_sec * SAMPLE_RATE as f32).ceil() as usize).max(1);
    let mut mix = vec![0.0f32; num_samples];
    let inv_sr = 1.0 / (SAMPLE_RATE as f32);

    for note in notes {
        let start_idx = ((note.start_sec * SAMPLE_RATE as f32).round() as usize).min(num_samples);
        let note_samples = ((note.duration_sec * SAMPLE_RATE as f32).round() as usize).max(1);
        let end_idx = (start_idx + note_samples).min(num_samples);
        if start_idx >= end_idx {
            continue;
        }

        let dur = note.duration_sec.max(0.01);
        let attack = note.attack_sec.clamp(0.001, dur * 0.5);
        let decay_span = (dur - attack).max(0.005);
        let tail_fade = 0.006f32.min(dur * 0.25);
        let peak = note.peak_amp * gain_scale;
        let ratio = (note.freq_end_hz.max(20.0) / note.freq_start_hz.max(20.0)).ln();
        let mut phase = 0.0f32;

        for (offset, slot) in mix[start_idx..end_idx].iter_mut().enumerate() {
            let t = (offset as f32) * inv_sr;
            let freq = if note.freq_ramp_sec > 0.0001 && (note.freq_end_hz - note.freq_start_hz).abs() > 0.1 {
                let p = (t / note.freq_ramp_sec).clamp(0.0, 1.0);
                note.freq_start_hz * (ratio * p).exp()
            } else {
                note.freq_start_hz
            };

            let env = if t < attack {
                peak * (t / attack)
            } else {
                let dp = ((t - attack) / decay_span).clamp(0.0, 1.0);
                // Smooth exponential decay down to -60 dB (0.001)
                peak * (-6.907_755 * dp).exp()
            };

            let rem = (dur - t).max(0.0);
            let anti_click = if rem < tail_fade {
                rem / tail_fade
            } else {
                1.0
            };

            let raw_wave = if note.triangle {
                // Normalized triangle wave in [-1.0, 1.0] from phase in [0, TAU)
                let norm = phase / TAU;
                1.0 - 4.0 * ((norm + 0.25).fract() - 0.5).abs()
            } else {
                phase.sin()
            };

            *slot += raw_wave * env * anti_click;
            phase = (phase + TAU * freq * inv_sr) % TAU;
        }
    }

    encode_mono_i16_wav(&mix)
}

fn encode_mono_i16_wav(samples: &[f32]) -> Vec<u8> {
    let data_bytes = (samples.len() * 2) as u32;
    let riff_size = 36u32.saturating_add(data_bytes);
    let byte_rate = SAMPLE_RATE * 2;
    let mut out = Vec::with_capacity(44 + samples.len() * 2);

    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&riff_size.to_le_bytes());
    out.extend_from_slice(b"WAVE");
    out.extend_from_slice(b"fmt ");
    out.extend_from_slice(&16u32.to_le_bytes()); // PCM fmt chunk size
    out.extend_from_slice(&1u16.to_le_bytes()); // AudioFormat = 1 (PCM)
    out.extend_from_slice(&1u16.to_le_bytes()); // NumChannels = 1 (Mono)
    out.extend_from_slice(&SAMPLE_RATE.to_le_bytes());
    out.extend_from_slice(&byte_rate.to_le_bytes());
    out.extend_from_slice(&2u16.to_le_bytes()); // BlockAlign = 2
    out.extend_from_slice(&16u16.to_le_bytes()); // BitsPerSample = 16
    out.extend_from_slice(b"data");
    out.extend_from_slice(&data_bytes.to_le_bytes());

    for &s in samples {
        let clamped = s.clamp(-0.98, 0.98);
        let pcm = (clamped * 32_767.0).round() as i16;
        out.extend_from_slice(&pcm.to_le_bytes());
    }
    out
}

pub fn synthesize_notification_wav(preset: &str, volume: f32) -> Option<Vec<u8>> {
    if preset == "mute" || volume <= 0.01 {
        return None;
    }
    match preset {
        "drop" => Some(render_notes_to_wav(
            &[ToneNote {
                start_sec: 0.0,
                duration_sec: 0.23,
                freq_start_hz: 520.0,
                freq_end_hz: 1180.0,
                freq_ramp_sec: 0.11,
                peak_amp: 0.34,
                attack_sec: 0.015,
                triangle: false,
            }],
            0.25,
            volume,
        )),
        "bowl" => Some(render_notes_to_wav(
            &[
                ToneNote {
                    start_sec: 0.0,
                    duration_sec: 1.40,
                    freq_start_hz: 220.0,
                    freq_end_hz: 220.0,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.28,
                    attack_sec: 0.04,
                    triangle: false,
                },
                ToneNote {
                    start_sec: 0.0,
                    duration_sec: 1.15,
                    freq_start_hz: 440.0,
                    freq_end_hz: 440.0,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.15,
                    attack_sec: 0.04,
                    triangle: false,
                },
                ToneNote {
                    start_sec: 0.0,
                    duration_sec: 0.90,
                    freq_start_hz: 659.25,
                    freq_end_hz: 659.25,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.10,
                    attack_sec: 0.04,
                    triangle: false,
                },
            ],
            1.44,
            volume,
        )),
        "woodblock" => Some(render_notes_to_wav(
            &[ToneNote {
                start_sec: 0.0,
                duration_sec: 0.10,
                freq_start_hz: 760.0,
                freq_end_hz: 490.0,
                freq_ramp_sec: 0.065,
                peak_amp: 0.40,
                attack_sec: 0.003,
                triangle: true,
            }],
            0.12,
            volume,
        )),
        "chime" => Some(render_notes_to_wav(
            &[
                ToneNote {
                    start_sec: 0.0,
                    duration_sec: 0.65,
                    freq_start_hz: 523.25,
                    freq_end_hz: 523.25,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.22,
                    attack_sec: 0.02,
                    triangle: false,
                },
                ToneNote {
                    start_sec: 0.09,
                    duration_sec: 0.65,
                    freq_start_hz: 659.25,
                    freq_end_hz: 659.25,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.22,
                    attack_sec: 0.02,
                    triangle: false,
                },
                ToneNote {
                    start_sec: 0.18,
                    duration_sec: 0.65,
                    freq_start_hz: 783.99,
                    freq_end_hz: 783.99,
                    freq_ramp_sec: 0.0,
                    peak_amp: 0.22,
                    attack_sec: 0.02,
                    triangle: false,
                },
            ],
            0.86,
            volume,
        )),
        _ => Some(render_notes_to_wav(
            &[ToneNote {
                start_sec: 0.0,
                duration_sec: 0.23,
                freq_start_hz: 520.0,
                freq_end_hz: 1180.0,
                freq_ramp_sec: 0.11,
                peak_amp: 0.34,
                attack_sec: 0.015,
                triangle: false,
            }],
            0.25,
            volume,
        )),
    }
}

pub fn synthesize_phase_cue_wav(cue: &str, volume: f32) -> Option<Vec<u8>> {
    if volume <= 0.01 {
        return None;
    }
    if cue == "complete" {
        let notes: Vec<ToneNote> = [523.25f32, 659.25, 783.99, 1046.5]
            .iter()
            .enumerate()
            .map(|(idx, &freq)| ToneNote {
                start_sec: (idx as f32) * 0.08,
                duration_sec: 0.65,
                freq_start_hz: freq,
                freq_end_hz: freq,
                freq_ramp_sec: 0.0,
                peak_amp: 0.22,
                attack_sec: 0.02,
                triangle: false,
            })
            .collect();
        return Some(render_notes_to_wav(&notes, 0.92, volume));
    }

    let (f_start, f_end, ramp) = match cue {
        "contract" => (440.0, 587.33, 0.16),
        "hold" => (659.25, 659.25, 0.0),
        "relax" => (523.25, 392.0, 0.18),
        _ => (493.88, 493.88, 0.0),
    };

    Some(render_notes_to_wav(
        &[ToneNote {
            start_sec: 0.0,
            duration_sec: 0.25,
            freq_start_hz: f_start,
            freq_end_hz: f_end,
            freq_ramp_sec: ramp,
            peak_amp: 0.24,
            attack_sec: 0.02,
            triangle: false,
        }],
        0.27,
        volume,
    ))
}

pub fn play_notification_sound(app: &AppHandle, preset: &str, volume: f32) {
    if let Some(wav) = synthesize_notification_wav(preset, volume) {
        play_wav_bytes(app, wav);
    }
}

pub fn play_phase_cue(app: &AppHandle, cue: &str, volume: f32) {
    if let Some(wav) = synthesize_phase_cue_wav(cue, volume) {
        play_wav_bytes(app, wav);
    }
}

#[cfg(target_os = "macos")]
fn play_wav_bytes(app: &AppHandle, wav: Vec<u8>) {
    let _ = app.run_on_main_thread(move || {
        macos_audio::play_wav_on_main_thread(&wav);
    });
}

#[cfg(target_os = "macos")]
mod macos_audio {
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject, Bool};
    use std::cell::RefCell;
    use std::collections::VecDeque;
    use std::ffi::c_void;

    thread_local! {
        static ACTIVE_SOUNDS: RefCell<VecDeque<usize>> = RefCell::new(VecDeque::with_capacity(6));
    }

    pub fn play_wav_on_main_thread(wav: &[u8]) {
        if wav.len() <= 44 {
            return;
        }
        unsafe {
            let Some(ns_data_cls) = AnyClass::get(c"NSData") else {
                return;
            };
            let Some(ns_sound_cls) = AnyClass::get(c"NSSound") else {
                return;
            };

            // Reclaim finished NSSound instances (and cap active overlap at 4) so memory never leaks
            ACTIVE_SOUNDS.with(|cell| {
                let mut queue = cell.borrow_mut();
                let mut retained = VecDeque::with_capacity(queue.len());
                while let Some(ptr_val) = queue.pop_front() {
                    let snd = ptr_val as *mut AnyObject;
                    if !snd.is_null() {
                        let playing: Bool = msg_send![snd, isPlaying];
                        if playing.as_bool() {
                            retained.push_back(ptr_val);
                        } else {
                            let _: () = msg_send![snd, release];
                        }
                    }
                }
                while retained.len() >= 4 {
                    if let Some(oldest) = retained.pop_front() {
                        let snd = oldest as *mut AnyObject;
                        if !snd.is_null() {
                            let _: Bool = msg_send![snd, stop];
                            let _: () = msg_send![snd, release];
                        }
                    }
                }
                *queue = retained;
            });

            let data_alloc: *mut AnyObject = msg_send![ns_data_cls, alloc];
            if data_alloc.is_null() {
                return;
            }
            let ns_data: *mut AnyObject = msg_send![
                data_alloc,
                initWithBytes: wav.as_ptr() as *const c_void,
                length: wav.len()
            ];
            if ns_data.is_null() {
                return;
            }

            let snd_alloc: *mut AnyObject = msg_send![ns_sound_cls, alloc];
            if snd_alloc.is_null() {
                let _: () = msg_send![ns_data, release];
                return;
            }
            let ns_sound: *mut AnyObject = msg_send![snd_alloc, initWithData: ns_data];
            let _: () = msg_send![ns_data, release];
            if ns_sound.is_null() {
                return;
            }

            let started: Bool = msg_send![ns_sound, play];
            if started.as_bool() {
                ACTIVE_SOUNDS.with(|cell| {
                    cell.borrow_mut().push_back(ns_sound as usize);
                });
            } else {
                let _: () = msg_send![ns_sound, release];
            }
        }
    }
}

#[cfg(target_os = "windows")]
fn play_wav_bytes(_app: &AppHandle, wav: Vec<u8>) {
    use std::sync::Mutex;
    use windows_sys::Win32::Media::Audio::{
        PlaySoundW, SND_ASYNC, SND_MEMORY, SND_NODEFAULT,
    };

    static ACTIVE_WAV_BUF: Mutex<Option<Vec<u8>>> = Mutex::new(None);

    if wav.len() <= 44 {
        return;
    }
    if let Ok(mut slot) = ACTIVE_WAV_BUF.lock() {
        unsafe {
            // Stop any in-flight async memory read before replacing the backing WAV buffer
            PlaySoundW(std::ptr::null(), std::ptr::null_mut(), 0);
            *slot = Some(wav);
            if let Some(ref buf) = *slot {
                PlaySoundW(
                    buf.as_ptr() as *const u16,
                    std::ptr::null_mut(),
                    SND_MEMORY | SND_ASYNC | SND_NODEFAULT,
                );
            }
        }
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn play_wav_bytes(_app: &AppHandle, _wav: Vec<u8>) {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn synthesizes_valid_riff_wave_headers_and_nonzero_pcm_for_all_presets_and_cues() {
        for preset in ["drop", "bowl", "woodblock", "chime"] {
            let wav = synthesize_notification_wav(preset, 0.72)
                .unwrap_or_else(|| panic!("expected wav for preset {preset}"));
            assert!(wav.len() > 4400, "preset {preset} wav too short");
            assert_eq!(&wav[0..4], b"RIFF");
            assert_eq!(&wav[8..12], b"WAVE");
            assert_eq!(&wav[12..16], b"fmt ");
            assert_eq!(&wav[36..40], b"data");

            let has_signal = wav[44..]
                .chunks_exact(2)
                .map(|c| i16::from_le_bytes([c[0], c[1]]).unsigned_abs())
                .any(|amp| amp > 1500);
            assert!(has_signal, "preset {preset} produced silent PCM");
        }

        assert!(synthesize_notification_wav("mute", 0.8).is_none());
        assert!(synthesize_notification_wav("drop", 0.0).is_none());

        for cue in ["contract", "hold", "relax", "focus", "complete"] {
            let wav = synthesize_phase_cue_wav(cue, 0.65)
                .unwrap_or_else(|| panic!("expected wav for cue {cue}"));
            assert!(wav.len() > 4400, "cue {cue} wav too short");
            assert_eq!(&wav[0..4], b"RIFF");
            let has_signal = wav[44..]
                .chunks_exact(2)
                .map(|c| i16::from_le_bytes([c[0], c[1]]).unsigned_abs())
                .any(|amp| amp > 1500);
            assert!(has_signal, "cue {cue} produced silent PCM");
        }
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn macos_nssound_decodes_synthesized_wav_buffers_cleanly() {
        use objc2::msg_send;
        use objc2::runtime::{AnyClass, AnyObject};
        use std::ffi::c_void;

        let ns_data_cls = AnyClass::get(c"NSData").expect("NSData class");
        let ns_sound_cls = AnyClass::get(c"NSSound").expect("NSSound class");

        for wav in [
            synthesize_notification_wav("drop", 0.72).unwrap(),
            synthesize_notification_wav("bowl", 0.72).unwrap(),
            synthesize_phase_cue_wav("contract", 0.65).unwrap(),
            synthesize_phase_cue_wav("complete", 0.65).unwrap(),
        ] {
            unsafe {
                let data_alloc: *mut AnyObject = msg_send![ns_data_cls, alloc];
                let ns_data: *mut AnyObject = msg_send![
                    data_alloc,
                    initWithBytes: wav.as_ptr() as *const c_void,
                    length: wav.len()
                ];
                assert!(!ns_data.is_null());

                let snd_alloc: *mut AnyObject = msg_send![ns_sound_cls, alloc];
                let ns_sound: *mut AnyObject = msg_send![snd_alloc, initWithData: ns_data];
                let _: () = msg_send![ns_data, release];
                assert!(!ns_sound.is_null(), "NSSound failed to decode WAV buffer");

                let dur: f64 = msg_send![ns_sound, duration];
                assert!(dur > 0.1, "unexpected NSSound duration: {dur}");
                let _: () = msg_send![ns_sound, release];
            }
        }
    }
}
