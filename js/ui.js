// 화면과 진행 흐름
const $ = (q, el = document) => el.querySelector(q);
const app = $('#app'), layer = $('#layer');
const SAVE = 'jungso-save3';
// 저장은 localStorage에 하고, 탭(window.name)과 IndexedDB에도 똑같이 적어둔다. 하나가 막히거나 비워져도 나머지에서 되살린다
const store = (() => {
  let all = {}, db = null; const TAG = 'jungso:';
  const read = () => { const o = {}; for (const k of [SAVE, SAVE + '-now', SAVE + '-home', 'jungso-names']) { const v = localStorage.getItem(k); if (v) o[k] = v; } return o; };
  try { all = read(); } catch { /* 막힌 브라우저 */ }
  if (!all[SAVE] && !all[SAVE + '-now'] && window.name.startsWith(TAG)) try { all = JSON.parse(window.name.slice(TAG.length)); } catch { all = {}; }
  const opened = new Promise(res => { try { const q = indexedDB.open('jungso', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => { db = q.result; res(); }; q.onerror = q.onblocked = () => res(); setTimeout(res, 1500); } catch { res(); } });
  const mirror = () => { try { window.name = TAG + JSON.stringify(all); } catch { /* 무시 */ } opened.then(() => { try { db && db.transaction('s', 'readwrite').objectStore('s').put({ ...all }, 'all'); } catch { /* 무시 */ } }); };
  const me = { ok: true,
    get: k => { try { return JSON.parse(all[k] ?? null); } catch { return null; } },
    set: (k, v) => { all[k] = JSON.stringify(v); try { localStorage.setItem(k, all[k]); me.ok = true; } catch { me.ok = false; } mirror(); },
    del: k => { delete all[k]; try { localStorage.removeItem(k); } catch { /* 무시 */ } mirror(); },
    // IndexedDB에만 남아 있으면 가져온다. 가져왔으면 true
    recover: async () => { await opened; const v = db && await new Promise(res => { try { const q = db.transaction('s').objectStore('s').get('all'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch { res(null); } }); if (!v || all[SAVE] || all[SAVE + '-now'] || !(v[SAVE] || v[SAVE + '-now'])) return false; for (const k in v) me.set(k, JSON.parse(v[k])); return true; } };
  return me;
})();
const clean = s => s.replace(/[<>&"'{}$]/g, '').trim();
const won = n => `${num(n)}만원`;
const signed = n => `<span class="${n < 0 ? 'down' : 'up'}">${n < 0 ? '−' : '+'}${num(Math.abs(n))}</span>`;
const fxHtml = list => list.length ? `<div class="fx">${list.map(f => `<span class="${f.up ? 'up' : 'down'}">${f.t}</span>`).join('')}</div>` : '';
const statBar = (label, v, cls = '') => `<div class="stat ${cls}"><span>${label}</span><i><b style="width:${v}%"></b></i><span class="num">${Math.round(v)}</span></div>`;
const NAMES = { ...SENIOR, boss: '대표님', chief: '한지영 과장', designer: '디자이너', fanmanager: '팬 매니저', fanmanager2: '새 팬 매니저', manager: '매니저', boyfriend: '이윤재', ceo2: '선배 팀 대표', senior: SENIOR.name, jinha: SENIOR.jinha, taeyul: SENIOR.taeyul, producer: '윤해인 프로듀서' };
// 선배 팀 이름은 하는 사람이 바꿀 수 있다. 적은 이름은 그 기기에만 저장된다. 이름표에는 적은 그대로, 대사에는 성을 뺀 이름이 나온다
const CAST = 'jungso-names', FIRST = { ...SENIOR }, WHO = { group: '팀 이름', seon: '리더', name: '제일 먼저 챌린지를 받아준 선배', jinha: '메인래퍼, 제일 시끄러움', taeyul: '다정한 순댓국파', igang: '메인보컬, 애늙은이', jidam: '메인댄서, 예능캐', ryuwon: '제일 유명한 멤버', dojun: '해맑은 사차원' };
function useNames(own) {
  for (const k in FIRST) {
    const w = (own && own[k]) || FIRST[k], cut = w.split(' ');
    SENIOR[k] = k === 'group' ? w : cut.length > 1 ? cut.slice(1).join(' ') : /^[가-힣]{3}$/.test(w) ? w.slice(1) : w;
    if (k !== 'group') NAMES[k === 'name' ? 'senior' : k] = w.replace(' ', '');
  }
}
async function renameSeniors() {
  const own = store.get(CAST) || {};
  const v = await openSheet(`<h2>선배 팀 이름 바꾸기</h2><p>이 기기에서만 바뀌어요. 비워두면 원래 이름으로 나와요. 성이 있는 외자 이름은 띄어 써주세요. 예: 홍 길</p><form class="names">${Object.keys(WHO).map(k => `<label><span><b>${FIRST[k]}</b> ${WHO[k]}</span><input type="text" name="${k}" maxlength="12" autocomplete="off" value="${own[k] || ''}" placeholder="${FIRST[k]}"></label>`).join('')}</form><button class="primary" id="names-ok">저장</button><button data-v="">취소</button>`, (p, done) => {
    const f = $('form', p), go = () => done(Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, clean(x).replace(/\s+/g, ' ')]).filter(([, x]) => x)));
    f.onsubmit = e => { e.preventDefault(); go(); }; $('#names-ok', p).onclick = go;
  });
  if (!v) return;
  if (Object.keys(v).length) store.set(CAST, v); else store.del(CAST);
  useNames(v); if (S) hub();
}
useNames(store.get(CAST));

// ---- 읽던 곳에서 이어하기 ----
// 턴을 시작할 때의 상태와 난수 씨앗, 그 뒤에 누른 것을 차례로 적어둔다. 다시 열면 똑같이 되감아서 멈춘 대사까지 간다
const NOW = SAVE + '-now', HOME = SAVE + '-home', realRandom = Math.random;
let run = null, showing = '';
function reseed() {
  let a = (run.seed + run.at * 2654435761) >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function startRun(kind) { run = { kind, snap: JSON.stringify(S), seed: Math.floor(realRandom() * 2 ** 32), log: [], at: 0 }; store.set(NOW, run); reseed(); }
function endRun() { run = null; Math.random = realRandom; store.del(NOW); }
// 사람이 누르는 것은 전부 여기를 지난다
async function input(live) {
  if (!run) return live();
  if (run.at < run.log.length) { const v = run.log[run.at++]; reseed(); return v; }
  // 멈춰 있던 대사를 적어둔다. 게임이 업데이트되어 되감은 끝이 다른 대사면 그 턴의 처음으로 돌아간다
  if (run.back && run.line && run.line !== showing) throw new Error('대본이 바뀜');
  run.back = false; run.line = showing; store.set(NOW, run);
  const v = await live();
  if (run) { run.log.push(v); run.at++; store.set(NOW, run); reseed(); }
  return v;
}
async function resume(now) {
  const start = () => { S = upgrade(JSON.parse(now.snap)); if (now.kind === 'turn') { hub(); window.scrollTo(0, 0); } else app.innerHTML = ''; };
  start(); run = { ...now, at: 0, back: true }; store.set(NOW, now); reseed();
  try { await (now.kind === 'turn' ? nextTurn() : prologue()); }
  catch (e) {
    console.warn(e); layer.innerHTML = ''; start();
    if (now.kind === 'turn') { if (!S.feed.length) pushFeed(); hub(); } else { startRun('prologue'); prologue(); }
  }
}

// 창을 띄우고 data-v 버튼을 기다린다
async function sheet(html, bind) {
  showing = (html.match(/<h2>(.*?)<\/h2>/) || [])[1] || '';
  const v = await input(() => openSheet(html, bind));
  layer.innerHTML = '';
  return v;
}
function openSheet(html, bind) {
  return new Promise(res => {
    layer.innerHTML = `<div class="sheet"><div class="panel" role="dialog" aria-modal="true">${html}</div></div>`;
    const p = $('.panel', layer), done = v => { layer.innerHTML = ''; res(v); };
    p.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v); });
    if (bind) bind(p, done);
    const f = $('input, button', p); if (f) f.focus({ preventScroll: true });
  });
}
const note = (t, body) => sheet(`<h2>${t}</h2><div>${body}</div><button class="primary" data-v="1">확인</button>`);
const askText = (t, desc, max, ph, value = '') => sheet(`<h2>${t}</h2><p>${desc}</p><input type="text" maxlength="${max}" aria-label="${t}" placeholder="${ph}" value="${value}"><button class="primary">결정</button>`, (p, done) => {
  const go = () => { const v = clean($('input', p).value); if (v) done(v); else $('input', p).focus(); };
  $('.primary', p).onclick = go; $('input', p).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
});

// ---- 대본 재생 ----
async function play(steps, ctx = {}, bg = 'office') {
  let vn, skipping = false;
  const open = () => {
    if (vn && vn.isConnected) return;
    layer.innerHTML = `<div class="vn"><button class="skip">빨리 넘기기</button><div class="who"></div><div class="box" aria-live="polite"></div></div>`;
    vn = $('.vn', layer); setBg(vn, bg); LIVE.start(vn);
    $('.skip', vn).onclick = e => { e.stopPropagation(); skipping = true; vn.click(); };
  };
  const wait = async () => { if (!skipping && await input(tapped)) skipping = true; };
  const tapped = () => new Promise(r => {
    const t0 = performance.now();
    const done = e => {
      if (e.type === 'keydown' && (e.repeat || !['Enter', ' '].includes(e.key) || e.target.closest('.skip'))) return;
      if (e.type === 'keydown') e.preventDefault();
      if (!skipping && performance.now() - t0 < 120) return;
      vn.removeEventListener('click', done); document.removeEventListener('keydown', done); r(skipping ? 1 : 0);
    };
    vn.addEventListener('click', done); document.addEventListener('keydown', done);
  });
  const idOf = who => role(who) || (ctx[who] && cand(ctx[who]) ? ctx[who] : who);
  const warm = list => list.forEach(s => {
    if (Array.isArray(s)) { if (s[0] !== 'me') preload(idOf(s[0]), s[2]); }
    else if (s.bg) preloadBg(s.bg);
    else if (s.c) s.c.forEach(c => warm(c[2] || []));
    else if (s.love) warm(branch(s));
  });
  const show = async (who, text, mood, fx = []) => {
    open();
    showing = text;
    const id = idOf(who);
    const name = !who ? '' : who === 'me' ? S.me : NAMES[who] || (cand(id) ? fullName(id) : who);
    face($('.who', vn), who && who !== 'me' ? id : '', mood);
    $('.box', vn).innerHTML = `<div class="name">${name}</div><p class="line">${fmt(who ? text : plain(text), ctx)}</p>${fxHtml(fx)}<span class="next" aria-hidden="true">▼</span>`;
    await wait();
  };
  const run = async list => {
    for (const s of list) {
      if (typeof s === 'string') await show('', s);
      else if (Array.isArray(s)) await show(s[0], s[1], s[2]);
      else if (s.bg) { bg = s.bg; open(); setBg(vn, bg); }
      else if (s.fx) { const fx = applyFx(s.fx, ctx); skipping = false; await show('', '…무언가 달라졌다.', '', fx); }
      else if (s.love) await run(branch(s));
      else if (s.audition) startGirls();
      else if (s.nameGroup === 2) {
        S.g.group = await askText('여자 팀 이름을 지어주세요', '간판에 걸릴 이름이에요.', 12, '예: 첫줄');
        S.g.fandom = await askText('팬덤 이름도 정해요', `${josa(S.g.group, '을를')} 사랑해줄 사람들의 이름이에요.`, 12, '예: 객석');
      } else if (s.nameGroup) {
        S.group = await askText('팀 이름을 지어주세요', '앞으로 모두가 부르게 될 이름이에요.', 12, '예: 디아론', '디아론');
        S.fandom = await askText('팬덤 이름도 정해요', `${josa(S.group, '을를')} 사랑해줄 사람들의 이름이에요.`, 12, '예: 정류장');
      } else if (s.join) { join(s.join); skipping = false; await show('', `{${s.join}:이가} 합류했다. 연습생 ${S.members.length}명.`); }
      else if (s.leave) leave(s.leave);
      else if (s.evalStage) await evaluation(show, s.evalStage === 2 ? S.g : S);
      else if (s.c) {
        open(); skipping = false; showing = s.c.map(c => c[0]).join('/');
        const box = $('.box', vn); const n = $('.next', box); if (n) n.remove();
        const d = document.createElement('div'); d.className = 'stack'; d.style.marginTop = '12px';
        d.innerHTML = s.c.map((c, i) => `<button data-i="${i}">${fmt(plain(c[0]), ctx)}</button>`).join(''); box.append(d); box.scrollTop = 1e4;
        const [i, skip] = await input(() => new Promise(r => { d.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { e.stopPropagation(); r([+b.dataset.i, skipping]); } }; }));
        skipping = skip;
        const fx = applyFx(s.c[i][1], ctx);
        if (s.c[i][2]) await run(s.c[i][2]);
        if (fx.length) { skipping = false; await show('', '…무언가 달라졌다.', '', fx); }
      }
    }
  };
  warm(steps);
  await run(steps);
  layer.innerHTML = '';
}

async function evaluation(show, T) {
  const keys = Object.keys(STATS), total = m => keys.reduce((a, k) => a + m[k], 0) / 4;
  const rank = [...T.members].sort((a, b) => total(b) - total(a)), top = rank[0], low = rank[rank.length - 1];
  const best = keys.reduce((a, k) => top[k] > top[a] ? k : a), worst = keys.reduce((a, k) => low[k] < low[a] ? k : a);
  await show(top.id, `(${STATS[best]}에서 시선을 확 끈다. 노래가 끝나고도 자세가 흐트러지지 않는다.)`, 'happy');
  await show('boss', `${josa(nick(top.id), '아야')}, 너는 됐다. 너는 그냥 됐어!`, 'happy');
  await show(low.id, `(열심히 하는데, ${STATS[worst]}에서 자꾸 흔들린다.)`, 'sad');
  await show('chief', `${nick(low.id)}, ${STATS[worst]} 레슨 늘리죠. 예산은 제가 맞춰볼게요.`);
  top.mental = clamp(top.mental + 6); low[worst] = clamp(low[worst] + 4); low.mental = clamp(low.mental - 3);
  const ok = T.members.reduce((a, m) => a + total(m), 0) / T.members.length >= 42;
  await show('', ok ? '생각보다 훨씬 좋다. 대표님이 연습비를 더 꺼냈다.' : '갈 길이 멀다. 그래도 끝나고 다 같이 바닥을 닦았다.', '', applyFx(ok ? { money: 300, [T.girls ? 'gteam' : 'team']: 4 } : { [T.girls ? 'gteam' : 'team']: 6 }));
}

// ---- 타이틀과 시작 ----
function titleScreen() {
  const save = store.get(SAVE), now = store.get(NOW), any = save || now;
  S = null; layer.innerHTML = '';
  app.innerHTML = `<div class="title"><div class="logo"><h1>중소의 기적</h1><p>양말 회사에 입사했는데,<br>한 달 만에 아이돌을 키우게 됐다.</p></div>
    <div class="line">${[...(save && save.g ? [GIRLS.slice(0, 5), GIRLS.slice(5)] : []), ...[['jaemin', 'gyubin', 'yuchan', 'junseo'], ['siheon', 'hyeonjun', 'jaeo', 'hwayoung']].map(l => l.map(id => ({ id })))].map(l => `<div>${l.map(c => `<span>${mini(c.id)}</span>`).join('')}</div>`).join('')}</div>
    <div class="stack">${any ? `<button class="primary" id="cont">이어하기 (${now && now.kind !== 'turn' ? '첫 출근' : `${save.group || '연습생'}, ${dateLabel(save.turn)}`})</button>` : ''}<button class="${any ? '' : 'primary'}" id="new">처음부터 시작</button><button class="plain" id="names">선배 팀 이름 바꾸기</button><button class="plain" id="load">저장 파일 불러오기</button>${any ? '' : `<p class="hint">${/KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER|; wv\)/i.test(navigator.userAgent) || !store.ok ? '앱 안에서 연 창은 진행이 지워질 수 있어요. Safari나 Chrome에서 열어주세요.' : '하던 게임이 안 보이면, 처음 하던 브라우저에서 열어주세요.'}</p>`}</div></div>`;
  $('#load').onclick = importSave; $('#names').onclick = renameSeniors;
  if (any) $('#cont').onclick = proceed;
  $('#new').onclick = async () => { if (!any || await sheet(`<h2>처음부터 시작할까요?</h2><p>지금 저장된 진행은 지워져요.</p><button class="primary" data-v="y">새로 시작</button><button data-v="">취소</button>`)) setup(); };
}

// 마지막으로 보던 곳으로 간다
function proceed() {
  const save = store.get(SAVE), now = store.get(NOW); store.del(HOME);
  if (now) return resume(now);
  S = upgrade(save);
  if (S.done && S.turn >= LAST_TURN) return finalScreen();
  if (S.done) { S.done = false; pushFeed(); }
  hub(); window.scrollTo(0, 0);
}

function setup() {
  store.del(HOME);
  let perk = 'master';
  const btn = (n, v, cur, h) => `<button type="button" data-${n}="${v}" aria-pressed="${v === cur}">${h}</button>`;
  app.innerHTML = `<form class="form"><h1>입사 지원서</h1>
    <div><label for="nm">이름</label><input type="text" id="nm" maxlength="8" autocomplete="off" placeholder="게임에서 불릴 이름"><p id="err" class="down" role="alert"></p></div>
    <fieldset><legend>덕질 경력 (이력서엔 못 쓴 것)</legend><div class="stack">${Object.entries(PERKS).map(([k, p]) => btn('perk', k, perk, `<b>${p.t}</b><small>${p.d}</small>`)).join('')}</div></fieldset>
    <button class="primary">지원하기</button></form>`;
  const f = $('form');
  f.onclick = e => { const b = e.target.closest('[data-perk]'); if (!b) return; perk = b.dataset.perk; f.querySelectorAll('[data-perk]').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  f.onsubmit = async e => {
    e.preventDefault(); const me = clean($('#nm').value);
    if (!me) { $('#err').textContent = '이름을 적어주세요.'; $('#nm').focus(); return; }
    S = newState(me, perk); startRun('prologue'); prologue();
  };
  window.scrollTo(0, 0);
}

async function prologue() { await play(PROLOGUE); pushFeed(); hub(); window.scrollTo(0, 0); }

// 저장을 파일로 옮긴다. 브라우저 기록을 지우거나 기기를 바꿀 때를 위한 것
function exportSave() {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
  a.href = url; a.download = `jungso-${S.turn}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function importSave() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = async () => {
    try {
      const s = JSON.parse(await f.files[0].text());
      if (s.v !== newState('', 'master').v || !(s.turn >= 1) || !Array.isArray(s.members) || !s.members.every(m => cand(m.id))) throw 0;
      if ((store.get(SAVE) || store.get(NOW)) && !await sheet(`<h2>이 파일로 바꿀까요?</h2><p>지금 이 브라우저에 있는 진행은 지워져요.</p><button class="primary" data-v="y">불러오기</button><button data-v="">취소</button>`)) return;
      for (const t of [s, s.g]) if (t) for (const k of ['me', 'group', 'fandom']) if (k in t) t[k] = clean(String(t[k] || ''));
      S = upgrade(s); pushFeed(); hub(); window.scrollTo(0, 0);
    } catch { note('불러오지 못했어요', '이 게임에서 저장한 파일이 맞는지 확인해주세요.'); }
  };
  f.click();
}

function pushFeed() {
  const k = !debuted() ? 'pre' : S.fans < 1500 ? 'small' : S.turn <= 32 ? 'mid' : 'big';
  const list = [...FEED[k], ...(S.g && debuted(S.g) ? FEED.girls : [])];
  const pool = list.filter(t => !S.feed.includes(t));
  S.feed = [...(pool.length > 1 ? pool : list)].sort(() => Math.random() - .5).slice(0, 3);
  S.feedWho = pick(S.members).id;
}

// ---- 메인 화면 ----
function hub() {
  store.set(SAVE, S); endRun();
  const T = S.g && S.view === 'girls' ? S.g : S, two = !!S.g, managed = two && T === S && S.auto;
  const next = (list, t2, who) => { const t = list.find(x => x > S.turn); return t ? `${who}${debuted(t2) ? '컴백' : '데뷔'}까지 ${(t - S.turn) * 2}주` : ''; };
  const goal = [next(RELEASE_TURNS, S, two ? '남자 팀 ' : ''), two ? next(GIRL_RELEASE_TURNS, S.g, '여자 팀 ') : ''].filter(Boolean).join(', ') || `마지막 이야기까지 ${(LAST_TURN - S.turn) * 2}주`;
  const plans = Object.entries(PLANS).filter(([, p]) => !p.debut || debuted(T));
  const cost = () => { const el = $('#cost'); if (el) el.textContent = `이번 지출 약 ${won(planCost() + overhead())}`; };
  // n: 1은 남자 팀(처음엔 유일한 칸), 2는 여자 팀
  const acts = (n, set, list, cur, target) => `<div class="acts" data-slot="${n}">${Object.entries(set).map(([k, a]) => `<button data-a="${k}" aria-pressed="${cur === k}"><b>${a.t}</b><small>${a.d}</small></button>${k === 'talk' ? `<div class="targets" ${cur === 'talk' ? '' : 'hidden'}><span style="flex-basis:100%">누구와 이야기할까요?</span>${list.map(m => `<button data-t="${m.id}" aria-pressed="${target === m.id}">${nick(m.id)}</button>`).join('')}</div>` : ''}`).join('')}</div>`;
  const card = m => {
    const c = cand(m.id);
    return `<article class="card"><div class="photo">${mini(m.id, m.mental < 30 || m.cond < 25 ? 'sad' : '')}</div><div class="info"><header><b>${fullName(m.id)}</b><small>${c.born}년생, ${c.tag}</small></header>
      <div class="stats">${Object.keys(STATS).map(k => statBar(STATS[k], m[k])).join('')}${statBar('컨디션', m.cond, 'c' + (m.cond < 30 ? ' low' : ''))}${statBar('멘탈', m.mental, 'c' + (m.mental < 30 ? ' low' : ''))}${statBar('신뢰', m.trust, 'c')}</div></div>
      ${managed ? '' : `<div class="plans" data-m="${m.id}">${m.rest ? `<p>회복 중이에요. 이번엔 쉬어야 해요.</p>` : plans.map(([k, p]) => `<button data-p="${k}" title="${p.t}" aria-pressed="${m.plan === k}">${p.s}</button>`).join('')}</div>`}</article>`;
  };
  const songs = t => t.releases.length ? `<div class="kv num" style="margin-top:12px">${t.releases.map(r => `<span>〈${r.t}〉</span><b>${r.score}점</b>`).join('')}</div>` : '';
  app.innerHTML = `<div class="top num"><b>${S.group || '어라운드엔터 연습생'}</b><span>${dateLabel(S.turn)}</span><span>자금 ${won(S.money)}</span><span>팬 ${num(S.fans)}</span>${two ? `<span>${S.g.group || '여자 팀'} 팬 ${num(S.g.fans)}</span>` : ''}<span>인지도 ${num(S.fame)}</span><span class="goal">${goal}</span></div>
  <div class="cols"><section>${two ? `<div class="tabs"><button data-view="boys" aria-pressed="${T === S}">${S.group}</button><button data-view="girls" aria-pressed="${T !== S}">${S.g.group || '여자 팀 연습생'}</button></div>` : ''}<div class="head"><h2>멤버 스케줄</h2><small id="cost"></small></div>
    ${two && T === S ? `<button class="opt auto" id="auto-plan" aria-pressed="${S.auto}"><b>${S.auto ? '매니저님이 스케줄을 짜는 중' : '매니저님께 스케줄 맡기기'}</b><small>${S.auto ? '누르면 내가 직접 짤 수 있어요.' : '지친 멤버는 쉬게 하고, 약한 부분을 연습시켜요.'}</small></button>` : ''}
    ${T.members.length > 1 && !managed ? `<div class="bulk"><span>전원 한 번에</span><div class="plans">${plans.map(([k, p]) => `<button data-all="${k}" title="${p.t}">${p.s}</button>`).join('')}</div></div>` : ''}<div class="cards">${T.members.map(card).join('')}</div></section>
  <div class="stack" style="align-content:start;gap:28px">${two ? `<section><div class="head"><h2>내 체력</h2><small>${S.sick ? '이번엔 병원에 있어요' : '양쪽 다 일하면 줄고, 맡기고 쉬면 회복돼요. 오래 안 챙긴 팀은 신뢰가 식어요'}</small></div><div class="stats" style="display:block">${statBar('체력', S.hp, 'c' + (S.hp < 30 ? ' low' : ''))}</div></section>
    <section><div class="head"><h2>${S.group} 쪽 할 일</h2></div>${acts(1, { ...ACTIONS, skip: SKIP }, S.members, S.action, S.target)}</section>
    <section><div class="head"><h2>${S.g.group || '여자 팀'} 쪽 할 일</h2></div>${acts(2, { ...GIRL_ACTIONS, skip: SKIP }, S.g.members, S.action2, S.target2)}</section>`
    : `<section><div class="head"><h2>내가 할 일</h2></div>${acts(1, ACTIONS, S.members, S.action, S.target)}</section>`}
  <section><div class="head"><h2>회사 상황</h2></div><div class="kv num"><span>팀워크</span><b>${num(S.team)}</b>${two ? `<span>여자 팀 팀워크</span><b>${num(S.g.team)}</b><span>스튜디오 모아 협업 신뢰</span><b>${num(S.collab)}</b>` : ''}<span>대표님 신뢰</span><b>${num(S.boss)}</b><span>과장님 신뢰</span><b>${num(S.chief)}</b><span>지금 유행</span><b>${S.knowTrend ? CONCEPTS[S.trend].t : '모름 (눈팅 필요)'}</b></div>${teams().map(songs).join('')}</section>
  <section><div class="head"><h2>비밀 덕계 타임라인</h2></div><div class="feed">${S.feed.map(t => `<p>${fmt(t, { x: S.feedWho })}</p>`).join('')}</div></section>
  ${store.ok ? '' : '<p class="down" role="alert">이 브라우저에서 자동 저장이 막혀 있어요. 시크릿 창이 아닌지 확인해주세요.</p>'}<p class="saved">진행은 자동으로 저장돼요. 껐다 켜도 보던 곳에서 이어져요.</p><button class="plain" id="names">선배 팀 이름 바꾸기</button><button class="plain" id="quit">타이틀로 나가기</button><button class="plain" id="export">다른 기기로 옮기기 (저장 파일)</button></div></div>
  <div class="go"><button class="primary" id="run">2주 진행하기</button></div>`;
  cost();
  const press = (b, sel, root) => root.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x === b));
  app.onclick = e => {
    const hit = s => e.target.closest(s);
    const all = hit('[data-all]'), v = hit('[data-view]'), p = hit('[data-p]'), a = hit('[data-a]'), t = hit('[data-t]');
    if (all) { T.members.forEach(m => { if (!m.rest) { m.plan = all.dataset.all; const box = $(`[data-m=${m.id}]`); press($(`[data-p=${m.plan}]`, box), '[data-p]', box); } }); cost(); }
    if (v) { S.view = v.dataset.view; hub(); }
    if (hit('#auto-plan')) { S.auto = !S.auto; hub(); }
    if (p) { const box = p.closest('[data-m]'); mem(box.dataset.m).plan = p.dataset.p; press(p, '[data-p]', box); cost(); }
    if (a || t) {
      const slot = (a || t).closest('[data-slot]'), second = slot.dataset.slot === '2';
      if (a) { S[second ? 'action2' : 'action'] = a.dataset.a; press(a, '[data-a]', slot); $('.targets', slot).hidden = a.dataset.a !== 'talk'; }
      else { S[second ? 'target2' : 'target'] = t.dataset.t; press(t, '[data-t]', slot); }
    }
    if (all || p || a || t) store.set(SAVE, S);
  };
  $('#quit').onclick = () => { store.set(SAVE, S); store.set(HOME, 1); titleScreen(); };
  $('#export').onclick = exportSave; $('#names').onclick = renameSeniors;
  $('#run').onclick = () => { startRun('turn'); nextTurn(); };
}

async function nextTurn() {
  $('#run').disabled = true;
  const r = runWeek();
  await sheet(`<h2>${dateLabel(S.turn)} 결과</h2><div class="rows">${r.rows.map(x => `<div class="row">${mini(x.id, x.great ? 'happy' : '')}<span><b>${nick(x.id)}</b><br>${x.plan}</span><span class="num up">${x.great ? '대성공! ' : ''}${x.gain}</span></div>`).join('')}</div>
    ${r.mine.map(t => `<p><b>나</b> ${t}</p>`).join('')}${r.notes.map(n => `<p class="down">${n}</p>`).join('')}
    <div class="kv num"><span>자금</span><span>${signed(r.d.money)}만원</span>${r.d.fans ? `<span>팬</span><span>${signed(r.d.fans)}</span>` : ''}${r.d.gfans ? `<span>여자 팀 팬</span><span>${signed(r.d.gfans)}</span>` : ''}</div><button class="primary" data-v="1">다음</button>`);
  // 정해진 때가 되면 사건, 신뢰가 쌓이면 멤버 이야기, 아니면 가끔 랜덤 이벤트
  const side = nextSide();
  const open = !side && everyone().find(m => { const ep = (PERSONAL[m.id] || [])[m.story]; return ep && m.trust >= ep.at && !m.rest; });
  let arc;
  if (side) await play(side.s);
  else if (open) {
    const ep = PERSONAL[open.id][open.story++];
    await play([...ep.s, ...(open.story === 1 ? [`{${open.id}:이가} 한 단계 성장했다. 앞으로 레슨 효율이 15% 오른다.`] : [])]);
  } else if (!(arc = nextArc()) && S.turn > 2 && Math.random() < (MAIN[S.turn + 1] ? .3 : 1)) {
    const pool = RANDOM.filter(e => !S.seen[e.id] && (!e.d || debuted()) && S.turn >= (e.min || 0));
    if (pool.length) { const e = pick(pool); S.seen[e.id] = 1; await play(e.s, { m: pick(S.members).id }); }
  }
  if (!arc) arc = nextArc();
  if (arc) await play([`${fullName(arc.id)}의 이야기 ${arc.n}. 〈${arc.t}〉`, ...arc.s], {}, (arc.s[0] || {}).bg);
  if (await broke()) return;
  S.turn++;
  const main = MAIN[S.turn];
  if (main) {
    if (main.release) { await play(main.pre); await releaseFlow(main); } else await play(main.s);
    if (await broke()) return;
  }
  if (S.turn >= LAST_TURN) { S.done = true; store.set(SAVE, S); return finalScreen(); }
  pushFeed(); hub(); window.scrollTo(0, 0);
}
async function broke() {
  if (S.money >= 0) return false;
  if (S.loans < 2) { S.loans++; await play(LOAN); if (S.money < 0) S.money = 100; return false; }
  await play(SOCK_ENDING);
  const back = store.get(SAVE); if (back) { back.money = Math.max(0, back.money) + 800; store.set(SAVE, back); }   // 저장은 지우지 않는다. 이번 턴 앞에서 다시 해볼 수 있다
  summary('다시, 어라운드상사', '자금이 바닥났다. 타이틀에서 이어하기를 누르면 과장님이 비상금 800만원을 들고 이번 턴 앞에서 기다린다. 행사와 지출을 조금 더 챙겨보자.');
  return true;
}

// ---- 활동 ----
async function releaseFlow(main) {
  const T = main.release === 2 ? S.g : S, first = !debuted(T), demos = demoList(T);
  const budget = `<p class="num">가진 돈 ${won(S.money)}</p>`;
  const can = c => c <= S.money || c === Math.min(...demos.map(d => d.cost));
  const song = demos[await sheet(`<h2>${first ? '데뷔곡' : '타이틀곡'}을 골라주세요</h2>${budget}<p>${S.knowTrend ? `지금 유행은 ${CONCEPTS[S.trend].t} 콘셉트예요.` : '지금 유행은 모르는 상태예요. 감으로 가야 해요.'}</p>${demos.map((s, i) => {
    const w = Object.entries(CONCEPTS[s.c].w).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => STATS[x[0]]).join('·');
    return `<button class="opt" data-v="${i}" ${can(s.cost) ? '' : 'disabled'}><b>${s.t}</b> ${CONCEPTS[s.c].t}, ${s.cost ? won(s.cost) : '무료'}<small>${s.d}</small><small>${w} 실력이 중요해요</small></button>`;
  }).join('')}`)];
  const left = S.money - song.cost;
  const center = await sheet(`<h2>센터는 누구로 할까요?</h2><p>비주얼과 끼가 높을수록 유리해요.</p>${T.members.map(m => `<button class="opt" data-v="${m.id}"><b>${fullName(m.id)}</b><small>비주얼 ${Math.round(m.vi)}, 끼 ${Math.round(m.st)}</small></button>`).join('')}`);
  const mv = MVS[await sheet(`<h2>뮤직비디오는 어떻게 찍을까요?</h2><p class="num">곡값을 내면 ${won(left)}이 남아요.</p>${MVS.map((v, i) => `<button class="opt" data-v="${i}" ${i === 0 || v.cost <= left ? '' : 'disabled'}><b>${v.t}</b> ${won(v.cost)}<small>${v.d}</small></button>`).join('')}`)];
  const stage = await stageGame(song);
  const r = release(song, center, mv, stage, T);
  await play(main.post);
  const best = Object.entries(r.parts).sort((a, b) => b[1] - a[1]);
  await sheet(`<h2>〈${r.t}〉 활동 결과</h2><div><div class="rank">${r.score}점</div><p>${main.chart || '음원 차트에는 들지 못했다.'} ${r.score >= 65 ? '그래도 들은 사람은 다시 들었다.' : r.score >= 50 ? '그래도 끝까지 들은 사람이 있다.' : '여기서부터 시작이다.'}</p></div>
    <div class="kv num">${best.map(([k, v]) => `<span>${k}</span>${v < 0 ? `<span class="down">−${Math.abs(v).toFixed(1)}</span>` : `<span>${v.toFixed(1)}</span>`}`).join('')}</div>
    <div class="kv num"><span>새로 생긴 팬</span><b class="up">+${num(r.gain)}</b><span>음반·음원 수익</span><b class="up">+${won(r.sales)}</b></div><button class="primary" data-v="1">다음</button>`);
}

// 타이밍 미니게임. 0~8점
function stageGame(song) {
  const N = 5;
  return sheet(`<h2>〈${song.t}〉 무대</h2><p id="msg">응원법은 타이밍! 막대가 빨간 칸에 올 때 누르세요. 총 ${N}번이에요.</p><div class="bar"><div class="zone"><i></i></div><div class="mark"></div></div><button class="primary tap">시작</button><button class="plain" id="auto">애들을 믿고 맡긴다 (보통 점수)</button>`, (p, done) => {
    const mark = $('.mark', p), zone = $('.zone', p), tap = $('.tap', p);
    let n = 0, sc = 0, pos = 0, z = 0, t0 = 0, state = 'idle', raf;
    const width = 26;
    const next = () => { z = rnd(5, 95 - width); zone.style.left = z + '%'; zone.style.width = width + '%'; t0 = performance.now(); state = 'run'; };
    const loop = t => { if (!p.isConnected) return; if (state === 'run') { const x = Math.max(0, t - t0) / (1150 - n * 90) % 2; pos = (x > 1 ? 2 - x : x) * 100; mark.style.left = pos + '%'; } raf = requestAnimationFrame(loop); };
    const finish = v => { cancelAnimationFrame(raf); done(v); };
    $('#auto', p).onclick = () => finish(4);
    tap.onclick = () => {
      if (state === 'end') return finish(sc);
      if (state === 'wait') return;
      if (state === 'idle') { $('#auto', p).remove(); tap.textContent = '지금!'; raf = requestAnimationFrame(loop); return next(); }
      const d = Math.abs(pos - (z + width / 2)) / (width / 2), hit = d < .32 ? 1.6 : d <= 1 ? 1 : 0;
      sc += hit; n++; state = 'wait';
      $('#msg', p).textContent = `${n}/${N} ${hit > 1 ? '완벽해요! 함성이 터졌어요.' : hit ? '좋아요! 떼창이 맞았어요.' : '살짝 엇나갔어요.'}`;
      setTimeout(() => { if (n < N) next(); else { state = 'end'; tap.textContent = '무대를 마친다'; } }, 550);
    };
  });
}

// ---- 마무리 화면 ----
function summary(title, desc) {
  endRun();
  app.onclick = null;
  const after = m => m.trust >= 70 ? '이제 별일 없어도 전화한다.' : m.trust >= 40 ? '가끔 새벽에 연락이 온다. 용건은 없다.' : '아직 조금 어색하다. 더 많이 이야기해야지.';
  app.innerHTML = `<div class="form"><div><h1>${title}</h1><p>${desc}</p></div><div class="kv num"><span>${S.group || '데뷔 전'} 팬</span><b>${num(S.fans)}명</b>${S.g ? `<span>${S.g.group || '여자 팀'} 팬</span><b>${num(S.g.fans)}명</b>` : ''}<span>인지도</span><b>${num(S.fame)}</b><span>남은 돈</span><b>${won(Math.max(0, S.money))}</b></div>
    <div class="rows">${everyone().map(m => `<div class="row two-col">${mini(m.id, 'happy')}<span><b>${fullName(m.id)}</b><br>${after(m)}</span></div>`).join('')}</div><button class="primary" id="again">타이틀로</button></div>`;
  window.scrollTo(0, 0); $('#again').onclick = () => { store.set(HOME, 1); titleScreen(); };
}
const finalScreen = () => { const [t, d] = finale(); summary(t, `${d} 〈중소의 기적〉 완결. 끝까지 함께해줘서 고마워요.`); };

if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});   // 브라우저가 저장을 함부로 비우지 않게 부탁한다
document.addEventListener('dblclick', e => e.preventDefault());   // 두 번 탭 확대 막기 (touch-action을 모르는 브라우저용)
// 새로고침하거나 껐다 켜면 보던 장면에서 바로 이어진다. 타이틀로 나갔을 때만 타이틀에서 시작한다
const boot = () => { try { if (!store.get(HOME) && (store.get(SAVE) || store.get(NOW))) proceed(); else titleScreen(); } catch (e) { console.error(e); titleScreen(); } };
boot();
if (!store.get(SAVE) && !store.get(NOW)) store.recover().then(ok => { useNames(store.get(CAST)); if (ok && $('.title')) boot(); });
