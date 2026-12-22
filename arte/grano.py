"""Grano fino periódico para las superficies que salen lisas del render (pasar tras superficies.py)."""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/'); T = os.environ.get('ARTE_TMP', '/tmp'); N = 1024; R = np.random.default_rng(4)
def ru(s): a = gaussian_filter(R.standard_normal((N, N)), s, mode='wrap'); return a / a.std()
def fbm(s0, n=6, p=.55): return sum(ru(max(.5, s0 / 2 ** i)) * p ** i for i in range(n)) / sum(p ** i for i in range(n)) * 1.6
def riscos(s0, n=5): return sum((1 - np.abs(ru(s0 / 2 ** i))) * .55 ** i for i in range(n)) / 2
def guarda(n, c, h, rug, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(dx * dx + dy * dy + 1); nm = np.stack([-dx * z * .5 + .5, dy * z * .5 + .5, np.clip(rug, 0, 1)], -1)
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(D + f's_{n}_c.webp', quality=82, method=6); Image.fromarray((nm * 255).astype(np.uint8)).save(D + f's_{n}_n.webp', quality=86, method=6); print(n, c.mean((0, 1)).round(2))
base = lambda n: np.asarray(Image.open(f'{T}/{n}_color.png').convert('RGB').resize((N, N)), np.float32) / 255
g = ru(.8); p = ru(1.7); gr = np.clip(p - .9, 0, 2)  # asfalto: árido, manchas, grietas selladas y parches
c = base('asfalto') * (1 + .085 * g + .055 * p + .09 * fbm(60))[..., None] + gr[..., None] * np.array([.05, .047, .042]); v = np.abs(ru(70)); gx = np.exp(-(v / .012) ** 2) * (ru(90) > .3); c *= 1 - .5 * gx[..., None]; c *= (1 - .13 * np.clip(ru(45) - 1.1, 0, 1))[..., None]; guarda('asfalto', c, p * .8 + g * .5 - gx * 3, .86 + .06 * g - .3 * gx, .33)
c = base('hormigon') * (1 + .06 * g + .07 * fbm(80))[..., None]; po = np.clip(ru(1.6) - 2.3, 0, 1); c *= 1 - .5 * po[..., None]; guarda('hormigon', c, fbm(8) * .6 + g * .2 - po * 5, .82 + .04 * g, .22)
c = base('enlucido') * (1 + .035 * g + .05 * fbm(50) + .03 * fbm(6))[..., None]; guarda('enlucido', c, fbm(14) * 1.6 + g * .22, .85 + .03 * g, .2)
o = np.sin(np.arange(N)[:, None] / N * 2 * np.pi * 26 + ru(60) * 1.8 + ru(22) * .5); c = base('arena') * (1 + .1 * g + .05 * p + .05 * o)[..., None]; guarda('arena', c, o * 2.2 + g * .6 + fbm(20), .92 + .03 * g, .22)
h = fbm(10); pi = np.clip(ru(3) - 1.3, 0, 1.5); c = base('tierra') * (1 + .12 * g + .16 * h + .1 * fbm(70))[..., None]; c = c * (1 - np.clip(pi, 0, 1)[..., None]) + np.clip(pi, 0, 1)[..., None] * np.array([.62, .53, .42]) * (1 + .1 * g)[..., None]; guarda('tierra', c, h * 1.8 + pi * 5 + g * .5, .93 - .1 * pi, .3)
y = np.arange(N)[:, None] / N; r1 = riscos(70); es = np.sin(2 * np.pi * (y * 7) + ru(80) * 1.7); h = r1 * 9 + es * 1.3 + fbm(30) * 3; hn = (h - h.min()) / np.ptp(h); cav = np.clip(h - gaussian_filter(h, 10, mode='wrap'), -3, 3) / 3; t = np.clip(.5 + .3 * es + .3 * fbm(40), 0, 1)[..., None]
c = (np.array([.47, .43, .37]) * (1 - t) + np.array([.62, .56, .47]) * t) * (.86 + .5 * cav + .1 * g)[..., None]; li = np.clip(ru(18) - 1.2, 0, 1)[..., None] * .5; c = c * (1 - li) + li * np.array([.5, .5, .33]); guarda('roca', c, h * 1.6 + g * .3, .88 + .05 * g, .55)
