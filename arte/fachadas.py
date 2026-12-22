"""Atlas 4x4 de módulos de fachada (3,1 x 3,1 m), modelados y renderizados de frente."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *; import comun
from PIL import Image
import numpy as np
C = 3.1; R = random.Random(3)
limpia(20); comun.AO_DIST = .5
MU = Mat('muro', '#d8d4cb', .9, tinte=1, var=0, esc=.7, relieve=.012, resc=6, color2='#c3beb2'); MU2 = Mat('zocalo', '#a99c86', .85, var=.03, esc=3, relieve=.01, resc=16, color2='#8c7f6a')
MA = Mat('madera', '#5b3a22', .6, var=.06, esc=8, relieve=.004, resc=40, color2='#43290f'); VE = Mat('verde', '#2e4a37', .55, var=.04, esc=9, color2='#243b2c'); HI = Mat('hierro', '#1d1c1b', .5, var=.02); BL = Mat('blanco', '#e6e2d8', .6, var=.02); AL = Mat('alu', '#8f9496', .35, var=.02); CR = Mat('cristal', '#1c262b', .06, cristal=1, var=.05, esc=.8, color2='#2f3d44'); OS = Mat('oscuro', '#14110e', .9, var=0); PER = Mat('persiana', '#c9c3b3', .7, var=.02); LA = Mat('laton', '#a07c3a', .35, var=.03); PI = Mat('piedra', '#c3b391', .85, var=.04, esc=5, relieve=.008, resc=20, color2='#a8976f'); TE = Mat('toldo', '#a43f2c', .9, var=.04, esc=4); TB = Mat('toldob', '#e3d9c4', .9, var=.04); AZ = Mat('azulejo', '#2f5f96', .2, var=.15, esc=20); BA = Mat('barro', '#a65f3c', .85, var=.06); PL = Mat('planta', '#4a6b34', .8, var=.15); FL = Mat('flor', '#b8323f', .8, var=.1); RO = Mat('rotulo', '#23475c', .5, var=.02)
M = lambda m: m.m
def pared(ox, oy, hue, z=0):  # muro con huecos rectangulares (x0,y0,x1,y1)
    xs = sorted({0, C, *[h[0] for h in hue], *[h[2] for h in hue]}); ys = sorted({0, C, *[h[1] for h in hue], *[h[3] for h in hue]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(ys, ys[1:]):
            if not any(h[0] <= a and b <= h[2] and h[1] <= c and d <= h[3] for h in hue): caja(ox + a, oy + c, -.3, ox + b, oy + d, z, M(MU))
def rect(x0, y0, x1, y1, g, z0, z1, m, bi=.006):
    caja(x0, y0, z0, x1, y0 + g, z1, M(m), bi); caja(x0, y1 - g, z0, x1, y1, z1, M(m), bi); caja(x0, y0 + g, z0, x0 + g, y1 - g, z1, M(m), bi); caja(x1 - g, y0 + g, z0, x1, y1 - g, z1, M(m), bi)
def ventana(x0, y0, x1, y1, m=BL, z=-.2, hojas=2, trav=1):
    caja(x0, y0, z - .06, x1, y1, z - .03, M(CR)); rect(x0, y0, x1, y1, .06, z - .04, z + .03, m)
    for i in range(1, hojas): x = x0 + (x1 - x0) * i / hojas; caja(x - .045, y0, z - .04, x + .045, y1, z + .035, M(m), .006)
    for i in range(1, trav + 1): y = y0 + (y1 - y0) * i / (trav + 1); caja(x0, y - .018, z - .04, x1, y + .018, z + .015, M(m))
def postigo(x0, y0, x1, y1, m, z=.03):
    rect(x0, y0, x1, y1, .055, z, z + .045, m); n = int((y1 - y0) / .06)
    for i in range(n): y = y0 + .05 + (y1 - y0 - .1) * (i + .5) / n; o = caja(x0 + .05, y - .024, z + .006, x1 - .05, y + .024, z + .018, M(m)); 
def recerco(x0, y0, x1, y1, m=BL, g=.11, z=.035): caja(x0 - g, y0, -.02, x0, y1, z, M(m), .008); caja(x1, y0, -.02, x1 + g, y1, z, M(m), .008); caja(x0 - g, y1, -.02, x1 + g, y1 + g, z + .01, M(m), .008)
def reja(x0, y0, x1, y1, z=.09, s=.115):
    n = round((x1 - x0) / s)
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; cil((x, y0, z), (x, y1, z), .011, M(HI), 6)
    for y in (y0 + .06, (y0 + y1) / 2, y1 - .06): caja(x0 - .03, y - .014, z - .012, x1 + .03, y + .014, z + .012, M(HI))
    for i in range(n): x = x0 + (x1 - x0) * (i + .5) / n; bpy.ops.mesh.primitive_torus_add(major_radius=s * .36, minor_radius=.008, major_segments=14, minor_segments=5, location=(x, (y0 + y1) / 2 + .09, z)); bpy.context.object.data.materials.append(M(HI))
def macetas(ox, y, xs, z=.2):
    for x in xs:
        cil((ox + x, y, z), (ox + x, y + .17, z), .075, M(BA), 12, .1)
        for _ in range(26): p = (ox + x + R.gauss(0, .09), y + .22 + R.gauss(0, .06), z + R.gauss(0, .07)); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=R.uniform(.02, .045), location=p); bpy.context.object.data.materials.append(M(FL if R.random() < .42 else PL))
def zocalo(ox, oy, hue, h=.85, m=MU2):
    xs = [0] + [v for q in hue for v in (q[0], q[2])] + [C]
    for a, b in zip(xs[::2], xs[1::2]):
        if b - a > .02: caja(ox + a, oy, -.1, ox + b, oy + h, .03, M(m), .006)
def cuarterones(x0, y0, x1, y1, m, fil=4, z=-.12):
    caja(x0, y0, z - .05, x1, y1, z, M(m)); n = 2; w = (x1 - x0) / n; h = (y1 - y0) / fil
    for i in range(n):
        for j in range(fil): caja(x0 + i * w + .05, y0 + j * h + .05, z - .02, x0 + (i + 1) * w - .05, y0 + (j + 1) * h - .05, z + .03, M(m), .02)
    caja((x0 + x1) / 2 - .008, y0, z - .02, (x0 + x1) / 2 + .008, y1, z + .012, M(OS))
def cel(k): return (k % 4) * C, (k // 4) * C
# --- fila 0: planta baja ---
ox, oy = cel(0); h = (.85, 0, 2.25, 2.55); pared(ox, oy, [h]); zocalo(ox, oy, [h]); cuarterones(ox + .85, oy, ox + 2.25, oy + 2.15, MA); recerco(ox + .85, oy, ox + 2.25, oy + 2.55, PI, .17, .06); caja(ox + .85, oy + 2.15, -.2, ox + 2.25, oy + 2.22, -.06, M(MA)); ventana(ox + .85, oy + 2.2, ox + 2.25, oy + 2.55, MA, -.14, 3, 0)
for i in range(5):
    for x in (1.2, 1.9): bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=.026, location=(ox + x, oy + .27 + i * .43, -.08)); bpy.context.object.data.materials.append(M(LA))
ox, oy = cel(1); h = (.95, .75, 2.15, 2.4); pared(ox, oy, [h]); zocalo(ox, oy, [(9, 0, 9, 0)][:0], .7); recerco(ox + .95, oy + .75, ox + 2.15, oy + 2.4); ventana(ox + .95, oy + .75, ox + 2.15, oy + 2.4, MA, -.2, 2, 2); caja(ox + .8, oy + .66, 0, ox + 2.3, oy + .75, .16, M(PI), .01); reja(ox + .97, oy + .76, ox + 2.13, oy + 2.38, .12)
ox, oy = cel(2); h = (.2, 0, 2.9, 2.45); pared(ox, oy, [h]); caja(ox + .2, oy, -.25, ox + 1.95, oy + .5, -.05, M(PI), .01); ventana(ox + .2, oy + .5, ox + 1.95, oy + 2.45, AL, -.1, 1, 0); ventana(ox + 2.0, oy, ox + 2.9, oy + 2.45, AL, -.16, 1, 0); caja(ox + .1, oy + 2.45, -.02, ox + 3.0, oy + 2.95, .1, M(RO), .012); caja(ox + .5, oy + 2.62, .1, ox + 2.6, oy + 2.78, .12, M(BL), .01); cil((ox + 2.12, oy + .85, -.08), (ox + 2.12, oy + 1.35, -.08), .018, M(AL))
for i in range(5): caja(ox + .4 + i * .3, oy + .55, -.128, ox + .6 + i * .3, oy + .85 + .2 * (i % 3), -.122, M([TE, AZ, LA, TB, VE][i]))
ox, oy = cel(3); h = (.3, 0, 2.8, 2.5); pared(ox, oy, [h]); recerco(ox + .3, oy, ox + 2.8, oy + 2.5, PI, .1, .03)
for i in range(25): caja(ox + .3, oy + i * .1, -.16, ox + 2.8, oy + .092 + i * .1, -.11, M(AL), .02)
# --- fila 1: plantas altas del casco ---
ox, oy = cel(4); h = (.95, .12, 2.15, 2.45); pared(ox, oy, [h]); recerco(ox + .95, oy + .12, ox + 2.15, oy + 2.45); ventana(ox + .95, oy + .12, ox + 2.15, oy + 2.45, BL, -.2, 2, 3); postigo(ox + .3, oy + .14, ox + .9, oy + 2.43, VE); postigo(ox + 2.2, oy + .14, ox + 2.8, oy + 2.43, VE); caja(ox + .75, oy + 2.56, 0, ox + 2.35, oy + 2.66, .12, M(BL), .015)
ox, oy = cel(5); h = (1.0, .85, 2.1, 2.35); pared(ox, oy, [h]); recerco(ox + 1.0, oy + .85, ox + 2.1, oy + 2.35); ventana(ox + 1.0, oy + .85, ox + 2.1, oy + 2.35, MA, -.2, 2, 2); caja(ox + .85, oy + .75, 0, ox + 2.25, oy + .85, .2, M(BL), .012); macetas(ox, oy + .85, (1.12, 1.4, 1.7, 1.98), .1)
ox, oy = cel(6); h = (.8, .12, 2.3, 2.4); pared(ox, oy, [h]); ventana(ox + .8, oy + .12, ox + 2.3, oy + 2.4, BL, -.2, 2, 0); recerco(ox + .8, oy + .12, ox + 2.3, oy + 2.4, PI, .08, .02)
for i in range(18): caja(ox + .86, oy + 1.5 + i * .05, -.17, ox + 2.24, oy + 1.546 + i * .05, -.145, M(PER), .008)
ox, oy = cel(7); pared(ox, oy, []); caja(ox + .55, oy + .1, 0, ox + 2.55, oy + .3, .5, M(BL), .02); caja(ox + .5, oy + 2.6, 0, ox + 2.6, oy + 2.8, .55, M(BL), .03); caja(ox + .6, oy + .3, .1, ox + 2.5, oy + 2.6, .4, M(CR)); rect(ox + .58, oy + .3, ox + 2.52, oy + 2.6, .08, .1, .47, BL)
for i in range(1, 4): caja(ox + .58 + i * .485 - .03, oy + .3, .3, ox + .58 + i * .485 + .03, oy + 2.6, .45, M(BL), .006)
for y in (.95, 1.95): caja(ox + .6, oy + y, .3, ox + 2.5, oy + y + .05, .44, M(BL), .006)
# --- fila 2: bloques modernos ---
ox, oy = cel(8); h = (.2, .85, 2.9, 2.35); pared(ox, oy, [h]); ventana(ox + .2, oy + .85, ox + 2.9, oy + 2.35, AL, -.12, 3, 0); caja(ox, oy, -.02, ox + C, oy + .16, .06, M(PI), .008); caja(ox + .15, oy + .8, -.05, ox + 2.95, oy + .85, .07, M(AL))
for i in range(12): caja(ox + .26, oy + 1.72 + i * .05, -.1, ox + 1.07, oy + 1.766 + i * .05, -.08, M(PER), .006)
ox, oy = cel(9); h = (.1, .1, 3.0, 2.6); pared(ox, oy, [h]); ventana(ox + .1, oy + .1, ox + 3.0, oy + 2.6, AL, -.24, 4, 0); caja(ox, oy, -.1, ox + C, oy + .12, .12, M(PI), .01); caja(ox + .02, oy + .2, .06, ox + 3.08, oy + 1.05, .08, M(Mat('vidrio', '#7f9a9c', .08, cristal=.6, var=.02))); caja(ox, oy + 1.05, .04, ox + C, oy + 1.1, .11, M(AL), .01)
for i in range(9): caja(ox + .1 + i * .322, oy + 2.1, .02 + 0, ox + .1 + (i + 1) * .322, oy + 2.6, .1, M(TE if i % 2 else TB), .004)
ox, oy = cel(10); h = [(.35, .85, 1.35, 2.3), (1.85, .85, 2.8, 2.3)]; pared(ox, oy, h); [ventana(ox + q[0], oy + q[1], ox + q[2], oy + q[3], AL, -.14, 2, 0) for q in h]; caja(ox, oy, -.02, ox + C, oy + .16, .06, M(PI), .008)
caja(ox + .4, oy + .25, .02, ox + 1.15, oy + .75, .3, M(BL), .03); rect(ox + .5, oy + .3, ox + .95, oy + .7, .02, .3, .31, AL)
for i in range(9): caja(ox + .52, oy + .33 + i * .04, .29, ox + .93, oy + .345 + i * .04, .31, M(HI))
ox, oy = cel(11); h = (.4, 0, 2.7, 2.6); pared(ox, oy, [h]); caja(ox, oy, -.02, ox + .4, oy + C, .05, M(PI), .01); caja(ox + 2.7, oy, -.02, ox + C, oy + C, .05, M(PI), .01); ventana(ox + .4, oy, ox + 1.15, oy + 2.6, AL, -.28, 1, 0); ventana(ox + 1.2, oy, ox + 2.7, oy + 2.6, AL, -.28, 2, 0); caja(ox + .15, oy + 1.2, .05, ox + .3, oy + 1.65, .08, M(AL), .01)
# --- fila 3: varios ---
ox, oy = cel(12); pared(ox, oy, []); 
ox, oy = cel(13); pared(ox, oy, []); zocalo(ox, oy, [], .85)
ox, oy = cel(14); h = (.95, .9, 2.15, 2.1); pared(ox, oy, [h]); ventana(ox + .95, oy + .9, ox + 2.15, oy + 2.1, MA, -.2, 2, 1); reja(ox + .97, oy + .92, ox + 2.13, oy + 2.08, .05)
ox, oy = cel(15); h = (.15, 0, 2.95, 2.4); pared(ox, oy, [h]); [ventana(ox + .15 + i * .93, oy, ox + 1.05 + i * .93, oy + 2.4, MA, -.18, 1, 2) for i in range(3)]; caja(ox, oy + 2.4, 0, ox + C, oy + 2.75, .04, M(VE), .01); caja(ox + .6, oy + 2.5, .04, ox + 2.5, oy + 2.65, .06, M(LA), .01)
for i in range(3): caja(ox + .2 + i * .93, oy + .02, -.155, ox + 1.0 + i * .93, oy + .75, -.12, M(MA), .02)
render_mapas('fachadas', 4 * C, 2 * C, 2 * C, 2048)
c, n, k = (np.array(Image.open(f'{TMP}/fachadas_{s}.png').convert('RGB')) for s in ('color', 'normal', 'masc'))
Image.fromarray(c).save(f'{SAL}/f_c.webp', quality=88, method=6); n[..., 2] = k[..., 0]; Image.fromarray(n).save(f'{SAL}/f_n.webp', quality=88, method=6); k[..., 0] = 0; Image.fromarray(k).resize((1024, 1024)).save(f'{SAL}/f_m.webp', quality=88, method=6); print('fachadas ok')
