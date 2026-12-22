// Constructor de geometría: acumula primitivas con color, coordenadas en metros y material por vértice.
import * as T from '../vendor/three.module.min.js';
import { R, SUP } from './recursos.js';
const cc = new Map(), tmp = new T.Color(), hsl = {};
export const rgb = h => cc.get(h) || (tmp.set(h), cc.set(h, [tmp.r, tmp.g, tmp.b]), cc.get(h));
export const uni = { night: { value: 0 }, time: { value: 0 }, sC: { value: null }, sN: { value: null }, fC: { value: null }, fN: { value: null }, sup: { value: R.sup }, tb: { value: null }, relieve: { value: 1 }, ciudad: { value: new T.Vector4(0, 0, 1, 0) }, cr: { value: 0 }, alt: { value: 0 } };
// materiales: 0 liso, 1..14 superficies, 20.. fachadas por estilo, 40 luz, 41 metal, 42 agua/cristal
export const M = Object.fromEntries(SUP.map((n, i) => [n, i + 1])); Object.assign(M, { liso: 0, luz: 40, metal: 41, vidrio: 42 });
export const FACH = { bl: 0, se: 1, ca: 2, mo: 3, pi: 4, de: 5, bloque: 6, nave: 7, oeste: 8 };
// módulos por columna (8) y planta (baja, primera, intermedia, alta)
export const TAB = [
  [[0, 1, 12, 0, 1, 13, 14, 1], [4, 5, 5, 4, 14, 5, 12, 4], [5, 5, 14, 5, 5, 14, 12, 5]], [[0, 1, 2, 1, 0, 3, 15, 1], [4, 4, 5, 7, 4, 6, 7, 4], [5, 4, 5, 7, 4, 6, 5, 5]],
  [[0, 1, 1, 2, 0, 15, 3, 1], [7, 4, 7, 4, 7, 6, 4, 7], [7, 4, 5, 4, 7, 6, 4, 5]], [[11, 2, 3, 2, 15, 1, 3, 2], [9, 10, 6, 9, 10, 8, 6, 9], [9, 10, 6, 9, 10, 8, 6, 9]],
  [[0, 1, 13, 0, 1, 2, 14, 1], [4, 5, 12, 4, 5, 6, 14, 5], [5, 5, 12, 5, 14, 6, 14, 5]], [[0, 13, 1, 0, 13, 3, 14, 1], [5, 14, 5, 6, 12, 5, 14, 5], [5, 14, 5, 6, 12, 5, 14, 5]],
  [[11, 2, 13, 3, 2, 11, 15, 13], [9, 8, 10, 9, 9, 8, 10, 9], [9, 8, 10, 9, 9, 8, 10, 9]], [[3, 3, 13, 3, 0, 3, 13, 3], [12, 8, 12, 12, 8, 12, 12, 8], [12, 8, 12, 12, 8, 12, 12, 8]], [[1, 0, 15, 12, 0, 1, 15, 0], [5, 14, 5, 12, 5, 14, 5, 5], [5, 14, 5, 12, 5, 14, 5, 5]]];
export const modulo = (e, col, pl) => TAB[e][Math.min(pl, 2)][col & 7];
export function preparaMateriales() {
  const d = new Uint8Array(8 * 36 * 4); TAB.forEach((t, e) => { for (let p = 0; p < 4; p++) for (let c = 0; c < 8; c++) d[((e * 4 + p) * 8 + c) * 4] = t[Math.min(p, 2)][c]; });
  const t = new T.DataTexture(d, 8, 36); t.needsUpdate = true; uni.tb.value = t; for (const k of ['sC', 'sN', 'fC', 'fN']) uni[k].value = R[k];
}
export const GL_COMUN = `precision highp sampler2DArray; uniform sampler2DArray sC, sN; uniform vec4 sup[14]; uniform float uNight, uRel;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.99,78.23))) * 43758.5453); }
vec3 giraN(vec3 N, vec3 t, vec2 gx, vec2 gy){ vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition), a = cross(p1, N), b = cross(N, p0), U = a * gx.x + b * gy.x, V = a * gx.y + b * gy.y; float d = max(dot(U, U), dot(V, V)); d = d == 0. ? 0. : inversesqrt(d); return normalize(U * t.x * d + V * t.y * d + N * t.z); }
vec3 aNor(vec2 c){ vec2 q = (c * 2. - 1.) * uRel; return vec3(q, sqrt(max(.05, 1. - dot(q, q)))); }`;
// farolas: están en una retícula fija de cada ciudad, así que la luz se calcula sin contar lámparas
export const GL_FAROL = `uniform vec4 uCiu; uniform float uCr;
vec3 farolas(vec3 p, vec3 n){ if (uNight < .05) return vec3(0.); vec2 d = p.xz - uCiu.xy; float bo = smoothstep(uCr * 1.25, uCr, length(d)); if (bo <= 0.) return vec3(0.); vec2 l = vec2(d.x * uCiu.z - d.y * uCiu.w, d.x * uCiu.w + d.y * uCiu.z); vec3 s = vec3(0.);
for (int i = 0; i < 3; i++) { vec2 o = vec2(7.4) + vec2(i == 1 ? 32. : 0., i == 2 ? 32. : 0.), q = mod(l - o + 32., 64.) - 32.; vec3 v = vec3(-(q.x * uCiu.z + q.y * uCiu.w), uAl + 4.75 - p.y, -(-q.x * uCiu.w + q.y * uCiu.z)); float e = dot(v, v), r = length(q); v /= sqrt(e); s += vec3(1., .66, .34) * (max(0., dot(n, v)) * .85 + .15) * 105. / (e + 8.) * smoothstep(24., 5., r); } return s * uNight * bo; }`;
export const conFarolas = s => { Object.assign(s.uniforms, { uCiu: uni.ciudad, uCr: uni.cr, uAl: uni.alt, uNight: uni.night }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFa;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wFa = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwFa = instanceMatrix * wFa;\n#endif\nvFa = (modelMatrix * wFa).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFa; uniform float uAl;' + (/uniform float[^;]*uNight/.test(s.fragmentShader) ? '' : 'uniform float uNight;') + '\n//FAROL').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += BRDF_Lambert(material.diffuseColor) * farolas(vFa, inverseTransformDirection(normal, viewMatrix));'); s.fragmentShader = s.fragmentShader.replace('//FAROL', '').replace('void main() {', GL_FAROL + '\nvoid main() {'); };
const enlaza = s => { Object.assign(s.uniforms, { uNight: uni.night, uRel: uni.relieve, sC: uni.sC, sN: uni.sN, fC: uni.fC, fN: uni.fN, sup: uni.sup, tb: uni.tb, uT: uni.time }); }; export { enlaza };
export const cityMat = new T.MeshStandardMaterial({ vertexColors: true });
cityMat.onBeforeCompile = s => {
  enlaza(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fuv; varying vec2 vF; flat varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fuv.xy; vM = fuv.z;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${GL_COMUN}
uniform sampler2DArray fC, fN; uniform sampler2D tb; varying vec2 vF; flat varying float vM; vec3 gGlow, gN; float gR, gM; vec2 gX, gY;`)
  .replace('#include <color_fragment>', `#include <color_fragment>
gGlow = vec3(0.); gN = vec3(0., 0., 1.); gR = .72; gM = 0.; gX = dFdx(vF); gY = dFdy(vF); int m = int(vM + .5);
if (m > 0 && m < 20) { vec4 e = sup[m - 1]; vec3 q = vec3(vF * e.w, float(m - 1)); vec3 c = textureGrad(sC, q, gX * e.w, gY * e.w).rgb, n = textureGrad(sN, q, gX * e.w, gY * e.w).rgb;
  float mac = textureLod(sC, vec3(vF * .021, 11.), 3.).g / sup[11].g; diffuseColor.rgb *= c / e.rgb * mix(1., mac, .22); gN = aNor(n.rg); gR = clamp(n.b, .25, 1.); }
else if (m >= 20 && m < 40) { ivec2 id = ivec2(floor(vF)); int k = int(texelFetch(tb, ivec2(id.x & 7, (m - 20) * 4 + min(id.y, 3)), 0).r * 255. + .5); vec3 q = vec3(clamp(fract(vF), .002, .998), float(k));
  vec4 c = textureGrad(fC, q, gX, gY), n = textureGrad(fN, q, gX, gY); vec3 e = sup[5].rgb; int kd = m == 28 ? 12 : 5; vec4 es = vec4(sup[kd].w); vec3 det = textureGrad(sC, vec3(vF * 3.1 * es.x, float(kd)), gX * 3.1 * es.x, gY * 3.1 * es.x).rgb / sup[kd].rgb;
  float suc = 1. - .22 * smoothstep(.35, 0., vF.y) - .08 * smoothstep(.55, 1., h2(floor(vF * vec2(9., .33)))); diffuseColor.rgb = mix(c.rgb, c.rgb / e * diffuseColor.rgb * det * suc, n.a);
  gN = aNor(n.rg); float r = h2(vec2(id) + .5); gR = mix(clamp(n.b, .2, 1.), .07, c.a); gM = c.a * .55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .25, .29), c.a * .7);
  gN = normalize(gN + c.a * vec3(r - .5, fract(r * 7.) - .5, 0.) * .05); vec2 f = fract(vF); gGlow = mix(vec3(1., .62, .28), vec3(1., .86, .62), fract(r * 13.)) * c.a * uNight * step(.58, r) * (.25 + .5 * f.y) * mix(.75, 1.1, h2(floor(vF * vec2(26., 2.)))) * .95; }
else if (m == 40) { gGlow = diffuseColor.rgb * (uNight * 5. + .05); gR = .3; }
else if (m == 41) { gR = .42; gM = .75; } else if (m == 42) { gR = .06; gM = .3; }`)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
  .replace('#include <normal_fragment_maps>', 'normal = giraN(normal, gN, gX, gY);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow;');
  conFarolas(s);
};
// Hojas, ramas y rejas: tarjetas con transparencia por recorte
export const hojaMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: .42 });
export function sinVolteo(m, vert = '') { m.onBeforeCompile = s => { s.uniforms.uT = uni.time; if (vert) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nvec4 tx = texture2D(map, vMapUv); vec2 tz = vec2(textureSize(map, 0)); vec2 qx = dFdx(vMapUv) * tz, qy = dFdy(vMapUv) * tz; tx.a *= 1. + max(0., .5 * log2(max(dot(qx, qx), dot(qy, qy)))) * .28; diffuseColor *= tx; if (length(vViewPosition) < 3.4 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) > smoothstep(1.4, 3.4, length(vViewPosition))) discard;\n#endif').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; }
sinVolteo(hojaMat);

const matAuto = (hex, w) => { // material razonable a partir del color, para los monumentos
  tmp.set(hex).getHSL(hsl, T.SRGBColorSpace); const h = hsl.h * 360, s = hsl.s, l = hsl.l;
  if (l > .9 || s < .16 && l > .8) return M.enlucido; if (l < .32) return h > 10 && h < 45 && s > .15 ? M.madera : w > 2 ? M.madera : 0;
  if (h >= 8 && h < 27 && s > .3 && l < .7) return w === 'techo' ? M.teja : M.ladrillo; if (h >= 24 && h < 56 && s > .5 && l < .62) return M.enlucido; if (h >= 24 && h < 60 && s > .12) return l < .5 ? M.madera : M.sillar; if (s < .16) return M.hormigon; return 0; };
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.tr = []; this.hp = []; this.hn = []; this.hu = []; this.hc = []; this.m = 0; this.auto = 0; this.set(0, 0, 0, 0); }
  set(x, y, z, a = 0, s = 1) { this.ox = x; this.oy = y; this.oz = z; this.ca = Math.cos(a) * s; this.sa = Math.sin(a) * s; this.sc = s; this.ang = a; return this; }
  arbol(k, x, y, z, s = 1) { this.tr.push(k, this.ox + x * this.ca + z * this.sa, this.oy + y * this.sc, this.oz - x * this.sa + z * this.ca, s * this.sc); }
  v(q, n, u, w, col) { const { ca, sa, sc } = this, [x, y, z] = q; this.p.push(this.ox + x * ca + z * sa, this.oy + y * sc, this.oz - x * sa + z * ca); this.n.push((n[0] * ca + n[2] * sa) / sc, n[1], (n[2] * ca - n[0] * sa) / sc); this.c.push(col[0], col[1], col[2]); this.f.push(u, w, this.m); }
  tri(a, b, c, col, uv, ns) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1, n = [x / l, y / l, z / l];
    if (!uv) { let t, e; if (Math.abs(n[1]) > .98) { t = [1, 0, 0]; e = [0, 0, -1]; } else { const k = Math.hypot(n[0], n[2]); t = [n[2] / k, 0, -n[0] / k]; e = [n[1] * t[2], n[2] * t[0] - n[0] * t[2], -n[1] * t[0]]; } uv = [a, b, c].map(q => [q[0] * t[0] + q[1] * t[1] + q[2] * t[2], q[0] * e[0] + q[1] * e[1] + q[2] * e[2]]); }
    this.v(a, ns ? ns[0] : n, uv[0][0], uv[0][1], col); this.v(b, ns ? ns[1] : n, uv[1][0], uv[1][1], col); this.v(c, ns ? ns[2] : n, uv[2][0], uv[2][1], col);
  }
  quad(a, b, c, d, col, uv, ns) { this.tri(a, b, c, col, uv && [uv[0], uv[1], uv[2]], ns && [ns[0], ns[1], ns[2]]); this.tri(a, c, d, col, uv && [uv[0], uv[2], uv[3]], ns && [ns[0], ns[2], ns[3]]); }
  // caja: x,z centro; y base. win: semilla de fachada, est: estilo, m: material
  box(x, y, z, w, h, d, color, { win = 0, est = 1, top, bottom = false, glow = 0, m, mt } = {}) {
    const m0 = this.m, c = rgb(color), a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h; this.m = glow ? M.luz : m ?? (this.auto ? matAuto(color, Math.min(w, d)) : m0); const mp = this.m;
    const pared = (P, Q, L, k) => { if (!win) { this.quad([P[0], y, P[1]], [Q[0], y, Q[1]], [Q[0], g, Q[1]], [P[0], g, P[1]], c); return; }
      const n = Math.max(1, Math.round(L / 3.1)), pl = Math.max(1, Math.floor((h + .4) / 3.1)), t = Math.min(g, y + pl * 3.1), o = (win + k * 3) % 8; this.m = 20 + est; this.quad([P[0], y, P[1]], [Q[0], y, Q[1]], [Q[0], t, Q[1]], [P[0], t, P[1]], c, [[o, 0], [o + n, 0], [o + n, pl - .001], [o, pl - .001]]); if (g - t > .02) { this.m = M.enlucido; this.quad([P[0], t, P[1]], [Q[0], t, Q[1]], [Q[0], g, Q[1]], [P[0], g, P[1]], c); } };
    pared([a, f], [b, f], w, 0); pared([b, e], [a, e], w, 1); pared([b, f], [b, e], d, 2); pared([a, e], [a, f], d, 3);
    this.m = mt ?? (top && this.auto ? matAuto(top, 'techo') : win ? M.rasilla : mp); this.quad([a, g, f], [b, g, f], [b, g, e], [a, g, e], top ? rgb(top) : c); if (bottom) { this.m = mp; this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], c); } this.m = m0;
  }
  hip(x, y, z, w, d, h, color, o = .5) {
    const m0 = this.m, c = rgb(color), a = x - w / 2 - o, b = x + w / 2 + o, e = z - d / 2 - o, f = z + d / 2 + o, g = y + h, k = Math.min(w, d) / 2 * .9; this.m = this.auto ? matAuto(color, 'techo') : M.teja;
    if (w >= d) { const p = [a + k, g, z], q = [b - k, g, z]; this.quad([a, y, f], [b, y, f], q, p, c); this.quad([b, y, e], [a, y, e], p, q, c); this.tri([b, y, f], [b, y, e], q, c); this.tri([a, y, e], [a, y, f], p, c); }
    else { const p = [x, g, e + k], q = [x, g, f - k]; this.quad([b, y, f], [b, y, e], p, q, c); this.quad([a, y, e], [a, y, f], q, p, c); this.tri([a, y, f], [b, y, f], q, c); this.tri([b, y, e], [a, y, e], p, c); }
    if (o > .2) { this.m = M.enlucido; const s = rgb('#d9d2c4'); this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], s); } this.m = m0;
  }
  cyl(x, y, z, r0, r1, h, color, n = 8, { cap = true, a0 = 0, a1 = Math.PI * 2, inner = false, m, ny0, ny1 } = {}) {
    const m0 = this.m, c = rgb(color), liso = n >= 7; if (n >= 7 && n < 40) n = Math.min(40, Math.round(n * 1.8)); this.m = m ?? (this.auto ? matAuto(color, r1 < .05 && r0 > .6 ? 'techo' : r0) : m0);
    const sl = (r0 - r1) / (Math.hypot(h, r0 - r1) || 1), N = (A, k) => { const q = k ?? sl, t = Math.sqrt(Math.max(0, 1 - q * q)); return [A[0] * t, q, A[1] * t]; }, L = Math.hypot(h, r0 - r1), rm = Math.max(r0, r1);
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)], p = [x + A[0] * r0, y, z + A[1] * r0], q = [x + B[0] * r0, y, z + B[1] * r0], s = [x + B[0] * r1, y + h, z + B[1] * r1], t = [x + A[0] * r1, y + h, z + A[1] * r1], uv = [[a * rm, y], [b * rm, y], [b * rm, y + L], [a * rm, y + L]], ns = liso || n === 1 ? [N(A, ny0), N(B, ny0), N(B, ny1), N(A, ny1)] : null;
      if (r1 > .01) this.quad(p, q, s, t, c, uv, ns); else this.tri(p, q, t, c, [uv[0], uv[1], uv[3]], ns && [ns[0], ns[1], ns[3]]); if (inner) this.quad(q, p, t, s, c, [uv[1], uv[0], uv[3], uv[2]], ns && [ns[1], ns[0], ns[3], ns[2]].map(v => v.map(k => -k))); if (cap && r1 > .01) this.tri(t, s, [x, y + h, z], c); }
    this.m = m0;
  }
  dome(x, y, z, r, color, n = 10, k = 1) { const S = 7; for (let i = 0; i < S; i++) { const a = i * Math.PI / 2 / S, b = (i + 1) * Math.PI / 2 / S; this.cyl(x, y + Math.sin(a) * r * k, z, Math.cos(a) * r, i === S - 1 ? 0 : Math.cos(b) * r, (Math.sin(b) - Math.sin(a)) * r * k, color, Math.max(8, n), { cap: false, ny0: Math.sin(a), ny1: Math.sin(b), m: this.auto ? matAuto(color, 'techo') : undefined }); } }
  blob(x, y, z, r, color, k = 1) { this.cyl(x, y - r * k * .9, z, r * .45, r, r * k * .8, color, 5, { cap: false }); this.cyl(x, y - r * k * .1, z, r, r * .55, r * k * .75, color, 5, { cap: false }); this.cyl(x, y + r * k * .65, z, r * .55, 0, r * k * .3, color, 5, { cap: false }); }
  // tarjeta recortada del atlas de plantas y rejas (celda k); a,b abajo, c,d arriba
  carta(a, b, c, d, k, n = [0, .7, .7], tono = 1) { const E = .004, u0 = (k % 4 + E) / 4, u1 = (k % 4 + 1 - E) / 4, v0 = ((k >> 2) + E) / 4, v1 = ((k >> 2) + 1 - E) / 4, { ca, sa, sc } = this, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y, z] = q[i]; this.hp.push(this.ox + x * ca + z * sa, this.oy + y * sc, this.oz - x * sa + z * ca); this.hn.push(n[0] * ca + n[2] * sa, n[1], n[2] * ca - n[0] * sa); this.hu.push(...uv[i]); this.hc.push(tono, tono, tono); } }
  geometry() { const g = new T.BufferGeometry(), nv = this.p.length / 3, n = new Int8Array(nv * 4), c = new Uint16Array(this.c.length); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) n[i * 4 + k] = this.n[i * 3 + k] * 127; for (let i = 0; i < c.length; i++) c[i] = Math.min(1, this.c[i]) * 65535; g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 4, true)); g.setAttribute('color', new T.BufferAttribute(c, 3, true)); g.setAttribute('fuv', new T.Float32BufferAttribute(this.f, 3)); g.computeBoundingSphere(); return g; }
  mesh(shadow = true) {
    const m = new T.Mesh(this.geometry(), cityMat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tr = this.tr;
    if (this.hp.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.hp, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.hn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.hu, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.hc, 3)); if (!hojaMat.map) { hojaMat.map = R.hojas; hojaMat.needsUpdate = true; } const h = new T.Mesh(g, hojaMat); h.castShadow = shadow; h.receiveShadow = true; h.matrixAutoUpdate = false; m.add(h); }
    return m;
  }
}
export const tree = (b, kind, x, y, z, s = 1) => b.arbol(kind, x, y, z, s);
