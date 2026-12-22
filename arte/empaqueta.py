"""Último paso: pasa coches.glb, plantas.glb y gente.bin a JSON con números enteros y borra los originales."""
import json, os, struct, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/')
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4); MX = {'u1': 255, '<u2': 65535, 'i1': 127, '<i2': 32767}
def ent(a, k): return np.round(np.asarray(a, np.float64) * k).astype(int).ravel().tolist()
def guarda(n, o):
    with open(D + n, 'w') as f: json.dump(o, f, separators=(',', ':'))
    print(n, os.path.getsize(D + n) // 1024, 'KB')
def glb(n):
    b = open(D + n + '.glb', 'rb').read(); l = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + l]); base = 28 + l; r = {}
    def ac(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; q = np.frombuffer(b, t, a['count'] * NC[a['type']], base + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1); return q / MX[t] if a.get('normalized') else q
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        r[nd['name']] = []
        for p in j['meshes'][nd['mesh']]['primitives']:
            A = p['attributes']; m = j['materials'][p['material']] if 'material' in p else {}; q = dict(mat=m.get('name', ''), base=[round(x, 4) for x in m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1])[:3]], pos=ent(ac(A['POSITION']), 2000), nor=ent(ac(A['NORMAL']), 100), idx=ent(ac(p['indices']), 1))
            if n == 'plantas': q['uv'] = ent(ac(A['TEXCOORD_0']), 8192); q['col'] = ent(ac(A['COLOR_0'])[:, :3], 200)
            r[nd['name']].append(q)
    guarda('m_' + n + '.json', r); os.remove(D + n + '.glb')
glb('coches'); glb('plantas')
b = open(D + 'gente.bin', 'rb').read(); l = struct.unpack_from('<I', b)[0]; h = json.loads(b[4:4 + l]); base = 4 + l; m = {}
for n, (nv, ni, o) in h['m'].items():
    g = lambda t, i, k: np.frombuffer(b, t, k, base + o[i]); m[n] = dict(pos=ent(g('<i2', 0, nv * 3) / 8192, 4000), nor=ent(g('i1', 1, nv * 3) / 127, 100), col=g('u1', 2, nv * 3).tolist(), tin=g('u1', 3, nv).tolist(), hue=g('u1', 4, nv * 4).tolist(), pes=g('u1', 5, nv * 4).tolist(), idx=g('<u2', 6, ni).tolist())
guarda('m_gente.json', dict(huesos=h['huesos'], m=m)); os.remove(D + 'gente.bin')
