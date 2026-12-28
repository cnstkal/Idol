// 실제 브라우저로 처음부터 엔딩까지 자동 플레이: node tests/play.js [스크린샷 폴더] [이름] [시작 턴] [끝 턴]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , out, me = '민지', from = '1', to = '99'] = process.argv;
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let k = 0; const shot = async n => { if (out) { await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${String(k++).padStart(2, '0')}-${n}.png` }); } };
  await p.goto('file://' + path.join(__dirname, '../index.html')); await shot('title');
  await p.click('#new'); await p.fill('#nm', me); await shot('setup'); await p.click('form .primary');
  if (+from > 1) { // 해당 턴의 저장을 만들어 이어하기로 들어간다
    await p.evaluate(([me, t]) => { S = newState(me, 'master'); S.turn = t; ['eungyeol', 'taegeon', 'hajun', 'yuchan', 'doha', 'udam', 'sebin', 'ijun'].slice(0, t > 11 ? 8 : 1).forEach(join); Object.assign(S, { group: '첫차', fandom: '정류장', fans: t > 31 ? 32000 : 900, money: 2000, done: t === 32 || t === 44 }); if (t > 14) S.releases.push({ id: 's1', t: '첫차', score: 50 }); if (t > 25) S.releases.push({ id: 's3', t: 'BLACKOUT', score: 60 }); if (t > 36) S.releases.push({ id: 'g1', t: 'Afterglow', score: 70 }); pushFeed(); localStorage.setItem('jungso-save2', JSON.stringify(S)); }, [me, +from]);
    await p.reload(); await p.click('#cont');
  }
  const taken = new Set(), once = async n => { if (!taken.has(n)) { taken.add(n); await shot(n); } };
  let bad = new Set(), end = '';
  for (let i = 0; i < 9000 && !end; i++) {
    const st = await p.evaluate(() => {
      const q = s => document.querySelector(s), t = document.body.innerText;
      const bad = /\{|\}|undefined|NaN|\[object/.exec(t); const sw = document.documentElement.scrollWidth > innerWidth + 1;
      const kind = q('#again') ? 'end' : q('.tap') ? 'game' : q('.panel input') ? 'input' : q('.panel') ? 'panel' : q('.vn [data-i]') ? 'choice' : q('.vn') ? 'vn' : q('#run') ? 'hub' : 'x';
      return { kind, bad: bad && t.slice(Math.max(0, bad.index - 40), bad.index + 40), sw, week: q('#run')?.innerText, h: q('.panel h2')?.innerText };
    });
    if (st.bad) bad.add(st.bad); if (st.sw) bad.add('가로 넘침: ' + st.kind);
    if (st.kind === 'end') { end = await p.innerText('h1'); await shot('end'); }
    else if (st.kind === 'hub') {
      const t = await p.evaluate(() => S.turn); if (t >= +to) { end = to + '턴 도착'; break; } await once([1, 9, 17, 38, 52].includes(t) ? 'hub-' + t : 'hub');
      await p.evaluate(() => { const deb = S.releases.length; S.members.forEach((m, i) => { if (m.rest) return; const v = m.cond < 45 || m.mental < 30 ? 'rest' : deb && S.money < 1200 && i < 4 ? 'gig' : pick(['vocal', 'dance', 'charm', 'visual']); document.querySelector(`[data-m=${m.id}] [data-p=${v}]`).click(); }); document.querySelector(`[data-a=${pick(['talk', 'talk', 'snack', 'sns', 'monitor', 'boss'])}]`).click(); document.querySelector(`[data-t=${pick(S.members).id}]`).click(); });
      await p.click('#run');
    } else if (st.kind === 'input') { await p.fill('.panel input', '첫차'); await p.click('.panel .primary'); }
    else if (st.kind === 'game') { await once('game'); if (taken.has('played')) await p.click('#auto'); else { taken.add('played'); for (let j = 0; j < 7; j++) { await p.click('.tap'); await p.waitForTimeout(700); if (j === 1) await shot('game2'); } } }
    else if (st.kind === 'panel') { await once('panel-' + (st.h || '').replace(/20.*[전후]반|〈.*〉|[ ?]/g, '')); const o = await p.$$('.panel [data-v]:not([disabled])'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'choice') { await once('choice'); const o = await p.$$('.vn [data-i]'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'vn') { if (i === 12) await shot('vn'); await p.waitForTimeout(125); await p.evaluate(() => document.querySelector('.vn:not(:has([data-i]))')?.click()); }
    else await p.waitForTimeout(50);
  }
  console.log({ me, final: await p.evaluate(() => [S.turn, S.money, S.fans, S.loans, S.members.length]), end, errs, bad: [...bad] }); await br.close();
  if (!end || errs.length || bad.size) process.exit(1);
})();
