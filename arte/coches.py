"""Vehículos de diseño propio. Frente hacia -Y en Blender (= +Z en el juego)."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *
from mathutils.bvhtree import BVHTree
import numpy as np
limpia()
# material -> color, rugosidad, metal, emisión (el juego los lee del nombre)
MT = {'pintura': ('#ffffff', .3, .3, 0), 'cristal': ('#0b1013', .04, 0, 0), 'negro': ('#17181a', .55, 0, 0), 'goma': ('#111112', .85, 0, 0), 'cromo': ('#c9cdd0', .18, 1, 0), 'llanta': ('#9ea3a8', .32, .9, 0), 'faro': ('#e8eef2', .08, .1, 1), 'piloto': ('#8c0f0c', .15, 0, 2), 'junta': ('#08090a', .9, 0, 0), 'placa': ('#e9e9e4', .5, 0, 0), 'blanco': ('#eceae4', .35, 0, 0), 'verde': ('#17774a', .35, 0, 0), 'azul': ('#1d55d8', .15, 0, 3), 'cuero': ('#2a211b', .7, 0, 0), 'ambar': ('#d9791a', .2, 0, 0), 'disco': ('#6f7174', .4, .9, 0)}
mats = {}
for k, (c, r, m, e) in MT.items(): q = mats[k] = bpy.data.materials.new(f'{k}|{r}|{m}|{e}'); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
def itp(keys, t):  # interpolación suave por tramos
    ks = sorted(keys); xs = [k[0] for k in ks]; ys = [k[1] for k in ks]
    from scipy.interpolate import PchipInterpolator as Pc
    return float(Pc(xs, ys)(min(max(t, xs[0]), xs[-1])))
def aplica(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = me; return o
def bvh(o): bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); t = BVHTree.FromBMesh(bm); bm.free(); return t
def suave(o, a=.6):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    bm = bmesh.new(); bm.from_mesh(o.data)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > a: e.smooth = False
    bm.to_mesh(o.data); bm.free(); return o
def carroceria(P):
    """Lofting: secciones a lo largo de y; cada una con bajos, flanco curvado, hombro y tapa."""
    L, W = P['L'], P['W']; vs, fs = [], []; M = 46; per = None
    for i in range(M):
        u = i / (M - 1); u = .5 - .5 * math.cos(math.pi * u) if P.get('blando', 1) else u; y = -L / 2 + L * u
        pl = 1 - P['morro'] * max(0, 1 - u / .13) ** 2.4 - P['cola'] * max(0, 1 - (1 - u) / .11) ** 2.4
        w = W / 2 * pl * itp(P.get('ancho', [(0, .97), (.2, 1), (.8, 1), (1, .97)]), u); top = itp(P['alto'], u); bot = P['bajo'] + P.get('labio', .07) * (max(0, 1 - u / .08) ** 2 + max(0, 1 - (1 - u) / .08) ** 2); bot = min(bot, top - .1)
        h = top - bot; s = P.get('hombro', .07); c = P.get('comba', .035)
        half = [(0, bot), (w * .55, bot), (w * .88, bot + .012), (w * .955, bot + h * .1), (w * (1 - c * .55), bot + h * .28), (w * (1 - c * .1), bot + h * .5), (w, bot + h * P.get('linea', .66)), (w * (1 - .012), bot + h * (P.get('linea', .66) + .05)), (w * .975, top - s * .75), (w * .945, top - s * .3), (w * .88, top - s * .06), (w * .6, top + P.get('capo', .02) * .7), (0, top + P.get('capo', .02))]
        ring = [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in half[-2:0:-1]]; per = len(ring); vs += ring
    for i in range(M - 1):
        for j in range(per): a, b = i * per + j, i * per + (j + 1) % per; fs.append((a, b, b + per, a + per))
    fs.append(tuple(range(per))[::-1]); fs.append(tuple((M - 1) * per + j for j in range(per)))
    o = malla('carro', vs, fs, mats['pintura']); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for x, y, r in P['arcos']:
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=.62, location=(x, y, P['rz']), rotation=(0, math.pi / 2, 0)); k = bpy.context.object; k.data.materials.append(mats['negro']); m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = k; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'
        aplica(o); bpy.data.objects.remove(k)
    return suave(o)
def cabina(P):
    """Habitáculo: contorno en planta a varias alturas; las caras se asignan a luna, pilar o techo."""
    b, t = P['cab_b'], P['cab_t']; z0, z1 = P['cab_z']; NV = 9; seg = []
    # contorno derecho: frente (x 0..w), pilar A, lateral con pilar B, pilar C, trasera. (sección, fracción)
    F = [('L', 0), ('L', .3), ('L', .62), ('L', .88), ('A', .97)]; lat = P.get('vent', [(0, .46), (.5, .96)]); S = sorted({0, 1, *[v for q in lat for v in q], *[(a + (b_ - a) * k / 3) for a, b_ in lat for k in (1, 2)]})
    def cont(q, z, f):
        yf, yr, wf, wr = q; bow = min(P.get('arco', .16), (yr - yf) * .22); pts = []
        for _, k in F: pts.append((wf * k, yf + bow * k ** 2.6))
        ya, yb = yf + bow * 1.35, yr - bow * .9
        for s in S: k = s; pts.append((wf + (wr - wf) * k + P.get('bar', .035) * math.sin(math.pi * k) + (.0), ya + (yb - ya) * k))
        for _, k in F[::-1]: pts.append((wr * k, yr - bow * .7 * k ** 2.6))
        return [(x, y, z) for x, y in pts]
    vs, rings = [], []
    for i in range(NV):
        f = i / (NV - 1); cur = 1 - (1 - f) ** 1.0; bul = math.sin(f * math.pi) * P.get('comb', .03); q = [b[k] + (t[k] - b[k]) * cur + (bul if k > 1 else (-bul if k == 0 else bul) * 1.2) for k in range(4)]; z = z0 + (z1 - z0) * f; r = cont(q, z, f); r = r + [(-x, y, zz) for x, y, zz in r[-2:0:-1]]; rings.append(len(vs)); vs += r; n = len(r)
    # techo abombado
    for sh, dz in ((.93, .028), (.75, .05), (.4, .062)):
        q = [t[0] + (t[1] - t[0]) * (1 - sh) / 2, t[1] - (t[1] - t[0]) * (1 - sh) / 2, t[2] * sh, t[3] * sh]; r = cont(q, z1 + dz * P.get('techo', 1), 1); r = r + [(-x, y, zz) for x, y, zz in r[-2:0:-1]]; rings.append(len(vs)); vs += r
    half = len(F) * 2 + len(S); kind = []
    for j in range(half - 1):
        if j < 3: kind.append('luna')
        elif j < 5: kind.append('pilar')
        elif j < 5 + len(S) - 1: s0, s1 = S[j - 5], S[j - 4]; kind.append('lado' if any(a <= s0 and s1 <= e for a, e in lat) else 'pilar')
        elif j < 5 + len(S) + 1: kind.append('pilar')
        else: kind.append('tras')
    kind = kind + kind[::-1]; fs, mi = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            a, c = rings[i] + j, rings[i] + (j + 1) % n; fs.append((a, c, c + n, a + n)); k = kind[j % len(kind)]; vid = 0 < i < NV - 2 and (k == 'luna' or k == 'lado' or k == 'tras' and not P.get('ciego')); mi.append(1 if vid else 0)
    fs.append(tuple(rings[-1] + j for j in range(n))); mi.append(0)
    o = malla('cabina', vs, fs, mats['pintura']); o.data.materials.append(mats['cristal']); o.data.materials.append(mats['negro']); o.data.polygons.foreach_set('material_index', mi)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); g = [f for f in bm.faces if f.material_index == 1]
    r = bmesh.ops.inset_region(bm, faces=g, thickness=.022, depth=-.008, use_even_offset=True); [setattr(f, 'material_index', 2) for f in r['faces']]; bm.to_mesh(o.data); bm.free(); return suave(o, .5)
def calco(T, poly, eje, mat, off=.004, gros=.0, n=10, esp=(1, -1), dirv=None):
    """Proyecta un polígono 2D sobre la carrocería. eje 'y-' frente, 'y+' trasera, 'x' lateral, 'z' techo."""
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in poly]); a0, a1, b0, b1 = min(xs), max(xs), min(ys), max(ys)
    for i in range(1, n): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(a0 + (a1 - a0) * i / n, 0, 0), plane_no=(1, 0, 0))
    for i in range(1, 5): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, b0 + (b1 - b0) * i / 5, 0), plane_no=(0, 1, 0))
    out = []
    for s in esp:
        q = bm.copy(); malo = []
        for v in q.verts:
            u, w = v.co.x, v.co.y
            if eje[0] == 'y': k = -1 if eje == 'y-' else 1; o, d = Vector((u * s, 6 * k, w)), Vector((0, -k, 0))
            elif eje == 'x': o, d = Vector((6 * s, u, w)), Vector((-s, 0, 0))
            else: o, d = Vector((u * s, w, 6)), Vector((0, 0, -1))
            h = T.ray_cast(o, d)
            if h[0] is None: malo.append(v); continue
            v.co = h[0] + (h[1] if h[1].dot(d) < 0 else -h[1]) * off
        if malo: bmesh.ops.delete(q, geom=malo, context='VERTS')
        me = bpy.data.meshes.new('d'); bmesh.ops.recalc_face_normals(q, faces=q.faces); q.faces.ensure_lookup_table()
        q.normal_update(); av = sum((f.normal * f.calc_area() for f in q.faces), Vector()); dd = {'y-': Vector((0, -1, 0)), 'y+': Vector((0, 1, 0)), 'x': Vector((s, 0, 0)), 'z': Vector((0, 0, 1))}[eje]
        if av.dot(dd) < 0: bmesh.ops.reverse_faces(q, faces=q.faces)
        q.to_mesh(me); q.free(); ob = bpy.data.objects.new('d', me); me.materials.append(mats[mat]); bpy.context.collection.objects.link(ob); suave(ob, 9)
        if gros: m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = gros; m.offset = 1; aplica(ob); suave(ob, .7)
        out.append(ob)
    bm.free(); return out
def linea(T, pts, eje, g=.008, mat='junta', off=.0025, esp=(1, -1)):
    r = []
    for (a, b), (c, d) in zip(pts, pts[1:]): dx, dy = c - a, d - b; l = math.hypot(dx, dy); nx, ny = -dy / l * g / 2, dx / l * g / 2; r += calco(T, [(a + nx, b + ny), (a - nx, b - ny), (c - nx, d - ny), (c + nx, d + ny)], eje, mat, off, 0, max(2, int(l / .09)), esp)
    return r
def rueda(R, an, tipo):
    o = []; nseg = 36; pr = [(-an / 2 + .012, R * .66), (-an / 2, R * .74), (-an / 2 - .004, R * .86), (-an / 2 + .02, R * .97), (-an / 2 + .045, R), (an / 2 - .045, R), (an / 2 - .02, R * .97), (an / 2 + .004, R * .86), (an / 2, R * .74), (an / 2 - .012, R * .66)]
    def torno(p, mat, n=nseg):
        vs = [(x, math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r) for i in range(n) for x, r in p]; k = len(p); q = malla('t', vs, [(i * k + j, i * k + j + 1, ((i + 1) % n) * k + j + 1, ((i + 1) % n) * k + j) for i in range(n) for j in range(k - 1)], mats[mat]); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free(); return suave(q, .6)
    o.append(torno(pr, 'goma'))
    for i in range(nseg if tipo != 'tractor' else 0):  # dibujo
        a = 2 * math.pi * i / nseg; s = 1 if i % 2 else -1; b = caja(-.004, -.012, -.002, an * .4, .012, .004, mats['goma']); b.matrix_world = Matrix.Rotation(a, 4, 'X') @ Matrix.Translation((s * .01 - (an * .4 if s < 0 else 0), 0, R)); o.append(b)
    if tipo == 'tractor':
        for i in range(20): a = 2 * math.pi * i / 20; s = 1 if i % 2 else -1; b = caja(0, -.035, -.02, an * .52, .035, .06, mats['goma'], .01, 1); b.matrix_world = Matrix.Rotation(a, 4, 'X') @ Matrix.Translation((0, 0, R)) @ Matrix.Rotation(s * .6, 4, 'Z') @ (Matrix.Identity(4) if s > 0 else Matrix.Rotation(math.pi, 4, 'Z')); o.append(b)
    for s in (-1, 1): o.append(torno([(s * (an / 2 - .012), R * .665), (s * (an / 2 - .003), R * .64), (s * (an / 2 - .02), R * .61), (s * (an * .1), R * .58), (s * an * .05, R * .3)], 'cromo' if tipo == 'tractor' else 'llanta', 28))
    e = an / 2 - .03
    if tipo in ('deportiva', 'aleacion'):
        N = 10 if tipo == 'deportiva' else 5
        for s in (-1, 1):
            for i in range(N): a = 2 * math.pi * i / N; w = R * (.045 if N == 10 else .1); q = malla('r', [(s * e, -w, R * .08), (s * e, w, R * .08), (s * (e + .012), w * .7, R * .62), (s * (e + .012), -w * .7, R * .62), (s * (e - .04), -w, R * .08), (s * (e - .04), w, R * .08), (s * (e - .03), w * .7, R * .62), (s * (e - .03), -w * .7, R * .62)], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (1, 5, 6, 2), (2, 6, 7, 3), (0, 4, 5, 1)][::1], mats['llanta']); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free(); q.matrix_world = Matrix.Rotation(a, 4, 'X'); o.append(q)
            o.append(torno([(s * (e - .06), .02), (s * (e - .06), R * .48)], 'disco', 24))
    elif tipo != 'radios':
        for s in (-1, 1): o.append(torno([(s * (e - .03), R * .6), (s * (e - .005), R * .5), (s * (e - .02), R * .42), (s * (e - .015), R * .2), (s * (e + .012), R * .16), (s * (e + .015), .001)], 'llanta' if tipo == 'chapa' else 'blanco', 24))
    else:
        for i in range(16): a = 2 * math.pi * i / 16; o.append(cil((0, 0, 0), (0, math.cos(a) * R * .62, math.sin(a) * R * .62), .006, mats['cromo'], 4))
    for s in (-1, 1): o.append(cil((0, 0, 0), (s * (e + .012), 0, 0), R * .11, mats['cromo'], 14))
    return une(o)
def une(obs):
    for o in obs:
        if o.modifiers: aplica(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return bpy.context.object
def espejo(x, y, z, s): a = caja(x * s - .08, y - .05, z - .06, x * s + .08, y + .05, z + .06, mats['pintura'], .03, 3); b = caja(x * s - .065, y + .045, z - .045, x * s + .065, y + .054, z + .045, mats['cristal']); c = cil(((x - .16) * s, y, z - .07), (x * s, y, z - .03), .014, mats['negro'], 6); suave(aplica(a)); return [a, b, c]
def coche(P):
    o = carroceria(P); c = cabina(P); T = bvh(o); L = P['L']; W = P['W']; obs = [o, c]; F, B = -L / 2, L / 2
    for k in P['calcos']: obs += calco(T, *k[:3], **(k[3] if len(k) > 3 else {}))
    for k in P['lineas']: obs += linea(T, *k)
    obs += calco(T, [(-.26, P['mat'] - .055), (.26, P['mat'] - .055), (.26, P['mat'] + .055), (-.26, P['mat'] + .055)], 'y+', 'placa', gros=.012, off=.004, esp=(1,)); obs += calco(T, [(-.26, P['mat'] - .16), (.26, P['mat'] - .16), (.26, P['mat'] - .05), (-.26, P['mat'] - .05)], 'y-', 'placa', gros=.012, off=.006, esp=(1,))
    for s in (1, -1): obs += espejo(P['cab_b'][2] + .13, P['cab_b'][0] + .3, P['cab_z'][0] + .1, s)
    obs += P.get('extra', lambda T: [])(T); return une(obs)
def R4(x0, y0, x1, y1, r=.03): return [(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)]
def puertas(y0, y1, z0, z1, ym=None, inc=.0): r = [([(y0, z1), (y0 - .02, z0 + .12), (y0 + .06, z0), (y1 - .05, z0), (y1, z0 + .14), (y1 + inc, z1)], 'x')]; return r + ([([(ym, z0), (ym, z1)], 'x')] if ym else [])
def tirador(y, z): return (R4(y, z, y + .17, z + .035, .012), 'x', 'cromo', dict(gros=.018, off=.004, n=4))
def escape(x): return lambda T: [cil((x * s, T_, .27), (x * s, T_ - .14, .27), .035, mats['cromo'], 14) for s in (1,) for T_ in ()]
V = {}
def berlina(extra=None):
    return dict(L=4.62, W=1.86, bajo=.2, rz=.34, morro=.2, cola=.13, alto=[(0, .56), (.04, .7), (.1, .765), (.3, .88), (.36, .9), (.74, .955), (.94, .93), (.985, .86), (1, .7)], linea=.7, arcos=[(s * .82, y, .395) for s in (1, -1) for y in (-1.42, 1.38)], cab_b=(-.98, 1.72, .77, .73), cab_t=(-.12, 1.02, .58, .56), cab_z=(.86, 1.4), mat=.56,
        calcos=[([(.3, .6), (.8, .63), (.86, .74), (.62, .745), (.33, .68)], 'y-', 'faro', dict(gros=.01)), (R4(-.42, .42, .42, .62, .05), 'y-', 'negro', dict(esp=(1,))), (R4(-.36, .575, .36, .59, .004), 'y-', 'cromo', dict(esp=(1,), off=.012)), (R4(-.36, .52, .36, .535, .004), 'y-', 'cromo', dict(esp=(1,), off=.012)), (R4(-.36, .465, .36, .48, .004), 'y-', 'cromo', dict(esp=(1,), off=.012)), (R4(-.7, .24, .7, .36, .05), 'y-', 'negro', dict(esp=(1,))), ([(.36, .72), (.84, .7), (.86, .86), (.4, .845)], 'y+', 'piloto', dict(gros=.01)), (R4(-.62, .24, .62, .36, .04), 'y+', 'negro', dict(esp=(1,))), (R4(-.8, .22, .85, .29, .02), 'x', 'negro', dict(gros=.02, n=16)), tirador(.02, .8), tirador(.98, .82)],
        lineas=[*puertas(-.86, 1.22, .3, .88, .2, -.03), ([(-.72, -1.93), (-.76, -1.0)], 'z'), ([(-.68, .84), (.68, .84)], 'y+', .008, 'junta', .0025, (1,)), ([(-.72, 1.75), (-.68, 2.24)], 'z')], extra=extra or (lambda T: []))
def cuerpo_taxi(T): return [suave(aplica(caja(-.3, .2, 1.44, .3, .42, 1.6, mats['blanco'], .04, 3))), caja(-.26, .19, 1.48, .26, .43, 1.57, mats['verde']), *calco(T, [(-.62, .34), (-.16, .34), (.16, .85), (-.3, .85)], 'x', 'verde', off=.003, n=6)]
def cuerpo_patrulla(T):
    r = [suave(aplica(caja(-.62, .16, 1.44, .62, .44, 1.5, mats['negro'], .02, 2)))]
    for s in (-1, 1): r.append(suave(aplica(caja(.14 if s > 0 else -.6, .17, 1.49, .6 if s > 0 else -.14, .43, 1.59, mats['azul'], .04, 3))))
    r += calco(T, [(-2.0, .5), (1.95, .53), (1.95, .64), (-2.0, .6)], 'x', 'verde', off=.0035, n=30) + calco(T, [(-2.0, .45), (1.95, .48), (1.95, .505), (-2.0, .475)], 'x', 'azul', off=.0035, n=30)[:0] + calco(T, R4(-.6, -1.9, .6, -1.35, .05), 'z', 'verde', off=.0035, n=12, esp=(1,)); r.append(cil((-.62, -2.36, .34), (.62, -2.36, .34), .03, mats['negro'], 10)); r += [cil((s * .4, -2.36, .34), (s * .4, -2.36, .68), .028, mats['negro'], 10) for s in (-1, 1)] + [cil((-.4, -2.36, .68), (.4, -2.36, .68), .028, mats['negro'], 10)]; return r
V['califa'] = berlina(); V['taxi'] = berlina(cuerpo_taxi); V['patrulla'] = berlina(cuerpo_patrulla)
V['pulga'] = dict(L=3.5, W=1.62, bajo=.2, rz=.3, morro=.24, cola=.2, capo=.05, hombro=.12, comba=.07, alto=[(0, .52), (.05, .68), (.14, .77), (.3, .87), (.75, .92), (.92, .86), (1, .62)], arcos=[(s * .72, y, .35) for s in (1, -1) for y in (-1.09, 1.07)], cab_b=(-.72, 1.38, .67, .6), cab_t=(-.2, .82, .52, .46), cab_z=(.82, 1.4), arco=.2, techo=1.4, comb=.05, vent=[(.02, .52), (.58, .95)], mat=.5,
    calcos=[([(.49 + math.cos(a) * .125, .66 + math.sin(a) * .125) for a in [i * math.pi / 8 for i in range(16)]], 'y-', 'cromo', dict(gros=.02)), ([(.49 + math.cos(a) * .1, .66 + math.sin(a) * .1) for a in [i * math.pi / 8 for i in range(16)]], 'y-', 'faro', dict(off=.032)), (R4(.52, .55, .64, .74, .04), 'y+', 'piloto', dict(gros=.012)), (R4(-.62, .3, .62, .37, .03), 'y-', 'cromo', dict(gros=.045, off=.02, esp=(1,), n=16)), (R4(-.62, .3, .62, .37, .03), 'y+', 'cromo', dict(gros=.045, off=.02, esp=(1,), n=16)), (R4(-.25, .47, .25, .53, .02), 'y-', 'negro', dict(esp=(1,))), (R4(-1.62, .6, 1.6, .615, .005), 'x', 'cromo', dict(off=.005, n=24)), tirador(.12, .72)], lineas=[*puertas(-.6, .36, .3, .85), ([(-.6, -1.5), (-.56, -.75)], 'z')])
def alas(T): return [suave(aplica(caja(-.86, 1.78, 1.05, .86, 2.08, 1.085, mats['pintura'], .014, 2)))] + [caja(s * .6 - .02, 1.82, .84, s * .6 + .02, 2.0, 1.06, mats['negro'], .006) for s in (-1, 1)] + [suave(aplica(caja(-.8, -2.26, .1, .8, -1.95, .13, mats['negro'], .01)))] + [cil((s * .22, 2.1, .33), (s * .22, 2.25, .33), .05, mats['cromo'], 16) for s in (-1, 1)]
V['levante'] = dict(L=4.45, W=1.98, bajo=.13, rz=.35, morro=.3, cola=.1, labio=.05, hombro=.1, comba=.06, linea=.62, ancho=[(0, .93), (.2, 1), (.42, .955), (.6, .97), (.8, 1.02), (1, .95)], alto=[(0, .42), (.05, .52), (.18, .71), (.25, .735), (.33, .75), (.6, .85), (.8, .9), (.95, .88), (1, .74)], arcos=[(s * .86, y, .4) for s in (1, -1) for y in (-1.32, 1.3)], cab_b=(-.95, 1.7, .76, .56), cab_t=(.06, .72, .54, .46), cab_z=(.72, 1.17), arco=.24, techo=.7, vent=[(.03, .56), (.64, .92)], mat=.5,
    calcos=[([(.42, .5), (.86, .56), (.88, .62), (.7, .635), (.44, .535)], 'y-', 'faro', dict(gros=.006)), ([(-.8, .2), (.8, .2), (.62, .38), (-.62, .38)], 'y-', 'negro', dict(esp=(1,))), (R4(-.84, .73, .84, .775, .015), 'y+', 'piloto', dict(gros=.008, esp=(1,), n=20)), (R4(-.8, .2, .8, .42, .06), 'y+', 'negro', dict(esp=(1,))), ([(.62, .5), (1.0, .56), (.96, .72), (.7, .68)], 'x', 'negro', dict(n=6)), (R4(-.85, .15, .85, .23, .02), 'x', 'negro', dict(gros=.03, n=16)), ([(.18, -1.55), (.42, -1.5), (.42, -1.15), (.2, -1.2)], 'z', 'negro', {}), (R4(.1, .7, .26, .725, .008), 'x', 'negro', dict(gros=.01, n=3))], lineas=[*puertas(-.8, .55, .26, .8), ([(-.74, -1.85), (-.7, -1.0)], 'z')], extra=alas)
def todoterreno(T): return [cil((s * .74, -.6, 1.86), (s * .74, 1.75, 1.86), .02, mats['negro'], 8) for s in (-1, 1)] + [caja(-.76, y, 1.84, .76, y + .04, 1.87, mats['negro']) for y in (-.3, .6, 1.4)] + [suave(aplica(caja(-.8, -2.36, .42, .8, -2.2, .6, mats['negro'], .03))), suave(aplica(caja(-.8, 2.2, .42, .8, 2.34, .6, mats['negro'], .03))), caja(-.92, -.95, .38, .92, .95, .44, mats['negro'], .02)]
V['serrano'] = dict(L=4.5, W=1.96, bajo=.38, rz=.42, morro=.08, cola=.05, labio=.03, hombro=.05, comba=.02, linea=.74, blando=1, alto=[(0, .84), (.03, 1.0), (.1, 1.05), (.33, 1.1), (.9, 1.12), (.98, 1.1), (1, 1.0)], arcos=[(s * .84, y, .51) for s in (1, -1) for y in (-1.4, 1.35)], cab_b=(-.95, 2.12, .86, .85), cab_t=(-.42, 2.0, .74, .74), cab_z=(1.06, 1.79), arco=.08, techo=.6, vent=[(.02, .3), (.35, .63), (.68, .96)], mat=.72,
    calcos=[(R4(.52, .74, .84, .94, .05), 'y-', 'faro', dict(gros=.012)), (R4(-.46, .7, .46, .95, .04), 'y-', 'negro', dict(esp=(1,))), *[(R4(-.4 + i * .13, .73, -.34 + i * .13, .92, .01), 'y-', 'cromo', dict(esp=(1,), off=.014, n=2)) for i in range(7)], (R4(.72, .72, .88, 1.02, .03), 'y+', 'piloto', dict(gros=.012)), (R4(-1.0, .5, 1.0, .58, .02), 'x', 'negro', dict(gros=.02, n=16)), tirador(.0, .95), tirador(.9, .95)], lineas=[*puertas(-.8, 1.1, .5, 1.08, .18), ([(-.8, -2.0), (-.8, -1.0)], 'z')], extra=todoterreno)
def furgon(T):
    b = suave(aplica(caja(-.98, -.3, .6, .98, 2.56, 2.2, mats['pintura'], .09, 4))); r = [b]; Q = bvh(b); r += linea(Q, [(.1, .75), (.1, 2.05), (1.2, 2.05), (1.2, .75)], 'x', .01) + linea(Q, [(-.86, .7), (-.86, 2.08), (.86, 2.08), (.86, .7)], 'y+', .01, 'junta', .003, (1,)) + linea(Q, [(0, .7), (0, 2.08)], 'y+', .01, 'junta', .003, (1,)) + calco(Q, R4(.12, 1.45, .74, 1.95, .05), 'y+', 'cristal', off=.004) + calco(Q, R4(.8, .95, .93, 1.45, .02), 'y+', 'piloto', gros=.01) + calco(Q, R4(-.2, .82, 2.45, .87, .01), 'x', 'negro', gros=.012, n=20); return r
V['cortijera'] = dict(L=5.2, W=2.02, bajo=.26, rz=.38, morro=.13, cola=.03, hombro=.08, alto=[(0, .7), (.03, .95), (.08, 1.05), (.2, 1.18), (.3, 1.2), (.95, 1.2), (1, 1.1)], arcos=[(s * .88, y, .43) for s in (1, -1) for y in (-1.62, 1.6)], cab_b=(-1.75, .1, .86, .9), cab_t=(-1.0, .0, .72, .8), cab_z=(1.1, 2.08), arco=.14, techo=.9, vent=[(.04, .8)], mat=.6, ciego=1,
    calcos=[([(.5, .76), (.88, .82), (.9, 1.02), (.56, .96)], 'y-', 'faro', dict(gros=.01)), (R4(-.44, .7, .44, .88, .04), 'y-', 'negro', dict(esp=(1,))), (R4(-.86, .32, .86, .56, .05), 'y-', 'negro', dict(esp=(1,), gros=.03)), (R4(-.9, .3, .9, .5, .04), 'y+', 'negro', dict(esp=(1,), gros=.04)), tirador(-.6, 1.02)], lineas=[*puertas(-1.45, -.36, .42, 1.18)], extra=furgon)
def moto():
    o = []; q = lambda *a, b=.03, m='pintura': o.append(suave(aplica(caja(*a, mats[m], b, 3)))); A, B_ = -.74, .7
    dep = malla('dep', *(lambda n: ([(math.cos(2 * math.pi * j / 14) * .15 * w, y, z + math.sin(2 * math.pi * j / 14) * h) for y, w, z, h in n for j in range(14)], [(i * 14 + j, i * 14 + (j + 1) % 14, (i + 1) * 14 + (j + 1) % 14, (i + 1) * 14 + j) for i in range(len(n) - 1) for j in range(14)] + [tuple(range(14))[::-1], tuple(range((len(n) - 1) * 14, len(n) * 14))]))([(-.42, .4, .82, .05), (-.36, .85, .84, .1), (-.2, 1.08, .86, .13), (0, 1, .84, .12), (.12, .7, .8, .09), (.18, .45, .78, .06)]), mats['pintura'], True); o.append(dep)
    q(-.12, .1, .76, .12, .72, .84, b=.04, m='cuero'); q(-.1, .62, .7, .1, .92, .77, b=.03); q(-.13, -.25, .32, .13, .22, .62, b=.03, m='llanta'); q(-.15, -.18, .55, .15, .08, .68, b=.02, m='negro')
    for i in range(5): q(-.17, -.17, .565 + i * .024, .17, .07, .575 + i * .024, b=.003, m='llanta')
    for a, b, r, m in [((0, -.45, .8), (0, -.1, .36), .022, 'negro'), ((0, -.42, .78), (0, .3, .72), .022, 'negro'), ((0, .3, .72), (0, .2, .36), .02, 'negro'), ((.09, .2, .38), (.09, B_, .32), .022, 'negro'), ((-.09, .2, .38), (-.09, B_, .32), .022, 'negro'), ((.12, .5, .72), (.1, .66, .36), .02, 'cromo'), ((-.12, .5, .72), (-.1, .66, .36), .02, 'cromo'), ((.09, -.46, .88), (.09, A, .32), .025, 'cromo'), ((-.09, -.46, .88), (-.09, A, .32), .025, 'cromo'), ((-.34, -.36, 1.02), (.34, -.36, 1.02), .014, 'cromo'), ((.34, -.36, 1.02), (.42, -.28, 1.0), .02, 'negro'), ((-.34, -.36, 1.02), (-.42, -.28, 1.0), .02, 'negro'), ((.0, -.46, .88), (0, -.38, 1.02), .02, 'cromo'), ((.16, -.1, .34), (.17, .35, .33), .025, 'cromo'), ((.17, .35, .33), (.18, .86, .42), .042, 'cromo'), ((0, -.5, .92), (0, -.6, .92), .095, 'cromo'), ((0, -.6, .92), (0, -.612, .92), .085, 'faro'), ((.28, -.36, 1.02), (.3, -.36, 1.2), .008, 'negro'), ((-.28, -.36, 1.02), (-.3, -.36, 1.2), .008, 'negro')]: o.append(cil(a, b, r, mats[m], 12))
    for s in (-1, 1): q(s * .31 - .06, -.375, 1.18, s * .31 + .06, -.355, 1.26, b=.01, m='negro')
    q(-.05, .9, .7, .05, .93, .75, b=.01, m='piloto'); q(-.09, .93, .5, .09, .945, .62, b=.004, m='placa')
    for y in (A, B_):
        vs = []
        for i in range(12): a = math.radians(20 + i * 11 + (30 if y > 0 else -20)); vs += [(x, y + math.cos(a) * .36 * (1 if y < 0 else 1), .32 + math.sin(a) * .36) for x in (-.07, 0, .07)]
        g = malla('g', vs, [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(11) for j in range(2)], mats['pintura'], True); m = g.modifiers.new('s', 'SOLIDIFY'); m.thickness = .008; o.append(aplica(g))
    return une(o)
def tractor():
    o = []; q = lambda *a, b=.04, m='pintura': o.append(suave(aplica(caja(*a, mats[m], b, 3)))); q(-.38, -1.85, .8, .38, -.1, 1.42, b=.1); q(-.32, -1.9, .85, .32, -1.8, 1.35, b=.04, m='negro'); q(-.3, -1.7, .5, .3, .9, .85, b=.05, m='negro'); q(-.55, -.1, .7, .55, 1.4, .86, b=.03, m='negro'); q(-.28, .55, 1.0, .28, 1.0, 1.12, b=.05, m='cuero'); q(-.28, .95, 1.1, .28, 1.05, 1.5, b=.05, m='cuero')
    for i in range(6): q(-.385, -1.6 + i * .16, .95, .385, -1.52 + i * .16, 1.25, b=.01, m='negro')
    for s in (-1, 1):
        q(s * .24 - .1, -1.93, 1.12, s * .24 + .1, -1.88, 1.26, b=.02, m='faro'); q(s * .8 - .25, .3, 1.62, s * .8 + .25, 1.5, 1.68, b=.03); q(s * .8 - .25, .2, 1.1, s * .8 + .25, .32, 1.66, b=.03); q(s * .95 - .06, 1.45, 1.4, s * .95 + .06, 1.52, 1.55, b=.01, m='piloto')
        for y, yy in ((-.05, .02), (1.35, 1.3)): o.append(cil((s * .55, y, .9), (s * .6, yy, 2.62), .035, mats['negro'], 8))
    q(-.72, -.15, 2.6, .72, 1.55, 2.7, b=.05); q(-.52, -.06, 1.45, .52, -.03, 2.55, b=.005, m='cristal'); o.append(cil((.28, -1.1, 1.4), (.28, -1.1, 2.3), .04, mats['negro'], 10)); o.append(cil((0, -.02, 1.3), (0, .3, 1.42), .02, mats['negro'], 8)); bpy.ops.mesh.primitive_torus_add(major_radius=.19, minor_radius=.016, major_segments=24, minor_segments=8, location=(0, .3, 1.43), rotation=(-.4, 0, 0)); bpy.context.object.data.materials.append(mats['negro']); o.append(bpy.context.object); o.append(cil((-.75, -1.2, .45), (.75, -1.2, .45), .05, mats['negro'], 8)); o.append(cil((-.8, .9, .85), (.8, .9, .85), .07, mats['negro'], 8)); return une(o)
fin = []
def lod(o, n, r):
    o.name = o.data.name = n; q = o.copy(); q.data = o.data.copy(); q.name = q.data.name = n + '_l'; bpy.context.collection.objects.link(q); m = q.modifiers.new('d', 'DECIMATE'); m.ratio = r; aplica(q); q.name = q.data.name = n + '_l'; fin.extend([o, q]); print(n, sum(len(p.vertices) - 2 for p in o.data.polygons), sum(len(p.vertices) - 2 for p in q.data.polygons), flush=True)
for n, P in V.items(): lod(coche(P), n, .16)
lod(moto(), 'avispa', .3); lod(tractor(), 'mulo', .35)
for n, a in {'r_chapa': (.3, .17, 'chapa'), 'r_aleacion': (.35, .21, 'aleacion'), 'r_deportiva': (.36, .27, 'deportiva'), 'r_campo': (.45, .25, 'aleacion'), 'r_moto': (.32, .11, 'radios'), 'r_tractor': (.85, .42, 'tractor'), 'r_tractor2': (.45, .28, 'tractor')}.items(): lod(rueda(*a), n, .16)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP, 'coches.blend')); exporta('coches', fin); print('ok', os.path.getsize(SAL + '/coches.glb') // 1024, 'KB')
