// 규칙과 계산. DOM을 건드리지 않아서 node 테스트로 그대로 돌린다.
let S = null;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const num = n => Math.round(n).toLocaleString();
const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
const cand = id => CANDIDATES.find(c => c.id === id) || GIRLS.find(c => c.id === id);
const fullName = id => cand(id).name;
const nick = id => { const n = fullName(id); return n.length === 3 ? n.slice(1) : n; };
// 남자 팀의 수치는 S에, 여자 팀의 수치는 같은 이름으로 S.g에 있다. 돈, 인지도, 유행은 회사 공통
const teams = () => (S.g ? [S, S.g] : [S]);
const everyone = () => teams().flatMap(t => t.members);
const mem = id => everyone().find(m => m.id === id);
const avg = (k, T = S) => T.members.reduce((a, m) => a + m[k], 0) / T.members.length;
const debuted = (T = S) => T.releases.length > 0;
// g1~g9: 여자 팀을 GIRLS 순서대로 부르는 이름
const role = k => (/^g[1-9]$/.test(k) && S.g ? (S.g.members[k[1] - 1] || {}).id : undefined);

function newState(me, perk) {
  return { v: 2, me, perk, group: '', fandom: '', turn: 1, money: 4000, fans: 0, fame: 0, team: 20, boss: 40, chief: 40,
    members: [], releases: [], trend: pick(Object.keys(CONCEPTS)), knowTrend: false, insight: 0, loans: 0,
    feed: [], seen: {}, action: 'talk', target: null, done: false, hp: 80, collab: 0, action2: 'talk', target2: null, auto: false, view: 'boys', sick: false, falls: 0, near: 0, g: null };
}
// 예전 저장에 새로 생긴 값을 채운다
const upgrade = s => {
  const n = { ...newState(s.me, s.perk), ...s };
  if (n.g && n.g.members.some(m => !cand(m.id))) {   // 여자 팀이 다섯 명이던 때, 이름이 임시였던 때의 저장
    const old = n.g.members;
    n.g.members = GIRLS.map((c, i) => (old.length === GIRLS.length ? { ...old[i], id: c.id } : girl(c))); n.target2 = GIRLS[0].id;
  }
  return n;
};
const girl = c => ({ id: c.id, ...Object.fromEntries(Object.entries(c.s).map(([k, v]) => [k, clamp(v + 6)])), cond: 85, mental: c.mental, trust: 20, rest: 0, story: 0, plan: 'dance' });
function startGirls() {
  S.g = { girls: true, group: '', fandom: '', fans: 0, team: 20, releases: [], members: GIRLS.map(girl) };
  S.target2 = GIRLS[0].id; S.auto = true; S.view = 'girls';
}
function join(id) {
  if (mem(id)) return;
  const c = cand(id);
  // 늦게 온 멤버도 따라갈 수 있게 그동안의 연습량을 조금 얹어준다
  const s = Object.fromEntries(Object.entries(c.s).map(([k, v]) => [k, clamp(v + S.turn)]));
  S.members.push({ id, ...s, cond: 80, mental: c.mental, trust: 20, rest: 0, story: 0, plan: 'dance' });
  S.target = S.target || id;
}
function leave(id) {
  S.members = S.members.filter(m => m.id !== id);
  if (S.target === id) S.target = S.members[0].id;
}
// 1턴 = 2026년 9월 전반
function dateLabel(t) {
  const m = 8 + ((t - 1) >> 1);
  return `${2026 + Math.floor(m / 12)}년 ${m % 12 + 1}월 ${t % 2 ? '전반' : '후반'}`;
}

// ---- 한국어 조사 ----
const batchim = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : (/[013678lmnrLMNR]$/.test(w) ? 1 : 0); };
function josa(w, j) {
  const b = batchim(w);
  if (j === 'n') return w + (b ? '이' : '');          // 친근한 호칭: 도윤이 / 시우
  if (j === '아야') return w + (b ? '아' : '야');
  if (j === '이가') return w + (b ? '이' : '가');
  if (j === '은는') return w + (b ? '은' : '는');
  if (j === '을를') return w + (b ? '을' : '를');
  if (j === '과와') return w + (b ? '과' : '와');
  if (j === '이라는') return w + (b ? '이라는' : '라는');
  if (j === '이') return w + (b ? '이' : '');
  if (j === '였다') return w + (b ? '이었다' : '였다');
  if (j === '이다') return w + (b ? '이다' : '다');
  if (j === '으로') return w + (b && b !== 8 ? '으로' : '로');
  return w;
}
function fmt(t, ctx = {}) {
  return t.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, j) => {
    const w = k === 'me' ? S.me : k === 'group' ? (S.group || '우리 팀') : k === 'fandom' ? S.fandom : k === 'girl' ? ((S.g && S.g.group) || '여자 팀') : k === 'girlfandom' ? S.g.fandom
      : k === 'senior' ? SENIOR.name : k === 'seniorGroup' ? SENIOR.group : k !== 'name' && SENIOR[k] ? SENIOR[k] : cand(k) ? nick(k)
      : role(k) ? nick(role(k)) : ctx[k] ? (cand(ctx[k]) ? nick(ctx[k]) : ctx[k]) : k;
    return j ? josa(w, j) : w;
  });
}

// 서술에서는 '시헌이는'이 아니라 '시헌은'으로 쓴다. 대본에는 편하게 써도 화면에 낼 때 바꾼다(fmt보다 먼저). 따옴표와 〈〉 안의 말은 그대로 둔다
let CALLED;
const JOSA = { 가: '이가', 는: '은는', 를: '을를', 와: '과와' };
function plain(t) {
  CALLED ??= new RegExp(`(?<![가-힣])(${[...CANDIDATES, ...GIRLS].map(c => nick(c.id)).filter(n => n.length === 2 && batchim(n)).join('|')})이(?:(가|는|를|와|로|였|에게|한테|의|도|만|부터|까지|처럼|보다|네|용|뿐|밖에|마저|조차|하고)|(?![가-힣]))`, 'g');
  const swap = { 가: '이', 는: '은', 를: '을', 와: '과', 로: '으로', 였: '이었' };
  return t.split(/("[^"]*"|〈[^〉]*〉)/).map((x, i) => i % 2 ? x : x.replace(/\{(\w+):n\}([가는를와])/g, (_, k, j) => `{${k}:${JOSA[j]}}`).replace(CALLED, (_, name, j, at) => j ? name + (swap[j] || j)
    : name + (/^ (?!형|누나|언니|때문|말고|대신|옆|앞|뒤|쪽|혼자|덕분|일주일|게 )[가-힣]/.test(x.slice(at + _.length)) ? '의' : ''))).join('');
}

// 시헌이와 태율이의 갈래. 4부에서 다가가는 선택(near)을 두 번 이상 하면 사귀고, 아니면 형 동생으로 남는다
const branch = s => (S.near >= 2 ? s.love : s.no);

// ---- 효과 적용. 화면에 띄울 변화 목록을 돌려준다 ----
const LABEL = { money: '자금', fans: '팬', fame: '인지도', team: '팀워크', boss: '대표님 신뢰', chief: '과장님 신뢰', insight: '여론 감각', gfans: '여자 팀 팬', gteam: '여자 팀 팀워크', collab: '협업 신뢰', near: '시헌이와 태율이 사이', hp: '내 체력',
  cond: '컨디션', mental: '멘탈', trust: '신뢰', ...STATS };
function applyFx(fx, ctx = {}) {
  const out = [];
  const sign = n => (n > 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString();
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'all' || k === 'girls' || k === 'm' || cand(k)) {
      const list = k === 'all' ? S.members : k === 'girls' ? (S.g ? S.g.members : []) : [mem(ctx[k] || k)].filter(Boolean);
      for (const [s, n] of Object.entries(v)) {
        if (!n) continue;
        list.forEach(m => { m[s] = s === 'rest' ? Math.max(m.rest, n) : clamp(m[s] + n); });
        if (list.length) out.push({ up: s !== 'rest' && n > 0, t: `${k === 'all' ? (S.g ? '남자 팀' : '전원') : k === 'girls' ? '여자 팀' : nick(ctx[k] || k)} ${s === 'rest' ? '휴식' : LABEL[s] + ' ' + sign(n)}` });
      }
    } else if (k in LABEL) {
      if (k === 'money') S.money += v;
      else if (k === 'gfans') S.g.fans = Math.max(0, Math.round(S.g.fans + v));
      else if (k === 'gteam') { if (!S.g) continue; S.g.team = clamp(S.g.team + v); }
      else if (k === 'fans') S.fans = Math.max(0, Math.round(S.fans + v));
      else S[k] = clamp(S[k] + v, 0, k === 'insight' || k === 'near' ? 4 : 100);
      out.push({ up: v > 0, t: `${LABEL[k]} ${sign(v)}${k === 'money' ? '만원' : ''}` });
    }
  }
  return out;
}

const overhead = () => (S.turn > 92 ? 2600 : S.turn > 72 ? 1900 : S.turn > 56 ? 1300 : S.turn > 44 ? 900 : S.turn > 32 ? 650 : debuted() ? 170 : 60);
const planCost = () => everyone().reduce((a, m) => a + (m.rest ? 0 : PLANS[m.plan].cost), 0);

// ---- 한 턴 진행 ----
// 매니저에게 맡긴 팀의 스케줄
function autoPlan(T) {
  T.members.forEach((m, i) => {
    const lesson = Object.keys(STATS).reduce((a, k) => (m[k] < m[a] ? k : a));
    m.plan = m.cond < 45 || m.mental < 30 ? 'rest' : debuted(T) && S.money < 2000 && i < 4 ? 'gig' : debuted(T) && (i + S.turn) % 3 === 0 ? 'live' : { vo: 'vocal', da: 'dance', st: 'charm', vi: 'visual' }[lesson];
  });
}
function runTeam(T, rows, notes) {
  for (const m of T.members) {
    const c = cand(m.id), out = !!m.rest, p = PLANS[out ? 'rest' : m.plan];
    const row = { id: m.id, plan: out ? '회복 중' : p.t, gain: '' };
    const eff = (m.cond > 50 ? 1 : m.cond > 25 ? .75 : .4) * (m.mental > 35 ? 1 : .7);
    S.money -= p.cost;
    if (p.stat) {
      let g = 4.6 * (1 - m[p.stat] / 125) * c.g[p.stat] * eff * rnd(.8, 1.25);
      if (S.perk === 'eye') g *= 1.1;
      if (m.story) g *= 1.15;
      const great = Math.random() < .08 + m.trust / 700;
      if (great) g *= 1.8;
      m[p.stat] = clamp(m[p.stat] + g);
      row.gain = `${STATS[p.stat]} +${g.toFixed(1)}`; row.great = great;
    } else if (m.plan === 'live' && !out) {
      const f = Math.round((5 + Math.min(T.fans, 60000) * .006) * (.5 + m.st / 90) * eff * rnd(.8, 1.3));
      T.fans += f; m.trust = clamp(m.trust + 1); row.gain = `팬 +${num(f)}`;
    } else if (m.plan === 'promo' && !out) {
      const f = (.15 + m.st / 260 + m.vi / 400) * eff * rnd(.7, 1.3), n = Math.round(rnd(1, 5));
      S.fame = clamp(S.fame + f); T.fans += n; row.gain = `인지도 +${f.toFixed(1)}`;
    } else if (m.plan === 'gig' && !out) {
      const w = Math.round((24 + S.fame * .5 + T.fans * .001) * (.7 + m.da / 200) * eff * rnd(.85, 1.2));
      S.money += w; row.gain = `수익 +${w}만원`;
    } else row.gain = '컨디션 회복';
    m.cond = clamp(m.cond + p.cond + 4);
    m.mental = clamp(m.mental + p.mental + (T.team > 60 ? 1 : 0));
    if (m.rest) m.rest--;
    else if (m.cond < 15 && Math.random() < .5) { m.rest = 1; m.mental = clamp(m.mental - 6); notes.push(`${josa(nick(m.id), '이가')} 과로로 쓰러졌다. 당분간 강제 휴식이다.`); }
    if (m.mental < 12 && !m.rest) { m.rest = 1; m.mental = 40; m.trust = clamp(m.trust - 5); notes.push(`${josa(nick(m.id), '이가')} 번아웃으로 쉰다. 더 일찍 알아챘어야 했다.`); }
    rows.push(row);
  }
  T.team = clamp(T.team + .5);
  // 두 팀을 오가면 자주 못 본다. 챙기지 않으면 신뢰가 조금씩 식는다
  if (S.g) T.members.forEach(m => { if (m.trust > 40) m.trust = clamp(m.trust - 1.6); });
}
// 내가 한 일. T는 그 일을 한 팀
function doAction(a, T, target) {
  const all = T.girls ? 'girls' : 'all', teamKey = T.girls ? 'gteam' : 'team';
  if (a === 'talk') { const m = T.members.find(x => x.id === target) || T.members[0]; m.trust = clamp(m.trust + 13); m.mental = clamp(m.mental + 12); return `${josa(nick(m.id), '과와')} 이야기했다. 신뢰 +13, 멘탈 +12`; }
  if (a === 'snack') { S.money -= 20; applyFx({ [teamKey]: 6, [all]: { cond: 6, mental: 6, trust: 3 } }); return `${pick(['떡볶이', '치킨 두 마리', '편의점 컵라면 파티', '붕어빵 한 봉지'])}. 팀워크 +6, 전원 컨디션·멘탈 +6`; }
  if (a === 'sns') { const k = S.perk === 'master' ? 1.6 : 1, f = Math.round((6 + Math.min(T.fans, 60000) * .025 + S.fame * 1.2) * k * rnd(.7, 1.4)), p = .5 * k; T.fans += f; S.fame = clamp(S.fame + p); return `콘텐츠를 올렸다. 팬 +${num(f)}, 인지도 +${p.toFixed(1)}`; }
  if (a === 'monitor') { S.knowTrend = true; S.insight = Math.min(4, S.insight + 1); return `지금 유행은 "${CONCEPTS[S.trend].t}" 콘셉트. 다음 활동 점수 +${S.insight * 1.5}`; }
  if (a === 'boss') { const inv = Math.random() < .35 + S.boss / 200 ? Math.round(rnd(12, 22) + S.boss * .3) * 10 : 0; S.boss = clamp(S.boss + 8); S.money += inv; return inv ? `대표님이 비상금을 꺼냈다. 자금 +${inv}만원` : '대표님이 고개를 끄덕였다. 신뢰 +8'; }
  if (a === 'chief') { S.chief = clamp(S.chief + 9); return '영수증 47장을 정리했다. 과장님 신뢰 +9, 고정비 절반'; }
  if (a === 'collab') { S.collab = clamp(S.collab + 9); return '스튜디오 모아와 콘셉트를 맞췄다. 협업 신뢰 +9'; }
  T.members.forEach(m => { m.trust = clamp(m.trust - 2); }); return '담당자에게 맡기고 쉬었다. 신뢰 −2';
}
function runWeek() {
  const rows = [], notes = [], mine = [];
  const before = { money: S.money, fans: S.fans, gfans: S.g ? S.g.fans : 0 };
  if (S.g && S.auto) autoPlan(S);
  teams().forEach(T => runTeam(T, rows, notes));

  if (S.sick) { mine.push('병원에서 링거를 맞았다. 이번엔 아무것도 하지 못했다.'); S.sick = false; S.hp = 60; }
  else if (!S.g) mine.push(doAction(S.action, S, S.target));
  else {
    mine.push(`[남자 팀] ${doAction(S.action, S, S.target)}`, `[여자 팀] ${doAction(S.action2, S.g, S.target2)}`);
    // 과장님 신뢰가 높으면 일을 나눠 맡아준다
    for (const a of [S.action, S.action2]) S.hp = clamp(S.hp + (a === 'skip' ? 24 : S.chief >= 70 ? -8 : -12));
    if (S.hp <= 0) { S.sick = true; S.falls++; notes.push('내가 쓰러졌다. 다음 2주는 아무것도 할 수 없다.'); }
    else if (S.hp < 30) notes.push('눈앞이 핑 돈다. 다음엔 한쪽을 맡기고 쉬는 게 좋겠다.');
  }
  const saving = !S.sick && S.action === 'chief' ? .5 : 1;
  S.money -= Math.round(overhead() * saving * (S.chief >= 70 ? .8 : 1));
  for (const T of teams()) if (debuted(T)) S.money += Math.round(Math.min(T.fans * .02, 450 + T.fans * .002));
  return { rows, notes, mine, d: { money: S.money - before.money, fans: S.fans - before.fans, gfans: (S.g ? S.g.fans : 0) - before.gfans } };
}

// 이번 턴에 터질 자잘한 사건(js/story_side.js). 한 번에 하나씩, 사이에 최소 3턴
function nextSide() {
  if (!debuted() || S.turn - (S.seen.side || 0) < 3) return;
  const e = SIDE.find(e => !S.seen[e.id] && S.turn >= e.min && S.turn < e.min + 16);   // 한참 지난 사건은 그때 숫자와 안 맞아 건너뛴다
  if (e) { S.seen[e.id] = 1; S.seen.side = S.turn; }
  return e;
}

// 이번 턴에 열릴 멤버의 서사(js/story_arc.js). 제일 오래 기다린 것부터 한 번에 하나. 예전 저장에서 한참 지나버린 장은 건너뛴다
function nextArc() {
  let due = null;
  for (const m of everyone()) {
    const list = ARCS[m.id] || []; m.arc = m.arc || 0;
    while (list[m.arc] && S.turn > list[m.arc].min + 14) m.arc++;
    const a = list[m.arc]; if (a && S.turn >= a.min && (!due || a.min < due.a.min)) due = { m, a };
  }
  if (!due) return null;
  due.m.arc++; return { ...due.a, id: due.m.id, n: due.m.arc };
}

// ---- 활동(데뷔/컴백) ----
const SELF = ['', '제목없음_진짜최종', '', '열 명', '왼쪽부터 세 번째', '정수기 소리', '우리가 안 친한 이유', '여덟 개의 방'];
function demoList(T = S) {
  const n = T.releases.length;
  if (T.girls) return [...(n > 1 ? GIRL_NIGHTS : n ? GIRL_MOVIE : GIRL_DEBUT)];
  if (n === 2) return [...GLOBAL_SONGS];
  const used = S.releases.map(r => r.id), out = [];
  const pool = SONGS.filter(s => !used.includes(s.id)).sort(() => Math.random() - .5);
  for (const s of pool) if (out.length < 3 && !out.some(o => o.c === s.c)) out.push(s);
  if (n) out.push({ id: 'self' + n, t: SELF[n] || '제목없음', c: n % 2 ? 'dream' : 'hiphop', q: (mem('jaeo').story ? 86 : 74) + Math.min(n, 6), cost: 40, d: '재오가 밤새 만든 곡. 믹싱비만 내면 된다.' });
  // 돈이 없어도 고를 수 있는 곡이 늘 하나는 있다
  else out.push({ id: 'free', t: '데모 3번', c: 'retro', q: 46, cost: 0, d: '작곡가 지망생이 공짜로 준 곡. 공짜인 이유는 들으면 안다.' });
  return out;
}
function release(song, centerId, mv, stage, T = S) {
  const w = CONCEPTS[song.c].w, center = mem(centerId);
  let perf = 0;
  for (const k in w) perf += w[k] * (avg(k, T) * .55 + Math.max(...T.members.map(m => m[k])) * .45);
  const parts = {
    '실력': perf * perf * .0055, '곡': song.q * .2, '뮤직비디오': mv.v, '센터': (center.vi + center.st) * .03, '팀워크': T.team * .08,
    '무대': stage, '유행 적중': (song.c === S.trend ? 5 : 0) + S.insight * 1.5, '컨디션': (avg('cond', T) - 60) * .06,
  };
  if (T.girls) parts['애니 협업'] = S.collab * .08;
  const score = clamp(Object.values(parts).reduce((a, b) => a + b, 0));
  S.money -= song.cost + mv.cost;
  const gain = Math.round(Math.pow(score / 100, 2) * (550 + S.fame * 12 + Math.min(T.fans, 60000) * .8 + (T.girls ? 6000 : 0)) * (S.perk === 'army' ? 1.2 : 1));
  T.fans += gain; S.fame = clamp(S.fame + score * .06);
  const raw = gain * .15 + T.fans * .05, sales = Math.round(Math.min(raw, 800 + raw * .15)); S.money += sales;
  const r = { id: song.id, t: song.t, c: song.c, turn: S.turn, score: Math.round(score), gain, center: centerId };
  T.releases.push(r);
  S.trend = pick(Object.keys(CONCEPTS).filter(c => c !== S.trend)); S.knowTrend = false; S.insight = 0;
  T.members.forEach(m => { m.cond = clamp(m.cond - 12); m.mental = clamp(m.mental + (score > 60 ? 6 : -4)); });
  T.team = clamp(T.team + 6);
  return { ...r, parts, sales };
}

// 마지막 화면. 어떻게 키웠는지에 따라 제목이 달라진다
function finale() {
  const trust = everyone().reduce((a, m) => a + m.trust, 0) / everyone().length;
  const hit = teams().reduce((a, t) => a + t.releases[t.releases.length - 1].score, 0) / 2;
  if (trust >= 78 && !S.falls) return ['우리 회사', '가족 같은 분위기는 아니다. 그런데 아무도 안 나간다.'];
  if (hit >= 88) return ['두 번의 기적', '한 번은 운이고 두 번은 실력이라고, 사람들이 말한다. 우리는 둘 다 양말 덕분이라고 말한다.'];
  if (trust >= 65) return ['첫 줄의 사람', '제일 먼저 박수 친 사람은, 끝까지 그 자리에 남았다.'];
  return ['중소의 기적', '크지 않다. 그래도 문은 안 잠겨 있고, 불은 매일 켜진다.'];
}
