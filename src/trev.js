// Séances de révision : chaque séance se lance, contient le bon nombre d’exercices des bons thèmes, se termine et enregistre le score.
const { chromium } = require('playwright'); const path = require('path');
const B3 = require('./bank3.js'); const LS = 'atelier-conj-v1';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new'], headless: false });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '../index.html') + '#hoy');
  let ok = true;
  for (const r of B3.revisions) {
    await page.click(`#h-revlist [data-rev="${r.id}"]`);
    const types = {}, topics = new Set(); let n = 0;
    for (let k = 0; k < 80; k++) {
      if (await page.isVisible('#h-done')) break;
      const label = await page.textContent('#h-count'); const m = label.match(/Exercice (\d+) sur (\d+)/); n = +m[2];
      const opt = page.locator('#h-card .opt:not([disabled])');
      if (await opt.count()) await opt.first().click();
      else {
        const ins = page.locator('#h-card input.ans:not([readonly])');
        for (let i = 0; i < await ins.count(); i++) await ins.nth(i).fill('zzz');
        if (await page.isVisible('#h-next')) await page.click('#h-next');
      }
      await page.waitForTimeout(20);
      if (await page.isVisible('#h-next') && (await page.textContent('#h-next')) !== 'Vérifier') await page.click('#h-next');
    }
    const done = await page.textContent('#h-done');
    const P = JSON.parse(await page.evaluate(k => localStorage.getItem(k), LS));
    for (const key of Object.keys(P.ds)) if (key.startsWith('g:')) topics.add(key.slice(2).replace(/-\d+$/, ''));
    const want = r.n || 15, good = n === want && /Révision terminée/.test(done) && P.rev[r.id] && P.rev[r.id].n === want;
    const stray = r.all ? [] : [...topics].filter(t => !B3.revisions.slice(0, B3.revisions.indexOf(r) + 1).some(x => (x.topics || []).includes(t)));
    console.log((good && !stray.length ? 'OK ' : 'ÉCHEC ') + r.id, n, 'exercices', P.rev[r.id], stray.length ? 'thèmes hors séance ' + stray : '');
    if (!good || stray.length) ok = false;
    await page.click('#h-done button:nth-of-type(2)');
  }
  console.log('erreurs JS', errs); if (errs.length) ok = false;
  console.log(ok ? 'OK' : 'ÉCHEC'); await b.close(); process.exit(ok ? 0 : 1);
})();
