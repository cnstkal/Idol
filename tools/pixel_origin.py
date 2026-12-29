"""인물 원본 그림(회색이나 초록 배경)에서 기본 그림을 다시 찍는다. pixel_face.py가 불러 쓴다.
배경만 비우고, 한 칸보다 가는 잔머리와 외곽선도 끊기지 않게 한 칸짜리 선으로 옮긴다. 어깨가 잘리지 않게 원본의 폭을 모두 쓴다.
크기는 pixel.py의 SHEET를 따르므로 표정 그림과 얼굴 크기가 맞는다."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pixel import SHEET

CELL, CAP = 4, 12
# 머리카락 고리 속 배경을 비울 깊이 (원본 높이에 대한 비율). 짧은 머리는 목덜미까지만
DEEP = {'yuri': 1, 'yugyeong': 1, 'jiyu': 1, 'iro': .8, 'bonnie': .66, 'chaeyeong': .62, 'haemin': .64, 'dain': .58, 'seohan': .62, 'chief': .58, 'granddaughter': .54, 'boyfriend': .6, 'producer': .56, 'intern': .52, 'fanmanager2': .52}
PALE = ('jaeo', 'jinha', 'grandma', 'theater_owner', 'haenyeo', 'dad_yugyeong', 'dad_bonnie', 'investor', 'doctor', 'seon')     # 머리색이 배경과 비슷한 인물: 바깥에 붙은 고리만 비운다

def crown(g, A):
    """원본에서 위로 잘린 정수리를 둥글게 이어 그린다. 잘린 잔머리는 옆 가닥과 이어 준다"""
    l, m = nd.label(A[CAP]); runs = [np.nonzero(l == i + 1)[0] for i in range(m)]; free = {i for i, r in enumerate(runs) if len(r) < 10}
    tone = np.median(g[CAP:CAP + 40][A[CAP:CAP + 40]].sum(1))
    for r in runs:
        if len(r) < 10 or A[CAP + 5, r].mean() < .7: continue    # 가장자리에 걸친 외곽선은 그대로 둔다
        u = (r - r.mean()) / (len(r) / 2 + .5); up = (min(CAP - 2, len(r) * .2) * np.sqrt(1 - u ** 2)).round().astype(int); ink = np.sort(g[CAP:CAP + 6, r].reshape(-1, 3).sum(1))[len(r) // 3]
        dark = g[CAP:CAP + 6, r].reshape(-1, 3); dark = dark[np.abs(dark.sum(1) - ink).argmin()]
        for x, k in zip(r, up):
            deep = [y for y in range(CAP + 1, CAP + 16) if A[y, x] and g[y, x].sum() > tone * .7] or [CAP]      # 외곽선 말고 머리색으로 채운다
            for i in range(k): g[CAP - 1 - i, x] = g[deep[i % len(deep)], x]; A[CAP - 1 - i, x] = True
            if k: g[CAP, x] = g[deep[0], x]
            g[CAP - k, x] = dark
        for x in range(1, len(r)):                                    # 계단진 외곽선이 끊기지 않게
            a, b = sorted((up[x - 1], up[x])); g[CAP - b:CAP - a, r[x] if up[x] > up[x - 1] else r[x - 1]] = dark
    for i in range(m - 1):
        a, b = runs[i][-1], runs[i + 1][0]
        if not ({i, i + 1} & free) or b - a > 45 or b - a < 3: continue
        q = g[CAP:CAP + 3, runs[i if i in free else i + 1]].reshape(-1, 3); q = q[q.sum(1) > 0]; tone = q[q.sum(1).argmin()].copy(); free -= {i, i + 1}; xs = np.arange(a, b + 1); top = (min(7, (b - a) * .3) * np.sqrt(np.clip(1 - ((xs - (a + b) / 2) / ((b - a) / 2)) ** 2, 0, 1))).round().astype(int); prev = 0
        for x, k in zip(xs, top):
            for q in range(min(prev, k), max(prev, k) + 1)[:: 1] if abs(k - prev) > 1 else [k]:
                if not A[CAP - 1 - q, x]: g[CAP - 1 - q, x] = tone; A[CAP - 1 - q, x] = True
            prev = k

def redraw(im, n, w, zoom=1):
    """색, 투명도, 그리고 폭 w짜리 예전 판이 새 판에서 놓이는 자리(아래로, 오른쪽으로). zoom만큼 크게 찍는다"""
    _, s, dx, *top = SHEET.get(n, ('', 2, 0)); top = top[0] if top else 0; s = s * zoom; c = 8 / s                       # 원본 c픽셀이 한 칸
    ox, oy = round(max(0, min(im.width - w * c, -dx * 4 / s)) / c), round(top / c); W, H = int(im.width / c), int(im.height / c)
    a = np.asarray(im.resize((W * CELL, H * CELL), Image.Resampling.BICUBIC, (0, 0, W * c, H * c))).astype(int); h, v = a.shape[:2]
    bg = np.median(np.concatenate([a[40:h // 2, 4:v // 6].reshape(-1, 3), a[40:h // 2, -v // 6:-4].reshape(-1, 3)]), 0); dist = np.abs(a - bg).sum(2)
    green = a[:, :, 1] - np.maximum(a[:, :, 0], a[:, :, 2]); screen = bg[1] - max(bg[0], bg[2]) > 120       # 초록 배경이면 색으로 바로 비우고, 머리카락에 비친 초록도 뺀다
    if screen: dist = np.where(green > 70, 0, 999); a[:, :, 1] = np.minimum(a[:, :, 1], np.maximum(a[:, :, 0], a[:, :, 2]))
    near = dist < 42; l, m = nd.label(near); ids = np.arange(1, m + 1); size = nd.sum(near, l, ids); mean = nd.mean(dist, l, ids)
    side = l[:int(h * .8)]; out = set(np.unique(np.concatenate([l[:4].ravel(), side[:, :3].ravel(), side[:, -3:].ravel()]))) - {0}
    cy, cx = np.array(nd.center_of_mass(near, l, ids)).T / np.array([[h], [v]])
    rim = set(np.unique(l[nd.distance_transform_edt(~np.isin(l, list(out))) < 14])) if n in PALE else None
    for i in range(m):                                               # 잔머리 고리 속. 눈 흰자와 흰 셔츠는 건드리지 않는다
        body = .33 < cx[i] < .68 if n == 'jaeo' else .37 < cx[i] < .66 if .25 < cy[i] < (.42 if n == 'chief' else .48) else .44 < cx[i] < .585 if .48 <= cy[i] < .6 else .41 < cx[i] < .65 if cy[i] >= .6 else False
        if size[i] >= 8 and mean[i] < 26 and cy[i] < DEEP.get(n, .5) and not body and (rim is None or i + 1 in rim): out.add(i + 1)
    back = near if screen else np.isin(l, list(out)); f = lambda z: z.reshape(H, CELL, W, CELL, -1).transpose(0, 2, 1, 3, 4).reshape(H, W, CELL * CELL, -1)
    px, fg = f(a), ~f(back)[..., 0]; share = fg.mean(2)
    ink = np.sort(np.where(fg, np.abs(px - bg).sum(3), 0), 2)[:, :, -5:].mean(2)          # 칸 안에서 가장 짙은 부분
    A = (share > .5) | ((share > .3) & (ink > 170))
    d = (np.abs(px[:, :, :, None] - px[:, :, None]).sum(4) * fg[:, :, None]).sum(3) + 1e6 * ~fg; line = A & (share < .8)
    dark = np.where(fg, px.sum(3), 9999); pick = np.where(line, np.argsort(dark, 2)[:, :, 2], d.argmin(2)); g = np.take_along_axis(px, pick[:, :, None, None], 2)[:, :, 0]
    rim = A & nd.binary_dilation(np.pad(~A, 1, mode='edge'), np.ones((3, 3)))[1:-1, 1:-1]; pale = (line | rim) & (np.abs(g - bg).sum(2) < 170); ix = nd.distance_transform_edt(~(A & ~pale), return_distances=False, return_indices=True); g = np.where(pale[:, :, None], g[ix[0], ix[1]], g)     # 배경색이 섞인 선은 이웃한 선의 색으로
    l, m = nd.label(A, np.ones((3, 3))); z = nd.sum(A, l, range(1, m + 1))
    A &= np.isin(l, [i + 1 for i in range(m) if z[i] >= 7])           # 떨어진 가닥은 남기고 점만 버린다
    pad = lambda z: np.pad(z, ((CAP, 0), (0, 0)) + ((0, 0),) * (z.ndim - 2))
    g, A = pad(np.where(A[:, :, None], g, 0)), pad(A); crown(g, A); return g, A, -oy, -ox
