"""배경에 가벼운 움직임을 넣는다: python3 tools/pixel_live.py [이름 …]
assets/bg/<이름>.png를 읽어 달라지는 점만 담은 열여섯 장짜리 띠 <이름>_live.png를 만든다. 하늘이 있는 곳은 <이름>_sky.png(위: 구름을 걷어낸 하늘, 아래: 이어지는 구름)도 만든다.
원본 배경은 건드리지 않는다. 먼지, 김, 새처럼 흩날리는 것은 js/live.js가 그린다."""
import os
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd

K = 2                                                                # 움직임의 크기는 266×504칸을 기준으로 적고 K배로 찍는다
W, H, N, DIR = 266 * K, 504 * K, 16, os.path.join(os.path.dirname(__file__), '..', 'assets', 'bg')
TAU = 2 * np.pi; yy, xx = np.mgrid[:H, :W]; Y, X = yy / K, xx / K
lum = lambda g: g.sum(2) / 3
green = lambda g: (g[:, :, 1] > g[:, :, 2] + 8) & (g[:, :, 1] >= g[:, :, 0] - 12)
water = lambda g: (g[:, :, 2] > g[:, :, 0] + 22) & (g[:, :, 2] >= g[:, :, 1])
bright = lambda v: lambda g: lum(g) > v
every = lambda g: np.ones((H, W), bool)

def box(r): x0, y0, x1, y1 = r; return (xx >= x0 * W / 100) & (xx < x1 * W / 100) & (yy >= y0 * H / 100) & (yy < y1 * H / 100)

def move(f, g, m, dy, dx):
    """mask 안의 점만 mask 안에서 옮겨 온다. 가장자리가 찢어지지 않는다"""
    a, b = (yy - dy).clip(0, H - 1), (xx - dx).clip(0, W - 1); ok = m & m[a, b]; f[ok] = g[a, b][ok]

def sway(r, mask, ax=1., ay=0., kx=.12, ky=.08, hang=False, n=1):
    """바람: 자리마다 조금씩 늦게 흔들린다. hang이면 위쪽이 매달려 있다"""
    def go(f, g, t):
        m = box(r) & mask(g); s = np.sin(TAU * t * n / N + X * kx + Y * ky); e = ((yy - r[1] * H / 100) / ((r[3] - r[1]) * H / 100)).clip(0, 1) * 1.5 if hang else 1
        move(f, g, m, np.rint(K * ay * s).astype(int), np.rint(K * ax * s * e).astype(int))
    return go

def bob(r, mask, ay=1, n=1, ph=0.):
    """통째로 떠올랐다 가라앉는다"""
    return lambda f, g, t: move(f, g, box(r) & mask(g), int(np.rint(K * ay * np.sin(TAU * t * n / N + ph))), 0)

def ripple(r, mask, amp=1.2, k=.9, n=1):
    return lambda f, g, t: move(f, g, box(r) & mask(g), 0, np.rint(K * amp * np.sin(TAU * t * n / N + Y * k + np.sin(Y * .37) * 2)).astype(int))

def lit(f, m, v):
    v = np.rint(np.asarray(v) * 40) / 40; f[m] = np.clip(f[m] * (1 + (v[m] if v.ndim else v))[..., None] if v.ndim else f[m] * (1 + v), 0, 255)

def pulse(r, v=0, amp=.06, n=1, ph=0., soft=False):
    """불빛이 숨 쉬듯 밝아졌다 어두워진다. soft면 가운데서 바깥으로 옅어진다"""
    def go(f, g, t):
        s = amp * np.sin(TAU * t * n / N + ph); m = box(r) & (lum(g) > v); x0, y0, x1, y1 = r
        d = 1 - np.hypot((xx - (x0 + x1) * W / 200) / ((x1 - x0) * W / 200), (yy - (y0 + y1) * H / 200) / ((y1 - y0) * H / 200)) if soft else None
        lit(f, m & (d > 0) if soft else m, s * (d * 1.5).clip(0, 1) if soft else s)
    return go

def twinkle(r, v, amp=.35, part=1., seed=1, most=60 * K * K):
    """작은 불빛들이 제각각 깜빡인다"""
    def go(f, g, t):
        l, k = nd.label(box(r) & (lum(g) > v), np.ones((3, 3))); rng = np.random.default_rng(seed); ph, on, sp = rng.random(k + 1) * TAU, rng.random(k + 1) < part, rng.integers(1, 3, k + 1)
        s = amp * (np.sin(TAU * t * sp / N + ph) - .4) * on; s[0] = 0; s[np.bincount(l.ravel(), minlength=k + 1) > most] = 0      # 넓은 면까지 깜빡이면 얼룩처럼 보인다
        lit(f, l > 0, s[l])
    return go

def sweep(r, amp=.16, kx=.05, ky=.05, n=1, v=0):
    """화면이나 유리 위로 빛의 띠가 지나간다"""
    return lambda f, g, t: lit(f, box(r) & (lum(g) > v), amp * np.sin(TAU * t * n / N - X * kx - Y * ky))

def road(f, g, t):
    """차창 밖 가로등이 소실점에서 다가와 지나간다"""
    y0, y1, x0, x1 = 143 * K, 212 * K, 44 * K, 263 * K; sky = np.median(g[y0:y1, x0:x1].reshape(-1, 3), 0); lamp = np.zeros((H, W), bool)
    lamp[y0:y1, x0:x1] = True; pole = lamp & (Y < 222) & ((lum(g) > lum(sky[None, None])[0, 0] + 14)) & ~((X > 125) & (X < 172) & (Y < 168)); pole = nd.binary_dilation(pole, iterations=K) & lamp & (Y < 210)
    keep = nd.binary_opening((lum(g) < 100) & lamp, iterations=K); f[pole] = sky.astype(int); vx, vy = 150 * K, 212 * K
    for side in (1, -1):
        for i in range(7):
            z = i + 1 - t / N; q = 1 / z if z > .05 else 99; x, y = vx + side * 62 * K * q, vy - 34 * K * q - 1
            if not (x0 + 1 < x < x1 - 2 and y0 + 1 < y < y1 - 1): continue
            r = 2 * K if q > .75 else K if q > .3 else 1; xi, yi = int(round(x)), int(round(y)); base = int(vy + K * (6 * min(q, 1) - 2))
            pxs = slice(max(yi, y0), min(base, 210 * K)), slice(xi + side * r, xi + side * r + 1); f[pxs] = np.where((lum(g[pxs]) < 110)[..., None], sky * .62, f[pxs]).astype(int)
            halo = (np.hypot(xx - xi, yy - yi) < 2 * K + 3 * r) & lamp; f[halo] = (f[halo] * .7 + np.array([255, 176, 92]) * .3).astype(int)
            core = (abs(xx - xi) <= r) & (abs(yy - yi) <= max(0, r - 1)) & lamp; f[core] = (255, 236, 200)

TUBE = dict(v=200, amp=.05)
LIVE = {
    'basement': [pulse((28, 3, 88, 9), **TUBE), pulse((14, 19, 100, 24), ph=2, **TUBE), ripple((18, 65, 68, 100), bright(165)), sweep((12, 35, 65, 60), .06)],
    'booth': [twinkle((55, 37, 99, 49), 95, .4), pulse((48, 20, 66, 34), 90, .09, soft=True), twinkle((73, 33, 84, 40), 140, .25), sweep((44, 14, 100, 48), .05)],
    'car': [road, twinkle((50, 50, 68, 66), 70, .5)],
    'concert': [sway((0, 51, 100, 73), bright(95), 1.4, 0, .02, .02), twinkle((0, 26, 100, 51), 105, .5), twinkle((0, 56, 100, 73), 120, .16, seed=3), pulse((20, 13, 90, 21), 90, .14, n=2), ripple((0, 78, 100, 100), bright(70))],
    'dorm': [sway((0, 47, 38, 61), every, 1, 0, .02, .02, True), pulse((56, 3, 100, 9), **TUBE), sweep((52, 25, 78, 66), .05)],
    'fansign': [bob((0, 27, 27, 41), every, 1), bob((85, 27, 100, 41), every, 1, ph=1.8), twinkle((0, 5, 100, 17), 190, .1), ripple((8, 78, 92, 100), bright(165)), sway((0, 59, 100, 75), every, 1, 0, .05, 0, True)],
    'festival': [sway((0, 0, 49, 42), green, 1.2, .6), sway((66, 27, 100, 45), green, 1, .5), sway((0, 78, 100, 97), green, 1, 0, .3, .2), sway((0, 23, 100, 34), lambda g: ~water(g) & ~green(g), 0, 1, .1, 0), twinkle((22, 45, 84, 56), 105, .3), sway((20, 50, 82, 66), green, 1, .4)],
    'hall': [pulse((30, 4, 80, 10), **TUBE), pulse((38, 18, 74, 39), 190, .08, n=2, ph=1), ripple((42, 57, 68, 100), bright(150)), sweep((8, 4, 92, 55), .025)],
    'home': [pulse((66, 32, 100, 64), 60, .08, soft=True), pulse((59, 44, 73, 53), 120, .2, soft=True), sweep((40, 10, 88, 24), .07, v=130), pulse((30, 76, 100, 100), 100, .04)],
    'hospital': [sway((0, 3, 28, 61), every, 1.1, 0, .07, .02, True), sway((72, 46, 100, 54), green, 1), sweep((74, 16, 100, 52), .035), pulse((64, 3, 100, 8), **TUBE), pulse((28, 60, 100, 100), 185, .03)],
    'office': [pulse((28, 4, 88, 10), **TUBE), sway((48, 18, 100, 30), bright(120), 0, 1, 0, .02), sweep((48, 30, 82, 48), .04), ripple((80, 85, 98, 100), bright(160)), ripple((83, 41, 98, 50), water, 1, .5)],
    'practice_dark': [pulse((76, 42, 92, 66), 90, .1), ripple((78, 65, 92, 86), bright(60)), ripple((20, 66, 68, 100), bright(45)), sweep((12, 34, 66, 62), .12), pulse((28, 3, 90, 9), 60, .07)],
    'restaurant': [pulse((14, 0, 68, 20), 70, .1, soft=True), twinkle((47, 76, 76, 82), 110, .12, most=9999), pulse((0, 82, 100, 100), 130, .04), sweep((0, 15, 24, 36), .04, v=170)],
    'sea': [ripple((0, 39, 100, 76), water, 1.3, .8), twinkle((58, 49, 100, 60), 190, .12), bob((0, 34, 57, 60), lambda g: ~water(g) & (yy < .6 * H), 1), pulse((70, 29, 84, 35), 150, .15, n=2)],
    'stage': [sweep((30, 29, 100, 62), .22, .05, .06), sweep((0, 19, 17, 46), .2), sweep((17, 36, 29, 67), .2), pulse((10, 5, 56, 34), 45, .16), pulse((60, 5, 100, 34), 45, .16, ph=3), twinkle((22, 62, 90, 68), 150, .25), ripple((5, 75, 100, 94), bright(80), 1.4)],
    'street': [pulse((18, 12, 66, 34), 45, .1, n=2, soft=True), twinkle((0, 2, 25, 40), 100, .3, .5), twinkle((42, 25, 80, 60), 85, .5, .45), pulse((72, 30, 100, 80), 90, .05, ph=1), ripple((30, 64, 100, 90), bright(110), .8)],
    'studio': [twinkle((8, 49, 36, 56), 100, .4), twinkle((14, 82, 52, 92), 120, .4), pulse((80, 5, 100, 10), **TUBE), sway((72, 40, 100, 46), bright(75), 0, .8, .03, 0), sweep((38, 34, 54, 74), .08, v=110)],
    'theater': [sway((14, 27, 86, 56), every, 1.3, 0, .1, .015, True), sway((14, 20, 86, 27), every, 0, .8, .08, 0), pulse((8, 11, 24, 18), 90, .1, soft=True), pulse((44, 11, 64, 18), 90, .1, ph=2, soft=True), pulse((80, 11, 98, 18), 90, .1, ph=4, soft=True), pulse((16, 53, 86, 59), 90, .05)],
    'village': [sway((0, 22, 56, 42), green, 1, .4), sway((0, 46, 60, 74), lambda g: green(g) | (g[:, :, 0] > g[:, :, 1] + 40), 1, 0, .15, .1), sway((0, 70, 100, 100), green, 1, 0, .25, .2), sweep((18, 37, 72, 47), .05, v=130), sway((56, 40, 100, 50), green, 1)],
    'waiting': [twinkle((0, 21, 50, 62), 215, .1), pulse((0, 24, 50, 62), 110, .04), sway((66, 39, 100, 61), every, 1, 0, .05, .02, True), sweep((3, 28, 40, 55), .09), ripple((75, 78, 98, 100), bright(150))],
}
SKY = {'festival': 36, 'sea': 35, 'village': 15}

def index(im, colors=128):
    """투명까지 담은 팔레트 PNG"""
    a = np.asarray(im); q = Image.fromarray(a[:, :, :3]).quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); p = np.asarray(q).copy(); p[a[:, :, 3] == 0] = 255
    o = Image.fromarray(p, 'P'); o.putpalette((q.getpalette() + [0] * 768)[:768]); return o

def sky(name, g):
    ok = (g[:, :, 2] >= g[:, :, 0] - 4) & (lum(g) > 128) & (g[:, :, 2] > g[:, :, 1] + 3); ok &= yy < SKY[name] * H / 100
    if name == 'festival': ok &= ~nd.binary_dilation(box((0, 22, 100, 36)) & ((g[:, :, 0] > g[:, :, 2] + 8) | (lum(g) < 150)), iterations=4 * K) & ~(box((0, 29, 100, 36)))
    if name == 'village': ok &= (g[:, :, 2] > 190)
    l, k = nd.label(ok); ok = np.isin(l, [i for i in np.unique(l[:3]) if i] ) if k else ok
    fill = np.zeros((H, 3)); rows = np.nonzero(ok.any(1))[0]
    for y in rows: px = g[y, ok[y]]; fill[y] = np.median(px[px[:, 0] <= np.percentile(px[:, 0], 45)], 0)
    fill[rows] = nd.gaussian_filter1d(nd.median_filter(fill[rows], (21 * K - 1, 1)), 9 * K, axis=0); base = np.broadcast_to(fill[:, None], (H, W, 3)); far = np.abs(g - base).sum(2)
    cloud = ok & (g[:, :, 0] > base[:, :, 0] + 12) & (far > 26); l, k = nd.label(cloud, np.ones((3, 3))); cloud &= np.isin(l, 1 + np.nonzero(nd.sum(cloud, l, range(1, k + 1)) > 12 * K * K)[0])
    h = rows[-1] + 1; flat = np.dstack([base.astype('uint8'), ok * 255]).astype('uint8')[:h]; c = np.dstack([g, cloud * 255]).astype('uint8')[:h]
    index(Image.fromarray(np.vstack([np.hstack([flat, flat * 0]), np.hstack([c, c[:, ::-1]])]))).save(f'{DIR}/{name}_sky.png', optimize=True, transparency=255); return ok

def work(name):
    g = np.asarray(Image.open(f'{DIR}/{name}.png').convert('RGB')).astype(int); air = sky(name, g) if name in SKY else np.zeros((H, W), bool); out = []
    for t in range(N):
        f = g.copy()
        for e in LIVE[name]:
            e(f, f.copy(), t)
        out.append(np.dstack([f, ((f != g).any(2) & ~air) * 255]).astype('uint8'))
    index(Image.fromarray(np.vstack(out))).save(f'{DIR}/{name}_live.png', optimize=True, transparency=255)
    print(f'{name}: {np.mean([o[:, :, 3] > 0 for o in out]) * 100:.0f}% 움직임, {os.path.getsize(f"{DIR}/{name}_live.png") // 1024}KB')

if __name__ == '__main__':
    with Pool() as p: p.map(work, sys.argv[1:] or list(LIVE), 1)
