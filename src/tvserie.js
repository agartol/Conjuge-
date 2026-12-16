// Vocabulaire : une série = chaque mot du thème une fois, puis « Série terminée ! » (et « Refaire mes erreurs »).
const { chromium } = require('playwright'); const path = require('path'); const L = require('./lexique.js');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new'], headless: false });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '../index.html') + '#vocabulaire');
  let ok = true;
  for (const [th, mode] of [['maison', 'choose'], ['climat', 'write'], ['mix', 'choose']]) {
    await page.click(th === 'mix' ? '#vo-themes .g-topic.mix' : `#vo-themes .g-topic:has-text("${L.themes.find(t => t.id === th).name}")`);
    await page.click(`#vo-modes .chip:has-text("${mode === 'choose' ? 'Choisir' : 'Écrire'}")`);
    const total = th === 'mix' ? 20 : L.themes.find(t => t.id === th).words.length; const seen = new Set();
    for (let i = 0; i < total; i++) {
      if (mode === 'choose') { seen.add(await page.$eval('#vo-card .vo-word', e => e.childNodes[0].textContent)); await page.locator('#vo-card .opt').nth(i % 2).click(); }
      else { seen.add(await page.textContent('#vo-card .vo-es')); await page.fill('#vo-card .ans', 'zzz'); await page.click('#vo-go'); }
      await page.click('#vo-go');
    }
    const end = await page.textContent('#vo-card'), stats = await page.textContent('#vo-stats');
    const good = /Série terminée/.test(end) && seen.size === total && !(await page.isVisible('#vo-skip'));
    console.log(good ? 'OK' : 'ÉCHEC', th, mode, 'mots vus', seen.size, '/', total, '|', stats);
    if (!good) ok = false;
    if (await page.locator('#vo-card button:has-text("Refaire mes erreurs")').count()) {
      await page.click('#vo-card button:has-text("Refaire mes erreurs")');
      const s2 = await page.textContent('#vo-stats'); console.log('  refaire :', s2); if (!/Série : 1 \//.test(s2)) ok = false;
    }
  }
  console.log('erreurs JS', errs); if (errs.length) ok = false;
  console.log(ok ? 'OK' : 'ÉCHEC'); await b.close(); process.exit(ok ? 0 : 1);
})();
