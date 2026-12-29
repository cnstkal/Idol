"""배경 시트(5칸 4줄)를 보고 배경마다 도트를 새로 찍는다: python3 tools/pixel_bg.py <배경 시트> <저장 폴더>
칸마다 대표색 하나를 고르고, 장면별로 색을 32가지로 줄이고, 외톨이 점을 정리하고, 또렷한 윤곽선을 먹색으로 다시 긋는다."""
import sys
import numpy as np
from PIL import Image
import pixel
from pixel import grid, flat

NAMES = ['office', 'basement', 'practice_dark', 'dorm', 'waiting', 'hall', 'stage', 'fansign', 'festival', 'street',
         'home', 'car', 'concert', 'theater', 'hospital', 'studio', 'restaurant', 'sea', 'village', 'booth']
XS, YS = [(3, 202), (208, 407), (412, 611), (616, 815), (820, 1019)], [(4, 382), (387, 765), (771, 1149), (1155, 1533)]
UP, CELL, OUT = 2, 3, 6        # 참고 그림 1.5픽셀이 새 도트 한 칸. 저장할 때 한 칸을 6px로
INK = np.array((26, 20, 44))
LIGHTS = ('concert', 'stage', 'street')   # 작은 불빛이 그림의 전부라 외톨이 점을 지우면 안 되는 곳

def redraw(im, keep):
    im = im.resize((im.width * UP, im.height * UP), Image.BILINEAR)
    g = grid(im, CELL); g = flat(g, np.ones(g.shape[:2], bool)).astype(int)
    h, w = g.shape[:2]
    if not keep:                                       # 이웃 여덟 칸 중 같은 색이 하나도 없는 점은 이웃의 가장 흔한 색으로
        p = np.pad(g, ((1, 1), (1, 1), (0, 0)), 'edge'); key = p[..., 0] << 16 | p[..., 1] << 8 | p[..., 2]
        n = np.stack([key[1 + y:h + 1 + y, 1 + x:w + 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1) if x or y], 2)
        same = (n[..., None] == n[..., None, :]).sum(3); best = np.take_along_axis(n, same.argmax(2)[..., None], 2)[..., 0]
        lone = (n == key[1:-1, 1:-1, None]).sum(2) == 0
        g[lone] = np.stack([best >> 16, best >> 8 & 255, best & 255], 2)[lone]
    lum = g @ (.3, .59, .11); p = np.pad(lum, 1, 'edge')   # 양옆이나 위아래보다 뚜렷이 어두운 선
    line = np.maximum(np.minimum(p[1:-1, :-2], p[1:-1, 2:]), np.minimum(p[:-2, 1:-1], p[2:, 1:-1])) - lum > 26
    line &= lum < 105
    g[line] = (g[line] * .45 + INK * .55).round()
    return g.astype('uint8')

if __name__ == '__main__':
    src, out = sys.argv[1:3]; sheet = Image.open(src).convert('RGB'); pixel.COLORS = 32
    for i, name in enumerate(NAMES):
        (x0, x1), (y0, y1) = XS[i % 5], YS[i // 5]
        g = redraw(sheet.crop((x0, y0, x1 + 1, y1 + 1)), name in LIGHTS)
        im = Image.fromarray(g); im.resize((im.width * OUT, im.height * OUT), Image.NEAREST).quantize(64, dither=0).save(f'{out}/{name}.png', optimize=True)
        print(name, im.size)
