---
name: eq-export-formats
description: Write and verify corrective EQ export files: Equalizer APO/Peace text, Audacity filter-curve or graphic-EQ preset, generic CSV/JSON, FIR impulse-response WAV, REW-style filter list, 31-band graphic table. Use when adding, changing or debugging any EQ export or import compatibility.
---

# EQ Export Formats

Verify each format against current official docs or a real exported file before release.

## Equalizer APO / Peace (P0)
```text
# Plain text, one filter per line; Preamp first
Preamp: -4.2 dB
Filter 1: ON HP Fc 80 Hz
Filter 2: ON PK Fc 250 Hz Gain -2.5 dB Q 1.20
Filter 3: ON PK Fc 3200 Hz Gain 3.0 dB Q 2.00
Filter 4: ON HS Fc 10000 Hz Gain -1.5 dB Q 0.71
```

## Generic parametric (P0)
```text
# CSV columns: band,type,freq_hz,gain_db,q
# JSON twin adds preamp_db and sample_rate
```

## FIR impulse response (P0)
```python
# WAV, 32-bit float, mono; sample rate chosen by user
# Provide min-phase and linear-phase variants, 2048-8192 samples
# Apply preamp so peak gain of the response does not exceed 0 dB
```

## Audacity (P0) - verify before shipping
```text
# Audacity's Filter Curve EQ / Graphic EQ use their own preset text.
# 1. Export a real preset from the current Audacity release.
# 2. Mirror its exact structure in the exporter.
# 3. Import the generated file into Audacity and compare the plotted curve.
# If it cannot be generated reliably, ship a manual table (freq -> dB) instead.
```

## REW-style list and 31-band graphic (P1)
```text
# REW-style: "Filter  1: ON  PK  Fc 250.0 Hz  Gain -2.5 dB  Q 1.20"
# 31-band: ISO 1/3-octave centres 20 Hz ... 20 kHz, one gain per band
```

## Rules
- Exported curve vs in-app curve: max difference 0.1 dB at the format's resolution.
- Respect target limits (band count, gain range, Q convention); warn on clamping.
- Golden-file tests plus round-trip parse tests.
