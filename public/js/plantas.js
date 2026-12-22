// Vegetación: modelos completos cerca, impostores lejos y matas de hierba alrededor del jugador.
import * as T from '../vendor/three.module.min.js';
import * as W from './world.js';
import { R } from './recursos.js';
import { sinVolteo } from './builder.js';
const K = ['olivo', 'naranjo', 'cipres', 'palma', 'pino', 'encina', 'mata', 'pita'], TAM = { palma: .95, cipres: .92 };
const geo = n => { const p = R.plantas[n][0], g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.pos.a, 3)); g.setAttribute('normal', new T.BufferAttribute(p.nor.a, 3)); const u = p.uv.a.slice(); for (let i = 1; i < u.length; i += 2) u[i] = 1 - u[i]; g.setAttribute('uv', new T.BufferAttribute(u, 2)); if (p.col) g.setAttribute('color', new T.BufferAttribute(p.col.a, p.col.n)); g.setIndex(new T.BufferAttribute(p.idx.a, 1)); return g; };
const VIENTO = 'vec4 wO = instanceMatrix * vec4(0., 0., 0., 1.); float wF = position.y * position.y * AMP; transformed.x += sin(uT * 1.6 + wO.x * .3 + position.y * .6) * wF; transformed.z += cos(uT * 1.3 + wO.z * .3 + position.x) * wF;';
const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
export class Plantas {
  constructor(scene, q) {
    this.cerca = q > 1 ? 95 : q ? 65 : 34; this.radioH = q > 1 ? 52 : q ? 34 : 0; this.s = scene;
    const mk = (amp, extra) => { const m = new T.MeshLambertMaterial({ map: R.hojas, color: new T.Color(1.6, 1.62, 1.4), vertexColors: true, alphaTest: .42, side: T.DoubleSide, ...extra }); return sinVolteo(m, VIENTO.replace('AMP', amp)); };
    const mA = mk('.0012'), mH = mk('.12'); this.n = {}; const inst = (n, m, max, sh) => { const i = new T.InstancedMesh(geo(n), m, max); i.count = 0; i.frustumCulled = false; i.castShadow = sh; i.receiveShadow = true; i.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(i); return i; };
    for (const k of K) this.n[k] = inst(k, mA, 460, true); if (this.radioH) for (const k of ['hierba', 'seca', 'girasol']) this.n[k] = inst(k, mH, k === 'girasol' ? 1500 : 5200, false);
    // impostores: un cuadro que mira a la cámara, con normal de elipsoide
    const g = new T.PlaneGeometry(1, 1).translate(0, .5, 0), MAX = 16000; this.iD = new T.InstancedBufferAttribute(new Float32Array(MAX), 1); g.setAttribute('ik', this.iD); const m = new T.MeshLambertMaterial({ map: R.lejos, color: new T.Color(1.5, 1.52, 1.32), alphaTest: .4 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ik;').replace('#include <uv_vertex>', 'vMapUv = (vec2(mod(ik, 4.), 1. - floor(ik / 4.)) + clamp(uv, .004, .996)) / vec2(4., 2.);').replace('#include <beginnormal_vertex>', 'vec3 iO = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz, iT = normalize(cross(vec3(0., 1., 0.), cameraPosition - iO)), iF = cross(iT, vec3(0., 1., 0.)); vec3 objectNormal = normalize(iT * (uv.x * 2. - 1.) * 1.1 + vec3(0., uv.y * 1.3 - .1, 0.) + iF * .6);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * objectNormal;').replace('#include <project_vertex>', 'vec2 iS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vec4 mvPosition = viewMatrix * vec4(iO + iT * position.x * iS.x + vec3(0., position.y * iS.y, 0.), 1.); gl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); vec2 tz = vec2(textureSize(map, 0)); vec2 qx = dFdx(vMapUv) * tz, qy = dFdy(vMapUv) * tz; tx.a *= 1. + max(0., .5 * log2(max(dot(qx, qx), dot(qy, qy)))) * .3; diffuseColor *= tx;'); };
    this.imp = new T.InstancedMesh(g, m, MAX); this.imp.count = 0; this.imp.frustumCulled = false; this.imp.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(this.imp); this.max = MAX; this.trozos = new Map();
  }
  // map: trozos cargados del escenario; cada malla lleva su lista [tipo,x,y,z,escala,...]
  update(map, px, pz, cambio, fxz, bioma) {
    if (!cambio && this.lx !== undefined && Math.hypot(px - this.lx, pz - this.lz) < 9) return; this.lx = px; this.lz = pz; const cu = {}, R2 = this.cerca * this.cerca; for (const k of K) cu[k] = 0; let ni = 0; const im = this.imp.instanceMatrix.array, il = this.iD.array;
    for (const e of map.values()) { const t = e.m?.userData.tr; if (!t) continue; for (let i = 0; i < t.length; i += 5) { const k = t[i], x = t[i + 1], y = t[i + 2], z = t[i + 3], s = t[i + 4] * (TAM[k] || 1), d = (x - px) ** 2 + (z - pz) ** 2, h = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 437.5) % 1, me = this.n[k];
      if (d < R2 && cu[k] < 460) { M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, h * 6.28), S.set(s, s * (.92 + h * .16), s)); me.setMatrixAt(cu[k], M4); C.setScalar(.86 + h * .28); me.setColorAt(cu[k]++, C); }
      else if (ni < this.max && (d < 250000 || k !== 'mata' && k !== 'pita')) { const [w, a] = R.medidas[k], o = ni * 16; im[o] = w * s; im[o + 1] = im[o + 2] = im[o + 3] = im[o + 4] = 0; im[o + 5] = a * s * (.92 + h * .16); im[o + 6] = im[o + 7] = im[o + 8] = im[o + 9] = 0; im[o + 10] = 1; im[o + 11] = 0; im[o + 12] = x; im[o + 13] = y - .05; im[o + 14] = z; im[o + 15] = 1; il[ni++] = K.indexOf(k); } } }
    for (const k of K) { const m = this.n[k]; m.count = cu[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.imp.count = ni; this.imp.instanceMatrix.needsUpdate = this.iD.needsUpdate = true; if (this.radioH) this.hierba(px, pz, bioma);
  }
  hierba(px, pz, bioma) {
    const D = 8, r = this.radioH, c = { hierba: 0, seca: 0, girasol: 0 }, i0 = Math.floor((px - r) / D), i1 = Math.floor((px + r) / D), j0 = Math.floor((pz - r) / D), j1 = Math.floor((pz + r) / D);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j; let l = this.trozos.get(k); if (!l) this.trozos.set(k, l = this.genera(i, j, D, bioma)); for (let q = 0; q < l.length; q += 5) { const t = l[q], m = this.n[t], x = l[q + 1], z = l[q + 3], d = Math.hypot(x - px, z - pz); if (d > r || c[t] >= m.instanceMatrix.count) continue; const s = l[q + 4] * Math.min(1, (r - d) / 7); M4.compose(V.set(x, l[q + 2], z), Q.setFromAxisAngle(UP, x * 7 % 6.28), S.set(s, s, s)); m.setMatrixAt(c[t], M4); C.setScalar(.8 + Math.abs(x * 3.7 + z * 1.9) % .4); m.setColorAt(c[t]++, C); } }
    for (const t in c) { const m = this.n[t]; m.count = c[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } if (this.trozos.size > 900) this.trozos.clear();
  }
  genera(i, j, D, bioma) {
    const l = [], x0 = i * D, z0 = j * D, cx = x0 + D / 2, cz = z0 + D / 2, h = W.terrainH(cx, cz); if (W.cityAt(cx, cz, 12) || W.coastAt(cx, cz) < 70 || W.sites.some(s => Math.hypot(s.x - cx, s.z - cz) < s.r + 4)) return l; const b = bioma(cx, cz, h), r = W.rng(W.hash(i, j, 5)), rd = W.roadDistAt(cx, cz), ri = W.riverDistAt(cx, cz); if (rd < 9 || ri < 36) return l;
    const n = ri < 60 ? 26 : { desierto: 2, marisma: 24, sierra: 11, cumbre: 3, dehesa: 20, olivar: 5, trigo: 34, girasol: 0, barbecho: 5 }[b]; if (b === 'girasol' && ri >= 60) { for (let u = .7; u < D; u += 1.35) for (let v = .5; v < D; v += .95) { const x = x0 + u, z = z0 + v; l.push('girasol', x, W.terrainH(x, z) - .05, z, .85 + r() * .3); } return l; }
    const ver = b === 'marisma' || ri < 60 ? .9 : b === 'sierra' ? .6 : b === 'dehesa' ? .3 : b === 'olivar' ? .4 : .04; for (let k = 0; k < n; k++) { const x = x0 + r() * D, z = z0 + r() * D; l.push(r() < ver ? 'hierba' : 'seca', x, W.terrainH(x, z) - .04, z, (b === 'trigo' ? 1.15 : .6) + r() * .5); } return l;
  }
}
