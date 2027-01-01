// 変更のあとに必ず動かす確認。全ページを開いて、エラーが出ないかを見る。使い方: npm run check
const {chromium}=require('playwright');const {start}=require('./serve');
const PAGES=[
 ['index.html',"build('openai');build('anthropic');build('tsmc');build('jasm')"],
 ['index.html',"(()=>{showHome();const g=[...document.querySelectorAll('#feedview h3')].map(e=>e.textContent.replace(/^[▸▾]\\s*/,'').replace(/\\(\\d+\\)$/,'')).filter(t=>/^(見る・調べる|企業の一覧|お金と人の動き|調査・解説|その他)$/.test(t)).join('|');if(g!=='見る・調べる|企業の一覧|お金と人の動き|調査・解説|その他')throw new Error('ホームのグループ見出しが上のメニューと違います: '+g);const m=[...document.querySelectorAll('#topsel option')].filter(o=>!o.parentNode.dataset.recent).map(o=>o.value).sort().join();const h=[...new Set([...document.querySelectorAll('button[data-h]')].filter(b=>!b.closest('#topnav')).map(b=>b.dataset.h))].sort().join();for(const k of m.split(','))if(!h.split(',').includes(k)&&k!=='home')throw new Error('ホームにカードがありません: '+k)})()"],
 ['index.html#common',"showCommon('Microsoft','Nvidia');showCommon('楽天グループ','OpenAI');build('openai');document.getElementById('gocommon').click()"],
 ['index.html#common',"showCommon('楽天グループ','OpenAI');document.getElementById('cmbrief').click();showCommon('トヨタ自動車','ソフトバンクグループ');document.getElementById('cmbrief').click()"],
 ['index.html#flow',"showFlowRank();frMoves=frCollect();frRender();document.querySelector('.frl details').open=true;document.querySelector('.frbar button[data-s=net]').click();document.querySelector('.frbar button[data-p=y1]').click();document.querySelector('.frbar button[data-v=pair]').click();document.getElementById('frsw').click();(document.querySelector('.frpr a[data-pa]')||{click(){}}).click()"],
 ['index.html',"showExecTl('openai');document.querySelector('[data-t=out]').click();document.querySelector('[data-y=\"2026\"]').click();showExecTl('anthropic');document.querySelector('[data-t=all]').click();showExecTl('xai');showExecTl('gdm');showExecTl('nvidia')"],
 ['index.html#twm',"showTwMonthly();document.querySelector('button[data-tws=name]').click()"],
 ['index.html#fun',"showFun();document.querySelector('[data-fc=book]').click();document.querySelector('[data-fc=quote]').click();document.querySelector('[data-fc=name]').click();document.getElementById('fnq').value='goo';document.getElementById('fnq').dispatchEvent(new Event('input'))"],
 ['index.html#interview',"showInterviews();document.querySelector('[data-ip=huang]').click();document.querySelector('[data-ik=v]').click();document.querySelector('[data-ip=musk]').click();document.querySelector('[data-ik=\"\"]').click();document.getElementById('ivq').value='lex';document.getElementById('ivq').dispatchEvent(new Event('input'));const sl=document.getElementById('ivsel');sl.value=sl.options[1].value;sl.dispatchEvent(new Event('change'))"],
 ['index.html#interview',"showProfile('Sam Altman');document.getElementById('pfivw').click()"],
 ['index.html#musk',"showMuskCommon()"],
 ['agents/index.html',"document.querySelector('#bar button[data-g=\"運営係\"]').click()"],
 ['credits.html',"document.getElementById('q').value='musk';document.getElementById('q').dispatchEvent(new Event('input'))"],['lab/route.html',''],['lab/stop.html',''],['lab/money.html',''],['lab/moves.html',''],['lab/cards.html',"document.getElementById('ten').click()"],['lab/sports.html',''],['legal/terms.html',''],['legal/privacy.html',''],['legal/tokushoho.html',''],['legal/contact.html','']
];
const {spawnSync}=require('child_process');
const seo=spawnSync('python3',[require('path').join(__dirname,'seo.py'),'--check'],{encoding:'utf8'});
console.log((seo.status===0?'OK  ':'NG  ')+'共有カード用 meta(seo.py --check)'+(seo.status===0?'':'\n'+seo.stdout+'→ python3 scripts/seo.py で直せます'));
const ws=spawnSync('python3',[require('path').join(__dirname,'watchdog.py'),'--check-status'],{encoding:'utf8'});
console.log((ws.status===0?'OK  ':'NG  ')+'見張りの表示(watchstatus.js)が最新の記録と合っているか'+(ws.status===0?'':'\n'+ws.stdout));
let atBad=0;const at=spawnSync('node',[require('path').join(__dirname,'ask_test.js')],{encoding:'utf8',env:process.env});
console.log((at.status===0?'OK  ':'NG  ')+'質問欄の試験(ask_test.js)'+(at.status===0?'':(atBad=1,'\n')+at.stdout.split('\n').filter(l=>!/^OK/.test(l)).join('\n')));
(async()=>{const srv=await start(8123);const b=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM,args:['--no-sandbox']}:{});let bad=(seo.status===0?0:1)+(ws.status===0?0:1);
 for(const [p,act] of PAGES){for(const w of [1280,390]){const pg=await b.newPage({viewport:{width:w,height:900}});const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:8123/'+p,{waitUntil:'load',timeout:120000});await pg.waitForTimeout(1500);
  if(act)try{await pg.evaluate(act)}catch(e){errs.push(e.message)}
  const wide=await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  const ok=!errs.length&&!wide;if(!ok)bad++;
  console.log((ok?'OK  ':'NG  ')+p+' ('+w+'px)'+(errs.length?' エラー: '+errs.join(' / '):'')+(wide?' 横にはみ出しあり':''));await pg.close()}}
 await b.close();srv.close();bad+=atBad;console.log(bad?`\n${bad}件の問題があります`:'\nすべて問題ありません');process.exit(bad?1:0)})();
