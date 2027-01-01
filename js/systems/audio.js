/**
 * Procedural Web Audio API sound & ambient stealth music engine.
 * Zero external audio files required; unlocks safely on first user gesture.
 * Includes built-in cooldown throttling so effects never spam or clip.
 */

const STORAGE_KEY = 'g0329_audio_enabled';

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicTimer = null;
  let musicStep = 0;

  let enabled = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'false') enabled = false;
  } catch {
    // ignore storage errors
  }

  // Cooldown timestamps (ms) to prevent unnecessary repetition
  let lastFootstepAt = 0;
  let lastAlertPingAt = 0;
  let lastUiClickAt = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();

      masterGain.gain.value = enabled ? 0.55 : 0;
      musicGain.gain.value = 0.22;
      sfxGain.gain.value = 0.72;

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    return ctx;
  }

  function startMusic() {
    if (musicTimer !== null) return;
    const bassNotes = [55, 55, 65.41, 49, 55, 55, 61.74, 49]; // A1 dark stealth pulse

    musicTimer = window.setInterval(() => {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const freq = bassNotes[musicStep % bassNotes.length];

      // Low pulsing stealth bass note
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.36);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(musicGain);

      osc.start(now);
      osc.stop(now + 0.44);

      // Subtle dark ambient pad every 4 beats
      if (musicStep % 4 === 0) {
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.setValueAtTime(freq * 4, now);
        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(0.07, now + 0.4);
        padGain.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
        pad.connect(padGain);
        padGain.connect(musicGain);
        pad.start(now);
        pad.stop(now + 1.75);
      }

      musicStep += 1;
    }, 460);
  }

  function unlock() {
    ensureContext();
    startMusic();
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // ignore storage errors
    }

    if (enabled) {
      ensureContext();
      startMusic();
    }

    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.04);
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function isEnabled() {
    return enabled;
  }

  function playTone({ freq, endFreq, duration, type = 'sine', volume = 0.25, delay = 0 }) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac || ac.state !== 'running') return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (typeof endFreq === 'number') {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playUiClick() {
    const nowMs = performance.now();
    if (nowMs - lastUiClickAt < 70) return;
    lastUiClickAt = nowMs;
    playTone({ freq: 620, endFreq: 480, duration: 0.06, type: 'triangle', volume: 0.12 });
  }

  function playFootstep(isCrouching = false) {
    if (!enabled) return;
    const nowMs = performance.now();
    const cooldown = isCrouching ? 480 : 300;
    if (nowMs - lastFootstepAt < cooldown) return;
    lastFootstepAt = nowMs;

    playTone({
      freq: isCrouching ? 95 : 130,
      endFreq: 52,
      duration: 0.055,
      type: 'triangle',
      volume: isCrouching ? 0.045 : 0.085,
    });
  }

  function playObjective() {
    playTone({ freq: 523.25, duration: 0.12, type: 'sine', volume: 0.22, delay: 0 });
    playTone({ freq: 783.99, duration: 0.18, type: 'sine', volume: 0.24, delay: 0.08 });
  }

  function playDoorUnlock() {
    playTone({ freq: 330, endFreq: 660, duration: 0.22, type: 'triangle', volume: 0.18 });
  }

  function playAlertPing(level = 0.2) {
    const nowMs = performance.now();
    if (nowMs - lastAlertPingAt < 450) return;
    lastAlertPingAt = nowMs;
    playTone({
      freq: 420 + level * 280,
      duration: 0.09,
      type: 'sawtooth',
      volume: 0.11,
    });
  }

  function playCaught() {
    playTone({ freq: 540, endFreq: 210, duration: 0.34, type: 'sawtooth', volume: 0.26, delay: 0 });
    playTone({ freq: 390, endFreq: 145, duration: 0.42, type: 'sawtooth', volume: 0.24, delay: 0.18 });
  }

  function playTimeout() {
    playTone({ freq: 320, endFreq: 180, duration: 0.3, type: 'square', volume: 0.16, delay: 0 });
    playTone({ freq: 220, endFreq: 110, duration: 0.4, type: 'square', volume: 0.16, delay: 0.24 });
  }

  function playComplete() {
    playTone({ freq: 523.25, duration: 0.16, type: 'triangle', volume: 0.24, delay: 0 });
    playTone({ freq: 659.25, duration: 0.16, type: 'triangle', volume: 0.24, delay: 0.11 });
    playTone({ freq: 783.99, duration: 0.22, type: 'triangle', volume: 0.26, delay: 0.22 });
    playTone({ freq: 1046.5, duration: 0.38, type: 'sine', volume: 0.26, delay: 0.34 });
  }

  return {
    unlock,
    toggle,
    setEnabled,
    isEnabled,
    playUiClick,
    playFootstep,
    playObjective,
    playDoorUnlock,
    playAlertPing,
    playCaught,
    playTimeout,
    playComplete,
  };
}
