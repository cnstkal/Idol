// 실제 브라우저로 처음부터 엔딩까지 자동 플레이: node tests/play.js [스크린샷 폴더] [이름] [시작 턴] [끝 턴]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , out, me = '민지', from = '1', to = '999'] = process.argv;
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let k = 0; const shot = async n => { if (out) { await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${String(k++).padStart(2, '0')}-${n}.png` }); } };
  await p.goto('file://' + path.join(__dirname, '../index.html')); await shot('title');
  await p.click('#new'); await p.fill('#nm', me); await shot('setup'); await p.click('form .primary');
  if (+from > 1) { // 해당 턴의 저장을 만들어 이어하기로 들어간다
    await p.evaluate(([me, t]) => { S = newState(me, 'master'); S.turn = t; ['siheon', 'jaeo', 'jaemin', 'yuchan', 'gyubin', 'hwayoung', 'junseo', 'hyeonjun'].slice(0, t > 11 ? 8 : 1).forEach(join); Object.assign(S, { group: '디아론', fandom: '정류장', fans: t > 56 ? 200000 : t > 31 ? 32000 : 900, money: t > 56 ? 14000 : 2000, done: [32, 44, 56].includes(t) }); RELEASE_TURNS.filter(x => x < t).forEach((x, i) => { const s = i === 2 ? GLOBAL_SONGS[0] : SONGS[i]; S.releases.push({ id: s.id, t: s.t, score: 60 }); }); if (t > 76) { startGirls([...GIRLS].sort(() => Math.random() - .5).slice(0, 5).map(c => c.id)); if (t > 87) Object.assign(S.g, { group: '첫줄', fandom: '객석' }); GIRL_RELEASE_TURNS.filter(x => x < t).forEach(() => S.g.releases.push({ id: 'd1', t: '첫 번째 줄', score: 60 })); } pushFeed(); localStorage.setItem('jungso-save3', JSON.stringify(S)); }, [me, +from]);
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
      const t = await p.evaluate(() => S.turn); if (t >= +to) { end = to + '턴 도착'; break; } await once([1, 9, 17, 38, 52, 77, 95].includes(t) ? 'hub-' + t : 'hub');
      await p.evaluate(() => { const T = S.g && S.view === 'girls' ? S.g : S, deb = debuted(T); if (T === S.g || !S.g || !S.auto) T.members.forEach((m, i) => { if (m.rest) return; const v = m.cond < 45 || m.mental < 30 ? 'rest' : deb && S.money < 1200 && i < 4 ? 'gig' : pick(['vocal', 'dance', 'charm', 'visual']); document.querySelector(`[data-m=${m.id}] [data-p=${v}]`).click(); }); document.querySelector(`[data-a=${pick(['talk', 'talk', 'snack', 'sns', 'monitor', 'boss'])}]`).click(); document.querySelector(`[data-slot="1"] [data-t=${pick(S.members).id}]`).click(); if (S.g) { document.querySelector(`[data-slot="2"] [data-a=${pick(['talk', 'skip', 'snack', 'sns', 'collab'])}]`).click(); document.querySelector(`[data-slot="2"] [data-t=${pick(S.g.members).id}]`).click(); } });
      if (t >= 77) { await p.click(`[data-view=${t % 2 ? 'boys' : 'girls'}]`); if (t === 78 || t === 77) await shot('hub-tab-' + t); if (t % 5 === 0) await p.click('[data-view=boys]').then(() => p.click('#auto-plan')); }
      await p.click('#run');
    } else if (st.kind === 'input') { await p.fill('.panel input', '첫차'); await p.click('.panel .primary'); }
    else if (st.kind === 'game') { await once('game'); if (taken.has('played')) await p.click('#auto'); else { taken.add('played'); for (let j = 0; j < 7; j++) { await p.click('.tap'); await p.waitForTimeout(700); if (j === 1) await shot('game2'); } } }
    else if (st.kind === 'panel' && await p.$('.panel .pick')) { await once('audition'); const o = await p.$$('.panel .pick'); for (const j of [0, 2, 3, 5, 7]) await o[j].click(); await shot('audition-picked'); await p.click('.panel .sticky .primary'); }
    else if (st.kind === 'panel') { await once('panel-' + (st.h || '').replace(/20.*[전후]반|〈.*〉|[ ?]/g, '')); const o = await p.$$('.panel [data-v]:not([disabled])'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'choice') { await once('choice'); const o = await p.$$('.vn [data-i]'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'vn') { if (i === 12) await shot('vn'); await p.waitForTimeout(125); await p.evaluate(() => document.querySelector('.vn:not(:has([data-i]))')?.click()); }
    else await p.waitForTimeout(50);
  }
  console.log({ me, final: await p.evaluate(() => [S.turn, S.money, S.fans, S.loans, S.members.length]), end, errs, bad: [...bad] }); await br.close();
  if (!end || errs.length || bad.size) process.exit(1);
})();
