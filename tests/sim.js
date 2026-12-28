// 규칙만 여러 번 돌려 밸런스를 본다: node tests/sim.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['data', 'story', 'story2', 'story3', 'engine'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const bot = `
const fxs = (list, ctx) => list.forEach(x => { if (typeof x === 'string' || Array.isArray(x)) return; if (x.join) join(x.join); if (x.leave) leave(x.leave); if (x.fx) applyFx(x.fx, ctx); if (x.c) { const c = pick(x.c); applyFx(c[1], ctx); fxs(c[2] || [], ctx); } });
function bot(kind) {
  S = newState('나', pick(Object.keys(PERKS))); fxs(PROLOGUE, {});
  const smart = kind === 'smart', broke = () => { if (S.money >= 0) return false; if (S.loans >= 2) return true; S.loans++; S.money = Math.max(100, S.money + 1200); };
  while (S.turn < LAST_TURN) {
    S.members.forEach((m, i) => {
      const opts = Object.keys(PLANS).filter(k => !PLANS[k].debut || debuted());
      if (kind === 'random') m.plan = pick(opts);
      else if (m.cond < 45 || m.mental < 30) m.plan = 'rest';
      else if (debuted() && S.money < 1200 && i < 4) m.plan = 'gig';
      else if (debuted() && smart && i > 5) m.plan = 'live';
      else m.plan = pick(['vocal', 'dance', 'charm', 'visual']);
    });
    S.action = smart && RELEASE_TURNS.some(t => t > S.turn && t - S.turn < 3) ? 'monitor' : pick(Object.keys(ACTIONS)); S.target = pick(S.members).id;
    runWeek();
    for (const m of S.members) { const ep = PERSONAL[m.id]?.[m.story]; if (ep && m.trust >= ep.at) { m.story++; fxs(ep.s, {}); break; } }
    if (broke()) return '파산';
    S.turn++;
    if (S.turn === 20) F20.push(S.fans);
    const ev = MAIN[S.turn];
    if (ev && ev.s) fxs(ev.s, {});
    if (ev && ev.release) {
      const ok = demoList().filter(d => d.cost <= Math.max(700, S.money)), song = smart ? ok.sort((a, b) => b.q - a.q)[0] : pick(ok);
      release(song, 'eungyeol', pick(MVS.filter(v => v.cost <= S.money - song.cost - 200)) || MVS[0], 4);
    }
    if (broke()) return '파산';
  }
  return '끝, 대출 ' + S.loans;
}
let F20 = [];
for (const k of ['random', 'normal', 'smart']) {
  const c = {}, sc = [[], [], [], []]; let fans = [], money = [];
  for (let i = 0; i < 1500; i++) { const e = bot(k); c[e] = (c[e] || 0) + 1; S.releases.forEach((r, j) => sc[j].push(r.score)); fans.push(S.fans); money.push(S.money); for (const m of S.members) for (const v of Object.values(m)) if (typeof v === 'number' && !isFinite(v)) throw 1; }
  const md = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(k, '20턴 팬 최대', F20.reduce((a, b) => Math.max(a, b), 0),  JSON.stringify(c), '점수', sc.map(md).join('/'), '팬', md(fans), '자금', md(money));
}`;
vm.runInNewContext(src + bot, { console });
