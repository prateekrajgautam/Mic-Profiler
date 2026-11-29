---
name: correction-eq-design
description: Design the corrective EQ from a mic profile: target curves, inverse response, safety limits, parametric biquad fitting, FIR and graphic EQ generation, residual error and pre-gain. Use for any task about generating, tuning or explaining the correction EQ or its user-tweakable options.
---

# Correction EQ Design

## Procedure
```python
# 1. desired(f) = target_curve(f) - measured(f)             # dB
# 2. desired   *= strength                                  # 0..1
# 3. Clamp: -max_cut <= desired <= +max_boost
# 4. Taper boosts where local SNR is low (to 0 as SNR -> ~10 dB)
# 5. Low-end policy below room-mode cutoff: correct / ignore / limit
# 6. Fit by filter type:
#    parametric: greedy - place a peaking biquad (RBJ cookbook) at the largest
#                residual, refine (fc, gain, Q) with scipy.optimize.least_squares
#                on a log-frequency grid; stop at band_count or residual < 0.5 dB
#    graphic:    sample desired curve at 31 ISO 1/3-octave centres
#    FIR:        scipy.signal.firwin2 (linear-phase) or minimum_phase();
#                2048-8192 taps at 48 kHz
# 7. Optional high-pass (Butterworth 12/24 dB) and notch suggestions
# 8. Pre-gain = -max(0, max boost of combined curve)        # auto
# 9. Return bands[], combined_curve, residual_curve, rms_error, max_error
```

## Rules
- Minimum-phase by default; linear-phase offered with a pre-ringing warning.
- Default Q range 0.5-6; reject unstable or extreme filters.
- If rms_error > 2 dB, add a warning and show it in the UI.
- Round values (0.1 dB, 1 Hz) first, then compute residual from the rounded values.
- Target curves live in `core/targets/*.json` (`freq_hz[]`, `gain_db[]`).
