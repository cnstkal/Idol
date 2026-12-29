/* 살아 있는 배경. tools/pixel_live.py가 만든 띠(<이름>_live.png)와 하늘(<이름>_sky.png)을 배경 위에 겹쳐 그리고,
   먼지, 김, 새처럼 흩날리는 것은 여기서 한 칸짜리 점으로 그린다. 파일이 없거나 움직임을 줄인 기기에서는 배경만 나온다. */
const LIVE = (() => {
  const W = 266, H = 504, K = 2, FRAMES = 16, STEP = 125, SKY = new Set(['festival', 'sea', 'village']);
  const still = matchMedia('(prefers-reduced-motion: reduce)'), files = new Map();
  const load = f => { if (!files.has(f)) { const i = new Image(); i.src = f; files.set(f, i); } const i = files.get(f); return i.complete && i.naturalWidth ? i : null; };
  const cell = v => Math.round(v * K) / K;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // 흩날리는 것: [개수, 새로 만들기, 한 걸음, 색]. 자리는 266×504를 기준으로 적고, 실제 그림은 K배 촘촘하다
  const mote = (n, x0, y0, x1, y1, c, a = .5) => ({ n, make: () => ({ x: rnd(x0, x1), y: rnd(y0, y1), vx: rnd(-.12, .12), vy: rnd(-.14, .05), t: rnd(0, 60) | 0, life: rnd(50, 110) | 0 }),
    draw: (g, p) => { p.x += p.vx + Math.sin(p.t / 9) * .1; p.y += p.vy; const f = p.t / p.life; g.globalAlpha = a * Math.sin(Math.PI * Math.min(1, f)); g.fillStyle = c; g.fillRect(cell(p.x), cell(p.y), 1, 1); } });
  const steam = (n, x0, x1, y) => ({ n, make: () => ({ x: rnd(x0, x1), y: y + rnd(-3, 3), t: 0, s: rnd(0, 6), life: rnd(22, 42) | 0 }),
    draw: (g, p) => { p.y -= 1.5; const f = p.t / p.life, w = 2 + (f * 5 | 0); g.globalAlpha = .26 * Math.sin(Math.PI * Math.min(1, f)); g.fillStyle = '#fff3e4'; g.fillRect(cell(p.x + Math.sin(p.t / 5 + p.s) * 4 * f), cell(p.y), w, 2); } });
  const birds = (n, y0, y1, c) => ({ n, make: () => { const d = Math.random() < .5 ? 1 : -1; return { x: d > 0 ? rnd(-160, -10) : rnd(W + 10, W + 160), y: rnd(y0, y1), d, t: rnd(0, 9) | 0, life: 420 }; },
    draw: (g, p) => { p.x += p.d * 1.1; p.y += Math.sin(p.t / 14) * .2; const x = cell(p.x), y = cell(p.y), up = (p.t >> 1) % 6 < 3 ? -1 : 0; g.globalAlpha = .85; g.fillStyle = c; g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y + up, 1, 1); g.fillRect(x + 1, y + up, 1, 1); g.fillRect(x - 2, y + up * 2 + (up ? 0 : 1), 1, 1); g.fillRect(x + 2, y + up * 2 + (up ? 0 : 1), 1, 1); } });
  const leaf = (n, c) => ({ n, make: () => ({ x: rnd(-20, W), y: rnd(-60, H * .5), t: 0, life: rnd(120, 240) | 0, s: rnd(0, 6) }),
    draw: (g, p) => { p.x += .7 + Math.sin(p.t / 7 + p.s) * .8; p.y += .9; g.globalAlpha = .9; g.fillStyle = c[p.s * 10 % c.length | 0]; g.fillRect(cell(p.x), cell(p.y), (p.t >> 2) % 2 ? 2 : 1, 1); } });
  const moth = (n, cx, cy) => ({ n, make: () => ({ x: rnd(0, 6), t: rnd(0, 99) | 0, life: 1e9 }),
    draw: (g, p) => { const a = p.t / 3.2 + p.x; g.globalAlpha = .9; g.fillStyle = '#ffe9b8'; g.fillRect(cx + Math.cos(a) * (7 + 4 * Math.sin(a * .7)) | 0, cy + Math.sin(a * 1.3 + p.x) * 6 | 0, 1, 1); } });
  const rise = (n, x0, x1, y0, y1, c) => ({ n, make: () => ({ x: rnd(x0, x1), y: y0, t: 0, life: rnd(20, 90) | 0 }),
    draw: (g, p) => { p.y -= .8; if (p.y < y1) return; g.globalAlpha = .8; g.fillStyle = c; g.fillRect(cell(p.x), cell(p.y), 1, 1); } });
  const drip = (x, y0, y1) => ({ n: 1, make: () => ({ t: 0, life: 14 }), draw: (g, p) => { if (p.t > 6) return; g.globalAlpha = .9; g.fillStyle = '#eef6ff'; g.fillRect(x, y0 + (y1 - y0) * (p.t / 6) ** 2 | 0, 1, 2); } });
  const AIR = {
    basement: [mote(16, 20, 40, 246, 330, '#fff')], booth: [mote(10, 60, 60, 250, 300, '#ffdca8')], dorm: [mote(12, 60, 40, 250, 340, '#fff3dc')],
    concert: [mote(22, 0, 120, W, 400, '#e6b8ff', .8)], stage: [mote(26, 10, 60, W, 460, '#e8c8ff', .8)], fansign: [mote(16, 10, 80, 256, 380, '#fff', .75)],
    festival: [birds(2, 40, 95, '#38456e'), leaf(4, ['#8f9a4a', '#6f8040', '#c8b560'])], village: [birds(3, 18, 60, '#3d4a66'), leaf(3, ['#8f9a4a', '#b9a24c'])], sea: [birds(4, 40, 150, '#f6f3ff'), mote(14, 140, 215, W, 300, '#fff', .9)],
    hall: [mote(8, 60, 60, 210, 330, '#fff')], home: [mote(12, 170, 180, 255, 300, '#ffd9a0', .7)], hospital: [mote(12, 90, 110, 250, 330, '#fff6dc', .7), drip(166, 184, 200)],
    office: [mote(14, 110, 70, 250, 330, '#fff', .7), rise(2, 225, 256, 250, 212, '#e8f6ff')], practice_dark: [mote(16, 190, 200, 245, 340, '#ffd8a0', .8)],
    restaurant: [steam(9, 132, 176, 382), steam(3, 66, 86, 402), mote(8, 60, 30, 190, 160, '#ffe2ae')], street: [moth(2, 110, 116), moth(1, 114, 120)],
    studio: [mote(12, 40, 60, 250, 330, '#e8dcff')], theater: [mote(22, 30, 90, 240, 320, '#ffd9a8', .75)], waiting: [mote(14, 10, 130, 170, 330, '#fff1d0', .7)], car: [],
  };
  const draw = (g, name, k, air) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W * K, H * K);
    const base = `assets/bg/${name}`, sky = SKY.has(name) && load(`${base}_sky.png`), strip = load(`${base}_live.png`), still = load(`${base}.png`);
    if (sky) {   // 구름을 먼저 그리고 하늘 모양으로 잘라낸 다음, 그 밑에 맨 하늘을 깐다
      const h = sky.naturalHeight / 2, w = W * K * 2, x = -(k * K / 5 | 0) % w;
      g.drawImage(sky, 0, h, w, h, x, 0, w, h); g.drawImage(sky, 0, h, w, h, x + w, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(sky, 0, 0, W * K, h, 0, 0, W * K, h);
      g.globalCompositeOperation = 'destination-over'; g.drawImage(sky, 0, 0, W * K, h, 0, 0, W * K, h); g.globalCompositeOperation = 'source-over';
    }
    if (still) { g.globalCompositeOperation = 'destination-over'; g.drawImage(still, 0, 0, W * K, H * K); g.globalCompositeOperation = 'source-over'; }
    if (strip) g.drawImage(strip, 0, (k % FRAMES) * H * K, W * K, H * K, 0, 0, W * K, H * K);
    g.scale(K, K);
    for (const a of air) a.list.forEach((p, i) => { if (++p.t > p.life) a.list[i] = p = a.make(); a.draw(g, p); });
    g.globalAlpha = 1;
  };
  // el(.vn)이 화면에서 사라지면 스스로 멈춘다
  function start(el) {
    if (still.matches) return;
    const c = document.createElement('canvas'); c.className = 'live'; c.width = W * K; c.height = H * K; c.setAttribute('aria-hidden', 'true'); el.prepend(c);
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; let name, air = [], k = 0, last = 0;
    const tick = now => {
      if (!c.isConnected) return;
      requestAnimationFrame(tick);
      if (now - last < STEP) return;
      last = now; k++;
      if (!el.style.backgroundImage) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * K, H * K); return; }
      if (name !== el.dataset.bg) { name = el.dataset.bg; air = (AIR[name] || []).map(a => ({ ...a, list: Array.from({ length: a.n }, a.make) })); }
      draw(g, name, k, air);
    };
    requestAnimationFrame(tick);
  }
  return { start };
})();
