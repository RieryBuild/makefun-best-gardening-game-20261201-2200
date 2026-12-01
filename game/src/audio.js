// VERDANT VALE — sound, made not loaded. One job: small WebAudio blips for
// plant / water / harvest / coin / sleep, so the game has a voice without
// a single audio file (and stays silent until the player first interacts).
// playEvent maps a world's event bitmask to the sounds it earned.
import {
  EVENT_PLANTED, EVENT_WATERED, EVENT_HARVESTED, EVENT_GOAL, EVENT_BEETLE, EVENT_ERROR,
} from './world.js';

export function playEvent(audio, events) {
  if (events & EVENT_ERROR) audio.error();
  else if (events & EVENT_GOAL) audio.goal();
  else if (events & EVENT_HARVESTED) { audio.harvest(); audio.coin(); }
  else if (events & EVENT_WATERED) audio.water();
  else if (events & EVENT_PLANTED) audio.plant();
  else if (events & EVENT_BEETLE) audio.coin();
}
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    plant() { tone(520, 0.12, 'sine', 0.12, 0, 340); tone(780, 0.1, 'sine', 0.06, 0.05); },
    water() { noise(0.35, 0.1); tone(300, 0.3, 'sine', 0.04, 0, 520); },
    harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, 0.07); },
    coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.16, 'square', 0.05, 0.08); },
    error() { tone(180, 0.14, 'sawtooth', 0.05, 0, 140); },
    sleep() { tone(392, 0.22, 'sine', 0.08); tone(330, 0.22, 'sine', 0.08, 0.18); tone(262, 0.4, 'sine', 0.08, 0.36); },
    goal() { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.2, 'triangle', 0.1, 0.2); },
  };
}
