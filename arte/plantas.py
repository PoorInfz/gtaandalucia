"""Vegetación: atlas de ramas renderizadas, árboles con tarjetas de hojas e impostores lejanos."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *; import comun
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
R = random.Random(11); limpia(12); comun.AO_DIST = .12; U = math.pi * 2
G = {k: Mat(k, *a, **kw).m for k, a, kw in [('olivo', ('#8c9a72', .7), dict(var=.1, esc=3)), ('olivo2', ('#66764c', .7), dict(var=.1)), ('nar', ('#3f7030', .5), dict(var=.1)), ('nar2', ('#2d5a26', .5), dict(var=.1)), ('fruta', ('#e8861c', .5), dict(var=.05, esc=20)), ('azahar', ('#f2efe2', .7), {}), ('cip', ('#3a5433', .8), dict(var=.12)), ('pal', ('#5b7f3c', .5), dict(var=.08)), ('pal2', ('#7d9450', .5), dict(var=.08)), ('pin', ('#4c6d36', .7), dict(var=.12)), ('enc', ('#4e6037', .7), dict(var=.12)), ('mat', ('#86885a', .8), dict(var=.12)), ('hie', ('#7e9048', .8), dict(var=.14)), ('seca', ('#c6aa62', .8), dict(var=.12)), ('ram', ('#6e5a44', .9), dict(var=.05)), ('cor', ('#8a7a68', .95), dict(var=.05, esc=3, relieve=.05, resc=9, color2='#5b4d3f')), ('hierro', ('#1c1b1a', .5), {}), ('agave', ('#7f9d8c', .5), dict(var=.05)), ('bug', ('#c2347c', .7), dict(var=.12)), ('girp', ('#e9b41f', .7), dict(var=.06)), ('girc', ('#4a2d17', .9), {}), ('trigo', ('#d9b866', .8), dict(var=.08))]}
cel = lambda k: ((k % 4) * 1.2, (k // 4) * 1.2)  # celdas de 1 m con margen
LV, LF = {}, {}
def hoja(m, p, d, l, w, cur=.15, z=None):
    d = Vector(d).normalized(); n = Vector((R.gauss(0, .35), R.gauss(0, .35), 1)).normalized(); s = d.cross(n).normalized(); n = s.cross(d); v = LV.setdefault(m, []); f = LF.setdefault(m, []); k = len(v); p = Vector(p)
    for t, a in ((0, .15), (.3, .85), (.6, .95), (1, .02)):
        for q in (-1, 1): v.append(tuple(p + d * l * t + s * w * a * q * .5 - n * cur * l * t * t))
    f += [(k, k + 1, k + 3, k + 2), (k + 2, k + 3, k + 5, k + 4), (k + 4, k + 5, k + 7, k + 6)]
def volcar():
    for m in LV: malla('hojas', LV[m], LF[m], G[m])
    LV.clear(); LF.clear()
def ramo(k, ms, l, w, n, niv, abre=.8, ex=None):
    ox, oy = cel(k)
    def rec(p, a, L, g):
        q = p + Vector((math.cos(a), math.sin(a), 0)) * L; q.x = min(max(q.x, ox + .06), ox + .94); q.y = min(max(q.y, oy + .03), oy + .94); cil(p, q, .005 * (g + .6), G['ram'], 5, .003 * (g + .4)); m = max(2, int(n * L * 10))
        for i in range(m):
            t = (i + R.random()) / m; b = p.lerp(q, t) + Vector((0, 0, R.uniform(-.01, .03))); aa = a + (1 if i % 2 else -1) * R.uniform(.4, 1.1); e = b + Vector((math.cos(aa), math.sin(aa), 0)) * l
            if ox + .01 < e.x < ox + .99 and oy + .01 < e.y < oy + .99: hoja(R.choice(ms), b, (math.cos(aa), math.sin(aa), R.uniform(-.1, .35)), l * R.uniform(.7, 1.15), w)
        if g:
            for i in range(4): rec(p.lerp(q, .2 + i * .22), a + (1 if i % 2 else -1) * R.uniform(.45, abre), L * R.uniform(.5, .68), g - 1)
    rec(Vector((ox + .5, oy + .02, 0)), math.pi / 2, .72, niv); ex and ex(ox, oy)
def frutas(ox, oy):
    for _ in range(7): bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.036, location=(ox + R.uniform(.2, .8), oy + R.uniform(.25, .85), .07)); bpy.context.object.data.materials.append(G['fruta'])
    for _ in range(16): hoja('azahar', (ox + R.uniform(.15, .85), oy + R.uniform(.2, .9), .08), (R.gauss(0, 1), R.gauss(0, 1), .2), .03, .018)
ramo(0, ['olivo', 'olivo', 'olivo2'], .1, .02, 4.2, 2); ramo(1, ['nar', 'nar', 'nar2'], .11, .05, 2.8, 2, .9, frutas); ramo(2, ['cip'], .035, .012, 9, 2, .5); ramo(4, ['pin'], .11, .005, 11, 2, .9); ramo(5, ['enc', 'enc', 'nar2'], .055, .032, 6, 2, .95); ramo(6, ['mat', 'olivo'], .06, .012, 7, 2, .9); ramo(12, ['bug', 'bug', 'nar'], .06, .045, 5.5, 2, .95)
ox, oy = cel(3)
cil((ox + .5, oy, 0), (ox + .5, oy + .98, .02), .012, G['ram'], 6, .003)
for i in range(120): t = i / 120; s = 1 if i % 2 else -1; a = math.pi / 2 - s * (1.15 - t * .75); hoja(R.choice(['pal', 'pal', 'pal2']), (ox + .5, oy + .06 + t * .88, .01), (math.cos(a), math.sin(a), .1), (.46 * math.sin(math.pi * min(1, .22 + t * .8)) + .04), .022, .05)
for k, ms, n, w in ((7, ['hie', 'hie', 'seca'], 330, .012), (13, ['seca', 'trigo'], 330, .009)):
    ox, oy = cel(k)
    for _ in range(n): x = R.gauss(.5, .15); hoja(R.choice(ms), (ox + min(max(x, .12), .88), oy + .0, R.uniform(-.05, .05)), (R.gauss(0, .24), 1, R.uniform(-.1, .1)), min(.93, R.uniform(.3, .85)), w, .1)
ox, oy = cel(8); caja(ox - .1, oy - .1, -.1, ox + 1.1, oy + 1.1, 0, G['cor'])
ox, oy = cel(9); caja(ox - .1, oy - .1, -.1, ox + 1.1, oy + 1.1, -.05, G['cor'])
for j in range(13):
    for i in range(9): hoja('ram', (ox + (i + .5 * (j % 2)) / 8, oy - .02 + j / 12, 0), (0, 1, .5), .14, .15, 0)
ox, oy = cel(10)
for y in (.02, .12, .93): caja(ox, oy + y, -.012, ox + 1, oy + y + (.045 if y > .9 else .018), .012, G['hierro'])
for i in range(17):
    x = ox + (i + .5) / 17; cil((x, oy + .03, 0), (x, oy + .95, 0), .0055, G['hierro'], 6)
    if i % 2: bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.005, major_segments=14, minor_segments=5, location=(x, oy + .8, 0)); bpy.context.object.data.materials.append(G['hierro']); cil((x, oy + .4, 0), (x, oy + .5, 0), .014, G['hierro'], 8)
ox, oy = cel(11); hoja('agave', (ox + .5, oy, 0), (0, 1, 0), .98, .34, .05)
ox, oy = cel(14); cil((ox + .5, oy, -.02), (ox + .5, oy + .72, 0), .014, G['nar'], 8)
for i in range(6): hoja('nar', (ox + .5, oy + .12 + i * .09, 0), ((1 if i % 2 else -1), .35, .1), .3, .2)
for i in range(26): a = U * i / 26; hoja('girp', (ox + .5 + math.cos(a) * .09, oy + .78 + math.sin(a) * .09, .01), (math.cos(a), math.sin(a), 0), .1, .05)
cil((ox + .5, oy + .78, 0), (ox + .5, oy + .78, .04), .1, G['girc'], 24)
volcar()
A = 2048; at = Image.new('RGBA', (A, A)); C = A // 4
cam_modos = ('color',)
for k in range(15): ox, oy = cel(k); render_mapas('v%d' % k, 1, ox + .5, oy + .5, C, True, modos=cam_modos); at.paste(Image.open(f'{TMP}/v{k}_color.png').convert('RGBA'), ((k % 4) * C, A - C - (k // 4) * C))
a = np.array(at)
for j in range(4):
    for i in range(4):
        q = a[j * C:(j + 1) * C, i * C:(i + 1) * C]; al = q[..., 3] > 128
        if al.any(): ii = distance_transform_edt(~al, return_indices=True)[1]; q[..., :3] = q[ii[0], ii[1], :3]
at = Image.fromarray(a); at.save(SAL + '/v_c.webp', quality=84, method=6, exact=True)
# ---------- árboles ----------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
Mat.todos.clear(); mt = bpy.data.materials.new('planta'); mt.use_nodes = True; im = bpy.data.images.load(SAL + '/v_c.webp'); nt = mt.node_tree; nt.nodes.clear(); N = nt.nodes.new; tx = N('ShaderNodeTexImage'); tx.image = im; vc = N('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; em = N('ShaderNodeEmission'); tr = N('ShaderNodeBsdfTransparent'); ms = N('ShaderNodeMixShader'); gt = N('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .45; ou = N('ShaderNodeOutputMaterial'); L = nt.links.new; L(tx.outputs[0], mu.inputs[6]); L(vc.outputs[0], mu.inputs[7]); L(mu.outputs[2], em.inputs[0]); L(tx.outputs[1], gt.inputs[0]); L(gt.outputs[0], ms.inputs[0]); L(tr.outputs[0], ms.inputs[1]); L(em.outputs[0], ms.inputs[2]); L(ms.outputs[0], ou.inputs[0])
class Arb:
    def __init__(s): s.v, s.n, s.uv, s.c, s.f = [], [], [], [], []
    def cara(s, ps, ns, k, uvs=((0, 0), (1, 0), (1, 1), (0, 1)), cs=1):
        b = len(s.v); e = .006
        for p, n, (u, w) in zip(ps, ns, uvs): s.v.append(tuple(p)); s.n.append(tuple(Vector(n).normalized())); s.uv.append(((k % 4 + e + u * (1 - 2 * e)) / 4, (k // 4 + e + w * (1 - 2 * e)) / 4))
        s.c += [cs if isinstance(cs, tuple) else (cs,) * 3] * 4; s.f.append((b, b + 1, b + 2, b + 3))
    def tubo(s, pts, rs, k=8, n=7, cs=1, rug=0):
        d = (Vector(pts[-1]) - Vector(pts[0])).normalized(); x = Vector((1, 0, 0)).cross(d).normalized() if abs(d.x) < .9 else d.orthogonal().normalized(); y = d.cross(x)
        for i in range(len(pts) - 1):
            a, b = Vector(pts[i]), Vector(pts[i + 1])
            g = lambda c, r, t, q: c + (x * math.cos(t) + y * math.sin(t)) * r * (1 + rug * math.sin(t * 3 + q * 1.3))
            for j in range(n): t0, t1 = U * j / n, U * (j + 1) / n; s.cara([g(a, rs[i], t0, i), g(a, rs[i], t1, i), g(b, rs[i + 1], t1, i + 1), g(b, rs[i + 1], t0, i + 1)], [g(a, 1, t0, i) - a, g(a, 1, t1, i) - a, g(b, 1, t1, i) - b, g(b, 1, t0, i) - b], k, ((j / n, 0), ((j + 1) / n, 0), ((j + 1) / n, 1), (j / n, 1)), cs)
    def hoja(s, p, c, tam, k, cs=1, caida=.0, ap=None):
        p = Vector(p); o = (p - Vector(c)); no = (o + Vector((0, 0, .25 * o.length))).normalized(); up = (o.normalized() + Vector((R.gauss(0, .5), R.gauss(0, .5), R.gauss(.3, .4) - caida))).normalized(); x = up.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized(); q = p - up * tam * .5; s.cara([q - x * tam / 2, q + x * tam / 2, q + x * tam / 2 + up * tam, q - x * tam / 2 + up * tam], [no + (x * -.3), no + x * .3, no + x * .3 + up * .3, no - x * .3 + up * .3], k, cs=cs)
    def obj(s, n):
        o = malla(n, s.v, s.f, mt); u = o.data.uv_layers.new(name='UV'); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.array(s.c, np.float32), np.ones(len(s.c), np.float32)].astype(np.float32).ravel()); li = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); u.data.foreach_set('uv', np.array(s.uv, np.float32)[li].ravel()); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.normals_split_custom_set_from_vertices(s.n); return o
def copa(t, c, r, n, tam, k, hueco=.55, sup=0, cs0=.55):
    c = Vector(c); r = Vector(r)
    for _ in range(n):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); d.z = max(d.z, -sup) if sup else d.z; q = R.uniform(hueco, 1) ** .6; p = c + Vector((d.x * r.x, d.y * r.y, d.z * r.z)) * q; t.hoja(p, c - Vector((0, 0, r.z * .3)), tam * R.uniform(.75, 1.2), k, min(1.08, cs0 + (q - hueco) / (1 - hueco) * .35 + d.z * .16 + R.uniform(-.04, .08)))
def olivo():
    t = Arb(); p = [Vector((0, 0, -.2)), Vector((.05, .02, .4)), Vector((-.04, .06, .9)), Vector((.04, 0, 1.3))]; t.tubo(p, [.42, .3, .25, .24], n=9, rug=.18)
    for i in range(4): a = U * i / 4 + .4; e = Vector((math.cos(a) * 1.0, math.sin(a) * 1.0, 2.5)); m = p[-1].lerp(e, .5) + Vector((0, 0, -.12)); t.tubo([p[-1], m, e], [.16, .1, .05], n=6); copa(t, e + Vector((0, 0, .35)), (1.05, 1.05, .85), 58, .85, 0)
    copa(t, (0, 0, 3.3), (1.2, 1.2, .8), 50, .85, 0); return t
def naranjo():
    t = Arb(); t.tubo([(0, 0, -.1), (.02, 0, .9), (0, .02, 1.8)], [.12, .09, .08], n=7); [t.tubo([(0, .02, 1.7), (math.cos(a) * .6, math.sin(a) * .6, 2.5)], [.06, .03], n=5) for a in (0, 2.1, 4.2)]; copa(t, (0, 0, 2.75), (1.2, 1.2, 1.1), 210, .72, 1, .62, cs0=.5); return t
def cipres():
    t = Arb(); t.tubo([(0, 0, -.1), (0, 0, 1.2)], [.2, .16], n=7)
    for i in range(230): z = .5 + 7.2 * (i / 230); f = z / 7.9; r = .82 * math.sin(math.pi * min(1, .14 + f * .86)) ** .7 * (1 - f * .35); a = i * 2.4; q = R.uniform(.55, 1); p = Vector((math.cos(a) * r * q, math.sin(a) * r * q, z)); t.hoja(p + Vector((0, 0, .2)), (0, 0, z - .9), .95, 2, .5 + q * .5)
    return t
def palmera():
    t = Arb(); n = 10; pt = [Vector((.35 * math.sin(i / n * 1.6), 0, -.2 + 8.4 * i / n)) for i in range(n + 1)]; t.tubo(pt, [.3 - .11 * i / n + (.05 if i == 0 else 0) for i in range(n + 1)], 9, 9); c = pt[-1]
    for i in range(34):
        a = i * 2.4; el = 1.35 - i / 34 * 2.1; l = R.uniform(2.9, 3.6); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); q = c.copy(); ang = el; pts = [q.copy()]
        for _ in range(4): q = q + (d * math.cos(ang) + Vector((0, 0, math.sin(ang)))) * l / 4; ang -= .34; pts.append(q.copy())
        for j in range(4):
            w = .62; A_, B_ = pts[j], pts[j + 1]; nn = (B_ - A_).cross(s).normalized(); nn = nn if nn.z > 0 else -nn
            for sg in (-1, 1): off = Vector((0, 0, -.2)); cc = 1.0 if i < 24 else .78; u = [(.5, j / 4), (.5, (j + 1) / 4), (.5 + sg * .5, (j + 1) / 4), (.5 + sg * .5, j / 4)]; t.cara([A_, B_, B_ + s * sg * w + off, A_ + s * sg * w + off], [nn, nn, nn + s * sg * .5, nn + s * sg * .5], 3, u, cc)
    return t
def pino():
    t = Arb(); t.tubo([(0, 0, -.2), (.1, .05, 1.8), (.05, .1, 3.6), (.15, 0, 5.2)], [.34, .25, .2, .17], n=8, rug=.08); b = Vector((.15, 0, 5.0))
    for i in range(7): a = U * i / 7; r = 1.0 + 1.5 * (i % 2); e = Vector((math.cos(a) * r, math.sin(a) * r, 6.3 + .25 * (1 - i % 2))); t.tubo([b, b.lerp(e, .6) + Vector((0, 0, -.1)), e], [.12, .08, .04], n=5); copa(t, e + Vector((0, 0, .3)), (1.5, 1.5, .85), 52, 1.1, 4, .4, .5)
    copa(t, (0, 0, 6.95), (1.9, 1.9, .95), 62, 1.1, 4, .4, .5); return t
def encina():
    t = Arb(); t.tubo([(0, 0, -.2), (.08, .02, .9), (0, .1, 1.7)], [.42, .32, .28], n=9, rug=.1); b = Vector((0, .1, 1.6))
    for i in range(6): a = U * i / 6 + .3; e = Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, 3.1 + (i % 2) * .6)); t.tubo([b, b.lerp(e, .5) + Vector((0, 0, .15)), e], [.17, .11, .05], n=6); copa(t, e + Vector((0, 0, .2)), (1.35, 1.35, 1.0), 48, 1.05, 5, .5)
    copa(t, (0, 0, 4.4), (1.7, 1.7, 1.0), 56, 1.05, 5, .5); return t
def mata(): t = Arb(); copa(t, (0, 0, .35), (.75, .75, .55), 34, .7, 6, .3, .2, .6); return t
def pita():
    t = Arb()
    for i in range(20): a = i * 2.4; el = .25 + 1.1 * i / 20; d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))); s = Vector((-math.sin(a), math.cos(a), 0)); l = 1.35; q = d * l + Vector((0, 0, .1)); n = s.cross(d); n = n if n.z > 0 else -n; t.cara([s * -.28, s * .28, q + s * .28, q - s * .28], [n - s * .4, n + s * .4, n + s * .4, n - s * .4], 11, cs=.75 + .3 * i / 20)
    return t
def cruz(k, w, h, n=3, cs=1):
    t = Arb()
    for i in range(n): a = math.pi * i / n + .2; s = Vector((math.cos(a), math.sin(a), 0)) * w / 2; u = Vector((0, 0, h)); t.cara([-s, s, s + u, -s + u], [(0, 0, 1)] * 4, k, cs=cs)
    return t
def buganvilla(): t = Arb(); copa(t, (0, .1, 1.5), (1.5, .28, 1.5), 90, .75, 12, .2, 0, .7); return t
E_ = {'olivo': olivo, 'naranjo': naranjo, 'cipres': cipres, 'palma': palmera, 'pino': pino, 'encina': encina, 'mata': mata, 'pita': pita, 'hierba': lambda: cruz(7, .9, .55), 'seca': lambda: cruz(13, .9, .6), 'girasol': lambda: cruz(14, 1.1, 1.75, 2), 'buganvilla': buganvilla}
os_, info, imp = [], {}, Image.new('RGBA', (2048, 1024))
for i, (n, f) in enumerate(E_.items()): o = f().obj(n); os_.append(o); print(n, len(o.data.polygons) * 2, flush=True)
import json
for i, o in enumerate(os_[:8]):
    b = np.array([v.co for v in o.data.vertices]); w = float(np.abs(b[:, :2]).max() * 2); h = float(b[:, 2].max()); info[o.name] = [round(w, 2), round(h, 2)]; o.data.materials[0] = mt
    for q in os_: q.hide_render = q is not o
    s = bpy.context.scene; cd = bpy.data.cameras.new('i'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('i', cd); s.collection.objects.link(cam); s.camera = cam; cam.location = (0, -30, h / 2); cam.rotation_euler = (math.pi / 2, 0, 0); e = max(w, h); cd.ortho_scale = e; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.cycles.samples = 24; s.cycles.transparent_max_bounces = 48; s.render.resolution_x = int(512 * w / e); s.render.resolution_y = int(512 * h / e); s.view_settings.view_transform = 'Standard'; s.render.filepath = f'{TMP}/imp.png'; bpy.ops.render.render(write_still=True); m = Image.open(s.render.filepath).convert('RGBA').resize((512, 512)); q = np.array(m); al = q[..., 3] > 100; ii = distance_transform_edt(~al, return_indices=True)[1]; q[..., :3] = q[ii[0], ii[1], :3]; imp.paste(Image.fromarray(q), ((i % 4) * 512, (i // 4) * 512))
imp.save(SAL + '/v_i.webp', quality=82, method=6, exact=True); json.dump(info, open(SAL + '/plantas.json', 'w')); 
for q in os_: q.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=TMP + '/plantas.blend'); im2 = tx; nt.nodes.clear(); mt.use_nodes = False; exporta('plantas', os_); print('ok', info)
