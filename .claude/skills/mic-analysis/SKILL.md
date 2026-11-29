---
name: mic-analysis
description: Analyse a recorded Mic Profiler test file against its manifest: alignment, frequency response, THD/THD+N, IMD, noise floor, SNR, dynamic range, resonances, roll-off, confidence score, and build profile.json. Use for any task about measuring a microphone recording, interpreting its metrics, or changing the profile schema.
---

# Mic Analysis

## Pipeline
```python
# 1. Load audio -> mono float64; resample to manifest rate if needed (warn)
# 2. Validate: clipping (>=3 consecutive full-scale samples), DC offset,
#    silence, SNR estimate, lossy-source flag
# 3. Align: cross-correlate start and end sync chirps with the reference
#    -> time offset + drift (ppm); resample to remove drift
# 4. For each manifest segment:
#      - window the steady part (skip ~150 ms attack, ~100 ms release)
#      - FFT (Blackman-Harris window, zero-padded)
#      - read magnitude at fundamental and each harmonic
#        (peak-pick +/- 1 bin, parabolic interpolation)
#      - compare with expected magnitude -> gain_db at that frequency
# 5. Pool all (freq, gain_db) points; reject outliers (median/MAD);
#    interpolate to a log grid (1/24 octave); smooth per user setting
# 6. Normalise to 0 dB at a reference band (default 1 kHz, +/- 1/3 oct);
#    store absolute sensitivity offset separately
# 7. Distortion: THD = sqrt(sum(H2..Hn^2)) / H1 per note;
#    THD+N via notch; IMD from chord intermodulation products
# 8. Noise floor / SNR from silent gaps (flat and A-weighted)
# 9. Dynamics: gain difference between velocity layers (compression/non-linearity)
# 10. Resonances: peaks/dips with prominence > 2 dB -> {freq, gain, Q}
# 11. Roll-off: -3 dB corners relative to reference band
# 12. Confidence 0-100 from coverage, SNR, repeatability, drift, measurement mode
```

## profile.json (top level)
`schema_version, created_at, mic_name, mode, settings, response{freq_hz[], gain_db[], smoothed_gain_db[]}, sensitivity_db, distortion{thd_by_note[], imd[]}, noise{floor_dbfs, snr_db}, dynamics, resonances[], rolloff{low_hz, high_hz}, confidence{score, factors[]}, warnings[]`

## Rules
- In acoustic mode, always add the warning "Measured chain includes speaker and room".
- Mark regions without direct data as `inferred`; never extrapolate beyond the measured range.
- Validate estimator changes with the audio-qa-tester virtual-mic suite.
