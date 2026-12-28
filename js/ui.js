// 화면과 진행 흐름
const $ = (q, el = document) => el.querySelector(q);
const app = $('#app'), layer = $('#layer');
const SAVE = 'jungso-save', ENDS = 'jungso-endings';
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } }, del: k => { try { localStorage.removeItem(k); } catch { /* 무시 */ } } };
const clean = s => s.replace(/[<>&"'{}$]/g, '').trim();
const num = n => Math.round(n).toLocaleString();
const won = n => `${num(n)}만원`;
const signed = n => `<span class="${n < 0 ? 'down' : 'up'}">${n < 0 ? '−' : '+'}${num(Math.abs(n))}</span>`;
const fxHtml = list => list.length ? `<div class="fx">${list.map(f => `<span class="${f.up ? 'up' : 'down'}">${f.t}</span>`).join('')}</div>` : '';
const statBar = (label, v, cls = '') => `<div class="stat ${cls}"><span>${label}</span><i><b style="width:${v}%"></b></i><span class="num">${Math.round(v)}</span></div>`;
const NAMES = { boss: '대표님', chief: '한지영 과장' };

// 창을 띄우고 data-v 버튼을 기다린다
function sheet(html, bind) {
  return new Promise(res => {
    layer.innerHTML = `<div class="sheet"><div class="panel" role="dialog" aria-modal="true">${html}</div></div>`;
    const p = $('.panel', layer), done = v => { layer.innerHTML = ''; res(v); };
    p.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v); });
    if (bind) bind(p, done);
    const f = $('input, button', p); if (f) f.focus({ preventScroll: true });
  });
}
const note = (t, body) => sheet(`<h2>${t}</h2><div>${body}</div><button class="primary" data-v="1">확인</button>`);
const askText = (t, desc, max, ph) => sheet(`<h2>${t}</h2><p>${desc}</p><input type="text" maxlength="${max}" aria-label="${t}" placeholder="${ph}"><button class="primary">결정</button>`, (p, done) => {
  const go = () => { const v = clean($('input', p).value); if (v) done(v); else $('input', p).focus(); };
  $('.primary', p).onclick = go; $('input', p).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
});

// ---- 대본 재생 ----
async function play(steps, ctx = {}, bg = 'office') {
  let vn, skipping = false;
  const open = () => {
    if (vn && vn.isConnected) return;
    layer.innerHTML = `<div class="vn"><button class="skip">빨리 넘기기</button><div class="who"></div><div class="box" aria-live="polite"></div></div>`;
    vn = $('.vn', layer); setBg(vn, bg);
    $('.skip', vn).onclick = e => { e.stopPropagation(); skipping = true; vn.click(); };
  };
  const wait = () => skipping ? Promise.resolve() : new Promise(r => {
    const t0 = performance.now();
    const done = e => {
      if (e.type === 'keydown' && (e.repeat || !['Enter', ' '].includes(e.key) || e.target.closest('.skip'))) return;
      if (e.type === 'keydown') e.preventDefault();
      if (!skipping && performance.now() - t0 < 120) return;
      vn.removeEventListener('click', done); document.removeEventListener('keydown', done); r();
    };
    vn.addEventListener('click', done); document.addEventListener('keydown', done);
  });
  const show = async (who, text, mood, fx = []) => {
    open();
    const id = ctx[who] && cand(ctx[who]) ? ctx[who] : who;
    const name = !who ? '' : who === 'me' ? S.me : NAMES[who] || (cand(id) ? fullName(id) : who);
    $('.who', vn).innerHTML = who && who !== 'me' ? sprite(id, mood) : '';
    $('.box', vn).innerHTML = `<div class="name">${name}</div><p class="line">${fmt(text, ctx)}</p>${fxHtml(fx)}<span class="next" aria-hidden="true">▼</span>`;
    await wait();
  };
  const run = async list => {
    for (const s of list) {
      if (typeof s === 'string') await show('', s);
      else if (Array.isArray(s)) await show(s[0], s[1], s[2]);
      else if (s.bg) { bg = s.bg; open(); setBg(vn, bg); }
      else if (s.fx) { const fx = applyFx(s.fx, ctx); skipping = false; await show('', '…무언가 달라졌다.', '', fx); }
      else if (s.nameGroup) {
        S.group = await askText('팀 이름을 지어주세요', '앞으로 모두가 부르게 될 이름이에요.', 12, '예: 첫차');
        S.fandom = await askText('팬덤 이름도 정해요', `${josa(S.group, '을를')} 사랑해줄 사람들의 이름이에요.`, 12, '예: 정류장');
      } else if (s.evalStage) await evaluation(s.evalStage, show);
      else if (s.c) {
        open(); skipping = false;
        const box = $('.box', vn); const n = $('.next', box); if (n) n.remove();
        const d = document.createElement('div'); d.className = 'stack'; d.style.marginTop = '12px';
        d.innerHTML = s.c.map((c, i) => `<button data-i="${i}">${fmt(c[0], ctx)}</button>`).join(''); box.append(d); box.scrollTop = 1e4;
        const i = await new Promise(r => { d.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { e.stopPropagation(); r(+b.dataset.i); } }; });
        const fx = applyFx(s.c[i][1], ctx);
        if (s.c[i][2]) await run(s.c[i][2]);
        if (fx.length) { skipping = false; await show('', '…무언가 달라졌다.', '', fx); }
      }
    }
  };
  await run(steps);
  layer.innerHTML = '';
}

async function evaluation(n, show) {
  const goal = n === 1 ? 38 : 47;
  for (const m of S.members) {
    const keys = Object.keys(STATS), best = keys.reduce((a, k) => m[k] > m[a] ? k : a), worst = keys.reduce((a, k) => m[k] < m[a] ? k : a);
    const ok = keys.reduce((a, k) => a + m[k], 0) / 4 >= goal;
    const nm = nick(m.id);
    await show(m.id, ok ? `(${STATS[best]}에서 시선을 확 끈다. 노래가 끝나고도 자세가 흐트러지지 않는다.)` : `(${STATS[best]}은 좋다. 그런데 ${STATS[worst]}에서 자꾸 흔들린다.)`, ok ? 'happy' : 'sad');
    await show(n === 1 ? 'chief' : 'boss', ok ? `${nm}, 통과. ${n === 1 ? '돈 쓴 보람이 있네요.' : '아이고, 잘한다 잘해!'}` : `${nm}, ${n === 1 ? `${STATS[worst]} 레슨 늘리죠. 예산은 제가 맞춰볼게요.` : `괜찮아! 나는 ${STATS[worst]} 때문에 앨범이 312장 팔렸어!`}`, ok ? 'happy' : '');
    if (ok) { m.mental = clamp(m.mental + 6); m.trust = clamp(m.trust + 3); } else m.mental = clamp(m.mental - 3);
  }
  const all = S.members.reduce((a, m) => a + (m.vo + m.da + m.st + m.vi) / 4, 0) / 4 >= goal;
  await show('', all ? '평균 이상. 대표님이 투자금을 조금 더 꺼냈다.' : '갈 길이 멀다. 그래도 끝나고 다 같이 박스를 치웠다.', '', applyFx(all ? { money: 300, team: 4 } : { team: 4 }));
}

// ---- 타이틀과 시작 ----
function titleScreen() {
  const save = store.get(SAVE), ends = store.get(ENDS) || [];
  S = null; layer.innerHTML = '';
  app.innerHTML = `<div class="title"><div class="line">${['vet', 'face', 'global', 'fun'].map(i => `<span>${sprite(i)}</span>`).join('')}</div>
    <div><h1>중소의 기적</h1><p>양말 회사에 입사했는데, 한 달 만에 아이돌을 키우게 됐다.</p></div>
    <div class="stack">${save ? `<button class="primary" id="cont">이어하기 (${save.group || '연습생'} ${save.week}주차)</button>` : ''}<button class="${save ? '' : 'primary'}" id="new">처음부터 시작</button></div>
    ${ends.length ? `<p class="mute">본 엔딩 ${ends.length}/${Object.keys(ENDINGS).length}: ${ends.map(k => ENDINGS[k].t).join(', ')}</p>` : ''}</div>`;
  if (save) $('#cont').onclick = () => { S = save; hub(); };
  $('#new').onclick = async () => { if (!save || await sheet(`<h2>처음부터 시작할까요?</h2><p>지금 저장된 진행은 지워져요.</p><button class="primary" data-v="y">새로 시작</button><button data-v="">취소</button>`)) setup(); };
}

function setup() {
  let perk = 'master', gender = 'b';
  const btn = (n, v, cur, h) => `<button type="button" data-${n}="${v}" aria-pressed="${v === cur}">${h}</button>`;
  app.innerHTML = `<form class="form"><h1>입사 지원서</h1>
    <div><label for="nm">이름</label><input type="text" id="nm" maxlength="8" autocomplete="off" placeholder="게임에서 불릴 이름"><p id="err" class="down" role="alert"></p></div>
    <fieldset><legend>덕질 경력 (이력서엔 못 쓴 것)</legend><div class="stack">${Object.entries(PERKS).map(([k, p]) => btn('perk', k, perk, `<b>${p.t}</b><small>${p.d}</small>`)).join('')}</div></fieldset>
    <fieldset><legend>키우고 싶은 팀</legend><div class="two">${btn('gender', 'b', gender, '보이그룹')}${btn('gender', 'g', gender, '걸그룹')}</div></fieldset>
    <button class="primary">지원하기</button></form>`;
  const f = $('form');
  f.onclick = e => { const b = e.target.closest('[aria-pressed]'); if (!b) return; const k = b.dataset.perk ? 'perk' : 'gender'; if (k === 'perk') perk = b.dataset.perk; else gender = b.dataset.gender; f.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  f.onsubmit = async e => {
    e.preventDefault(); const me = clean($('#nm').value);
    if (!me) { $('#err').textContent = '이름을 적어주세요.'; $('#nm').focus(); return; }
    S = newState(me, perk, gender);
    await play(PROLOGUE); audition();
  };
  window.scrollTo(0, 0);
}

function audition() {
  const sel = new Set();
  app.innerHTML = `<div style="padding:28px 0 16px"><h1>공개 오디션</h1><p>전단지 200장에 지원자 여덟 명. 함께할 네 명을 골라주세요.</p></div><div class="aud">${CANDIDATES.map(c => `
    <button data-id="${c.id}" aria-pressed="false"><span class="photo">${sprite(c.id)}</span><span class="info"><b>${fullName(c.id)}</b> <small class="mute">${c.age}세, ${c.tag}</small>
    <span class="stats">${Object.keys(STATS).map(k => statBar(STATS[k], c.s[k])).join('')}</span><p>${c.intro}</p><p><small class="mute">${c.perk}</small></p>
    ${S.perk === 'eye' ? `<p><small>떡잎: ${Object.keys(STATS).filter(k => c.g[k] > 1).map(k => `${STATS[k]} ${c.g[k] >= 1.15 ? '크게 ' : ''}늘 상`).join(', ') || '이미 완성형'}</small></p>` : ''}</span></button>`).join('')}</div>
    <div class="go"><span class="num" id="cnt">0/4</span><button class="primary" disabled>이 넷으로 간다</button></div>`;
  window.scrollTo(0, 0);
  const go = $('.go .primary');
  $('.aud').onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id;
    if (sel.has(id)) sel.delete(id); else if (sel.size < 4) sel.add(id); else return;
    b.setAttribute('aria-pressed', sel.has(id)); $('#cnt').textContent = `${sel.size}/4`; go.disabled = sel.size !== 4;
  };
  go.onclick = async () => { addMembers([...sel]); await play(AFTER_AUDITION, pair()); pushFeed(); hub(); };
}

// 두 멤버를 뽑는다. a가 b보다 나이가 많거나 같다
function pair() {
  const two = [...S.members].sort(() => Math.random() - .5).slice(0, 2).map(m => m.id).sort((x, y) => cand(y).age - cand(x).age);
  return { a: two[0], b: two[1], m: pick(S.members).id };
}
function pushFeed() {
  const k = !debuted() ? 'pre' : S.fans < 6000 ? 'small' : S.fans < 30000 ? 'mid' : 'big';
  const pool = FEED[k].filter(t => !S.feed.includes(t));
  S.feed = [...(pool.length > 1 ? pool : FEED[k])].sort(() => Math.random() - .5).slice(0, 3);
  S.feedWho = pick(S.members).id;
}

// ---- 메인 화면 ----
function hub() {
  store.set(SAVE, S);
  const nr = RELEASE_WEEKS.find(w => w > S.week), i = RELEASE_WEEKS.indexOf(nr);
  const goal = nr ? `${['데뷔', '첫 컴백', '연말 컴백'][i]}까지 ${nr - S.week}주` : `연말 시상식까지 ${LAST_WEEK - S.week}주`;
  const plans = Object.entries(PLANS).filter(([, p]) => !p.debut || debuted());
  const targets = `<div class="targets" id="tg" ${S.action === 'talk' ? '' : 'hidden'}><span style="flex-basis:100%">누구와 이야기할까요?</span>${S.members.map(m => `<button data-t="${m.id}" aria-pressed="${S.target === m.id}">${nick(m.id)}</button>`).join('')}</div>`;
  const cost = () => { const el = $('#cost'); if (el) el.textContent = `이번 주 지출 약 ${won(planCost() + overhead())}`; };
  app.innerHTML = `<div class="top num"><b>${S.group || '한별엔터 연습생'}</b><span>${S.week}주차</span><span>자금 ${won(S.money)}</span><span>팬 ${num(S.fans)}</span><span>인지도 ${num(S.fame)}</span><span class="goal">${goal}</span></div>
  <div class="cols"><section><div class="head"><h2>멤버 스케줄</h2><small id="cost"></small></div><div class="cards">${S.members.map(m => {
    const c = cand(m.id);
    return `<article class="card"><div class="photo">${sprite(m.id, m.mental < 30 || m.cond < 25 ? 'sad' : '')}</div><div class="info"><header><b>${fullName(m.id)}</b><small>${c.tag}</small></header>
      <div class="stats">${Object.keys(STATS).map(k => statBar(STATS[k], m[k])).join('')}${statBar('컨디션', m.cond, 'c' + (m.cond < 30 ? ' low' : ''))}${statBar('멘탈', m.mental, 'c' + (m.mental < 30 ? ' low' : ''))}${statBar('신뢰', m.trust, 'c')}</div></div>
      <div class="plans" data-m="${m.id}">${m.rest ? `<p>회복 중이에요. ${m.rest}주 뒤 복귀합니다.</p>` : plans.map(([k, p]) => `<button data-p="${k}" title="${p.t}" aria-pressed="${m.plan === k}">${p.s}</button>`).join('')}</div></article>`;
  }).join('')}</div></section>
  <div class="stack" style="align-content:start;gap:28px"><section><div class="head"><h2>이번 주 내가 할 일</h2></div><div class="acts">${Object.entries(ACTIONS).map(([k, a]) => `<button data-a="${k}" aria-pressed="${S.action === k}"><b>${a.t}</b><small>${a.d}</small></button>${k === 'talk' ? targets : ''}`).join('')}</div></section>
  <section><div class="head"><h2>회사 상황</h2></div><div class="kv num"><span>팀워크</span><b>${num(S.team)}</b><span>대표님 신뢰</span><b>${num(S.boss)}</b><span>과장님 신뢰</span><b>${num(S.chief)}</b><span>지금 유행</span><b>${S.knowTrend ? CONCEPTS[S.trend].t : '모름 (눈팅 필요)'}</b><span>음악방송 1위</span><b>${S.wins}회</b></div>
    ${S.releases.length ? `<div class="kv num" style="margin-top:12px">${S.releases.map(r => `<span>〈${r.t}〉</span><b>${r.rank ? `최고 ${r.rank}위` : '차트 밖'}</b>`).join('')}</div>` : ''}</section>
  <section><div class="head"><h2>비밀 덕계 타임라인</h2></div><div class="feed">${S.feed.map(t => `<p>${fmt(t, { x: S.feedWho })}</p>`).join('')}</div></section>
  <button class="plain" id="quit">타이틀로 나가기 (자동 저장돼요)</button></div></div>
  <div class="go"><button class="primary" id="run">${S.week}주차 시작</button></div>`;
  window.scrollTo(0, 0); cost();
  app.onclick = e => {
    const p = e.target.closest('[data-p]'), a = e.target.closest('[data-a]'), t = e.target.closest('[data-t]');
    const press = (b, sel, root) => root.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x === b));
    if (p) { const box = p.closest('[data-m]'); mem(box.dataset.m).plan = p.dataset.p; press(p, '[data-p]', box); cost(); }
    if (a) { S.action = a.dataset.a; press(a, '[data-a]', app); const tg = $('#tg'); tg.hidden = S.action !== 'talk'; }
    if (t) { S.target = t.dataset.t; press(t, '[data-t]', app); }
  };
  $('#quit').onclick = () => { store.set(SAVE, S); titleScreen(); };
  $('#run').onclick = nextWeek;
}

async function nextWeek() {
  $('#run').disabled = true;
  const r = runWeek();
  await sheet(`<h2>${S.week}주차 결과</h2><div class="rows">${r.rows.map(x => `<div class="row">${sprite(x.id, x.great ? 'happy' : '')}<span><b>${nick(x.id)}</b><br>${x.plan}</span><span class="num up">${x.great ? '대성공! ' : ''}${x.gain}</span></div>`).join('')}</div>
    <p><b>나</b> ${r.mine}</p>${r.notes.map(n => `<p class="down">${n}</p>`).join('')}
    <div class="kv num"><span>자금</span><span>${signed(r.d.money)}만원</span>${r.d.fans ? `<span>팬</span><span>${signed(r.d.fans)}</span>` : ''}</div><button class="primary" data-v="1">다음</button>`);
  // 신뢰가 쌓이면 멤버 이야기, 아니면 가끔 랜덤 이벤트
  const open = S.members.find(m => m.story < 2 && m.trust >= [45, 70][m.story] && (m.story === 0 || debuted()) && !m.rest);
  if (open) {
    const ctx = { ...pair(), m: open.id }, ep = PERSONAL[open.id][open.story];
    open.story++;
    await play([...ep.s, ...(open.story === 2 ? [AWAKEN] : [])], ctx);
  } else if (!MAIN[S.week + 1]) {
    const pool = RANDOM.filter(e => !S.seen[e.id] && (e.d === undefined || !!e.d === debuted()));
    const must = S.week >= 27 && pool.find(e => e.id === 'r12');
    if (pool.length && (must || Math.random() < .6)) { const e = must || pick(pool); S.seen[e.id] = 1; await play(e.s, pair()); }
  }
  if (await broke()) return;
  S.week++;
  if (S.week >= LAST_WEEK) return ending(endingKey());
  const main = MAIN[S.week];
  if (main) {
    const ctx = pair();
    if (main.release) { await play(main.pre, ctx); await releaseFlow(ctx); } else await play(main.s, ctx);
    if (await broke()) return;
  }
  pushFeed(); hub();
}
async function broke() {
  if (S.money >= 0) return false;
  if (!S.loan) { S.loan = 1; await play(LOAN, pair()); if (S.money < 0) S.money = 100; return false; }
  await ending('sock'); return true;
}

// ---- 활동 ----
async function releaseFlow(ctx) {
  const first = !debuted(), demos = demoList();
  const budget = `<p class="num">가진 돈 ${won(S.money)}</p>`;
  const can = c => c === 0 || c <= S.money;
  const song = demos[await sheet(`<h2>${first ? '데뷔곡' : '타이틀곡'}을 골라주세요</h2>${budget}<p>${S.knowTrend ? `지금 유행은 ${CONCEPTS[S.trend].t} 콘셉트예요.` : '지금 유행은 모르는 상태예요. 감으로 가야 해요.'}</p>${demos.map((s, i) => {
    const w = Object.entries(CONCEPTS[s.c].w).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => STATS[x[0]]).join('·');
    return `<button class="opt" data-v="${i}" ${can(s.cost) ? '' : 'disabled'}><b>${s.t}</b> ${CONCEPTS[s.c].t}, ${s.cost ? won(s.cost) : '무료'}<small>${s.d}</small><small>${w} 실력이 중요해요</small></button>`;
  }).join('')}`)];
  const left = S.money - song.cost;
  const center = await sheet(`<h2>센터는 누구로 할까요?</h2><p>비주얼과 끼가 높을수록 유리해요.</p>${S.members.map(m => `<button class="opt" data-v="${m.id}"><b>${fullName(m.id)}</b><small>비주얼 ${Math.round(m.vi)}, 끼 ${Math.round(m.st)}</small></button>`).join('')}`);
  const mv = MVS[await sheet(`<h2>뮤직비디오는 어떻게 찍을까요?</h2><p class="num">곡값을 내면 ${won(left)}이 남아요.</p>${MVS.map((v, i) => `<button class="opt" data-v="${i}" ${i === 0 || v.cost <= left ? '' : 'disabled'}><b>${v.t}</b> ${won(v.cost)}<small>${v.d}</small></button>`).join('')}`)];
  const stage = await stageGame(song);
  const r = release(song, center, mv, stage);
  if (first) await play([{ bg: 'stage' }, '조명이 켜진다. 3분 12초. 열한 해를 기다린 것치고는 너무 짧다.', ['a', '안녕하세요! {group}입니다!', 'happy'], '객석 어딘가에서 누군가 이름을 불렀다. 우리가 고용한 사람이 아니다. 진짜다.'], ctx);
  if (r.win) await play([{ bg: 'stage' }, `"이번 주 1위는… {group}의 〈${r.t}〉!"`, S.wins === 1 ? '첫 1위. 넷이 동시에 주저앉았다. 앙코르 무대는 반이 울음이고 반이 음이탈이었다. 내가 본 최고의 라이브였다.' : '또 1위. 이제 애들은 울지 않고 팬석을 먼저 본다. 우는 건 대표님 담당이다.'], ctx);
  const best = Object.entries(r.parts).sort((a, b) => b[1] - a[1]);
  await sheet(`<h2>〈${r.t}〉 활동 결과</h2><div><div class="rank">${r.rank ? `${r.rank}위` : '차트 밖'}</div><p>${r.rank ? '음원 차트 최고 순위' : '100위 안에는 들지 못했어요'}${r.win ? ', 음악방송 1위 달성' : ''}</p></div>
    <div class="kv num"><b>활동 점수</b><b>${r.score}/100</b>${best.map(([k, v]) => `<span>${k}</span>${v < 0 ? `<span class="down">−${Math.abs(v).toFixed(1)}</span>` : `<span>${v.toFixed(1)}</span>`}`).join('')}</div>
    <div class="kv num"><span>새로 생긴 팬</span><b class="up">+${num(r.gain)}</b><span>음반·음원 수익</span><b class="up">+${won(r.sales)}</b></div><button class="primary" data-v="1">다음</button>`);
}

// 타이밍 미니게임. 0~8점
function stageGame(song) {
  const N = 5;
  return sheet(`<h2>〈${song.t}〉 첫 무대</h2><p id="msg">응원법은 타이밍! 막대가 빨간 칸에 올 때 누르세요. 총 ${N}번이에요.</p><div class="bar"><div class="zone"><i></i></div><div class="mark"></div></div><button class="primary tap">시작</button><button class="plain" id="auto">애들을 믿고 맡긴다 (보통 점수)</button>`, (p, done) => {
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

// ---- 엔딩 ----
async function ending(key) {
  const E = ENDINGS[key], ctx = pair();
  await play([{ bg: key === 'sock' ? 'office' : 'hall' }, ...E.s], ctx);
  const seen = store.get(ENDS) || []; if (!seen.includes(key)) store.set(ENDS, [...seen, key]);
  store.del(SAVE);
  const after = m => m.trust >= 70 ? (key === 'sock' ? '아직도 매일 연습실에 온다. 양말도 같이 센다.' : '인터뷰마다 실장님 얘기를 한다. 제발 그만했으면 좋겠다. 아니, 더 했으면 좋겠다.') : m.trust >= 40 ? '가끔 새벽에 연락이 온다. 용건은 없다. 그게 좋다.' : '아직 조금 어색하다. 내년엔 더 많이 이야기해야지.';
  app.onclick = null;
  app.innerHTML = `<div class="form"><div><p>엔딩</p><h1>${E.t}</h1><p>${E.d}</p></div><div class="kv num"><span>팀</span><b>${S.group || '데뷔 전'}</b><span>팬</span><b>${num(S.fans)}명</b><span>음악방송 1위</span><b>${S.wins}회</b><span>남은 돈</span><b>${won(Math.max(0, S.money))}</b></div>
    <div class="rows"><h2>그 후</h2>${S.members.map(m => `<div class="row" style="grid-template-columns:44px 1fr">${sprite(m.id, 'happy')}<span><b>${fullName(m.id)}</b><br>${after(m)}</span></div>`).join('')}
    <div class="row" style="grid-template-columns:44px 1fr">${sprite('boss', 'happy')}<span><b>대표님</b><br>${S.boss >= 70 ? '노래방에서 〈구멍 난 양말〉을 부른다. 이제 애들이 화음을 넣는다.' : '다음 사업으로 배우를 키워볼까 고민 중이다. 말리는 중이다.'}</span></div>
    <div class="row" style="grid-template-columns:44px 1fr">${sprite('chief', 'happy')}<span><b>한지영 과장</b><br>${S.chief >= 70 ? '비밀 덕계를 만들었다. 나는 모르는 척 맞팔했다.' : '여전히 여섯 시에 퇴근한다. 가방에 작은 스티커가 붙어 있다.'}</span></div></div>
    <button class="primary" id="again">타이틀로</button></div>`;
  window.scrollTo(0, 0); $('#again').onclick = titleScreen;
}

titleScreen();
