"""참고 그림을 실제 도트 칸으로 다시 찍는다: python3 tools/pixel.py <참고 그림 폴더> <저장 폴더> [인물 id …]
한 칸(4px)마다 대표색 하나를 고르고, 색 수를 줄이고, 배경을 비우고, 잘린 정수리를 이어 그린다."""
import sys
from collections import deque
import numpy as np
from PIL import Image

SRC = {'siheon': '77540cb2', 'jaeo': '8ca75dbd', 'gyubin': 'c64a3841', 'hyeonjun': 'aeac8f60', 'hwayoung': '0f4dbea1', 'yuchan': '2bab546d', 'junseo': '9e5d4b78', 'jaemin': 'afdcca51', 'designer': '0843a7ad', 'boss': 'aa9f1bca', 'chief': 'b49efdca', 'fanmanager2': 'ac2b530a', 'manager': 'fdabd1e4'}
CELL, COLORS, CAP = 4, 40, 12
INK = (28, 22, 44)

def grid(im):
    a = np.asarray(im.convert('RGB')).astype(int)
    h, w = a.shape[0] // CELL, a.shape[1] // CELL
    c = a[:h * CELL, :w * CELL].reshape(h, CELL, w, CELL, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, -1, 3)
    # 칸 안에서 나머지와 가장 가까운 색을 대표색으로 (섞이지 않아 선이 또렷하다)
    d = np.abs(c[:, :, :, None] - c[:, :, None]).sum((3, 4))
    return np.take_along_axis(c, d.argmin(2)[:, :, None, None], 2)[:, :, 0]

def flat(g, alpha):
    """색 줄이기. 넓은 면적에 밀려 피부나 입술색이 죽지 않게 면적은 제곱근으로만 센다"""
    px = g[alpha].astype(float); u, inv, n = np.unique((px // 6).astype(int), axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel(); u = np.stack([np.bincount(inv, px[:, i]) / n for i in range(3)], 1); wt = np.sqrt(n)
    c = [u[wt.argmax()]]; d = ((u - c[0]) ** 2).sum(1)
    for _ in range(COLORS - 1):
        c.append(u[(d * wt).argmax()]); d = np.minimum(d, ((u - c[-1]) ** 2).sum(1))
    c = np.array(c)
    for _ in range(12):
        k = ((u[:, None] - c) ** 2).sum(2).argmin(1)
        for i in range(COLORS):
            if (k == i).any(): c[i] = np.average(u[k == i], axis=0, weights=wt[k == i])
    out = g.copy(); out[alpha] = c[k][inv].round(); return out.astype('uint8')

def parts(mask):
    seen = np.zeros_like(mask); h, w = mask.shape
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]: continue
        q, out = deque([(y, x)]), []; seen[y, x] = True
        while q:
            i, j = q.popleft(); out.append((i, j))
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < h and 0 <= b < w and mask[a, b] and not seen[a, b]: seen[a, b] = True; q.append((a, b))
        yield out

def redraw(name, im):
    g = grid(im); h, w, _ = g.shape
    bg = np.median(np.concatenate([g[:60, :50].reshape(-1, 3), g[:60, -50:].reshape(-1, 3)]), 0)
    dist = np.abs(g - bg).sum(2)
    alpha = np.ones((h, w), bool)
    for p in parts(dist < 30):
        ys, xs = zip(*p)
        edge = min(xs) == 0 or max(xs) == w - 1 or min(ys) == 0
        if edge or (name not in ('jaeo', 'jaemin') and len(p) > 3 and max(ys) < h * .55 and np.mean([dist[i] for i in p]) < 20): alpha[ys, xs] = False
    for p in parts(alpha & (dist < 46)):         # 머리카락 고리 안쪽에 갇힌 배경
        ys, xs = zip(*p); m = np.mean([dist[i] for i in p])
        if max(ys) < h * .5 and (len(p) > 14 and m < 13 if name == 'jaeo' else len(p) > 8 and m < 27): alpha[ys, xs] = False
    for p in parts(alpha):                       # 떨어져 나온 점 지우기
        if len(p) < 40: ys, xs = zip(*p); alpha[ys, xs] = False
    g = flat(g, alpha)
    out = np.zeros((h + CAP, w, 4), 'uint8'); out[CAP:, :, :3] = g; out[CAP:, :, 3] = alpha * 255
    xs = np.nonzero(alpha[0])[0]                 # 잘린 정수리 이어 그리기
    if len(xs) > 12:
        runs = np.split(xs, np.nonzero(np.diff(xs) > 6)[0] + 1); xs = max(runs, key=len); x0, x1 = xs.min(), xs.max()
        cx, r = (x0 + x1) / 2, (x1 - x0) / 2 + .5; top = max(3, min(CAP - 2, int(r * .2)))
        area = g[:14, x0:x1 + 1][alpha[:14, x0:x1 + 1]]; lum = area.sum(1); tone = [area[lum.argsort()[int(len(lum) * t)]] for t in (.3, .55, .78)]
        for x in range(x0, x1 + 1):              # 가운데가 높은 완만한 곡선. 결은 가르마에서 바깥으로 흐르게
            t = (x - cx) / r; hh = top * max(0, 1 - abs(t) ** 2.2) ** .8
            for k in range(1, int(round(hh)) + 1):
                strand = int(abs(x - cx) * .9 + k * 1.6) % 7
                c = INK if k == int(round(hh)) else tone[0] if strand < 2 else tone[2] if strand == 4 else tone[1]
                out[CAP - k, x, :3] = c; out[CAP - k, x, 3] = 255
    return Image.fromarray(out)

def save(im, path):
    a = np.asarray(im).copy(); a[a[:, :, 3] == 0] = 0
    u, inv = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    out = Image.fromarray(inv.reshape(a.shape[:2]).astype('uint8')); out.putpalette(u[:, :3].tobytes())
    out.save(path, optimize=True, transparency=bytes(u[:, 3]))

if __name__ == '__main__':
    for n, f in SRC.items():
        if len(sys.argv) > 3 and n not in sys.argv[3:]: continue
        save(redraw(n, Image.open(f'{sys.argv[1]}/{f}-image.png')), f'{sys.argv[2]}/{n}.png')
