---
name: test-signal-generator
description: Generate the Mic Profiler test signal (88 piano keys, chords, scales, sweep, pink noise, sync chirps) and its manifest JSON. Use whenever the task involves creating, changing, validating or documenting the played test audio, note frequencies, chord or scale sets, timbre options, or manifest timing, even if the user just says "generate the test tones".
---

# Test Signal Generator

## Output
1. `test_signal.wav` (default 48 kHz, 24-bit, mono)
2. `manifest.json` with `schema_version`, sample rate, and a list of segments: `{id, type, notes[], freq_hz[], harmonics_hz[], start_s, end_s, velocity, level_dbfs}`

## Procedure
```python
# Note frequency: MIDI 21 (A0, 27.5 Hz) to MIDI 108 (C8, 4186.01 Hz)
# f = tuning * 2 ** ((midi - 69) / 12)   # tuning default 440 Hz

# Segment order (keeps alignment robust):
# 1. sync chirp (start)
# 2. silence 1.0 s            -> noise-floor measurement
# 3. 88 single notes x velocity layers (duration, gap configurable)
# 4. chords: 12 roots x types (maj, min, dim, aug, sus2, sus4, maj7, min7, dom7)
# 5. scales: major, natural minor, chromatic, pentatonic, modes
# 6. optional log sweep 20 Hz-20 kHz and pink noise (10 s)
# 7. silence 1.0 s
# 8. sync chirp (end)         -> clock-drift estimate
```

## Rules
- Apply 10 ms raised-cosine fades to every note to avoid clicks.
- Whole-file peak <= -3 dBFS; three velocity layers at distinct, documented levels (write actual values to the manifest).
- Timbres: `sine`, `additive` (harmonic amplitudes ~ 1/n, slight inharmonicity for low notes), `sampled` (if available).
- Additive timbre includes harmonics up to ~16 kHz so high-frequency response can be inferred; list harmonic frequencies in the manifest.
- Deterministic: seed any noise.
- Unit test: every manifest time range contains the expected tones when checked by FFT.
