// 使い方: node .claude/skills/run-ai-soukanzu/driver.mjs <ページ> <出力png> [実行するJS] [幅=1280]
// 例: node ... "index.html" /tmp/top.png "build('openai')" 390
// サーバー(scripts/serve.js)は自分で立てて落とす。エラー(pageerror)と横はみ出しも表示する。
import { createRequire } from 'module';
const require = createRequire(process.cwd() + '/');
const { chromium } = require('playwright');
const { start } = require(process.cwd() + '/scripts/serve.js');
const [page = 'index.html', out = '/tmp/shot.png', js = '', w = '1280'] = process.argv.slice(2);
const exe = process.env.CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const srv = await start(8124);
const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: +w, height: 900 } });
const errs = [];
pg.on('pageerror', e => errs.push(e.message));
await pg.goto('http://localhost:8124/' + page, { waitUntil: 'load', timeout: 120000 });
await pg.waitForTimeout(1500);
if (js) { try { await pg.evaluate(js); await pg.waitForTimeout(800); } catch (e) { errs.push('js: ' + e.message); } }
const wide = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
await pg.screenshot({ path: out });
console.log('title:', await pg.title(), '| errors:', errs.length ? errs.join(' / ') : 'none', '| overflow:', wide, '| shot:', out);
await b.close(); srv.close();
process.exit(errs.length ? 1 : 0);
