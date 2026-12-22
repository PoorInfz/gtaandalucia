// Postproceso propio: oclusión ambiental, resplandor, mapeo tonal y acabado de cámara.
import * as T from '../vendor/three.module.min.js';
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mat = (fs, un, extra = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...extra });
export class Post {
  constructor(gl, q) {
    this.gl = gl; this.q = q; this.e = new T.Scene(); this.c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.m = new T.Mesh(new T.PlaneGeometry(2, 2)); this.m.frustumCulled = false; this.e.add(this.m); const H = { type: T.HalfFloatType, depthBuffer: false };
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: q > 1 ? 4 : 2 }); this.rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.b = [0, 1, 2, 3, 4].map(() => new T.WebGLRenderTarget(4, 4, H));
    this.mA = mat(`uniform sampler2D dT; uniform mat4 pI, pM; uniform vec2 tx; uniform float fr;
vec3 P(vec2 c){ vec4 p = pI * vec4(vec3(c, texture2D(dT, c).r) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){ vec3 p = P(u); if (-p.z > 140.) { gl_FragColor = vec4(1.); return; } vec3 a = P(u + vec2(tx.x, 0.)) - p, b = p - P(u - vec2(tx.x, 0.)), c = P(u + vec2(0., tx.y)) - p, d = p - P(u - vec2(0., tx.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
float ign = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, o = 0., R = mix(.9, 3., clamp(-p.z / 60., 0., 1.)); for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., g = ign + float(i) * 2.4; vec2 q = vec2(cos(g), sin(g)) * sqrt(f) * R * vec2(pM[0][0], pM[1][1]) * .5 / -p.z; q = clamp(q, -.12, .12); vec3 v = P(u + q) - p; float l = length(v); o += max(0., dot(v / max(l, 1e-4), n) - .12) * smoothstep(R * 1.4, R * .2, l); }
gl_FragColor = vec4(vec3(clamp(1. - o / 12. * 2.1, 0., 1.)), 1.); }`, { dT: null, pI: new T.Matrix4(), pM: new T.Matrix4(), tx: new T.Vector2(), fr: 0 });
    this.mB = mat(`uniform sampler2D t; uniform vec2 tx; uniform float k; void main(){ vec3 c = texture2D(t, u).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(t, u + (vec2(i & 1, i >> 1) * 2. - 1.) * tx).rgb; c /= 8.; if (k > 0.) { c = min(c, vec3(24.)); float l = max(c.r, max(c.g, c.b)); c *= max(0., l - k) / max(l, 1e-4); } gl_FragColor = vec4(c, 1.); }`, { t: null, tx: new T.Vector2(), k: 0 });
    this.mU = mat(`uniform sampler2D t; uniform vec2 tx; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 s = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(t, u + s * tx).rgb * 2. + texture2D(t, u + vec2(i < 2 ? s.x * 2. : 0., i < 2 ? 0. : s.y * 2.) * tx).rgb; } gl_FragColor = vec4(c / 12., 1.); }`, { t: null, tx: new T.Vector2() }, { blending: T.AdditiveBlending, transparent: true });
    this.mF = mat(`uniform sampler2D t, bT, aT; uniform vec2 ax; uniform float ex, nt, tm; uniform float ao;
vec3 agx(vec3 v){ const mat3 A = mat3(.842479, .0423282, .0423756, .0784336, .878469, .0784336, .0792237, .0791661, .879143); v = A * v; v = clamp(log2(max(v, 1e-10)), -12.47393, 4.026069); v = (v + 12.47393) / 16.5; vec3 x2 = v * v, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + .4298 * x2 + .1191 * v - .00232; }
vec3 agxS(vec3 v){ const mat3 I = mat3(1.19688, -.0528969, -.0529716, -.0980209, 1.1519, -.0980435, -.0990297, -.0989612, 1.15107); return I * v; }
void main(){ vec3 c = texture2D(t, u).rgb; if (ao > 0.) { float o = 0.; for (int i = 0; i < 9; i++) o += texture2D(aT, u + (vec2(i % 3, i / 3) - 1.) * ax * 1.3).r; c *= mix(1., o / 9., ao); } c += texture2D(bT, u).rgb * mix(.035, .09, nt); c = max(c * ex, 0.);
c = agx(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.14, 1.16, 1.2)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.42); c = agxS(c); c = mix(c * vec3(.965, 1., 1.035), c * vec3(1.04, 1.005, .955), smoothstep(.1, .75, l));
vec2 q = u - .5; c *= 1. - dot(q, q) * .42; c += (fract(sin(dot(gl_FragCoord.xy + tm, vec2(12.99, 78.23))) * 43758.5) - .5) * .014; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`, { t: null, bT: null, aT: null, ax: new T.Vector2(), ex: 1, nt: 0, tm: 0, ao: q > 0 ? .85 : 0 });
  }
  size(w, h) { this.rt.setSize(w, h); this.ao.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.b.forEach((b, i) => b.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); }
  pasa(m, rt) { this.m.material = m; this.gl.setRenderTarget(rt); this.gl.render(this.e, this.c); }
  render(scene, cam, ex, nt) {
    const { gl, rt, b } = this, ac = gl.autoClear, sh = gl.shadowMap.autoUpdate; gl.setRenderTarget(rt); gl.render(scene, cam); const calls = gl.info.render.calls, tris = gl.info.render.triangles; gl.shadowMap.autoUpdate = false;
    let u = this.mA.uniforms; u.dT.value = rt.depthTexture; u.pI.value.copy(cam.projectionMatrixInverse); u.pM.value.copy(cam.projectionMatrix); u.tx.value.set(1 / rt.width, 1 / rt.height); this.pasa(this.mA, this.ao);
    u = this.mB.uniforms; let s = rt; b.forEach((d, i) => { u.t.value = s.texture; u.tx.value.set(1 / s.width, 1 / s.height); u.k.value = i ? 0 : 1.6; this.pasa(this.mB, d); s = d; });
    gl.autoClear = false; u = this.mU.uniforms; for (let i = 4; i > 0; i--) { u.t.value = b[i].texture; u.tx.value.set(.5 / b[i].width, .5 / b[i].height); this.pasa(this.mU, b[i - 1]); } gl.autoClear = ac;
    u = this.mF.uniforms; u.t.value = rt.texture; u.bT.value = b[0].texture; u.aT.value = this.ao.texture; u.ax.value.set(1 / this.ao.width, 1 / this.ao.height); u.ex.value = ex; u.nt.value = nt; u.tm.value = performance.now() % 1000; this.pasa(this.mF, null); gl.shadowMap.autoUpdate = sh; this.calls = calls; this.tris = tris;
  }
}
