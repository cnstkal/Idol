"""참고 그림을 보고 실제 도트 칸으로 다시 찍는다: python3 tools/pixel.py <참고 그림 폴더> <저장 폴더> [인물 id …]
한 칸(4px)마다 대표색 하나를 고르고, 색 수를 줄이고, 배경을 비우고, 잘린 정수리를 이어 그린다.
표정 시트(웃음, 슬픔 / 화남, 놀람)가 있는 인물은 네 표정도 각각 사람 전체를 새로 찍고, 기본 그림도 시트와 같은 크기로 찍는다."""
import sys
from collections import deque
import numpy as np
from PIL import Image

SRC = {'siheon': '77540cb2', 'jaeo': '8ca75dbd', 'gyubin': 'c64a3841', 'hyeonjun': 'aeac8f60', 'hwayoung': '0f4dbea1', 'yuchan': '6fe19dc3', 'junseo': '9e5d4b78', 'jaemin': 'afdcca51', 'designer': '0843a7ad', 'boss': 'aa9f1bca', 'chief': 'b49efdca', 'fanmanager2': 'ac2b530a', 'manager': 'fdabd1e4', 'haeyul': '44ff92d2', 'grandma': 'aa41c365', 'granddaughter': '4cada7c9', 'boyfriend': 'e3080850',
       'senior': 'fc47dcd6', 'jinha': '3d6b236d', 'taeyul': '27821677', 'dojun': '3c5e3633', 'jidam': 'e6ee933f', 'ryuwon': '42885a76', 'igang': '76f8103e', 'seon': '12ec70ac',
       'ceo2': 'a7b3a2e2', 'mom_junseo': '1a382007', 'mom_siheon': '124c6b1e', 'stagedirector': '06e91932', 'doctor': 'c0c6077f', 'mc': '801192df', 'investor': '54456d41',
       'executive': '6b95be5c', 'trainee': '05ca788c', 'drummer': '9e43ff67', 'neighbor': '6b09adc0', 'fan': 'b57aef10', 'drunk': 'd7778507',
       'yuri': '4d6cf79f', 'yugyeong': '36b4be07', 'haemin': '94167613', 'iro': 'da3ae10f', 'seohan': 'a8254a83', 'bonnie': '5b46adb5', 'jiyu': 'f2074bda', 'dain': '9a39a1cc', 'chaeyeong': 'a4723093',
       'mom_seohan': '5a009d2f', 'haenyeo': 'e4677c37', 'dad_yugyeong': '5d431589', 'dad_bonnie': 'da03388c', 'composer': '789dc9a0', 'theater_owner': '51125909', 'intern': 'f20eaa22', 'producer': 'ad20437e'}
# 표정 시트 파일과, 기본 그림을 시트 구도에 맞추는 배율과 위치 (넷째 값은 위쪽 여백을 덜어낼 픽셀)
SHEET = {
    'siheon': ('e9887fc5', 2.21, -35.4), 'jaeo': ('54698bd7', 2.27, -38.6), 'gyubin': ('037cf128', 2.38, -59.5), 'hyeonjun': ('79ea0357', 2.40, -64.8),
    'hwayoung': ('29e17249', 2.26, -42.9), 'jaemin': ('5e9bedb1', 2.45, -76.0), 'yuchan': ('f6751e10', 2.32, -53.4), 'junseo': ('a349b2f8', 2.26, -36.2),
    'boss': ('b6bf1bbe', 2.84, -130.6), 'chief': ('4f243ef9', 2.11, -12.7), 'designer': ('32dcec07', 2.20, -11.0), 'fanmanager2': ('2cea3399', 2.26, -38.4), 'manager': ('b3af4106', 2.20, -33.0),
    'haeyul': ('b59018a5', 2.46, -81.2, 16), 'grandma': ('628d9ad1', 2.31, -44.5, 32), 'granddaughter': ('9e0b958c', 2.48, -92.0, 32), 'boyfriend': ('4bc6ff37', 2.33, -46.0, 22),
    'igang': ('c78e2ed9', 2.12, -14.8), 'ryuwon': ('c388f9d3', 2.31, -57.8, 4), 'jidam': ('6c271209', 2.24, -40.3, 4), 'dojun': ('b29d71c2', 2.29, -61.8, 6),
    'taeyul': ('d4aec382', 2.25, -42.8, 4), 'jinha': ('e9c1f3c0', 2.29, -36.6), 'senior': ('2d645f94', 2.22, -31.1), 'seon': ('bd53df38', 2.28, -41.0),
    'yugyeong': ('e78bb07b', 2.33, -55.9, 8), 'yuri': ('6909dcb1', 2.265, -34.0, 28), 'iro': ('fe5f7aff', 2.24, -36.0), 'haemin': ('714060e0', 2.28, -47.9, 6), 'bonnie': ('4af3065d', 2.36, -55.0, 28),
    'seohan': ('b51c5dc7', 2.27, -45.4, 4), 'chaeyeong': ('d1d5b2c4', 2.29, -48.1), 'dain': ('fb7e12c5', 2.39, -54.2, 20), 'jiyu': ('b0f1b74a', 2.29, -47.0, 6),
    'intern': ('af0e772f', 2.2, -36.0, -22), 'producer': ('1d568234', 2.3, -66.0, -45),
}
ROWS = {'yuri': 592, 'iro': 591, 'bonnie': 592, 'dain': 591}   # 칸 아래에 배경 띠가 남은 시트: 그림이 끝나는 높이. 아랫줄은 1190에서 끝난다
MOODS = ('happy', 'sad', 'angry', 'surprise')
CELL, COLORS, CAP = 4, 40, 12
INK = (28, 22, 44)
GRAY = ('jaeo', 'grandma', 'jinha')                       # 머리색이 배경과 비슷해 안쪽을 비우면 안 되는 인물

LONG = ('yuri', 'yugyeong', 'haemin', 'iro', 'seohan', 'jiyu', 'bonnie', 'dain', 'chaeyeong', 'intern', 'producer', 'composer', 'mom_seohan')   # 긴 머리: 어깨 근처 머리카락 고리 속 배경도 비운다

def grid(im, CELL):
    a = np.asarray(im.convert('RGB')).astype(int)
    h, w = a.shape[0] // CELL, a.shape[1] // CELL
    c = a[:h * CELL, :w * CELL].reshape(h, CELL, w, CELL, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, -1, 3)
    # 칸 안에서 나머지와 가장 가까운 색을 대표색으로 (섞이지 않아 선이 또렷하다)
    if CELL == 2:                                # 네 점뿐이면 어두운 쪽 가운데 색으로: 선과 눈매가 살아난다
        c = np.take_along_axis(c, c.sum(3).argsort(2)[:, :, :, None], 2); return np.where((c[:, :, 3] - c[:, :, 0]).sum(2, keepdims=True) > 170, c[:, :, 0], c[:, :, 2])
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

def near(mask, r, grow):
    """둥근 붓 크기 r로 넓히거나(grow) 좁힌다. 그림 밖은 안쪽과 이어진 것으로 본다"""
    p = np.pad(mask, r, mode='edge'); h, w = mask.shape; out = mask.copy()
    for i in range(-r, r + 1):
        for j in range(-r, r + 1):
            if i * i + j * j > r * r + 1: continue
            q = p[r + i:r + i + h, r + j:r + j + w]; out = out | q if grow else out & q
    return out

def tidy(g, alpha, bg, r, ears, hair, silver):
    """가느다란 잔머리를 다듬고, 배경빛이 섞인 테두리를 가까운 어두운 색으로 다시 긋는다"""
    h, w = alpha.shape; ink = np.array(INK, float); v = ink - bg
    t = ((g - bg) @ v) / (v @ v); off = np.abs(g - bg - t[:, :, None] * v).sum(2); mixed = (t > -.05) & (t < .4) & (off < 40)
    for _ in range(2): alpha = alpha & ~(mixed & ~near(alpha, 1, False))
    yy, xx = np.mgrid[:h, :w]; x = np.abs(xx / w - .5); y = yy / h
    body = (y > ears[0]) & (x < ears[3])      # 얼굴과 손은 건드리지 않는다
    spot = alpha & ~body & (y < hair) & (np.abs(g - bg).sum(2) < silver if silver else (t > -.08) & (t < .5) & (off < 50))
    for _ in range(2):                           # 잔머리 고리에 갇혀 가장자리에 남은 배경 조각
        edge = near(~alpha, r + 1, True)
        for p in parts(spot & alpha):
            ys, xs = zip(*p)
            if len(p) < 150 and edge[ys, xs].mean() > .5: alpha[ys, xs] = False
    core = near(near(alpha, r, False), r, True) & alpha
    core = near(near(core, r + 1, False), r + 1, True) & core | core & ((y > hair) | body)
    # 머리 다발의 끝은 댕강 자르지 않는다. 다발에서 이어진 부분을 따라가며 끝으로 갈수록 가늘게 남긴다
    mid = near(near(alpha, 1, False), 1, True) & alpha; deep = np.zeros((h, w)); m = alpha
    for _ in range(r + 2): deep += m; m = near(m, 1, False)
    peak = deep.copy()
    for i in range(-2, 3):
        for j in range(-2, 3): peak = np.maximum(peak, np.roll(deep, (i, j), (0, 1)))
    long, grown = r * 7, core.copy()
    for d in range(1, long + 1): grown |= near(grown, 1, True) & mid & (deep >= peak * d / long)
    tip = grown & ~near(core, 1, True)
    for _ in range(r + 1): tip |= near(tip, 1, True) & alpha & (deep >= peak)
    base = core; core = grown | tip
    for p in parts(core & ~base):                # 짧게 튀어나온 부스러기와 실처럼 가는 가닥은 버린다
        ys, xs = zip(*p); size = max(max(ys) - min(ys), max(xs) - min(xs)) + 1
        if len(p) < 24 or size < r * 1.5 or len(p) / size < 1.9: core[ys, xs] = False
    for p in parts(alpha & ~core):               # 귀걸이는 가늘어도 남긴다
        ys, xs = zip(*p); b, a = np.mean(ys) / h, abs(np.mean(xs) / w - .5)
        if len(p) > 5 and ears[0] < b < ears[1] and ears[2] < a < ears[3] and max(ys) - min(ys) < h * .08 and max(xs) - min(xs) < w * .06 and np.median(g[ys, xs].sum(1)) > 330 and np.median(np.ptp(g[ys, xs], axis=1)) < 45: core[ys, xs] = True
    alpha = core
    for p in sorted(parts(alpha), key=len)[:-1]:
        ys, xs = zip(*p)
        if len(p) < 400 and not (len(p) > 5 and ears[0] < np.mean(ys) / h < ears[1] and ears[2] < abs(np.mean(xs) / w - .5) < ears[3] and np.median(np.ptp(g[ys, xs], axis=1)) < 45 and np.median(g[ys, xs].sum(1)) > 330): alpha[ys, xs] = False
    rim = alpha & ~near(alpha, 1, False); out = g.copy()
    if not silver: rim |= alpha & near(~alpha, r + 1, True) & (y < hair) & ~body & (t > -.08) & (t < .5) & (off < 50)      # 안쪽에 남은 흰 점
    for y, x in zip(*np.nonzero(rim)):
        a = slice(max(0, y - 2), y + 3), slice(max(0, x - 2), x + 3); c = g[a][alpha[a]]; out[y, x] = c[c.sum(1).argmin()]
    return out, alpha

def redraw(name, im, cell=CELL):
    g = grid(im, cell); h, w, _ = g.shape
    bg = np.median(np.concatenate([g[:60, :50].reshape(-1, 3), g[:60, -50:].reshape(-1, 3)]), 0)
    dist = np.abs(g - bg).sum(2)
    alpha = np.ones((h, w), bool)
    girl = name == 'granddaughter'               # 회색 후드와 눈 흰자가 배경색과 비슷해 따로 지킨다
    face = lambda ys, xs: girl and h * .36 < np.mean(ys) < h * .56 and abs(np.mean(xs) - w * .52) < w * .12
    for p in parts(dist < 30):
        ys, xs = zip(*p)
        if face(ys, xs) or (name in ('granddaughter', 'dojun', 'doctor') and min(ys) > h * .6): continue
        edge = min(xs) == 0 or max(xs) == w - 1 or min(ys) == 0
        if edge or (name not in GRAY + ('jaemin',) and len(p) > 3 and max(ys) < h * .55 and np.mean([dist[i] for i in p]) < 20): alpha[ys, xs] = False
    for p in parts(alpha & (dist < 46)):         # 머리카락 고리 안쪽에 갇힌 배경
        ys, xs = zip(*p); m = np.mean([dist[i] for i in p])
        if face(ys, xs): continue
        if girl and h * .45 < min(ys) and max(ys) < h * .63 and len(p) > 3 and m < 27 and abs(np.mean(xs) - w * .52) > w * .12: alpha[ys, xs] = False
        if name not in ('grandma', 'jinha') and max(ys) < h * .5 and (len(p) > 14 and m < 13 if name == 'jaeo' else len(p) > 8 and m < 27): alpha[ys, xs] = False
    if True:                                     # 머리 둘레에 남은 배경빛 점 벗겨내기
        yy, xx = np.mgrid[:h, :w]; away = (np.abs(xx - w * .52) > w * .16) | (yy < h * .22)
        for p in parts(alpha & away & (yy < h * (.64 if name == 'chief' else .5)) & (dist < (40 if name == 'chief' else 24))):
            ys, xs = zip(*p)
            if name not in GRAY and len(p) > 2: alpha[ys, xs] = False
        for _ in range(2):
            e = np.pad(alpha, 1, constant_values=True); near = ~(e[2:, 1:-1] & e[:-2, 1:-1] & e[1:-1, 2:] & e[1:-1, :-2])
            alpha &= ~(near & (dist < (45 if name in GRAY else 110)) & (yy < h * .62))
    low = .8 if name in ('yuri', 'yugyeong', 'iro', 'jiyu') else .72
    if name in LONG:
        for p in parts(alpha & (dist < 34)):
            ys, xs = zip(*p); m = np.mean([dist[i] for i in p]); x, y = np.mean(xs) / w, np.mean(ys) / h
            if len(p) > 2 and m < 22 and ((.35 < y < low and not (.46 < x < .56 if name == 'iro' else .42 < x < .62) and not (name != 'iro' and y > .66 and .35 < x < .7)) or (name == 'jiyu' and x < .13)): alpha[ys, xs] = False
        for _ in range(2):
            e = np.pad(alpha, 1, constant_values=True); near = ~(e[2:, 1:-1] & e[:-2, 1:-1] & e[1:-1, 2:] & e[1:-1, :-2])
            alpha &= ~(near & (dist < 60) & (yy < h * low) & (np.abs(xx - w * .52) > w * np.where((yy > h * .66) & (name != 'iro'), .2, .07 if name == 'iro' else .12)))
    if name == 'jaeo':                           # 은발은 배경색과 비슷해 정수리가 깎이므로 가장자리 사이를 채운다
        for y in range(int(h * .1)):
            x = np.nonzero(alpha[y])[0]; x = x[(x > w * .36) & (x < w * .70)]
            if len(x): alpha[y, x.min():x.max() + 1] = True
    for p in parts(alpha):                       # 떨어져 나온 점 지우기
        if len(p) < 40: ys, xs = zip(*p); alpha[ys, xs] = False
    for p in parts(~alpha):                      # 배경색과 비슷해 같이 지워진 눈 흰자 되살리기
        ys, xs = zip(*p)
        if len(p) < 60 and .395 < np.mean(xs) / w < .635 and .3 < np.mean(ys) / h < .43: alpha[ys, xs] = True
        x, y = np.mean(xs) / w, np.mean(ys) / h  # 여자 팀은 눈이 조금 더 낮고, 진주나 은 귀걸이도 배경색과 비슷하다
        if name in LONG and ((len(p) < 60 and .395 < x < .66 and .3 < y < .47) or (name not in ('iro', 'bonnie') and len(p) < 22 and .355 < x < .69 and .42 < y < .52)): alpha[ys, xs] = True
    box = {'haenyeo': (.3, .75, 0, .2), 'intern': (.28, .85, .52, 1.01), 'composer': (.25, .75, .48, .8), 'ceo2': (.3, .7, .4, .7), 'doctor': (.2, .8, .42, .8), 'investor': (.3, .7, .04, .4), 'haemin': (.36, .43, .42, .5), 'seohan': (.36, .43, .42, .5)}.get(name)
    for p in parts(~alpha) if box else ():       # 흰 셔츠, 가운, 흰머리, 은 귀걸이에 난 구멍 메우기
        ys, xs = zip(*p)
        if min(xs) > w * box[0] and max(xs) < w * box[1] and min(ys) > h * box[2] and max(ys) < h * box[3]: alpha[ys, xs] = True
    g, alpha = tidy(g, alpha, bg, 3, (.42, .66, .12, .3), .66 if name in LONG and name not in ('intern', 'composer', 'mom_seohan') else .56, 26 * (name in GRAY + ('jaemin', 'chaeyeong', 'theater_owner', 'dad_yugyeong', 'dad_bonnie', 'haenyeo', 'investor'))); g = flat(g, alpha)
    out = np.zeros((h + CAP, w, 4), 'uint8'); out[CAP:, :, :3] = g; out[CAP:, :, 3] = alpha * 255
    xs = np.nonzero(alpha[0])[0]                 # 잘린 정수리 이어 그리기
    if len(xs) > 12:
        runs = np.split(xs, np.nonzero(np.diff(xs) > 14)[0] + 1); xs = max(runs, key=len); x0, x1 = xs.min(), xs.max()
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
        im, out = Image.open(f'{sys.argv[1]}/{f}-image.png').convert('RGB'), f'{sys.argv[2]}/{n}'
        if n not in SHEET: save(redraw(n, im), out + '.png'); continue
        f, s, dx, *top = SHEET[n]; top = top[0] if top else 0; sheet = Image.open(f'{sys.argv[1]}/{f}-image.png').convert('RGB'); W, H = sheet.width // 2, ROWS.get(n, sheet.height // 2)
        if top < 0:                              # 시트 쪽 머리 위 여백이 더 넓으면 배경색을 덧댄다
            pad = Image.new('RGB', (im.width, im.height - top), im.getpixel((5, 5))); pad.paste(im, (0, -top)); im, top = pad, 0
        k = 4 / s; x = max(0, min(im.width - W * k, -dx * k)); hh = min(im.height - top, H * k)     # 표정 그림과 머리 크기가 같아지게 잘라서 찍는다
        save(redraw(n, im.resize((W * 2, round(hh / k * 2)), Image.Resampling.LANCZOS, (x, top, x + W * k, top + hh)), 4), out + '.png')
        for i, m in enumerate(MOODS):
            x, y = i % 2 * W, i // 2 * (1190 - H if n in ROWS else H)
            p = sheet.crop((x + 2, y + 3, x + W - 2, y + H - 3)); save(redraw(n, p, 2), f'{out}_{m}.png')
