"""Utilidades compartidas: escena limpia, nodos y render ortográfico de mapas PBR."""
import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Matrix, noise
AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQUI, '..', 'public', 'assets'); TMP = os.environ.get('ARTE_TMP', '/tmp/arte'); os.makedirs(TMP, exist_ok=True); os.makedirs(SAL, exist_ok=True)

def limpia(samples=16, engine='CYCLES'):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = engine; s.cycles.samples = samples; s.cycles.use_denoising = False; s.cycles.max_bounces = 2
    s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; return s
def lin(h):
    h = h.lstrip('#'); f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
def malla(nombre, vs, fs, mat=None, suave=False):
    m = bpy.data.meshes.new(nombre); m.from_pydata(vs, [], fs); m.update(); o = bpy.data.objects.new(nombre, m); bpy.context.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if suave: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o
def caja(x0, y0, z0, x1, y1, z1, mat, bisel=0, seg=2):
    vs = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    o = malla('caja', vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat)
    if bisel: b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = seg; b.limit_method = 'NONE'
    return o
def cil(p, q, r, mat, n=10, r2=None):
    p, q = Vector(p), Vector(q); d = q - p; bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(p + q) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object
    o.data.materials.append(mat); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o

class Mat:
    """Material con tres salidas intercambiables: color, normal y máscara (rugosidad, tinte, cristal)."""
    todos = []
    def __init__(s, nombre, color, rug=.8, tinte=0., cristal=0., var=.06, esc=6., relieve=0., resc=30., color2=None, metal=0., tile=None, ao=1.):
        m = s.m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = s.nt = m.node_tree; nt.nodes.clear(); s.out = nt.nodes.new('ShaderNodeOutputMaterial'); s.em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(s.em.outputs[0], s.out.inputs[0]); s.ao = ao
        N = nt.nodes.new; L = nt.links.new; s.tile = tile
        co = s.coord(); a = s.ruido(co, esc, 5); b = s.ruido(co, resc, 4)
        c1 = lin(color); c2 = lin(color2) if color2 else tuple(v * (1 - var * 5) for v in c1)
        mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*c1, 1); mx.inputs[7].default_value = (*c2, 1)
        rp = N('ShaderNodeMapRange'); rp.inputs[1].default_value = .35; rp.inputs[2].default_value = .7; L(a, rp.inputs[0]); L(rp.outputs[0], mx.inputs[0]); s.color = mx.outputs[2]
        oi = N('ShaderNodeObjectInfo'); hs = N('ShaderNodeHueSaturation'); mr = N('ShaderNodeMapRange'); L(oi.outputs['Random'], mr.inputs[0]); mr.inputs[3].default_value = 1 - var * 2.2; mr.inputs[4].default_value = 1 + var * 2.2; L(mr.outputs[0], hs.inputs[2]); L(s.color, hs.inputs[4]); s.color = hs.outputs[0]
        s.nrm = None
        if relieve: bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = relieve; L(b, bp.inputs['Height']); s.nrm = bp.outputs[0]; s.bump = bp
        s.masc = (rug, tinte, cristal); s.rugv = b; Mat.todos.append(s)
    def coord(s):
        N = s.nt.nodes.new; L = s.nt.links.new; g = N('ShaderNodeNewGeometry')
        if not s.tile: return (g.outputs['Position'], None)
        x = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], x.inputs[0]); r = []
        for i in (0, 1):
            for fn in ('COSINE', 'SINE'):
                k = N('ShaderNodeMath'); k.operation = 'MULTIPLY'; L(x.outputs[i], k.inputs[0]); k.inputs[1].default_value = 2 * math.pi / s.tile; t = N('ShaderNodeMath'); t.operation = fn; L(k.outputs[0], t.inputs[0]); r.append(t.outputs[0])
        c = N('ShaderNodeCombineXYZ'); L(r[0], c.inputs[0]); L(r[1], c.inputs[1]); L(r[2], c.inputs[2]); return (c.outputs[0], r[3])
    def ruido(s, co, esc, det=4, rug=.55, tipo='NOISE'):
        N = s.nt.nodes.new; L = s.nt.links.new; n = N('ShaderNodeTexNoise' if tipo == 'NOISE' else 'ShaderNodeTexVoronoi')
        if co[1] is not None: n.noise_dimensions = '4D' if tipo == 'NOISE' else n.noise_dimensions if hasattr(n, 'noise_dimensions') else None
        if tipo != 'NOISE': n.voronoi_dimensions = '4D' if co[1] is not None else '3D'
        k = esc if co[1] is None else esc * s.tile / (2 * math.pi)
        L(co[0], n.inputs['Vector']); n.inputs['Scale'].default_value = k
        if co[1] is not None: L(co[1], n.inputs['W'])
        if tipo == 'NOISE': n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rug
        return n.outputs[0]
    def modo(s, que):
        N = s.nt.nodes.new; L = s.nt.links.new; inp = s.em.inputs[0]
        for l in list(inp.links): s.nt.links.remove(l)
        if que == 'color':
            ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = AO_DIST; ao.samples = 8; mp = N('ShaderNodeMath'); mp.operation = 'POWER'; L(ao.outputs['AO'], mp.inputs[0]); mp.inputs[1].default_value = s.ao * 1.1
            mm = N('ShaderNodeVectorMath'); mm.operation = 'SCALE'; L(s.color, mm.inputs[0]); L(mp.outputs[0], mm.inputs['Scale']); L(mm.outputs[0], inp)
        elif que == 'normal':
            src = s.nrm or N('ShaderNodeNewGeometry').outputs['Normal']; a = N('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; L(src, a.inputs[0]); a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); L(a.outputs[0], inp)
        else:
            c = N('ShaderNodeCombineColor'); mr = N('ShaderNodeMapRange'); L(s.rugv, mr.inputs[0]); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = max(0, s.masc[0] - .12); mr.inputs[4].default_value = min(1, s.masc[0] + .1); L(mr.outputs[0], c.inputs[0]); c.inputs[1].default_value = s.masc[1]; c.inputs[2].default_value = s.masc[2]; L(c.outputs[0], inp)
AO_DIST = .35
def render_mapas(nombre, tam, cx, cy, px, alfa=False, h=None, modos=('color', 'normal', 'masc')):
    s = bpy.context.scene; cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = max(tam, h or 0); cam = bpy.data.objects.new('c', cd); s.collection.objects.link(cam); cam.location = (cx, cy, 50); cd.clip_end = 200; s.camera = cam
    s.render.resolution_x = px; s.render.resolution_y = int(px * (h or tam) / tam); s.render.film_transparent = alfa; s.render.image_settings.color_mode = 'RGBA' if alfa else 'RGB'
    for q in modos:
        for m in Mat.todos: m.modo(q)
        s.view_settings.view_transform = 'Standard' if q == 'color' else 'Raw'; s.render.filepath = os.path.join(TMP, f'{nombre}_{q}.png'); bpy.ops.render.render(write_still=True)
def exporta(nombre, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, nombre + '.glb'), use_selection=True, export_apply=True, export_yup=True, export_tangents=False, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
