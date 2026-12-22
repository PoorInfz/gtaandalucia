import * as W from './world.js';
import { biome } from './scenery.js';
export const $ = s => document.querySelector(s);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const eur = n => Math.round(n).toLocaleString('es-ES') + ' €';
export function toast(t, c = '', ms = 3800) { const e = el('div', c, t); $('#avisos').append(e); while ($('#avisos').children.length > 4) $('#avisos').firstChild.remove(); setTimeout(() => e.remove(), ms); }
export function log(who, t) { const e = el('div'); if (who) e.append(el('b', '', who + ': ')); e.append(t); $('#log').append(e); while ($('#log').children.length > 7) $('#log').firstChild.remove(); setTimeout(() => e.remove(), 14000); }
let lt; export function place(n) { const e = $('#lugar'); e.textContent = n; e.classList.add('v'); clearTimeout(lt); lt = setTimeout(() => e.classList.remove('v'), 3200); }
export function dialog(title, text, ops) { const d = $('#dialogo'); d.hidden = false; d.querySelector('h2').textContent = title; d.querySelector('p').textContent = text; const o = d.querySelector('.ops'); o.replaceChildren(...ops.map(([t, f, no]) => { const b = el('button', no ? 'no' : '', t); b.onclick = () => { d.hidden = true; f?.(); }; return b; })); document.exitPointerLock?.(); o.firstChild?.focus(); }
export const dialogOpen = () => !$('#dialogo').hidden;
// Abanico de búsqueda: cinco varillas
{ const p = []; for (let i = 0; i < 5; i++) { const a = Math.PI - i * Math.PI / 5 - .03, b = a - Math.PI / 5 + .06, f = (r, t) => `${(59 + Math.cos(t) * r).toFixed(1)} ${(62 - Math.sin(t) * r).toFixed(1)}`; p.push(`<path d="M${f(12, a)}L${f(56, a)}Q${f(63, (a + b) / 2)} ${f(56, b)}L${f(12, b)}Z"/>`); } $('#abanico').innerHTML = `<svg viewBox="0 0 118 66" aria-hidden="true">${p.join('')}</svg>`; }
export function heat(n, seen) { document.querySelectorAll('#abanico path').forEach((p, i) => p.classList.toggle('on', i < n)); $('#abanico').classList.toggle('busca', n > 0 && !seen); }

// ---------- Mapa ----------
const S = .2, MW = Math.round((W.X1 - W.X0) * S), MH = Math.round((W.Z1 - W.Z0) * S); let base;
export const ICON = { contacto: ['!', '#cf3b2b', 'Encargo de historia'], reparto: ['R', '#1c6b46', 'Reparto'], carrera: ['C', '#7a2f8a', 'Carrera'], taller: ['T', '#d97b45', 'Taller'], armeria: ['F', '#33373b', 'Ferretería'], venta: ['V', '#b8860b', 'Venta (comida)'], tren: ['A', '#12467f', 'Estación de tren'] };
const BC = { desierto: [222, 196, 148], marisma: [176, 190, 120], sierra: [146, 158, 98], cumbre: [186, 178, 160], dehesa: [190, 186, 120], olivar: [205, 178, 122], trigo: [234, 210, 138], girasol: [232, 206, 116], barbecho: [212, 176, 126] };
export function buildMap() {
  const t = document.createElement('canvas'); t.width = W.NX; t.height = W.NZ; const g = t.getContext('2d'), im = g.createImageData(W.NX, W.NZ), d = im.data;
  for (let j = 0; j < W.NZ; j++) for (let i = 0; i < W.NX; i++) { const k = j * W.NX + i, h = W.H[k], x = W.X0 + i * W.CELL, z = W.Z0 + j * W.CELL; let c = h < 0 ? [46, 127, 156] : W.coastD[k] < 40 ? [244, 228, 184] : h > 265 ? [246, 248, 250] : BC[biome(x, z, h)]; if (h >= 0) { const q = i && j ? (h - W.H[k - 1] + h - W.H[k - W.NX]) * 1.6 : 0; c = W.inD[k] < 0 ? [126, 130, 104] : c.map(v => v - q); if (W.riverDistAt(x, z) < 22) c = [70, 145, 172]; } d.set([c[0], c[1], c[2], 255], k * 4); }
  g.putImageData(im, 0, 0); base = document.createElement('canvas'); base.width = MW; base.height = MH; const b = base.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(t, 0, 0, MW, MH); b.setTransform(S, 0, 0, S, -W.X0 * S, -W.Z0 * S); b.lineJoin = 'round';
  const line = (r, w, c) => { b.lineWidth = w; b.strokeStyle = c; b.beginPath(); r.pts.forEach((p, i) => i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1])); b.stroke(); }; for (const r of W.roads) line(r, 24, '#6b5a42'); for (const r of W.roads) line(r, 15, '#fff6dc');
  for (const c of W.cities) { b.save(); b.translate(c.x, c.z); b.transform(c.cos, -c.sin, c.sin, c.cos, 0, 0); b.fillStyle = '#fffaf0'; for (const q of c.cells.values()) b.fillRect(q.i * W.P - 6, q.j * W.P - 6, W.P + 12, W.P + 12); for (const k of c.open) { const [ij, dd] = k.split('|'), [i, j] = ij.split(',').map(Number); b.fillRect(i * W.P - 6, j * W.P - 6, dd === '0' ? W.P + 12 : 12, dd === '0' ? 12 : W.P + 12); } for (const q of c.cells.values()) { const L = W.layout(c, q.i, q.j); b.fillStyle = L.lm ? '#c8653c' : L.kind === 'parque' ? '#8fb46a' : L.kind === 'plaza' ? '#e8bd6a' : '#cdb795'; b.fillRect(q.i * W.P + 9, q.j * W.P + 9, W.P - 18, W.P - 18); } b.restore(); }
  for (const s of W.sites) { b.fillStyle = '#c8653c'; b.beginPath(); b.arc(s.x, s.z, Math.min(50, s.r * .7), 0, 7); b.fill(); }
}
function icon(g, k, x, y, r) { const [t, c] = ICON[k] || ['', k]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = r * .22; g.strokeStyle = '#fff'; g.stroke(); if (t) { g.fillStyle = '#fff'; g.font = `700 ${r * 1.35}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + r * .08); } }
function arrow(g, x, y, a, r, c) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .7, r * .8); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1b1a17'; g.stroke(); g.restore(); }
export function minimap(s) { // s: x,z,yaw,r,marks,path,blips,zoom
  const g = $('#mm').getContext('2d'), R = 190, k = s.zoom, co = Math.cos(s.yaw), si = Math.sin(s.yaw); // arriba = dirección de la cámara
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2e7f9c'; g.fillRect(0, 0, 380, 380);
  // mundo→pantalla: derecha=(-cos,sin), frente=(sin,cos)
  g.setTransform(-co * k, -si * k, si * k, -co * k, R - (-co * s.x + si * s.z) * k, R + (si * s.x + co * s.z) * k);
  const v = 300 / k, sx = (s.x - v - W.X0) * S, sz = (s.z - v - W.Z0) * S, n = v * 2 * S; g.drawImage(base, sx, sz, n, n, s.x - v, s.z - v, v * 2, v * 2);
  if (s.path) { g.lineWidth = 7 / k; g.strokeStyle = '#cf3b2b'; g.lineJoin = 'round'; g.beginPath(); s.path.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); const to = (x, z) => { const dx = x - s.x, dz = z - s.z; return [(-co * dx + si * dz) * k, -(si * dx + co * dz) * k]; };
  const put = (x, z, f, far) => { let [a, b] = to(x, z); const l = Math.hypot(a, b); if (l > 172) { if (!far) return; a *= 172 / l; b *= 172 / l; } f(R + a, R + b); };
  for (const m of s.marks) put(m.x, m.z, (a, b) => icon(g, m.k, a, b, 14), false); for (const b of s.blips) put(b.x, b.z, (x, y) => icon(g, b.c, x, y, b.r || 7), b.far);
  arrow(g, R, R, s.yaw - s.r, 17, '#f0ad2e'); put(s.x, s.z - 1e5, (a, b) => { g.fillStyle = '#1b1a17'; g.beginPath(); g.arc(a, b, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 19px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', a, b + 1); }, true);
}
export const map = { open: false, x: 0, z: 0, k: 0, data: null, click: null };
export function openMap(on, x, z) { map.open = on; $('#mapa').hidden = !on; if (on) { document.exitPointerLock?.(); const c = $('#mapc'); c.width = innerWidth * Math.min(2, devicePixelRatio); c.height = innerHeight * Math.min(2, devicePixelRatio); const fit = Math.min(c.width / (W.X1 - W.X0), c.height / (W.Z1 - W.Z0)); if (!map.k) { map.k = fit * 1.05; } map.fit = fit; map.x = map.k > fit * 2 ? x : (W.X0 + W.X1) / 2; map.z = map.k > fit * 2 ? z : (W.Z0 + W.Z1) / 2; } }
export function drawMap(s) {
  const c = $('#mapc'), g = c.getContext('2d'), dp = Math.min(2, devicePixelRatio), k = map.k, X = x => (x - map.x) * k + c.width / 2, Y = z => (z - map.z) * k + c.height / 2;
  g.fillStyle = '#2e7f9c'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#7e8268'; g.fillRect(0, 0, c.width, Y(W.Z0) + 1); g.drawImage(base, X(W.X0), Y(W.Z0), (W.X1 - W.X0) * k, (W.Z1 - W.Z0) * k);
  if (s.path) { g.lineWidth = 5 * dp; g.strokeStyle = '#cf3b2b'; g.lineJoin = 'round'; g.beginPath(); s.path.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const z = k / map.fit;
  const lab = (t, x, y, px, col) => { g.font = `700 ${px * dp}px "Barlow Semi Condensed", sans-serif`; g.lineWidth = 4 * dp; g.strokeStyle = 'rgba(27,26,23,.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  for (const m of s.marks) if (z > 2.2 || m.k === 'contacto' || m.k === 'carrera' && z > 1.4) icon(g, m.k, X(m.x), Y(m.z), 9 * dp);
  for (const q of W.cities) if (q.cap || z > 1.3) lab(q.name, X(q.x), Y(q.z - q.r) - 8 * dp, q.cap ? 21 : 16, '#fff'); if (z > 2.6) for (const q of W.sites) lab(q.name, X(q.x), Y(q.z) - 10 * dp, 14, '#ffd98a');
  for (const b of s.blips) { icon(g, b.c, X(b.x), Y(b.z), (b.r || 6) * dp * .8); if (b.n) lab(b.n, X(b.x), Y(b.z) - 11 * dp, 14, '#fff'); }
  arrow(g, X(s.x), Y(s.z), Math.PI - s.r, 13 * dp, '#f0ad2e');
}
{ const c = $('#mapc'); let d = null; const dp = () => Math.min(2, devicePixelRatio), wx = e => [map.x + (e.clientX * dp() - c.width / 2) / map.k, map.z + (e.clientY * dp() - c.height / 2) / map.k]; const pts = new Map(); let pd = 0;
  c.onpointerdown = e => { pts.set(e.pointerId, e); d = { x: e.clientX, y: e.clientY, mx: map.x, mz: map.z, mv: 0 }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], q = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) map.k = W.clamp(map.k * q / pd, map.fit * .9, .9); pd = q; if (d) d.mv = 99; return; } if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; d.mv = Math.max(d.mv, Math.hypot(dx, dy)); if (d.mv > 5) { map.x = d.mx - dx * dp() / map.k; map.z = d.mz - dy * dp() / map.k; } } };
  c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); pd = 0; if (d && d.mv <= 5 && e.type === 'pointerup') map.click?.(...wx(e)); if (!pts.size) d = null; };
  c.onwheel = e => { e.preventDefault(); const [x, z] = wx(e); map.k = W.clamp(map.k * Math.exp(-e.deltaY * .0015), map.fit * .9, .9); const [a, b] = wx(e); map.x += x - a; map.z += z - b; };
  for (const k in ICON) { const l = el('li'), i = el('i', '', ICON[k][0]); i.style.background = ICON[k][1]; l.append(i, ICON[k][2]); $('#ley').append(l); } }
