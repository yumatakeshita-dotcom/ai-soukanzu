// 質問欄の自動試験(2026/12/29)。よく聞かれそうな質問で、答えの正しさと「今」と「過去」の分け方を確かめる。
// 使い方: npm run ask-test   (npm run check の最後にも動く)  失敗したら NG の行に理由が出る。
// 終了コード: 0=すべて合格 / 2=期待した言葉のずれだけ(データが増えて変わっただけのことがある) / 1=決まりごと違反・名前の取り違え・エラー
// 質問欄の答えはAI(Worker)を呼ばない規則だけの部分なので、公開サイトに動かしてもAIの1日300回の枠は使わない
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
 ['PKSHA Technologyに出資している企業は?',{has:['上野山']}],
 ['トヨタ自動車が出資している企業は?',{has:['今の持ち分(公式・開示で確かめたもの)','PKSHA','豊田通商','デンソー']}],
 ['A Holdingsの株主は?',{has:['ソフトバンク株式会社(通信)','NAVER','50.00%'],not:['ソフトバンクグループ']}],
 ['BlackRockが出資している半導体企業は?',{has:['条件: 半導体企業','当てはまる']}],
 ['ソフトバンクの株主は?',{has:['ソフトバンクグループ','これは親会社']}],
 ['ソフトバンクグループの株主は?',{not:['これは親会社']}],
 ['ソニーグループが出資している企業は?',{has:['JASM']}],
 ['ラクスルの株主は?',{has:['【上場廃止】','4384']}],
 ['東芝の出資者は?',{has:['【上場廃止】','6502']}],
 ['トヨタの株主は?',{not:['【上場廃止】']}],
 ['Slackの株主は?',{has:['【上場廃止】','Form 25-NSE']}],
 ['Mujinに出資している企業は?',{has:['Mujin','NTT','カタール投資庁','デンソー']}],
 ['TURINGに出資している企業は?',{has:['TURING','三菱商事']}],
 ['Telexistenceの株主は?',{has:['Airbus']}],
 ['Solafuneに出資している企業は?',{has:['Solafune','Globis']}],
 ['Preferred Roboticsの株主は?',{has:['アマノ']}],
 ['Flyleに出資している企業は?',{has:['Flyle','ALL STAR SAAS FUND']}],
 ['Black AIの株主は?',{has:['インキュベイトファンド']}],
 ['日本のAI企業を公式で確かめたものだけ教えて',{has:['公式・開示で確かめた出資者がいる会社だけに絞りました']}],
  ['日本のAI企業を直近の調達が新しい順で、公式で確かめたものだけ教えて',{has:['直近の出資の日付が新しい順','公式・開示で確かめた出資者がいる会社だけに絞りました']}],
  ['日本のAI企業を大株主の表で確かめたものだけ教えて',{has:['開示書類の大株主の表に載っている会社だけに絞りました']}],
  ['日本のAI企業を大株主の表で確かめたものだけ教えて',{has:['ABEJA','PKSHA']}],
  ['半導体企業を大株主の表で確かめたものだけ教えて',{has:['開示書類の大株主の表に載っている会社だけに絞りました','TSMC']}],
  ['トヨタ自動車とブリヂストンの共通の大株主は?',{has:['共通の大株主','日本生命保険相互会社']}],
  ['日本生命保険相互会社が大株主の会社は?',{has:['伊藤忠商事','三井物産'],not:['への出資者は、データに載っていません']}],
  ['日本のAI企業を大株主の表で確かめたものだけ教えて',{has:['ELYZA','SB Intuitions']}],
  ['エクサウイザーズの株主は?',{has:['近い名前の候補','エクサウィザーズ'],none:true}],
  ['日本のAI企業を大株主の割合が大きい順に教えて',{has:['大株主の表で一番大きい割合','30.76%']}],
  ['Sakana AIの出資者は?',{has:['Khosla Ventures','In-Q-Tel']}],
  ['Preferred Networksの出資者は?',{has:['講談社','三菱重工']}],
  ['エクサウイザーズ株式会社の株主は?',{has:['近い名前の候補','エクサウィザーズ'],none:true}],
  ['サム・アルトマンの出資先は?',{has:['Sam Altman']}],
  ['NVIDIAの売上が増えた理由は?',{has:['売上・利益の増減と理由','$1,158億','出典']}],
  ['トヨタの営業利益が減った理由',{has:['売上・利益の増減と理由','トヨタ自動車']}],
  ['OpenAIの売上',{has:['年換算','決算の売上・利益ではありません']}],
  ['最近の資金調達を教えて',{has:['直近の出資の記録']}],
  ['孫さんが出資している企業は?',{has:['孫正義']}],
  ['最近の移籍を教えて',{has:['最近の人の動き','出典']}],
  ['Googleの利益の理由',{has:['Alphabet','売上・利益の増減と理由']}],
  ['鴻海の月次売上',{has:['Foxconn']}],
  ['日本の半導体企業',{has:['条件に当てはまる会社の一覧']}],
  ['OpenAIから最近移籍した人は?',{has:['OpenAIからの最近の人の動き','出典']}],
  ['Metaの売上だけ教えて',{has:['質問の条件で絞っています','売上']}],
  ['NVIDIAの利益が減った項目だけ',{has:['条件に当てはまる行は']}],
  ['ムラティはどこに移った?',{has:['移籍の流れ','ミラ・ムラティ']}],
  ['ブライアン・アクトンの経歴',{has:['Signal公式ブログ']}],
  ['Altman Samの出資先は?',{has:['Sam Altman'],not:['Samsung']}],
  ['最近足した内容を教えて',{has:['最近足した内容(新しい順)','Mujin','会社7社・出典21件','2026/12/29','会社20社']}],
  ['日本のAI企業を直近の調達が新しい順に教えて',{has:['直近の出資の日付が新しい順','直近の出資の記録: 2026']}],
 ['LINEヤフーの株主は?',{has:['A Holdings','62.3%']}],
 ['ABEJAの大株主を教えて',{has:['ABEJA','SOMPO Light Vortex']}],
  ['PKSHA Technologyの大株主は?',{has:['PKSHA','LUCE Capital']}],
  ['日本のAI企業の一覧を教えて',{has:['条件に当てはまる会社の一覧','国=日本 かつ AI企業','ストックマーク','出資者']}],
 ['日本のAI企業に出資しているのは誰',{has:['国=日本 かつ AI企業','印がないため含まれていない']}],
 ['日本の半導体企業が出資している企業',{has:['国=日本 かつ 半導体企業','Technoprobe','Transphorm','出資','保有・買収']}],
 ['イーロン・マスクが個人として出資している企業',{has:['本人だけ','本人の今の持ち分'],no:['SpaceX の出資(本人ではなく']}],
 ['イーロン・マスクの会社の出資だけ教えて',{has:['会社の出資だけ','SpaceX の出資(本人ではなく'],no:['本人の今の持ち分']}],
 ['韓国企業に出資しているのは誰',{has:['国=韓国']}],
 ['中国のAI企業に出資している会社',{has:['国=中国 かつ AI企業']}],
 ['米国の金融企業に出資しているのは誰',{has:['国=米国 かつ 金融の企業']}],
 ['日本の金融企業に出資しているのは誰',{has:['国=日本 かつ 金融の企業']}],
  ['ジョン・ファーナーの保有株数',{has:['保有数(割合ではない)','合計の持ち分や発行済み株式に対する割合ではない']}],
 ['日本の食品企業の一覧を教えて',{has:['国=日本 かつ 食品の企業','当てはまる 8件']}],
  ['日本の運輸企業の一覧を教えて',{has:['国=日本 かつ 運輸の企業']}],
  ['日本の建設企業の一覧',{has:['国=日本 かつ 建設の企業'],not:['当てはまる 223件']}],
  ['日本の精密機器企業の一覧',{has:['国=日本 かつ 精密機器の企業']}],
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
 /* --- 追加(2026/12/29): 持ち分の推移・人物・各社 --- */
 ['孫正義の持ち分の推移',{head:'孫正義',has:['ソフトバンクグループ','日付','株数','割合']}],
 ['ソフトバンクグループの大株主の推移',{head:'ソフトバンクグループ',has:['孫正義','日付','割合']}],
 ['TSMCの株主の推移',{head:'TSMC',has:['国家発展基金','日付']}],
 ['テスラの持ち株比率',{head:'Tesla',has:['イーロン・マスク']}],
 ['マスクの持ち分',{head:'イーロン・マスク',has:['SpaceX']}],
 ['Anthropicの持ち分の変化',{head:'Anthropic',has:['Alphabet']}],
 ['米国の半導体企業が出資している企業',{has:['国=米国 かつ 半導体企業']}],
 ['日本の自動車企業に出資しているのは誰',{has:['国=日本 かつ 自動車の企業']}],
 ['米国の通信・IT企業に出資しているのは誰',{has:['国=米国 かつ 通信・ITの企業']}],
 ['Salesforceの出資先',{head:'Salesforce',has:['Anthropic']}],
 ['AMDの出資先',{head:'AMD',has:['Anthropic']}],
 ['ARMの出資元',{head:'Arm',has:['ソフトバンクグループ']}],
 ['ASMLの株主は',{head:'ASML',has:['BlackRock']}],
 ['Samsungの出資先',{head:'Samsung'}],
 ['Tencentの出資先',{head:'Tencent',has:['Zhipu AI']}],
 ['DeepSeekに出資している企業は?',{head:'DeepSeek',has:['Zhihu']}],
 ['Cohereに出資している企業は?',{head:'Cohere',has:['Nvidia']}],
 ['Scale AIの株主は',{head:'Scale AI',has:['Meta']}],
 ['Databricksに出資している企業は?',{head:'Databricks',has:['Andreessen Horowitz']}],
 ['Figure AIに出資している企業は?',{head:'Figure AI',has:['Brookfield Asset Management']}],
 ['CoreWeaveの株主は',{head:'CoreWeave',has:['Goldman Sachs']}],
 ['Crusoeに出資している企業は?',{head:'Crusoe',has:['Nvidia']}],
 ['Cursorに出資している企業は?',{has:['Cursor (Anysphere)']}],
 ['Palantirの株主は',{head:'Palantir'}],
 ['Intelの出資先',{head:'Intel',has:['McAfee']}],
 ['Qualcommの出資先',{head:'Qualcomm'}],
 ['Oracleの出資先',{head:'Oracle',has:['Cohere']}],
 ['IBMの出資先',{head:'IBM',has:['Red Hat']}],
 ['Alibabaの出資先',{has:['Alibaba(Qwen)']}],
 ['ミラ・ムラティのつながり',{head:'ミラ・ムラティ',has:['Thinking Machines Lab']}],
 ['イリヤ・スツケバーのつながり',{head:'イリヤ・スツケバー',has:['Safe Superintelligence']}],
 ['ピーター・ティールが投資している企業',{head:'ピーター・ティール',has:['OpenAI']}],
 ['ビル・ゲイツが投資している企業',{head:'ビル・ゲイツ',has:['本人ではなく会社の出資']}],
 ['ジェフ・ベゾスが出資している企業',{head:'ジェフ・ベゾス',has:['Perplexity']}],
 ['ラリー・エリソンが投資している企業',{head:'ラリー・エリソン',has:['Oracle']}],
 ['ジェンスン・フアンが出資している企業',{head:'ジェンスン・フアン',has:['Nvidia']}],
 ['サティア・ナデラのつながり',{head:'サティア・ナデラ',has:['Microsoft']}],
 ['ソフトバンクグループに出資している企業は?',{head:'ソフトバンクグループ',has:['孫正義']}],
 ['Mistral AIのつながり',{head:'Mistral AI',has:['ティモテ・ラクロワ']}],
 ['Metaの出資先(別の言い方)',{head:'Meta',has:['Scale AI']}],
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
        if([...li.querySelectorAll('.ask-past')].some(e=>!e.closest('table,ol')))errs.push(`「今の持ち分」に「過去」の印の行がある: ${nm}`);
        if(/【過去の持ち分】/.test(x.replace(/\s+/g,' ').split('時点')[0]))errs.push(`「今の持ち分」に【過去の持ち分】の行がある: ${nm}`);
        if(!/公式|開示/.test(x))errs.push(`「今の持ち分」に公式・開示の印がない行: ${nm}`);
        if(li.querySelector('.ask-none'))errs.push(`「今の持ち分」に出典のない行: ${nm}`)})}
    if(/^(本人の)?過去/.test(t)){
      lis.forEach(li=>{const x=li.textContent;const nm=(li.querySelector('.ask-nm')||{}).textContent||'?';
        if(!li.querySelector('.ask-past')&&!/過去|買収|売却|手放|解消|終了/.test(x))errs.push(`「過去」の欄に過去の印も記載もない行: ${nm}`)})}
    if(/^(本人が)?今も持っているかは未確認/.test(t)){
      lis.forEach(li=>{const nm=(li.querySelector('.ask-nm')||{}).textContent||'?';
        if([...li.querySelectorAll('.ask-past')].some(e=>!e.closest('table,ol')))errs.push(`「未確認」の欄に「過去」の印の行がある: ${nm}`)})}
  });
  return errs;
}
(async()=>{const LIVE=process.env.ASK_URL;const srv=LIVE?{close(){}}:await start(8124);const b=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM,args:['--no-sandbox']}:{});
 const pg=await b.newPage({viewport:{width:1280,height:900}});const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto(LIVE||'http://localhost:8124/',{waitUntil:'load',timeout:120000});await pg.waitForTimeout(5000);
 let bad=0,hard=0;const failed=[];
 if(!(await pg.evaluate(()=>!!(window.__askTest&&window.__askTest.answer)))){console.log('NG  質問欄が読み込まれていません(index.html の <script src="data/ask.js"> が消えていないか確認)');await b.close();srv.close();process.exit(1)}
 for(const [q,ex] of CASES){
  const r=await pg.evaluate(async([q,inv])=>{const a=await window.__askTest.answer(q);const d=document.createElement('div');d.innerHTML=a.html;
   return {text:d.textContent.replace(/\s+/g,' '),ok:a.ok,noent:!!a.noent,errs:(new Function('html','return ('+inv+')(html)'))(a.html)}},[q,invariants.toString().replace(/^function invariants/,'function')]);
  const why=[],soft=[];
  (ex.has||[]).forEach(w=>{if(r.text.indexOf(w)<0){why.push(`「${w}」が答えにない`);soft.push(1)}});
  (ex.not||[]).forEach(w=>{if(r.text.indexOf(w)>=0){why.push(`「${w}」が答えに出てしまっている`);soft.push(1)}});
  if(ex.head&&r.text.trim().indexOf(ex.head)!==0)why.push(`先頭の名前が「${ex.head}」でない(先頭: ${r.text.trim().slice(0,30)})`);
  if(ex.none&&!r.noent)why.push('名前が見つからない答えになっていない');
  if(!ex.none&&r.noent)why.push('名前が見つからない答えになっている');
  r.errs.slice(0,5).forEach(e=>why.push(e));
  if(why.length){bad++;failed.push(q);if(why.length!==soft.length)hard++}
  console.log((why.length?'NG  ':'OK  ')+q+(why.length?'\n      '+why.join('\n      '):''));
 }
 /* 試験そのものの確認: わざと間違った答えを作って、決まりごとが見つけられるか */
 const selfErr=await pg.evaluate(([inv])=>{const f=new Function('html','return ('+inv+')(html)');
  return [f('<h4>今の持ち分(公式・開示で確かめたもの)</h4><ul><li><span class="ask-nm">A社</span><b class="ask-tag ask-past">過去</b> 公式</li></ul>').length,
   f('<h4>今の持ち分(公式・開示で確かめたもの)</h4><ul><li><span class="ask-nm">B社</span> 報道<small class="ask-src ask-none">出典の記録なし</small></li></ul>').length,
   f('<h4>過去(買収・売却などで終わったとみられるもの)</h4><ul><li><span class="ask-nm">C社</span> 持ち分あり</li></ul>').length]},[invariants.toString().replace(/^function invariants/,'function')]);
 if(!(selfErr[0]>0&&selfErr[1]>0&&selfErr[2]>0)){bad++;hard++;console.log('NG  試験の自己確認: 間違った答えを見つけられていない '+selfErr.join(','))}else console.log('OK  試験の自己確認(間違った答えを見つけられる)');
 /* 業種の印と質問欄の対応(2026/12/30追加): hq.js の業種の印(tags)が、質問欄の業種の一覧(IND)に無いと、その業種で絞れず全部が出てしまう。印を足したときの取りこぼしを見つける */
 try{const ic=await pg.evaluate(()=>{const tags=new Set();(typeof HQ!=='undefined'?HQ:[]).forEach(r=>(r[4]||[]).forEach(t=>tags.add(t)));const ind=window.__askTest.IND||[];return {miss:[...tags].filter(t=>!ind.includes(t)&&t!=='AI'&&t!=='半導体'),n:tags.size}});
  if(ic.miss.length){bad++;hard++;console.log('NG  業種の印が質問欄の業種の一覧にない(その業種で聞くと絞られず全部が出ます): '+ic.miss.join('、'))}else console.log('OK  業種の印('+ic.n+'種類)がすべて質問欄の業種の一覧にある')}catch(e){bad++;hard++;console.log('NG  業種の印の対応の確認でエラー: '+e.message)}
 /* 国の印と質問欄の対応(2026/12/30追加): hq.js の国が質問欄の国の一覧(CWORDS)に無いと、「○○の企業」と聞いても国で絞られない */
 try{const cc=await pg.evaluate(()=>{const cs=new Set();(typeof HQ!=='undefined'?HQ:[]).forEach(r=>{if(r[1])cs.add(r[1])});const known=(window.__askTest.CWORDS||[]).map(w=>w[0]);return {miss:[...cs].filter(c=>!known.includes(c)),n:cs.size}});
  if(cc.miss.length){bad++;hard++;console.log('NG  国の印が質問欄の国の一覧にない(その国で聞いても絞られません): '+cc.miss.join('、'))}else console.log('OK  国の印('+cc.n+'か国)がすべて質問欄の国の一覧にある')}catch(e){bad++;hard++;console.log('NG  国の印の対応の確認でエラー: '+e.message)}
 /* 株主と出資先の向き(2026/12/29追加): 名義(信託口・カストディ)や出資者(VC)が「出資先」に出ていないか。除いた線は理由つきで別に出る */
 try{const rc=await pg.evaluate(()=>{const c=window.__askTest.revCheck();const r=window.__askTest.answer('ソフトバンクグループの出資先');const d=document.createElement('div');d.innerHTML=r.html;
   const hs=[...d.querySelectorAll('h4')];const cut=hs.find(h=>/向きが逆の可能性/.test(h.textContent));let before=r.html,after='';if(cut){const i=r.html.indexOf(cut.outerHTML);before=r.html.slice(0,i);after=r.html.slice(i)}
   return {c,inMain:/Master Trust/.test(before),inCut:/Master Trust/.test(after)}});
  if(rc.c.nomLeft.length||rc.inMain||!rc.inCut||rc.c.rv<1){bad++;hard++;console.log('NG  株主と出資先の向き: 名義が出資先に残っている='+JSON.stringify(rc.c.nomLeft)+' 出資先の一覧にMaster Trust='+rc.inMain+' 除いた行にMaster Trust='+rc.inCut+' 除いた線='+rc.c.rv)}
  else console.log('OK  株主と出資先の向き(向きが逆の疑いで除いた線 '+rc.c.rv+'本。名義が出資先に残っていない)');
  /* ほかの画面(本体の相関図の注記・出資の一覧)でも、逆向きの疑いの線に注記が付いているか。一覧(revlines.js)が古いときは注意 */
  const sc=await pg.evaluate(()=>{const G=cmBuild();const rv=G.edges.filter(e=>e.rv);
   const noNote=rv.filter(e=>String(e.ed||'').indexOf('向きの確認')<0).map(e=>G.nodes[e.a].n+'→'+G.nodes[e.b].n);
   let listOk=true;try{const x=invEdges();const e=rv[0];const h=invRows([e],i=>i===e.a?e.b:e.a);listOk=/向きが逆の可能性|向きの確認/.test(h)}catch(er){listOk=false}
   return {n:rv.length,revlines:(typeof REVLINES!=='undefined'?REVLINES.length:-1),noNote,listOk}});
  if(!sc.listOk){bad++;hard++;console.log('NG  出資の一覧に逆向きの疑いの注記が出ていない')}
  if(sc.noNote.length||sc.revlines!==sc.n){bad++;console.log('注意 本体の相関図の注記が足りません(一覧 revlines.js '+sc.revlines+'本 / 今の判定 '+sc.n+'本。注記なし: '+sc.noNote.slice(0,4).join('、')+')。node scripts/rev_export.js で作り直してください')}
  else console.log('OK  逆向きの疑いの線は、本体の相関図・出資の一覧にも注記が付いている('+sc.n+'本)');
  if(rc.c.mutLeft.length)console.log('注意 逆向きの組が残っている(出資者の名前に見えるものが出資先側): '+rc.c.mutLeft.slice(0,5).join('、'));
 }catch(e){bad++;console.log('NG  株主と出資先の向きの確認がエラー: '+String(e.message).slice(0,100))}
 /* 国別・業種別・2社の答えにも向きの確認(2026/12/29追加): 「出資している企業」の本体の部分に、株主名義や向きが逆の疑いの相手が出ていないか */
 try{const dc=await pg.evaluate(()=>{const G=cmBuild();try{invApplySrc(G)}catch(e){}cmMarkRev(G);const rv=G.edges.filter(e=>e.rv);
   const nomRe=/Master Trust|Custody Bank|Nomura Securities Co|Trust & Banking|信託口/;
   const mainOf=r=>{const d=document.createElement('div');d.innerHTML=r.html;const cut=[...d.querySelectorAll('h4')].find(h=>/向きが逆の可能性/.test(h.textContent));let m=r.html;if(cut){const i=r.html.indexOf(cut.outerHTML);if(i>0)m=r.html.slice(0,i)}
    const t=document.createElement('div');t.innerHTML=m;return [...t.querySelectorAll('.ask-nm')].map(x=>x.textContent)};
   const qs=['日本の半導体企業が出資している企業','日本の商社が出資している企業','日本の金融企業が出資している企業','米国のIT企業が出資している企業','ソフトバンクグループの出資先','ソフトバンクグループとThe Master Trust Bank of Japanのつながり'];
   const bad=[];qs.forEach(q=>{let r;try{r=window.__askTest.answer(q)}catch(e){bad.push(q+': エラー');return}const nm=mainOf(r);
     const isTwo=/つながり/.test(q);
     nm.forEach(n=>{if(!isTwo&&nomRe.test(n))bad.push(q+' → 名義 '+n)});
     if(!isTwo){rv.forEach(e=>{const tn=G.nodes[e.b].n,sn=G.nodes[e.a].n;if(nm.includes(tn)&&nm.includes(sn)&&(/出資している企業|出資先/.test(q)))bad.push(q+' → 向き逆の疑い '+sn+'→'+tn)})}});
   /* 2社の直接の線に、向きが逆の疑いの線が「直接のつながり」として出ていないか */
   const two=window.__askTest.answer('ソフトバンクグループとThe Master Trust Bank of Japanのつながり');const dd=document.createElement('div');dd.innerHTML=two.html;
   const twoTxt=dd.textContent;
   return {bad,twoHasHolder:/The Master Trust Bank of Japan が ソフトバンクグループ に出資/.test(twoTxt.replace(/\s+/g,' ')),n:qs.length}});
  if(dc.bad.length){bad++;hard++;console.log('NG  国別・業種別の答えに名義や向きが逆の疑いの相手が残っている: '+dc.bad.slice(0,5).join(' / '))}
  else console.log('OK  国別・業種別・2社の答えに、名義・向きが逆の疑いの相手が出ていない('+dc.n+'問)');
  if(!dc.twoHasHolder)console.log('注意 「ソフトバンクグループとMaster Trust」の答えに株主の行(Master Trust→SBG)が出ていません。大株主の表を確認してください');
 }catch(e){bad++;console.log('NG  国別・業種別の向きの確認がエラー: '+String(e.message).slice(0,100))}
 /* 答えの終わりの「公式・開示の割合」(2026/12/29追加): 行の数と内訳の足し算が合っているか */
 try{const rr=await pg.evaluate(()=>{const r=window.__askTest.answer('NVIDIAの株主は');const t=window.__askTest.cfRatio(r.html);const m=t.match(/(\d+)行のうち、公式・開示で確かめたものは(\d+)行\((\d+)%\)、報道・本人・推定は(\d+)行、印がない行は(\d+)行/);return m?m.slice(1).map(Number):null});
  if(!rr||rr[1]+rr[3]+rr[4]!==rr[0]){bad++;hard++;console.log('NG  答えの終わりの公式・開示の割合: 足し算が合わない '+JSON.stringify(rr))}else console.log('OK  答えの終わりの公式・開示の割合('+rr[0]+'行中'+rr[1]+'行が公式・開示)')
 }catch(e){bad++;console.log('NG  割合の確認がエラー: '+String(e.message).slice(0,100))}
 /* 出資の一覧: 人を選んだとき、経営する会社の出資が本人の出資と分けて出る・個人の判定(2026/12/29追加) */
 try{const iv=await pg.evaluate(()=>{const G=cmBuild(),{out}=invEdges();const mi=cmPick('イーロン・マスク');const h=invCoHtml(G,out,mi);
   const oi=cmPick('OpenAI'),ppl=invEdges().inc[oi].filter(e=>invIsPerson(e)).map(e=>G.nodes[e.a].n);return {co:/SpaceX/.test(h)&&/本人ではなく会社の出資/.test(h),isP:G.nodes[mi].t==='p',ppl}});
  if(!iv.co||!iv.isP||iv.ppl.length<2||iv.ppl.some(x=>/Combinator|Capital|Ventures/.test(x))){bad++;hard++;console.log('NG  出資の一覧の本人/会社の切り替え '+JSON.stringify(iv))}else console.log('OK  出資の一覧の本人/会社の切り替え・個人の判定(OpenAIの個人 '+iv.ppl.length+'人)')
 }catch(e){bad++;console.log('NG  出資の一覧の確認がエラー: '+String(e.message).slice(0,100))}
 /* 英語などの表示(2026/12/29): 固定の文言が英語になり、英語の質問に答え、横にはみ出さない */
 for(const w of [1280,390]){const ep=await b.newPage({viewport:{width:w,height:800},locale:'en-US'});const ee=[];ep.on('pageerror',e=>ee.push(e.message));
  await ep.goto(LIVE||'http://localhost:8124/',{waitUntil:'load',timeout:120000});await ep.waitForTimeout(4000);
  const why=[];
  try{await ep.click('#ask-fab');await ep.waitForTimeout(300);
   const ui=await ep.evaluate(()=>({fab:document.getElementById('ask-fab').textContent,hd:document.querySelector('#ask-box header b').textContent,ph:document.getElementById('ask-in').placeholder}));
   if(!/Ask/.test(ui.fab)||/[぀-ヿ㐀-鿿]/.test(ui.fab+ui.hd+ui.ph))why.push('画面の固定の文言が英語になっていない: '+JSON.stringify(ui));
   for(const q of ['Who are the shareholders of OpenAI?','Which companies does Elon Musk invest in?','Who sold their stake in OpenAI?','Which companies has SoftBank invested in?','Who left OpenAI?']){await ep.fill('#ask-in',q);await ep.press('#ask-in','Enter');await ep.waitForTimeout(2000);
    const r=await ep.evaluate(()=>{const t=document.getElementById('ask-log').lastElementChild.innerText;const bx=document.getElementById('ask-box');return {t:t.replace(/\s+/g,' ').slice(0,200),wide:document.documentElement.scrollWidth>innerWidth+1||bx.scrollWidth>bx.clientWidth+2}});
    if(!/who left/i.test(q)&&!/Current holdings|holdings|Past|Sold|sold|No /.test(r.t))why.push('英語の質問「'+q+'」に持ち分の答えが出ていない: '+r.t.slice(0,80));
    if(/^[^A-Za-z]*質問の中に/.test(r.t)||/見つかりませんでした/.test(r.t))why.push('英語の質問で名前が見つからない答えになっている');
    if(r.wide)why.push('英語表示で横にはみ出している('+w+'px)')}
  }catch(e){why.push('英語表示の操作に失敗: '+e.message.slice(0,80))}
  if(ee.length)why.push('エラー: '+ee.join(' / '));
  if(why.length){bad++;hard++}console.log((why.length?'NG  ':'OK  ')+`英語表示(${w}px)`+(why.length?'\n      '+why.join('\n      '):''));await ep.close()}
 {const ep=await b.newPage({viewport:{width:390,height:800},locale:'zh-CN'});await ep.goto(LIVE||'http://localhost:8124/',{waitUntil:'load',timeout:120000});await ep.waitForTimeout(4000);
  const rr=await ep.evaluate(()=>{const t=window.__askTest;return [['马斯克投资了哪些公司?','out_invest','イーロン・マスク'],['OpenAI에 투자한 곳은?','in_invest','OpenAI'],['谁投资了OpenAI?','in_invest','OpenAI'],['엔비디아의 주주는?','in_invest','NVIDIA'],['软银持有的股份','holding','ソフトバンク']].map(([q,i,n])=>{const e=t.findEntities(q);return {q,i:t.intentOf(q),okI:t.intentOf(q)===i,names:(e||[]).map?(e.map(x=>x.name||x.n)):[],n}})});
  const w=[];for(const x of rr){if(!x.okI)w.push('中国語・韓国語の質問の種類: '+x.q+' → '+x.i);if(!x.names.some(m=>String(m).toLowerCase().includes(x.n.toLowerCase())))w.push('名前を読み取れない: '+x.q+' → '+JSON.stringify(x.names))}
  if(w.length){bad++}console.log((w.length?'NG  ':'OK  ')+'中国語・韓国語の質問の読み取り'+(w.length?'\n      '+w.join('\n      '):''));await ep.close()}
 for(const [loc,fabT,asofRe] of [['es-ES','💬 Preguntar',/Fecha de los datos/],['fr-FR','💬 Demander',/Date des données/],['de-DE','💬 Fragen',/Datenstand/],['zh-CN','💬 提问',/数据时点/],['ko-KR','💬 질문',/데이터 시점/],['ja-JP','💬 質問する',/データの時点: 相関図の記録は\d{4}-\d\d-\d\d時点/]]){const ep=await b.newPage({viewport:{width:390,height:800},locale:loc});const ee=[];ep.on('pageerror',e=>ee.push(e.message));
  await ep.goto(LIVE||'http://localhost:8124/',{waitUntil:'load',timeout:120000});await ep.waitForTimeout(4000);const why=[];
  try{await ep.click('#ask-fab');await ep.fill('#ask-in','Which companies does Elon Musk invest in?');await ep.press('#ask-in','Enter');await ep.waitForTimeout(2000);
   const r=await ep.evaluate(()=>({fab:document.getElementById('ask-fab').textContent,t:document.getElementById('ask-log').lastElementChild.innerText,wide:document.documentElement.scrollWidth>innerWidth+1||document.getElementById('ask-box').scrollWidth>document.getElementById('ask-box').clientWidth+2}));
   if(r.fab!==fabT)why.push('ボタンの文言: '+r.fab);if(!asofRe.test(r.t))why.push('答えに「データの時点」の説明が出ていない');if(r.wide)why.push('横にはみ出している')}catch(e){why.push('操作に失敗: '+e.message.slice(0,80))}
  if(ee.length)why.push('エラー: '+ee.join(' / '));if(why.length){bad++;hard++}console.log((why.length?'NG  ':'OK  ')+`表示言語 ${loc}(390px)`+(why.length?'\n      '+why.join('\n      '):''));await ep.close()}
 if(perr.length){bad++;hard++;console.log('NG  ページのエラー: '+perr.join(' / '))}
 /* 時点の記載なしの行の数(2026/12/29追加。数えるだけ。よく聞かれる質問の答えで「時点の記載なし」が何行あるか) */
 let nodate={};try{nodate=await pg.evaluate(()=>{const o={};['イーロン・マスクが投資している企業','孫正義の出資先','ソフトバンクグループの出資先','NVIDIAの出資先','OpenAIの株主','Microsoftの出資先','Anthropicの株主'].forEach(q=>{try{const r=window.__askTest.answer(q);const d=document.createElement('div');d.innerHTML=r.html;const li=[...d.querySelectorAll('li')];o[q]=[li.filter(l=>/時点の記載なし/.test(l.textContent)).length,li.length]}catch(e){o[q]=[-1,-1]}});return o})}catch(e){}
 const ndSum=Object.values(nodate).reduce((a,x)=>a+Math.max(0,x[0]),0),ndAll=Object.values(nodate).reduce((a,x)=>a+Math.max(0,x[1]),0);
 console.log(`時点の記載なしの行: ${ndSum}/${ndAll}行(`+Object.entries(nodate).map(([q,x])=>q.replace(/が投資している企業|の出資先|の株主/,'')+x[0]).join('・')+')');
 await b.close();srv.close();console.log(bad?`\n質問欄の試験: ${bad}件の問題があります`:`\n質問欄の試験: ${CASES.length}問すべて問題ありません`);if(process.env.ASK_SNAPSHOT){try{const fs=require('fs'),path=require('path');const f=process.env.ASK_SNAPSHOT;fs.mkdirSync(path.dirname(f),{recursive:true});let prev={};try{prev=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){}fs.writeFileSync(f,JSON.stringify({prev_failed:prev.failed||[],failed,total:CASES.length,nodate,nodate_sum:ndSum,nodate_all:ndAll,prev_nodate_sum:prev.nodate_sum},null,1))}catch(e){}}
if(bad&&!hard)console.log('(期待した名前・言葉のずれだけです。毎朝データが増えて答えが変わっただけの可能性があります。決まりごと(今と過去・出典)の違反はありません。内容を見て、問題なければ cases を更新)');process.exit(hard?1:(bad?2:0))})();
