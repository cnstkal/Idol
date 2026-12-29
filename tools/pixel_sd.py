"""SD 참고 시트를 보고 실제 도트 칸으로 다시 찍는다: python3 tools/pixel_sd.py <참고 그림 폴더> <저장 폴더>
칸마다 대표색 하나를 고르고, 배경과 머리카락 고리 속을 비우고, 색 수를 줄이고, 발끝을 맞춰 모두 같은 크기로 저장한다."""
import sys
import numpy as np
from PIL import Image
from pixel import INK, flat, grid, parts, save, tidy

SHEETS = (('6bc851d7', 4, 2, ('siheon', 'jaeo', 'gyubin', 'hyeonjun', 'hwayoung', 'jaemin', 'yuchan', 'junseo')),
          ('53b2f936', 3, 3, ('yuri', 'yugyeong', 'haemin', 'iro', 'seohan', 'jiyu', 'bonnie', 'dain', 'chaeyeong')))
CELL, W, H = 3, 96, 146

GRAY = ('jaeo', 'jaemin', 'chaeyeong')                                    # 머리색이 배경과 비슷한 인물
LONG = ('yuri', 'yugyeong', 'iro', 'jiyu')                                # 머리가 허리까지 오는 인물

def redraw(name, im):
    g = grid(im, CELL); h, w, _ = g.shape
    bg = np.median(np.concatenate([g[:, :12].reshape(-1, 3), g[:, -12:].reshape(-1, 3)]), 0); dist = np.abs(g - bg).sum(2)
    alpha = np.ones((h, w), bool)
    for p in parts(dist < 34):
        ys, xs = zip(*p); edge = min(xs) == 0 or max(xs) == w - 1 or min(ys) == 0 or max(ys) == h - 1
        shirt = np.mean(ys) > h * .4 and abs(np.mean(xs) - w / 2) < w * .1     # 흰 옷에 구멍이 나지 않게
        hair = np.mean(ys) < h * (.85 if name in LONG else .55)
        if edge or (hair and not shirt and len(p) > 1 and np.mean([dist[i] for i in p]) < 20): alpha[ys, xs] = False
    # 테두리의 회색은 배경과 외곽선이 섞인 색이다. 배경 쪽이면 비우고, 선 쪽이면 또렷한 먹색으로 다시 긋는다
    ink = np.array(INK, float); v = ink - bg; t = ((g - bg) @ v) / (v @ v); off = np.abs(g - bg - t[:, :, None] * v).sum(2)
    def rim():
        e = np.pad(alpha, 1); return alpha & ~(e[2:, 1:-1] & e[:-2, 1:-1] & e[1:-1, 2:] & e[1:-1, :-2])
    yy, xx = np.mgrid[:h, :w]; hair = yy < h * (.85 if name in LONG else .55)
    for _ in range(3): alpha &= ~(rim() & (t < .42) & (t > -.05) & (off < 45) & (hair | (dist < 60)))
    side = hair & (np.abs(xx - w / 2) > w * np.where(yy > h * .5, .24, .17)) & (t > -.05)
    for p in parts(alpha & side & (t < .5) & (off < 40)) if name not in GRAY else ():      # 머리카락 고리 속에 남은 점
        ys, xs = zip(*p)
        if np.mean([dist[i] for i in p]) < 130: alpha[ys, xs] = False
    g, alpha = tidy(g, alpha, bg, 2, (.33, .52, .1, .27), .8 if name in LONG else .52, {'jaeo': 42, 'jaemin': 60, 'chaeyeong': 34}.get(name, 0)); line = rim()
    for p in sorted(parts(alpha), key=len)[:-1]: ys, xs = zip(*p); alpha[ys, xs] = False if len(p) < 12 else True
    ys, xs = np.nonzero(alpha); body = np.nonzero(alpha[ys.max() - 6:ys.max() + 1].any(0))[0]
    cx, bottom = (body.min() + body.max() + 1) // 2, ys.max() + 1          # 두 발 가운데와 발끝을 맞춘다
    out = np.zeros((H, W, 4), 'uint8'); g = flat(g, alpha); g[line & alpha] = INK
    for y, x in zip(ys, xs):
        a, b = y - bottom + H, x - cx + W // 2
        if 0 <= a < H and 0 <= b < W: out[a, b] = (*g[y, x], 255)
        else: print('잘림', y, x)
    return Image.fromarray(out)

if __name__ == '__main__':
    for f, nx, ny, names in SHEETS:
        im = Image.open(f'{sys.argv[1]}/{f}-image.png').convert('RGB'); w, h = im.width / nx, im.height / ny
        for i, n in enumerate(names):
            x, y = i % nx * w, i // nx * h
            save(redraw(n, im.crop((round(x) + 5, round(y) + 5, round(x + w) - 5, round(y + h) - 5))), f'{sys.argv[2]}/{n}.png')
