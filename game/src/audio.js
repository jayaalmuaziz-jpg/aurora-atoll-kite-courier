// Aurora Atoll — synthesized sound. No audio files, no network.
"use strict";

const Sfx = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    step() { tone(180 + Math.random() * 40, 0.07, "triangle", 0.03); },
    coin() { tone(1180, 0.12, "sine", 0.1); tone(1760, 0.18, "sine", 0.08, null, 0.06); },
    shard() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.28, "sine", 0.1, null, i * 0.09)); },
    talk() { tone(520, 0.09, "triangle", 0.07, 640); },
    quest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, null, i * 0.11)); },
    ride() { tone(220, 0.25, "sawtooth", 0.045, 440); },
    splash() { tone(300, 0.2, "sine", 0.06, 140); },
    discover() { tone(784, 0.2, "sine", 0.09); tone(988, 0.3, "sine", 0.09, null, 0.1); },
    fanfare() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
        tone(f, 0.42, "triangle", 0.12, null, i * 0.16));
    },
    firework() { tone(1400, 0.5, "sine", 0.05, 300); }
  };
})();
