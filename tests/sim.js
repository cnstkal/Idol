// 규칙만 여러 번 돌려 밸런스를 본다: node tests/sim.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['data', 'story', 'story2', 'story3', 'story_more', 'story4', 'story5', 'story6', 'story7', 'story8', 'story_side', 'story_arc', 'engine'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const bot = `
const fxs = (list, ctx) => list.forEach(x => { if (typeof x === 'string' || Array.isArray(x)) return; if (x.love) fxs(branch(x), ctx); if (x.audition) startGirls(); if (x.join) join(x.join); if (x.leave) leave(x.leave); if (x.fx) applyFx(x.fx, ctx); if (x.c) { const c = pick(x.c); applyFx(c[1], ctx); fxs(c[2] || [], ctx); } });
function bot(kind) {
  S = newState('나', pick(Object.keys(PERKS))); fxs(PROLOGUE, {});
  const smart = kind === 'smart', broke = () => { if (S.money >= 0) return false; if (S.loans >= 2) return true; S.loans++; S.money = Math.max(100, S.money + 1200); };
  while (S.turn < LAST_TURN) {
    teams().forEach(T => T.members.forEach((m, i) => {
      const opts = Object.keys(PLANS).filter(k => !PLANS[k].debut || debuted(T));
      if (kind === 'random') m.plan = pick(opts);
      else if (m.cond < 45 || m.mental < 30) m.plan = 'rest';
      else if (debuted(T) && S.money < 1200 && i < 4) m.plan = 'gig';
      else if (debuted(T) && smart && i > 5) m.plan = 'live';
      else m.plan = pick(['vocal', 'dance', 'charm', 'visual']);
    }));
    S.action = smart && RELEASE_TURNS.some(t => t > S.turn && t - S.turn < 3) ? 'monitor' : pick(Object.keys(ACTIONS)); S.target = pick(S.members).id;
    if (S.g) { S.auto = kind !== 'random'; S.action2 = pick(Object.keys(GIRL_ACTIONS)); S.target2 = pick(S.g.members).id; if (smart && S.hp < 45) S[pick(['action', 'action2'])] = 'skip'; if (S.sick) SICK++; }
    runWeek();
    const side = nextSide(); if (side) { SIDES++; fxs(side.s, {}); } else for (const m of everyone()) { const ep = PERSONAL[m.id]?.[m.story]; if (ep && m.trust >= ep.at) { m.story++; fxs(ep.s, {}); break; } }
    const arc = nextArc(); if (arc) { ARC++; fxs(arc.s, {}); }
    if (broke()) return '파산';
    S.turn++;
    if (S.turn === 20) F20.push(S.fans);
    const ev = MAIN[S.turn];
    if (ev && ev.s) fxs(ev.s, {});
    if (ev && ev.release) {
      const T = ev.release === 2 ? S.g : S, ok = demoList(T).filter(d => d.cost <= Math.max(700, S.money)), song = smart ? ok.sort((a, b) => b.q - a.q)[0] : pick(ok);
      release(song, T.members[0].id, pick(MVS.filter(v => v.cost <= S.money - song.cost - 200)) || MVS[0], 4, T);
    }
    if (broke()) return '파산';
  }
  return '끝, 대출 ' + S.loans;
}
let F20 = [], SICK = 0, SIDES = 0, ARC = 0;
for (const k of ['random', 'normal', 'smart']) {
  const c = {}, sc = RELEASE_TURNS.map(() => []), gs = GIRL_RELEASE_TURNS.map(() => []), fin = {}, tr = []; let fans = [], money = [], gf = []; SICK = 0; SIDES = 0; ARC = 0;
  for (let i = 0; i < 500; i++) { const e = bot(k); c[e] = (c[e] || 0) + 1; S.releases.forEach((r, j) => sc[j].push(r.score)); if (S.g) { S.g.releases.forEach((r, j) => gs[j].push(r.score)); gf.push(S.g.fans); const t = finale()[0]; fin[t] = (fin[t] || 0) + 1; tr.push(everyone().reduce((a, m) => a + m.trust, 0) / everyone().length); } fans.push(S.fans); money.push(S.money); for (const m of everyone()) for (const v of Object.values(m)) if (typeof v === 'number' && !isFinite(v)) throw 1; }
  const md = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(k, '사건', SIDES / 500, '서사', ARC / 500, '20턴 팬 최대', F20.reduce((a, b) => Math.max(a, b), 0),  JSON.stringify(c), '점수', sc.map(md).join('/'), '팬', md(fans), '자금', md(money), '여자 팀', gs.map(md).join('/'), md(gf), '신뢰', md(tr), '쓰러짐', (SICK / 500).toFixed(1), JSON.stringify(fin));
}`;
vm.runInNewContext(src + bot, { console });
