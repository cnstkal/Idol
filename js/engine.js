// 규칙과 계산. DOM을 건드리지 않아서 node 테스트로 그대로 돌린다.
let S = null;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
const cand = id => CANDIDATES.find(c => c.id === id);
const fullName = id => (S.gender === 'b' ? cand(id).b : cand(id).g_);
const nick = id => { const n = fullName(id); return n.length === 3 ? n.slice(1) : n; };
const has = id => S.members.some(m => m.id === id);
const mem = id => S.members.find(m => m.id === id);
const avg = k => S.members.reduce((a, m) => a + m[k], 0) / S.members.length;
const debuted = () => S.releases.length > 0;

function newState(me, perk, gender) {
  return { v: 1, me, perk, gender, group: '', fandom: '', week: 1, money: 4000, fans: 0, fame: 0, team: 20, boss: 40, chief: 40,
    members: [], releases: [], trend: pick(Object.keys(CONCEPTS)), knowTrend: false, insight: 0, wins: 0, loan: 0,
    feed: [], seen: {}, action: 'talk', target: null };
}
function addMembers(ids) {
  S.members = ids.map(id => { const c = cand(id); return { id, ...c.s, cond: 80, mental: c.mental, trust: 20, rest: 0, story: 0, plan: 'dance' }; });
  if (has('actor')) S.fame += 8;
  S.target = ids[0];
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
  if (j === '이') return w + (b ? '이' : '');
  if (j === '으로') return w + (b && b !== 8 ? '으로' : '로');
  return w;
}
function fmt(t, ctx = {}) {
  return t.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, j) => {
    const w = k === 'me' ? S.me : k === 'group' ? (S.group || '우리 팀') : k === 'fandom' ? S.fandom
      : k === 'sib' ? (S.gender === 'b' ? '형' : '언니') : k === 'kind' ? (S.gender === 'b' ? '보이그룹' : '걸그룹')
      : ctx[k] ? (cand(ctx[k]) ? nick(ctx[k]) : ctx[k]) : k;
    return j ? josa(w, j) : w;
  });
}

// ---- 효과 적용. 화면에 띄울 변화 목록을 돌려준다 ----
const LABEL = { money: '자금', fans: '팬', fame: '인지도', team: '팀워크', boss: '대표님 신뢰', chief: '과장님 신뢰', insight: '여론 감각',
  cond: '컨디션', mental: '멘탈', trust: '신뢰', ...STATS };
function applyFx(fx, ctx = {}) {
  const out = [];
  const sign = n => (n > 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString();
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'all' || k === 'm' || k === 'a' || k === 'b') {
      const list = k === 'all' ? S.members : [mem(ctx[k])].filter(Boolean);
      for (const [s, n] of Object.entries(v)) {
        list.forEach(m => { m[s] = s === 'rest' ? Math.max(m.rest, n) : clamp(m[s] + n); });
        if (list.length) out.push({ up: s !== 'rest' && n > 0, t: `${k === 'all' ? '전원' : nick(ctx[k])} ${s === 'rest' ? `${n}주 휴식` : LABEL[s] + ' ' + sign(n)}` });
      }
    } else if (k in LABEL) {
      if (k === 'money') S.money += v;
      else if (k === 'fans') S.fans = Math.max(0, Math.round(S.fans + v));
      else S[k] = clamp(S[k] + v, 0, k === 'insight' ? 4 : 100);
      out.push({ up: v > 0, t: `${LABEL[k]} ${sign(v)}${k === 'money' ? '만원' : ''}` });
    }
  }
  return out;
}

const overhead = () => (debuted() ? 170 : 60);
const planCost = () => S.members.reduce((a, m) => a + (m.rest ? 0 : PLANS[m.plan].cost), 0);

// ---- 일주일 진행 ----
function runWeek() {
  const rows = [], notes = [];
  const before = { money: S.money, fans: S.fans, fame: S.fame };
  let saving = 1;
  for (const m of S.members) {
    const c = cand(m.id), out = !!m.rest, p = PLANS[out ? 'rest' : m.plan];
    const row = { id: m.id, plan: out ? '회복 중' : p.t, gain: '' };
    const eff = (m.cond > 50 ? 1 : m.cond > 25 ? .75 : .4) * (m.mental > 35 ? 1 : .7);
    S.money -= p.cost;
    if (p.stat) {
      let g = 4.6 * (1 - m[p.stat] / 125) * c.g[p.stat] * eff * rnd(.8, 1.25);
      if (S.perk === 'eye') g *= 1.1;
      if (p.stat === 'da' && has('dance')) g *= 1.15;
      if (m.story >= 2) g *= 1.15;
      const great = Math.random() < .08 + m.trust / 700;
      if (great) g *= 1.8;
      m[p.stat] = clamp(m[p.stat] + g);
      row.gain = `${STATS[p.stat]} +${g.toFixed(1)}`; row.great = great;
    } else if (m.plan === 'live' && !out) {
      const f = Math.round((90 + S.fans * .008) * (.5 + m.st / 90) * eff * rnd(.8, 1.3) * (has('global') ? 1.15 : 1));
      S.fans += f; m.trust = clamp(m.trust + 1); row.gain = `팬 +${f.toLocaleString()}`;
    } else if (m.plan === 'show' && !out) {
      const f = (.5 + m.st / 65 + m.vi / 200) * eff * rnd(.7, 1.3) * (m.id === 'fun' ? 1.5 : 1);
      S.fame = clamp(S.fame + f); m.st = clamp(m.st + .8); row.gain = `인지도 +${f.toFixed(1)}`;
    } else if (m.plan === 'gig' && !out) {
      const w = Math.round((38 + S.fame * 1.1 + S.fans * .0012) * (.7 + m.da / 200) * eff * rnd(.85, 1.2));
      S.money += w; row.gain = `수익 +${w}만원`;
    } else row.gain = '컨디션 회복';
    m.cond = clamp(m.cond + p.cond + 4);
    m.mental = clamp(m.mental + p.mental + (S.team > 60 ? 1 : 0));
    if (m.rest) m.rest--;
    else if (m.cond < 15 && Math.random() < .5) { m.rest = 1; m.mental = clamp(m.mental - 6); notes.push(`${josa(nick(m.id), 'n')}가 과로로 쓰러졌다. 다음 주는 강제 휴식이다.`); }
    rows.push(row);
  }
  S.team = clamp(S.team + (has('vet') ? 1.1 : .5));

  // 내 행동
  const a = S.action; let mine = '';
  if (a === 'talk') { const m = mem(S.target) || S.members[0]; m.trust = clamp(m.trust + 13); m.mental = clamp(m.mental + 12); mine = `${josa(nick(m.id), 'n')}와 이야기했다. 신뢰 +13, 멘탈 +12`; }
  if (a === 'snack') { S.money -= 20; applyFx({ team: 6, all: { cond: 6, mental: 6, trust: 3 } }); mine = `${pick(['떡볶이', '치킨 두 마리', '편의점 컵라면 파티', '붕어빵 한 봉지'])}. 팀워크 +6, 전원 컨디션·멘탈 +6`; }
  if (a === 'sns') { const k = S.perk === 'master' ? 1.6 : 1; const f = Math.round((60 + S.fans * .012 + S.fame * 6) * k * rnd(.7, 1.4)); const p = .9 * k; S.fans += f; S.fame = clamp(S.fame + p); mine = `연습 영상을 올렸다. 팬 +${f.toLocaleString()}, 인지도 +${p.toFixed(1)}`; }
  if (a === 'monitor') { S.knowTrend = true; S.insight = Math.min(4, S.insight + 1); mine = `지금 유행은 "${CONCEPTS[S.trend].t}" 콘셉트. 다음 활동 점수 +${S.insight * 1.5}`; }
  if (a === 'boss') { const inv = Math.random() < .35 + S.boss / 200 ? Math.round(rnd(12, 22) + S.boss * .3) * 10 : 0; S.boss = clamp(S.boss + 8); S.money += inv; mine = inv ? `대표님이 비상금을 꺼냈다. 자금 +${inv}만원` : '대표님이 고개를 끄덕였다. 신뢰 +8'; }
  if (a === 'chief') { S.chief = clamp(S.chief + 9); saving = .5; mine = '영수증 47장을 정리했다. 과장님 신뢰 +9, 고정비 절반'; }

  S.money -= Math.round(overhead() * saving * (S.chief >= 70 ? .8 : 1));
  if (debuted()) S.money += Math.round(S.fans * .004);
  for (const m of S.members) if (m.mental < 12 && !m.rest) { m.rest = 2; m.mental = 40; m.trust = clamp(m.trust - 5); notes.push(`${josa(nick(m.id), 'n')}가 번아웃으로 2주간 쉰다. 더 일찍 알아챘어야 했다.`); }
  return { rows, notes, mine, d: { money: S.money - before.money, fans: S.fans - before.fans, fame: S.fame - before.fame } };
}

// ---- 활동(데뷔/컴백) ----
function demoList() {
  const n = S.releases.length, used = S.releases.map(r => r.id);
  const pool = SONGS.filter(s => !used.includes(s.id)).sort(() => Math.random() - .5), out = [];
  for (const s of pool) if (out.length < 3 && !out.some(o => o.c === s.c)) out.push(s);
  // 돈이 없어도 고를 수 있는 곡이 늘 하나는 있다
  if (n === 2 && S.boss >= 65) out.push({ id: 'sock2', t: '구멍 난 양말 (다시 부르는)', c: 'retro', q: 94, cost: 0, d: '대표님이 27년 만에 고쳐 쓴 2절. 데모를 듣고 아무도 말을 못 했다.' });
  else out.push({ id: 'sock', t: '구멍 난 양말', c: 'retro', q: 46, cost: 0, d: '대표님이 1999년에 쓴 곡. 공짜다. 대표님이 문틈으로 보고 있다.' });
  if (has('maker') && n > 0) out.push({ id: 'self' + n, t: n === 1 ? '방음부스' : '헤드폰을 벗고', c: n === 1 ? 'dream' : 'fresh', q: mem('maker').story >= 2 ? 90 : 76, cost: 40, d: fmt('{x:n}가 밤새 만든 곡. 믹싱비만 내면 된다.', { x: 'maker' }) });
  return out;
}
function release(song, centerId, mv, stage) {
  const w = CONCEPTS[song.c].w, center = mem(centerId);
  let perf = 0;
  for (const k in w) perf += w[k] * (avg(k) * .55 + Math.max(...S.members.map(m => m[k])) * .45);
  const parts = {
    '실력': perf * perf * .0055,
    '곡': song.q * .2 + (has('voice') ? 2.5 : 0),
    '뮤직비디오': mv.v,
    '센터': (center.vi + center.st) * .03,
    '팀워크': S.team * .08,
    '무대': stage,
    '유행 적중': (song.c === S.trend ? 5 : 0) + S.insight * 1.5,
    '컨디션': (avg('cond') - 60) * .06,
  };
  const score = clamp(Object.values(parts).reduce((a, b) => a + b, 0));
  S.money -= song.cost + mv.cost;
  let gain = Math.pow(score / 100, 2.6) * (9000 + S.fame * 300 + S.fans * .5);
  if (S.perk === 'army') gain *= 1.2;
  if (has('global')) gain *= 1.15;
  gain = Math.round(gain);
  const fame = (score - 25) * .28 * (centerId === 'face' ? 1.5 : 1);
  const power = score * .75 + Math.log10(S.fans + gain + 10) * 8;
  const rank = power >= 97 ? 1 : power >= 93 ? Math.ceil(rnd(1, 9)) : power >= 86 ? Math.ceil(rnd(9, 35)) : power >= 76 ? Math.ceil(rnd(35, 100)) : 0;
  const win = power >= 90;
  S.fans += gain; S.fame = clamp(S.fame + fame);
  const sales = Math.round(gain * .018 + S.fans * .008); S.money += sales;
  if (win) S.wins++;
  const r = { id: song.id, t: song.t, c: song.c, week: S.week, score: Math.round(score), rank, win, gain, center: centerId };
  S.releases.push(r);
  S.trend = pick(Object.keys(CONCEPTS).filter(c => c !== S.trend)); S.knowTrend = false; S.insight = 0;
  S.members.forEach(m => { m.cond = clamp(m.cond - 12); m.mental = clamp(m.mental + (score > 60 ? 12 : -8)); });
  S.team = clamp(S.team + 6);
  return { ...r, parts, sales, fame };
}

function endingKey() {
  if (S.wins >= 2 && S.fans >= 55000) return 'miracle';
  if (S.wins >= 1 || S.fans >= 42000) return 'rookie';
  if (S.fans >= 28000) return 'league';
  return 'still';
}
