"""Personas: volúmenes implícitos -> malla -> Blender (suavizado, reducción, normales) -> binario con pesos."""
import sys, json, struct; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *
import numpy as np
from skimage.measure import marching_cubes
limpia(); V = lambda *a: np.array(a, np.float32)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def caps(p, a, b, r0, r1=None):
    r1 = r0 if r1 is None else r1; a, b = V(*a), V(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)
def eli(p, c, r): r = V(*r); q = (p - V(*c)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * r.min() * np.where(k < 1, 1, 1) if False else k * (k - 1) / np.maximum(np.linalg.norm(q / r, axis=-1), 1e-6)
def cajar(p, c, b, r): q = np.abs(p - V(*c)) - V(*b) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def onda(p, f, s=0): return np.sin(p[..., 0] * f + s) * np.sin(p[..., 1] * f * 1.3 + s * 2) * np.sin(p[..., 2] * f * .9 + s * 3)
def une(k, *d):
    r = d[0]
    for q in d[1:]: r = smin(r, q, k)
    return r
def malla_sdf(f, lo, hi, h, tris, it=2):
    ax = [np.arange(lo[i], hi[i] + h, h, dtype=np.float32) for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g); v, t, _, _ = marching_cubes(d, 0, spacing=(h,) * 3); v = v + np.array(lo); o = malla('p', v.tolist(), t[:, ::-1].tolist(), suave=True)
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = it
    if len(t) > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(t)
    e = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(e)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); no = np.empty(n * 3, np.float32); me.vertex_normals.foreach_get('vector', no); ix = np.empty(len(me.polygons) * 3, np.int32); me.loops.foreach_get('vertex_index', ix); return co.reshape(-1, 3), no.reshape(-1, 3), ix.reshape(-1, 3)
# articulaciones (y hacia delante negativo)
J = dict(cad=(0, 0, .96), esp=(0, 0, 1.08), pec=(0, 0, 1.26), cue=(0, .005, 1.5), hom=(.185, .012, 1.425), cod=(.245, .02, 1.14), mun=(.275, -.012, .885), ing=(.092, 0, .92), rod=(.1, -.005, .5), tob=(.103, .012, .085), pun=(.108, -.13, .03))
sx = lambda p, s: tuple([p[0] * s, p[1], p[2]])
BON = [('cad', -1, J['cad'], J['esp']), ('esp', 0, J['esp'], J['pec']), ('pec', 1, J['pec'], (0, 0, 1.46)), ('cab', 2, J['cue'], (0, 0, 1.75))]
for s, n in ((1, 'I'), (-1, 'D')): BON += [('bra' + n, 2, sx(J['hom'], s), sx(J['cod'], s)), ('ant' + n, len(BON), sx(J['cod'], s), sx(J['mun'], s)), ('man' + n, len(BON) + 1, sx(J['mun'], s), sx((.283, -.03, .79), s))]
for s, n in ((1, 'I'), (-1, 'D')): BON += [('mus' + n, 0, sx(J['ing'], s), sx(J['rod'], s)), ('esp' + n, len(BON), sx(J['rod'], s), sx(J['tob'], s)), ('pie' + n, len(BON) + 1, sx(J['tob'], s), sx(J['pun'], s))]
ID = {b[0]: i for i, b in enumerate(BON)}; LAT = lambda s: ['braI', 'antI', 'manI', 'musI', 'espI', 'pieI'] if s > 0 else ['braD', 'antD', 'manD', 'musD', 'espD', 'pieD']
def pesos(co, perm, k=.022):
    d = np.full((len(co), len(BON)), 1e3, np.float32)
    for n in perm: i = ID[n]; d[:, i] = np.maximum(caps(co, BON[i][2], BON[i][3], 0), 0); 
    for n in perm:
        if n[-1] in 'ID' and n not in ('cad',): i = ID[n]; bad = co[:, 0] * (1 if n[-1] == 'I' else -1) < -.02; d[bad, i] = 1e3
        if n[:3] in ('bra', 'ant', 'man') and 'pec' in perm: d[(co[:, 2] < 1.37) & (np.abs(co[:, 0]) < np.minimum(.119 + (1.425 - co[:, 2]) * .21, .205)), i] = 1e3
    w = np.exp(-(d - d.min(1, keepdims=True)) / k); o = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, o, 1); return o.astype(np.uint8), (q / q.sum(1, keepdims=True))
class P:
    def __init__(s): s.p = []
    def add(s, m, tinte, col, perm, k=.022):  # tinte: 0 piel 1 camisa 2 pantalón 3 pelo 4 zapato 5 color propio
        co, no, ix = m; c = np.tile(np.array(lin(col), np.float32), (len(co), 1)) if isinstance(col, str) else col; t = np.full(len(co), tinte, np.uint8) if np.isscalar(tinte) else tinte; w = pesos(co, perm, k); s.p.append((co, no, ix, c, t, *w)); return s
def cabeza(p, fem, gordo=0):
    X = np.abs(p[..., 0]); q = np.stack([X, p[..., 1], p[..., 2]], -1); j = .9 if fem else 1.0; d = une(.035, eli(p, (0, .016, 1.69), (.076, .097, .088)), eli(p, (0, -.03, 1.628), (.057 * j, .062, .074)), eli(p, (0, -.055, 1.572), (.027 * j, .03, .024))); d = smin(d, eli(q, (.043, -.05, 1.643), (.024, .026, .02)), .02); d = smin(d, eli(q, (.052 * j, -.0, 1.592), (.018, .035, .022)), .025); d = smin(d, caps(q, (.012, -.083, 1.692), (.045, -.07, 1.694), .009 if fem else .012), .016)
    d = -smin(-d, eli(q, (.0305, -.1, 1.672), (.017, .02, .0125)), .012); d = smin(d, eli(q, (.0305, -.0725, 1.6735), (.0175, .0165, .0135)), .006); lid = np.maximum(eli(q, (.0305, -.0915, 1.6715), (.0135, .012, .0062)), -.0); d = np.maximum(d, -lid)
    d = smin(d, caps(p, (0, -.084, 1.684), (0, -.106, 1.642), .0065, .0098), .009); d = smin(d, eli(q, (.0105, -.096, 1.637), (.0078, .011, .0068)), .006); d = np.maximum(d, -eli(q, (.0062, -.103, 1.6295), (.0032, .005, .004)))
    bo = p[..., 1] + X * X * 14; r = np.stack([X, bo, p[..., 2]], -1); d = smin(d, caps(r, (0, -.0885, 1.6045), (.021, -.088, 1.6015), .0062 + .001 * fem, .003), .006); d = smin(d, caps(r, (0, -.0875, 1.5935), (.018, -.087, 1.5975), .0072 + .001 * fem, .003), .006); d = np.maximum(d, -caps(r, (0, -.099, 1.5995), (.021, -.095, 1.5992), .0016))
    e = np.maximum(eli(q, (.079, .012, 1.657), (.0095, .021, .031)), -eli(q, (.0885, .006, 1.66), (.0065, .012, .019))); d = smin(d, e, .006); return smin(d, une(.02, caps(p, (0, .012, 1.44), (0, .012, 1.61), .052 if fem else .06), caps(q, (.02, -.045, 1.6), (.03, .02, 1.45), .012)), .03)
def pinta_cara(co, fem, labio='#9c4a42', barba=0):
    X = np.abs(co[:, 0]); c = np.ones((len(co), 3), np.float32); t = np.zeros(len(co), np.uint8); f = lambda a, r: np.clip(1 - np.linalg.norm((np.stack([X, co[:, 1], co[:, 2]], 1) - V(*a)) / V(*r), axis=1), 0, 1)[:, None]
    c *= 1 - f((.045, -.06, 1.632), (.035, .04, .03)) * V(.02, .16, .16); c *= 1 - f((0, -.11, 1.638), (.02, .03, .02)) * V(0, .14, .14); lb = np.clip(f((0, -.093, 1.599), (.027, .022, .0125)) * 3.2, 0, 1); c = c * (1 - lb) + lb * V(*(V(.95, .7, .66) if not fem else V(.9, .42, .4))); c *= 1 - f((.0305, -.085, 1.679), (.022, .02, .016)) * V(.2, .28, .28) * (1.6 if fem else 1)
    if barba: b = np.clip(f((0, -.05, 1.575), (.075, .085, .055)) * 2.4, 0, 1) * (1 - lb); c = c * (1 - b * barba) + b * barba * V(.22, .16, .12)
    return c, t
def ojos(P_):
    for s in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=.0148, location=(.0305 * s, -.0735, 1.6725), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True); me = o.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -.076], context='VERTS'); bm.to_mesh(me); co = np.array([v.co for v in bm.verts], np.float32); no = np.array([v.normal for v in bm.verts], np.float32); ix = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); r = np.hypot(co[:, 0] - .0305 * s, co[:, 2] - 1.6722); c = np.where(r[:, None] < .0034, V(.01, .01, .01), np.where(r[:, None] < .0068, V(.09, .045, .02), V(.5, .47, .44))).astype(np.float32); P_.add((co, no, ix), 5, c, ['cab'])
def cejas(P_, fem): P_.add(malla_sdf(lambda p: caps(np.stack([np.abs(p[..., 0]), p[..., 1] + p[..., 0] ** 2 * 7, p[..., 2]], -1), (.0155, -.0955, 1.6945), (.046, -.0925, 1.6945 + .002 * fem), .0034 if fem else .0046, .0018), (-.06, -.12, 1.67), (.06, -.05, 1.72), .002, 260, 1), 3, '#ffffff', ['cab'])
def pelo(P_, tipo):
    def f(p):
        X = np.abs(p[..., 0]); q = np.stack([X, p[..., 1], p[..., 2]], -1); mech = .004 * np.sin(p[..., 0] * 260 + np.sin(p[..., 2] * 60) * 2) * np.sin(p[..., 1] * 190); g = .012 if tipo != 'corto' else .006; d = eli(p, (0, .02, 1.695), (.079 + g, .1 + g, .092 + g)) + mech
        lin_ = 1.712 + .012 * np.sin(p[..., 0] * 30 + 1) if tipo != 'rapado' else 1.735; cara = np.maximum(p[..., 1] + .03 + .0 * X, lin_ - p[..., 2]) * -1; corte = np.maximum(-(p[..., 1] + .045 - np.clip(p[..., 2] - lin_, 0, .05) * 4), (p[..., 2] - lin_)); d = np.maximum(d, np.minimum(-(p[..., 1] + .028), 1) * 0 + np.where(p[..., 1] < -.02, lin_ - p[..., 2], np.where(p[..., 1] < .03, 1.655 - p[..., 2], 1.585 - p[..., 2])) * .7)
        if tipo == 'largo': d = smin(d, une(.03, caps(q, (.07, .03, 1.7), (.082, .035, 1.5), .03, .022), eli(p, (0, .075, 1.55), (.085, .035, .15))) + mech, .02)
        if tipo == 'mono': d = smin(d, eli(p, (0, .125, 1.69), (.045, .038, .042)) + mech, .01)
        if tipo == 'tupe': d = smin(d, eli(p, (.01, -.05, 1.765), (.06, .055, .026)) + mech * 1.6, .02)
        return d
    P_.add(malla_sdf(f, (-.13, -.13, 1.36), (.13, .19, 1.82), .0045, 2600, 1), 3, '#ffffff', ['cab', 'pec'] if tipo == 'largo' else ['cab'])
def torso(p, fem, h):  # volumen vestido, h = holgura
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); w = .9 if fem else 1
    d = une(.07, eli(p, (0, .0, 1.33), (.158 * w + h, .1 + h, .15)), eli(p, (0, .005, 1.12), (.128 * w + h, .092 + h, .16)), eli(p, (0, .008, .97), (.15 * (1.06 if fem else 1) + h, .102 + h, .11)), caps(q, (.03, .015, 1.455), (.165 * w, .014, 1.425), .05 + h, .056 + h))
    if fem: d = smin(d, eli(q, (.066, -.075, 1.305), (.058, .05, .056)), .03)
    else: d = smin(d, eli(q, (.07, -.06, 1.34), (.08, .045, .062)), .035)
    return d
ESC = lambda q, h, w=1.: caps(q, (.17 * w, .013, 1.425), J['cod'], .058 + h, .043 + h)
def arru(p, f=38, a=.0035): return a * (onda(p, f) + .6 * onda(p, f * 1.9, 2)) + a * .5 * np.sin(p[..., 2] * 70 + p[..., 0] * 25 + 3 * onda(p, 14)) * np.clip(1 - np.abs(p[..., 2] - 1.08) / .12, 0, 1)
def camisa(P_, fem=0, manga='corta', h=.012, tinte=1, col='#ffffff', bajo=.9, k=2600):
    w = .92 if fem else 1
    def f(p):
        q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); m = ESC(q, h, w)
        if manga == 'corta': m = np.maximum(m - .006, 1.235 - q[..., 2] + (q[..., 0] - .2) * .3)
        elif manga == 'larga': m = np.maximum(smin(m, caps(q, J['cod'], J['mun'], .044 + h, .034 + h), .02), .905 - q[..., 2])
        else: m = m * 0 + 1
        m = m + arru(p, 45, .003); d = smin(torso(p, fem, h) + arru(p), np.where(p[..., 2] < 1.16, np.maximum(m, .214 - q[..., 0]), m), .001 + .027 * np.clip((p[..., 2] - 1.16) / .1, 0, 1)); d = np.maximum(d, bajo + .002 * np.sin(p[..., 0] * 22) - p[..., 2]); d = np.maximum(d, -caps(p, (0, -.03, 1.53), (0, .0, 1.62), .068, .1))
        if manga == 'sin': d = np.maximum(d, -(caps(q, (.2, .01, 1.36), (.25, .01, 1.5), .055)))
        return d
    P_.add(malla_sdf(f, (-.38, -.19, .86), (.38, .19, 1.53), .0085, k), tinte, col, ['cad', 'esp', 'pec', 'braI', 'antI', 'braD', 'antD'])
def brazos(P_, largo=0):
    def f(p):
        q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d0 = une(.02, caps(q, (.19, .012, 1.4), J['cod'], .046, .037), caps(q, J['cod'], J['mun'], .04, .0245), eli(q, (.252, .0, 1.075), (.04, .043, .075))); d = np.maximum(d0, q[..., 2] - (.945 if largo else 1.4)); m = eli(q, (.28, -.02, .84), (.0165, .036, .043)); m = smin(m, caps(q, J['mun'], (.279, -.017, .85), .024, .024), .015)
        for i, l in enumerate((.036, .043, .04, .03)): y = -.047 + i * .0185; m = smin(m, une(.004, caps(q, (.281, y, .805), (.283, y - .002, .805 - l), .0088, .0082), caps(q, (.283, y - .002, .805 - l), (.27, y - .004, .775 - l), .0082, .0072)), .006)
        m = smin(m, une(.004, caps(q, (.277, -.045, .85), (.268, -.066, .815), .0115, .0095), caps(q, (.268, -.066, .815), (.264, -.07, .785), .0095, .008)), .008); return smin(d, m, .012)
    P_.add(malla_sdf(f, (-.33, -.1, .71), (.33, .09, 1.46), .0048, 4200, 1), 0, '#ffffff', ['braI', 'antI', 'manI', 'braD', 'antD', 'manD'], .014)
def pantalon(P_, corto=0, h=.012, fem=0):
    def f(p):
        q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = une(.04, eli(p, (0, .01, .955), (.148 + .006 * fem + h, .1 + h, .1)), caps(q, (.082, .005, .88), J['rod'], .082 + h, .055 + h), eli(q, (.06, .05, .9), (.07, .065, .08))); d = smin(d, caps(q, J['rod'], (.103, .012, .07), .055 + h, .043 + h * 1.5), .02); fo = np.clip(1 - np.abs(p[..., 2] - .47) / .1, 0, 1) + 1.5 * np.clip(1 - (p[..., 2] - .05) / .13, 0, 1); d = d + arru(p, 34, .003) + .0045 * fo * np.sin(p[..., 2] * 95 + p[..., 0] * 30 + p[..., 1] * 26); d = np.maximum(d, p[..., 2] - 1.0); return np.maximum(d, (.47 if corto else .055) - p[..., 2])
    P_.add(malla_sdf(f, (-.24, -.17, .04), (.24, .19, 1.03), .0085, 2600), 2, '#ffffff', ['cad', 'esp', 'musI', 'espI', 'musD', 'espD'], .028)
    if corto: P_.add(malla_sdf(lambda p: une(.02, *(lambda q: (caps(q, J['rod'], J['tob'], .046, .032), eli(q, (.1, .025, .35), (.046, .048, .11))))(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1))), (-.18, -.09, .04), (.18, .1, .58), .007, 1300), 0, '#ffffff', ['musI', 'espI', 'pieI', 'musD', 'espD', 'pieD'])
def zapatos(P_, col='#ffffff', tinte=4):
    def f(p): q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = une(.03, eli(q, (.109, -.085, .045), (.041, .08, .036)), eli(q, (.104, .025, .055), (.036, .055, .055)), caps(q, (.103, .015, .07), (.103, .015, .115), .038)); return np.maximum(d, .018 - p[..., 2])
    P_.add(malla_sdf(f, (-.18, -.19, 0), (.18, .11, .16), .006, 1100, 1), tinte, col, ['espI', 'pieI', 'espD', 'pieD'], .012)
    def g(p): q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = np.minimum(eli(q, (.109, -.085, .02), (.046, .087, .06)), eli(q, (.104, .02, .02), (.04, .066, .06))); return np.maximum(np.maximum(d, p[..., 2] - .026), .001 - p[..., 2])
    P_.add(malla_sdf(g, (-.18, -.19, -.01), (.18, .11, .05), .006, 500, 0), 5, '#d9d5cb' if tinte == 4 else '#1a1816', ['pieI', 'pieD'])
def cara(P_, fem=0, barba=0):
    m = malla_sdf(lambda p: cabeza(p, fem), (-.1, -.125, 1.43), (.1, .125, 1.79), .0032, 5200, 1); c, t = pinta_cara(m[0], fem, barba=barba); P_.add(m, t, c, ['cab', 'pec'], .03); ojos(P_); cejas(P_, fem)
def prisma(P_, f, lo, hi, h, n, col, perm, tinte=5, it=1): P_.add(malla_sdf(f, lo, hi, h, n, it), tinte, col, perm)
gente = {}
def hombre(manga='corta', pel='corto', barba=0): p = P(); cara(p, 0, barba); pelo(p, pel); brazos(p, manga == 'larga'); camisa(p, 0, manga); pantalon(p); zapatos(p); return p
gente['h1'] = hombre(); gente['h2'] = hombre('larga', 'tupe', .75)
p = P(); cara(p, 1); pelo(p, 'largo'); brazos(p); camisa(p, 1); pantalon(p, fem=1); zapatos(p); gente['m1'] = p
p = P(); cara(p, 1); pelo(p, 'mono'); brazos(p); camisa(p, 1, 'sin'); gente['m2'] = p  # vestido de volantes
def falda(q):
    r = np.hypot(q[..., 0], q[..., 1] * 1.15); a = np.arctan2(q[..., 1], q[..., 0]); z = q[..., 2]; R = np.interp(z, [.1, .28, .3, .45, .47, .62, .64, .97, 1.02], [.33, .245, .275, .2, .23, .178, .2, .148, .13]); return (r - R - .013 * np.sin(a * 13 + z * 20) * np.clip((.7 - z) / .4, 0, 1)) * .7
prisma(p, lambda q: np.maximum(np.maximum(falda(q), .1 - q[..., 2]), q[..., 2] - 1.02), (-.4, -.36, .08), (.4, .36, 1.05), .011, 4200, '#ffffff', ['cad', 'musI', 'espI', 'musD', 'espD'], 1); zapatos(p, '#a8201a', 5)
prisma(p, lambda q: np.minimum.reduce([eli(q, (.05 + .014 * math.cos(i * 1.26), .07 + .012 * math.sin(i * 1.26), 1.765 + .008 * math.sin(i * 2.5)), (.014, .014, .012)) for i in range(5)]), (.0, .03, 1.73), (.1, .12, 1.8), .004, 400, '#c01f2e', ['cab'])
p = hombre('larga', 'corto'); gente['poli'] = p
prisma(p, lambda q: np.maximum(np.minimum(np.maximum(eli(q, (0, .012, 1.738), (.1, .12, .05)), 1.738 - q[..., 2]), np.maximum(eli(q, (0, -.1, 1.735), (.07, .06, .009)), q[..., 1] + .06)), -9), (-.13, -.18, 1.72), (.13, .15, 1.82), .005, 1200, '#123c2a', ['cab'])
prisma(p, lambda q: np.maximum(np.maximum(np.maximum(torso(q, 0, .026), 1.0 - q[..., 2]), q[..., 2] - 1.5), -np.minimum(caps(np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2]], -1), (.225, .01, 1.3), (.225, .01, 1.52), .07), caps(q, (0, -.05, 1.5), (0, 0, 1.6), .085))), (-.24, -.18, .97), (.24, .18, 1.52), .009, 1500, '#1b2a24', ['cad', 'esp', 'pec'])
prisma(p, lambda q: np.maximum(np.maximum(torso(q, 0, .031), np.abs(q[..., 2] - 1.27) - .022), -1), (-.24, -.19, 1.23), (.24, .19, 1.31), .007, 700, '#c8dc4a', ['esp', 'pec'])
prisma(p, lambda q: np.minimum(np.maximum(torso(q, 0, .03), np.abs(q[..., 2] - .985) - .022), cajar(q, (-.19, .01, .93), (.022, .045, .07), .01)), (-.24, -.18, .85), (.24, .18, 1.02), .007, 700, '#101010', ['cad'])
p = hombre('larga', 'rapado', .5); gente['banda'] = p
prisma(p, lambda q: np.maximum(np.minimum(np.abs(cabeza(q, 0)) - .006, 1), np.maximum(q[..., 2] - 1.632 + q[..., 1] * .12, 1.5 - q[..., 2])) , (-.11, -.14, 1.49), (.11, .13, 1.67), .0045, 1500, '#8c1d24', ['cab'])
p = P(); cara(p, 0, .45); pelo(p, 'tupe'); brazos(p); camisa(p, 0, 'corta', .02, 1, bajo=.94); pantalon(p); zapatos(p); gente['yo'] = p
p = hombre('larga', 'corto', .3); gente['h3'] = p  # sombrero de ala
prisma(p, lambda q: np.minimum(np.maximum(eli(q, (0, .012, 1.735), (.175, .19, .014)), -1), np.maximum(eli(q, (0, .012, 1.76), (.092, .108, .085)), 1.735 - q[..., 2])), (-.19, -.2, 1.71), (.19, .22, 1.86), .006, 1600, '#c9a86a', ['cab'])
def junta(p):
    of = 0; r = [[] for _ in range(7)]
    for co, no, ix, c, t, bi, bw in p.p:
        for l, v in zip(r, (co, no, ix + of, c, t, bi, bw)): l.append(v)
        of += len(co)
    return [np.concatenate(l) for l in r]
def reduce(p, r):
    q = P()
    for co, no, ix, c, t, bi, bw in p.p:
        o = malla('l', co.tolist(), ix.tolist(), suave=True); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = max(r, min(1, 40 / len(ix))); e = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(e)); n = len(me.vertices); a = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3); b = np.empty(n * 3, np.float32); me.vertex_normals.foreach_get('vector', b); i = np.empty(len(me.polygons) * 3, np.int32); me.loops.foreach_get('vertex_index', i)
        from scipy.spatial import cKDTree
        k = cKDTree(co).query(a)[1]; q.p.append((a, b.reshape(-1, 3), i.reshape(-1, 3), c[k], t[k], bi[k], bw[k]))
    return q
cab = {'huesos': [[n, pa, [round(v, 4) for v in (a[0], a[2], -a[1])]] for n, pa, a, _ in BON], 'm': {}}; blob = b''; ver = {}
for n, p in gente.items():
    for suf, q in (('', p), ('_l', reduce(p, .16))):
        co, no, ix, c, t, bi, bw = junta(q); nv = len(co); g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); w8 = np.round(bw * 255).astype(np.int32); w8[:, 0] += 255 - w8.sum(1)
        parts = [np.round(g(co) * 8192).astype(np.int16).tobytes(), np.round(g(no) * 127).astype(np.int8).tobytes(), np.clip(c * 255, 0, 255).astype(np.uint8).tobytes(), t.tobytes(), bi.tobytes(), w8.astype(np.uint8).tobytes(), ix.astype(np.uint16).tobytes()]; of = []
        for b in parts: blob += b'\0' * (-len(blob) % 4); of.append(len(blob)); blob += b
        cab['m'][n + suf] = [nv, len(ix) * 3, of]; print(n + suf, nv, len(ix), flush=True)
        if not suf: ver[n] = (co, ix, c, t)
h = json.dumps(cab).encode(); h += b' ' * (-len(h) % 4); open(SAL + '/gente.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); print('KB', len(blob) // 1024)
# escena de revisión
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
PALS = {0: '#c68d66', 1: '#8a3b30', 2: '#2c3a52', 3: '#20140d', 4: '#3b3028'}
for n, (co, ix, c, t) in ver.items():
    o = malla(n, co.tolist(), ix.tolist(), suave=True); col = c.copy()
    for k, v in PALS.items(): col[t == k] *= np.array(lin(v))
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel()); m = bpy.data.materials.new('g' + n); m.use_nodes = True; q = m.node_tree.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'Col'; b = m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(q.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .65; o.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=TMP + '/gente.blend')
