"""2x2 표정 시트(웃음, 슬픔 / 화남, 놀람)를 기본 그림에 맞춰 다시 찍는다: python3 tools/mood.py <시트> <인물 id>
기본 그림과 위치를 맞춘 뒤 얼굴 안쪽만 바꾸므로 표정이 바뀌어도 머리와 옷은 그대로다."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from pixel import CAP, save

# 바꿀 얼굴 영역: 가운데 x, 가운데 y, 반너비, 반높이 (기본 그림의 칸 단위)
FACE = {'siheon': (169, 113, 39, 36), 'jaeo': (170, 113, 41, 36), 'gyubin': (170, 113, 40, 36), 'hyeonjun': (171, 112, 40, 36)}

def fit(panel, base):
    """얼굴 둘레 윤곽이 가장 잘 겹치는 배율과 위치를 전체에서 찾는다 (정규화 상관)"""
    def edge(a):
        a = a.astype(float); g = np.zeros(a.shape)
        g[1:-1, 1:-1] = np.hypot(a[1:-1, 2:] - a[1:-1, :-2], a[2:, 1:-1] - a[:-2, 1:-1]); return g
    h, w = base.shape[:2]; bg = Image.new('RGBA', (w, h), panel.getpixel((3, 60)) + (255,))
    ref = edge(np.asarray(Image.alpha_composite(bg, Image.fromarray(base)).convert('L')))
    y0, y1, x0, x1 = 45, 180, 90, 250
    t = ref[y0:y1, x0:x1]; t = t - t.mean(); N = 640; best = (-1,)
    def look(s):
        nonlocal best
        im = panel.resize((round(panel.width / s), round(panel.height / s)), Image.Resampling.BOX)
        e = edge(np.asarray(im.convert('L'))); F = np.fft.rfft2(e, (N, N))
        def corr(k): return np.fft.irfft2(F * np.conj(np.fft.rfft2(k, (N, N))), (N, N))
        c = corr(t); one = np.ones(t.shape); m = corr(one) / t.size
        v = np.maximum(np.fft.irfft2(np.fft.rfft2(e ** 2, (N, N)) * np.conj(np.fft.rfft2(one, (N, N))), (N, N)) / t.size - m ** 2, 1)
        c = c / t.size / np.sqrt(v) / t.std()
        c = c[:y0 + 40, :x0 + 40]; r, q = np.unravel_index(c.argmax(), c.shape)
        if c[r, q] > best[0]: best = (c[r, q], s, (q - x0) * s, (r - y0) * s)
    for s in np.arange(1.80, 2.50, .04): look(s)
    for s in best[1] + np.arange(-.03, .031, .01): look(s)
    return best[1:], best[0]

def seam(a, b, cx, cy, rx, ry):
    """얼굴을 한 바퀴 돌며 두 그림이 가장 비슷한 곳을 잇는 경계를 찾는다"""
    A, R = 240, 26; th = np.arange(A) * 2 * np.pi / A
    out = .70 + .02 * np.arange(R)[None]           # 반지름 비율 0.70 ~ 1.20
    X = np.clip(cx + rx * 1.12 * out * np.cos(th)[:, None], 0, a.shape[1] - 1).round().astype(int)
    Y = np.clip(cy + ry * np.where(np.sin(th) < 0, 1.2, 1.12)[:, None] * out * np.sin(th)[:, None], 0, a.shape[0] - 1).round().astype(int)
    d = np.abs(a.astype(int) - b.astype(int)).sum(2).astype(float); d = d + .5 * (np.roll(d, 1, 0) + np.roll(d, -1, 0) + np.roll(d, 1, 1) + np.roll(d, -1, 1))
    cost = d[Y, X] + 6; best = (np.inf, None)
    for start in range(R):                                    # 처음과 끝이 만나는 닫힌 길
        t = np.full(R, np.inf); t[start] = cost[0, start]; back = []
        for i in range(1, A):
            n = np.stack([np.r_[np.inf, t[:-1]] + 8, t, np.r_[t[1:], np.inf] + 8]); k = n.argmin(0); back.append(k); t = n[k, np.arange(R)] + cost[i]
        e = min(range(max(0, start - 1), min(R, start + 2)), key=lambda q: t[q])
        if t[e] < best[0]:
            path = [e]
            for k in back[::-1]: path.append(path[-1] + k[path[-1]] - 1)
            best = (t[e], path[::-1])
    im = Image.new('1', (a.shape[1], a.shape[0])); ImageDraw.Draw(im).polygon([(int(X[i, r]), int(Y[i, r])) for i, r in enumerate(best[1])], fill=1)
    return np.asarray(im)

def main(sheet, name):
    im = Image.open(sheet).convert('RGB'); W, H = im.width // 2, im.height // 2
    base = np.asarray(Image.open(f'assets/characters/{name}.png').convert('RGBA')).copy(); h, w = base.shape[:2]
    cx, cy, rx, ry = FACE[name]; yy, xx = np.mgrid[:h, :w]
    face = (np.abs(yy - cy) <= ry * 1.5) & (np.abs(xx - cx) <= rx * 1.45)
    for i, kind in enumerate(('happy', 'sad', 'angry', 'surprise')):
        x, y = i % 2 * W, i // 2 * H; panel = im.crop((x + 2, y + 3, x + W - 2, y + H - 3))
        (s, dx, dy), e = fit(panel, base); print(name, kind, 'scale %.3f dx %.1f dy %.1f 일치 %.2f' % (s, dx, dy, e))
        src = np.asarray(panel).astype(int); out = base.copy()
        for r, c in zip(*np.nonzero(face)):      # 한 칸에 들어오는 점들 중 대표색 하나
            px = src[max(0, int(r * s + dy)):int(np.ceil((r + 1) * s + dy)), max(0, int(c * s + dx)):int(np.ceil((c + 1) * s + dx))].reshape(-1, 3)
            if len(px): out[r, c, :3] = px[np.abs(px[:, None] - px).sum((1, 2)).argmin()]; out[r, c, 3] = 255
        both = face & (np.abs(base[:, :, :3].astype(int) - out[:, :, :3]).sum(2) < 90) & (base[:, :, :3].sum(2) > 540)
        tint = np.median(base[both][:, :3].astype(int) - out[both][:, :3], axis=0) if both.sum() > 50 else 0   # 살색 차이를 기본 그림에 맞춘다
        px = np.clip(out[face][:, :3].astype(int) + tint, 0, 255).astype(int); pal = np.unique(base[base[:, :, 3] > 0][:, :3], axis=0).astype(int)
        d = ((px[:, None] - pal) ** 2).sum(2); k = d.argmin(1); near = d.min(1) < 260   # 기본 그림과 같은 색으로 통일, 입안처럼 새 색만 남김
        px = np.where(near[:, None], pal[k], np.minimum(px // 12 * 12 + 6, 250))
        t = out[face]; t[:, :3] = px; out[face] = t
        out = np.where((seam(base[:, :, :3], out[:, :, :3], cx, cy, rx, ry) & (base[:, :, 3] > 0))[:, :, None], out, base)
        save(Image.fromarray(out), f'assets/characters/{name}_{kind}.png')

if __name__ == '__main__': main(*sys.argv[1:3])
