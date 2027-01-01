# Pebble V2 Psychoacoustic DSP (G1 Edition)

A lightweight, headless Firefox extension (`Manifest V3`, ~0% idle CPU/RAM) that turns compact desktop speakers into a crisp, wide, 3D-sounding nearfield setup using **psychoacoustics** and the **4-Axis Conservation Laws (2+2 Base-Fiber Bundle)** — without overloading small drivers.

Tuned by default for **Sound BlasterX G1 (Direct / Flat DAC) → Creative Pebble V2 (High Gain)**, with drop-in presets below for **laptops, headphones, and earbuds/IEMs**.

change ACTIVE_PRESET on line 6 to switch between Pebble V2, Laptop, Phone, Headphones, or Earbuds

---

## ✨ What It Does

- **Zero-Lag Lazy Hook:** Only activates when a tab actually plays `<audio>` or `<video>` (YouTube, SoundCloud, Twitch, etc.).
- **Safe-Bass Protection:** Steep 24 dB/oct high-pass wall keeps sustained sub-bass (808s/drones) from bottoming out tiny cones.
- **Virtual Bass (Missing Fundamental):** Synthesizes warm 2nd & 3rd harmonics so your brain perceives deep bass cleanly without physical cone rattle.
- **Speaker-Safe 3D Dimension:** Combines Mid/Side widening, nearfield Crosstalk Cancellation (XTC), and GLE-modulated 4-tap air reflections so sound opens up past the physical edges of your speakers.
- **Anti-Compression Air:** Subtle 4x-oversampled high-frequency exciter restores upper shimmer shaved off by streaming compression.

---

## 🧠 The Theory: 4-Axis Conservation Laws, FEP & Psychoacoustics

Small 2-inch speakers physically roll off around 100 Hz, beam highs into a narrow sweet spot, and distort when pushed with brute-force EQ. Instead of fighting physics, this extension pairs **human hearing (psychoacoustics + FEP)** with the **4-Axis Conservation Laws (2+2 Base-Fiber Bundle)** so every filter and spatial stage stays mathematically balanced.

### The 4-Axis Conservation Laws (Self-Contained Guide + DSP Mapping)

In this framework, a signal lives on a **2+2 Base-Fiber Bundle**: the **Base** holds the audible main signal we hear directly, and the **Fiber** holds the orthogonal/hidden channels (sub-cutoff energy, harmonic updates, and delay micro-entropy) that keep the system conserved.

1. **Law 1 — Cutoff $D$-Conservation (Locks Axes 1 + 2 + 3)**
   - **Law:** $R_D + M_D + E_D = L_{\text{tot}}$, with $\frac{d}{dD}(R_D + M_D + E_D) = 0$.
   - **Plain Meaning:** Shifting a scale/frequency cutoff $D$ never leaks total energy out of the Base ($R_D, M_D$); anything pushed past $D$ is caught by exact subtraction inside Fiber Axis 3 ($E_D$).
   - **In This DSP:** Our steep `mainHighPassHz` cutoff ($D = 92\text{ Hz}$) strips unplayable sub-bass off the 2-inch cone so it won't distort — instead of throwing that bass away, the parallel **Virtual Bass** fiber catches the sub-$D$ energy and folds it back in as playable 2nd/3rd harmonics (Missing Fundamental).

2. **Law 2 — Unitary $\text{RME}_D\text{–SRE}$ Closure (Locks Base $\leftrightarrow$ Fiber Exchange)**
   - **Law:** $\cos^2(\Delta\theta)[\text{RME}_D] + \sin^2(\Delta\theta)[\text{SRE}] = 1$.
   - **Plain Meaning:** Every active processing step ($\text{SRE}$) rotates weight cleanly between the conserved base manifold ($\cos^2$) and the orthogonal update ($\sin^2$) without creating runaway gain or destroying norm.
   - **In This DSP:** Balanced `preGain` headroom, restrained parallel blend weights (`virtualBassMix`, `airExciterMix`, `depthMix`), and the fast soft-knee limiter keep total signal norm bounded so adding harmonics and 3D depth never clips the output.

3. **Law 3 — Symplectic Volume Conservation (Locks 2+2 Conjugate Pairing)**
   - **Law:** $\mathcal{L}_H(\omega) = 0 \iff \det(J_\Phi) = 1$, where $\omega = dq_1 \wedge dp_1 + dq_2 \wedge dp_2$.
   - **Plain Meaning:** Under phase rotation or evolution, paired conjugate areas stay strictly constant — you can stretch one axis while compressing its partner inversely, but the 4D phase-space volume never collapses into a degenerate $0/0$ puncture.
   - **In This DSP:** The phase-clean Mid/Side matrix (`0.5*(1+w)` / `0.5*(1-w)`) and balanced EQ cuts/boosts redistribute stereo width and spectral clarity symmetrically without hollowing out center vocals or collapsing phase.

4. **Law 4 — Augmented Fiber-Receipt Conservation (Locks Axis 4)**
   - **Law:** $\Psi_T(x_0) = (x_T, \tau)$ and $\Psi_T^{-1}(x_T, \tau) = x_0$, with receipt $\tau = (\ker T,\; \xi_0 + \int_0^t \eta_\perp(s)\,ds)$.
   - **Halt Split:** A finite receipt $\tau$ that closes within budget is *admissible*; an incomplete or over-compressed receipt remains *unclosed* (not a universal decider).
   - **Plain Meaning:** Tracking the hidden Fiber Axis 4 — the nullspace ($\ker T$) plus the orthogonal Generalized Langevin Equation (GLE) noise integral — keeps the map honest and stops periodic loop artifacts ("phantom holes") from forming on the Base.
   - **In This DSP:** Static digital delays create periodic comb-filtering ("phantom holes" in the soundstage). Driving our 4-tap nearfield air delays (`6.7`, `11.3`, `14.9`, `17.9 ms`) with ultra-slow irrational-rate GLE micro-entropy (`gleDriftSec = ±0.18 ms`) breaks periodicity within a tight, finite CPU budget so the 3D space stays open and non-metallic.

### Psychoacoustics & Free Energy Principle (FEP)
- **FEP Ear-Canal Relaxation:** A `-2.2 dB` notch at `3.15 kHz` relaxes the Fletcher-Munson ear-canal resonance peak, cutting listening fatigue on long sessions.
- **Auditory Masking Relief:** Cutting the `300 Hz` plastic-box/desk resonance and `900 Hz` midrange hump lets vocals and instruments separate cleanly.
- **Nearfield Crosstalk Cancellation (XTC):** For desktop speakers only, a tiny `0.24 ms` head-shadow-filtered inverted cross-feed above `280 Hz` cancels a small amount of left-to-right ear bleed, placing panned sounds outside the speakers while keeping bass and vocals locked center.

---

## 📦 Installation (Firefox 140+)

### Option A: Ready-to-Use (Easiest)
1. Download the signed `.xpi` file from **Releases** (right sidebar).
2. Drag and drop the `.xpi` straight into any Firefox window and click **Add**.
3. Toggle on/off anytime in `about:addons` (reload your media tab after toggling).

### Option B: Test or Remix From Source
1. Download `manifest.json` and `content.js` into a folder.
2. Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on...** → select `manifest.json`.
3. To sign your own remix permanently, change `"id"` in `manifest.json`, zip both files at the root, and submit as **Unlisted (On your own)** at [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).

---

## 🎛️ Device Presets (Copy Into `CONFIG` in `content.js`)

Different hardware obeys different physics — especially **`xtcAmount`**, which should **always be `0.0` on headphones and earbuds** (since there is no cross-ear speaker bleed to cancel).

| Parameter | Pebble V2 / 2" Desktop (Default) | Laptop / Internal Speakers | Over-Ear Headphones | Earbuds / IEMs |
|---|---|---|---|---|
| `preGain` | `0.78` | `0.75` | `0.85` | `0.85` |
| `mainHighPassHz` | `92` | `135` | `30` | `40` |
| `virtualBassMix` | `0.18` | `0.24` | `0.05` | `0.08` |
| `airExciterMix` | `0.04` | `0.05` | `0.03` | `0.03` |
| `stereoWidth` | `1.18` | `1.10` | `1.05` | `1.06` |
| `xtcAmount` | `0.18` | `0.08` | `0.0` | `0.0` |
| `depthMix` | `0.08` | `0.06` | `0.05` | `0.06` |
| `gleDriftSec` | `0.00018` | `0.00018` | `0.00015` | `0.00015` |

- **Phone Speakers (Firefox Android):** Use the **Laptop / Internal Speakers** column, but bump `mainHighPassHz` up to `160` and set `xtcAmount: 0.0` so the tiny phone driver never buzzes.
- **EQ Tip for Headphones / Earbuds:** Keep the `3150 Hz` (`-2.2 dB`) relaxation notch (especially great for IEM ear-canal fatigue), and flatten the `300 Hz` and `900 Hz` cuts to `0.0` unless your headphones sound boxy.

---

## ⚠️ Hardware & Safety Tips

- **Gain Staging:** Keep OS / DAC volume around **75–85%** and keep small desktop speaker knobs **below ~8/10** so the internal amp never clips.
- **Sample Rate:** Set your DAC to **48,000 Hz, 24-bit** (Audio MIDI Setup on macOS / Sound Properties on Windows) to match YouTube's native audio stream.
- **Speaker Placement:** Angle desktop speakers slightly inward toward your ears in a rough triangle for the sharpest 3D crosstalk-cancellation focus.

---

## 📄 License

MIT License — free to use, tweak, fork, and adapt for any audio setup.
