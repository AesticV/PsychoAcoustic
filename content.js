(() => {
  "use strict";

  // Switch this one word to match your hardware:
  // "pebble_v2" | "laptop" | "phone" | "headphones" | "earbuds"
  const ACTIVE_PRESET = "pebble_v2";

  const PRESETS = {
    // Sound BlasterX G1 -> Creative Pebble V2 (High Gain) / 2" Desktop Speakers
    pebble_v2: {
      preGain: 0.78,
      mainHighPassHz: 92,
      virtualBassMix: 0.18,
      airExciterMix: 0.04,
      stereoWidth: 1.18,
      xtcAmount: 0.18,        // Lower to 0.10 or 0.0 for a wider off-axis sweet spot
      xtcDelaySec: 0.00024,
      depthMix: 0.08,
      gleDriftSec: 0.00018,
      eq: [
        { type: "peaking",   freq: 115,   q: 1.2, gain:  1.2 }, // Gentle upper-bass warmth
        { type: "peaking",   freq: 300,   q: 1.4, gain: -2.5 }, // De-boxiness / desk cleanup
        { type: "peaking",   freq: 900,   q: 0.9, gain: -1.8 }, // Tame Pebble V2 midrange hump
        { type: "peaking",   freq: 3150,  q: 1.6, gain: -2.2 }, // FEP ear-canal relaxation notch
        { type: "peaking",   freq: 5200,  q: 1.2, gain:  1.4 }, // Compensate 2" driver beaming
        { type: "highshelf", freq: 11000, q: 0.7, gain:  2.2 }  // Open top-end air
      ]
    },

    // Laptop / Internal Speakers
    laptop: {
      preGain: 0.75,
      mainHighPassHz: 135,
      virtualBassMix: 0.24,
      airExciterMix: 0.05,
      stereoWidth: 1.10,
      xtcAmount: 0.08,
      xtcDelaySec: 0.00020,
      depthMix: 0.06,
      gleDriftSec: 0.00018,
      eq: [
        { type: "peaking",   freq: 160,   q: 1.2, gain:  1.5 }, // Warmth above laptop rolloff
        { type: "peaking",   freq: 450,   q: 1.4, gain: -2.0 }, // Cut thin chassis honk
        { type: "peaking",   freq: 1100,  q: 1.0, gain: -1.5 }, // Reduce nasal mids
        { type: "peaking",   freq: 3150,  q: 1.6, gain: -2.4 }, // FEP ear-canal relaxation notch
        { type: "highshelf", freq: 10000, q: 0.7, gain:  2.0 }  // Crispness
      ]
    },

    // Phone Speakers (Firefox Android)
    phone: {
      preGain: 0.75,
      mainHighPassHz: 160,
      virtualBassMix: 0.22,
      airExciterMix: 0.04,
      stereoWidth: 1.05,
      xtcAmount: 0.0,         // Off: no stereo speaker triangle on phones
      xtcDelaySec: 0.00020,
      depthMix: 0.05,
      gleDriftSec: 0.00016,
      eq: [
        { type: "peaking",   freq: 200,   q: 1.2, gain:  1.5 }, // Perceived body without buzz
        { type: "peaking",   freq: 950,   q: 1.1, gain: -1.8 }, // Tame tiny-driver shoutiness
        { type: "peaking",   freq: 3150,  q: 1.6, gain: -2.6 }, // FEP ear-canal relaxation notch
        { type: "highshelf", freq: 9500,  q: 0.7, gain:  1.5 }  // Clean top end
      ]
    },

    // Over-Ear Headphones
    headphones: {
      preGain: 0.85,
      mainHighPassHz: 30,
      virtualBassMix: 0.05,
      airExciterMix: 0.03,
      stereoWidth: 1.05,
      xtcAmount: 0.0,         // Always 0 on headphones (ears already isolated)
      xtcDelaySec: 0.00020,
      depthMix: 0.05,
      gleDriftSec: 0.00015,
      eq: [
        { type: "peaking",   freq: 3150,  q: 1.6, gain: -2.0 }, // FEP ear-canal relaxation notch
        { type: "highshelf", freq: 11500, q: 0.7, gain:  1.2 }  // Subtle airy sparkle
      ]
    },

    // Earbuds / IEMs
    earbuds: {
      preGain: 0.85,
      mainHighPassHz: 40,
      virtualBassMix: 0.08,
      airExciterMix: 0.03,
      stereoWidth: 1.06,
      xtcAmount: 0.0,         // Always 0 on earbuds/IEMs
      xtcDelaySec: 0.00020,
      depthMix: 0.06,
      gleDriftSec: 0.00015,
      eq: [
        { type: "peaking",   freq: 3150,  q: 1.7, gain: -2.5 }, // Stronger ear-canal fatigue relief
        { type: "highshelf", freq: 11500, q: 0.7, gain:  1.4 }  // Openness outside the head
      ]
    }
  };

  const CONFIG = PRESETS[ACTIVE_PRESET] || PRESETS.pebble_v2;

  let audioCtx = null;
  let masterInput = null;
  const hookedElements = new WeakSet();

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

  function initDSP() {
    if (audioCtx) return audioCtx;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    audioCtx = new AudioContextClass();

    // 1. Pre-Gain (Law 2 norm headroom)
    const preGain = audioCtx.createGain();
    preGain.gain.value = CONFIG.preGain;
    masterInput = preGain;

    // 2. Law 1 — Cutoff D-Conservation: 24 dB/oct HPF + Parallel Virtual Bass Fiber
    const mainHP1 = makeFilter(audioCtx, "highpass", CONFIG.mainHighPassHz);
    const mainHP2 = makeFilter(audioCtx, "highpass", CONFIG.mainHighPassHz);

    const sumNode = audioCtx.createGain();
    sumNode.gain.value = 1.0;

    preGain.connect(mainHP1);
    mainHP1.connect(mainHP2);
    mainHP2.connect(sumNode);

    if (CONFIG.virtualBassMix > 0) {
      const subLP = makeFilter(audioCtx, "lowpass", CONFIG.mainHighPassHz);
      const bassShaper = audioCtx.createWaveShaper();
      bassShaper.curve = createHarmonicCurve(2.0, 0.22);
      bassShaper.oversample = "2x";

      const harmHP = makeFilter(audioCtx, "highpass", Math.max(85, CONFIG.mainHighPassHz));
      const harmLP = makeFilter(audioCtx, "lowpass", Math.max(240, CONFIG.mainHighPassHz * 2.5));
      const bassGain = audioCtx.createGain();
      bassGain.gain.value = CONFIG.virtualBassMix;

      preGain.connect(subLP);
      subLP.connect(bassShaper);
      bassShaper.connect(harmHP);
      harmHP.connect(harmLP);
      harmLP.connect(bassGain);
      bassGain.connect(sumNode);
    }

    // 3. Psychoacoustic + FEP EQ Stack
    let eqOut = sumNode;
    for (const band of CONFIG.eq) {
      const filter = makeFilter(audioCtx, band.type, band.freq, band.q, band.gain);
      eqOut.connect(filter);
      eqOut = filter;
    }

    // 4. Sub-Conscious Anti-Compression Air Exciter (4x oversampled)
    const spatialIn = audioCtx.createGain();
    spatialIn.gain.value = 1.0;
    eqOut.connect(spatialIn);

    if (CONFIG.airExciterMix > 0) {
      const airPreHP = makeFilter(audioCtx, "highpass", 6500);
      const airShaper = audioCtx.createWaveShaper();
      airShaper.curve = createHarmonicCurve(1.6, 0.15);
      airShaper.oversample = "4x";
      const airPostHP = makeFilter(audioCtx, "highpass", 7500);
      const airPostLP = makeFilter(audioCtx, "lowpass", 16500);
      const airGain = audioCtx.createGain();
      airGain.gain.value = CONFIG.airExciterMix;

      eqOut.connect(airPreHP);
      airPreHP.connect(airShaper);
      airShaper.connect(airPostHP);
      airPostHP.connect(airPostLP);
      airPostLP.connect(airGain);
      airGain.connect(spatialIn);
    }

    // 5. Spatial Stage: Law 3 Mid/Side + Nearfield XTC + Law 4 GLE 4-Tap Air
    const splitter = audioCtx.createChannelSplitter(2);
    const merger = audioCtx.createChannelMerger(2);
    spatialIn.connect(splitter);

    const w = CONFIG.stereoWidth;
    const sameCoef = 0.5 * (1 + w);
    const crossCoef = 0.5 * (1 - w);

    const ll = audioCtx.createGain(); ll.gain.value = sameCoef;
    const lr = audioCtx.createGain(); lr.gain.value = crossCoef;
    const rl = audioCtx.createGain(); rl.gain.value = crossCoef;
    const rr = audioCtx.createGain(); rr.gain.value = sameCoef;

    splitter.connect(ll, 0); ll.connect(merger, 0, 0);
    splitter.connect(lr, 1); lr.connect(merger, 0, 0);
    splitter.connect(rl, 0); rl.connect(merger, 0, 1);
    splitter.connect(rr, 1); rr.connect(merger, 0, 1);

    if (CONFIG.xtcAmount > 0) {
      const buildXTCBranch = (fromCh, toCh) => {
        const hp = makeFilter(audioCtx, "highpass", 280);
        const lp = makeFilter(audioCtx, "lowpass", 4500);
        const delay = audioCtx.createDelay(0.01);
        delay.delayTime.value = CONFIG.xtcDelaySec;
        const inv = audioCtx.createGain();
        inv.gain.value = -CONFIG.xtcAmount;

        splitter.connect(hp, fromCh);
        hp.connect(lp);
        lp.connect(delay);
        delay.connect(inv);
        inv.connect(merger, 0, toCh);
      };
      buildXTCBranch(0, 1);
      buildXTCBranch(1, 0);
    }

    if (CONFIG.depthMix > 0) {
      const airTaps = [
        { from: 0, to: 1, delay: 0.0067, weight: 0.55, lfoHz: 0.17 },
        { from: 1, to: 0, delay: 0.0113, weight: 0.55, lfoHz: 0.23 },
        { from: 0, to: 1, delay: 0.0149, weight: 0.42, lfoHz: 0.31 },
        { from: 1, to: 0, delay: 0.0179, weight: 0.42, lfoHz: 0.41 }
      ];

      for (const tap of airTaps) {
        const hp = makeFilter(audioCtx, "highpass", 450);
        const lp = makeFilter(audioCtx, "lowpass", 4200);
        const delay = audioCtx.createDelay(0.05);
        delay.delayTime.value = tap.delay;

        if (CONFIG.gleDriftSec > 0) {
          const lfo = audioCtx.createOscillator();
          lfo.type = "sine";
          lfo.frequency.value = tap.lfoHz;
          const lfoDepth = audioCtx.createGain();
          lfoDepth.gain.value = CONFIG.gleDriftSec;
          lfo.connect(lfoDepth);
          lfoDepth.connect(delay.delayTime);
          lfo.start();
        }

        const gain = audioCtx.createGain();
        gain.gain.value = CONFIG.depthMix * tap.weight;

        splitter.connect(hp, tap.from);
        hp.connect(lp);
        lp.connect(delay);
        delay.connect(gain);
        gain.connect(merger, 0, tap.to);
      }
    }

    // 6. Protective Soft-Knee Limiter (Law 2 norm closure)
    const limiter = audioCtx.createDynamicsCompressor();
    limiter.threshold.value = -3.5;
    limiter.knee.value = 6.0;
    limiter.ratio.value = 12.0;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.14;

    merger.connect(limiter);
    limiter.connect(audioCtx.destination);

    return audioCtx;
  }

  function hookMediaElement(el) {
    if (!(el instanceof HTMLMediaElement) || hookedElements.has(el)) return;

    try {
      const ctx = initDSP();
      if (!ctx) return;

      const source = ctx.createMediaElementSource(el);
      source.connect(masterInput);
      hookedElements.add(el);

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    } catch (_) {
      // Ignore already-attached or CORS-restricted media
    }
  }

  document.addEventListener("play", (e) => {
    hookMediaElement(e.target);
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }, true);
})();
