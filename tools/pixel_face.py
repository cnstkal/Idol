"""찍어 둔 인물 도트를 다듬어 다시 찍는다: python3 tools/pixel_face.py <예전 도트 폴더> <저장 폴더> <원본 그림 폴더> [인물 id …]
머리, 옷, 외곽선은 인물마다 한 벌만 두고 얼굴만 표정별로 갈아 끼운다. 그래서 표정이 바뀌어도 얼굴 말고는 한 칸도 움직이지 않는다.
눈을 감은 그림(_blink)도 찍는다. 표정이 바뀌는 사이에 잠깐 나온다.
도트 규칙은 pixelcore의 style 3과 characters 2를 따른다: 외톨이 점 없이 덩어리로, 바깥은 끊기지 않는 1px 외곽선, 한 인물은 한 팔레트.
원본 그림(<원본 그림 폴더>/<id>.png)이 있는 인물은 머리, 몸, 기본 얼굴을 원본에서 바로 찍어 잔머리를 살린다. 모두 어깨가 잘리지 않게 넓은 판에 놓는다.
폴더에 SD 그림(폭 96)이 있으면 외곽선과 외톨이 점만 다듬는다.
이미 다듬은 그림에 다시 돌리지 말고 pixel.py가 찍은 그림을 원본으로 쓴다. numpy, scipy, PyMaxflow가 필요하다."""
import os
import sys
from multiprocessing import Pool
import maxflow
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pixel import INK, MOODS, save
from pixel_origin import redraw

COLORS = 56
WIDE, HIGH = 440, 384                                               # 모든 인물이 쓰는 판
WOMEN = {'yuri', 'yugyeong', 'haemin', 'iro', 'seohan', 'jiyu', 'bonnie', 'dain', 'chaeyeong', 'chief', 'producer', 'fan', 'fanmanager2', 'granddaughter', 'grandma', 'haenyeo', 'intern', 'mom_siheon', 'mom_junseo', 'mom_seohan'}
def tall(n): return 68 if n in WOMEN else 58                         # 정수리가 놓이는 줄. 남자는 모두 같고 여자는 조금 낮다
def crest(a): return int(np.argmax(a.sum(1) > 50))
EYE = {'ryuwon': 116, 'senior': 113}                                 # 짙은 눈썹 때문에 눈높이를 잘못 찾는 인물
PALE = ('jaeo', 'jaemin', 'chaeyeong', 'jinha', 'grandma', 'junseo', 'seon', 'haenyeo', 'theater_owner', 'dad_yugyeong', 'dad_bonnie', 'investor')   # 머리색이 배경빛과 비슷한 인물
CROSS, FULL = nd.generate_binary_structure(2, 1), np.ones((3, 3), bool)

def load(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int); return a[:, :, :3], a[:, :, 3] > 0

def disk(r): y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r + 1

def skin(g, a): return a & (g[:, :, 0] > 195) & (g[:, :, 0] - g[:, :, 2] > 18) & (g[:, :, 1] > 140) & (g.sum(2) > 520)

def shift(g, a, dy, dx, shape):
    """(dy, dx)만큼 옮겨 정해진 크기의 판에 놓는다"""
    h, w = shape; G, A = np.zeros((h, w, 3), int), np.zeros((h, w), bool)
    y0, y1, x0, x1 = max(0, dy), min(h, dy + a.shape[0]), max(0, dx), min(w, dx + a.shape[1])
    G[y0:y1, x0:x1] = g[y0 - dy:y1 - dy, x0 - dx:x1 - dx]; A[y0:y1, x0:x1] = a[y0 - dy:y1 - dy, x0 - dx:x1 - dx]; return G, A

def fit(ref, im, box, reach):
    """box 안이 ref와 가장 잘 겹치는 이동량"""
    y0, y1, x0, x1 = box; t = ref[y0:y1, x0:x1]; best = (1e9, 0, 0); p = np.pad(im, reach, mode='edge')
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            e = np.abs(t - p[reach + y0 - dy:reach + y1 - dy, reach + x0 - dx:reach + x1 - dx]).mean() + .05 * (abs(dy) + abs(dx))
            if e < best[0]: best = (e, dy, dx)
    return best

def cut(under, over, inside, outside):
    """inside는 반드시 over, outside는 반드시 under. 두 그림의 색이 가장 비슷한 길을 따라 자른다"""
    d = np.abs(under - over).sum(2).astype(float) + 2; g = maxflow.Graph[float](); n = g.add_grid_nodes(d.shape)
    for ax, st in ((1, [[0, 0, 0], [0, 0, 1], [0, 0, 0]]), (0, [[0, 0, 0], [0, 0, 0], [0, 1, 0]])): g.add_grid_edges(n, d + np.roll(d, -1, ax), np.array(st), symmetric=True)
    g.add_grid_tedges(n, inside * 1e7, outside * 1e7); g.maxflow(); return ~g.get_grid_segments(n)

def outline(g, a, name):
    """외곽의 부스러기를 털고 끊기지 않는 1px 선으로 다시 긋는다"""
    h, w = a.shape; big = lambda m: nd.label(m, CROSS)
    if name in ('jaeo', 'seon'):                                      # 밝은 머리에 겹겹이 붙은 옛 외곽선은 벗겨내고 새로 긋는다
        a = a.copy(); hair = np.arange(h)[:, None] < h * .36
        for _ in range(9): a &= ~(nd.binary_dilation(~a, CROSS) & hair & (g.sum(2) < 235))
        l, n = big(a); a = l == 1 + np.argmax(nd.sum(a, l, range(1, n + 1)))
    p = np.pad(a, 8, mode='edge')
    top = np.arange(-8, h + 8)[:, None] < h * .5                      # 짧은 머리 둘레는 더 매끈하게, 아래로 내려온 머리 다발과 옷은 가늘어도 남긴다
    core = np.where(top, nd.binary_opening(p, disk(2)), nd.binary_opening(p, disk(2)))
    grow = nd.binary_dilation(core, disk(1)) & p                      # 둥글게 깎인 모서리만 되살린다
    f = np.where(grow, 1., 0.); s = np.where(top, nd.gaussian_filter(f, .9), nd.gaussian_filter(f, .9)) > .5; s = nd.binary_opening(s, disk(1))[8:-8, 8:-8]
    l, n = big(s); s = l == 1 + np.argmax(nd.sum(s, l, range(1, n + 1)))
    holes, n = big(~s)                                                # 두 칸도 안 되는 틈은 메운다
    for i, z in enumerate(nd.sum(~s, holes, range(1, n + 1)), 1):
        if z < 14: s |= holes == i
    bright = a & ~s & (g.sum(2) > 400) & (np.ptp(g, axis=2) < 50); l, n = big(bright)       # 귀걸이
    yy, xx = np.mgrid[:h, :w]; ear = (yy > h * .42) & (yy < h * .64) & (abs(xx - w / 2) > w * .1) & (abs(xx - w / 2) < w * .26)
    keep = np.zeros_like(a)
    for i in range(1, n + 1):
        if (l == i).sum() > 5 and ear[l == i].all(): keep |= nd.binary_dilation(l == i, FULL) & a
    if keep.any():
        t = s | keep; l, _ = big(t); s = l == l[s][0]
    out = g.copy(); lost = s & ~a
    ix = nd.distance_transform_edt(~a, return_distances=False, return_indices=True); out[lost] = g[ix[0], ix[1]][lost]
    p = np.pad(s, 1, mode='edge'); p[0] = False; rim = (p & ~nd.binary_erosion(p, CROSS, border_value=1))[1:-1, 1:-1]
    # 선 바로 안쪽에 남은 밝은 배경빛 점과, 예전 외곽선 조각을 안쪽 색으로 덮는다
    ring = s & ~rim & nd.binary_dilation(rim, FULL, iterations=2); med = np.stack([nd.median_filter(out[:, :, i], 5) for i in range(3)], 2)
    odd = ring & (out.sum(2) - med.sum(2) > 110) & ~keep & (yy < h * .8); out[odd] = med[odd]
    near = s & nd.binary_dilation(~s, FULL, iterations=9) & (yy < h * .74) & (abs(xx - w / 2) > w * .12) & ~nd.binary_dilation(keep, FULL, iterations=2)
    inner = s & ~rim; big_med = np.stack([nd.percentile_filter(np.where(inner, out[:, :, i], 60), 40, 15) for i in range(3)], 2)      # 머리 고리 속에 갇힌 배경 조각
    l, n = big(near & (out.sum(2) - big_med.sum(2) > 150) & (np.ptp(out, axis=2) < 34) & (big_med.sum(2) < 420) & (name not in PALE))
    for i, z in enumerate(nd.sum(l > 0, l, range(1, n + 1)), 1):
        if z < 160: out[l == i] = big_med[l == i]
    ink = np.array(INK); dark = np.stack([nd.minimum_filter(np.where(s, out[:, :, i], 255), 5) for i in range(3)], 2)
    out[rim] = np.minimum((dark[rim] * .35 + ink * .65), 60 + ink).round()
    head = rim & (yy < h * .52)                                      # 머리 외곽선은 먹색 대신 머리색의 가장 짙은 단계로, 그 안쪽에 겹친 옛 선은 머리색으로 돌려 얇게
    soft = np.stack([nd.percentile_filter(np.where(s & ~rim, out[:, :, i], 40), 30, 9) for i in range(3)], 2); mid = np.stack([nd.percentile_filter(np.where(s & ~rim, out[:, :, i], 40), 60, 9) for i in range(3)], 2)
    flesh = nd.binary_dilation(skin(out, s), FULL, iterations=2); out[head & ~flesh] = (soft[head & ~flesh] * .8).round()
    inner = s & ~rim & nd.binary_dilation(rim, FULL) & (yy < h * .52) & ~flesh & (out.sum(2) < mid.sum(2) - 40); out[inner] = mid[inner]
    out[~s] = 0; return out, s

def widen(g, a, wide):
    """판 밖으로 잘린 어깨를 이어 그린다. 가장자리 옷감을 아래로 갈수록 조금씩 늘여 어깨선이 둥글게 팔로 떨어지게 한다"""
    h, w = a.shape; G, A = np.pad(g, ((0, 0), (wide, wide), (0, 0))), np.pad(a, ((0, 0), (wide, wide)))
    for side in (0, 1):
        q, c = (a[:, ::-1], g[:, ::-1]) if side else (a, g); at = (lambda x: 2 * wide + w - 1 - x) if side else (lambda x: x); col = q[:, :2].any(1)
        if not col[-1]: continue
        y0 = h - np.argmin(col[::-1]) if not col.all() else 0         # 어깨선이 가장자리에 닿는 높이
        tops = [np.argmax(q[int(h * .6):, x]) for x in (3, 15)]; m = 12 / max(4, tops[0] - tops[1]); reach = min(wide - 3, max(9, (h - y0) * .42)); tau = max(6, reach / min(m, 1.6)); last = 0
        for y in range(y0, h):
            r = int(round(reach * (1 - np.exp(-(y - y0 + 1) / tau)))); span = 72; x = np.arange(-r, span); pick = (3 + (x + r) * (span - 3) / (span + r)).astype(int)
            G[y, at(wide + x)] = c[y, pick]; A[y, at(wide + x)] = True; G[y, at(wide + np.arange(-r, 1 - min(last, r)))] = INK if r > last else G[y, at(wide - r)]; G[y, at(wide - r)] = INK; last = r
    G[~A] = 0; return G, A

def clusters(g, a, guard):
    """둘레에 비슷한 색이 하나도 없는 외톨이 점을 가장 가까운 이웃 색으로. guard(눈, 입)는 건드리지 않는다"""
    for _ in range(2):
        p = np.pad(g, ((1, 1), (1, 1), (0, 0)), mode='edge'); q = np.pad(a, 1); h, w = a.shape
        nb = [(p[1 + i:1 + i + h, 1 + j:1 + j + w], q[1 + i:1 + i + h, 1 + j:1 + j + w]) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
        d = np.stack([np.where(m, np.abs(c - g).sum(2), 9999) for c, m in nb]); lone = a & ~guard & (np.sort(d, 0)[1] > 26)
        pick = d.argmin(0); c = np.stack([c for c, _ in nb]); yy, xx = np.nonzero(lone); g = g.copy(); g[yy, xx] = c[pick[yy, xx], yy, xx]
    return g

def palette(gs, a, face):
    """한 인물의 모든 표정이 함께 쓰는 팔레트. 눈과 입술처럼 좁은 색이 밀려나지 않게 면적은 제곱근으로 센다"""
    px = np.concatenate([gs[0][a]] + [g[face & a] for g in gs[1:]]); u, n = np.unique(px, axis=0, return_counts=True); u = u.astype(float); wt = np.sqrt(n)
    c = [u[wt.argmax()]]; d = ((u - c[0]) ** 2).sum(1)
    for _ in range(min(COLORS, len(u)) - 1): c.append(u[(d * wt).argmax()]); d = np.minimum(d, ((u - c[-1]) ** 2).sum(1))
    c = np.array(c)
    for _ in range(14):
        k = ((u[:, None] - c) ** 2).sum(2).argmin(1)
        for i in range(len(c)):
            if (k == i).any(): c[i] = np.average(u[k == i], axis=0, weights=wt[k == i])
    c = c.round().astype(int)
    def snap(g):
        v, inv = np.unique(g[a], axis=0, return_inverse=True); out = g.copy(); out[a] = c[((v[:, None] - c) ** 2).sum(2).argmin(1)][inv.ravel()]; return out
    return [snap(g) for g in gs]

def features(ims, w, h):
    """표정마다 달라지는 자리(눈썹, 눈, 입)의 상자: 위, 아래, 왼쪽, 오른쪽"""
    d = np.mean([np.abs(ims[i][0] - ims[j][0]).sum(2) * (ims[i][1] & ims[j][1]) for i in range(4) for j in range(i)], 0); d = nd.gaussian_filter(d, 2.5)
    d[:int(h * .27)] = 0; d[int(h * .62):] = 0; d[:, :int(w * .34)] = 0; d[:, int(w * .68):] = 0
    m = d > d.max() * .38; ys, xs = np.nonzero(m); y0, y1, x0, x1 = np.percentile(ys, 2), np.percentile(ys, 98), np.percentile(xs, 2), np.percentile(xs, 98)
    e = (np.abs(ims[0][0] - ims[3][0]).sum(2) * (ims[0][1] & ims[3][1]))[:, int(x0):int(x1)].sum(1).astype(float); e = nd.gaussian_filter1d(e, 5)   # 웃는 눈과 놀란 눈이 가장 다른 줄이 눈높이다
    lo, hi = int(h * .32), int(y0 + (y1 - y0) * .62); return y0, y1, x0, x1, lo + int(np.argmax(e[lo:hi]))

def oval(shape, y0, y1, x0, x1, p=3): yy, xx = np.mgrid[:shape[0], :shape[1]]; return abs((yy - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** p + abs((xx - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** p < 1

def match(ref, im, mask, reach):
    """mask 안(코, 턱선, 귀)이 ref와 가장 잘 겹치는 이동량. 표정이 바뀌어도 이목구비의 자리가 맞는다"""
    ys, xs = np.nonzero(mask); t = ref[ys, xs]; p = np.pad(im, reach, mode='edge'); best = (1e9, 0, 0)
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            e = np.minimum(np.abs(t - p[reach + ys - dy, reach + xs - dx]), 90).mean() + .06 * (abs(dy) + abs(dx))
            if e < best[0]: best = (e, dy, dx)
    return best

def person(src, org, n):
    ims = [load(f'{src}/{n}_{m}.png') for m in MOODS]; h, w = ims[0][1].shape; lum = lambda g, a: np.where(a, g.sum(2) / 3, 128)
    for i in range(1, 4):                                             # 시트 안에서도 조금씩 어긋난 인물이 있다
        _, dy, dx = fit(lum(*ims[0]), lum(*ims[i]), (30, 100, 80, w - 80), 9); ims[i] = shift(*ims[i], dy, dx, (h, w))
    y0, y1, x0, x1, ey = features(ims, w, h); ey = EYE.get(n, ey); real = os.path.exists(f'{org}/{n}.png')
    if real:                                                          # 원본이 있으면 기본 그림이 몸통이 된다
        g0, a0, oy, ox = redraw(Image.open(f'{org}/{n}.png').convert('RGB'), n, w); h, w = a0.shape
        ims = [shift(*im, -oy, -ox, (h, w)) for im in ims]; y0, y1, x0, x1, ey = y0 - oy, y1 - oy, x0 - ox, x1 - ox, ey - oy; base = g0, a0; G, S = g0.copy(), a0; k = -1
    else:
        cost = [sum(np.abs(a[0] - b[0]).sum() for b in ims) + (1e9 if not a[1][-1].any() else 0) for a in ims]; k = int(np.argmin(cost)); G, A = ims[k]
        base = shift(*load(f'{src}/{n}.png'), 0, 0, (h, w)); G, S = outline(G, A, n)
    cx = (x0 + x1) / 2; spot = oval((h, w), ey + 6, y1 + 30, x0 - 14, x1 + 14) & ~oval((h, w), ey + 38, y1 + 8, cx - 28, cx + 28)
    log = []; faces = [base] + ims
    for i in range(5):
        if i == k + 1: continue
        e, dy, dx = match(lum(G, S), lum(*faces[i]), spot, 12); log.append(f'{dy},{dx}({e:.0f})'); faces[i] = shift(*faces[i], dy, dx, (h, w))
    box = oval((h, w), y0 - 14, y1 + 26, x0 - 16, x1 + 16); tone = np.median(G[skin(G, S) & box], 0)      # 얼굴마다 조금씩 다른 살색을 몸통에 맞춘다
    for i, (g, a) in enumerate(faces):
        if i != k + 1: m = skin(g, a) & box; g[m] = np.clip(g[m] + tone - np.median(g[m], 0), 0, 255).astype(int)
    inside, outside = oval((h, w), y0 - 2, y1 + 3, x0 - 2, x1 + 2), ~oval((h, w), y0 - 24, y1 + 16, x0 - 13, x1 + 13); safe = nd.binary_erosion(S, FULL, iterations=2)
    out = []; used = np.zeros((h, w), bool); brow = oval((h, w), y0 - 60, y0 + 40, x0 + 2, x1 - 2)      # 이마는 앞머리 가닥이 중간에 끊기지 않게 통째로 옮긴다
    for i, (g, a) in enumerate(faces):
        if i == k + 1: out.append(G); continue
        bare = nd.binary_closing((skin(g, a) | skin(G, S)) & brow, disk(6)) & brow; l, _ = nd.label(bare | inside); bare = (l == l[int(ey), int(cx)]) & brow
        m = cut(G, np.where(a[:, :, None], g, 999), (inside | nd.binary_dilation(bare, disk(1))) & safe & ~(outside & ~bare), (outside & ~nd.binary_dilation(bare, disk(8))) | ~safe)
        out.append(np.where(m[:, :, None], g, G)); used |= m
    # 눈 감은 그림: 기본 얼굴에 웃는 눈만 옮긴다
    eyes = oval((h, w), ey - 12, ey + 11, x0 - 1, x1 + 1, 6); room = ~oval((h, w), ey - 27, ey + 20, x0 - 9, x1 + 9, 6)
    out.append(np.where(cut(out[0], out[1], eyes, room | ~safe)[:, :, None], out[1], out[0])); used |= ~room
    guard = oval((h, w), y0 - 8, y1 + 10, x0 - 8, x1 + 8) | nd.binary_dilation(~S, FULL, iterations=2); out = [clusters(g, S, guard) for g in out]
    out = palette(out, S, used & S); print(f'{n}: {"원본" if real else MOODS[k]}, 얼굴 맞춤 {" ".join(log)}, 눈 {ey:.0f}')
    return dict(zip([''] + ['_' + m for m in MOODS] + ['_blink'], out)), S, cx

def enlarge(g, a, zoom):
    """원본이 없는 인물을 키운다. 계단이 지지 않게 모서리를 살려 네 배로 늘린 다음 골라 찍는다"""
    v = np.where(a, (g << np.array([16, 8, 0])).sum(2), -1)
    for _ in range(2):
        p = np.pad(v, 1, mode='edge'); u, d, l, r = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]; ok = (u != d) & (l != r); o = np.repeat(np.repeat(v, 2, 0), 2, 1)
        for (y, x), p1, p2 in (((0, 0), u, l), ((0, 1), u, r), ((1, 0), d, l), ((1, 1), d, r)): o[y::2, x::2] = np.where(ok & (p1 == p2), p1, v)
        v = o
    h, w = (int(z * zoom) for z in a.shape); v = v[((np.arange(h) + .5) * 4 / zoom).astype(int)][:, ((np.arange(w) + .5) * 4 / zoom).astype(int)]; a = v >= 0; v = np.where(a, v, 0)
    return np.stack([v >> 16 & 255, v >> 8 & 255, v & 255], 2), a

def stand(G, A, n):
    """키 맞추기: 정수리를 정해진 줄에 놓는다. 몸이 모자라면 가슴 아래 옷감을 조금 늘인다"""
    d = tall(n) - crest(A)
    if d >= 0: return shift(G, A, d, 0, A.shape)
    y = np.arange(HIGH) - d; k = HIGH - 90; far = y > k; y[far] = (k + (y[far] - k) * (HIGH - 1 - k) / (HIGH - 1 - d - k)).round().astype(int); return G[y], A[y]

def single(path, org, n):
    if os.path.exists(f'{org}/{n}.png'):
        im = Image.open(f'{org}/{n}.png').convert('RGB'); s = redraw(im, n, 328)[1]; zoom = max(1, (HIGH - tall(n) + 2) / (len(s) - crest(s)))    # 작게 그려진 인물은 키가 맞게 크게 찍는다
        g, s, *_ = redraw(im, n, 328, zoom); return palette([g], s, s)[0], s, g.shape[1] / 2
    g, a = load(path); zoom = max(1, (HIGH - tall(n) + 2) / (len(a) - crest(a)))
    if zoom > 1.02: g, a = enlarge(g, a, zoom)
    h, w = a.shape; g, s = outline(g, a, n); return palette([clusters(g, s, oval((h, w), h * .26, h * .58, w * .33, w * .67))], s, s)[0], s, w / 2

def small(src, dst, n):
    """SD 그림: 떨어진 점과 한 칸짜리 돌기만 털고 외곽선을 1px로 잇는다"""
    g, a = load(f'{src}/{n}.png'); h, w = a.shape; s = a.copy()
    for _ in range(2): c = nd.convolve(s.astype(int), FULL.astype(int), mode='constant'); s = (s & (c > 3)) | (~s & (c > 5))
    l, k = nd.label(s, CROSS); s = l == 1 + np.argmax(nd.sum(s, l, range(1, k + 1)))
    ix = nd.distance_transform_edt(~a, return_distances=False, return_indices=True); g = np.where(a[:, :, None], g, g[ix[0], ix[1]])
    p = np.pad(s, 1); rim = (p & ~nd.binary_erosion(p, CROSS))[1:-1, 1:-1]; yy, xx = np.mgrid[:h, :w]
    g = clusters(g, s, (yy > h * .3) & (yy < h * .58) & (abs(xx - w / 2) < w * .3)); g[rim] = INK; g[~s] = 0
    save(Image.fromarray(np.dstack([g, s * 255]).astype('uint8')), f'{dst}/{n}.png')

def work(src, dst, org, n):
    if load(f'{src}/{n}.png')[1].shape[1] < 150: return small(src, dst, n)
    if os.path.exists(f'{src}/{n}_happy.png'): out, s, cx = person(src, org, n)
    else: g, s, cx = single(f'{src}/{n}.png', org, n); out = {'': g}
    h, w = s.shape
    for k, g in out.items():
        G, A = widen(g[:HIGH - 10], s[:HIGH - 10], 60); on = np.nonzero(A.any(0))[0]; far = max(on[-1] - w / 2 - 60, w / 2 + 60 - on[0]) + 1; room = WIDE // 2 - 3
        if far > room:                                                # 아주 넓은 외투는 소매 쪽만 조금 좁혀 판 안에 다 들어오게
            x = np.arange(G.shape[1]) - w // 2 - 60; t = np.where(abs(x) > 130, np.sign(x) * (130 + (abs(x) - 130) * (far - 130) / (room - 130)), x).round().astype(int) + w // 2 + 60; t = t.clip(0, G.shape[1] - 1); G, A = G[:, t], A[:, t]
        G, A = shift(G, A, HIGH - min(h, HIGH - 10), WIDE // 2 - 60 - w // 2, (HIGH, WIDE)); G, A = stand(G, A, n)
        save(Image.fromarray(np.dstack([G, A * 255]).astype('uint8')), f'{dst}/{n}{k}.png')

if __name__ == '__main__':
    src, dst, org, *only = sys.argv[1:]
    names = sorted(f[:-4] for f in os.listdir(src) if f.endswith('.png') and f[:-4].rsplit('_', 1)[-1] not in MOODS + ('blink',))
    with Pool() as p: p.starmap(work, [(src, dst, org, n) for n in names if not only or n in only], 1)
