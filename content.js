(() => {
  "use strict";

  // Prevent double-injection when popup re-opens on the same tab
  if (window.__MANIFOLD_DSP_V2__) return;
  window.__MANIFOLD_DSP_V2__ = true;

  const api = globalThis.browser || globalThis.chrome;

  // Deterministic Mulberry32 PRNG (Zero Math.random())
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 5 Hardware-Tuned Presets (Pebble V2 tuned for Sound BlasterX G1 High Gain)
  const PRESETS = {
    pebble_v2: {
      preGain: 0.78,
      mainHighPassHz: 92,
      virtualBassMix: 0.18,
      airExciterMix: 0.04,
      stereoWidth: 1.18,
      xtcAmount: 0.18,
      xtcDelaySec: 0.00024,
      haasMix: 0.0,
      depthMix: 0.08,
      gleDriftSec: 0.00018,
      fepBaseNotchDb: -2.4,
      fepMaxNotchDb: -3.4,
      eq: [
        { type: "peaking",   freq: 115,   q: 1.2, gain:  1.2 }, // Upper-bass warmth
        { type: "peaking",   freq: 300,   q: 1.4, gain: -2.5 }, // Pebble V2 desk/box cleanup
        { type: "peaking",   freq: 900,   q: 0.9, gain: -1.8 }, // Tame 2" midrange hump
        { type: "peaking",   freq: 5200,  q: 1.2, gain:  1.4 }, // Compensate 2" beaming
        { type: "highshelf", freq: 11000, q: 0.7, gain:  2.2 }  // Open top-end air
      ]
    },
    laptop: {
      preGain: 0.75,
      mainHighPassHz: 135,
      virtualBassMix: 0.24,
      airExciterMix: 0.05,
      stereoWidth: 1.10,
      xtcAmount: 0.08,
      xtcDelaySec: 0.00020,
      haasMix: 0.0,
      depthMix: 0.06,
      gleDriftSec: 0.00018,
      fepBaseNotchDb: -2.4,
      fepMaxNotchDb: -3.5,
      eq: [
        { type: "peaking",   freq: 160,   q: 1.2, gain:  1.5 },
        { type: "peaking",   freq: 450,   q: 1.4, gain: -2.0 },
        { type: "peaking",   freq: 1100,  q: 1.0, gain: -1.5 },
        { type: "highshelf", freq: 10000, q: 0.7, gain:  2.0 }
      ]
    },
    phone: {
      preGain: 0.75,
      mainHighPassHz: 160,
      virtualBassMix: 0.22,
      airExciterMix: 0.04,
      stereoWidth: 1.05,
      xtcAmount: 0.0,
      xtcDelaySec: 0.00020,
      haasMix: 0.0,
      depthMix: 0.05,
      gleDriftSec: 0.00016,
      fepBaseNotchDb: -2.6,
      fepMaxNotchDb: -3.8,
      eq: [
        { type: "peaking",   freq: 280,   q: 1.1, gain:  2.0 }, // Low-mid warmth tilt
        { type: "peaking",   freq: 950,   q: 1.1, gain: -1.8 },
        { type: "highshelf", freq: 9500,  q: 0.7, gain:  1.5 }
      ]
    },
    headphones: {
      preGain: 0.85,
      mainHighPassHz: 30,
      virtualBassMix: 0.05,
      airExciterMix: 0.03,
      stereoWidth: 1.08,
      xtcAmount: 0.0,           // Always OFF on headphones
      xtcDelaySec: 0.00020,
      haasMix: 0.06,            // Subtle out-of-head Haas micro-delay
      depthMix: 0.05,
      gleDriftSec: 0.00015,
      fepBaseNotchDb: -2.2,
      fepMaxNotchDb: -3.5,
      eq: [
        { type: "peaking",   freq: 280,   q: 1.0, gain:  1.0 },
        { type: "highshelf", freq: 11500, q: 0.7, gain:  1.2 }
      ]
    },
    earbuds: {
      preGain: 0.85,
      mainHighPassHz: 40,
      virtualBassMix: 0.08,
      airExciterMix: 0.03,
      stereoWidth: 1.10,
      xtcAmount: 0.0,           // Always OFF on earbuds/IEMs
      xtcDelaySec: 0.00020,
      haasMix: 0.08,            // Out-of-head Haas air for budget earbuds
      depthMix: 0.06,
      gleDriftSec: 0.00015,
      fepBaseNotchDb: -2.6,
      fepMaxNotchDb: -3.8,
      eq: [
        { type: "peaking",   freq: 280,   q: 1.0, gain:  2.0 }, // Budget earbud warmth tilt
        { type: "highshelf", freq: 11500, q: 0.7, gain:  1.4 }
      ]
    }
  };

  let state = {
    enabled: true,
    preset: "pebble_v2",
    fepPct: 100,
    spatialPct: 100,
    entropyPct: 40
  };

  let audioCtx = null;
  let sourceBus = null;
  let dryGain = null;
  let wetGain = null;
  let analyser = null;
  let dspInput = null;
  let dspOutput = null;
  let fepNotchNode = null;
  let pinkNoiseGain = null;
  let pinkNoiseSrc = null;
  let activeLFOs = [];

  const hookedElements = new WeakSet();
  let hookedCount = 0;

  // Live FEP Surprisal S(t) telemetry
  let fepTimer = null;
  let prevBins = null;
  let currBins = null;
  let surprisalS = 0;
  let currentNotchDb = 0;

  function createHarmonicCurve(drive, asym, samples = 1024) {
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(drive * x) + asym * (x * x);
    }
    return curve;
  }

  function makeFilter(ctx, type, freq, q = 0.707, gain = 0) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.gain.value = gain;
    return f;
  }

  // Deterministic 1/f Pink-Noise Buffer via Mulberry32 (Paul Kellet filter)
  function createPinkNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    const rng = mulberry32(0x4d414e49);

    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = rng() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  function ensureContext() {
    if (audioCtx) return audioCtx;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    audioCtx = new AudioContextClass();
    sourceBus = audioCtx.createGain();
    dryGain = audioCtx.createGain();
    wetGain = audioCtx.createGain();

    // Lightweight 256-point Analyser for real-time FEP Surprisal S(t)
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.45;
    prevBins = new Uint8Array(analyser.frequencyBinCount);
    currBins = new Uint8Array(analyser.frequencyBinCount);

    sourceBus.connect(analyser);
    sourceBus.connect(dryGain);
    dryGain.connect(audioCtx.destination);
    wetGain.connect(audioCtx.destination);

    buildDSPChain();
    applyUnitaryBypass(true);
    startFepLoop();
    return audioCtx;
  }

  function teardownDSPChain() {
    for (const lfo of activeLFOs) {
      try { lfo.stop(); lfo.disconnect(); } catch (_) {}
    }
    activeLFOs = [];

    if (pinkNoiseSrc) {
      try { pinkNoiseSrc.stop(); pinkNoiseSrc.disconnect(); } catch (_) {}
      pinkNoiseSrc = null;
    }
    pinkNoiseGain = null;
    fepNotchNode = null;

    if (dspInput) {
      try { sourceBus.disconnect(dspInput); } catch (_) {}
      try { dspInput.disconnect(); } catch (_) {}
      dspInput = null;
    }
    if (dspOutput) {
      try { dspOutput.disconnect(); } catch (_) {}
      dspOutput = null;
    }
  }

  function buildDSPChain() {
    if (!audioCtx) return;
    teardownDSPChain();

    const p = PRESETS[state.preset] || PRESETS.pebble_v2;
    const fepScale = state.fepPct / 100;
    const spatialScale = state.spatialPct / 100;
    const entropyScale = state.entropyPct / 100;

    // 1. Pre-Gain (Law 2 norm headroom)
    const preGain = audioCtx.createGain();
    preGain.gain.value = p.preGain;
    dspInput = preGain;

    // 2. Law 1 — Cutoff D-Conservation: 24 dB/oct HPF + Parallel Virtual Bass Fiber
    const mainHP1 = makeFilter(audioCtx, "highpass", p.mainHighPassHz);
    const mainHP2 = makeFilter(audioCtx, "highpass", p.mainHighPassHz);
    const sumNode = audioCtx.createGain();
    sumNode.gain.value = 1.0;

    preGain.connect(mainHP1);
    mainHP1.connect(mainHP2);
    mainHP2.connect(sumNode);

    if (p.virtualBassMix > 0) {
      const subLP = makeFilter(audioCtx, "lowpass", p.mainHighPassHz);
      const bassShaper = audioCtx.createWaveShaper();
      bassShaper.curve = createHarmonicCurve(2.0, 0.22);
      bassShaper.oversample = "2x";

      const harmHP = makeFilter(audioCtx, "highpass", Math.max(85, p.mainHighPassHz));
      const harmLP = makeFilter(audioCtx, "lowpass", Math.max(240, p.mainHighPassHz * 2.5));
      const bassGain = audioCtx.createGain();
      bassGain.gain.value = p.virtualBassMix;

      preGain.connect(subLP);
      subLP.connect(bassShaper);
      bassShaper.connect(harmHP);
      harmHP.connect(harmLP);
      harmLP.connect(bassGain);
      bassGain.connect(sumNode);
    }

    // 3. Psychoacoustic EQ Stack + Dynamic FEP 3.15 kHz Ear-Canal Notch
    let eqOut = sumNode;
    for (const band of p.eq) {
      const filter = makeFilter(audioCtx, band.type, band.freq, band.q, band.gain);
      eqOut.connect(filter);
      eqOut = filter;
    }

    fepNotchNode = makeFilter(
      audioCtx,
      "peaking",
      3150,
      1.6,
      p.fepBaseNotchDb * fepScale
    );
    eqOut.connect(fepNotchNode);
    eqOut = fepNotchNode;

    // 4. Sub-Conscious Anti-Compression Air Exciter (4x oversampled)
    const spatialIn = audioCtx.createGain();
    spatialIn.gain.value = 1.0;
    eqOut.connect(spatialIn);

    if (p.airExciterMix > 0) {
      const airPreHP = makeFilter(audioCtx, "highpass", 6500);
      const airShaper = audioCtx.createWaveShaper();
      airShaper.curve = createHarmonicCurve(1.6, 0.15);
      airShaper.oversample = "4x";
      const airPostHP = makeFilter(audioCtx, "highpass", 7500);
      const airPostLP = makeFilter(audioCtx, "lowpass", 16500);
      const airGain = audioCtx.createGain();
      airGain.gain.value = p.airExciterMix;

      eqOut.connect(airPreHP);
      airPreHP.connect(airShaper);
      airShaper.connect(airPostHP);
      airPostHP.connect(airPostLP);
      airPostLP.connect(airGain);
      airGain.connect(spatialIn);
    }

    // 5. Law 3 — Symplectic Spatial Stage (Mid/Side + Speaker XTC or Headphone Haas)
    const splitter = audioCtx.createChannelSplitter(2);
    const merger = audioCtx.createChannelMerger(2);
    spatialIn.connect(splitter);

    const effectiveWidth = 1.0 + (p.stereoWidth - 1.0) * spatialScale;
    const sameCoef = 0.5 * (1 + effectiveWidth);
    const crossCoef = 0.5 * (1 - effectiveWidth);

    const ll = audioCtx.createGain(); ll.gain.value = sameCoef;
    const lr = audioCtx.createGain(); lr.gain.value = crossCoef;
    const rl = audioCtx.createGain(); rl.gain.value = crossCoef;
    const rr = audioCtx.createGain(); rr.gain.value = sameCoef;

    splitter.connect(ll, 0); ll.connect(merger, 0, 0);
    splitter.connect(lr, 1); lr.connect(merger, 0, 0);
    splitter.connect(rl, 0); rl.connect(merger, 0, 1);
    splitter.connect(rr, 1); rr.connect(merger, 0, 1);

    // Speaker-only Nearfield Crosstalk Cancellation (XTC)
    const xtcLevel = p.xtcAmount * spatialScale;
    if (xtcLevel > 0.001) {
      const buildXTCBranch = (fromCh, toCh) => {
        const hp = makeFilter(audioCtx, "highpass", 280);
        const lp = makeFilter(audioCtx, "lowpass", 4500);
        const delay = audioCtx.createDelay(0.01);
        delay.delayTime.value = p.xtcDelaySec;
        const inv = audioCtx.createGain();
        inv.gain.value = -xtcLevel;

        splitter.connect(hp, fromCh);
        hp.connect(lp);
        lp.connect(delay);
        delay.connect(inv);
        inv.connect(merger, 0, toCh);
      };
      buildXTCBranch(0, 1);
      buildXTCBranch(1, 0);
    }

    // Headphone/Earbud-only Subtle Haas Micro-Delay (0.45 ms out-of-head cue)
    const haasLevel = p.haasMix * spatialScale;
    if (haasLevel > 0.001) {
      const haasHP = makeFilter(audioCtx, "highpass", 350);
      const haasLP = makeFilter(audioCtx, "lowpass", 5500);
      const haasDelay = audioCtx.createDelay(0.01);
      haasDelay.delayTime.value = 0.00045;
      const haasGain = audioCtx.createGain();
      haasGain.gain.value = haasLevel;

      splitter.connect(haasHP, 0);
      haasHP.connect(haasLP);
      haasLP.connect(haasDelay);
      haasDelay.connect(haasGain);
      haasGain.connect(merger, 0, 1);
    }

    // 6. Law 4 — Augmented Fiber-Receipt: GLE 4-Tap Air + Gated 1/f Pink-Noise Bath
    const depthLevel = p.depthMix * spatialScale;
    if (depthLevel > 0.001) {
      const rng = mulberry32(0x20260404);
      const airTaps = [
        { from: 0, to: 1, delay: 0.0067, weight: 0.55, lfoHz: 0.17 + rng() * 0.02 },
        { from: 1, to: 0, delay: 0.0113, weight: 0.55, lfoHz: 0.23 + rng() * 0.02 },
        { from: 0, to: 1, delay: 0.0149, weight: 0.42, lfoHz: 0.31 + rng() * 0.02 },
        { from: 1, to: 0, delay: 0.0179, weight: 0.42, lfoHz: 0.41 + rng() * 0.02 }
      ];

      const driftAmt = p.gleDriftSec * (0.35 + entropyScale * 1.15);

      for (const tap of airTaps) {
        const hp = makeFilter(audioCtx, "highpass", 450);
        const lp = makeFilter(audioCtx, "lowpass", 4200);
        const delay = audioCtx.createDelay(0.05);
        delay.delayTime.value = tap.delay;

        if (driftAmt > 0) {
          const lfo = audioCtx.createOscillator();
          lfo.type = "sine";
          lfo.frequency.value = tap.lfoHz;
          const lfoDepth = audioCtx.createGain();
          lfoDepth.gain.value = driftAmt;
          lfo.connect(lfoDepth);
          lfoDepth.connect(delay.delayTime);
          lfo.start();
          activeLFOs.push(lfo);
        }

        const gain = audioCtx.createGain();
        gain.gain.value = depthLevel * tap.weight;

        splitter.connect(hp, tap.from);
        hp.connect(lp);
        lp.connect(delay);
        delay.connect(gain);
        gain.connect(merger, 0, tap.to);
      }
    }

    // Signal-gated deterministic 1/f orthogonal air bath (strictly silent on pause)
    if (entropyScale > 0.01) {
      pinkNoiseSrc = audioCtx.createBufferSource();
      pinkNoiseSrc.buffer = createPinkNoiseBuffer(audioCtx);
      pinkNoiseSrc.loop = true;

      const pnHP = makeFilter(audioCtx, "highpass", 5500);
      const pnLP = makeFilter(audioCtx, "lowpass", 15500);
      pinkNoiseGain = audioCtx.createGain();
      pinkNoiseGain.gain.value = 0.0;

      pinkNoiseSrc.connect(pnHP);
      pnHP.connect(pnLP);
      pnLP.connect(pinkNoiseGain);
      pinkNoiseGain.connect(merger);
      pinkNoiseSrc.start();
    }

    // 7. Protective Soft-Knee Limiter (Law 2 norm closure)
    const limiter = audioCtx.createDynamicsCompressor();
    limiter.threshold.value = -3.5;
    limiter.knee.value = 6.0;
    limiter.ratio.value = 12.0;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.14;

    merger.connect(limiter);
    limiter.connect(wetGain);
    sourceBus.connect(preGain);
    dspOutput = limiter;
  }

  // Law 2 Unitary Equal-Power Rotation: cos^2(theta) + sin^2(theta) = 1
  function applyUnitaryBypass(immediate = false) {
    if (!audioCtx || !dryGain || !wetGain) return;
    const now = audioCtx.currentTime;
    const tau = immediate ? 0.005 : 0.025;
    const theta = state.enabled ? Math.PI * 0.5 : 0.0;

    dryGain.gain.cancelScheduledValues(now);
    wetGain.gain.cancelScheduledValues(now);
    dryGain.gain.setTargetAtTime(Math.cos(theta), now, tau);
    wetGain.gain.setTargetAtTime(Math.sin(theta), now, tau);
  }

  // Real-Time FEP Surprisal Detector S(t) (25 Hz ultra-lightweight loop)
  function startFepLoop() {
    if (fepTimer) return;
    fepTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== "running" || !analyser || !state.enabled) {
        surprisalS *= 0.8;
        if (pinkNoiseGain && audioCtx) {
          pinkNoiseGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.05);
        }
        return;
      }

      analyser.getByteFrequencyData(currBins);
      let flux = 0;
      let energy = 0;
      const len = currBins.length;

      for (let i = 2; i < len; i++) {
        const val = currBins[i];
        energy += val;
        const diff = val - prevBins[i];
        if (diff > 0) flux += diff;
        prevBins[i] = val;
      }

      const avgEnergy = energy / (len * 255);
      const rawFlux = Math.min(1.0, flux / (len * 24));

      // Fast transient attack, smooth relaxation decay
      surprisalS = rawFlux > surprisalS
        ? surprisalS * 0.35 + rawFlux * 0.65
        : surprisalS * 0.88 + rawFlux * 0.12;

      const p = PRESETS[state.preset] || PRESETS.pebble_v2;
      const fepScale = state.fepPct / 100;

      // High S(t) -> crisp transients; Low S(t) -> deeper FEP relaxation notch
      const relaxWeight = 1.0 - surprisalS;
      const targetNotch =
        (p.fepBaseNotchDb * 0.35 + (p.fepMaxNotchDb - p.fepBaseNotchDb * 0.35) * relaxWeight) *
        fepScale;

      currentNotchDb = targetNotch;

      if (fepNotchNode) {
        fepNotchNode.gain.setTargetAtTime(targetNotch, audioCtx.currentTime, 0.06);
      }

      // Gate orthogonal 1/f air bath to real signal presence (~-58 dB max, 0 on silence)
      if (pinkNoiseGain) {
        const entropyScale = state.entropyPct / 100;
        const signalGate = avgEnergy > 0.015 ? Math.min(1.0, avgEnergy * 2.5) : 0.0;
        pinkNoiseGain.gain.setTargetAtTime(
          signalGate * entropyScale * 0.0022,
          audioCtx.currentTime,
          0.08
        );
      }
    }, 40);
  }

  function hookMediaElement(el) {
    if (!(el instanceof HTMLMediaElement) || hookedElements.has(el)) return;
    try {
      const ctx = ensureContext();
      if (!ctx) return;

      const src = ctx.createMediaElementSource(el);
      src.connect(sourceBus);
      hookedElements.add(el);
      hookedCount++;

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    } catch (_) {
      // Ignore already-attached or CORS-restricted elements
    }
  }

  function scanAndHookAll() {
    document.querySelectorAll("audio, video").forEach(hookMediaElement);
  }

  // Hook existing media right away + catch newly created players
  scanAndHookAll();
  document.addEventListener(
    "play",
    (e) => {
      hookMediaElement(e.target);
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    },
    true
  );

  // Listen to Popup commands
  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.type) return;

    if (msg.type === "MANIFOLD_SET_STATE" && msg.state) {
      const prevPreset = state.preset;
      const prevSpatial = state.spatialPct;
      const prevEntropy = state.entropyPct;
      const prevFep = state.fepPct;

      state = { ...state, ...msg.state };
      scanAndHookAll();

      if (audioCtx) {
        const needsRebuild =
          prevPreset !== state.preset ||
          prevSpatial !== state.spatialPct ||
          prevEntropy !== state.entropyPct ||
          prevFep !== state.fepPct;

        if (needsRebuild) buildDSPChain();
        applyUnitaryBypass(false);
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      }

      sendResponse({ ok: true, hooked: hookedCount });
      return true;
    }

    if (msg.type === "MANIFOLD_GET_TELEMETRY") {
      sendResponse({
        hooked: hookedCount,
        surprisal: surprisalS,
        notchDb: currentNotchDb
      });
      return true;
    }
  });
})();