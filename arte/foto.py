"""Hoja de contacto de un .blend para revisar modelos."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *
f, sal, esc, *ns = sys.argv[1:]; bpy.ops.wm.open_mainfile(filepath=f); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; esc = float(esc)
for o in list(s.collection.objects): o.hide_render = o.name not in ns
nc = 3
for i, n in enumerate(ns):
    o = bpy.data.objects[n]; o.matrix_world = Matrix.Translation(((i % nc) * esc, (i // nc) * esc * 1.25, 0)) @ Matrix.Rotation(-.65 if i % 2 == 0 else 2.4, 4, 'Z')
    for m in o.data.materials:
        if m.name.startswith('pintura'): m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.35, .03, .025, 1); m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1
bpy.ops.mesh.primitive_plane_add(size=200); p = bpy.context.object; mm = bpy.data.materials.new('s'); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.35, .33, .3, 1); p.data.materials.append(mm)
w = bpy.data.worlds.new('cielo'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .7, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
bpy.ops.object.light_add(type='SUN', rotation=(.7, .4, .3)); bpy.context.object.data.energy = 3; bpy.context.object.data.angle = .03
filas = (len(ns) + nc - 1) // nc; c = Vector(((min(len(ns), nc) - 1) * esc / 2, (filas - 1) * esc * .62, esc * .12)); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = esc * nc * 1.05; cam = bpy.data.objects.new('c', cd); s.collection.objects.link(cam); cam.location = c + Vector((0, -40, 22)); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
s.render.film_transparent = False; s.view_settings.view_transform = 'AgX'; s.render.resolution_x = 1400; s.render.resolution_y = int(1400 * (.32 * filas + .08)); s.render.filepath = sal; bpy.ops.render.render(write_still=True)
