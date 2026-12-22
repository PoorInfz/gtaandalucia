// Vehículos y personajes (diseños propios). El frente mira a +z.
import * as T from '../vendor/three.module.min.js';
import { Builder, M, cityMat, rgb, uni, conFarolas } from './builder.js';
import { R } from './recursos.js';
export const VEH = {
  pulga: { n: 'Pulga', max: 33, acc: 9, grip: 7, len: 3.5, w: 1.6, m: 1, hp: 90, wheel: .3 },
  califa: { n: 'Califa', max: 42, acc: 12, grip: 7.5, len: 4.6, w: 1.85, m: 1.3, hp: 120, wheel: .35 },
  levante: { n: 'Levante GT', max: 62, acc: 21, grip: 9, len: 4.4, w: 1.95, m: 1.2, hp: 110, wheel: .36 },
  serrano: { n: 'Serrano 4x4', max: 40, acc: 13, grip: 8, len: 4.5, w: 2, m: 1.7, hp: 170, wheel: .45, off: 1 },
  cortijera: { n: 'Cortijera', max: 33, acc: 8, grip: 6, len: 5.2, w: 2.1, m: 2, hp: 170, wheel: .38 },
  avispa: { n: 'Saltamontes 125', max: 47, acc: 17, grip: 9, len: 2.1, w: .7, m: .4, hp: 60, wheel: .32, bike: 1 },
  mulo: { n: 'Tractor Mulo', max: 15, acc: 7, grip: 9, len: 3.8, w: 2.1, m: 3, hp: 260, wheel: .8, off: 1 },
  taxi: { n: 'Taxi', max: 42, acc: 12, grip: 7.5, len: 4.6, w: 1.85, m: 1.3, hp: 120, wheel: .35 },
  patrulla: { n: 'Patrulla', max: 50, acc: 17, grip: 8.5, len: 4.7, w: 1.9, m: 1.5, hp: 150, wheel: .36 },
};
export const PAINT = ['#f3f1ea', '#c8372d', '#2c5f8a', '#e0a92e', '#3e7a55', '#33373b', '#9fb4bd', '#d97b45', '#7a2f45'];
export const TRAFFIC = ['pulga', 'pulga', 'pulga', 'califa', 'califa', 'califa', 'serrano', 'cortijera', 'cortijera', 'levante', 'avispa', 'taxi'];
// ruedas: x, y, z, radio, modelo, radio del modelo
const RUE = { pulga: [[.7, .3, 1.09, .3], [.7, .3, -1.07, .3], 'r_chapa', .3], califa: [[.8, .35, 1.42, .35], [.8, .35, -1.38, .35], 'r_aleacion', .35], levante: [[.84, .36, 1.32, .36], [.84, .36, -1.3, .36], 'r_deportiva', .36], serrano: [[.83, .45, 1.4, .45], [.83, .45, -1.35, .45], 'r_campo', .45], cortijera: [[.86, .38, 1.62, .38], [.86, .38, -1.6, .38], 'r_chapa', .3], avispa: [[0, .32, .74, .32], [0, .32, -.7, .32], 'r_moto', .32], mulo: [[.78, .45, 1.2, .45], [.95, .85, -.9, .85], 'r_tractor', .85] }; RUE.taxi = RUE.patrulla = RUE.califa;
export const carMat = new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.15 });
carMat.onBeforeCompile = s => { s.uniforms.uNight = uni.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mr; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = mr;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform float uNight;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vR.y;')
  .replace('#include <emissivemap_fragment>', 'if (vR.z > .5) totalEmissiveRadiance += vR.z < 1.5 ? vec3(1., .93, .8) * (.05 + uNight * 5.) : vR.z < 2.5 ? vec3(1., .04, .02) * (.06 + uNight * 1.6) : vec3(.05, .2, 1.) * .3;'); conFarolas(s); };
const gc = new Map();
function geoCoche(n, color = '#ffffff') {
  const k = n + color; if (gc.has(k)) return gc.get(k); const b0 = gc.get(n), pc = rgb(color); let g = b0;
  if (!b0) { const pr = R.coches[n]; let nv = 0, ni = 0; for (const p of pr) { nv += p.pos.a.length / 3; ni += p.idx.a.length; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), I = new Uint32Array(ni), pin = []; let v = 0, i = 0;
    for (const p of pr) { const [mn, r, m, e] = p.mat.name.split('|'), c = p.mat.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1], q = p.pos.a.length / 3; P.set(p.pos.a, v * 3); N.set(p.nor.a, v * 3); for (let j = 0; j < q; j++) { const o = (v + j) * 3; C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2]; Q[o] = mn === 'pintura' ? .2 : +r; Q[o + 1] = +m; Q[o + 2] = parseFloat(e); } if (mn === 'pintura') pin.push(v, q); for (let j = 0; j < p.idx.a.length; j++) I[i++] = p.idx.a[j] + v; v += q; }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('mr', new T.BufferAttribute(Q, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.userData.pin = pin; g.computeBoundingSphere(); gc.set(n, g); }
  const o = new T.BufferGeometry(); for (const a of ['position', 'normal', 'mr']) o.setAttribute(a, g.attributes[a]); o.setIndex(g.index); const C = g.attributes.color.array.slice(), pin = g.userData.pin; for (let i = 0; i < pin.length; i += 2) for (let j = pin[i]; j < pin[i] + pin[i + 1]; j++) C.set(pc, j * 3); o.setAttribute('color', new T.BufferAttribute(C, 3)); o.boundingSphere = g.boundingSphere; gc.set(k, o); return o;
}
const niveles = (n, color, d) => { const l = new T.LOD(); [[n, 0], [n + '_l', d]].forEach(([q, z]) => { const m = new T.Mesh(geoCoche(q, color), carMat); m.castShadow = m.receiveShadow = true; l.addLevel(m, z, .1); }); return l; };
let cM; const contacto = V => { if (!cM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.filter = 'blur(6px)'; g.fillStyle = '#000'; g.fillRect(12, 10, 40, 44); cM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); } const m = new T.Mesh(cG, cM); m.scale.set(V.w * 1.45, 1, V.len * 1.3); m.position.y = .035; return m; }; const cG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const burnt = new T.MeshStandardMaterial({ color: '#17130f', roughness: .95 }), glow = new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: .07, vertexColors: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
const beam = new T.ConeGeometry(2.6, 15, 14, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2 + .07); { const p = beam.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getZ(i) < 5 ? 1 : 0, i * 3, i * 3 + 3); beam.setAttribute('color', new T.BufferAttribute(c, 3)); }
export function makeCar(t, color) {
  const g = new T.Group(), body = niveles(t, color, 45), V = VEH[t], [d, a, wn, wr] = RUE[t]; const so = contacto(V); g.add(body, so); g.rotation.order = 'YXZ';
  const ws = []; for (const [q, del] of [[d, 1], [a, 0]]) for (const s of V.bike ? [1] : [1, -1]) { const p = new T.Group(), m = niveles(t === 'mulo' && del ? 'r_tractor2' : wn, '#ffffff', 28), k = q[3] / (t === 'mulo' && del ? .45 : wr); m.scale.set(t === 'cortijera' ? 1.25 : 1, k, k); p.position.set(q[0] * s, q[1], q[2]); p.add(m); p.r = q[3]; p.del = del; g.add(p); ws.push(p); }
  const hl = new T.Mesh(beam, glow); hl.position.set(0, .7, V.len / 2); hl.visible = false; g.add(hl); g.userData = { ws, body, hl, spin: 0 };
  g.tick = (speed, steer, dt, night) => { g.userData.spin += speed * dt; for (const p of ws) { p.children[0].rotation.x = g.userData.spin / p.r; if (p.del) p.rotation.y = steer * .5; } hl.visible = night > .45; };
  g.burn = () => { g.traverse(o => { if (o.isMesh && o !== hl && o !== so) o.material = burnt; }); hl.visible = false; };
  if (t === 'patrulla') g.siren = on => { if (!g.sl) { if (!on) return; g.sl = [-.37, .37].map(x => { const m = new T.Mesh(new T.SphereGeometry(.2, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(.6, 2.2, 9), transparent: true, opacity: .8 })); m.scale.set(1.3, .5, .8); m.position.set(x, 1.55, -.3); g.add(m); return m; }); } const k = performance.now() % 500 < 250; g.sl[0].visible = on && k; g.sl[1].visible = on && !k; };
  return g;
}
// ---------- Personajes ----------
const SK = ['#e8b68c', '#d49a6a', '#c98a5c', '#f0c6a0', '#8d5a3a'], HA = ['#2b1d14', '#4a2f1c', '#1a1a1a', '#8a6a3c', '#b9b4aa'];
const CL = ['#c8372d', '#2c5f8a', '#e0a92e', '#3e7a55', '#f3f1ea', '#7a2f45', '#5f7f8f', '#d97b45', '#33373b'];
export const OUT = CL;
export const genteMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .74 }); genteMat.onBeforeCompile = conFarolas;
const pg = new Map(), VAR = { yo: 'yo', poli: 'poli', banda: 'banda', volantes: 'm2', sombrero: 'h3', paja: 'h3', h1: 'h1', h2: 'h2', m1: 'm1' };
function geoGente(n, tintes) {
  const k = n + tintes.join(), G = R.gente; if (pg.has(k)) return pg.get(k); let b = pg.get(n);
  if (!b) { const [nv, ni, o] = G.m[n], at = (C, i, l) => new C(G.buf, G.base + o[i], l), p = at(Int16Array, 0, nv * 3), q = at(Int8Array, 1, nv * 3), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) { P[i] = p[i] / 8192; N[i] = q[i] / 127; }
    b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('normal', new T.BufferAttribute(N, 3)); b.setAttribute('skinIndex', new T.BufferAttribute(at(Uint8Array, 4, nv * 4), 4)); b.setAttribute('skinWeight', new T.BufferAttribute(at(Uint8Array, 5, nv * 4), 4, true)); b.setIndex(new T.BufferAttribute(at(Uint16Array, 6, ni), 1)); b.userData = { c: at(Uint8Array, 2, nv * 3), t: at(Uint8Array, 3, nv) }; pg.set(n, b); }
  const g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, b.attributes[a]); g.setIndex(b.index); const { c, t } = b.userData, T5 = [...tintes.map(rgb), [1, 1, 1]], C = new Uint16Array(c.length); for (let i = 0; i < t.length; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = Math.min(1, c[i * 3 + j] / 255 * T5[t[i]][j]) * 65535; g.setAttribute('color', new T.BufferAttribute(C, 3, true)); if (pg.size > 260) for (const q of pg.keys()) if (q.includes('#')) { pg.delete(q); break; } pg.set(k, g); return g;
}
let armas; const haceArmas = () => { const f = h => { const b = new Builder(); h(b); return b.geometry(); }, N = '#1d1e20', H = '#3a3c40'; return [null,
  f(b => { b.m = M.metal; b.box(0, -.2, .035, .028, .2, .035, N); b.box(0, -.21, .062, .024, .19, .012, H); b.m = 0; b.box(0, -.06, -.005, .026, .05, .09, '#17181a'); }),
  f(b => { b.m = M.metal; for (const x of [-.014, .014]) b.cyl(x, -.82, .04, .012, .012, .68, N, 10, { m: M.metal }); b.box(0, -.16, .035, .045, .16, .06, H); b.m = M.madera; b.box(0, -.5, .03, .05, .2, .045, '#7a4a2c'); b.box(0, 0, -.005, .04, .3, .085, '#7a4a2c'); }),
  f(b => { b.m = M.metal; b.box(0, -.34, .035, .042, .34, .065, N); b.cyl(0, -.5, .045, .014, .014, .18, H, 10, { m: M.metal }); b.box(0, -.2, .12, .026, .045, .17, H); b.box(0, -.02, .0, .03, .2, .05, N); })]; };
const ESF = new T.Sphere(new T.Vector3(0, .95, 0), 1.7), ID = new T.Matrix4();
export function makePerson({ shirt = '#c8372d', pants = '#33415c', skin = SK[0], hair = HA[0], kind = '' } = {}) {
  const n = VAR[kind] || 'h1', g = new T.Group(), B = {}, hs = R.gente.huesos, bones = hs.map(([k, pa, p]) => { const b = new T.Bone(), q = pa >= 0 ? hs[pa][2] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); B[k] = b; return b; }); hs.forEach(([, pa], i) => (pa >= 0 ? bones[pa] : g).add(bones[i])); g.updateMatrixWorld(true);
  const sk = new T.Skeleton(bones), tin = [skin, shirt, pants, hair, kind === 'poli' ? '#151515' : '#4a3626'], lod = new T.LOD(); [[n, 0], [n + '_l', 20]].forEach(([q, d]) => { const m = new T.SkinnedMesh(geoGente(q, tin), genteMat); m.bind(sk, ID); m.boundingSphere = ESF; m.castShadow = m.receiveShadow = true; lod.addLevel(m, d, .1); }); g.add(lod);
  const gun = new T.Group(); gun.position.set(-.008, -.09, .0); B.manD.add(gun); let gk = -1, ph = Math.random() * 6, idle = Math.random() * 9, pun = 0; g.rotation.order = 'YXZ'; const y0 = B.cad.position.y, X = {}; g.dispose = () => sk.dispose();
  // st: 0 quieto/andar, 1 sentado, 2 aire, 3 nadando, 4 muerto, 5 moto. x>0 lleva el hueso hacia atrás.
  g.pose = (speed, st, w, aim, dt) => {
    ph += dt * (4 + speed * 1.45) * (speed > .2 ? 1 : 0); idle += dt; const mov = speed > .2 ? 1 : 0, a = Math.min(1, speed / 7), s = Math.sin(ph), c = Math.cos(ph), A = (.34 + a * .55) * mov, br = Math.sin(idle * 1.7) * .02;
    if (gk !== w) { gk = w; gun.clear(); armas ||= haceArmas(); if (armas[w]) { const m = new T.Mesh(armas[w], cityMat); m.castShadow = true; gun.add(m); } }
    g.rotation.x = st === 4 ? -Math.PI / 2 : st === 3 ? 1.15 : 0; let dy = 0;
    Object.assign(X, { esp: a * .1 + br, espy: s * .09 * mov, pecy: -s * .16 * mov, cab: -a * .08, ml: -s * A, mr: s * A, rl: .06 + (.35 + a * .95) * Math.max(0, c) * mov, rr: .06 + (.35 + a * .95) * Math.max(0, -c) * mov, bl: s * A * .85, br: -s * A * .85, cl: -.18 - a * 1.15 * mov, cr: -.18 - a * 1.15 * mov, zl: .05 + a * .1, zr: -.05 - a * .1, yl: 0 });
    dy = -Math.abs(c) * .035 * mov * (1 + a) + (mov ? .01 : 0);
    if (st === 1 || st === 5) { X.ml = X.mr = st === 5 ? -1.2 : -1.45; X.rl = X.rr = st === 5 ? 1.45 : 1.35; X.bl = X.br = st === 5 ? -1.0 : -.95; X.cl = X.cr = st === 5 ? -.25 : -.5; X.zl = .12; X.zr = -.12; X.esp = st === 5 ? .3 : 0; X.espy = X.pecy = 0; X.cab = st === 5 ? -.3 : 0; dy = st === 5 ? -.17 : -.58; }
    if (st === 2) { X.ml = -.75; X.rl = 1.1; X.mr = .25; X.rr = .6; X.zl = .9; X.zr = -.9; X.bl = X.br = -.3; X.cl = X.cr = -.5; } if (st === 3) { ph += dt * 5; const k = Math.sin(ph); X.bl = -2.2 + k * .8; X.br = -2.2 - k * .8; X.ml = k * .3; X.mr = -k * .3; X.rl = X.rr = .25; X.cab = -.7; X.cl = X.cr = -.35; } if (st === 4) { X.zl = .8; X.zr = -.35; X.bl = -.1; X.br = .2; X.cl = -.7; X.ml = -.12; X.rl = .5; X.mr = .05; X.esp = -.05; }
    if (aim && (st === 0 || st === 1 || st === 5)) { X.br = -1.5 - X.esp; X.cr = -.05; X.zr = 0; X.pecy = 0; X.espy = 0; if (w > 1) { X.bl = -1.25; X.cl = -.5; X.yl = -.55; X.zl = 0; } else if (w === 1) { X.bl = -1.38; X.cl = -.15; X.yl = -.42; X.zl = 0; } } if (pun > 0) { pun -= dt; X.br = -1.5; X.cr = -.1; X.pecy = .45; }
    B.cad.position.y = y0 + dy; B.esp.rotation.set(X.esp, X.espy, 0); B.pec.rotation.set(X.esp * .4, X.pecy, 0); B.cab.rotation.set(X.cab, -(X.espy + X.pecy) * .8, 0); B.braI.rotation.set(X.bl, X.yl, X.zl); B.braD.rotation.set(X.br, 0, X.zr); B.antI.rotation.x = X.cl; B.antD.rotation.x = X.cr; B.musI.rotation.x = X.ml; B.musD.rotation.x = X.mr; B.espI.rotation.x = X.rl; B.espD.rotation.x = X.rr; const q = st === 0 ? -.75 : st === 1 || st === 5 ? -.6 : 0; B.pieI.rotation.x = (X.ml + X.rl) * q + (st === 3 ? 1 : 0); B.pieD.rotation.x = (X.mr + X.rr) * q + (st === 3 ? 1 : 0);
  };
  g.punch = () => { if (pun <= 0) pun = .22; };
  return g;
}
export function randomPerson(style, r = Math.random) { const p = a => a[r() * a.length | 0], k = r(); return makePerson({ shirt: p(CL), pants: p(['#33415c', '#5a4a3a', '#2b2b2b', '#8a8578', '#4a5a48']), skin: p(SK), hair: p(HA), kind: k < .08 ? 'volantes' : k < .17 ? 'paja' : k < .45 ? 'h1' : k < .7 ? 'h2' : 'm1' }); }
