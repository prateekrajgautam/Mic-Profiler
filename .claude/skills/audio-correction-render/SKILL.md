---
name: audio-correction-render
description: Apply a saved mic profile's correction EQ to a user-uploaded recording and normalise it (peak, RMS, LUFS, true-peak limit, limiter), with before/after metrics and batch support. Use for any task about fixing, correcting, normalising or rendering audio recorded with a profiled mic.
---

# Audio Correction Render

## Pipeline
```python
# 1. Load audio (keep original sample rate/channels) -> float64
# 2. Load profile -> bands or FIR; redesign for the file's sample rate
#    (never reuse biquad coefficients across sample rates)
# 3. Apply strength (0-100 %) by scaling band gains
# 4. Filter: sosfilt (min-phase) or fftconvolve (FIR), per channel
# 5. Compensate latency for linear-phase FIR
# 6. Normalise:
#      peak -> target dBFS | rms -> target dBFS RMS
#      lufs -> pyloudnorm integrated loudness (default -16 LUFS, voice)
# 7. True-peak guard: 4x oversample; if above ceiling, soft/hard limiter
# 8. Export WAV 24-bit (default) / FLAC / MP3
# 9. Report: before/after spectrum, LUFS, true peak, LRA, clipped samples
```

## Rules
- Never clip: auto pre-gain, then limiter; report if the limiter engaged.
- Warn that the profile corrects the mic chain, not the room of the new recording.
- Warn when profile confidence < 60.
- Batch mode: same settings for every file, per-file report, consistent loudness.
- Offer level-matched A/B so the user judges tone, not loudness.
