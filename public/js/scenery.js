// Carga y descarga por cercanía de terreno, ciudades, carreteras y emplazamientos.
import * as T from '../vendor/three.module.min.js';
import * as W from './world.js';
import { Builder, tree, cityMat, uni } from './builder.js';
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
const terrMat = new T.MeshLambertMaterial({ vertexColors: true });
function terrainGeo(ci, cj, st) {
  const i0 = ci * TC, j0 = cj * TC, n = TC / st + 1, pos = [], nor = [], c3 = [], idx = [], c = new T.Color();
  const hh = (i, j) => W.H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
  const put = (i, j, dy) => { const x = X0 + i * CELL, z = Z0 + j * CELL, h = hh(i, j); pos.push(x, h + dy, z); const a = hh(i - st, j) - hh(i + st, j), b = hh(i, j - st) - hh(i, j + st), l = Math.hypot(a, 2 * CELL * st, b); nor.push(a / l, 2 * CELL * st / l, b / l); terrainColor(x, z, h, W.coastD[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)], c); c3.push(c.r, c.g, c.b); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(i0 + i * st, j0 + j * st, 0);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  // faldón contra grietas
  const edge = []; for (let i = 0; i < n - 1; i++) edge.push([i, i + 1], [(n - 1) * n + i + 1, (n - 1) * n + i], [(i + 1) * n, i * n], [i * n + n - 1, (i + 1) * n + n - 1]);
  for (const [a, b] of edge) { const k = pos.length / 3; for (const q of [a, b]) { pos.push(pos[q * 3], pos[q * 3 + 1] - 25, pos[q * 3 + 2]); nor.push(nor[q * 3], nor[q * 3 + 1], nor[q * 3 + 2]); c3.push(c3[q * 3], c3[q * 3 + 1], c3[q * 3 + 2]); } idx.push(a, b, k, b, k + 1, k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c3, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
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
  if (r() < .3) { const x = x0 + r() * TS, z = z0 + r() * TS; if (ok(x, z) && W.mountAt(x, z) < 60) { const y = W.terrainH(x, z) - .8; b.set(x, y, z, 0); b.box(0, 0, 0, 16, 5.8, 9, '#fbf8f0', { win: 3 }); b.hip(0, 5.8, 0, 16, 9, 2.6, '#b8623c'); b.box(11, 0, 1, 7, 4.4, 7, '#fbf8f0'); b.hip(11, 4.4, 1, 7, 7, 2, '#b8623c'); b.set(0, 0, 0); for (let i = -8; i <= 14; i += 3) for (const o of [-3, 0, 3]) solids.push(x + i, z + o); } }
  treeHash.set(ci + ',' + cj, solids); if (!b.p.length) return null; return b.mesh();
}
export function treeHit(x, z, r) { const l = treeHash.get(Math.floor((x - X0) / TS) + ',' + Math.floor((z - Z0) / TS)); if (l) for (let i = 0; i < l.length; i += 2) { const dx = x - l[i], dz = z - l[i + 1], d = dx * dx + dz * dz, R = r + .35; if (d < R * R) { const q = Math.sqrt(d) || 1; return { x: l[i] + dx / q * R, z: l[i + 1] + dz / q * R, nx: dx / q, nz: dz / q }; } } return null; }

// ---------- Ciudad ----------
const SEC = 4, ROOFS = ['#b8623c', '#c06d45', '#a9563a'], FLAT = ['#cfc6b4', '#bfb6a6', '#c98b62'];
function sectorMesh(c, si, sj) {
  const b = new Builder(), asf = c.arena ? '#dcc08a' : '#5d5c5e', ace = c.arena ? '#e2c894' : c.style === 'bl' ? '#d6cfc0' : '#c4bbab', y = .04;
  b.set(c.x, c.h, c.z, c.a);
  for (let i = si * SEC; i < si * SEC + SEC; i++) for (let j = sj * SEC; j < sj * SEC + SEC; j++) {
    const L = W.layout(c, i, j); if (!L) continue; const x0 = i * P, z0 = j * P, x1 = x0 + P, z1 = z0 + P;
    const q = (a, e, d, f, h, k) => b.quad([a, h, f], [d, h, f], [d, h, e], [a, h, e], k);
    const A = [], hex = h => (A[h] ||= new T.Color(h).toArray());
    q(x0 - SW, z0 - SW, x1 + SW, z1 + SW, y, hex(asf));
    b.box(x0 + P / 2, 0, z0 + P / 2, P - 2 * SW, .17, P - 2 * SW, ace);
    if (!c.arena) { const w = hex('#e9e4d4'); for (let u = 12; u < P - 10; u += 7) { q(x0 + u, z0 - .1, x0 + u + 3, z0 + .1, y + .03, w); q(x0 - .1, z0 + u, x0 + .1, z0 + u + 3, y + .03, w); if (!W.cellOn(c, i, j + 1)) q(x0 + u, z1 - .1, x0 + u + 3, z1 + .1, y + .03, w); if (!W.cellOn(c, i + 1, j)) q(x1 - .1, z0 + u, x1 + .1, z0 + u + 3, y + .03, w); }
      if ((i + j) % 2 === 0) for (let u = -5; u < 5.5; u += 1.6) { q(x0 + u, z0 + 7, x0 + u + .8, z0 + 9.6, y + .03, w); q(x0 + 7, z0 + u, x0 + 9.6, z0 + u + .8, y + .03, w); } }
    const grd = { plaza: c.style === 'se' ? '#e0b56a' : '#d9c7a2', parque: '#8ba25a', moderno: '#a7aa72' }[L.kind]; if (grd) q(x0 + 9, z0 + 9, x1 - 9, z1 - 9, .2, hex(grd));
    if (L.lm) { b.set(...(() => { const [wx, wz] = W.toWorld(c, L.cx, L.cz); return [wx, c.h + .17, wz, c.a]; })()); draw(L.lm, b); b.set(c.x, c.h, c.z, c.a); }
    for (const o of L.boxes) {
      if (o.roof === 9) { b.cyl(o.x, .17, o.z, 3.4, 3.4, .8, '#d8cdb6', 10); b.cyl(o.x, .97, o.z, 3, 3, .03, '#4fa3c7', 10); b.cyl(o.x, .9, o.z, .5, .3, 2, '#d8cdb6', 6); b.cyl(o.x, 2.7, o.z, .4, 1.3, .4, '#d8cdb6', 8); continue; }
      b.box(o.x, 0, o.z, o.w, o.h, o.d, o.c, { win: o.win ? o.s % 90 + 1 : 0, top: o.roof ? undefined : FLAT[o.s % 3] });
      if (o.roof) b.hip(o.x, o.h, o.z, o.w, o.d, Math.min(o.w, o.d) * .24, ROOFS[o.s % 3], .35);
      else { if (o.s % 3 === 0) b.box(o.x + o.w * .2, o.h, o.z, 3, 2.4, 3, o.c); b.box(o.x, o.h, o.z + o.d / 2 - .15, o.w, .8, .3, o.c); b.box(o.x, o.h, o.z - o.d / 2 + .15, o.w, .8, .3, o.c); }
      if (o.win && o.s % 4 === 0) { const s = Math.sign(o.z - L.cz) || 1; b.box(o.x, 2.75, o.z + s * (o.d / 2 + .7), Math.min(5, o.w - 1), .15, 1.5, ['#b5442c', '#2f7a5f', '#d8a02c', '#3c6f9f'][o.s % 16 >> 2], { bottom: true }); }
      if (c.style === 'bl' && o.s % 5 < 2) for (let k = 0; k < 3; k++) b.box(o.x - o.w / 2 + 1.5 + k * 2.4, 4.4, o.z + (Math.sign(o.z - L.cz) || 1) * (o.d / 2 + .15), .5, .5, .4, k % 2 ? '#d0342c' : '#e8639a');
    }
    for (const t of L.trees) tree(b, t[2], t[0], .17, t[1]);
    const [fx, fz] = L.lamp; b.cyl(fx, .17, fz, .12, .08, 4.6, '#26352e', 5); b.box(fx, 4.7, fz, .55, .75, .55, '#ffe2a0', { glow: 1 });
  }
  return b.p.length ? b.mesh() : null;
}
// ---------- Gestor ----------
export class Scenery {
  constructor(scene) {
    this.s = scene; this.map = new Map(); this.q = []; this.view = 1; this.turb = [];
    const wm = this.water = new T.MeshPhongMaterial({ color: '#2e7f9c', shininess: 90, specular: '#c8b48a', transparent: true, opacity: .88 });
    wm.onBeforeCompile = s => { s.uniforms.uT = uni.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP = (modelMatrix * vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP; uniform float uT;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nvec2 w=wP.xz; vec3 wn=normalize(vec3(sin(w.x*.35+uT*1.3)*.07+sin(w.y*.9-uT*1.7+w.x*.4)*.05,1.,cos(w.y*.3+uT)*.07+sin(w.x*.8+uT*1.5)*.05)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'); };
    this.sea = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), wm); this.sea.renderOrder = 1; scene.add(this.sea);
    for (const v of W.rivers) { const pos = [], idx = []; v.line.forEach((p, i) => { const a = v.line[Math.max(0, i - 1)], b = v.line[Math.min(v.line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, h = 36; pos.push(p[0] - dz / l * h, v.w[i], p[1] + dx / l * h, p[0] + dz / l * h, v.w[i], p[1] - dx / l * h); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, wm.clone()); m.material.onBeforeCompile = wm.onBeforeCompile; m.material.side = T.DoubleSide; scene.add(m); }
    this.roads();
  }
  roads() {
    const flush = b => { if (b.p.length) { const m = b.mesh(false); this.s.add(m); } };
    for (const r of W.roads) for (let s = 0; s < r.pts.length - 1; s += 60) {
      const b = new Builder(), e = Math.min(r.pts.length - 1, s + 60), asf = [.17, .165, .17], w = [.85, .83, .75], arc = [.55, .42, .27];
      const e1 = (i, o, dy) => { const a = r.pts[Math.max(0, i - 1)], c = r.pts[Math.min(r.pts.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; return [r.pts[i][0] + dz / l * o, r.y[i] + dy, r.pts[i][1] - dx / l * o]; };
      for (let i = s; i < e; i++) {
        const st = (o0, o1, d0, d1, k, j = i) => b.quad(e1(j, o1, d1), e1(j, o0, d0), e1(j + 1, o0, d0), e1(j + 1, o1, d1), k);
        st(-5.6, 0, .16, .2, asf); st(0, 5.6, .2, .16, asf); st(-9, -5.6, -.6, .16, arc); st(5.6, 9, .16, -.6, arc);
        st(-5.1, -4.9, .19, .19, w); st(4.9, 5.1, .19, .19, w); if (i % 2 === 0) st(-.09, .09, .23, .23, w);
      } flush(b);
    }
    const g = new Builder(); for (const q of W.bridges) { const dx = q.bx - q.ax, dz = q.bz - q.az, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz), y0 = Math.min(q.ay, q.by), c = q.city ? '#d2bd92' : '#bdb6a6'; g.set((q.ax + q.bx) / 2, (q.ay + q.by) / 2, (q.az + q.bz) / 2, a);
      g.box(0, -1.2, 0, q.hw * 2, 1.2, L, c, { top: q.city ? '#5d5c5e' : undefined, bottom: true }); for (const x of [-q.hw, q.hw]) g.box(x, 0, 0, .5, 1, L, c);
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
      for (const s of W.sites) { const d = Math.max(0, Math.hypot(s.x - px, s.z - pz) - s.r); if (d < 1500 * V) want.set('s' + s.name, { d, v: 0, make: () => { const b = new Builder(); b.set(s.x, s.h - .1, s.z); draw(s.kind, b); const m = b.mesh(); if (s.kind === 'eolico') for (const [x, z] of TURBINES) { const r = new Builder(); for (let k = 0; k < 3; k++) { const a = k * 2.094, u = Math.sin(a), v = Math.cos(a); r.quad([v * .7, -u * .7, 0], [u * 17 + v * .2, v * 17 - u * .2, 0], [u * 17 - v * .2, v * 17 + u * .2, 0], [-v * .7, u * .7, 0], [.95, .95, .93]); r.quad([-v * .7, u * .7, 0], [u * 17 - v * .2, v * 17 + u * .2, 0], [u * 17 + v * .2, v * 17 - u * .2, 0], [v * .7, -u * .7, 0], [.95, .95, .93]); } const h = new T.Mesh(r.geometry(), cityMat); h.position.set(s.x + x, s.h + 39, s.z + z + 3); h.userData.spin = 1; m.add(h); } return m; } }); }
      this.q = [...want].filter(([k, w]) => this.map.get(k)?.v !== w.v).sort((a, b) => a[1].d - b[1].d);
      for (const [k, e] of this.map) if (!want.has(k)) { this.drop(e); this.map.delete(k); if (k[0] === 'p') treeHash.delete(k.slice(1)); }
    }
    const t0 = performance.now(); while (this.q.length && performance.now() - t0 < budget) { const [k, w] = this.q.shift(), old = this.map.get(k), m = w.make(); if (m) { this.s.add(m); if (k[0] === 's') m.updateMatrixWorld(true); } if (old) this.drop(old); this.map.set(k, { v: w.v, m }); }
  }
  drop(e) { if (!e.m) return; this.s.remove(e.m); e.m.traverse(o => o.geometry?.dispose()); }
  spin(dt) { const e = this.map.get('sParque eólico de Tarifa'); if (e?.m) for (const h of e.m.children) h.rotation.z -= dt * 1.4; }
}
