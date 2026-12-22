// Constructor de geometría: acumula primitivas con color por vértice en una sola malla.
import * as T from '../vendor/three.module.min.js';
const cc = new Map(), tmp = new T.Color();
export const rgb = h => cc.get(h) || (tmp.set(h), cc.set(h, [tmp.r, tmp.g, tmp.b]), cc.get(h));
export const uni = { night: { value: 0 }, time: { value: 0 } };

// Fachadas procedurales: uv = metros sobre el muro; uv.x < -500 significa superficie lisa.
export const cityMat = new T.MeshLambertMaterial({ vertexColors: true });
cityMat.onBeforeCompile = s => {
  s.uniforms.uNight = uni.night;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fuv; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fuv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vF; uniform float uNight; vec3 gGlow;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.99,78.23))) * 43758.5453); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
gGlow = vec3(0.);
if (vF.x < -650. && vF.x > -750.) gGlow = diffuseColor.rgb * uNight * 2.;
if (vF.x > -500.) {
  vec2 q = vF / vec2(3.1, 3.1), id = floor(q), g = fract(q); float fw = clamp(1.4 - max(fwidth(q.x), fwidth(q.y)) * 1.6, 0., 1.);
  float r = h2(id + .5), low = step(vF.y, 3.1);
  vec2 a = vec2(.3, mix(.24, .02, max(low, step(.55, h2(vec2(id.x, 3.))))));
  vec2 b = vec2(.7, .76);
  float w = step(a.x, g.x) * step(g.x, b.x) * step(a.y, g.y) * step(g.y, b.y);
  float fr = step(a.x-.07, g.x) * step(g.x, b.x+.07) * step(a.y-.05, g.y) * step(g.y, b.y+.07) - w;
  float bal = (1. - low) * step(.55, h2(vec2(id.x, 3.))) * step(.2, g.x) * step(g.x, .8) * step(g.y, .28) * step(.4, fract(g.x * 14.));
  vec3 glass = mix(vec3(.07,.1,.13), vec3(.24,.33,.4), g.y); vec3 door = mix(vec3(.24,.13,.07), vec3(.08,.2,.16), step(.5, r));
  vec3 wc = mix(glass, door, low * step(.45, r));
  vec3 base = diffuseColor.rgb; base = mix(base, base * vec3(.72,.62,.5), step(vF.y, .9) * .55);
  vec3 c = mix(base, base * .82, fr); c = mix(c, wc, w); c = mix(c, vec3(.06), bal);
  diffuseColor.rgb = mix(mix(base, wc, .2), c, fw);
  gGlow = vec3(1., .72, .36) * w * uNight * step(.62, r) * (1. - bal) * mix(.35, 1., fw);
}`)
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;');
};

export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.set(0, 0, 0, 0); }
  set(x, y, z, a = 0, s = 1) { this.ox = x; this.oy = y; this.oz = z; this.ca = Math.cos(a) * s; this.sa = Math.sin(a) * s; this.sc = s; return this; }
  v(x, y, z, u, w, col) { this.p.push(this.ox + x * this.ca + z * this.sa, this.oy + y * this.sc, this.oz - x * this.sa + z * this.ca); this.c.push(col[0], col[1], col[2]); this.f.push(u, w); }
  tri(a, b, c, col, uv) {
    const s = this.p.length; [a, b, c].forEach((q, i) => this.v(q[0], q[1], q[2], uv ? uv[i][0] : -1000, uv ? uv[i][1] : 0, col));
    const p = this.p, ux = p[s + 3] - p[s], uy = p[s + 4] - p[s + 1], uz = p[s + 5] - p[s + 2], vx = p[s + 6] - p[s], vy = p[s + 7] - p[s + 1], vz = p[s + 8] - p[s + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; this.n.push(x, y, z, x, y, z, x, y, z);
  }
  quad(a, b, c, d, col, uv) { this.tri(a, b, c, col, uv && [uv[0], uv[1], uv[2]]); this.tri(a, c, d, col, uv && [uv[0], uv[2], uv[3]]); }
  // caja: x,z centro; y base. win: ventanas (semilla), top: color de cubierta
  box(x, y, z, w, h, d, color, { win = 0, top, bottom = false, glow = 0 } = {}) {
    const c = rgb(color), t = top ? rgb(top) : c, a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h;
    const uv = L => { if (glow) return [[-700, 0], [-700, 0], [-700, 0], [-700, 0]]; if (!win) return null; const n = Math.max(1, Math.round(L / 3.1)) * 3.1, o = win * 3.1 * 7 % 400 | 0, u = Math.floor(o / 3.1) * 3.1; return [[u, 0], [u + n, 0], [u + n, h], [u, h]]; };
    this.quad([a, y, f], [b, y, f], [b, g, f], [a, g, f], c, uv(w)); this.quad([b, y, e], [a, y, e], [a, g, e], [b, g, e], c, uv(w));
    this.quad([b, y, f], [b, y, e], [b, g, e], [b, g, f], c, uv(d)); this.quad([a, y, e], [a, y, f], [a, g, f], [a, g, e], c, uv(d));
    this.quad([a, g, f], [b, g, f], [b, g, e], [a, g, e], t); if (bottom) this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], c);
  }
  // tejado a cuatro aguas / a dos aguas
  hip(x, y, z, w, d, h, color, o = .5) {
    const c = rgb(color), a = x - w / 2 - o, b = x + w / 2 + o, e = z - d / 2 - o, f = z + d / 2 + o, g = y + h, k = Math.min(w, d) / 2 * .9;
    if (w >= d) { const p = [a + k, g, z], q = [b - k, g, z]; this.quad([a, y, f], [b, y, f], q, p, c); this.quad([b, y, e], [a, y, e], p, q, c); this.tri([b, y, f], [b, y, e], q, c); this.tri([a, y, e], [a, y, f], p, c); }
    else { const p = [x, g, e + k], q = [x, g, f - k]; this.quad([b, y, f], [b, y, e], p, q, c); this.quad([a, y, e], [a, y, f], q, p, c); this.tri([a, y, f], [b, y, f], q, c); this.tri([b, y, e], [a, y, e], p, c); }
  }
  cyl(x, y, z, r0, r1, h, color, n = 8, { cap = true, a0 = 0, a1 = Math.PI * 2, inner = false } = {}) {
    const c = rgb(color); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)];
      const p = [x + A[0] * r0, y, z + A[1] * r0], q = [x + B[0] * r0, y, z + B[1] * r0], s = [x + B[0] * r1, y + h, z + B[1] * r1], t = [x + A[0] * r1, y + h, z + A[1] * r1];
      if (r1 > .01) this.quad(p, q, s, t, c); else this.tri(p, q, t, c); if (inner) this.quad(q, p, t, s, c); if (cap && r1 > .01) this.tri(t, s, [x, y + h, z], c); }
  }
  dome(x, y, z, r, color, n = 10, k = 1) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8; this.cyl(x, y + Math.sin(a) * r * k, z, Math.cos(a) * r, i === 3 ? 0 : Math.cos(b) * r, (Math.sin(b) - Math.sin(a)) * r * k, color, n, { cap: false }); } }
  blob(x, y, z, r, color, k = 1) { const n = 5; this.cyl(x, y - r * k * .9, z, r * .45, r, r * k * .8, color, n, { cap: false }); this.cyl(x, y - r * k * .1, z, r, r * .55, r * k * .75, color, n, { cap: false }); this.cyl(x, y + r * k * .65, z, r * .55, 0, r * k * .3, color, n, { cap: false }); }
  geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('fuv', new T.Float32BufferAttribute(this.f, 2)); g.computeBoundingSphere(); return g; }
  mesh(shadow = true) { const m = new T.Mesh(this.geometry(), cityMat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}

export function tree(b, kind, x, y, z, s = 1) {
  if (kind === 'olivo') { b.cyl(x, y, z, .28 * s, .2 * s, 1.3 * s, '#6b5a45', 4, { cap: false }); b.blob(x, y + 2.3 * s, z, 1.7 * s, '#7f8f63', .75); }
  else if (kind === 'naranjo') { b.cyl(x, y, z, .15, .13, 1.7, '#6b513a', 4, { cap: false }); b.blob(x, y + 2.7, z, 1.35, '#3f7a35'); for (let i = 0; i < 4; i++) b.box(x + Math.sin(i * 1.7) * 1.05, y + 2.3 + i * .2, z + Math.cos(i * 1.7) * 1.05, .28, .28, .28, '#ff8c1a'); }
  else if (kind === 'cipres') { b.cyl(x, y, z, .2, .2, .8, '#5d4a36', 4, { cap: false }); b.cyl(x, y + .7, z, .9 * s, .75 * s, 3 * s, '#2f5637', 6, { cap: false }); b.cyl(x, y + .7 + 3 * s, z, .75 * s, 0, 3.4 * s, '#2f5637', 6); }
  else if (kind === 'palma') { b.cyl(x, y, z, .28, .2, 7, '#8d7355', 5, { cap: false }); const c = rgb('#4d8a3a'), d = rgb('#3d7330'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, u = Math.sin(a), v = Math.cos(a), px = v * .45, pz = -u * .45, m = [x + u * 1.6, y + 7.7, z + v * 1.6], e = [x + u * 3.2, y + 6.3, z + v * 3.2], o = [x, y + 7, z], l = [m[0] + px, m[1] - .25, m[2] + pz], r = [m[0] - px, m[1] - .25, m[2] - pz]; for (const [p, q, w, k] of [[o, l, m, c], [o, m, r, d], [l, e, m, c], [m, e, r, d]]) { b.tri(p, q, w, k); b.tri(w, q, p, k); } } }
  else if (kind === 'pino') { b.cyl(x, y, z, .24 * s, .18 * s, 4.2 * s, '#765a43', 4, { cap: false }); b.blob(x, y + 5 * s, z, 2.5 * s, '#3c6b3a', .55); }
  else if (kind === 'encina') { b.cyl(x, y, z, .35 * s, .28 * s, 1.6 * s, '#544536', 4, { cap: false }); b.blob(x, y + 3.2 * s, z, 2.6 * s, '#4d6638', .75); }
  else if (kind === 'mata') b.blob(x, y + .35 * s, z, .8 * s, '#8a8455', .6);
  else if (kind === 'pita') { const c = rgb('#7f9f8a'); for (let i = 0; i < 6; i++) { const a = i * 1.05, u = Math.sin(a), v = Math.cos(a), t = [x + u * 1.3, y + 1.2, z + v * 1.3], l = [x + v * .25, y, z - u * .25], r = [x - v * .25, y, z + u * .25]; b.tri(l, r, t, c); b.tri(r, l, t, c); } if (s > 1.2) { b.cyl(x, y, z, .1, .07, 5, '#8b7a4d', 4); b.blob(x, y + 5, z, .6, '#b59b45', .5); } }
}
