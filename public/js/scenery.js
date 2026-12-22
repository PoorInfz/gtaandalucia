// Carga y descarga por cercanía de terreno, ciudades, carreteras y emplazamientos.
import * as T from '../vendor/three.module.min.js';
import * as W from './world.js';
import { Builder, tree, cityMat, uni, rgb, M, FACH, GL_COMUN, enlaza, modulo } from './builder.js';
import { Plantas } from './plantas.js';
import { draw, TURBINES } from './landmarks.js';
const { P, SW, CELL, NX, NZ, X0, Z0, lerp, clamp, smooth } = W;

export function biome(x, z, h) { // qué crece aquí
  const m = W.mountAt(x, z), n = W.noise(x / 600 + 40, z / 600), q = W.noise(x / 380, z / 380 + 70) * .14 + W.noise(x / 90, z / 90 + 7) * .02, lon = x / W.KX - 4.6 + q, lat = 37.35 - z / W.KZ + q * .8;
  if (lon > -2.95 && lat < 37.45 && h < 190) return 'desierto';
  if (lon > -6.66 && lon < -6.3 && lat < 37.12 && lat > 36.7) return 'marisma';
  if (m > 45) return h > 235 ? 'cumbre' : 'sierra';
  if (lat > 37.93) return 'dehesa';
  if (lon > -5.25 && lon < -2.95 && lat > 37.12) return n > .55 ? 'trigo' : 'olivar';
  return n > .3 ? 'olivar' : n > -.12 ? 'trigo' : n > -.35 ? 'girasol' : 'barbecho';
}
const COL = { desierto: '#cfae7c', marisma: '#9aa65e', sierra: '#77824f', cumbre: '#a59a86', dehesa: '#a9a35c', olivar: '#bd8f5a', trigo: '#dcba62', girasol: '#c9ac3f', barbecho: '#b98a5c', arena: '#ecd9a6', fondo: '#7fa79a', nieve: '#f4f7fa', lejos: '#8b8a5c' };
const col = {}; for (const k in COL) col[k] = new T.Color(COL[k]);
const TC = 32, TS = TC * CELL; // celdas y metros por parcela de terreno
const tmpC = new T.Color();
function terrainColor(x, z, h, sd, out) {
  const n = W.noise(x / 45, z / 45) * .06;
  if (sd < 45 + n * 200) out.copy(sd < -5 ? col.fondo : col.arena);
  else { out.copy(col[biome(x, z, h)]); if (h > 235) out.lerp(col.nieve, smooth(245, 300, h + n * 300)); if (W.inlandAt(x, z) < 0) out.lerp(col.lejos, .6); if (sd < 90) out.lerp(col.arena, 1 - (sd - 45) / 45); }
  if (W.riverDistAt(x, z) < 52 && h < 200) out.lerp(tmpC.set('#6f8a48'), .65);
  out.multiplyScalar(1 + n * 2); return out;
}
// mezcla por vértice: hierba, tierra, arena, roca
const MEZ = { desierto: [0, .75, .25, 0], marisma: [.9, .1, 0, 0], sierra: [.55, .2, 0, .25], cumbre: [.1, .2, 0, .7], dehesa: [.8, .2, 0, 0], olivar: [.12, .88, 0, 0], trigo: [.75, .25, 0, 0], girasol: [.35, .65, 0, 0], barbecho: [.05, .95, 0, 0] };
export const terrMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
terrMat.onBeforeCompile = s => { enlaza(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mez; varying vec4 vZ; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = mez; vP = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${GL_COMUN}
varying vec4 vZ; varying vec3 vP; vec3 gN; float gR;
void capa(int k, float w, vec2 p, vec2 gx, vec2 gy, inout vec3 c, inout vec3 n, inout float r){ if (w < .02) return; vec4 e = sup[k]; vec3 a = textureGrad(sC, vec3(p * e.w, float(k)), gx * e.w, gy * e.w).rgb, b = textureGrad(sN, vec3(p * e.w, float(k)), gx * e.w, gy * e.w).rgb; vec3 d = textureGrad(sC, vec3(p.yx * e.w * .137, float(k)), gx.yx * e.w * .137, gy.yx * e.w * .137).rgb; c += w * a / e.rgb * mix(vec3(1.), d / e.rgb, .45); n += w * aNor(b.rg); r += w * b.b; }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 wn = normalize(cross(dFdx(vP), dFdy(vP))); float pen = smoothstep(.86, .7, abs(wn.y)); vec4 z = vZ * (1. - pen); z.w += pen; z /= max(.001, z.x + z.y + z.z + z.w); vec2 p = vP.xz, gx = dFdx(p), gy = dFdy(p); float q = textureGrad(sC, vec3(p * .013, 11.), gx * .013, gy * .013).g / sup[11].g; z.xy *= vec2(clamp(q * q, .3, 2.), clamp(2. - q, .3, 2.)); z /= z.x + z.y + z.z + z.w;
vec3 c = vec3(0.); gN = vec3(0.); gR = 0.; capa(8, z.x, p, gx, gy, c, gN, gR); capa(9, z.y, p, gx, gy, c, gN, gR); capa(10, z.z, p, gx, gy, c, gN, gR); capa(11, z.w, p, gx, gy, c, gN, gR); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.8, .78, .74), pen) * c; gN = normalize(gN); }`)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .55, 1.);').replace('#include <normal_fragment_maps>', 'normal = giraN(normal, vec3(gN.x, -gN.y, gN.z), dFdx(vP.xz), dFdy(vP.xz));'); };
function terrainGeo(ci, cj, st) {
  const i0 = ci * TC, j0 = cj * TC, n = TC / st + 1, pos = [], nor = [], c3 = [], mz = [], idx = [], c = new T.Color();
  const hh = (i, j) => W.H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
  const put = (i, j, dy) => { const x = X0 + i * CELL, z = Z0 + j * CELL, h = hh(i, j); pos.push(x, h + dy, z); const a = hh(i - st, j) - hh(i + st, j), b = hh(i, j - st) - hh(i, j + st), l = Math.hypot(a, 2 * CELL * st, b); nor.push(a / l, 2 * CELL * st / l, b / l); const sd = W.coastD[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)]; terrainColor(x, z, h, sd, c); c3.push(c.r, c.g, c.b); const ar = 1 - smooth(45, 90, sd), rv = W.riverDistAt(x, z) < 52 && h < 200 ? .6 : 0, q = MEZ[biome(x, z, h)]; for (let k = 0; k < 4; k++) mz.push(lerp(lerp(q[k], k ? 0 : 1, rv), k === 2 ? 1 : 0, ar)); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(i0 + i * st, j0 + j * st, 0);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  // faldón contra grietas
  const edge = []; for (let i = 0; i < n - 1; i++) edge.push([i, i + 1], [(n - 1) * n + i + 1, (n - 1) * n + i], [(i + 1) * n, i * n], [i * n + n - 1, (i + 1) * n + n - 1]);
  for (const [a, b] of edge) { const k = pos.length / 3; for (const q of [a, b]) { pos.push(pos[q * 3], pos[q * 3 + 1] - 25, pos[q * 3 + 2]); nor.push(nor[q * 3], nor[q * 3 + 1], nor[q * 3 + 2]); c3.push(c3[q * 3], c3[q * 3 + 1], c3[q * 3 + 2]); mz.push(mz[q * 4], mz[q * 4 + 1], mz[q * 4 + 2], mz[q * 4 + 3]); } idx.push(a, b, k, b, k + 1, k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c3, 3)); g.setAttribute('mez', new T.Float32BufferAttribute(mz, 4)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export const treeHash = new Map(); // colisión de árboles del campo, por parcela
function propsMesh(ci, cj) {
  const b = new Builder(), r = W.rng(W.hash(ci, cj, 99)), x0 = X0 + ci * TS, z0 = Z0 + cj * TS, solids = [];
  const ok = (x, z) => W.coastAt(x, z) > 60 && W.roadDistAt(x, z) > 17 && W.riverDistAt(x, z) > 44 && !W.cityAt(x, z, 35) && !W.sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 12) && W.inlandAt(x, z) > -150;
  const step = 13;
  for (let u = step / 2; u < TS; u += step) for (let v = step / 2; v < TS; v += step) {
    let x = x0 + u, z = z0 + v; const q = r(), q2 = r(), q3 = r(), bi = biome(x, z, W.terrainH(x, z)); let k = null, s = .8 + q3 * .5, sol = 1;
    if (bi === 'olivar') { if (q < .72) k = 'olivo'; } else if (bi === 'dehesa') { if (q < .13) k = 'encina'; } else if (bi === 'sierra') { if (q < .22) k = q2 < .75 ? 'pino' : 'encina'; }
    else if (bi === 'desierto') { if (q < .07) k = q2 < .6 ? 'mata' : 'pita', sol = 0; } else if (bi === 'marisma') { if (q < .05) k = q2 < .6 ? 'mata' : 'pino'; } else if (bi === 'cumbre') { if (q < .03) k = 'mata', sol = 0; } else if (q < .012) k = q2 < .5 ? 'cipres' : 'encina';
    if (!k) continue; if (bi !== 'olivar') { x += (q2 - .5) * 11; z += (q3 - .5) * 11; } if (!ok(x, z)) continue;
    tree(b, k, x, W.terrainH(x, z) - .15, z, s); if (sol && k !== 'mata') solids.push(x, z);
  }
  // cortijos sueltos
  if (r() < .3) { const x = x0 + r() * TS, z = z0 + r() * TS; if (ok(x, z) && W.mountAt(x, z) < 60) { const y = W.terrainH(x, z) - .8; b.set(x, y, z, 0); b.m = M.enlucido; b.box(0, 0, 0, 16, 5.8, 9, '#fbf8f0', { win: 3, est: FACH.bl }); b.hip(0, 5.8, 0, 16, 9, 2.6, '#b8623c'); b.box(11, 0, 1, 7, 4.4, 7, '#fbf8f0'); b.hip(11, 4.4, 1, 7, 7, 2, '#b8623c'); b.set(0, 0, 0); for (let i = -8; i <= 14; i += 3) for (const o of [-3, 0, 3]) solids.push(x + i, z + o); } }
  treeHash.set(ci + ',' + cj, solids); if (!b.p.length && !b.tr.length) return null; return b.mesh();
}
export function treeHit(x, z, r) { const l = treeHash.get(Math.floor((x - X0) / TS) + ',' + Math.floor((z - Z0) / TS)); if (l) for (let i = 0; i < l.length; i += 2) { const dx = x - l[i], dz = z - l[i + 1], d = dx * dx + dz * dz, R = r + .35; if (d < R * R) { const q = Math.sqrt(d) || 1; return { x: l[i] + dx / q * R, z: l[i + 1] + dz / q * R, nx: dx / q, nz: dz / q }; } } return null; }

// ---------- Ciudad ----------
const SEC = 4, ROOFS = ['#b8623c', '#c06d45', '#a9563a'], FLAT = ['#cfc6b4', '#bfb6a6', '#c98b62'];
const PIEDRA = ['#d9c08d', '#e2cfa2', '#cdb07a'];
function mobiliario(b, c, L, i, j, x0, z0) { // bancos, papeleras, veladores, contenedores, macetones
  const r = W.rng(W.hash(i, j, c.i + 77)), hierro = '#22282a', ban = (x, z, a) => { const q = [b.ox, b.oy, b.oz, b.ang], [wx, wz] = W.toWorld(c, x, z); b.set(wx, c.h + .17, wz, c.a + a); b.m = M.madera; for (let k = 0; k < 4; k++) b.box(0, .43, -.18 + k * .12, 1.8, .035, .09, '#9a6a3c'); for (let k = 0; k < 3; k++) b.box(0, .56 + k * .13, -.27, 1.8, .09, .03, '#9a6a3c'); b.m = M.metal; for (const s of [-.75, .75]) { b.box(s, 0, .12, .05, .43, .05, hierro); b.box(s, 0, -.27, .05, .92, .05, hierro); b.box(s, .38, -.07, .05, .05, .42, hierro); } b.m = 0; b.set(...q); };
  if (L.kind === 'plaza' || L.kind === 'parque') for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .2; ban(L.cx + Math.sin(a) * 10, L.cz + Math.cos(a) * 10, a + Math.PI); }
  if (L.kind === 'casco' || L.kind === 'moderno') { const lado = r() < .5 ? 0 : 1; if (r() < .5) { const u = 16 + r() * 26, col = ['#b5442c', '#f3ead2', '#2f6a5a'][r() * 3 | 0]; for (let k = 0; k < 3; k++) { const x = lado ? x0 + 7.6 : x0 + u + k * 2.6, z = lado ? z0 + u + k * 2.6 : z0 + 7.6; b.m = M.metal; b.cyl(x, .17, z, .22, .22, .03, hierro, 10, { m: M.metal }); b.cyl(x, .2, z, .03, .03, 2.15, '#c9c4b8', 6, { m: M.metal }); b.cyl(x, .9, z, .36, .36, .03, '#d8d4c8', 12, { m: M.metal }); b.cyl(x, 2.2, z, 1.25, .04, .42, col, 8, { m: 0, inner: true, cap: false }); for (const s of [-.62, .62]) { const sx = lado ? x : x + s, sz = lado ? z + s : z; b.box(sx, .6, sz, .36, .04, .36, '#8a5a34'); b.box(sx + (lado ? 0 : Math.sign(s) * .17), .64, sz + (lado ? Math.sign(s) * .17 : 0), lado ? .36 : .03, .4, lado ? .03 : .36, '#8a5a34'); for (const p of [-.14, .14]) for (const q of [-.14, .14]) b.box(sx + p, .17, sz + q, .03, .43, .03, hierro); } } b.m = 0; }
    if (r() < .45) { const u = 14 + r() * 34, cc = ['#3f6b45', '#c9a62e', '#3a5f86']; b.m = 0; for (let k = 0; k < 3; k++) { b.box(x0 + P - 7.1, .25, z0 + u + k * 1.5, 1.0, 1.05, 1.35, cc[k]); b.box(x0 + P - 7.1, 1.3, z0 + u + k * 1.5, 1.08, .1, 1.42, '#2b2f30'); } }
    for (let k = 0; k < 3; k++) { const u = 12 + r() * 40; b.cyl(x0 + u, .17, z0 + P - 6.6, .13, .11, .75, hierro, 8, { m: M.metal }); } }
}
function sectorMesh(c, si, sj) {
  const b = new Builder(), casco = ['bl', 'de', 'pi'].includes(c.style), mSuelo = c.arena ? M.arena : casco ? M.adoquin : M.asfalto, asf = c.arena ? '#dcc08a' : casco ? '#7d7870' : '#4b4b4d', ace = c.arena ? '#e2c894' : c.style === 'bl' ? '#c9c1b2' : '#b3aa9b', y = .04;
  b.set(c.x, c.h, c.z, c.a);
  for (let i = si * SEC; i < si * SEC + SEC; i++) for (let j = sj * SEC; j < sj * SEC + SEC; j++) {
    const L = W.layout(c, i, j); if (!L) continue; const x0 = i * P, z0 = j * P, x1 = x0 + P, z1 = z0 + P;
    const q = (a, e, d, f, h, k, m = 0) => { b.m = m; b.quad([a, h, f], [d, h, f], [d, h, e], [a, h, e], k); b.m = 0; };
    q(x0 - SW, z0 - SW, x1 + SW, z1 + SW, y, rgb(asf), mSuelo);
    b.box(x0 + P / 2, 0, z0 + P / 2, P - 2 * SW, .17, P - 2 * SW, ace, { m: M.hormigon, mt: c.arena ? M.arena : M.acera });
    if (!c.arena) { const w = rgb('#d3cfc2'); if (!casco) for (let u = 12; u < P - 10; u += 7) { q(x0 + u, z0 - .07, x0 + u + 3, z0 + .07, y + .02, w); q(x0 - .07, z0 + u, x0 + .07, z0 + u + 3, y + .02, w); if (!W.cellOn(c, i, j + 1)) q(x0 + u, z1 - .07, x0 + u + 3, z1 + .07, y + .02, w); if (!W.cellOn(c, i + 1, j)) q(x1 - .07, z0 + u, x1 + .07, z0 + u + 3, y + .02, w); }
      if ((i + j) % 2 === 0) for (let u = -5; u < 5.5; u += 1.1) { q(x0 + u, z0 + 7, x0 + u + .55, z0 + 10, y + .02, w); q(x0 + 7, z0 + u, x0 + 10, z0 + u + .55, y + .02, w); } }
    const grd = { plaza: [c.style === 'se' ? '#d8ab62' : '#cdbb98', c.style === 'se' ? M.arena : M.adoquin], parque: ['#7f9450', M.hierba], moderno: ['#93985f', M.hierba] }[L.kind]; if (grd) q(x0 + 9, z0 + 9, x1 - 9, z1 - 9, .19, rgb(grd[0]), grd[1]);
    if (L.lm) { const [wx, wz] = W.toWorld(c, L.cx, L.cz); b.set(wx, c.h + .17, wz, c.a); b.auto = 1; draw(L.lm, b); b.auto = 0; b.set(c.x, c.h, c.z, c.a); }
    mobiliario(b, c, L, i, j, x0, z0);
    const est = L.kind === 'moderno' ? FACH.bloque : FACH[c.style] ?? 1;
    for (const o of L.boxes) {
      if (o.roof === 9) { b.cyl(o.x, .17, o.z, 3.4, 3.4, .8, '#d8cdb6', 10, { m: M.sillar }); b.cyl(o.x, .97, o.z, 3, 3, .03, '#2e6f80', 10, { m: M.vidrio }); b.cyl(o.x, .9, o.z, .5, .3, 2, '#d8cdb6', 6, { m: M.sillar }); b.cyl(o.x, 2.7, o.z, .4, 1.3, .4, '#d8cdb6', 8, { m: M.sillar }); continue; }
      const y0 = .17, nav = L.kind === 'nave', win = o.win || nav ? o.s % 90 + 1 : 0, e = nav ? FACH.nave : est; b.m = nav ? M.hormigon : M.enlucido; b.box(o.x, y0, o.z, o.w, o.h - y0, o.d, o.c, { win, est: e, top: o.roof ? undefined : FLAT[o.s % 3] });
      if (o.roof) { b.m = 0; b.hip(o.x, o.h, o.z, o.w, o.d, Math.min(o.w, o.d) * .2, ROOFS[o.s % 3], .4); if (o.s % 3 === 0) { b.m = M.enlucido; b.box(o.x + o.w * .22, o.h, o.z + o.d * .18, .8, Math.min(o.w, o.d) * .2 + .9, .8, o.c); } }
      else { b.m = M.enlucido; if (o.s % 3 === 0) b.box(o.x + o.w * .2, o.h, o.z, 3, 2.4, 3, o.c); for (const s of [-1, 1]) { b.box(o.x, o.h, o.z + s * (o.d / 2 - .11), o.w, .9, .22, o.c); b.box(o.x + s * (o.w / 2 - .11), o.h, o.z, .22, .9, o.d - .44, o.c); } b.m = 0; if (o.s % 4 === 1) { b.m = M.metal; b.cyl(o.x - o.w * .25, o.h, o.z, .02, .02, 2.6, '#777', 5); for (let k = 0; k < 4; k++) b.box(o.x - o.w * .25, o.h + 1.7 + k * .22, o.z, .9 - k * .15, .02, .02, '#999'); b.box(o.x - o.w * .1, o.h, o.z - o.d * .2, 1.1, .8, .5, '#c9ccca'); } }
      b.m = 0; if (!win) continue; const alt = o.h - y0, pl = Math.max(1, Math.floor((alt + .4) / 3.1)); // balcones y macetas donde la fachada tiene puerta-ventana
      const pared = (px, pz, tx, tz, nx, nz, Lg, k) => { if ((px - L.cx) * nx + (pz - L.cz) * nz < 6) return; const n = Math.max(1, Math.round(Lg / 3.1)), cw = Lg / n, of = (win + k * 3) % 8, A = (u, h, d) => [px + tx * u + nx * d, h, pz + tz * u + nz * d]; b.m = M.enlucido; const cb = (u, h, d, w, hh, dd, col, m) => { b.m = m; const p = A(u, h, d); b.box(p[0], h, p[2], Math.abs(tx) * w + Math.abs(nx) * dd, hh, Math.abs(tz) * w + Math.abs(nz) * dd, col, { bottom: true }); };
        cb(0, y0 + pl * 3.1 - .16, .06, Lg + .1, .16, .16, '#ded8cb', M.enlucido); for (let q = 0; q < n; q++) { const u = -Lg / 2 + (q + .5) * cw; for (let f = 1; f < pl; f++) { const m = modulo(e, of + q, f), h = y0 + f * 3.1; if (m === 4 || m === 9) { const w = m === 9 ? cw - .1 : 2.1, d = m === 9 ? 1.0 : .62; cb(u, h - .06, d / 2, w, .12, d, '#d5cfc2', m === 9 ? M.hormigon : M.sillar); if (m === 4) { const a0 = A(u - w / 2 + .03, h + .05, d - .04), a1 = A(u + w / 2 - .03, h + .05, d - .04), i0 = A(u - w / 2 + .03, h + .05, 0), i1 = A(u + w / 2 - .03, h + .05, 0), up = p => [p[0], p[1] + 1.02, p[2]], N = [nx, .3, nz]; b.carta(a0, a1, up(a1), up(a0), 10, N); b.carta(i0, a0, up(a0), up(i0), 10, N); b.carta(a1, i1, up(i1), up(a1), 10, N); if ((q + f + o.s) % 3 === 0) { const g0 = A(u - .95, h + .3, d + .06), g1 = A(u + .95, h + .3, d + .06), g2 = A(u - .95, h + 1.0, d + .1), g3 = A(u + .95, h + 1.0, d + .1); b.carta(g0, g1, g3, g2, c.style === 'bl' ? 12 : 1, N); } } else { b.m = M.vidrio; cb(u, h + .1, d - .04, w, .9, .04, '#6f8a90', M.vidrio); cb(u, h + 1.0, d - .04, w, .05, .07, '#b9bdbd', M.metal); } } } }
        if (c.style === 'bl' && o.s % 4 === 1 && k < 2) { const g = b.hp.length, u = -Lg / 2 + 1; for (let z = 0; z < 5; z++) { const v = u + (z % 2) * .5 - .4, h = .3 + z * .75; b.carta(A(v - .7, h, .12 + z * .02), A(v + .7, h, .12 + z * .02), A(v + .7 + z * .1, h + 1.5, .24), A(v - .7 - z * .1, h + 1.5, .24), 12, [nx, .4, nz], .85 + z * .05); } }
        if (o.s % 4 === 0 && k < 2) { const t = ['#b5442c', '#2f6a5a', '#d8a02c', '#e6dfd0'][o.s % 16 >> 2], u = -Lg / 2 + cw * 1.0, a = A(u - 1.6, 2.95, .02), d = A(u + 1.6, 2.95, .02), f = A(u + 1.6, 2.45, 1.4), g = A(u - 1.6, 2.45, 1.4); b.m = 0; b.quad(g, f, d, a, rgb(t)); b.quad(a, d, f, g, rgb(t)); const g2 = [g[0], g[1] - .2, g[2]], f2 = [f[0], f[1] - .2, f[2]]; b.quad(g2, f2, f, g, rgb('#efe9db')); b.quad(f2, g2, g, f, rgb('#efe9db')); } b.m = 0; };
      pared(o.x, o.z + o.d / 2, 1, 0, 0, 1, o.w, 0); pared(o.x, o.z - o.d / 2, -1, 0, 0, -1, o.w, 1); pared(o.x + o.w / 2, o.z, 0, -1, 1, 0, o.d, 2); pared(o.x - o.w / 2, o.z, 0, 1, -1, 0, o.d, 3);
    }
    for (const t of L.trees) { tree(b, t[2], t[0], .17, t[1]); if (L.kind === 'casco') q(t[0] - .6, t[1] - .6, t[0] + .6, t[1] + .6, .185, rgb('#7a5a3e'), M.tierra); }
    const I = '#1f2a26', mm = { m: M.metal }; for (const [fx, fz] of [L.lamp, [L.lamp[0] + 32, L.lamp[1]], [L.lamp[0], L.lamp[1] + 32]]) { b.cyl(fx, .17, fz, .19, .15, .5, I, 8, mm); b.cyl(fx, .67, fz, .075, .05, 3.7, I, 8, mm); b.cyl(fx, 1.6, fz, .1, .1, .08, I, 8, mm); b.cyl(fx, 4.3, fz, .05, .2, .12, I, 6, mm); b.cyl(fx, 4.42, fz, .15, .23, .5, '#ffd9a0', 4, { m: M.luz }); b.cyl(fx, 4.92, fz, .3, .05, .22, I, 4, mm); b.cyl(fx, 5.12, fz, .05, 0, .18, I, 5, mm); }
  }
  return b.p.length ? b.mesh() : null;
}
// ---------- Gestor ----------
export class Scenery {
  constructor(scene, q = 1) {
    this.s = scene; this.pl = new Plantas(scene, q); this.map = new Map(); this.q = []; this.view = 1; this.turb = [];
    const wm = this.water = new T.MeshStandardMaterial({ color: '#0e4a5c', roughness: .07, metalness: 0, transparent: true, opacity: .9, envMapIntensity: 1.5 });
    wm.onBeforeCompile = s => { s.uniforms.uT = uni.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP = (modelMatrix * vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP; uniform float uT;').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ vec2 w = wP.xz, g = vec2(0.); float d = length(vViewPosition), k = .045, am = 1.; for (int i = 0; i < 9; i++) { float a = float(i) * 2.4 + .7, fr = .18 * pow(1.62, float(i)); vec2 v = vec2(cos(a), sin(a)); float at = clamp(1.6 - d * fr * .012, 0., 1.); g += v * cos(dot(v, w) * fr + uT * sqrt(fr * 9.8) * .55 + sin(dot(v.yx, w) * fr * .37) * 1.3) * k * at; k *= .94; } vec3 wn = normalize(vec3(-g.x, 1., -g.y)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }`); };
    this.sea = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), wm); this.sea.renderOrder = 1; scene.add(this.sea);
    for (const v of W.rivers) { const pos = [], idx = []; v.line.forEach((p, i) => { const a = v.line[Math.max(0, i - 1)], b = v.line[Math.min(v.line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, h = 36; pos.push(p[0] - dz / l * h, v.w[i], p[1] + dx / l * h, p[0] + dz / l * h, v.w[i], p[1] - dx / l * h); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, wm.clone()); m.material.onBeforeCompile = wm.onBeforeCompile; m.material.side = T.DoubleSide; scene.add(m); }
    this.roads();
  }
  roads() {
    const flush = b => { if (b.p.length) { const m = b.mesh(false); this.s.add(m); } };
    for (const r of W.roads) for (let s = 0; s < r.pts.length - 1; s += 60) {
      const b = new Builder(), e = Math.min(r.pts.length - 1, s + 60), asf = [.075, .074, .076], w = [.62, .61, .57], arc = [.36, .25, .15];
      const e1 = (i, o, dy) => { const a = r.pts[Math.max(0, i - 1)], c = r.pts[Math.min(r.pts.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; return [r.pts[i][0] + dz / l * o, r.y[i] + dy, r.pts[i][1] - dx / l * o]; };
      for (let i = s; i < e; i++) {
        const st = (o0, o1, d0, d1, k, j = i, m = k === asf ? M.asfalto : k === arc ? M.tierra : 0) => { b.m = m; b.quad(e1(j, o1, d1), e1(j, o0, d0), e1(j + 1, o0, d0), e1(j + 1, o1, d1), k); };
        st(-5.6, 0, .16, .2, asf); st(0, 5.6, .2, .16, asf); st(-9, -5.6, -.6, .16, arc); st(5.6, 9, .16, -.6, arc);
        st(-5.1, -4.9, .19, .19, w); st(4.9, 5.1, .19, .19, w); if (i % 2 === 0) st(-.09, .09, .23, .23, w);
      } flush(b);
    }
    const g = new Builder(); for (const q of W.bridges) { const dx = q.bx - q.ax, dz = q.bz - q.az, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz), y0 = Math.min(q.ay, q.by), c = q.city ? '#d2bd92' : '#bdb6a6'; g.m = q.city ? M.sillar : M.hormigon; g.set((q.ax + q.bx) / 2, (q.ay + q.by) / 2, (q.az + q.bz) / 2, a);
      g.box(0, -1.2, 0, q.hw * 2, 1.2, L, c, { top: q.city ? '#5d5c5e' : undefined, mt: q.city ? M.asfalto : undefined, bottom: true }); for (const x of [-q.hw, q.hw]) g.box(x, 0, 0, .5, 1, L, c);
      const n = q.city ? Math.max(2, Math.round(L / 16)) : W.hash(q.ax, q.az) % 3 ? 0 : 1; for (let i = 1; i < n || (n === 1 && i === 1); i++) { const z = n === 1 ? 0 : -L / 2 + L * i / n, H = q.city?.name === 'Ronda' ? 42 : 10; g.box(0, -H, z, q.hw * 1.8, H - 1, 3.4, c); } }
    flush(g);
  }
  key(k, dist, make, dispose = true) { this.want.set(k, { dist, make }); }
  update(px, pz, budget = 1) {
    this.sea.position.set(px, 0, pz);
    if (!this.lx || Math.hypot(px - this.lx, pz - this.lz) > 45) {
      this.lx = px; this.lz = pz; const V = this.view, want = this.want = new Map(), R = 2100 * V;
      const ci = Math.floor((px - X0) / TS), cj = Math.floor((pz - Z0) / TS), n = Math.ceil(R / TS);
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
        if (i < 0 || j < 0 || i > (NX - 1) / TC || j > (NZ - 1) / TC) continue; const d = Math.max(0, Math.hypot(X0 + (i + .5) * TS - px, Z0 + (j + .5) * TS - pz) - TS * .7); if (d > R) continue;
        const lod = d < 520 ? 1 : 4; want.set(`t${i},${j}`, { d, v: lod, make: () => { const m = new T.Mesh(terrainGeo(i, j, lod), terrMat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m; } });
        if (d < 620 * V) want.set(`p${i},${j}`, { d: d + 60, v: 0, make: () => propsMesh(i, j) });
      }
      for (const c of W.cities) { if (Math.hypot(c.x - px, c.z - pz) > c.r * 1.3 + 1500 * V) continue; const n = Math.ceil(c.r * 1.2 / P / SEC); for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const [x, z] = W.toWorld(c, (i + .5) * SEC * P, (j + .5) * SEC * P), d = Math.max(0, Math.hypot(x - px, z - pz) - 180); if (d < 1300 * V) want.set(`c${c.i},${i},${j}`, { d, v: 0, make: () => sectorMesh(c, i, j) }); } }
      for (const s of W.sites) { const d = Math.max(0, Math.hypot(s.x - px, s.z - pz) - s.r); if (d < 1500 * V) want.set('s' + s.name, { d, v: 0, make: () => { const b = new Builder(); b.set(s.x, s.h - .1, s.z); b.auto = 1; draw(s.kind, b); b.auto = 0; const m = b.mesh(); if (s.kind === 'eolico') for (const [x, z] of TURBINES) { const r = new Builder(); for (let k = 0; k < 3; k++) { const a = k * 2.094, u = Math.sin(a), v = Math.cos(a); r.quad([v * .7, -u * .7, 0], [u * 17 + v * .2, v * 17 - u * .2, 0], [u * 17 - v * .2, v * 17 + u * .2, 0], [-v * .7, u * .7, 0], [.95, .95, .93]); r.quad([-v * .7, u * .7, 0], [u * 17 - v * .2, v * 17 + u * .2, 0], [u * 17 + v * .2, v * 17 - u * .2, 0], [v * .7, -u * .7, 0], [.95, .95, .93]); } const h = new T.Mesh(r.geometry(), cityMat); h.position.set(s.x + x, s.h + 39, s.z + z + 3); h.userData.spin = 1; h.userData.spin = 1; m.add(h); } return m; } }); }
      this.q = [...want].filter(([k, w]) => this.map.get(k)?.v !== w.v).sort((a, b) => a[1].d - b[1].d);
      for (const [k, e] of this.map) if (!want.has(k)) { this.drop(e); this.map.delete(k); if (k[0] === 'p') treeHash.delete(k.slice(1)); }
    }
    let cam = 0; const t0 = performance.now(); while (this.q.length && performance.now() - t0 < budget) { const [k, w] = this.q.shift(), old = this.map.get(k), m = w.make(); if (m) { this.s.add(m); if (k[0] === 's') m.updateMatrixWorld(true); } if (old) this.drop(old); this.map.set(k, { v: w.v, m }); if (k[0] !== 't') cam = 1; }
    if (cam) this.sucio = 1; if (this.sucio && (!this.q.length || (this.fr = (this.fr || 0) + 1) % 20 === 0)) { this.sucio = 0; this.pl.update(this.map, px, pz, true, 0, biome); } else this.pl.update(this.map, px, pz, false, 0, biome);
  }
  drop(e) { if (!e.m) return; this.s.remove(e.m); e.m.traverse(o => o.geometry?.dispose()); }
  spin(dt) { const e = this.map.get('sParque eólico de Tarifa'); if (e?.m) for (const h of e.m.children) if (h.userData.spin) h.rotation.z -= dt * 1.4; }
}
