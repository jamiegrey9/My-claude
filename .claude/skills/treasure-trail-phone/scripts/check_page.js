// usage: node check_page.js page.html OUTDIR
// Screenshots the briefing, first clue and answers screens at phone size (light + one dark),
// and prints script errors and horizontal overflow. Uses the preinstalled Playwright.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [file, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const html = fs.readFileSync(file, 'utf8');
  const wrap = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}img{max-width:100%}body{margin:0}</style></head><body>' + html + '</body></html>';
  const b = await chromium.launch(); const errs = [];
  for (const scheme of ['light', 'dark']) {
    const p = await (await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: scheme })).newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.setContent(wrap); await p.waitForTimeout(600);
    const shots = scheme === 'light' ? [['brief', 0], ['clue1', 1], ['answers', -1]] : [['clue1-dark', 1]];
    for (const [name, i] of shots) {
      await p.evaluate(i => { const n = document.querySelectorAll('.slide').length; const k = i < 0 ? n + i : i; document.querySelector(`#jl [data-go="${k}"]`).click(); }, i);
      await p.waitForTimeout(350);
      await p.screenshot({ path: path.join(out, name + '.png') });
    }
    if (scheme === 'light') console.log('horizontal overflow:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  }
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})();
