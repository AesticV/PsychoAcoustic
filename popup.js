(() => {
  "use strict";

  const api = globalThis.browser || globalThis.chrome;

  const DEFAULT_STATE = {
    enabled: true,
    preset: "pebble_v2",
    fepPct: 100,
    spatialPct: 100,
    entropyPct: 40
  };

  let state = { ...DEFAULT_STATE };
  let activeTabId = null;
  let telemetryTimer = null;

  const toggleBtn = document.getElementById("toggleBtn");
  const toggleLabel = document.getElementById("toggleLabel");
  const presetSelect = document.getElementById("presetSelect");
  const spatialModeTag = document.getElementById("spatialModeTag");
  const fepSlider = document.getElementById("fepSlider");
  const spatialSlider = document.getElementById("spatialSlider");
  const entropySlider = document.getElementById("entropySlider");
  const fepVal = document.getElementById("fepVal");
  const spatialVal = document.getElementById("spatialVal");
  const entropyVal = document.getElementById("entropyVal");
  const surprisalBar = document.getElementById("surprisalBar");
  const notchReadout = document.getElementById("notchReadout");
  const hookStatus = document.getElementById("hookStatus");

  function renderUI() {
    toggleBtn.setAttribute("aria-pressed", String(state.enabled));
    toggleLabel.textContent = state.enabled
      ? "DSP ON — Manifold Active"
      : "DSP OFF — Lossless Bypass";

    presetSelect.value = state.preset;
    spatialModeTag.textContent =
      state.preset === "pebble_v2" || state.preset === "laptop"
        ? "XTC 3D"
        : state.preset === "phone"
          ? "MONO SAFE"
          : "HAAS AIR";

    fepSlider.value = state.fepPct;
    spatialSlider.value = state.spatialPct;
    entropySlider.value = state.entropyPct;

    fepVal.textContent = `${state.fepPct}%`;
    spatialVal.textContent = `${state.spatialPct}%`;
    entropyVal.textContent = `${state.entropyPct}%`;
  }

  async function saveAndSync() {
    renderUI();
    try {
      await api.storage.local.set({ manifoldStateV2: state });
    } catch (_) {}

    if (activeTabId == null) return;
    try {
      const res = await api.tabs.sendMessage(activeTabId, {
        type: "MANIFOLD_SET_STATE",
        state
      });
      if (res && typeof res.hooked === "number") {
        hookStatus.textContent =
          res.hooked > 0
            ? `Hooked ${res.hooked} stream${res.hooked > 1 ? "s" : ""}`
            : "Ready (press Play on page)";
      }
    } catch (_) {
      hookStatus.textContent = "Unsupported page (open media tab)";
    }
  }

  async function pollTelemetry() {
    if (activeTabId == null) return;
    try {
      const t = await api.tabs.sendMessage(activeTabId, {
        type: "MANIFOLD_GET_TELEMETRY"
      });
      if (!t) return;
      const pct = Math.max(0, Math.min(100, Math.round((t.surprisal || 0) * 100)));
      surprisalBar.style.width = `${pct}%`;
      notchReadout.textContent = `${(t.notchDb || 0).toFixed(1)} dB`;
      hookStatus.textContent =
        t.hooked > 0
          ? `Hooked ${t.hooked} stream${t.hooked > 1 ? "s" : ""}`
          : "Ready (press Play on page)";
    } catch (_) {}
  }

  async function init() {
    try {
      const stored = await api.storage.local.get("manifoldStateV2");
      if (stored && stored.manifoldStateV2) {
        state = { ...DEFAULT_STATE, ...stored.manifoldStateV2 };
      }
    } catch (_) {}

    renderUI();

    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      if (!tabs || !tabs[0] || tabs[0].id == null) {
        hookStatus.textContent = "No active tab";
        return;
      }
      activeTabId = tabs[0].id;

      await api.scripting.executeScript({
        target: { tabId: activeTabId },
        files: ["content.js"]
      });

      await saveAndSync();
      telemetryTimer = setInterval(pollTelemetry, 140);
    } catch (_) {
      hookStatus.textContent = "Cannot hook system/about page";
    }
  }

  toggleBtn.addEventListener("click", () => {
    state.enabled = !state.enabled;
    saveAndSync();
  });

  presetSelect.addEventListener("change", () => {
    state.preset = presetSelect.value;
    saveAndSync();
  });

  fepSlider.addEventListener("input", () => {
    state.fepPct = Number(fepSlider.value);
    saveAndSync();
  });

  spatialSlider.addEventListener("input", () => {
    state.spatialPct = Number(spatialSlider.value);
    saveAndSync();
  });

  entropySlider.addEventListener("input", () => {
    state.entropyPct = Number(entropySlider.value);
    saveAndSync();
  });

  window.addEventListener("unload", () => {
    if (telemetryTimer) clearInterval(telemetryTimer);
  });

  init();
})();