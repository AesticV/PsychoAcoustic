PAM — Psycho Acoustic Manifold (v2.0)

A lightweight, 100% local, zero-hallucination Firefox Manifest V3 psychoacoustic remastering engine.

Unlike a synthesizer that builds sound from scratch, PAM takes real recorded or streamed browser audio  (YouTube, live concerts, music, Twitch, web games) as ground truth and unfolds its trapped spatial and dynamic detail using the Canonical 4-Axis Conservation Laws ( Base-Fiber Bundle), Real-Time FEP Surprisal Detection , and Deterministic GLE Micro-Entropy—without overloading compact drivers.

Tuned by default for Sound BlasterX G1 (Direct / Flat DAC) + Creative Pebble V2 (High Gain), with 5 live-switchable hardware presets built straight into the toolbar popup.

What's New in v2.0 ("Click Once & Chill")

Instant Toolbar Popup & Lossless A/B Bypass: Click the PAM icon on any playing media tab to toggle DSP ON / OFF with a click-free unitary equal-power crossfade.

Minimal Permissions (activeTab): Only hooks the tab you actively click—no broad "Access your data for all websites" warning, zero external servers, zero analytics, and 100% offline.

5 Live Hardware Presets: Switch on the fly between Pebble V2 / 2" Desktop, Laptop Speakers, Phone Speakers, Over-Ear Headphones, and Earbuds / IEMs—no code editing required.

Real-Time FEP Surprisal Meter: Watch the live  transient detector snap open for drums, plucks, and vocal consonants, then smoothly rotate into psychoacoustic relaxation during loud sustained choruses.

3 Clean Control Sliders: Fine-tune FEP Relaxation, Spatial Air / Width, and PRNG Micro-Entropy () in real time.

Why It Sounds Like Being Inside the Recording

Live rock, orchestral, and well-mixed studio tracks already contain rich room reflections, stereo mic separation, and micro-transients. Streaming compression and small desktop speakers flatten that 3D space into a narrow, boxy plane.

PAM does not add heavy fake reverb or hallucinate audio. Instead, it removes physical speaker mud (300 Hz / 900 Hz), cancels cross-ear speaker bleed on desktop setups, protects tiny cones from sub-bass overload, and modulates nearfield air cues organically—allowing your ears and brain to reconstruct the original venue space naturally.

The Theory: Canonical 4-Axis Conservation Laws ( Base-Fiber Bundle)

In PAM, the audio signal lives on a  Base-Fiber Bundle: the Base carries the audible main signal you hear directly, while the Fiber carries the orthogonal channels (sub-cutoff energy, harmonic updates, and delay micro-entropy) that keep the system mathematically balanced.

Law 1 — Cutoff -Conservation (Locks Axes 1 + 2 + 3)

Meaning: Shifting a scale/frequency cutoff  never leaks total energy out of Base Axes 1 & 2 (); anything pushed past  is caught by exact subtraction inside Fiber Axis 3 ().

In PAM: A steep  high-pass wall at mainHighPassHz ( on Pebble V2) protects small 2-inch cones from bottoming out on sustained sub-bass. Instead of losing that bass, the parallel Virtual Bass fiber catches the sub- energy and folds it back in as playable 2nd and 3rd harmonics (Missing Fundamental).

Law 2 — Unitary  Closure (Locks Base  Fiber Exchange)

Meaning: Every processing step rotates weight cleanly between the conserved base manifold () and the active orthogonal update () with constant energy—eliminating pumping, hollowing, or digital clipping.

In PAM: Governs the equal-power  ON/OFF bypass rotation, balanced preGain headroom, restrained parallel blends, and the fast protective soft-knee limiter.

Law 3 — Symplectic Volume Conservation (Locks the  Conjugate Pairing)

Meaning: Under phase rotation or stereo expansion, conjugate pairs  and  stretch and compress inversely while keeping 4D phase-space volume strictly constant—preventing mono phase cancellation ( punctures where vocals or bass vanish).

In PAM: Drives the phase-clean Mid/Side matrix (0.5*(1+w) / 0.5*(1-w)) plus hardware-matched spatial physics: Nearfield Crosstalk Cancellation (0.24 ms XTC) on Desktop/Laptop speakers vs. subtle Haas Micro-Delay (0.45 ms) on Headphones/Earbuds.

Law 4 — Augmented Fiber-Receipt Conservation (Locks Axis 4)

Halt Split: A finite receipt  that closes within budget is admissible; an incomplete or over-compressed receipt remains unclosed (not a universal decider).

Meaning: Tracking the hidden Fiber Axis 4—the nullspace () plus the orthogonal Generalized Langevin Equation (GLE) noise integral—keeps A/B bypass lossless and stops periodic digital artifacts ("phantom holes") from forming on the Base.

In PAM: Powered by a deterministic Mulberry32 PRNG (zero Math.random()). Ultra-slow irrational-rate LFOs (0.17–0.41 Hz) gently drift the 4-tap nearfield air delays (6.7, 11.3, 14.9, 17.9 ms) to break metallic comb-filtering, paired with a signal-gated orthogonal  pink-noise air bath that automatically drops to pure 0.0 silence when audio pauses.

Real-Time FEP Surprisal  & Psychoacoustics

Dynamic FEP Surprisal Detector: A lightweight 256-point AnalyserNode polling at  tracks real-time spectral onset flux :

High Surprisal (spikes on drum hits, vocal consonants, plucks): Snaps the 3.15 kHz Fletcher-Munson ear-canal notch open so transients stay razor-crisp.

Low Surprisal (sustained choruses, compressed walls): Smoothly deepens ear-canal relaxation (up to  depending on preset) to eliminate listening fatigue over long sessions.

Anti-Compression Air Exciter: A sub-conscious 4x-oversampled harmonic exciter above 6.5 kHz restores upper shimmer shaved off by streaming codecs without adding harshness.

Low-Spec Friendly: Pure native Web Audio API nodes—runs smoothly on older Firefox builds and  RAM hardware with near-zero idle CPU.

Built-In Hardware Presets

Switch presets directly from the toolbar popup—each preset automatically matches spatial physics and EQ to your hardware:

Pebble V2 / 2" Desktop (Default)

HPF Wall: 92 Hz | Virtual Bass: 18% | Max FEP Notch (3.15 kHz): -3.4 dB

Spatial Physics: 0.24 ms XTC 3D + 4-Tap Air

Tuning Focus: De-boxiness (-2.5 dB at 300 Hz), tame midrange hump, and 2-inch driver beaming lift.

Laptop Speakers

HPF Wall: 135 Hz | Virtual Bass: 24% | Max FEP Notch (3.15 kHz): -3.5 dB

Spatial Physics: Gentle 0.20 ms XTC + 4-Tap Air

Tuning Focus: Protects thin internal drivers, cuts chassis honk (450 Hz), and adds upper-bass warmth.

Phone Speakers

HPF Wall: 160 Hz | Virtual Bass: 22% | Max FEP Notch (3.15 kHz): -3.8 dB

Spatial Physics: Mono-Safe (XTC OFF)

Tuning Focus: Zero cone buzz, +2.0 dB low-mid body (280 Hz), and tames tiny-driver shoutiness.

Over-Ear Headphones

HPF Wall: 30 Hz | Virtual Bass: 5% | Max FEP Notch (3.15 kHz): -3.5 dB

Spatial Physics: 0.45 ms Haas Air (XTC OFF)

Tuning Focus: Full sub-bass extension, natural out-of-head width, and long-session fatigue relief.

Earbuds / IEMs

HPF Wall: 40 Hz | Virtual Bass: 8% | Max FEP Notch (3.15 kHz): -3.8 dB

Spatial Physics: 0.45 ms Haas Air (XTC OFF)

Tuning Focus: Strong ear-canal relaxation and +2.0 dB warmth tilt (280 Hz) for budget earbuds.

Installation (Firefox 109+)

Option A: Ready-to-Use (.xpi Release)

Download the signed .xpi file from the Releases section on the right sidebar.

Drag and drop the .xpi straight into any Firefox window and click Add.

Open YouTube, SoundCloud, or any media tab, press Play, and click the PAM toolbar icon!

Option B: Load Directly From Source

Click Code -> Download ZIP on this repository and unzip it (all 4 files—manifest.json, popup.html, popup.js, content.js—sit right at the root).

Open about:debugging#/runtime/this-firefox in Firefox.

Click Load Temporary Add-on... and select manifest.json.

To sign your own remix permanently, change "id" in manifest.json, zip the 4 files directly at the root, and submit as Unlisted (On your own) at addons.mozilla.org/developers.

Hardware & Listening Tips

Desktop XTC Sweet Spot: On Pebble V2 / Desktop Speakers, angle both speakers slightly inward toward your ears in a rough triangle and sit centered for the sharpest 3D outside-the-speakers focus. (Turning your head sideways breaks the 0.24 ms ear-distance timing; if you move around a lot, lower the Spatial Air / Width slider in the popup.)

Headphones & Earbuds: Always select Headphones or Earbuds / IEMs so speaker-only XTC turns off and subtle Haas air turns on.

Gain Staging: Keep OS / DAC volume around 75–85% and small desktop speaker knobs below ~8/10 so the internal amp never clips.

Sample Rate: Set your DAC to 48,000 Hz, 24-bit to match YouTube's native audio stream.

License

MIT License — free to use, tweak, fork, and adapt for any audio setup.
