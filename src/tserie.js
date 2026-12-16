// Phrases, Quel temps ?, Pièges, Transformations, Hypothèses : une série de 20 (ou moins), puis « Série terminée ! ».
const { chromium } = require('playwright'); const path = require('path');
const V = [
  { v: 'frases', card: '#f-card', go: '#f-go', type: 'input' },
  { v: 'tiempo', card: '#t-card', go: '#t-next', type: 'opt' },
  { v: 'trampas', card: '#r-card', go: '#r-next', type: 'opt' },
  { v: 'transformar', card: '#r2-card', go: '#r2-go', type: 'input' },
  { v: 'hipotesis', card: '#hp-card', go: '#hp-go', type: 'input' },
];
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new'], headless: false });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  let ok = true;
  for (const x of V) {
    await page.goto('file://' + path.resolve(__dirname, '../index.html') + '#' + x.v); await page.waitForTimeout(200);
    const seen = new Set(); let n = 0;
    for (; n < 30; n++) {
      if (/Série terminée/.test(await page.textContent(x.card))) break;
      seen.add((await page.textContent(x.card)).slice(0, 120));
      if (x.type === 'opt') await page.locator(x.card + ' .opt').first().click();
      else { const ins = page.locator(x.card + ' input.ans'); for (let i = 0; i < await ins.count(); i++) await ins.nth(i).fill('zzz'); await page.click(x.go); }
      await page.click(x.go);
    }
    const goHidden = !(await page.isVisible(x.go));
    const good = n === 20 && seen.size === 20 && goHidden;
    console.log(good ? 'OK' : 'ÉCHEC', x.v, n, 'exercices,', seen.size, 'différents');
    if (!good) ok = false;
    const redo = page.locator(x.card + ' button:has-text("Refaire mes erreurs")');
    if (await redo.count()) { await redo.click(); const t = await page.textContent('body'); if (!/Série : 1 \//.test(t)) { ok = false; console.log('  refaire : ÉCHEC'); } }
    await page.locator(x.card + ' button:has-text("Nouvelle série")').count() || (await page.reload());
  }
  console.log('erreurs JS', errs); if (errs.length) ok = false;
  console.log(ok ? 'OK' : 'ÉCHEC'); await b.close(); process.exit(ok ? 0 : 1);
})();
