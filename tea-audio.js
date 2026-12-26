'use strict';

/* Subtle Web Audio procedural foley for the Song tea-study desk.
   Muted by default; zero external audio assets. */
const teaSound = (() => {
  const STORAGE_KEY = 'kitchen-road-sound';
  let enabled = false;
  try { enabled = localStorage.getItem(STORAGE_KEY) === 'on'; } catch {}

  let ctx = null;
  let master = null;
  let whiteBuf = null;
  let pinkBuf = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0.62;
      master.connect(comp);
      comp.connect(ctx.destination);

      const len = ctx.sampleRate;
      whiteBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const wd = whiteBuf.getChannelData(0);
      for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;

      pinkBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const pd = pinkBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        pd[i] = (b0 + b1 + b2 + w * 0.14) * 0.65;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function tone(ac, { type = 'sine', f0, f1 = f0, start, dur, gain, q = 1 }) {
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(0.004, dur * 0.18));
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    if (q > 1) {
      const filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = f0;
      filt.Q.value = q;
      osc.connect(filt);
      filt.connect(env);
    } else {
      osc.connect(env);
    }
    env.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  function noiseBurst(ac, { buffer, start, dur, gain, filter = 'bandpass', f0 = 1400, f1 = f0, q = 1.8, attack = 0.006 }) {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filt = ac.createBiquadFilter();
    filt.type = filter;
    filt.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) filt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + dur);
    filt.Q.value = q;
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(attack, dur * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filt);
    filt.connect(env);
    env.connect(master);
    src.start(start, Math.random() * 0.4, dur + 0.02);
  }

  function ceramicTap(ac, t, pitch = 1, volume = 1) {
    // Smoked-walnut wood cradle + delicate porcelain glaze knock
    tone(ac, { f0: 195 * pitch, f1: 92 * pitch, start: t, dur: 0.046, gain: 0.14 * volume });
    tone(ac, { f0: 2420 * pitch, f1: 2360 * pitch, start: t, dur: 0.032, gain: 0.036 * volume });
    tone(ac, { f0: 3860 * pitch, f1: 3780 * pitch, start: t, dur: 0.022, gain: 0.022 * volume });
    noiseBurst(ac, { buffer: whiteBuf, start: t, dur: 0.024, gain: 0.055 * volume, f0: 1350 * pitch, q: 2.2, attack: 0.002 });
  }

  function bambooKnock(ac, t, pitch = 1, volume = 1) {
    tone(ac, { type: 'triangle', f0: 660 * pitch, f1: 520 * pitch, start: t, dur: 0.036, gain: 0.095 * volume });
    tone(ac, { f0: 1420 * pitch, f1: 1290 * pitch, start: t, dur: 0.026, gain: 0.045 * volume });
    noiseBurst(ac, { buffer: whiteBuf, start: t, dur: 0.028, gain: 0.08 * volume, f0: 1120 * pitch, q: 3.1, attack: 0.002 });
  }

  function run(fn) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;
    try { fn(ac, ac.currentTime + 0.005); } catch {}
  }

  function playLots() {
    run((ac, t) => {
      // Bamboo slips rattling inside the carved tube
      bambooKnock(ac, t + 0.000, 0.96, 0.85);
      bambooKnock(ac, t + 0.058, 1.12, 0.72);
      bambooKnock(ac, t + 0.118, 0.91, 0.95);
      bambooKnock(ac, t + 0.186, 1.18, 0.68);
      // Bamboo slip sliding upward out of the cup
      noiseBurst(ac, { buffer: pinkBuf, start: t + 0.17, dur: 0.17, gain: 0.065, f0: 1650, f1: 2750, q: 2.1, attack: 0.035 });
      // Three porcelain cards settling into the left, right and center walnut slots
      ceramicTap(ac, t + 0.50, 0.95, 0.62);
      ceramicTap(ac, t + 0.60, 1.03, 0.70);
      ceramicTap(ac, t + 0.70, 1.00, 0.88);
    });
  }

  function playTile() {
    run((ac, t) => ceramicTap(ac, t, 0.97 + Math.random() * 0.06, 0.82));
  }

  function playFlip() {
    run((ac, t) => {
      noiseBurst(ac, { buffer: pinkBuf, start: t, dur: 0.11, gain: 0.075, f0: 760, f1: 1820, q: 1.4, attack: 0.018 });
      tone(ac, { f0: 2780, f1: 2620, start: t + 0.015, dur: 0.025, gain: 0.026 });
    });
  }

  function playBook(opening = true) {
    run((ac, t) => {
      // Soft Xuan-paper rustle across the linen binding
      noiseBurst(ac, { buffer: pinkBuf, start: t, dur: 0.24, gain: 0.095, f0: opening ? 1350 : 2100, f1: opening ? 2650 : 1200, q: 1.2, attack: 0.05 });
      noiseBurst(ac, { buffer: whiteBuf, start: t + 0.09, dur: 0.16, gain: 0.042, f0: 2800, f1: 1850, q: 1.5, attack: 0.04 });
      if (!opening) {
        tone(ac, { f0: 128, f1: 68, start: t + 0.22, dur: 0.075, gain: 0.13 });
      }
    });
  }

  function playSeal() {
    run((ac, t) => {
      // Carved stone stamp pressing softly onto antique Xuan paper
      tone(ac, { f0: 132, f1: 62, start: t, dur: 0.09, gain: 0.20 });
      noiseBurst(ac, { buffer: pinkBuf, start: t, dur: 0.055, gain: 0.10, filter: 'lowpass', f0: 1150, q: 0.9, attack: 0.004 });
      tone(ac, { f0: 1680, f1: 1580, start: t + 0.012, dur: 0.03, gain: 0.022 });
    });
  }

  function playLock(locked = true) {
    run((ac, t) => {
      if (locked) {
        // Warm smoked-walnut mortise latch + subtle gilded porcelain pin
        tone(ac, { f0: 245, f1: 112, start: t, dur: 0.044, gain: 0.15 });
        tone(ac, { f0: 1980, f1: 1930, start: t + 0.006, dur: 0.038, gain: 0.042 });
        noiseBurst(ac, { buffer: whiteBuf, start: t, dur: 0.02, gain: 0.045, f0: 1450, q: 2.6, attack: 0.002 });
      } else {
        tone(ac, { f0: 180, f1: 265, start: t, dur: 0.032, gain: 0.10 });
        noiseBurst(ac, { buffer: whiteBuf, start: t, dur: 0.018, gain: 0.035, f0: 1850, q: 2.0, attack: 0.002 });
      }
    });
  }

  function playChime() {
    // Celadon tea-bowl chime for explicit kitchen timer completion
    const ac = ensureContext();
    if (!ac) return;
    try {
      const t = ac.currentTime + 0.01;
      for (const offset of [0, 0.36]) {
        const vol = offset === 0 ? 1 : 0.72;
        tone(ac, { f0: 784, f1: 782, start: t + offset, dur: 1.25, gain: 0.095 * vol });
        tone(ac, { f0: 1174.66, f1: 1171, start: t + offset + 0.006, dur: 0.95, gain: 0.052 * vol });
        tone(ac, { f0: 1567.98, f1: 1563, start: t + offset + 0.012, dur: 0.65, gain: 0.026 * vol });
      }
    } catch {}
  }

  function playToggleOn() {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const t = ac.currentTime + 0.005;
      // Gentle celadon porcelain confirmation chime
      tone(ac, { f0: 1046.5, f1: 1042, start: t, dur: 0.20, gain: 0.075 });
      tone(ac, { f0: 1568, f1: 1562, start: t + 0.008, dur: 0.15, gain: 0.036 });
      noiseBurst(ac, { buffer: whiteBuf, start: t, dur: 0.018, gain: 0.03, f0: 2100, q: 2.5, attack: 0.002 });
    } catch {}
  }

  function syncButton(button) {
    if (!button) return;
    button.setAttribute('aria-pressed', String(enabled));
    const label = enabled ? '关闭茶室微声效' : '开启茶室微声效';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.dataset.sound = enabled ? 'on' : 'off';
  }

  function setEnabled(next, { announce = false } = {}) {
    enabled = Boolean(next);
    try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch {}
    syncButton(document.getElementById('sound-toggle'));
    if (enabled) playToggleOn();
    if (announce && typeof message === 'function') {
      message('library-status', enabled ? '茶室微声效已开启。' : '茶室微声效已静音。', { autoHideMs: 2200 });
    }
    return enabled;
  }

  function bindButton() {
    const btn = document.getElementById('sound-toggle');
    if (!btn) return;
    syncButton(btn);
    btn.addEventListener('click', () => setEnabled(!enabled, { announce: true }));
  }

  function bindInteractions() {
    bindButton();
    // Wrap inspector open/close cleanly without touching g12.js
    let lastOpenAt = 0;
    if (typeof window.openInspector === 'function') {
      const origOpen = window.openInspector;
      window.openInspector = function (...args) {
        const wasOpen = document.getElementById('inspect')?.open;
        const res = origOpen.apply(this, args);
        if (!wasOpen && document.getElementById('inspect')?.open) {
          lastOpenAt = performance.now();
          playFlip();
        }
        return res;
      };
    }
    if (typeof window.closeInspector === 'function') {
      const origClose = window.closeInspector;
      window.closeInspector = function (...args) {
        const inspect = document.getElementById('inspect');
        const wasOpen = inspect?.open && !inspect.classList.contains('is-returning');
        const res = origClose.apply(this, args);
        if (wasOpen) playTile();
        return res;
      };
    }
    // Observe inspect card flip (skip automatic mobile open flip & return unflip)
    const inspectEl = document.getElementById('inspect');
    const inspectCard = document.getElementById('inspect-card');
    if (inspectEl && inspectCard) {
      let prevFlipped = inspectCard.classList.contains('is-flipped');
      new MutationObserver(() => {
        const next = inspectCard.classList.contains('is-flipped');
        if (next === prevFlipped) return;
        prevFlipped = next;
        if (inspectEl.open && !inspectEl.classList.contains('is-returning') && performance.now() - lastOpenAt > 120) {
          playFlip();
        }
      }).observe(inspectCard, { attributes: true, attributeFilter: ['class'] });
    }
    // Observe 《厨师秘笈》 physical book unfold/fold transitions
    const codexEl = document.getElementById('notes');
    if (codexEl) {
      let prevPhase = codexEl.dataset.bookPhase;
      new MutationObserver(() => {
        const phase = codexEl.dataset.bookPhase;
        if (phase === prevPhase) return;
        prevPhase = phase;
        if (phase === 'unfolding') playBook(true);
        else if (phase === 'folding') playBook(false);
      }).observe(codexEl, { attributes: true, attributeFilter: ['data-book-phase'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindInteractions, { once: true });
  } else {
    setTimeout(bindInteractions, 0);
  }

  return {
    get enabled() { return enabled; },
    setEnabled,
    toggle: () => setEnabled(!enabled, { announce: true }),
    playLots,
    playTile,
    playFlip,
    playBook,
    playSeal,
    playLock,
    playChime
  };
})();
window.teaSound = teaSound;
