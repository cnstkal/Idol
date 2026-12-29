/* 그림 자리. assets 폴더에 정해진 이름의 PNG를 넣으면 자동으로 쓰이고, 없으면 임시 도트가 나온다.
   assets/characters/<id>.png         예: siheon.png
   assets/characters/<id>_<표정>.png   표정: happy sad angry surprise (선택)
   assets/bg/<이름>.png               배경(세로 그림). 목록은 README */
const ART = { missing: new Set(), ready: new Map() };
const NPC = { boss: { hair: '#4a4a52', skin: '#edc4a4', top: '#6b5a48' }, chief: { hair: '#332a30', skin: '#ffe2d2', top: '#3d6b5f' }, designer: { hair: '#5a3f2e', skin: '#f3d0b4', top: '#d9a13b' }, senior: { hair: '#c9ccd8', skin: '#ffe9dd', top: '#1c1d3a' }, fanmanager: { hair: '#7a4a5a', skin: '#ffe4d4', top: '#8a8fa8' }, manager: { hair: '#26262e', skin: '#e2b48f', top: '#2f3b45' }, fanmanager2: { hair: '#6b4438', skin: '#ffe4d4', top: '#b8a08c' }, boyfriend: { hair: '#1a1a22', skin: '#f4e6e0', top: '#26262e' }, jinha: { hair: '#8e2f3c', skin: '#f6dcc8', top: '#26262e' }, taeyul: { hair: '#3a2c28', skin: '#ffe2cf', top: '#26262e' }, seon: { hair: '#2b2a33', skin: '#f6dcc8', top: '#26262e' }, igang: { hair: '#6a4a34', skin: '#ecc7a6', top: '#26262e' }, jidam: { hair: '#35506e', skin: '#ffe9dd', top: '#26262e' }, ryuwon: { hair: '#c79a5e', skin: '#ffe2cf', top: '#26262e' }, dojun: { hair: '#4a3040', skin: '#ffe4d4', top: '#26262e' }, producer: { hair: '#4c3b5e', skin: '#ffe4d4', top: '#c4a24a' }, ceo2: { hair: '#5c5c66', skin: '#e8c3a5', top: '#2c3e6b' }, '할머니': { hair: '#d5d5da', skin: '#e8bf9f', top: '#b5527a' }, '손녀': { hair: '#2e2630', skin: '#f6d8c8', top: '#a9a6b4' } };
const FILE = { '할머니': 'grandma', '손녀': 'granddaughter', '시헌 어머니': 'mom_siheon', '준서 어머니': 'mom_junseo', '무대감독': 'stagedirector', '의사': 'doctor', 'MC': 'mc', '투자자': 'investor', '본부장': 'executive', '연습생': 'trainee', '드러머': 'drummer', '아저씨': 'neighbor', '팬': 'fan', '취객': 'drunk' };
for (const k in FILE) NPC[k] = NPC[k] || { hair: '#332a30', skin: '#f3d0b4', top: '#8a8fa8' };

function placeholder(look, mood) {
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const ink = '#1c1d3a', mouth = { happy: r(7, 11, 2, 1, '#c8324a'), sad: r(7, 11, 2, 1, ink), angry: r(6, 11, 4, 1, ink), surprise: r(7, 10, 2, 2, '#c8324a') }[mood] || r(7, 11, 2, 1, '#b06a5a');
  return `<svg viewBox="0 0 16 18" shape-rendering="crispEdges" aria-hidden="true">${r(3, 2, 10, 9, look.hair)}${r(4, 1, 8, 1, look.hair)}${r(4, 5, 8, 8, look.skin)}${r(4, 5, 8, 1, look.hair)}${r(4, 6, 2, 1, look.hair)}${r(5, 8, 1, 2, ink)}${r(10, 8, 1, 2, ink)}${mouth}${r(7, 13, 2, 1, look.skin)}${r(3, 14, 10, 4, look.top || '#2f4bff')}${r(2, 15, 12, 3, look.top || '#2f4bff')}</svg>`;
}
// 그림이 있으면 그림만 보여준다. 임시 도트는 그림 파일이 정말 없을 때만 나온다
const spriteFiles = (id, mood) => { const base = `assets/characters/${FILE[id] || id}`; return [mood && `${base}_${mood}.png`, `${base}.png`].filter(f => f && !ART.missing.has(f)); };
const lookOf = id => (cand(id) ? cand(id).look : NPC[id]);
function sprite(id, mood) {
  const look = lookOf(id);
  if (!look) return '';
  const files = spriteFiles(id, mood);
  if (!files.length) return `<span class="sprite">${placeholder(look, mood)}</span>`;
  return `<span class="sprite has"><img src="${files[0]}" data-next="${files[1] || ''}" data-id="${id}" data-mood="${mood || ''}" alt="" decoding="sync" onerror="artFail(this)"></span>`;
}
function artFail(el) {
  ART.missing.add(el.getAttribute('src'));
  const n = el.dataset.next; el.dataset.next = '';
  if (n) { el.src = n; return; }
  const box = el.parentNode; box.classList.remove('has'); box.innerHTML = placeholder(lookOf(el.dataset.id), el.dataset.mood);
}
// 장면이 시작될 때 나올 그림을 미리 받아둔다. 그래야 대사를 넘길 때 깜빡이지 않는다
function preload(id, mood) {
  if (!lookOf(id)) return;
  const f = spriteFiles(id, mood)[0];
  if (!f || ART.ready.has(f)) return;
  const i = new Image(); ART.ready.set(f, i);
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); if (mood) preload(id); };
  i.src = f;
}
function preloadBg(name) {
  const f = `assets/bg/${name}.png`;
  if (ART.missing.has(f) || ART.ready.has(f)) return;
  const i = new Image(); ART.ready.set(f, i);
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); };
  i.src = f;
}
function setBg(el, name) {
  el.dataset.bg = name; el.style.backgroundImage = '';
  const f = `assets/bg/${name}.png`;
  if (ART.missing.has(f)) return;
  if (ART.ready.get(f)?.complete) { el.style.backgroundImage = `url(${f})`; return; }
  const i = new Image(); ART.ready.set(f, i);
  i.onload = () => { if (el.dataset.bg === name) el.style.backgroundImage = `url(${f})`; };
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); };
  i.src = f;
}
