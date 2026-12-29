// 質問欄の自動試験(2026/12/29)。よく聞かれそうな質問で、答えの正しさと「今」と「過去」の分け方を確かめる。
// 使い方: npm run ask-test   (npm run check の最後にも動く)  失敗したら NG の行に理由が出る。
// 公開サイトに対して動かす: ASK_URL=https://kigyo-relmap.yuma-takeshita.workers.dev/ node scripts/ask_test.js
// 直し方: データを足して答えが変わったときは、cases の期待を足す(消さない)。決まりごと(invariants)は変えない。
const {chromium}=require('playwright');const {start}=require('./serve');
/* [質問, {has:[含む言葉], not:[含まない言葉], head:先頭の名前, none:true(名前が見つからない答え)}] */
const CASES=[
 ['イーロン・マスクが投資している企業を教えて',{has:['本人の今の持ち分','SpaceX(xAI・X・Cursorを含む)','48.4%']}],
 ['サム・アルトマンが投資している企業',{has:['本人ではなく会社の出資'],not:['本人の今の持ち分']}],
 ['孫正義が出資している企業',{has:['ソフトバンクグループ','%']}],
 ['OpenAIに出資している企業は?',{has:['今の持ち分(公式・開示で確かめたもの)','Microsoft']}],
 ['OpenAIの株主は誰?',{has:['Microsoft']}],
 ['Anthropicに出資している企業は?',{has:['Alphabet']}],
 ['NVIDIAが出資している先',{has:['OpenAI']}],
 ['マイクロソフトの出資先',{has:['OpenAI']}],
 ['ソフトバンクグループの出資先',{has:['OpenAI']}],
 ['xAIに出資している企業は?',{has:['Valor Equity Partners']}],
 ['SpaceXの株主は誰',{has:['今の持ち分']}],
 ['テスラの大株主は?',{has:['イーロン・マスク']}],
 ['Stripeに出資している企業は?',{has:['Sequoia Capital']}],
 ['Cerebrasに出資している企業は?',{has:['Benchmark']}],
 ['Perplexityの株主は?',{has:['Nvidia']}],
 ['Safe Superintelligenceの出資者',{has:['Sequoia Capital']}],
 ['Sequoia Capitalの出資先',{has:['Anthropic']}],
 ['Metaの出資先',{has:['Scale AI']}],
 ['Amazonの出資先',{has:['OpenAI']}],
 ['三菱UFJ銀行の出資先',{has:['豊田通商']}],
 ['トヨタ自動車の大株主は',{has:['日本マスタートラスト信託銀行']}],
 ['楽天グループの出資先',{has:['楽天銀行']}],
 ['TSMCの株主は?',{has:['国家発展基金']}],
 ['SK hynixの株主は誰',{has:['National Pension Service']}],
 ['PFNに出資している企業は?',{has:['Preferred Networks','講談社','GMO','日本政策投資銀行']}],
 ['ルネサスの出資先',{has:['Transphorm','Altium','保有・買収']}],
 ['アドバンテストの出資先',{has:['Technoprobe','FormFactor']}],
 ['キオクシアの出資先',{has:['EmotionX','Nanya Technology']}],
 ['日本のAI企業に出資しているのは誰',{has:['国=日本 かつ AI企業','印がないため含まれていない']}],
 ['日本の半導体企業が出資している企業',{has:['国=日本 かつ 半導体企業','Technoprobe','Transphorm','出資','保有・買収']}],
 ['韓国企業に出資しているのは誰',{has:['国=韓国']}],
 ['中国のAI企業に出資している会社',{has:['国=中国 かつ AI企業']}],
 ['米国の金融企業に出資しているのは誰',{has:['国=米国 かつ 金融の企業']}],
 ['日本の金融企業に出資しているのは誰',{has:['国=日本 かつ 金融の企業']}],
 ['ヘルスケア企業に出資しているのは誰',{has:['ヘルスケアの企業']}],
 ['サム・アルトマンのつながり',{head:'サム・アルトマン',has:['最近の動き','Sam Altman']}],
 ['アルトマンのつながり',{head:'サム・アルトマン'}],
 ['マスクのつながり',{head:'イーロン・マスク'}],
 ['キンバル・マスクのつながり',{head:'キンバル・マスク',not:['イーロン・マスク Elon Musk (人']}],
 ['ジャック・アルトマンのつながり',{head:'ジャック・アルトマン',not:['サム・アルトマン Sam Altman (人']}],
 ['ジェンスン・フアンのつながり',{head:'ジェンスン・フアン',has:['最近の動き','2026-11-23']}],
 ['孫正義のつながり',{head:'孫正義',has:['最近の動き']}],
 ['ダリオ・アモデイのつながり',{head:'ダリオ・アモデイ'}],
 ['OpenAIからAnthropicへ移った人は?',{has:['OpenAI → Anthropic へ移った人']}],
 ['イーロンとアルトマンの関係',{has:['対立']}],
 ['OpenAIとMicrosoftの共通のつながり',{has:['Microsoft が OpenAI に出資']}],
 ['NVIDIAとOpenAIの関係',{has:['Nvidia が OpenAI に出資']}],
 ['OpenAIの取引先',{has:['取引・提携','Oracle']}],
 ['ソフトバンクとOpenAIの関係',{head:'「ソフトバンク」は',has:['ソフトバンクグループ が OpenAI に出資']}],
 ['サムスンの大株主は',{head:'Samsung',has:['Samsung Life Insurance']}],
 ['自動車企業に出資しているのは誰',{has:['自動車の企業']}],
 ['日本の商社が出資している企業',{has:['国=日本 かつ 商社の企業']}],
 ['電機メーカーの株主は誰',{has:['電機の企業']}],
 ['キンバル・マスクの最近の動き',{head:'キンバル・マスク',not:['Elon Musk Net Worth','Elon Musk Pushes']}],
 ['存在しない会社ZZZに出資している企業は?',{none:true}],
 ['今日の天気は?',{none:true}],
];
/* どの答えにも当てはまる決まりごと(今と過去の分け方・出典) */
function invariants(html){
  const d=document.createElement('div');d.innerHTML=html;const errs=[];
  d.querySelectorAll('h4').forEach(h=>{
    const t=h.textContent;const ul=h.nextElementSibling&&h.nextElementSibling.tagName==='P'?h.nextElementSibling.nextElementSibling:h.nextElementSibling;
    if(!ul||ul.tagName!=='UL')return;
    const lis=[...ul.querySelectorAll(':scope > li')];
    if(/^(本人の)?今の持ち分/.test(t)){
      lis.forEach(li=>{const x=li.textContent;const nm=(li.querySelector('.ask-nm')||{}).textContent||'?';
        if(li.querySelector('.ask-past'))errs.push(`「今の持ち分」に「過去」の印の行がある: ${nm}`);
        if(/【過去の持ち分】/.test(x))errs.push(`「今の持ち分」に【過去の持ち分】の行がある: ${nm}`);
        if(!/公式|開示/.test(x))errs.push(`「今の持ち分」に公式・開示の印がない行: ${nm}`);
        if(li.querySelector('.ask-none'))errs.push(`「今の持ち分」に出典のない行: ${nm}`)})}
    if(/^(本人の)?過去/.test(t)){
      lis.forEach(li=>{const x=li.textContent;const nm=(li.querySelector('.ask-nm')||{}).textContent||'?';
        if(!li.querySelector('.ask-past')&&!/過去|買収|売却|手放|解消|終了/.test(x))errs.push(`「過去」の欄に過去の印も記載もない行: ${nm}`)})}
    if(/^(本人が)?今も持っているかは未確認/.test(t)){
      lis.forEach(li=>{const nm=(li.querySelector('.ask-nm')||{}).textContent||'?';
        if(li.querySelector('.ask-past'))errs.push(`「未確認」の欄に「過去」の印の行がある: ${nm}`)})}
  });
  return errs;
}
(async()=>{const LIVE=process.env.ASK_URL;const srv=LIVE?{close(){}}:await start(8124);const b=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM,args:['--no-sandbox']}:{});
 const pg=await b.newPage({viewport:{width:1280,height:900}});const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto(LIVE||'http://localhost:8124/',{waitUntil:'load',timeout:120000});await pg.waitForTimeout(5000);
 let bad=0;
 for(const [q,ex] of CASES){
  const r=await pg.evaluate(async([q,inv])=>{const a=await window.__askTest.answer(q);const d=document.createElement('div');d.innerHTML=a.html;
   return {text:d.textContent.replace(/\s+/g,' '),ok:a.ok,noent:!!a.noent,errs:(new Function('html','return ('+inv+')(html)'))(a.html)}},[q,invariants.toString().replace(/^function invariants/,'function')]);
  const why=[];
  (ex.has||[]).forEach(w=>{if(r.text.indexOf(w)<0)why.push(`「${w}」が答えにない`)});
  (ex.not||[]).forEach(w=>{if(r.text.indexOf(w)>=0)why.push(`「${w}」が答えに出てしまっている`)});
  if(ex.head&&r.text.trim().indexOf(ex.head)!==0)why.push(`先頭の名前が「${ex.head}」でない(先頭: ${r.text.trim().slice(0,30)})`);
  if(ex.none&&!r.noent)why.push('名前が見つからない答えになっていない');
  if(!ex.none&&r.noent)why.push('名前が見つからない答えになっている');
  r.errs.slice(0,5).forEach(e=>why.push(e));
  if(why.length)bad++;
  console.log((why.length?'NG  ':'OK  ')+q+(why.length?'\n      '+why.join('\n      '):''));
 }
 /* 試験そのものの確認: わざと間違った答えを作って、決まりごとが見つけられるか */
 const selfErr=await pg.evaluate(([inv])=>{const f=new Function('html','return ('+inv+')(html)');
  return [f('<h4>今の持ち分(公式・開示で確かめたもの)</h4><ul><li><span class="ask-nm">A社</span><b class="ask-tag ask-past">過去</b> 公式</li></ul>').length,
   f('<h4>今の持ち分(公式・開示で確かめたもの)</h4><ul><li><span class="ask-nm">B社</span> 報道<small class="ask-src ask-none">出典の記録なし</small></li></ul>').length,
   f('<h4>過去(買収・売却などで終わったとみられるもの)</h4><ul><li><span class="ask-nm">C社</span> 持ち分あり</li></ul>').length]},[invariants.toString().replace(/^function invariants/,'function')]);
 if(!(selfErr[0]>0&&selfErr[1]>0&&selfErr[2]>0)){bad++;console.log('NG  試験の自己確認: 間違った答えを見つけられていない '+selfErr.join(','))}else console.log('OK  試験の自己確認(間違った答えを見つけられる)');
 if(perr.length){bad++;console.log('NG  ページのエラー: '+perr.join(' / '))}
 await b.close();srv.close();console.log(bad?`\n質問欄の試験: ${bad}件の問題があります`:`\n質問欄の試験: ${CASES.length}問すべて問題ありません`);process.exit(bad?1:0)})();
