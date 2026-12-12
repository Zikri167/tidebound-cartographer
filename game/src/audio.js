// Tidebound Cartographer — procedural WebAudio sound.
// No audio files: every effect is a few oscillators and filtered noise.
// The context is only created after a user gesture, as browsers require.

let ctx = null;
let muted = false;
let master = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.14, delay = 0) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.9;
  const env = ac.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// One named effect per game event the UI reports.
export function playSound(name) {
  switch (name) {
    case 'card':
      noiseBurst(0.09, 2400, 0.07);
      tone(520, 0.08, 'triangle', 0.05, 760);
      break;
    case 'attack':
      noiseBurst(0.16, 900, 0.16);
      tone(160, 0.18, 'sawtooth', 0.07, 70);
      break;
    case 'block':
      tone(240, 0.14, 'square', 0.05, 180);
      noiseBurst(0.08, 600, 0.08);
      break;
    case 'hurt':
      tone(220, 0.22, 'sawtooth', 0.1, 110);
      break;
    case 'enemyDown':
      tone(392, 0.3, 'triangle', 0.12, 98);
      noiseBurst(0.4, 500, 0.12, 0.03);
      break;
    case 'gold':
      tone(1180, 0.09, 'sine', 0.08);
      tone(1560, 0.14, 'sine', 0.08, null, 0.07);
      break;
    case 'relic':
      tone(659, 0.22, 'sine', 0.1);
      tone(880, 0.26, 'sine', 0.1, null, 0.11);
      tone(1318, 0.4, 'sine', 0.09, null, 0.22);
      break;
    case 'heal':
      tone(523, 0.3, 'sine', 0.08, 784);
      break;
    case 'turn':
      noiseBurst(0.12, 1600, 0.05);
      tone(440, 0.1, 'triangle', 0.05, 587);
      break;
    case 'sail':
      noiseBurst(0.5, 700, 0.1);
      tone(196, 0.5, 'sine', 0.06, 294);
      break;
    case 'victory':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.11, null, i * 0.14));
      break;
    case 'defeat':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, null, i * 0.18));
      break;
    case 'click':
      tone(700, 0.05, 'triangle', 0.04);
      break;
    default:
      break;
  }
}
