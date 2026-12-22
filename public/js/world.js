// Mundo: geografía de Andalucía a escala, relieve, ríos, carreteras, ciudades y colisiones.
// Todo es determinista: cada cliente genera exactamente el mismo mapa.
export const KX = 3190, KZ = 4007;               // unidades (m) por grado: ~36 m de juego por km real
export const geo = (lon, lat) => [(lon + 4.6) * KX, (37.35 - lat) * KZ];
export const P = 64, SW = 6;                     // paso de manzana y semiancho de calle
export const CELL = 20, X0 = -9700, Z0 = -6120, NX = 980, NZ = 609;
export const X1 = X0 + (NX - 1) * CELL, Z1 = Z0 + (NZ - 1) * CELL;

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const h01 = (a, b) => hash(a, b, 7) / 4294967296;
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(h01(i, j), h01(i + 1, j), a), lerp(h01(i, j + 1), h01(i + 1, j + 1), a), b) * 2 - 1;
}

// ---------- Contorno ----------
const COAST = [[-7.41,37.18],[-7.1,37.19],[-6.95,37.13],[-6.8,37.08],[-6.5,36.93],[-6.37,36.8],[-6.44,36.74],[-6.37,36.63],[-6.25,36.6],[-6.18,36.53],[-6.19,36.46],[-6.1,36.28],[-6.03,36.18],[-5.8,36.08],[-5.61,35.985],[-5.44,36.05],[-5.42,36.14],[-5.39,36.18],[-5.36,36.17],[-5.355,36.1],[-5.335,36.1],[-5.32,36.18],[-5.24,36.31],[-5.1,36.43],[-4.88,36.485],[-4.63,36.5],[-4.5,36.6],[-4.4,36.695],[-4.1,36.73],[-3.88,36.725],[-3.6,36.71],[-3.4,36.69],[-3.1,36.74],[-2.85,36.7],[-2.62,36.72],[-2.46,36.81],[-2.3,36.81],[-2.19,36.72],[-2,36.87],[-1.9,36.97],[-1.82,37.15],[-1.63,37.38]];
const INLAND = [[-2,37.65],[-2.3,37.95],[-2.55,38.1],[-2.6,38.35],[-3,38.48],[-3.6,38.42],[-4.2,38.4],[-4.6,38.62],[-5.05,38.72],[-5.5,38.32],[-5.6,38.13],[-6,38.02],[-6.2,37.97],[-6.5,38.05],[-6.9,38.2],[-7,38],[-7.25,37.97],[-7.5,37.55],[-7.42,37.3]];
export const OUTLINE = [...COAST, ...INLAND].map(p => geo(...p));
const nCoast = COAST.length;                      // aristas 0..nCoast-2 son mar; la última hacia Ayamonte es río/mar
const CADIZ = [geo(-6.19, 36.45), geo(-6.255, 36.475), geo(-6.3, 36.545)];
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
// distancia con signo a la costa (>0 tierra) y distancia a la frontera interior (>0 dentro)
function outlineDist(x, z) {
  let sea = 1e9, inl = 1e9, inside = false; const n = OUTLINE.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, az] = OUTLINE[j], [bx, bz] = OUTLINE[i];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    const d = segDist(x, z, ax, az, bx, bz);
    if (j < nCoast - 1) sea = Math.min(sea, d); else inl = Math.min(inl, d);
  }
  const land = inside || inl < sea - 1;
  let s = land ? sea : -sea;
  s = Math.max(s, 60 - segDist(x, z, ...CADIZ[0], ...CADIZ[1]), 215 - segDist(x, z, ...CADIZ[1], ...CADIZ[2]) * 1.0);
  return [s, inside ? inl : land ? -inl : 1e3];
}

// ---------- Lugares ----------
// estilo: bl=pueblo blanco, se=Sevilla, ca=Cádiz, mo=costa moderna, pi=piedra, de=desierto
const C = (name, lon, lat, r, style, o = {}) => { const [x, z] = geo(lon, lat); return { name, x, z, r, style, a: 0, lm: {}, ...o }; };
export const cities = [
  C('Sevilla', -5.99, 37.39, 520, 'se', { cap: 1, river: -110, lm: { '0,0': 'giralda', '-1,2': 'torreoro', '2,3': 'plazaespana', '1,-3': 'setas', '4,0': 'estacion', '-5,1': 'iglesia', '3,-2': 'toros' } }),
  C('Málaga', -4.42, 36.72, 440, 'mo', { cap: 1, a: .15, lm: { '0,0': 'catedral', '-3,-1': 'estacion', '-1,-3': 'toros', '-4,-3': 'mercado' } }),
  C('Córdoba', -4.78, 37.88, 420, 'se', { cap: 1, lm: { '0,0': 'mezquita', '1,-3': 'estacion', '-2,-2': 'iglesia', '3,-1': 'templo' } }),
  C('Granada', -3.6, 37.18, 420, 'pi', { cap: 1, a: -.2, lm: { '0,0': 'catedral', '-3,1': 'estacion', '-2,-3': 'toros', '2,-2': 'iglesia' } }),
  C('Cádiz', -6.29, 36.53, 330, 'ca', { cap: 1, a: .62, lm: { '0,0': 'catedralcadiz', '0,2': 'estacion', '0,-2': 'mercado' } }),
  C('Huelva', -6.95, 37.26, 330, 'mo', { cap: 1, lm: { '0,0': 'catedral', '2,-1': 'estacion', '-1,2': 'colon' } }),
  C('Jaén', -3.79, 37.77, 330, 'pi', { cap: 1, a: .3, lm: { '0,0': 'catedral', '1,-2': 'estacion' } }),
  C('Almería', -2.46, 36.84, 350, 'mo', { cap: 1, a: -.1, lm: { '0,-1': 'catedral', '2,-1': 'estacion', '-1,-3': 'mercado' } }),
  C('Jerez', -6.13, 36.68, 240, 'se', { a: .2, lm: { '0,0': 'iglesia', '1,1': 'bodega', '-2,0': 'circuito' } }),
  C('Algeciras', -5.47, 36.14, 230, 'mo', { lm: { '0,0': 'iglesia', '-1,-1': 'grua' } }),
  C('Marbella', -4.88, 36.515, 230, 'mo', { a: .1, lm: { '0,-1': 'iglesia' } }),
  C('Ronda', -5.16, 36.74, 230, 'bl', { lm: { '1,0': 'toros', '-2,-1': 'iglesia' } }),
  C('Antequera', -4.56, 37.02, 200, 'bl', { a: .4, lm: { '0,0': 'iglesia' } }),
  C('Linares', -3.64, 38.09, 190, 'pi', { a: .1, lm: { '0,0': 'iglesia', '1,1': 'mina' } }),
  C('Úbeda', -3.37, 38.01, 190, 'pi', { a: -.3, lm: { '0,0': 'catedral' } }),
  C('Écija', -5.08, 37.54, 180, 'se', { a: .25, lm: { '0,0': 'iglesia', '1,0': 'iglesia', '-1,-1': 'iglesia' } }),
  C('Osuna', -5.1, 37.24, 150, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('Motril', -3.52, 36.745, 170, 'mo', { lm: { '0,-1': 'iglesia' } }),
  C('Guadix', -3.14, 37.3, 160, 'de', { a: .3, lm: { '0,0': 'catedral' } }),
  C('Baza', -2.77, 37.49, 150, 'de', { lm: { '0,0': 'iglesia' } }),
  C('Lucena', -4.49, 37.41, 170, 'bl', { a: -.2, lm: { '0,0': 'iglesia' } }),
  C('Tarifa', -5.59, 36.03, 150, 'bl', { a: .5, lm: { '0,0': 'castillo' } }),
  C('Nerja', -3.88, 36.755, 140, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('Mojácar', -1.86, 37.14, 140, 'bl', { a: .3, lm: { '-1,0': 'iglesia' } }),
  C('Carmona', -5.62, 37.48, 150, 'bl', { a: .3, lm: { '0,0': 'castillo' } }),
  C('Utrera', -5.78, 37.16, 150, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('Arcos', -5.79, 36.76, 140, 'bl', { a: .5, lm: { '0,0': 'iglesia' } }),
  C('Ayamonte', -7.35, 37.23, 140, 'ca', { lm: { '0,0': 'iglesia' } }),
  C('Aracena', -6.56, 37.89, 140, 'bl', { a: .2, lm: { '0,0': 'castillo' } }),
  C('El Rocío', -6.48, 37.12, 130, 'bl', { arena: 1, lm: { '0,0': 'rocio' } }),
  C('Sanlúcar', -6.34, 36.775, 140, 'ca', { a: -.3, lm: { '0,0': 'bodega' } }),
  C('Andújar', -4.05, 38.05, 160, 'pi', { lm: { '0,0': 'iglesia' } }),
  C('Pozoblanco', -4.85, 38.38, 150, 'pi', { a: .2, lm: { '0,0': 'iglesia' } }),
  C('Cazorla', -3, 37.91, 140, 'pi', { a: .4, lm: { '0,0': 'castillo' } }),
  C('Vélez-Málaga', -4.1, 36.79, 150, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('Loja', -4.15, 37.17, 140, 'bl', { a: -.4, lm: { '0,0': 'iglesia' } }),
  C('Tabernas', -2.39, 37.05, 120, 'de', { lm: { '0,0': 'castillo' } }),
  C('Capileira', -3.36, 36.93, 120, 'bl', { alto: 150, a: .2, lm: { '0,0': 'iglesia' } }),
  C('Cazalla', -5.76, 37.93, 130, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('Níjar', -2.21, 36.97, 120, 'bl', { lm: { '0,0': 'iglesia' } }),
  C('El Ejido', -2.83, 36.775, 170, 'mo', { lm: { '0,0': 'iglesia' } }),
];
cities.forEach((c, i) => { c.i = i; c.cos = Math.cos(c.a); c.sin = Math.sin(c.a); c.cells = new Map(); c.open = new Set(); });
export const cityBy = n => cities.find(c => c.name === n);
const S = (name, kind, ref, dx, dz, up, r) => { const c = cityBy(ref); return { name, kind, x: c.x + dx, z: c.z + dz, ref: c, up, r, boxes: [] }; };
export const sites = [
  S('La Alhambra', 'alhambra', 'Granada', 440, 360, 38, 85),
  S('Castillo de Gibralfaro', 'fuerte', 'Málaga', 520, -330, 34, 55),
  S('Castillo de Santa Catalina', 'fuerte', 'Jaén', -330, -340, 50, 55),
  S('Alcazaba de Almería', 'fuerte', 'Almería', -440, -180, 26, 55),
  S('Poblado del Oeste', 'oeste', 'Tabernas', -260, -170, 0, 70),
  S('Medina Azahara', 'ruinas', 'Córdoba', -620, -170, 14, 60),
  S('Itálica', 'anfiteatro', 'Sevilla', -420, -680, 2, 60),
  S('Dólmenes de Antequera', 'dolmen', 'Antequera', 250, -140, 0, 35),
  S('Parque eólico de Tarifa', 'eolico', 'Tarifa', -330, -330, 20, 120),
  S('Faro de Cabo de Gata', 'faro', 'Almería', 640, 210, 6, 26),
  S('Faro de Trafalgar', 'faro', 'Tarifa', -1000, -470, 6, 26),
  S('Observatorio de Sierra Nevada', 'observatorio', 'Granada', 720, 330, 210, 40),
  S('Invernaderos de El Ejido', 'invernaderos', 'El Ejido', -420, -110, 0, 130),
  S('Cortijo de la Tía Remedios', 'cortijo', 'Écija', -430, 260, 0, 40),
];

// ---------- Relieve ----------
const PEAKS = [[-3.25,37.06,34,15,330],[-2.75,37.1,30,10,130],[-2.6,37.25,38,11,190],[-5.38,36.78,22,16,150],[-5.0,36.68,22,10,150],[-4.95,36.88,16,9,110],[-4.35,36.92,34,8,100],[-3.95,36.87,18,8,140],[-2.85,38.05,16,30,210],[-2.55,37.85,18,20,170],[-3.5,37.62,16,14,130],[-3.45,37.3,14,8,60],[-4.3,37.52,20,10,90],[-6.6,38,48,14,110],[-5.8,38.08,30,14,110],[-5.2,38.1,45,14,100],[-4.3,38.28,60,16,110],[-3.4,38.38,40,12,120],[-5.55,36.3,14,24,100],[-5.343,36.135,1.6,4,95],[-3.15,36.83,24,6,90],[-2.05,37,14,8,60],[-4.8,36.62,20,7,110]];
const N = NX * NZ;
export const H = new Float32Array(N), coastD = new Float32Array(N), inD = new Float32Array(N);
const roadD = new Float32Array(N).fill(1e9), roadH = new Float32Array(N), rivD = new Float32Array(N).fill(1e9), rivW = new Float32Array(N).fill(-99);
export const mount = new Float32Array(N);
const at = (arr, x, z) => { const i = clamp((x - X0) / CELL, 0, NX - 1.001), j = clamp((z - Z0) / CELL, 0, NZ - 1.001), a = i | 0, b = j | 0, u = i - a, v = j - b, k = b * NX + a;
  return u + v <= 1 ? arr[k] + (arr[k + 1] - arr[k]) * u + (arr[k + NX] - arr[k]) * v : arr[k + NX + 1] + (arr[k + NX] - arr[k + NX + 1]) * (1 - u) + (arr[k + 1] - arr[k + NX + 1]) * (1 - v); };
const near = (arr, x, z) => arr[clamp(Math.round((z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / CELL), 0, NX - 1)];
export const coastAt = (x, z) => at(coastD, x, z), inlandAt = (x, z) => at(inD, x, z), mountAt = (x, z) => at(mount, x, z), roadDistAt = (x, z) => near(roadD, x, z), riverDistAt = (x, z) => near(rivD, x, z);

const peaks = PEAKS.map(([lo, la, rx, rz, h]) => [...geo(lo, la), rx * 36, rz * 36, h]);
function baseHeight(x, z, sd, id) {
  let m = 0; for (const p of peaks) { const a = (x - p[0]) / p[2], b = (z - p[1]) / p[3], q = a * a + b * b; if (q < 6) m = Math.max(m, p[4] * Math.exp(-q)) + Math.min(m, p[4] * Math.exp(-q)) * .25; }
  const n = noise(x / 420, z / 420) * .55 + noise(x / 170 + 9, z / 170) * .3 + noise(x / 70, z / 70 + 5) * .15;
  let h = 8 + clamp(sd / 2600, 0, 1) * 42 + n * 12 + m * (1 + n * .55);
  if (id < 0) h += Math.min(260, -id * .55) * (1 + n * .3); else if (id < 200) h += (200 - id) * .1;
  const cliff = .05 + clamp(m / 60, 0, 1) * .35;
  h = sd > 0 ? Math.min(h, .3 + sd * cliff + Math.max(0, sd - 60) * .1) : Math.max(-14, sd * .09);
  return [h, m];
}

// ---------- Carreteras y ríos ----------
const R = (a, b, ...via) => ({ a: cityBy(a), b: cityBy(b), via: via.map(v => geo(...v)) });
export const roads = [
  R('Sevilla','Carmona'), R('Carmona','Écija'), R('Écija','Córdoba'), R('Córdoba','Andújar',[-4.4,37.94]), R('Andújar','Linares'), R('Linares','Úbeda'), R('Linares','Jaén'), R('Úbeda','Cazorla'), R('Úbeda','Jaén'),
  R('Jaén','Granada',[-3.68,37.5]), R('Granada','Loja'), R('Loja','Antequera'), R('Antequera','Osuna'), R('Osuna','Sevilla',[-5.55,37.3]), R('Antequera','Málaga'), R('Antequera','Lucena'), R('Lucena','Córdoba'), R('Granada','Guadix'), R('Guadix','Baza'),
  R('Guadix','Tabernas',[-2.85,37.19]), R('Tabernas','Almería'), R('Almería','Níjar'), R('Níjar','Mojácar',[-1.98,37.05]), R('Almería','El Ejido'), R('El Ejido','Motril',[-3.1,36.77]), R('Motril','Nerja'), R('Nerja','Vélez-Málaga'), R('Vélez-Málaga','Málaga'), R('Málaga','Marbella',[-4.62,36.56]),
  R('Marbella','Algeciras',[-5.13,36.45],[-5.3,36.28]), R('Algeciras','Tarifa'), R('Tarifa','Cádiz',[-5.85,36.19],[-6.1,36.34],[-6.19,36.445],[-6.255,36.475]), R('Cádiz','Jerez',[-6.255,36.475],[-6.17,36.47],[-6.12,36.55]), R('Jerez','Sanlúcar'), R('Jerez','Arcos'), R('Arcos','Ronda'), R('Ronda','Marbella'), R('Ronda','Antequera'),
  R('Jerez','Utrera',[-5.95,36.93]), R('Utrera','Sevilla'), R('Sevilla','Huelva',[-6.45,37.35]), R('Huelva','Ayamonte'), R('Sevilla','Aracena',[-6.25,37.65]), R('Huelva','Aracena',[-6.75,37.6]), R('Sevilla','El Rocío',[-6.25,37.27]), R('El Rocío','Huelva'),
  R('Sevilla','Cazalla'), R('Cazalla','Córdoba',[-5.2,37.96]), R('Córdoba','Pozoblanco'), R('Pozoblanco','Andújar',[-4.4,38.28]), R('Granada','Motril',[-3.56,36.93]), R('Motril','Capileira'), R('Baza','Mojácar',[-2.1,37.38]), R('Jaén','Lucena'), R('Vélez-Málaga','Loja'),
];
function curve(pts, step, wig, seed) {
  const o = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], len = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.ceil(len / step);
    for (let k = 0; k < m; k++) { const t = k / m, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); }
  }
  o.push(pts[n - 1].slice());
  if (wig) { const L = o.length; const src = o.map(p => p.slice()); for (let i = 1; i < L - 1; i++) { const dx = src[i + 1][0] - src[i - 1][0], dz = src[i + 1][1] - src[i - 1][1], l = Math.hypot(dx, dz) || 1, e = Math.sin(Math.PI * i / L), w = (noise(i * step / 420 + seed * 17, seed) * wig + noise(i * step / 150, seed + 3) * wig * .22) * e; o[i][0] += -dz / l * w; o[i][1] += dx / l * w; } }
  // remuestreo uniforme
  const q = [o[0]]; let acc = 0; for (let i = 1; i < o.length; i++) { acc += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]); if (acc >= step) { q.push(o[i]); acc = 0; } } q.push(o[o.length - 1]); return q;
}
export const rivers = [
  { name: 'Guadalquivir', hw: 20, deep: 5, pts: [geo(-3.05,38.0), geo(-3.5,37.94), [cityBy('Andújar').x, cityBy('Andújar').z + 230], geo(-4.45,37.93), [cityBy('Córdoba').x + 500, cityBy('Córdoba').z + 175], [cityBy('Córdoba').x - 500, cityBy('Córdoba').z + 175], geo(-5.15,37.69), geo(-5.6,37.6), [cityBy('Sevilla').x - 130, cityBy('Sevilla').z - 640], [cityBy('Sevilla').x - 130, cityBy('Sevilla').z + 640], geo(-6.1,37.05), geo(-6.27,36.88), geo(-6.38,36.81)] },
  { name: 'Guadalevín', hw: 9, deep: 34, pts: [geo(-5.12,36.815), [cityBy('Ronda').x - 30, cityBy('Ronda').z - 200], [cityBy('Ronda').x - 30, cityBy('Ronda').z + 200], geo(-5.2,36.67)] },
];
export const bridges = []; const bhash = new Map();
const bk = (x, z) => Math.floor(x / P) * 4096 + Math.floor(z / P);
function addBridge(b) { bridges.push(b); const L = Math.hypot(b.bx - b.ax, b.bz - b.az), n = Math.ceil(L / 16), s = new Set(); for (let i = 0; i <= n; i++) for (const ox of [-b.hw, b.hw]) for (const oz of [-b.hw, b.hw]) s.add(bk(lerp(b.ax, b.bx, i / n) + ox, lerp(b.az, b.bz, i / n) + oz)); for (const k of s) (bhash.get(k) || bhash.set(k, []).get(k)).push(b); }
export function bridgeAt(x, z) {
  const l = bhash.get(bk(x, z)); if (!l) return -1e9; let best = -1e9;
  for (const b of l) { const dx = b.bx - b.ax, dz = b.bz - b.az, L2 = dx * dx + dz * dz, t = ((x - b.ax) * dx + (z - b.az) * dz) / L2; if (t < -.06 || t > 1.06) continue; if (Math.abs((x - b.ax) * dz - (z - b.az) * dx) / Math.sqrt(L2) <= b.hw) best = Math.max(best, lerp(b.ay, b.by, clamp(t, 0, 1))); }
  return best;
}
const stamp = (x, z, rad, f) => { const i0 = Math.max(0, Math.ceil((x - rad - X0) / CELL)), i1 = Math.min(NX - 1, Math.floor((x + rad - X0) / CELL)), j0 = Math.max(0, Math.ceil((z - rad - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((z + rad - Z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CELL - x, Z0 + j * CELL - z); if (d < rad) f(j * NX + i, d); } };

// ---------- Ciudades: consultas ----------
export const toLocal = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.cos - dz * c.sin, dx * c.sin + dz * c.cos]; };
export const toWorld = (c, lx, lz) => [c.x + lx * c.cos + lz * c.sin, c.z - lx * c.sin + lz * c.cos];
const ck = (i, j) => i + ',' + j;
export const cellOn = (c, i, j) => c.cells.has(ck(i, j));
// dir 0: tramo (i,j)->(i+1,j) a lo largo de x; dir 1: (i,j)->(i,j+1) a lo largo de z
export const streetOpen = (c, i, j, d) => d ? cellOn(c, i, j) || cellOn(c, i - 1, j) || c.open.has(ck(i, j) + '|1') : cellOn(c, i, j) || cellOn(c, i, j - 1) || c.open.has(ck(i, j) + '|0');
export function cityAt(x, z, m = 60) { for (const c of cities) { const dx = x - c.x, dz = z - c.z, r = c.r * 1.2 + m; if (dx * dx + dz * dz < r * r) return c; } return null; }
export function nearestCity(x, z) { let b, d = 1e9; for (const c of cities) { const q = Math.hypot(x - c.x, z - c.z) - c.r; if (q < d) d = q, b = c; } return b; }
function tileState(c, x, z) { // 0 fuera, 1 calle, 2 acera/manzana
  const [lx, lz] = toLocal(c, x, z), i = Math.floor(lx / P), j = Math.floor(lz / P), u = lx - i * P, v = lz - j * P;
  if (cellOn(c, i, j)) return u > SW && u < P - SW && v > SW && v < P - SW ? 2 : 1;
  const a = u < SW ? -1 : u > P - SW ? 1 : 0, b = v < SW ? -1 : v > P - SW ? 1 : 0;
  return a && cellOn(c, i + a, j) || b && cellOn(c, i, j + b) || a && b && cellOn(c, i + a, j + b) ? 1 : 0;
}
export function ground(x, z) {
  const c = cityAt(x, z, 30); if (c) { const t = tileState(c, x, z); if (t) return c.h + (t - 1) * .15; }
  return Math.max(at(H, x, z), bridgeAt(x, z));
}
export const onStreet = (x, z) => { const c = cityAt(x, z, 30); return !!c && tileState(c, x, z) === 1; };
// altura visible del pavimento sobre el suelo físico: calzada, acera o carretera
export function alza(x, z) { const c = cityAt(x, z, 30); if (c && tileState(c, x, z)) { const [a, b] = toLocal(c, x, z), k = v => Math.abs(v - Math.round(v / P) * P); return !c.arena && k(a) > SW && k(b) > SW ? .02 : .04; } const d = roadDistAt(x, z); return d < 6.2 ? .18 : 0; }
export const inTile = (x, z) => { const c = cityAt(x, z, 30); return c ? tileState(c, x, z) : 0; };
export function waterAt(x, z) { const k = clamp(Math.round((z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / CELL), 0, NX - 1); return Math.max(0, rivW[k]); }
export const terrainH = (x, z) => at(H, x, z);

// ---------- Generación ----------
export function generate() {
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, k = j * NX + i, [s, d] = outlineDist(x, z); coastD[k] = s; inD[k] = d; const [h, m] = baseHeight(x, z, s, d); H[k] = h; mount[k] = m; }
  for (const c of cities) { let s = 0; for (let i = 0; i < 9; i++) s += at(H, c.x + (i % 3 - 1) * c.r * .4, c.z + ((i / 3 | 0) - 1) * c.r * .4); c.h = c.alto || Math.max(5, Math.min(s / 9, 110)); if (at(coastD, c.x, c.z) < 420) c.h = 5; }
  const flat = (x, z, r, h, f) => stamp(x, z, r + f, (k, d) => { const w = 1 - smooth(r, r + f, d), sea = smooth(4, 40, coastD[k]); H[k] = lerp(H[k], h, w * sea); });
  for (const c of cities) flat(c.x, c.z, c.r * 1.15 + 40, c.h - .5, 60 + c.h * 1.2);
  // trazado en planta de las carreteras; los emplazamientos se apartan de ellas
  roads.forEach((r, n) => { r.pts = curve([[r.a.x, r.a.z], ...r.via, [r.b.x, r.b.z]], 6, r.via.length > 2 ? 14 : 75, n + 1); });
  for (const s of sites) for (let it = 0; it < 80; it++) {
    let mx = 0, mz = 0, b = null, bd = s.r + 38; for (const r of roads) for (let i = 0; i < r.pts.length; i += 2) { const d = Math.hypot(r.pts[i][0] - s.x, r.pts[i][1] - s.z); if (d < bd) bd = d, b = r.pts[i]; }
    if (b) { const l = bd || 1; mx += (s.x - b[0]) / l; mz += (s.z - b[1]) / l; }
    for (const c of cities) { const d = Math.hypot(s.x - c.x, s.z - c.z); if (d < c.r * 1.1 + s.r + 25) { mx += (s.x - c.x) / d; mz += (s.z - c.z) / d; } }
    if (at(coastD, s.x, s.z) < s.r * .8 + 26) { const gx = at(coastD, s.x + 40, s.z) - at(coastD, s.x - 40, s.z), gz = at(coastD, s.x, s.z + 40) - at(coastD, s.x, s.z - 40), l = Math.hypot(gx, gz) || 1; mx += gx / l; mz += gz / l; }
    if (!mx && !mz) break; s.x += mx * 8; s.z += mz * 8;
  }
  for (const s of sites) { s.h = s.kind === 'observatorio' ? Math.max(200, at(H, s.x, s.z)) : Math.max(4, (s.up ? Math.max(s.ref.h, 5) : at(H, s.x, s.z)) + s.up); flat(s.x, s.z, s.r, s.h, 40 + s.up * 1.7); }
  // perfiles de carretera
  roads.forEach((r, n) => {
    const pin = r.pts.map(p => { for (const c of [r.a, r.b]) if (Math.hypot(p[0] - c.x, p[1] - c.z) < c.r * 1.15 + 45) return c.h; return 0; });
    let y = r.pts.map((p, i) => pin[i] || Math.max(3.2, at(H, p[0], p[1])));
    const L = y.length; for (let it = 0; it < 260; it++) { const q = y.slice(); for (let i = 1; i < L - 1; i++) y[i] = pin[i] || (q[Math.max(0, i - 4)] + q[i - 1] + q[i] + q[i + 1] + q[Math.min(L - 1, i + 4)]) / 5; }
    r.y = y;
  });
  for (const r of roads) r.pts.forEach((p, i) => stamp(p[0], p[1], 100, (k, d) => { if (d < roadD[k]) roadD[k] = d, roadH[k] = r.y[i]; }));
  const inCityFlat = (x, z) => cities.some(c => Math.hypot(x - c.x, z - c.z) < c.r * 1.15 + 40);
  for (let k = 0; k < N; k++) if (roadD[k] < 100) { const x = X0 + k % NX * CELL, z = Z0 + (k / NX | 0) * CELL; if (!inCityFlat(x, z)) H[k] = lerp(roadH[k] - .1, H[k], smooth(24, 98, roadD[k])); }
  for (const s of sites) stamp(s.x, s.z, s.r + 30, (k, d) => { const w = (1 - smooth(s.r, s.r + 30, d)) * smooth(26, 50, roadD[k]) * smooth(4, 26, coastD[k]); H[k] = lerp(H[k], s.h, w); });
  // ríos
  for (const v of rivers) {
    v.line = curve(v.pts, 8, 0, 0); let lv = 1e9; v.w = v.line.map((p, i) => lv = Math.max(.1, Math.min(lv, at(H, p[0], p[1]) - v.deep)));
    const rad = v.hw + 26; v.line.forEach((p, i) => stamp(p[0], p[1], rad, (k, d) => { if (d < rivD[k]) rivD[k] = d, rivW[k] = v.w[i]; }));
  }
  for (let k = 0; k < N; k++) if (rivD[k] < 60) { const hw = rivW[k] > 5 && rivD[k] < 36 ? 14 : 18, b = rivW[k] - 3; H[k] = lerp(Math.min(H[k], b), H[k], smooth(hw, hw + 26, rivD[k])); }
  // manzanas
  for (const c of cities) {
    const n = Math.ceil(c.r * 1.2 / P);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const lx = (i + .5) * P, lz = (j + .5) * P, d = Math.hypot(lx, lz), [x, z] = toWorld(c, lx, lz);
      const a = Math.atan2(lz, lx), rr = c.r * (.93 + .16 * noise(Math.cos(a) * 1.6 + c.i * 7, Math.sin(a) * 1.6));
      if (d > rr || at(coastD, x, z) < 52) continue;
      if (rivD[clamp(Math.round((z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / CELL), 0, NX - 1)] < 46) continue;
      c.cells.set(ck(i, j), { i, j, f: d / c.r });
    }
    // conserva sólo manzanas conectadas a otra
    for (const [k, q] of [...c.cells]) if (![[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => cellOn(c, q.i + a, q.j + b))) c.cells.delete(k);
    for (const d of [0, 1]) for (let l = -n; l <= n; l += 1) { let last = null; for (let s = -n - 1; s <= n + 1; s++) { const on = d ? cellOn(c, l, s) || cellOn(c, l - 1, s) : cellOn(c, s, l) || cellOn(c, s, l - 1); if (!on) continue; if (last !== null && s - last > 1 && s - last <= 4 && l % 2 === 0) {
      const A = (last + 1) * P, B = s * P, [mx, mz] = d ? toWorld(c, l * P, (A + B) / 2) : toWorld(c, (A + B) / 2, l * P);
      if (near(rivD, mx, mz) < 46) { const [ax, az] = d ? toWorld(c, l * P, A) : toWorld(c, A, l * P), [bx, bz] = d ? toWorld(c, l * P, B) : toWorld(c, B, l * P); addBridge({ ax, az, bx, bz, ay: c.h, by: c.h, hw: SW + .5, city: c }); for (let q = last + 1; q < s; q++) c.open.add(d ? ck(l, q) + '|1' : ck(q, l) + '|0'); }
    } last = s; } }
  }
  // recorta carreteras en el borde urbano y crea puentes
  for (const r of roads) {
    let i0 = 0, i1 = r.pts.length - 1;
    r.pts.forEach((p, i) => { if (Math.hypot(p[0] - r.a.x, p[1] - r.a.z) < r.a.r * 1.3 && tileState(r.a, ...p)) i0 = i; });
    for (let i = r.pts.length - 1; i > i0; i--) if (Math.hypot(r.pts[i][0] - r.b.x, r.pts[i][1] - r.b.z) < r.b.r * 1.3 && tileState(r.b, ...r.pts[i])) i1 = i;
    r.pts = r.pts.slice(i0, i1 + 1); r.y = r.y.slice(i0, i1 + 1); const L = r.pts.length, ya = r.a.h, yb = r.b.h;
    for (let i = 0; i < Math.min(10, L); i++) { r.y[i] = lerp(ya, r.y[i], i / 10); r.y[L - 1 - i] = lerp(yb, r.y[L - 1 - i], i / 10); }
    r.len = L * 6; r.y = r.y.map((y, i) => Math.max(y, at(H, ...r.pts[i])));
    r.pts.forEach((p, i) => { const h = at(H, ...p); if (near(rivD, ...p) >= 60 && Math.abs(r.y[i] - h) > .6) r.y[i] = h + .1; }); // cruces: manda el terreno
    let s = -1; for (let i = 0; i < L; i++) { const w = near(rivD, ...r.pts[i]) < 46; if (w && s < 0) s = i; if ((!w || i === L - 1) && s >= 0) { const e = Math.min(L - 1, i + 1); s = Math.max(0, s - 1); for (let q = s; q < e; q++) addBridge({ ax: r.pts[q][0], az: r.pts[q][1], bx: r.pts[q + 1][0], bz: r.pts[q + 1][1], ay: r.y[q], by: r.y[q + 1], hw: 7, road: 1 }); s = -1; } }
  }
}

// ---------- Trazado de manzanas ----------
const PAL = {
  bl: ['#fbfaf4', '#f6f3ea', '#ffffff', '#f3efe2', '#faf6ea'], se: ['#fbf8ee', '#f3d3a0', '#ebc078', '#f7f1e1', '#fffdf6', '#e0a27c', '#f6e3bd', '#cf7560'],
  ca: ['#f8f3e4', '#f3d9b0', '#cfe3e2', '#f2c8b4', '#f7e9a9', '#dfe9cf', '#ffffff'], mo: ['#f4efe5', '#e9d9c0', '#f8e4cf', '#dfe5e6', '#f2f2ee', '#e6c9ad'],
  pi: ['#e8d6b0', '#dcc394', '#f3ead6', '#cfb486', '#f0e2c4', '#e9c9a0'], de: ['#ead2a8', '#f5efe0', '#dcb98a', '#f7f3e8'],
};
export const palette = s => PAL[s];
export function layout(c, i, j) {
  const cell = c.cells.get(ck(i, j)); if (!cell) return null; if (cell.lay) return cell.lay;
  const r = rng(hash(i, j, c.i + 1)), pal = PAL[c.style], x0 = i * P, z0 = j * P, B = [], T = [], cx = x0 + P / 2, cz = z0 + P / 2, pick = a => a[r() * a.length | 0];
  const L = cell.lay = { boxes: B, trees: T, kind: 'casco', lm: c.lm[ck(i, j)], cx, cz }, m = 9.5, w = P - 2 * m, big = c.r > 300;
  const box = (x, z, W, D, h, o = {}) => B.push({ x, z, w: W, d: D, h, c: o.c || pick(pal), roof: o.roof ?? (r() < .55 ? 1 : 0), win: o.win ?? 1, s: r() * 1000 | 0 });
  const farola = [x0 + 7.4, z0 + 7.4]; L.lamp = farola;
  if (L.lm) { L.kind = 'lm'; return L; }
  const q = r();
  if (q < .075 && cell.f < .85) { L.kind = 'plaza'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .39; T.push([cx + Math.cos(a) * 17, cz + Math.sin(a) * 17, c.style === 'mo' || c.style === 'ca' ? 'palma' : 'naranjo']); } B.push({ x: cx, z: cz, w: 6, d: 6, h: 1, c: '#d8cdb6', roof: 9, win: 0, s: 0 }); return L; }
  if (q < .12 && big) { L.kind = 'parque'; for (let k = 0; k < 16; k++) T.push([x0 + m + r() * w, z0 + m + r() * w, r() < .3 ? 'palma' : r() < .5 ? 'cipres' : 'pino']); return L; }
  if (cell.f > .62 && big && r() < .72) {
    L.kind = 'moderno'; const n = r() < .5 ? 2 : 3, hor = r() < .5;
    for (let k = 0; k < n; k++) { const t = (k + .5) / n * w, h = (4 + r() * (c.style === 'mo' ? 9 : 5) | 0) * 3.1 + 1, W = w * (.8 + r() * .2), D = Math.min(13, w / n - 5); hor ? box(cx, z0 + m + t, W, D, h, { roof: 0 }) : box(x0 + m + t, cz, D, W, h, { roof: 0 }); }
    for (let k = 0; k < 6; k++) { const s = m + r() * w, t = (k % n) / n * w + m; T.push(hor ? [x0 + s, z0 + t, 'pino'] : [x0 + t, z0 + s, 'pino']); }
    return L;
  }
  if (cell.f > .85 && r() < .3) { L.kind = 'nave'; box(cx, z0 + 21, w, 20, 8, { c: pick(['#c9ccc8', '#b7c4c9', '#d5c7ae']), roof: 1, win: 0 }); box(cx, z0 + 45, w * .8, 14, 6, { c: pick(['#d7d7d0', '#c4b8a0']), roof: 1, win: 0 }); return L; }
  // casco: manzana cerrada con patio
  const D = 12, maxF = c.r < 200 ? 2 : c.style === 'mo' ? 4 : 3, hh = () => (2 + r() * maxF | 0) * 3.1 + .6;
  for (const zz of [z0 + m + D / 2, z0 + P - m - D / 2]) { let u = 0; while (u < w - .1) { let W = 8 + r() * 7; if (w - u - W < 8) W = w - u; box(x0 + m + u + W / 2, zz, W, D, hh()); u += W; } }
  for (const xx of [x0 + m + D / 2, x0 + P - m - D / 2]) { const W = (w - 2 * D) / 2; for (let k = 0; k < 2; k++) if (r() > .1) box(xx, z0 + m + D + W * (k + .5), D, W, hh()); }
  T.push([cx, cz, r() < .5 ? 'naranjo' : 'cipres']);
  if (r() < .75) for (let k = 0; k < 4; k++) T.push([x0 + 14 + k * 12, z0 + 7.6, c.style === 'mo' ? 'palma' : 'naranjo']);
  return L;
}
export const lmBoxes = {}; // kind -> cajas de colisión relativas al centro; las rellena landmarks.js
export function boxesAt(c, i, j) { const L = layout(c, i, j); if (!L) return null; return L.all || (L.all = L.lm ? (lmBoxes[L.lm] || []).map(b => ({ ...b, x: b.x + L.cx, z: b.z + L.cz })) : L.boxes); }

// Empuja un círculo fuera de los edificios. Devuelve normal o null.
function pushBox(lx, lz, r, b) {
  const dx = lx - b.x, dz = lz - b.z, px = b.w / 2 + r - Math.abs(dx), pz = b.d / 2 + r - Math.abs(dz);
  if (px <= 0 || pz <= 0) return null;
  return px < pz ? [Math.sign(dx) || 1, 0, px] : [0, Math.sign(dz) || 1, pz];
}
export function collide(x, z, r, y = 0) {
  const c = cityAt(x, z, 10);
  if (c) { const [lx, lz] = toLocal(c, x, z), l = boxesAt(c, Math.floor(lx / P), Math.floor(lz / P)); if (l) for (const b of l) { if (y > c.h + (b.y || 0) + b.h - .3 || b.y && y + 1.8 < c.h + b.y) continue; const p = pushBox(lx, lz, r, b); if (p) { const nx = p[0] * c.cos + p[1] * c.sin, nz = -p[0] * c.sin + p[1] * c.cos; return { x: x + nx * p[2], z: z + nz * p[2], nx, nz }; } } }
  for (const s of sites) if (Math.abs(x - s.x) < s.r + 20 && Math.abs(z - s.z) < s.r + 20) for (const b of lmBoxes[s.kind] || []) { if (y > s.h + (b.y || 0) + b.h - .3 || b.y && y + 1.8 < s.h + b.y) continue; const p = pushBox(x - s.x, z - s.z, r, b); if (p) return { x: x + p[0] * p[2], z: z + p[1] * p[2], nx: p[0], nz: p[1] }; }
  return null;
}
export const solid = (x, y, z) => y < ground(x, z) || !!collide(x, z, .05, y);
export function rayFree(ax, ay, az, bx, by, bz, step = 1.2) { const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(d / step); for (let i = 1; i < n; i++) { const t = i / n; if (solid(lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t))) return t; } return 1; }

// ---------- Puntos útiles ----------
export function streetPoint(c, i, j) { // esquina de calle abierta más cercana a (i,j)
  let best, bd = 1e9; for (const q of c.cells.values()) { const d = Math.hypot(q.i - i, q.j - j); if (d < bd) bd = d, best = q; }
  const [x, z] = toWorld(c, (best.i + .5) * P, best.j * P + 3); return { x, z, c };
}
// Ruta GPS por el grafo de carreteras
export function route(x, z, tx, tz) {
  const A = nearestCity(x, z), B = nearestCity(tx, tz), dist = new Map([[A, 0]]), prev = new Map(), open = new Set([A]);
  while (open.size) { let u = null; for (const c of open) if (!u || dist.get(c) < dist.get(u)) u = c; open.delete(u); if (u === B) break; for (const r of roads) { const v = r.a === u ? r.b : r.b === u ? r.a : null; if (!v) continue; const d = dist.get(u) + r.len + v.r; if (d < (dist.get(v) ?? 1e12)) dist.set(v, d), prev.set(v, [u, r]), open.add(v); } }
  let pts = []; for (let c = B; c !== A && prev.has(c);) { const [u, r] = prev.get(c); const l = r.pts.filter((_, i) => i % 4 === 0); pts = (r.a === u ? l : l.slice().reverse()).concat(pts); c = u; }
  // empieza y termina en el punto de la ruta más cercano
  const cut = (px, pz) => { let b = 0, d = 1e12; pts.forEach((p, i) => { const q = (p[0] - px) ** 2 + (p[1] - pz) ** 2; if (q < d) d = q, b = i; }); return [b, Math.sqrt(d)]; };
  const direct = Math.hypot(tx - x, tz - z); if (pts.length) { const [i, d] = cut(x, z); if (d < direct) pts = pts.slice(i); const [k, e] = cut(tx, tz); if (e < direct) pts = pts.slice(0, k + 1); if (d > direct && e > direct) pts = []; }
  return [[x, z], ...pts, [tx, tz]];
}
