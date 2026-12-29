/* 그림 자리. assets 폴더에 정해진 이름의 PNG를 넣으면 자동으로 쓰이고, 없으면 비워둔다.
   assets/characters/<id>.png         예: siheon.png
   assets/characters/<id>_<표정>.png   표정: happy sad angry surprise (선택)
   assets/characters/<id>_blink.png   눈 감은 그림. 표정이 바뀔 때 사이에 끼운다 (선택)
   assets/sd/<id>.png                 작게 나오는 SD 그림 (멤버만)
   assets/bg/<이름>.png               배경(세로 그림). 목록은 README */
const ART = { missing: new Set(), ready: new Map() };
const NPC = new Set(['boss', 'chief', 'designer', 'senior', 'fanmanager', 'manager', 'fanmanager2', 'boyfriend', 'jinha', 'taeyul', 'seon', 'igang', 'jidam', 'ryuwon', 'dojun', 'producer', 'ceo2']);
const FILE = { '할머니': 'grandma', '손녀': 'granddaughter', '시헌 어머니': 'mom_siheon', '준서 어머니': 'mom_junseo', '무대감독': 'stagedirector', '의사': 'doctor', 'MC': 'mc', '투자자': 'investor', '본부장': 'executive', '연습생': 'trainee', '드러머': 'drummer', '아저씨': 'neighbor', '팬': 'fan', '취객': 'drunk', '서한 어머니': 'mom_seohan', '해녀 할머니': 'haenyeo', '고 회장님': 'dad_yugyeong', '보니 아버지': 'dad_bonnie', '작곡가': 'composer', '극장 할아버지': 'theater_owner', '인턴': 'intern', '오디션 온 애': 'intern', '이장님': 'village_head' };
for (const k in FILE) NPC.add(k);

// 그림 파일이 없는 인물은 아무것도 그리지 않는다. 임시 그림은 쓰지 않는다
const spriteFiles = (id, mood) => { const base = `assets/characters/${FILE[id] || id}`; return [mood && `${base}_${mood}.png`, `${base}.png`].filter(f => f && !ART.missing.has(f)); };
const known = id => !!cand(id) || NPC.has(id);
function sprite(id, mood) {
  if (!known(id)) return '';
  const files = spriteFiles(id, mood);
  if (!files.length) return '';
  return `<span class="sprite has"><img src="${files[0]}" data-next="${files[1] || ''}" alt="" decoding="sync" onerror="artFail(this)"></span>`;
}
// 같은 인물의 표정이 바뀔 때는 눈을 한 번 감았다 뜨면서 바꾼다. 기본 얼굴로 가만히 있을 때도 가끔 깜빡인다
const BLINK = 110, calm = matchMedia('(prefers-reduced-motion: reduce)');
function face(el, id, mood) {
  const html = id ? sprite(id, mood) : '', old = el.querySelector('img'), same = html && old && el.dataset.id === id, was = el.dataset.mood;
  clearTimeout(el.timer); el.dataset.id = id || ''; el.dataset.mood = mood || '';
  if (same && was === (mood || '') && !old.dataset.shut) { rest(el, id, mood); return; }
  const shut = html && !calm.matches && ART.ready.get(blinkFile(id));
  if (!same || !shut || !shut.complete || !shut.naturalWidth) { el.innerHTML = html; if (html) rest(el, id, mood); return; }
  old.dataset.next = ''; old.dataset.shut = '1'; old.src = blinkFile(id);
  el.timer = setTimeout(() => { el.innerHTML = html; rest(el, id, mood); }, BLINK);
}
const blinkFile = id => `assets/characters/${FILE[id] || id}_blink.png`;
function rest(el, id, mood) {
  if (mood || calm.matches) return;
  el.timer = setTimeout(() => {
    const img = el.querySelector('img'), shut = ART.ready.get(blinkFile(id)), open = img && img.getAttribute('src');
    if (!img || !el.isConnected) return;
    if (!shut || !shut.complete || !shut.naturalWidth) return rest(el, id, mood);
    img.dataset.shut = '1'; img.src = blinkFile(id);
    el.timer = setTimeout(() => { delete img.dataset.shut; img.src = open; rest(el, id, mood); }, BLINK);
  }, 2600 + Math.random() * 3200);
}
// 작게 나오는 곳에는 SD 그림을 쓴다. 없으면 큰 그림의 얼굴을 보여준다
const sdFile = id => `assets/sd/${id}.png`;
function mini(id, mood) {
  if (!cand(id) || ART.missing.has(sdFile(id))) return sprite(id, mood);
  return `<span class="sprite sd"><img src="${sdFile(id)}" alt="" decoding="sync" onerror="ART.missing.add('${sdFile(id)}');this.parentNode.outerHTML=sprite('${id}')"></span>`;
}
function artFail(el) {
  ART.missing.add(el.getAttribute('src'));
  const n = el.dataset.next; el.dataset.next = '';
  if (n) el.src = n; else el.parentNode.remove();
}
// 장면이 시작될 때 나올 그림을 미리 받아둔다. 그래야 대사를 넘길 때 깜빡이지 않는다
function preload(id, mood) {
  if (!known(id)) return;
  const f = spriteFiles(id, mood)[0];
  if (mood !== 'blink') preload(id, 'blink');
  if (!f || ART.ready.has(f)) return;
  const i = new Image(); ART.ready.set(f, i);
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); if (mood && mood !== 'blink') preload(id); };
  i.src = f;
}
function preloadBg(name) {
  const f = `assets/bg/${name}.png`;
  if (ART.missing.has(f) || ART.ready.has(f)) return;
  const i = new Image(); ART.ready.set(f, i);
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); };
  i.src = f;
}
// 배경마다 인물에 입히는 빛: 전체 빛깔(빨강, 초록, 파랑), 가장자리에 닿는 빛의 색, 빛이 오는 쪽(-1 왼쪽, 1 오른쪽)
const LIGHT = {
    basement: [0.97, 0.94, 0.98, '#fff2f6', 1],
    booth: [0.87, 0.83, 0.90, '#ffd7c7', 1],
    car: [0.86, 0.81, 0.94, '#ffc8da', 1],
    concert: [0.82, 0.75, 1.01, '#e8b5ff', 1],
    dorm: [0.98, 0.92, 0.98, '#ffe7f5', -1],
    fansign: [1.03, 0.98, 1.01, '#ffeceb', -1],
    festival: [0.94, 0.98, 1.03, '#f7f3ff', 1],
    hall: [0.96, 0.95, 1.03, '#f3f0ff', 1],
    home: [1.03, 0.95, 0.98, '#ffe0e9', 1],
    hospital: [1.03, 1.01, 1.03, '#fff8fa', 1],
    office: [1.00, 0.97, 1.03, '#f4efff', 1],
    practice_dark: [0.73, 0.78, 0.96, '#f4deff', 1],
    restaurant: [1.00, 0.91, 0.90, '#ffeeeb', -1],
    sea: [0.98, 0.99, 1.03, '#fff4f5', -1],
    stage: [0.91, 0.87, 1.03, '#d2c1ff', 1],
    street: [0.89, 0.86, 0.94, '#ffefe4', 1],
    studio: [0.86, 0.82, 0.92, '#ffe4e2', 1],
    theater: [0.94, 0.78, 0.86, '#ffb198', 1],
    village: [0.94, 0.96, 1.00, '#e9e8ff', -1],
    waiting: [1.01, 0.94, 0.99, '#fff6ef', -1],
};
function light(name) {
  const [r, g, b, c, d] = LIGHT[name] || []; if (!c) return '';
  let box = document.getElementById('lights');
  if (!box) { document.body.insertAdjacentHTML('beforeend', '<svg id="lights" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); box = document.getElementById('lights'); }
  if (!document.getElementById('lit-' + name)) box.insertAdjacentHTML('beforeend', `<filter id="lit-${name}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" values="${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0" result="body"/>
    <feOffset in="SourceAlpha" dx="${d * 16}" dy="-6"/><feGaussianBlur stdDeviation="9" result="far"/>
    <feFlood flood-color="#120e2a" flood-opacity=".3"/><feComposite in2="far" operator="out"/><feComposite in2="SourceAlpha" operator="in" result="shade"/>
    <feOffset in="SourceAlpha" dx="${-d * 2}" dy="2" result="edge"/><feFlood flood-color="${c}" flood-opacity=".3"/><feComposite in2="edge" operator="out"/><feComposite in2="SourceAlpha" operator="in" result="rim"/>
    <feMerge><feMergeNode in="body"/><feMergeNode in="shade"/><feMergeNode in="rim"/></feMerge></filter>`);
  return `url(#lit-${name})`;
}
function setBg(el, name) {
  const who = el.querySelector('.who'); if (who) who.style.filter = light(name);
  el.dataset.bg = name; el.style.backgroundImage = '';
  const f = `assets/bg/${name}.png`;
  if (ART.missing.has(f)) return;
  if (ART.ready.get(f)?.complete) { el.style.backgroundImage = `url(${f})`; return; }
  const i = new Image(); ART.ready.set(f, i);
  i.onload = () => { if (el.dataset.bg === name) el.style.backgroundImage = `url(${f})`; };
  i.onerror = () => { ART.missing.add(f); ART.ready.delete(f); };
  i.src = f;
}
