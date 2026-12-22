"""Superficies repetibles: color, normales y rugosidad. Cada una cubre T metros."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from comun import *; import comun
import numpy as np
from PIL import Image
PX = 1024; R = random.Random(7)
def plano(T, m, sub=0, disp=None):
    n = sub or 1; E = T * .1; vs = []; A = T + 2 * E
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = -E + A * i / n, -E + A * j / n; vs.append((x, y, disp(x, y) if disp else 0))
    return malla('p', vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m.m, bool(disp))
def rep(T, f):  # dibuja la pieza en las repeticiones vecinas para que el borde case
    def g(x, y, *a):
        for ox in (-T, 0, T):
            for oy in (-T, 0, T):
                if -T * .3 < x + ox < T * 1.3 and -T * .3 < y + oy < T * 1.3: f(x + ox, y + oy, *a)
    return g
def piezas(T, w, h, junta, mats, alto=.02, traba=.5, bis=.008, jit=.004):
    nx, ny = round(T / w), round(T / h); w, h = T / nx, T / ny
    for j in range(ny):
        for i in range(nx):
            m = R.choice(mats); z = R.uniform(0, jit * 2); x = i * w + (traba * w if j % 2 else 0); y = j * h
            def f(x, y): caja(x + junta / 2, y + junta / 2, -.05, x + w - junta / 2, y + h - junta / 2, alto + z, m.m, bis)
            rep(T, f)(x, y)
def hacer(n, T, f):
    limpia(12); Mat.todos.clear(); comun.AO_DIST = T * .05; f(T); render_mapas(n, T, T / 2, T / 2, PX)
def asfalto(T): plano(T, Mat('a', '#6e6c69', .88, var=.05, esc=1.2, relieve=.012, resc=42, color2='#54524f', tile=T))
def acera(T): plano(T, Mat('j', '#6f675b', .95, tile=T)); piezas(T, .4, .4, .012, [Mat('b%d' % i, c, .82, var=.05, esc=9, relieve=.003, resc=60, tile=T) for i, c in enumerate(['#b9ae9c', '#b3a794', '#c0b6a5'])], traba=0, bis=.006, jit=.003)
def adoquin(T): plano(T, Mat('j', '#5a5146', .95, tile=T)); piezas(T, .2, .14, .016, [Mat('b%d' % i, c, .72, var=.06, esc=14, relieve=.008, resc=40, tile=T) for i, c in enumerate(['#8b857b', '#7a756d', '#989084', '#857a6c'])], alto=.03, bis=.022, jit=.008)
def sillar(T): plano(T, Mat('j', '#9a8a6c', .95, tile=T)); piezas(T, .8, .4, .014, [Mat('b%d' % i, c, .88, var=.05, esc=4, relieve=.014, resc=18, color2=d, tile=T) for i, (c, d) in enumerate([('#cbb58c', '#a9926a'), ('#c3ab80', '#9d865f'), ('#d3c09a', '#b39c73')])], bis=.012, jit=.006)
def ladrillo(T): plano(T, Mat('j', '#b8a88e', .95, relieve=.004, tile=T)); piezas(T, .25, .0625, .012, [Mat('b%d' % i, c, .86, var=.06, esc=20, relieve=.004, resc=70, tile=T) for i, c in enumerate(['#a5583c', '#b0664a', '#964c34', '#b87456'])], alto=.012, bis=.004, jit=.002)
def rasilla(T): plano(T, Mat('j', '#9b8670', .95, tile=T)); piezas(T, .25, .125, .01, [Mat('b%d' % i, c, .85, var=.06, esc=16, relieve=.003, resc=60, tile=T) for i, c in enumerate(['#b0785a', '#bd8868', '#a36c50'])], alto=.01, bis=.004, jit=.002)
def teja(T):
    ms = [Mat('t%d' % i, c, .84, var=.08, esc=7, relieve=.004, resc=50, color2=d, tile=T) for i, (c, d) in enumerate([('#b5653f', '#7d4a32'), ('#c27a4f', '#94603f'), ('#a65837', '#6d5a3f'), ('#c98a5e', '#8d5a3c')])]; plano(T, Mat('f', '#5a3a2a', .95, tile=T))
    w = T / 10; l = T / 6
    def tj(x, y, cob, m, dz):
        n = 8; vs = []; fs = []; r = w * (.56 if cob else .5)
        for k, yy in enumerate((y - l * .14, y + l)):
            rr = r * (1.0 if (k == 0) == cob else .84); z0 = (.075 if cob else .06) + (.035 if k == 0 else 0) + dz
            for lay in (0, .014):
                for i in range(n + 1): a = math.pi * i / n; vs.append((x - math.cos(a) * (rr - lay), yy, z0 + (math.sin(a) * (rr - lay) if cob else -math.sin(a) * (rr - lay) * .7)))
        q = n + 1
        for i in range(n): fs.append((i, i + 1, 2 * q + i + 1, 2 * q + i)); fs.append((i, q + i, q + i + 1, i + 1))
        malla('t', vs, fs if not cob else [f[::-1] for f in fs][::1], m.m, True)
    for j in range(6):
        for i in range(10):
            a, b = R.choice(ms), R.choice(ms); d = R.uniform(0, .008); rep(T, lambda x, y: tj(x, y, False, a, 0))(i * w, j * l); rep(T, lambda x, y: tj(x, y, True, b, d))((i + .5) * w, j * l)
def enlucido(T): plano(T, Mat('e', '#d9d4c8', .92, var=.02, esc=1.3, relieve=.006, resc=9, color2='#c6bfb0', tile=T))
def hormigon(T): plano(T, Mat('e', '#a8a49b', .88, var=.03, esc=2.2, relieve=.004, resc=22, color2='#8b877e', tile=T))
def hierba(T):
    ms = [Mat('h%d' % i, c, .9, var=.1, esc=5, tile=T, ao=.8) for i, c in enumerate(['#7d8a45', '#94964f', '#6b7a3a', '#aaa35c', '#b5a868'])]; plano(T, Mat('s', '#6d5c42', .95, relieve=.02, resc=10, tile=T))
    for m in ms:
        vs, fs = [], []
        for _ in range(4200):
            x, y, a, l = R.random() * T, R.random() * T, R.random() * 6.28, R.uniform(.05, .13); w = .005; z = R.uniform(.0, .03)
            for ox in (-T, 0, T):
                for oy in (-T, 0, T):
                    X, Y = x + ox, y + oy
                    if -.2 < X < T + .2 and -.2 < Y < T + .2: k = len(vs); c, s = math.cos(a), math.sin(a); vs += [(X - s * w, Y + c * w, z), (X + s * w, Y - c * w, z), (X + c * l, Y + s * l, z + l * .7)]; fs.append((k, k + 1, k + 2))
        malla('h', vs, fs, m.m)
def grano(T, base, ms, n, r0, r1, rel):
    plano(T, base); 
    for m in ms:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); me = bpy.context.object.data; me.materials.append(m.m); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); bpy.data.objects.remove(bpy.context.object)
        for _ in range(n):
            r = r0 + (r1 - r0) * R.random() ** 3; e = (r * R.uniform(.7, 1.3), r * R.uniform(.7, 1.3), r * .6); ro = R.random() * 6
            def f(x, y): o = bpy.data.objects.new('g', me); o.location = (x, y, 0); o.scale = e; o.rotation_euler = (0, 0, ro); bpy.context.collection.objects.link(o)
            rep(T, f)(R.random() * T, R.random() * T)
def tierra(T): grano(T, Mat('s', '#a07a55', .95, var=.05, esc=1.6, relieve=.03, resc=8, color2='#83603f', tile=T), [Mat('g', '#a98c6c', .9, tile=T), Mat('g2', '#8b6c4e', .9, tile=T)], 260, .006, .035, 0)
def arena(T): plano(T, Mat('s', '#dcc597', .93, var=.02, esc=1.1, relieve=.03, resc=3.2, color2='#cdb382', tile=T))
def roca(T):
    m = Mat('r', '#94897a', .9, var=.0, esc=1.1, relieve=.05, resc=6, color2='#6f655a', tile=T); q = 2 * math.pi / T
    def d(x, y): p = Vector((math.cos(x * q), math.sin(x * q), math.cos(y * q))); w = math.sin(y * q); v = noise.voronoi(Vector((p.x * 1.4 + w * .9, p.y * 1.4 - w * .6, p.z * 1.4 + w)))[0]; return (v[1] - v[0]) * T * .16 + noise.fractal(p * 1.7 + Vector((w, w * .5, -w)), 1, 2, 5) * T * .05
    plano(T, m, 300, d)
def madera(T): plano(T, Mat('j', '#2a1d12', .95, tile=T)); piezas(T, T, T / 8, .012, [Mat('b%d' % i, c, .75, var=.08, esc=3, relieve=.006, resc=20, tile=T) for i, c in enumerate(['#8a6a48', '#7a5b3b', '#96754f'])], traba=0, bis=.006)
L = [('asfalto', 4, asfalto), ('acera', 3.2, acera), ('adoquin', 2, adoquin), ('teja', 2.4, teja), ('sillar', 3.2, sillar), ('enlucido', 4, enlucido), ('ladrillo', 2, ladrillo), ('rasilla', 2, rasilla), ('hierba', 2.5, hierba), ('tierra', 3, tierra), ('arena', 4, arena), ('roca', 6, roca), ('madera', 2, madera), ('hormigon', 4, hormigon)]
if __name__ == '__main__':
    q = sys.argv[1:]; 
    for n, T, f in L:
        if q and n not in q: continue
        hacer(n, T, f); c, nn, k = (Image.open(f'{TMP}/{n}_{s}.png').convert('RGB') for s in ('color', 'normal', 'masc')); a = np.array(nn); a[..., 2] = np.array(k)[..., 0]; c.save(f'{SAL}/s_{n}_c.webp', quality=86, method=6); Image.fromarray(a).save(f'{SAL}/s_{n}_n.webp', quality=86, method=6); print(n, 'ok', flush=True)
