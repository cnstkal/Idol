// 규칙만 여러 번 돌려 밸런스를 본다: node tests/sim.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['data', 'story', 'engine'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const bot = `
function bot(kind) {
  S = newState('나', pick(Object.keys(PERKS)), 'b');
  addMembers([...CANDIDATES].sort(() => Math.random() - .5).slice(0, 4).map(c => c.id));
  while (S.week < LAST_WEEK) {
    const smart = kind === 'smart';
    S.members.forEach((m, i) => {
      const opts = Object.keys(PLANS).filter(k => !PLANS[k].debut || debuted());
      if (kind === 'random') m.plan = pick(opts);
      else if (m.cond < 38 || m.mental < 25) m.plan = 'rest';
      else if (debuted() && S.money < (smart ? 1700 : 400) && i < 2) m.plan = 'gig';
      else if (debuted() && smart && i === 3) m.plan = pick(['live', 'show']);
      else m.plan = pick(['vocal', 'dance', 'charm', 'visual']);
    });
    S.action = pick(Object.keys(ACTIONS)); S.target = pick(S.members).id;
    if (smart && RELEASE_WEEKS.some(w => w - S.week <= 2 && w > S.week)) S.action = 'monitor';
    runWeek();
    for (const m of S.members) if (m.story < 2 && m.trust >= [45, 70][m.story]) m.story++;
    const check = () => { if (S.money < 0) { if (S.loan) return true; S.loan = 1; S.money = Math.max(100, S.money + 1200); } };
    if (check()) return 'sock';
    S.week++;
    const ev = MAIN[S.week];
    if (ev && ev.s) { const c = ev.s.find(x => x.c); if (c) applyFx(pick(c.c)[1], { a: S.members[0].id, b: S.members[1].id, m: S.members[2].id }); const f = ev.s.find(x => x.fx); if (f) applyFx(f.fx); }
    if (ev && ev.release) {
      const ok = demoList().filter(d => d.cost <= Math.max(0, S.money));
      const song = smart ? ok.sort((a, b) => b.q + (b.c === S.trend ? 25 : 0) - a.q - (a.c === S.trend ? 25 : 0))[0] : pick(ok);
      const mvs = MVS.filter(v => v.cost <= S.money - song.cost - 300);
      release(song, S.members.reduce((a, m) => m.vi + m.st > a.vi + a.st ? m : a).id, (smart ? mvs[mvs.length - 1] : pick(mvs)) || MVS[0], smart ? 6 : 4);
      if (check()) return 'sock';
    }
  }
  return endingKey();
}
for (const k of ['random', 'normal', 'smart']) {
  const c = {}, sc = [[], [], []]; let fans = [], money = [];
  for (let i = 0; i < 1500; i++) { const e = bot(k); c[e] = (c[e] || 0) + 1; S.releases.forEach((r, j) => sc[j].push(r.score)); fans.push(S.fans); money.push(S.money); for (const m of S.members) for (const v of Object.values(m)) if (typeof v === 'number' && !isFinite(v)) throw 1; }
  const md = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(k, JSON.stringify(c), '점수', sc.map(md).join('/'), '팬', md(fans), '자금', md(money));
}`;
vm.runInNewContext(src + bot, { console });
