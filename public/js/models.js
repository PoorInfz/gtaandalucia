// Vehículos y personajes (diseños propios). El frente mira a +z.
import * as T from '../vendor/three.module.min.js';
import { Builder, cityMat, rgb } from './builder.js';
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
// sección lateral [z,y] extruida; k estrecha la parte alta
function hull(b, pts, w, color, yk = 1e9, k = 1) {
  const c = rgb(color), W = y => y > yk ? w * k : w, n = pts.length, cz = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % n], a = W(y0), d = W(y1); b.quad([-a, y0, z0], [a, y0, z0], [d, y1, z1], [-d, y1, z1], c); b.tri([a, y0, z0], [w * .98, cy, cz], [d, y1, z1], c); b.tri([-d, y1, z1], [-w * .98, cy, cz], [-a, y0, z0], c); }
}
function wheels(t) { const V = VEH[t], l = V.len / 2; if (V.bike) return [[0, .32, .72, .32, .14], [0, .32, -.72, .32, .16]]; if (t === 'mulo') return [[.9, .85, -.9, .85, .45], [-.9, .85, -.9, .85, .45], [.75, .45, 1.2, .45, .3], [-.75, .45, 1.2, .45, .3]]; const x = V.w / 2 - .12, z = l * .62; return [[x, V.wheel, z, V.wheel, .24], [-x, V.wheel, z, V.wheel, .24], [x, V.wheel, -z, V.wheel, .24], [-x, V.wheel, -z, V.wheel, .24]]; }
const gc = new Map();
function bodyGeo(t, color) {
  const k = t + color; if (gc.has(k)) return gc.get(k);
  const b = new Builder(), V = VEH[t], l = V.len / 2, w = V.w / 2, G = '#1d2a33';
  // orden de puntos: antihorario visto desde -x → normales hacia fuera
  const body = (p, c = color) => hull(b, p, w, c), cab = (p, c = G, kk = .82, y = 0) => hull(b, p, w * .94, c, y, kk);
  const lights = (y, ww = .34) => { for (const s of [-1, 1]) { b.box(s * (w - .28), y, l, ww, .16, .06, '#fff3c4'); b.box(s * (w - .26), y + .02, -l, ww, .16, .06, '#d2241c'); } b.box(0, .3, l + .02, w * 1.9, .16, .14, '#3a3d40'); b.box(0, .3, -l - .02, w * 1.9, .16, .14, '#3a3d40'); b.box(0, .5, -l - .05, .5, .12, .03, '#f5f5f0'); };
  if (t === 'pulga') { body([[l, .28], [l + .02, .68], [l * .5, .86], [-l * .7, .9], [-l, .7], [-l, .28]]); cab([[l * .52, .84], [l * .14, 1.38], [-l * .55, 1.38], [-l * .86, .86]], G, .8, 1); b.box(0, 1.36, -.36, V.w * .78, .07, 1.15, color); lights(.55, .24); }
  else if (t === 'levante') { body([[l, .22], [l, .5], [l * .35, .78], [-l * .8, .86], [-l, .8], [-l, .24]]); cab([[l * .38, .76], [-.1, 1.18], [-l * .5, 1.16], [-l * .85, .84]], G, .76, 1); b.box(0, 1.15, -.55, V.w * .7, .05, .8, color); b.box(0, 1.02, -l + .12, V.w * .95, .06, .32, color); for (const s of [-.7, .7]) b.box(s, .85, -l + .14, .07, .2, .1, color); lights(.52, .42); b.box(0, .8, l * .5, .3, .03, 1.2, '#f3f1ea'); }
  else if (t === 'serrano') { body([[l, .42], [l, 1.02], [l * .35, 1.12], [-l, 1.12], [-l, .42]]); cab([[l * .36, 1.1], [l * .16, 1.8], [-l * .95, 1.8], [-l * .98, 1.1]], G, .92, 1.3); b.box(0, 1.79, -.85, V.w * .84, .08, 2.45, '#f3f1ea'); b.cyl(0, .8, -l - .12, .3, .3, .02, '#222', 8); b.box(0, .75, -l - .12, .66, .66, .2, '#1b1b1b'); lights(.74); }
  else if (t === 'cortijera') { body([[l, .35], [l, .95], [l * .72, 1.15], [-l, 1.15], [-l, .35]]); cab([[l * .74, 1.12], [l * .5, 2.05], [l * .02, 2.05], [l * .02, 1.12]], G, .92, 1.4); b.box(0, 1.1, -l * .49, V.w * .97, 1.1, l * .99, color); b.box(0, 2.04, l * .27, V.w * .86, .08, .7, color); b.box(w * .985, 1.45, -l * .5, .02, .5, 1.6, '#e8b25e'); b.box(-w * .985, 1.45, -l * .5, .02, .5, 1.6, '#e8b25e'); lights(.7); }
  else if (t === 'mulo') { body([[l, .75], [l, 1.35], [l * .05, 1.45], [l * .05, .7]].map(p => p)); b.box(0, .7, -.7, 1, .8, 1.4, '#33373b'); b.box(0, 1.5, -.9, .7, .15, .6, '#222'); b.box(0, 1.6, -1.2, .7, .6, .12, '#222'); for (const x of [-.75, .75]) for (const z of [-1.5, .1]) b.box(x, 1.4, z, .08, 1.3, .08, '#33373b'); b.box(0, 2.7, -.7, 1.8, .1, 2, color, { bottom: true }); b.cyl(.45, 1.4, 1.2, .07, .07, .9, '#222', 5); for (const s of [-.5, .5]) b.box(s, 1.1, l, .25, .2, .05, '#fff3c4'); }
  else if (V.bike) { b.box(0, .5, 0, .24, .32, 1, '#2c2f33'); b.box(0, .8, .15, .32, .24, .55, color); b.box(0, .86, -.45, .28, .12, .65, '#1b1b1b'); b.box(0, .62, -.95, .16, .06, .5, color); b.box(0, .66, .78, .2, .06, .5, color); b.box(0, 1.1, .5, .75, .06, .06, '#222'); b.box(0, .92, .66, .2, .22, .12, '#fff3c4'); for (const s of [-.09, .09]) b.box(s, .32, .68, .05, .8, .05, '#9aa'); b.box(.17, .35, -.5, .08, .1, .8, '#99a'); }
  else { body([[l, .28], [l, .66], [l * .42, .86], [-l * .72, .9], [-l, .82], [-l, .28]]); cab([[l * .44, .84], [l * .12, 1.4], [-l * .45, 1.4], [-l * .74, .88]], G, .8, 1); b.box(0, 1.385, -.38, V.w * .75, .06, 1.22, color); lights(.6);
    if (t === 'taxi') { b.box(0, 1.44, -.3, .6, .2, .25, '#5ef08c'); for (const s of [-1, 1]) b.quad([s * (w * .99 + .012), .35, s * .5], [s * (w * .99 + .012), .35, s * -.1], [s * (w * .99 + .012), .85, s * -.5], [s * (w * .99 + .012), .85, s * .1], rgb('#e0a92e')); }
    if (t === 'patrulla') { b.box(0, 1.44, -.35, 1.15, .1, .3, '#222'); b.box(-.36, 1.5, -.35, .42, .14, .28, '#2e7bff'); b.box(.36, 1.5, -.35, .42, .14, .28, '#2e7bff'); for (const s of [-1, 1]) b.box(s * w * .985, .5, 0, .03, .22, V.len * .8, '#1f8a52'); b.box(0, .87, l * .72, V.w * .7, .02, .7, '#1f8a52'); } }
  const g = b.geometry(); gc.set(k, g); return g;
}
const wg = new Map(); function wheelGeo(r, w) { const k = r + '|' + w; if (wg.has(k)) return wg.get(k); const b = new Builder(), n = 10; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, d = a + 2 * Math.PI / n, y0 = Math.cos(a) * r, z0 = Math.sin(a) * r, y1 = Math.cos(d) * r, z1 = Math.sin(d) * r, c = [.03, .03, .035], h = [.55, .56, .57]; b.quad([-w / 2, y0, z0], [-w / 2, y1, z1], [w / 2, y1, z1], [w / 2, y0, z0], c); b.quad([w / 2, y0, z0], [-w / 2, y0, z0], [-w / 2, y1, z1], [w / 2, y1, z1], c); for (const s of [-1, 1]) { b.tri([s * w / 2, 0, 0], [s * w / 2, y0, z0], [s * w / 2, y1, z1], c); b.tri([s * w / 2, 0, 0], [s * w / 2, y1, z1], [s * w / 2, y0, z0], c); const q = .58, e = s * (w / 2 + .01), m = i % 2 ? h : [.3, .3, .31]; b.tri([e, 0, 0], [e, y0 * q, z0 * q], [e, y1 * q, z1 * q], m); b.tri([e, 0, 0], [e, y1 * q, z1 * q], [e, y0 * q, z0 * q], m); } } const g = b.geometry(); wg.set(k, g); return g; }
const burnt = new T.MeshLambertMaterial({ color: '#1c1917' }), glow = new T.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: .13, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
const beam = new T.ConeGeometry(2.6, 15, 10, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2 + .07);
export function makeCar(t, color) {
  const g = new T.Group(), body = new T.Mesh(bodyGeo(t, color), cityMat); body.castShadow = true; g.add(body); g.rotation.order = 'YXZ';
  const ws = wheels(t).map(([x, y, z, r, w]) => { const p = new T.Group(); p.position.set(x, y, z); const m = new T.Mesh(wheelGeo(r, w), cityMat); p.add(m); p.r = r; g.add(p); return p; });
  const V = VEH[t], hl = new T.Mesh(beam, glow); hl.position.set(0, .7, V.len / 2); hl.visible = false; g.add(hl);
  g.userData = { ws, body, hl, spin: 0 };
  g.tick = (speed, steer, dt, night) => { g.userData.spin += speed * dt; ws.forEach((p, i) => { p.children[0].rotation.x = g.userData.spin / p.r; if (V.bike ? i === 0 : t === 'mulo' ? i > 1 : i < 2) p.rotation.y = steer * .5; }); hl.visible = night > .45; };
  g.burn = () => { body.material = burnt; ws.forEach(p => p.children[0].material = burnt); hl.visible = false; };
  if (t === 'patrulla') g.siren = on => { if (!g.sl) { g.sl = [-.36, .36].map(x => { const m = new T.Mesh(new T.SphereGeometry(.34, 8, 6), new T.MeshBasicMaterial({ color: '#4c93ff', transparent: true, opacity: .75 })); m.position.set(x, 1.6, -.35); g.add(m); return m; }); } const k = performance.now() % 500 < 250; g.sl[0].visible = on && k; g.sl[1].visible = on && !k; };
  return g;
}
// ---------- Personajes ----------
const SK = ['#e8b68c', '#d49a6a', '#c98a5c', '#f0c6a0', '#8d5a3a'], HA = ['#2b1d14', '#4a2f1c', '#1a1a1a', '#8a6a3c', '#b9b4aa'];
const CL = ['#c8372d', '#2c5f8a', '#e0a92e', '#3e7a55', '#f3f1ea', '#7a2f45', '#5f7f8f', '#d97b45', '#33373b'];
export const OUT = CL;
const pc = new Map();
function part(k, f) { if (!pc.has(k)) { const b = new Builder(); f(b); pc.set(k, b.geometry()); } return pc.get(k); }
export function makePerson({ shirt = '#c8372d', pants = '#33415c', skin = SK[0], hair = HA[0], kind = '' } = {}) {
  const g = new T.Group(), M = geo => { const m = new T.Mesh(geo, cityMat); m.castShadow = true; return m; };
  const torso = M(part('t' + shirt + skin + hair + kind, b => {
    b.box(0, .82, 0, .46, .6, .26, shirt); b.box(0, 1.42, 0, .13, .08, .13, skin); b.box(0, 1.48, 0, .25, .28, .26, skin); b.box(0, 1.66, -.02, .28, .12, .29, hair); b.box(0, 1.52, -.12, .27, .2, .06, hair); b.box(0, 1.56, .135, .05, .06, .04, skin);
    if (kind === 'poli') { b.box(0, 1.72, 0, .32, .09, .34, '#1d5c3c'); b.box(0, 1.71, .2, .26, .03, .14, '#111'); b.box(0, .84, 0, .5, .08, .3, '#111'); b.box(0, 1.12, 0, .47, .1, .27, '#d6e86a'); }
    if (kind === 'sombrero') { b.cyl(0, 1.74, 0, .33, .33, .03, '#2b2b2b', 12); b.cyl(0, 1.76, 0, .16, .15, .13, '#2b2b2b', 10); }
    if (kind === 'volantes') { b.cyl(0, .5, 0, .34, .2, .4, shirt, 9, { cap: false }); b.cyl(0, .16, 0, .5, .32, .36, shirt, 9, { cap: false }); b.cyl(0, .46, 0, .37, .35, .06, '#ffffff', 9, { cap: false }); b.box(.1, 1.76, 0, .12, .1, .12, '#ff4d5e'); }
    if (kind === 'paja') { b.cyl(0, 1.73, 0, .34, .34, .03, '#e2c36b', 10); b.cyl(0, 1.75, 0, .17, .13, .13, '#e2c36b', 8); }
    if (kind === 'yo') { b.box(0, .84, 0, .49, .07, .29, '#e2a52a'); b.box(0, 1.15, -.17, .3, .3, .1, '#1d5c3c'); }
  }));
  const arm = part('a' + shirt + skin, b => { b.box(0, -.32, 0, .13, .34, .15, shirt); b.box(0, -.58, 0, .11, .26, .12, skin); }), leg = part('l' + pants, b => { b.box(0, -.72, 0, .17, .72, .19, pants); b.box(0, -.82, .04, .18, .12, .29, '#2a221d'); });
  const mk = (geo, x, y) => { const m = M(geo); m.position.set(x, y, 0); g.add(m); return m; };
  g.add(torso); const al = mk(arm, .3, 1.38), ar = mk(arm, -.3, 1.38), ll = mk(leg, .12, .84), lr = mk(leg, -.12, .84);
  const gun = new T.Group(); gun.position.set(0, -.62, .1); ar.add(gun); let gk = -1, ph = Math.random() * 6; g.rotation.order = 'YXZ';
  const guns = [null, part('g1', b => { b.box(0, -.04, 0, .05, .22, .08, '#222'); b.box(0, -.2, -.05, .05, .3, .1, '#333'); }), part('g2', b => { b.box(0, -.65, 0, .06, .9, .07, '#2b2b2b'); b.box(0, .1, 0, .06, .3, .1, '#7a4a2c'); }), part('g3', b => { b.box(0, -.3, 0, .07, .5, .09, '#2b2b2b'); b.box(0, -.15, .15, .05, .08, .25, '#2b2b2b'); })];
  // st: 0 quieto/andar, 1 sentado, 2 aire, 3 nadando, 4 muerto, 5 moto
  g.pose = (speed, st, w, aim, dt) => {
    ph += dt * (4 + speed * 1.5) * (speed > .2 ? 1 : 0); const a = Math.min(1, speed / 5), s = Math.sin(ph) * (.35 + a * .6) * (speed > .2 ? 1 : 0);
    if (gk !== w) { gk = w; gun.clear(); if (guns[w]) gun.add(M(guns[w])); }
    g.rotation.x = st === 4 ? -Math.PI / 2 : st === 3 ? 1.1 : 0; torso.rotation.x = st === 0 ? a * .12 : st === 5 ? .3 : 0;
    ll.rotation.x = s; lr.rotation.x = -s; al.rotation.x = -s; ar.rotation.x = s; al.rotation.z = .06; ar.rotation.z = -.06;
    if (st === 1 || st === 5) { ll.rotation.x = lr.rotation.x = -1.35; al.rotation.x = ar.rotation.x = st === 5 ? -1 : -1.1; } if (st === 2) { ll.rotation.x = -.7; lr.rotation.x = .4; al.rotation.z = 1; ar.rotation.z = -1; } if (st === 3) { ph += dt * 5; al.rotation.x = -2 + Math.sin(ph); ar.rotation.x = -2 - Math.sin(ph); }
    if (aim && (st === 0 || st === 1)) { ar.rotation.x = -1.57; if (w > 1) { al.rotation.x = -1.4; al.rotation.z = -.5; } }
  };
  g.punch = () => { ar.rotation.x = -1.6; };
  return g;
}
export function randomPerson(style, r = Math.random) { const p = a => a[r() * a.length | 0]; const k = r(); return makePerson({ shirt: p(CL), pants: p(['#33415c', '#5a4a3a', '#2b2b2b', '#8a8578', '#4a5a48']), skin: p(SK), hair: p(HA), kind: k < .1 ? 'volantes' : k < .17 ? 'sombrero' : k < .25 ? 'paja' : '' }); }
