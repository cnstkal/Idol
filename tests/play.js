// 실제 브라우저로 처음부터 엔딩까지 자동 플레이: node tests/play.js [스크린샷 폴더] [b|g]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , out, gender = 'b'] = process.argv;
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let k = 0; const shot = async n => { if (out) { await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${String(k++).padStart(2, '0')}-${n}.png` }); } };
  await p.goto('file://' + path.join(__dirname, '../index.html')); await shot('title');
  await p.click('#new'); await p.fill('#nm', '민지'); await p.click(`[data-gender=${gender}]`); await shot('setup'); await p.click('form .primary');
  const taken = new Set(), once = async n => { if (!taken.has(n)) { taken.add(n); await shot(n); } };
  let bad = new Set(), end = '';
  for (let i = 0; i < 9000 && !end; i++) {
    const st = await p.evaluate(() => {
      const q = s => document.querySelector(s), t = document.body.innerText;
      const bad = /\{|\}|undefined|NaN|\[object/.exec(t); const sw = document.documentElement.scrollWidth > innerWidth + 1;
      const kind = q('#again') ? 'end' : q('.tap') ? 'game' : q('.panel input') ? 'input' : q('.panel') ? 'panel' : q('.vn [data-i]') ? 'choice' : q('.vn') ? 'vn' : q('.aud') ? 'aud' : q('#run') ? 'hub' : 'x';
      return { kind, bad: bad && t.slice(Math.max(0, bad.index - 40), bad.index + 40), sw, week: q('#run')?.innerText, h: q('.panel h2')?.innerText };
    });
    if (st.bad) bad.add(st.bad); if (st.sw) bad.add('가로 넘침: ' + st.kind);
    if (st.kind === 'end') { end = await p.innerText('h1'); await shot('end'); }
    else if (st.kind === 'aud') { await once('aud'); for (const b of (await p.$$('.aud button')).sort(() => Math.random() - .5).slice(0, 4)) await b.click(); await p.click('.go .primary'); }
    else if (st.kind === 'hub') {
      await once(/^(1|17)주/.test(st.week) ? 'hub-' + st.week : 'hub');
      await p.evaluate(() => { const deb = S.releases.length; S.members.forEach((m, i) => { if (m.rest) return; const v = m.cond < 40 || m.mental < 30 ? 'rest' : deb && S.money < 1200 && i < 2 ? 'gig' : pick(['vocal', 'dance', 'charm', 'visual']); document.querySelector(`[data-m=${m.id}] [data-p=${v}]`).click(); }); document.querySelector(`[data-a=${pick(['talk', 'talk', 'snack', 'sns', 'monitor', 'boss'])}]`).click(); document.querySelector(`[data-t=${pick(S.members).id}]`).click(); });
      await p.click('#run');
    } else if (st.kind === 'input') { await p.fill('.panel input', '첫차'); await p.click('.panel .primary'); }
    else if (st.kind === 'game') { await once('game'); if (taken.has('played')) await p.click('#auto'); else { taken.add('played'); for (let j = 0; j < 7; j++) { await p.click('.tap'); await p.waitForTimeout(700); if (j === 1) await shot('game2'); } } }
    else if (st.kind === 'panel') { await once('panel-' + (st.h || '').replace(/\d+주차|〈.*〉|[ ?]/g, '')); const o = await p.$$('.panel [data-v]:not([disabled])'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'choice') { await once('choice'); const o = await p.$$('.vn [data-i]'); await o[Math.floor(Math.random() * o.length)].click(); }
    else if (st.kind === 'vn') { if (i === 12) await shot('vn'); await p.waitForTimeout(125); await p.evaluate(() => document.querySelector('.vn:not(:has([data-i]))')?.click()); }
    else await p.waitForTimeout(50);
  }
  console.log({ gender, end, errs, bad: [...bad] }); await br.close();
  if (!end || errs.length || bad.size) process.exit(1);
})();
