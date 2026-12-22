// Sonido sintetizado en tiempo real. La música es generativa y original.
let ac, master, fx, mus, eng, sir, noiseBuf; export let station = 0;
export const STATIONS = ['Radio apagada', 'Radio Compás', 'Onda Levante FM', 'Copla del Futuro'];
export function start() {
  if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); fx = ac.createGain(); fx.connect(master); mus = ac.createGain(); mus.gain.value = .0; mus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(fx); o.start(); o2.start(); eng = { o, o2, f, g };
  const s = ac.createOscillator(), sg = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.type = 'triangle'; s.frequency.value = 800; l.frequency.value = .8; lg.gain.value = 260; l.connect(lg); lg.connect(s.frequency); sg.gain.value = 0; s.connect(sg); sg.connect(fx); s.start(); l.start(); sir = sg;
  setInterval(seq, 60);
}
export const setVol = v => { if (master) master.gain.value = v; };
export function engine(on, k, load) { if (!eng) return; const t = ac.currentTime, f = 45 + k * 150; eng.o.frequency.setTargetAtTime(f, t, .08); eng.o2.frequency.setTargetAtTime(f / 2, t, .08); eng.f.frequency.setTargetAtTime(250 + load * 500 + k * 700, t, .1); eng.g.gain.setTargetAtTime(on ? .05 + load * .05 : 0, t, .1); }
export const siren = v => sir && sir.gain.setTargetAtTime(v * .07, ac.currentTime, .2);
function burst(dur, freq, vol, type = 'lowpass', q = 1) { if (!ac || vol < .005) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(fx); s.start(t, Math.random()); s.stop(t + dur); }
export function tone(f, dur, vol = .15, type = 'triangle', at = 0, dest = fx, to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur); }
export const sfx = {
  shot: (w, d = 0) => { const v = 1 / (1 + d / 25); burst(w === 2 ? .4 : .18, w === 2 ? 1100 : 2200, .5 * v); tone(160, .1, .3 * v, 'square', 0, fx, 50); }, punch: () => burst(.09, 500, .4), crash: v => { burst(.3, 900, Math.min(.6, v)); burst(.12, 3500, Math.min(.25, v * .5), 'highpass'); },
  boom: d => { const v = 1 / (1 + d / 60); burst(1.6, 350, .9 * v); tone(90, .9, .6 * v, 'sine', 0, fx, 25); }, horn: () => { tone(370, .35, .1, 'square'); tone(466, .35, .1, 'square'); }, skid: () => burst(.08, 1700, .05, 'bandpass', 4),
  cash: () => [880, 1175, 1568].forEach((f, i) => tone(f, .18, .12, 'triangle', i * .07)), ok: () => [330, 349, 415, 440, 523].forEach((f, i) => tone(f, .35, .13, 'triangle', i * .1)), bad: () => [440, 392, 349, 330].forEach((f, i) => tone(f, .45, .13, 'triangle', i * .16)), tick: () => tone(660, .1, .12, 'square'), go: () => tone(990, .5, .16, 'square'), blip: () => tone(520, .06, .06), step: () => burst(.04, 700, .05),
};
// ---- Radio ----
let next = 0, st = 0;
export function setStation(n, inCar = true) { station = (n + STATIONS.length) % STATIONS.length; if (mus) mus.gain.setTargetAtTime(station && inCar ? .5 : 0, ac.currentTime, .15); }
export const musicOn = on => mus && mus.gain.setTargetAtTime(station && on ? .5 : 0, ac.currentTime, .25);
const kc = {}; function pluck(f, at, vol) { const k = Math.round(f * 10); let b = kc[k]; if (!b) { const n = ac.sampleRate * 1.1 | 0, p = Math.round(ac.sampleRate / f); b = kc[k] = ac.createBuffer(1, n, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = i < p ? Math.random() * 2 - 1 : (d[i - p] + d[i - p + 1 > 0 ? i - p + 1 : 0]) * .497; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(mus); s.start(at); }
function clap(at, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + .07); s.connect(f); f.connect(g); g.connect(mus); s.start(at, Math.random() * .8); s.stop(at + .09); }
const N = m => 440 * 2 ** ((m - 69) / 12), SCALE = [52, 53, 56, 57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74, 76]; let mel = 7;
const CH = [[45, 52, 57, 60, 64], [43, 50, 55, 59, 62], [41, 48, 53, 57, 60], [40, 47, 52, 56, 59]];
function seq() {
  if (!ac || !station || mus.gain.value < .01) { next = 0; return; } if (!next || next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .25) {
    const t = next, b = st % 12, bar = st / 12 | 0, ch = CH[bar % 4], tn = (f, d, v, ty, to) => tone(f, d, v, ty, t - ac.currentTime, mus, to);
    if (station === 1) { // compás de doce con acentos en 3,6,8,10,12
      const acc = [2, 5, 7, 9, 11].includes(b); clap(t, acc ? .5 : .13); if (acc && Math.random() < .5) clap(t + .11, .16);
      if (b === 0 || b === 5 || b === 9) ch.forEach((m, i) => pluck(N(m), t + i * .014, .3)); else { mel = Math.max(3, Math.min(14, mel + (Math.random() * 5 | 0) - 2)); pluck(N(SCALE[mel]), t, .4); if (Math.random() < .4) pluck(N(SCALE[Math.max(0, mel - 1)]), t + .11, .3); } next += .22;
    } else if (station === 2) { const s = st % 16, c = CH[(st / 32 | 0) % 4]; if (s % 4 === 0) tn(120, .22, .7, 'sine', 40); if (s % 4 === 2) clap(t, .16); if (s % 8 === 4) clap(t, .4); tn(N(c[0] - 12 + (s % 8 === 6 ? 12 : 0)), .11, .18, 'sawtooth'); if (s % 2 === 0) tn(N(c[(st * 3 >> 1) % 5] + 12), .16, .07, 'square'); next += .118;
    } else { const c = CH[(st / 16 | 0) % 4]; if (st % 16 === 0) c.forEach(m => tn(N(m), 3.4, .07, 'sawtooth')); if (st % 4 === 0) tn(N(c[0] - 12), .6, .22, 'triangle'); if (st % 8 === 4) clap(t, .22); if (st % 2 === 0 && Math.random() < .7) { mel = Math.max(4, Math.min(14, mel + (Math.random() * 5 | 0) - 2)); tn(N(SCALE[mel]), .5, .12, 'triangle'); } next += .2; }
    st++;
  }
}
