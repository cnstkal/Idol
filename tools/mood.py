"""2x2 표정 시트(웃음, 슬픔 / 화남, 놀람)를 기본 그림에 맞춰 다시 찍는다: python3 tools/mood.py <시트> <인물 id>
기본 그림과 위치를 맞춘 뒤 얼굴 안쪽만 바꾸므로 표정이 바뀌어도 머리와 옷은 그대로다."""
import sys
import numpy as np
from PIL import Image
from pixel import CAP, save

# 바꿀 얼굴 영역: 가운데 x, 가운데 y, 반너비, 반높이 (기본 그림의 칸 단위)
FACE = {'siheon': (169, 113, 39, 36)}

def fit(panel, base):
    """기본 그림과 가장 잘 겹치는 배율과 위치"""
    h, w = base.shape[:2]; mask = base[:, :, 3] > 0; ref = base[:, :, :3].astype(float)
    def shot(s, dx, dy): return np.asarray(panel.transform((w, h), Image.Transform.AFFINE, (s, 0, dx, 0, s, dy), Image.Resampling.BILINEAR)).astype(float)
    def err(p):
        d = np.abs(shot(*p) - ref).sum(2); return d[CAP + 4:][mask[CAP + 4:]].mean()
    s0 = panel.width / w; best = min(((s0, dx, dy - CAP * s0) for dx in range(-24, 25, 4) for dy in range(-24, 25, 4)), key=err)
    for ds, d in ((.02, 2), (.01, 1), (.005, .5), (.0025, .25)):
        while True:
            s, x, y = best; c = min([(s + a * ds, x + b * d - a * ds * w / 2, y + e * d - a * ds * h / 2) for a in (-1, 0, 1) for b in (-1, 0, 1) for e in (-1, 0, 1)], key=err)
            if err(c) >= err(best) - 1e-9: break
            best = c
    return best, err(best)

def main(sheet, name):
    im = Image.open(sheet).convert('RGB'); W, H = im.width // 2, im.height // 2
    base = np.asarray(Image.open(f'assets/characters/{name}.png').convert('RGBA')).copy(); h, w = base.shape[:2]
    cx, cy, rx, ry = FACE[name]; yy, xx = np.mgrid[:h, :w]
    low = np.clip((yy - cy) / ry, 0, 1)           # 아래로 갈수록 좁혀 턱선은 건드리지 않는다
    face = (np.abs(yy - cy) <= ry) & (np.abs(xx - cx) <= rx * (1 - .5 * low ** 1.3))
    for i, kind in enumerate(('happy', 'sad', 'angry', 'surprise')):
        x, y = i % 2 * W, i // 2 * H; panel = im.crop((x + 2, y + 3, x + W - 2, y + H - 3))
        (s, dx, dy), e = fit(panel, base); print(name, kind, 'scale %.3f dx %.1f dy %.1f 오차 %.1f' % (s, dx, dy, e))
        src = np.asarray(panel).astype(int); out = base.copy()
        for r, c in zip(*np.nonzero(face)):      # 한 칸에 들어오는 점들 중 대표색 하나
            px = src[max(0, int(r * s + dy)):int(np.ceil((r + 1) * s + dy)), max(0, int(c * s + dx)):int(np.ceil((c + 1) * s + dx))].reshape(-1, 3)
            if len(px): out[r, c, :3] = px[np.abs(px[:, None] - px).sum((1, 2)).argmin()]; out[r, c, 3] = 255
        px = out[face][:, :3].astype(int); pal = np.unique(base[base[:, :, 3] > 0][:, :3], axis=0).astype(int)
        d = ((px[:, None] - pal) ** 2).sum(2); k = d.argmin(1); near = d.min(1) < 260   # 기본 그림과 같은 색으로 통일, 입안처럼 새 색만 남김
        px = np.where(near[:, None], pal[k], px // 12 * 12 + 6)
        t = out[face]; t[:, :3] = px; out[face] = t
        save(Image.fromarray(out), f'assets/characters/{name}_{kind}.png')

if __name__ == '__main__': main(*sys.argv[1:3])
