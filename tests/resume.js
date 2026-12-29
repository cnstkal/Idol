// 턴 중간 아무 데서나 새로고침해도 이어지는지: node tests/resume.js [턴] [새로고침 횟수]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const turn = +process.argv[2] || 13, times = +process.argv[3] || 12;
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_FILE/.test(m.text()) && errs.push(m.text()));
  const url = 'file://' + path.join(__dirname, '../index.html');
  await p.goto(url);
  const view = () => p.evaluate(() => JSON.stringify([layer.innerText, run && run.at, { ...S, feed: 0 }]));
  let bad = 0, n = 0;
  if (turn > 1) { await p.evaluate(t => { S = newState('민지', 'master'); CANDIDATES.filter(c => c.id !== 'haeyul').slice(0, 8).forEach(c => mem(c.id) || join(c.id)); Object.assign(S, { turn: t, group: '디아론', fandom: '별', money: 5000, fans: 9000 }); if (t > 13) S.releases = [{ id: 's1', t: 'x', c: 'dark', score: 60 }]; if (t > 76) startGirls(); pushFeed(); hub(); }, turn); await p.click('#run'); }
  else { await p.click('#new'); await p.fill('#nm', '민지'); await p.click('form .primary'); }
  for (let i = 0; i < 400 && n < times; i++) {
    if (await p.$('#run:not([disabled])') && !await p.$('#layer *')) await p.click('#run');
    await p.waitForTimeout(130);
    if (i % 4 === 3) {
      const a = await view(); await p.reload(); await p.click('#cont'); await p.waitForTimeout(80); const b = await view(); n++;
      if (a !== b && !/무대\\n/.test(a)) {   // 무대 미니게임은 처음부터 다시 한다
        bad++; console.log('다름', i, a.slice(0, 300), '\n', b.slice(0, 300)); }
    }
    const b = await p.$('#layer .stack button, #layer .panel button:not([disabled]):not(.tap)');
    if (await p.$('#layer input')) { await p.fill('#layer input', '이름'); await p.click('#layer .primary'); }
    else if (b) await b.click(); else if (i % 11 === 10 && await p.$('.skip')) await p.click('.skip'); else if (await p.$('.vn .box')) await p.click('.vn .box');
  }
  console.log({ turn, 새로고침: n, 다름: bad, errs, 끝: await p.evaluate(() => S.turn) }); await br.close(); if (bad || errs.length) process.exit(1);
})();
