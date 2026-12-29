"""도트 배경(tools/bg/<이름>.png, 266×504칸, 40색 안팎)을 두 배 촘촘하고 색이 많은 도트(532×1008칸, 255색)로 다시 찍는다: python3 tools/pixel_bg_hd.py [이름 …]
흐리게 늘리거나 붓질한 그림으로 바꾸지 않는다. 한 칸을 네 칸으로 나눠 대각선 계단을 다듬고, 면마다 명암을 여러 단계로 나누고, 물건 모서리에 한 칸짜리 빛과 그늘을 더한다.
만든 다음 tools/pixel_live.py를 돌려야 움직임도 새 그림에 맞는다."""
import os
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__)); SRC, DST = f'{HERE}/bg', f'{HERE}/../assets/bg'
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
WEIGHT = np.array([.9, 1.2, .7])

def split(g):
    """한 칸을 네 칸으로. 이웃한 두 변의 색이 비슷하면 모서리를 그 색으로 깎는다(Scale2x)"""
    p = np.pad(g, ((1, 1), (1, 1), (0, 0)), mode='edge'); u, d, l, r = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    far = lambda a, b: np.abs(a - b) @ WEIGHT; o = np.repeat(np.repeat(g, 2, 0), 2, 1)
    for (y, x), a, b, c, e in (((0, 0), u, l, d, r), ((0, 1), u, r, d, l), ((1, 0), d, l, u, r), ((1, 1), d, r, u, l)):
        ok = (far(a, b) < 20) & (far(a, g) > 26) & (far(a, e) > 20) & (far(b, c) > 20); o[y::2, x::2] = np.where(ok[..., None], (a + b) / 2, g)
    return o

def shade(g, rng=20., rad=4, sig=2.6):
    """비슷한 색끼리만 섞는다. 물건의 경계는 또렷하게 남고, 뚝뚝 끊기던 명암이 여러 단계로 나뉜다"""
    h, w, _ = g.shape; p = np.pad(g, ((rad, rad), (rad, rad), (0, 0)), mode='reflect'); s, n = np.zeros_like(g), np.zeros((h, w, 1))
    for y in range(-rad, rad + 1):
        for x in range(-rad, rad + 1):
            q = p[rad + y:rad + y + h, rad + x:rad + x + w]; k = np.exp(-(x * x + y * y) / (2 * sig ** 2) - ((np.abs(q - g) @ WEIGHT / 2.8) / rng) ** 2)[..., None]; s += q * k; n += k
    return s / n

def redraw(g):
    o = split(g); flat = shade(shade(o)); o = flat + (o - flat) * .45                       # 원래 도트의 결을 절반쯤 남긴다
    lum = flat @ np.array([.3, .59, .11]); up, dn = lum - np.roll(lum, 1, 0), lum - np.roll(lum, -1, 0); up[0] = dn[-1] = 0
    o += (np.clip(up - 14, 0, 40) * .28)[..., None]          # 윗모서리에 닿는 빛
    o -= (np.clip(dn - 14, 0, 40) * .22)[..., None] * np.array([1., 1., .7])                 # 아랫모서리의 그늘
    m = o.mean(2, keepdims=True); o = m + (o - m) * 1.16; o = 128 + (o - 128) * 1.05         # 색을 더 맑게
    h, w, _ = o.shape; return (o + np.tile(BAYER, (h // 4, w // 4))[..., None] * 5).clip(0, 255)     # 단계 사이는 도트를 엇갈려 찍는다

def pack(o, colors=255):
    """좁은 면의 선명한 색이 넓은 면에 묻히지 않게 팔레트를 고른다"""
    a = o.astype('uint8'); f = a.reshape(-1, 3); _, at, n = np.unique(f // 8, axis=0, return_index=True, return_counts=True); rep = np.repeat(f[at], np.ceil(n ** .5).astype(int), 0)
    pal = Image.fromarray(rep[None]).quantize(colors, method=Image.Quantize.MEDIANCUT, kmeans=3); return Image.fromarray(a).quantize(palette=pal, dither=Image.Dither.NONE)

def work(n):
    g = np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB').resize((266, 504), Image.Resampling.NEAREST)).astype(float)
    im = pack(redraw(g)); im.save(f'{DST}/{n}.png', optimize=True); print(n, len(im.getcolors()), '색', os.path.getsize(f'{DST}/{n}.png') // 1024, 'KB', flush=True)

if __name__ == '__main__':
    with Pool() as p: p.map(work, sys.argv[1:] or sorted(f[:-4] for f in os.listdir(SRC)), 1)
