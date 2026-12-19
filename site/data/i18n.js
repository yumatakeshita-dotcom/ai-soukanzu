/* 2026/12/19 英語対応(画面の文言の切り替え)。
 * - 画面の固定の文言(メニュー・ボタン・見出し・凡例・説明の定型文)を、日本語→英語の辞書で置き換える
 * - 人名・社名・出典・データの説明文(経歴・ニュース見出しなど)は原文のまま(翻訳しない)
 * - 言語は、保存した選択 > ブラウザの言語 の順で決める。右上のボタンで切り替え(切り替えると読み込み直す)
 * - 辞書に無い文言は日本語のまま出る(足すだけ。ここに足せば英語になる) */
(function(){
var KEY='lang';
var LANGS=[['ja','日本語'],['en','English'],['zh','简体中文'],['ko','한국어'],['es','Español'],['fr','Français'],['de','Deutsch']];
function ok(c){return LANGS.some(function(x){return x[0]===c})}
function detect(){try{var s=localStorage.getItem(KEY);if(s&&ok(s))return s}catch(e){}
  var l=(navigator.languages&&navigator.languages[0])||navigator.language||'ja';var p=String(l).slice(0,2).toLowerCase();return ok(p)?p:'en'}
var LANG=detect();window.LANG=LANG;
document.documentElement.lang=LANG==='zh'?'zh-Hans':LANG;
function addBtn(){
  var sb=document.querySelector('.searchbox');if(!sb||document.getElementById('langsel'))return;
  var s=document.createElement('select');s.id='langsel';s.className='langbtn';s.setAttribute('aria-label','Language / 言語');
  LANGS.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=x[1];if(x[0]===LANG)o.selected=true;s.appendChild(o)});
  s.addEventListener('change',function(){try{localStorage.setItem(KEY,s.value)}catch(e){}location.reload()});
  sb.appendChild(s);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addBtn);else addBtn();
if(LANG==='ja')return;

var D={
/* メニュー */
'メニュー':'Menu','ホーム':'Home','企業の相関図':'Company map','共通のつながり':'Common ground','2社の比較':'Compare two companies','出資の一覧':'Investments','ランキング':'Rankings','スタートアップ一覧':'Startups','ユニコーン':'Unicorns','日本のスタートアップ':'Japanese startups','世界の企業':'World companies','全企業リスト':'All companies','VC・投資家':'VCs & investors','ニュース':'News','お金の流れ':'Money flows','人材の移籍':'Talent moves','幹部の年表':'Executive timeline','マスク関連の共通点':'Musk connections','人材の流れ':'Talent flow','装いとブランド':'Style & brands','調査の新着':'New findings','確かさの一覧':'Confidence overview','AIの新着解説':'New AI releases','インタビュー集':'Interviews','おもしろ':'Fun facts',
'見る・調べる':'Explore','企業の一覧':'Company lists','お金と人の動き':'Money & people','調査・解説':'Research & guides','その他':'More',
'☆ お気に入りに追加':'☆ Add to favorites','リンクをコピー':'Copy link','相関図の部屋':'Maps','表示の形':'Layout','相関図(つながり)':'Network','ピラミッド型':'Pyramid','← 戻る':'← Back','再生':'Play',
'主要AI企業':'Major AI companies','新興・関連企業':'Emerging & related','プロダクト・SaaS企業':'Product & SaaS','モビリティ・デリバリー':'Mobility & delivery','半導体':'Semiconductors','電力・データセンター':'Power & data centers','中国のAI企業':'Chinese AI companies','日本の企業':'Japanese companies','注目スタートアップ':'Featured startups','世界のスタートアップ':'World startups','世界のユニコーン一覧':'Unicorn list','上場申請・IPO(SEC EDGAR)':'IPO filings (SEC EDGAR)','資金調達ニュース(日本・世界)':'Funding news (Japan & world)','米国 時価総額上位200社':'US top 200 by market cap','日本 企業価値ランキング':'Japan valuation ranking',
'ソフトバンクグループ':'SoftBank Group','楽天グループ':'Rakuten Group','LINEヤフー':'LY Corp','メルカリ':'Mercari','ブースト':'Boost','出前館':'Demae-can','東京エレクトロン':'Tokyo Electron','アドバンテスト':'Advantest','JASM(熊本)':'JASM (Kumamoto)','SMIC(中芯国際)':'SMIC',
/* 相関図ページ */
'広げる':'Show more','在籍・現役':'Current','退職済み':'Left','出資者':'Investors','関連企業':'Related companies','出身元・退職後の行き先':'Origin / next move','出資':'Investment','対立':'Conflict','取引(クラウド・GPU契約)':'Deals (cloud / GPU)','AIを使う(導入)':'Uses the AI (adoption)',
'公式':'Official','開示':'Filing','本人':'Self','報道':'Press','推定':'Estimate','確かさ':'Confidence','すべての線':'All lines','報道・本人の発言・推定の線を薄く':'Fade press / self / estimate lines','公式・開示の線だけ':'Official & filing lines only',
'家族・パートナー':'Family & partners','友人':'Friends','師・教え子':'Mentors & students','仕事仲間':'Colleagues','対立・競合':'Conflict & rivals','学校・所属':'School & affiliation',
'最近の変化':'Recent changes','この図の線の確かさ':'Confidence of lines in this map','公式サイト(HP) ↗':'Official site ↗','一次情報で確かめる':'Check primary sources','最近のニュース(Yahoo!ニュース・日経・ロイターなど)':'Recent news (Yahoo! News, Nikkei, Reuters, etc.)',
'中心の人物':'Central person','経歴':'Career','つながり':'Connections','行き先':'Next move','写真のクレジット':'Photo credits','写真のクレジット一覧':'Photo credits','閉じる ×':'Close ×','閉じる':'Close','送る':'Send','消す':'Clear','前へ':'Previous','次へ':'Next',
'人':'people','出資者など':'investors etc.','会社・組織':'companies / orgs','つながりの線':'lines','公式・開示で確認':'official / filing-verified','この図は毎朝更新・最終確認':'Updated every morning · last checked',
'公式・開示・本人・報道・推定':'Official · Filing · Self · Press · Estimate',
/* ホーム */
'企業と人の相関図 ― 出典つきの台帳':'Company & people network — a ledger with sources','AI企業・半導体企業の':'The links of AI & semiconductor companies:','人・出資・取引・移籍':'people, investment, deals, moves','のつながりを、出典つきで。':'— with sources.',
'会社や人を選ぶと、だれが・どこに・いくら出資したか、どこからどこへ移ったかが、線でつながって見えます。':'Pick a company or a person to see, as connected lines, who invested how much in what, and who moved from where to where.',
'会社・人を探す':'Find a company or person','今日の3人':"Today's 3 people",'押すと検索':'Tap to search','写真は例です':'Sample photos','日替わりの3人です。線は飾りで、人物どうしの関係を示すものではありません。':'Three people, changing daily. The lines are decoration and do not show relationships between them.',
'点を押すたびに、出典が出ます。うわさ話は入れません。':'Every point you tap shows its source. No rumors.','線は、出資・取引・移籍・つながりの種類ごとに色が分かれています。':'Line colors show the type: investment, deals, moves, connections.','移籍マップで、人が移った先と出身元を一覧できます。':'The moves map lists where people moved to and from.','出資・取引・役員の兼任を、出典つきで見られます。':'See investments, deals and board overlaps, with sources.',
'社の相関図':' company maps','10万超':'100,000+','名の人物':' people','5種類':'5 kinds','の確かさの印':' of confidence marks',
'はじめての方へ(30秒でわかる使い方)':'New here? (a 30-second guide)','上の検索欄に、会社名か人名を入れる(カタカナ・英語どちらでも)。出てきた候補を選ぶと相関図が開きます。':'Type a company or person name in the search box above (Japanese or English). Pick a result to open its map.','図の点(人・会社)を押すと、説明と出典のリンクが出ます。線はつながりの種類(出資・在籍・取引など)です。':'Tap a point (person or company) to see its description and source links. Lines show the type of connection (investment, employment, deals, etc.).','数字や線には「確かさ」の印(公式・開示・本人・報道・推定)が付いています。報道だけのものは、確かめ直し中です。':'Numbers and lines carry a confidence mark (official, filing, self, press, estimate). Press-only items are being re-verified.','まず試すなら(押すとそのページが開きます)':'Try these first','2社の共通のつながりを見る':'See what two companies share','幹部の入れ替わり年表':'Executive turnover timeline','企業の相関図の例を開く':'Open an example company map','人材の流れランキング':'Talent flow ranking',
'見ている画面のアドレスは、そのまま人に送れます(「リンクをコピー」)。気に入った画面は「☆ お気に入りに追加」で、このホームに並びます。':'You can share the address of the screen you are viewing ("Copy link"). Screens you like appear on this home page with "☆ Add to favorites".','お気に入り':'Favorites','すべて開く':'Open all','すべて閉じる':'Close all',
'注目ニュース':'Featured news','人物の写真つき':'with portraits','すべて':'All','AIモデル':'AI models','お金':'Money','日本':'Japan',
'人物の写真は、Wikimedia Commonsの自由なライセンスのものだけ使っています(撮影者とライセンスを各カードに表示)。記事とは別の写真で、その記事の写真ではありません。':'Portraits come only from freely licensed images on Wikimedia Commons (photographer and license shown on each card). They are not photos from the articles.',
'社長・経営陣・出資者のつながりを、線でたどる':'Follow the links among executives and investors','2社の共通のつながり':'Common ground of two companies','営業先との接点探しに':'Find a way in to a prospect','AI人材の移籍マップ':'AI talent moves map','だれがどこへ移ったか':'Who moved where','AIマネーの循環':'AI money circulation','お金の流れを図で':'Money flows as a diagram','入社・退社を時系列で':'Hires and exits over time','だれがどこに出資したか':'Who invested in what',
'時価総額ランキング':'Market-cap ranking','米国200社と日本188社':'200 US and 188 Japanese companies','スタートアップ':'Startups','ユニコーン644社の一覧と、上場申請':'644 unicorns and IPO filings','日本の企業価値':'Japanese valuations','上場企業と未上場ユニコーン':'Listed companies and unlisted unicorns','ニュースから関係を見る':'Relations from the news','提携・買収・出資を、記事から相関図に':'Partnerships, acquisitions and investments, from articles','資金調達ニュース':'Funding news','日本と世界の調達・ユニコーン候補':'Raises in Japan and worldwide, unicorn candidates','おもしろ情報':'Fun facts',
'最近のニュース':'Recent news','ニュースをすべて見る ▸':'See all news ▸','AIに聞く':'Ask AI','AIに質問(いま開いているページについて)':'Ask AI (about the page you are viewing)',
'人・企業を検索':'Search people & companies','人物の写真つきの記事が先頭':'Articles with portraits come first','OpenAIが買収・子会社化した会社(24社)を見る ▸':'See companies acquired by OpenAI (24) ▸','会社A':'Company A','会社B':'Company B','比べる':'Compare','2社のあいだ':'Between the two','直接の関係の線':'Direct lines','共通の人物':'Shared people','共通の出資者・株主':'Shared investors & shareholders','共通の取引先・使うAI':'Shared partners & AI used','2社のあいだを移った人':'People who moved between the two','共通のつながりをくわしく見る':'See common ground in detail','営業資料(1枚)を作る':'Create a one-page sales brief','比較表をCSVで保存':'Save comparison as CSV','並べて比べる':'Side-by-side comparison','出典:':'Source:','計算資源の取引(2026年11月13日時点)':'Compute deals (as of 2026/11/13)','調査で見つかったつながり(37件)':'Connections found by research (37)','人・企業を検索(例: 孫正義 / Apple)':'Search people & companies (e.g. Altman / Apple)','ホームへ':'to Home','メインメニュー':'Main menu','ページを選ぶ':'Choose a page','会社を選ぶ':'Choose a company','表示の形を選ぶ':'Choose a layout','年':'Year','確かさで線を絞り込む':'Filter lines by confidence','人物を線でつなぐ図':'Network of people','閉じる ':'Close','主な入口':'Main entries','ニュースの絞り込み':'News filter',
/* 人物ページ */
'中心の人物 ':'Central person','周りの人をクリックすると、その人との関係を表示します。':'Click a person around the center to see how they are related.','この図のつながりの数':'Number of connections in this map',
/* 共有・メモ */
'読み込み中…(数MBのデータを読み込んでいます)':'Loading… (a few MB of data)','見つかりませんでした(英語の名前や、短い名前でもう一度お試しください)':'Not found (try an English or shorter name)',
'点を押すと、その人の経歴と出典が出ます。':'Tap a point to see the person’s career and sources.','線の色は関係の種類を表します。金色は取引です。':'Line colors show the type of relation. Gold lines are deals.','点はドラッグで動かせます。':'Points can be dragged.','出資の線は、出資する側と出資を受ける側をつなぎます。':'An investment line joins the investor and the investee.'

/* 追加: ホームの各項目の説明 */
,'企業と人のつながり':'Company & people network',
'創業者、経営陣、取締役、投資家のつながりを年ごとに見られます。スライダーを動かすか、再生を押してください。人物をクリックすると詳細を表示し、ダブルクリックするとその人の人物相関図(家族・友人・師・仕事仲間など)へ移ります。ドラッグで動かせます。上の「表示の形」で、つながりを線で結んだ相関図と、ピラミッド型(創業者・トップを上に、経営陣、退職者、出資者、関連組織と段に分けた図)を切り替えられます。':'See the links among founders, executives, directors and investors year by year. Move the slider or press Play. Click a person for details; double-click to open that person’s own map (family, friends, mentors, colleagues). Drag points to move them. Use “Layout” above to switch between the network and a pyramid (founders and top at the top, then executives, leavers, investors and related organizations).',
'会社の図や人物のページで「☆ お気に入りに追加」を押すと、ここに並びます(このブラウザの中だけに保存)。':'Press “☆ Add to favorites” on a company or person page and it will appear here (saved only in this browser).',
'1923社。社長・経営陣・出資者のつながり':'1,923 companies. Links among executives and investors',
'2社を選ぶと、共通の出資者・人物・取引先と最短ルート。営業先との接点探しに':'Pick two companies to see shared investors, people, partners and the shortest route — to find a way in to a prospect',
'2社を並べて、つながりの数・出資・主な人・最近の動きを比べる。CSV保存つき':'Side by side: number of links, investors, key people and recent moves. CSV export included',
'どの企業が、どの企業に出資しているか。会社を選ぶと、出資者と出資先が並ぶ':'Which company invests in which. Pick a company to list its investors and investees',
'6,376社(Y Combinator出身)':'6,376 companies (Y Combinator alumni)','747社(東証グロース上場と未上場)':'747 companies (TSE Growth-listed and unlisted)',
'世界の企業・大企業の子会社と買収先・日本人が海外で創業した企業':'World companies, subsidiaries and acquisitions of large firms, and companies founded abroad by Japanese founders',
'米国・東証の上場企業と、Wikipediaに記事のある世界の会社(検索できます)':'US and Tokyo-listed companies plus world companies with a Wikipedia article (searchable)',
'285のVCと、その投資先':'285 VCs and their portfolios',
'出資と支払いが、AI企業のあいだをどう回っているか':'How investment and payments circulate among AI companies',
'研究者や幹部が、どの会社からどの会社へ移ったかを年ごとに':'Which company researchers and executives moved from and to, year by year',
'OpenAI・Anthropic・xAI・Google DeepMindの経営陣の入社・退社を、時系列で。出典つき':'Hires and exits of the leadership at OpenAI, Anthropic, xAI and Google DeepMind, over time, with sources',
'SpaceXの取締役が、Tesla・Neuralink・Boring・xAI・PayPalとどうつながるか。上場書類で確かめた分だけ':'How SpaceX directors connect to Tesla, Neuralink, Boring, xAI and PayPal — only what listing filings confirm',
'会社ごとの人の流入・流出ランキング、2社のあいだの移籍、主要AI企業の入退社比較':'Inflow/outflow ranking of people by company, moves between two companies, and hires vs. exits of major AI firms',
'起業家の装いを参考の目安で採点し、関係のあるブランドを出典つきで(見本版)':'Founders’ outfits scored as a rough guide, with related brands and sources (sample)',
'524件。毎朝の調査で見つけた移籍・出資・ファンドの候補':'524 items: moves, investments and funds found by the daily research',
'各社の数字のうち、公式発表・開示書類で確かめた割合':'Share of each company’s figures confirmed by official announcements or filings',
'英語で流れるAI会社の新モデル・新機能を、日本語訳・解説・試し方つきで(別ページで開く)':'New models and features from AI companies, announced in English, with Japanese translation, explanation and how to try them (opens a separate page)',
'相関図にいる人が本人として話した長尺インタビュー・講演・ポッドキャストを、人物ごとに出典リンクで(試作版)':'Long interviews, talks and podcasts in which people on the map speak for themselves, with source links per person (prototype)',
'起業家の愛用品・愛読書・社名の由来・朝の習慣・失敗談と名言。どうでもよさそうで刺さる話を、出典つきで':'Founders’ favorite gear, books, name origins, morning habits, failures and quotes — small stories that stick, with sources',
'いま画面に出ている人物・会社・表の内容と、サイト全体(買収・子会社、世界の企業、VCの投資先)から質問の語に合う記録をもとに答えます。最近のニュースは、毎日集めているYahoo!ニュースや日経・ロイターなどの見出しを根拠にします。':'Answers are based on the people, companies and tables on screen and on matching records from the whole site (acquisitions, world companies, VC portfolios). Recent news uses the headlines collected daily from Yahoo! News, Nikkei, Reuters and others.',
'気になることを質問(Enterで送信・Shift+Enterで改行)':'Ask a question (Enter to send, Shift+Enter for a new line)',
'営業先との接点探しに。例はトヨタ自動車とソフトバンクグループ':'To find a way in to a prospect. Example: Toyota and SoftBank Group','出資者・経営陣・取引先が線でつながる。点を押すと説明と出典':'Investors, executives and partners joined by lines. Tap a point for a description and source','OpenAI・Anthropicなどの経営陣の入社・退社を時系列で':'Hires and exits of OpenAI, Anthropic and other leaders over time','どの会社へ人が流れているか。2社のあいだの移籍も':'Which companies people flow to, including moves between two companies','公式発表・開示書類で確かめた割合を会社ごとに':'Share verified by official announcements and filings, per company',
'いま見ているURL':'Current URL','いま見ている画面のURLをコピーして、そのまま人に送れます':'Copy the URL of the current screen to share it','気になることを質問':'Ask a question',
'ニュース記事より先に、会社の公式発表や法定の開示書類(SEC・EDINET)で確かめるのがおすすめです。':'Before relying on news articles, we recommend checking the company’s official announcements and statutory filings (SEC, EDINET).',
'点線の輪は共同創業者です。人物か会社をクリックすると、つながりの強調と、経歴・SNS・Wikipediaへのリンクを表示します。もう一度クリックすると解除します。':'A dotted ring marks a co-founder. Click a person or company to highlight its links and see career, social and Wikipedia links. Click again to clear.',
'金色の線が取引です。金額は契約の上限や報道ベースの数字を含みます。出典:':'Gold lines are deals. Amounts include contract caps and press-based figures. Sources:',
'この図に載せた範囲の人数':'People covered in this map','在籍中':'current','最近の変化 ':'Recent changes',
'確かな版を作る(公式・開示の数字だけの資料) ▸':'Create a verified edition (official & filing figures only) ▸',
'周りの人をクリックすると、その人との関係を表示します。':'Click a person around the center to see how they are related.',
'を共同創業':' co-founded','へ移籍':' (moved to)','を設立':' (founded)'
};
var RX=[
 [/^広げる\(あと(\d+)件\)$/,function(m){return 'Show more ('+m[1]+' left)'}],
 [/^(\d[\d,]*)社の相関図を見られます。$/,function(m){return 'Browse '+m[1]+' company maps.'}],
 [/^最終確認: (\S+)\(毎日 朝に自動で更新\)$/,function(m){return 'Last checked: '+m[1]+' (updated automatically every morning)'}],
 [/^写真: (.+)$/,function(m){return 'Photo: '+m[1]}],
 [/^この図は毎朝更新・最終確認 (\S+)$/,function(m){return 'Updated every morning · last checked '+m[1]}],
 [/^(.+) 相関図( .*)?$/,function(m){return m[1]+' map'+(m[2]||'')}],
 [/^(.+)の人物相関図$/,function(m){return m[1]+' — people map'}],
 [/^押すと「(.+)」を検索します$/,function(m){return 'Search “'+m[1]+'”'}],
 [/^(\d+)人$/,function(m){return m[1]+' people'}],
 [/^(\d+)社$/,function(m){return m[1]+' companies'}],
 [/^このページのデータの時点: (.+)$/,function(m){return 'Data as of: '+m[1]}],
 [/^人・企業を検索\(人物 ([\d,]+)名\)\s+例: 孫正義 \/ Altman \/ Apple\s+「\/」キーで移動$/,function(m){return 'Search people & companies ('+m[1]+' people) e.g. Altman / Apple — press “/” to jump'}],
 [/^公式で確認 (\d+)\/(\d+)人\((\d+)%\) ・ (.*)$/,function(m){return 'Official source '+m[1]+'/'+m[2]+' people ('+m[3]+'%) · '+(tr0(m[4])||m[4])}],
 [/^公式で確認: .*。出典:$/,function(){return 'Confirmed by an official source. Source:'}],
 [/^\((\d{4}\/\d+\/\d+)確認\)$/,function(m){return '(checked '+m[1]+')'}],
 [/^双方の記録が一致 (\d+)\/(\d+)人\((\d+)%\) ・ (.*)$/,function(m){return 'Mutual records '+m[1]+'/'+m[2]+' people ('+m[3]+'%) · '+(tr0(m[4])||m[4])}],
 [/^線の濃さ: 濃い=双方の記録が一致 \/ 薄い=片方のみ\(出典の確認ではありません\)$/,function(){return 'Line weight: dark = recorded on both sides, light = one side only (not a source check)'}],
 [/^確かめられる出典: (.*)$/,function(m){return 'Sources: '+m[1].replace(/経歴(\d+)件/,'$1 career items').replace(/出典リンク(\d+)件/,'$1 source links').replace('本人のX','own X account').replace(/ ・ /g,' · ')}],
 [/^記録の一致: 双方の記録にあります\(出典の確認ではありません\)$/,function(){return 'Record match: present on both sides (not a source check)'}],
 [/^記録の一致: 片方の記録のみです\(出典は未確認\)$/,function(){return 'Record match: one side only (source not verified)'}]
];
var REV=null;
function nameEn(t){/* 人物名(カタカナ)→ 英語名。人物データ(IDX.jp)の対応から引く */
  if(REV===null){REV={};try{if(typeof IDX!=='undefined'&&IDX.jp)Object.keys(IDX.jp).forEach(function(k){var j=IDX.jp[k];if(j&&!REV[j])REV[j]=k})}catch(e){}}
  return REV[t]||null}
var MORE=(window.I18N_MORE&&window.I18N_MORE[LANG])||null;
function tr0(s){
  var t=s.replace(/\s+/g,' ').trim();if(!t)return null;
  if(Object.prototype.hasOwnProperty.call(D,t))return D[t];
  for(var i=0;i<RX.length;i++){var m=RX[i][0].exec(t);if(m)return RX[i][1](m)}
  var nm=nameEn(t);if(nm)return nm;
  return null;
}
function tr(s){var r=tr0(s);
  if(r!=null&&MORE){var pm=/^Search people & companies \(([\d,]+) people\) e\.g\./.exec(r);if(pm&&MORE['Search people & companies'])return MORE['Search people & companies']+' ('+pm[1]+') '+({zh:'例:',ko:'예:',es:'ej.:',fr:'ex. :',de:'z. B.'}[LANG]||'e.g.')+' Altman / Apple'}
  if(r!=null&&MORE&&Object.prototype.hasOwnProperty.call(MORE,r))return MORE[r];return r}
window.i18nTr=tr;
var ATTRS=['placeholder','aria-label','title','label','alt'];
function doText(n){var v=n.nodeValue;if(!v||n.__en===v||!/[぀-ヿ㐀-鿿]/.test(v))return;var r=tr(v);if(r!=null){var lead=(v.match(/^\s*/)||[''])[0],trail=(v.match(/\s*$/)||[''])[0];n.__ja=v;n.__en=lead+r+trail;n.nodeValue=n.__en}}
function doEl(e){if(!e.getAttribute)return;ATTRS.forEach(function(a){var v=e.getAttribute(a);if(v&&/[぀-ヿ㐀-鿿]/.test(v)){var r=tr(v);if(r!=null)e.setAttribute(a,r)}})}
function walk(root){
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1)return;
  var tag=root.tagName;if(tag==='SCRIPT'||tag==='STYLE')return;
  doEl(root);
  var w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:function(x){return x.nodeType===1&&(x.tagName==='SCRIPT'||x.tagName==='STYLE'||x.tagName==='NOSCRIPT')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}}),n;
  while(n=w.nextNode()){if(n.nodeType===3)doText(n);else doEl(n)}
}
var pending=false,queue=[];
function flush(){pending=false;var q=queue;queue=[];q.forEach(function(n){if(n.isConnected!==false)walk(n)});fixTitle()}
function fixTitle(){var t=document.title;if(/[぀-ヿ㐀-鿿]/.test(t)){var r=tr(t);if(r==null&&/｜/.test(t)){r=t.split('｜').map(function(x){return tr(x)||x}).join(' | ')}if(r!=null&&r!==t)document.title=r}}
function start(){
  walk(document.body);fixTitle();
  new MutationObserver(function(ms){ms.forEach(function(m){
    if(m.type==='characterData'){if(m.target.__en!==m.target.nodeValue)queue.push(m.target)}
    else if(m.type==='attributes')queue.push(m.target);
    else m.addedNodes.forEach(function(n){queue.push(n)})});
    if(!pending){pending=true;requestAnimationFrame(flush)}
  }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  var T=document.querySelector('title');if(T)new MutationObserver(fixTitle).observe(T,{childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
