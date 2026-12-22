// DEAD STRATUM — procedural 8-bit BGM + SFX (Web Audio, offline)
let A = null, master, bgmGain, sfxGain, noiseBuf, bgmSrc = null, muted = false, curBgm = null;
const bufs = {};
export function initAudio() {
  if (!A) {
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createGain(); master.gain.value = 0.82; master.connect(A.destination);
    bgmGain = A.createGain(); bgmGain.gain.value = 0.28; bgmGain.connect(master);
    sfxGain = A.createGain(); sfxGain.gain.value = 0.52; sfxGain.connect(master);
    noiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (A.state !== 'running') A.resume();
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.82; }
export function isMuted() { return muted; }
export function setBgmVol(v) { if (bgmGain) bgmGain.gain.value = v; }
export function playBgm(name) {
  if (!A || muted) return; stopBgm(); curBgm = name;
  bgmSrc = A.createBufferSource(); bgmSrc.buffer = bufs[name] || (bufs[name] = renderSong(SONGS[name])); bgmSrc.loop = true; bgmSrc.connect(bgmGain); bgmSrc.start();
}
export function stopBgm() { if (bgmSrc) { try { bgmSrc.stop(); } catch (e) { } bgmSrc.disconnect(); bgmSrc = null; } }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!A || muted) return; const t = A.currentTime + delay;
  const o = A.createOscillator(), g = A.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, ftype = 'bandpass', delay = 0, q = 1) {
  if (!A || muted) return; const t = A.currentTime + delay;
  const s = A.createBufferSource(); s.buffer = noiseBuf; const f = A.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
  const g = A.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function metalHit(when, pitch = 1, vol = 0.06) {
  if (!A || muted) return; const t = A.currentTime + when;
  noise(0.06, vol * 2, 3200 * pitch, 'bandpass', when, 2.5);
  tone('sine', 1240 * pitch, 1240 * pitch, 0.14, vol, when);
}
export const sfx = {
  menu() { tone('square', 880, 1320, 0.06, 0.12); },
  start() { [523, 659, 784].forEach((f, i) => tone('square', f, f, 0.08, 0.14, i * 0.07)); },
  shoot(kind = 'pistol') {
    if (kind === 'shotgun') { noise(0.08, 0.35, 800, 'lowpass'); tone('square', 90, 50, 0.12, 0.2); }
    else if (kind === 'smg') { tone('square', 280, 180, 0.04, 0.1); noise(0.03, 0.12, 4000, 'highpass'); }
    else { tone('square', 220, 110, 0.05, 0.12); noise(0.04, 0.08, 3500, 'highpass'); }
  },
  empty() { tone('square', 1900, 1900, 0.03, 0.1); },
  hit() { tone('triangle', 520, 1100, 0.07, 0.22); },
  head() { tone('square', 988, 988, 0.06, 0.2); tone('square', 1319, 1319, 0.1, 0.18, 0.05); },
  hurt() { tone('sawtooth', 320, 70, 0.35, 0.28); noise(0.15, 0.22, 500, 'lowpass'); },
  death() { tone('sawtooth', 120, 50, 0.2, 0.2); },
  pickup() { tone('triangle', 520, 880, 0.08, 0.14); },
  key() { [659, 784, 988].forEach((f, i) => tone('square', f, f, 0.07, 0.14, i * 0.06)); },
  door() { metalHit(0, 0.9, 0.07); metalHit(0.12, 0.75, 0.09); },
  switch() { tone('square', 440, 880, 0.06, 0.12); noise(0.04, 0.15, 2000, 'bandpass'); },
  reload() { metalHit(0, 1.4, 0.04); metalHit(0.1, 0.8, 0.05); metalHit(0.22, 0.9, 0.06); metalHit(0.38, 0.7, 0.08); },
  bossRoar() { tone('sawtooth', 80, 35, 0.9, 0.32); noise(0.6, 0.28, 300, 'lowpass'); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, 0.16, i * 0.1)); },
  allClear() { [523, 784, 1047, 1319, 1568].forEach((f, i) => tone('square', f, f, i === 4 ? 0.6 : 0.12, 0.17, i * 0.14)); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.25, 0.22, i * 0.2)); },
  checkpoint() { tone('square', 659, 988, 0.1, 0.12); },
};

const SONGS = {
  title: { bpm: 118, chords: [[45, 'm'], [41, 'M'], [43, 'M'], [40, 'm'], [45, 'm'], [38, 'm'], [43, 'M'], [45, 'M']] },
  facility: { bpm: 132, minor: true, chords: [[40, 'm'], [38, 'm'], [43, 'M'], [41, 'M'], [40, 'm'], [36, 'M'], [41, 'M'], [43, 'M'], [38, 'm'], [40, 'm'], [43, 'M'], [45, 'M'], [40, 'm'], [38, 'm'], [41, 'M'], [40, 'M']] },
  lab: { bpm: 148, minor: true, chords: [[38, 'm'], [45, 'm'], [41, 'M'], [43, 'M'], [38, 'm'], [45, 'm'], [40, 'm'], [43, 'M'], [38, 'm'], [41, 'M'], [43, 'M'], [45, 'M'], [40, 'm'], [38, 'm'], [36, 'M'], [43, 'M']] },
  reactor: { bpm: 156, minor: true, chords: [[36, 'M'], [40, 'm'], [43, 'M'], [38, 'm'], [36, 'M'], [40, 'm'], [45, 'm'], [43, 'M'], [36, 'M'], [40, 'm'], [43, 'M'], [38, 'm'], [45, 'm'], [43, 'M'], [41, 'M'], [38, 'M']] },
  boss: { bpm: 168, minor: true, chords: [[38, 'm'], [36, 'M'], [41, 'M'], [43, 'M'], [38, 'm'], [36, 'M'], [40, 'm'], [43, 'M'], [38, 'm'], [41, 'M'], [43, 'M'], [45, 'M'], [38, 'm'], [36, 'M'], [43, 'M'], [38, 'M']] },
  ending: { bpm: 96, chords: [[41, 'M'], [43, 'M'], [45, 'M'], [48, 'M'], [45, 'M'], [43, 'M'], [41, 'M'], [36, 'M']] },
};
const MOTIF = [0, null, 2, null, 1, 2, null, 3, -1, null, 2, 1, 0, null, 1, null];
const MOTIF_B = [3, -1, 2, null, 1, null, 2, 3, 4, -1, -1, null, 3, 2, 1, null];

function triad(root, qual) {
  const maj = [0, 4, 7, 12, 16, 19, 24];
  const min = [0, 3, 7, 12, 15, 19, 24];
  const t = qual === 'm' ? min : maj;
  return t.map((i) => root + i);
}

function renderSong(song) {
  const sr = 22050, spb = 60 / song.bpm, step = spb / 4, bars = song.chords.length;
  const len = Math.round(bars * 16 * step * sr), buf = A.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
  const add = (t0, dur, f, wave, vol, pan = 0) => {
    const s0 = Math.floor(t0 * sr), n = Math.floor(dur * sr); let ph = 0; const inc = f / sr;
    for (let i = 0; i < n; i++) {
      const k = (s0 + i) % len; ph += inc; const p = ph % 1;
      let v = wave === 'sq' ? (p < 0.5 ? 1 : -1) : wave === 'tri' ? (4 * Math.abs(p - 0.5) - 1) : Math.sin(ph * Math.PI * 2);
      const tt = i / n; const e = Math.min(1, i / 50) * (1 - tt * 0.65);
      const pv = vol * e; L[k] += pv * (1 - pan); R[k] += pv * (1 + pan);
    }
  };
  const addNoise = (t0, dur, vol) => {
    const s0 = Math.floor(t0 * sr), n = Math.floor(dur * sr); let x = 1;
    for (let i = 0; i < n; i++) {
      const k = (s0 + i) % len; x = (x * 1103515245 + 12345) & 0x7fffffff;
      const v = ((x / 0x3fffffff) - 1) * vol * (1 - i / n);
      L[k] += v; R[k] += v;
    }
  };
  for (let b = 0; b < bars; b++) {
    const t0 = b * 16 * step;
    const [root, qual] = song.chords[b];
    const tones = triad(root, qual);
    const motif = b % 2 ? MOTIF_B : MOTIF;
    for (let i = 0; i < 16; i++) {
      const m = motif[i];
      if (m == null || m < 0) continue;
      add(t0 + i * step, step * 1.6, mtof(tones[m % tones.length] + (b > bars / 2 ? 12 : 0)), 'sq', 0.045, -0.2);
    }
    for (let i = 0; i < 8; i++) add(t0 + i * 2 * step, step * 1.5, mtof(root + (i % 2 ? 12 : 0)), 'tri', 0.09, 0);
    for (const k of [0, 4, 6, 8, 12, 14]) { addNoise(t0 + k * step, 0.08, 0.14); add(t0 + k * step, 0.05, 200, 'tri', 0.05, 0); }
    for (let h = 0; h < 16; h += 2) addNoise(t0 + h * step, 0.025, h % 4 === 2 ? 0.05 : 0.028);
  }
  for (let i = 0; i < len; i++) { L[i] = Math.tanh(L[i] * 1.15); R[i] = Math.tanh(R[i] * 1.15); }
  return buf;
}