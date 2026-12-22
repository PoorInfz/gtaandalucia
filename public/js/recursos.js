// Carga de lo exportado desde Blender (carpeta arte/): texturas en capas, vehículos, personas y plantas.
import * as T from '../vendor/three.module.min.js';
export const SUP = ['asfalto', 'acera', 'adoquin', 'teja', 'sillar', 'enlucido', 'ladrillo', 'rasilla', 'hierba', 'tierra', 'arena', 'roca', 'madera', 'hormigon'];
const ESC = [4, 3.2, 2, 2.4, 3.2, 4, 2, 2, 2.5, 3, 4, 6, 2, 4], A = new URL('../assets/', import.meta.url).href;
export const R = { sup: SUP.map(() => new T.Vector4(.5, .5, .5, .3)), coches: {}, plantas: {}, gente: null, medidas: {} };
const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo cargar ' + n)); i.src = A + n; });
const bin = async n => { const r = await fetch(A + n); if (!r.ok) throw new Error('No se pudo cargar ' + n); return r.arrayBuffer(); };
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
function capas(n, tam, srgb) { const t = new T.DataArrayTexture(new Uint8Array(tam * tam * 4 * n), tam, tam, n); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
const lienzo = tam => { const c = document.createElement('canvas'); c.width = c.height = tam; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; };
// las filas se guardan de abajo arriba para que v crezca hacia arriba
function vuelca(t, k, d, tam) { const f = tam * 4, o = k * tam * f; for (let y = 0; y < tam; y++) t.image.data.set(d.subarray((tam - 1 - y) * f, (tam - y) * f), o + y * f); }
export function glb(buf) { // lector mínimo de GLB: nombre -> [{mat, pos, nor, uv, col, idx}]
  const dv = new DataView(buf), n = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), base = 28 + n, out = {};
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const ac = i => { if (i === undefined) return null; const a = j.accessors[i], v = j.bufferViews[a.bufferView], C = CT[a.componentType], nc = NC[a.type], off = base + (v.byteOffset || 0) + (a.byteOffset || 0); let r = new C(buf.slice(off, off + a.count * nc * C.BYTES_PER_ELEMENT)); if (a.normalized) { const m = C === Uint8Array ? 255 : C === Uint16Array ? 65535 : C === Int8Array ? 127 : 32767; r = Float32Array.from(r, q => q / m); } return { a: r, n: nc }; };
  for (const nd of j.nodes) { if (nd.mesh === undefined) continue; out[nd.name] = j.meshes[nd.mesh].primitives.map(p => ({ mat: j.materials?.[p.material] || {}, pos: ac(p.attributes.POSITION), nor: ac(p.attributes.NORMAL), uv: ac(p.attributes.TEXCOORD_0), col: ac(p.attributes.COLOR_0), idx: ac(p.indices) })); }
  return out;
}
export async function cargar(q, avance = () => {}) { // q: 0 baja, 1 media, 2 alta
  const tam = q > 1 ? 1024 : q ? 512 : 256, tf = q > 1 ? 512 : 256; let hechos = 0; const total = SUP.length * 2 + 9, uno = p => p.then(v => { avance(++hechos / total); return v; });
  const sC = capas(SUP.length, tam, true), sN = capas(SUP.length, tam), fC = capas(16, tf, true), fN = capas(16, tf), g = lienzo(tam), gf = lienzo(tf), gm = lienzo(8);
  await Promise.all([
    ...SUP.flatMap((n, k) => [uno(img(`s_${n}_c.webp`)).then(i => { g.drawImage(i, 0, 0, tam, tam); vuelca(sC, k, g.getImageData(0, 0, tam, tam).data, tam); gm.drawImage(g.canvas, 0, 0, 8, 8); const d = gm.getImageData(0, 0, 8, 8).data, m = [0, 0, 0]; for (let p = 0; p < 256; p += 4) for (let c = 0; c < 3; c++) m[c] += lin(d[p + c]) / 64; R.sup[k].set(...m, 1 / ESC[k]); }), uno(img(`s_${n}_n.webp`)).then(i => { g.drawImage(i, 0, 0, tam, tam); vuelca(sN, k, g.getImageData(0, 0, tam, tam).data, tam); })]),
    (async () => { const [c, n, m] = await Promise.all(['f_c.webp', 'f_n.webp', 'f_m.webp'].map(x => uno(img(x)))); const trozo = (i, k) => { const w = i.width / 4; gf.drawImage(i, (k % 4) * w, (3 - (k >> 2)) * w, w, w, 0, 0, tf, tf); return gf.getImageData(0, 0, tf, tf).data; };
      for (let k = 0; k < 16; k++) { const a = trozo(c, k), b = trozo(n, k), d = trozo(m, k); for (let p = 0; p < a.length; p += 4) { a[p + 3] = d[p + 2]; b[p + 3] = d[p + 1]; } vuelca(fC, k, a, tf); vuelca(fN, k, b, tf); } })(),
    ...[['v_c.webp', 'hojas'], ['v_i.webp', 'lejos']].map(([f, k]) => uno(img(f)).then(i => { const t = R[k] = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; })),
    uno(bin('coches.glb')).then(b => { R.coches = glb(b); }), uno(bin('plantas.glb')).then(b => { R.plantas = glb(b); }), uno(fetch(A + 'plantas.json').then(r => r.json())).then(j => { R.medidas = j; }),
    uno(bin('gente.bin')).then(b => { const n = new DataView(b).getUint32(0, true); R.gente = { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), buf: b, base: 4 + n }; }),
  ]);
  for (const t of [sC, sN, fC, fN]) t.needsUpdate = true; Object.assign(R, { sC, sN, fC, fN });
}
