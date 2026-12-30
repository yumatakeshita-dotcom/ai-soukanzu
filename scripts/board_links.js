// 会社をまたぐ「取締役の兼任」を、会社どうしの線(取締役が共通)として index.html に書く。2026/11/29追加
// 使い方: node scripts/board_links.js          → 結果の一覧だけ表示(何も書かない)
//         node scripts/board_links.js --apply  → index.html の /*BOARD_START*/〜/*BOARD_END*/ の間に書く(足すだけ。何度動かしても同じ)
// 日本の会社: 各社の図にある「有価証券報告書の役員の状況」の人物のうち、2社以上で取締役として載っている人を自動で拾う。
//   元・前・名誉・相談役・顧問・監査役のみ・未確認の役職は外す。名前が同じで3文字以上のものだけ(同姓同名の取り違えを減らす)
// 海外の会社: MANUAL に、出典のページで確かめたものだけ手で足す(自動では拾わない)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const HTML=path.join(__dirname,'..','site','index.html');
const APPLY=process.argv.includes('--apply');

// 海外(確かめた日 2026/11/29)。[会社A, 会社B, 人名(日本語), 英語名, Aでの役職, Bでの役職, 出典キー, 出典の中身]
const MANUAL=[
 ['msft','us_WFC','チャールズ・シャーフ','Charles Scharf','Microsoft 取締役(2014年〜)','Wells Fargo 会長兼CEO(取締役会の議長)','bd_msft26',
  ['Microsoft 2026年 委任状説明書(DEF 14A、2026/10/21提出)','https://www.sec.gov/Archives/edgar/data/789019/000119312526427849/d61756ddef14a1.pdf','f']],
 ['us_AMZN','us_GLW','ウェンデル・ウィークス','Wendell Weeks','Amazon 取締役(2016年〜)','Corning 会長兼CEO(取締役会の議長)','bd_amzn',
  ['Amazon 投資家向けサイト 取締役の紹介(ウェンデル・ウィークス)','https://ir.aboutamazon.com/officers-and-directors/person-details/default.aspx?ItemId=23163ac5-9ede-4917-ad81-8c152448be62','o']],
 ['figma','us_NOW','ビル・マクダーモット','Bill McDermott','Figma 取締役(2025年6月〜)','ServiceNow 会長兼CEO(取締役会の議長)','bd_figma',
  ['Figma 投資家向けサイト 取締役会(ビル・マクダーモット)','http://investor.figma.com/governance/board-of-directors/default.aspx','o']],
 ['msft','stripe','ジョン・コリソン','John Collison','Microsoft 取締役(2026年12月の株主総会で選任、賛成99.70%)','Stripe 社長・共同創業者・取締役','bd_msft26_agm',
  ['Microsoft 8-K 株主総会の結果(項目5.07、2026/12/9提出)','https://www.sec.gov/Archives/edgar/data/789019/000119312526492053/d189247d8k.htm','f']],
 // ---- 2026/12/7 追加: 時価総額12位以降も含む米国の会社。人物の他社の役職は、各社の委任状説明書(SEC DEF 14A)・目論見書の本文で確認したもの。
 // 末尾の文は確かめた範囲(片方の会社の書類だけのものは、その旨を書く)。
 ['inventec','quanta','リン・ワンワン','Lin Wan-Wan','Inventec 独立取締役(2026年の議事録の現任の取締役の欄)','Quanta Computer 独立取締役','iv_agm26',null,'Inventecの議事録とQuantaの公式サイト(2025/6/13〜独立取締役、林琬琬)で、経歴が同じ。議事録は英語表記のみで、同じ人とは名前と経歴の一致で判断'],
 ...[
  ['meta','doordash','トニー・シュー','Tony Xu','Meta 取締役(2022年〜)','DoorDash 会長(2020年〜)兼CEO','meta_proxy_dir','Metaの招集通知(2026/4/16)に記載。DoorDash側の書類は未確認'],
  ['us_TSLA','us_SPCX','アイラ・エーレンプレイス','Ira Ehrenpreis','Tesla 取締役(2007年〜)','SpaceX 社外取締役(2026年2月〜)','tsla_proxy,spcx_424b4','Teslaの委任状(2026/10/19)とSpaceXの目論見書(2026/6/12)の両方に記載'],
  ['us_JPM','us_BRK','スティーブン・バーク','Stephen Burke','JPMorgan Chase 筆頭社外取締役(2004年〜)','Berkshire Hathaway 取締役(2009年〜)','jpm_proxy,brk_proxy','JPMorganの委任状(2026/4/6)とBerkshireの委任状(2026/3/13)の両方に記載'],
  ['us_JPM','us_AAPL','アレックス・ゴルスキー','Alex Gorsky','JPMorgan Chase 社外取締役(2022年〜)','Apple 社外取締役(2021年〜)','jpm_proxy,aapl_proxy','JPMorganの委任状(2026/4/6)とAppleの委任状(2026/1/8)の両方に記載'],
  ['us_JPM','us_IBM','アレックス・ゴルスキー','Alex Gorsky','JPMorgan Chase 社外取締役(2022年〜)','IBM 取締役(2014年〜)','jpm_proxy,ibm_proxy','JPMorganの委任状(2026/4/6)に記載。IBMの委任状(2026/3/10)でも確認'],
  ['us_AAPL','us_IBM','アレックス・ゴルスキー','Alex Gorsky','Apple 社外取締役(2021年〜)','IBM 取締役(2014年〜)','aapl_proxy,jpm_proxy,ibm_proxy','Appleの委任状(2026/1/8)とJPMorganの委任状(2026/4/6)に記載。IBMの委任状(2026/3/10)でも確認'],
  ['us_JPM','us_JNJ','マーク・ワインバーガー','Mark Weinberger','JPMorgan Chase 社外取締役(2024年〜)','Johnson & Johnson 社外取締役(2019年〜)','jpm_proxy,jnj_proxy','JPMorganの委任状(2026/4/6)とJ&Jの委任状(2026/3/11)の両方に記載'],
  ['us_JPM','us_GD','フィービー・ノバコビッチ','Phebe Novakovic','JPMorgan Chase 社外取締役(2020年〜)','General Dynamics 会長兼CEO(2013年〜)','jpm_proxy,gd_proxy','JPMorganの委任状(2026/4/6)に記載。General Dynamicsの委任状(2026/3/27)でも確認'],
  ['us_WMT','us_PEP','セサル・コンデ','Cesar Conde','Walmart 社外取締役(2019年〜)','PepsiCo 取締役(2016年〜)','wmt_proxy,pep_proxy','Walmartの委任状(2026/4/23)に記載。PepsiCoの委任状(2026/3/27)でも確認'],
  ['us_WMT','us_CVX','トム・ホートン','Thomas Horton','Walmart 社外取締役(2014年〜)','Chevron 取締役(2026年1月〜)','wmt_proxy,bd_cvx','Walmartの委任状(2026/4/23)とChevronの委任状(2026年。2026/1/27に取締役に選任と記載)の両方に記載'],
  ['us_WMT','us_T','マリッサ・メイヤー','Marissa Mayer','Walmart 社外取締役(2012年〜)','AT&T 取締役(2024年〜)','wmt_proxy,bd_hilton','Walmartの委任状(2026/4/23)とHiltonの取締役紹介(AT&T 2024年〜と記載)に記載'],
  ['us_WMT','us_HLT','マリッサ・メイヤー','Marissa Mayer','Walmart 社外取締役(2012年〜)','Hilton 取締役(2025年5月〜)','wmt_proxy,bd_hilton','Walmartの委任状(2026/4/23)とHiltonの公式の取締役紹介の両方に記載'],
  ['us_WMT','us_SBUX','マリッサ・メイヤー','Marissa Mayer','Walmart 社外取締役(2012年〜)','Starbucks 取締役(2025年6月〜)','wmt_proxy,bd_sbux','Walmartの委任状(2026/4/23)とStarbucksの公式発表(2025/6)の両方に記載'],
  ['us_WMT','us_SPOT','シシル・メロートラ','Shishir Mehrotra','Walmart 社外取締役(2026年1月〜)','Spotify 取締役(2017年〜)','wmt_proxy','Walmartの委任状(2026/4/23)に記載。Spotify側の書類は未確認'],
  ['us_WMT','us_SPGI','ボブ・モリッツ','Bob Moritz','Walmart 社外取締役(2024年〜)','S&P Global 取締役(2026年2月〜)','wmt_proxy,spgi_proxy','Walmartの委任状(2026/4/23)に記載。S&P Globalの委任状(2026/3/31)でも確認'],
  ['us_BRK','us_COST','スーザン・デッカー','Susan Decker','Berkshire Hathaway 取締役(2007年〜)','Costco 取締役','brk_proxy,cost_proxy','Berkshireの委任状(2026/3/13)に記載。Costcoの委任状(2025/12/4)でも確認'],
  ['us_BRK','us_KO','クリストファー・デイビス','Christopher Davis','Berkshire Hathaway 取締役(2021年〜)','Coca-Cola 取締役','brk_proxy,ko_proxy','Berkshireの委任状(2026/3/13)に記載。Coca-Colaの委任状(2026/3/16)でも確認'],
  ['us_BRK','vc_airbnb','ケネス・チェノールト','Kenneth Chenault','Berkshire Hathaway 取締役(2020年〜)','Airbnb 取締役','brk_proxy,abnb_proxy','Berkshireの委任状(2026/3/13)に記載。Airbnbの委任状(2026/4/24)でも確認'],
  ['us_TSLA','vc_airbnb','ジョー・ゲビア','Joe Gebbia','Tesla 取締役(2022年〜)','Airbnb 共同創業者・取締役(2009年〜)','tsla_proxy,abnb_proxy','Teslaの委任状(2026/10/19)に記載。Airbnbの委任状(2026/4/24)でも確認'],
  ['us_AMD','us_LRCX','アビ・タルワルカー','Abhi Talwalkar','AMD 社外取締役(2017年〜)','Lam Research 会長(2019年〜)','amd_proxy,lrcx_proxy','AMDの委任状(2026/3/27)に記載。Lam Researchの委任状(2026/9/24)でも確認'],
  ['us_AMD','jp_6758','ノラ・デンゼル','Nora Denzel','AMD 筆頭社外取締役','ソニーグループ 取締役(2025年6月〜)','amd_proxy','AMDの委任状(2026/3/27)に記載。ソニー側の書類は未確認'],
  ['us_AMD','us_GS','KC・マクルーア','KC McClure','AMD 社外取締役(2026年1月〜)','Goldman Sachs 取締役','amd_proxy,gs_proxy','AMDの委任状(2026/3/27)に記載。Goldman Sachsの委任状(2026/3/20)でも確認'],
  ['us_MU','us_EOG','リン・ダグル','Lynn Dugle','Micron 筆頭社外取締役(2020年〜)','EOG Resources 取締役','mu_proxy,eog_proxy','Micronの委任状(2026/11/24)に記載。EOGの委任状(2026/3/27)でも確認'],
  ['us_MU','us_ADP','ロバート・スワン','Robert Swan','Micron 社外取締役(2024年〜)','ADP 取締役','mu_proxy,adp_proxy','Micronの委任状(2026/11/24)に記載。ADPの委任状(2026/9/24)でも確認'],
  ['us_V','msft','テリ・リスト','Teri List','Visa 社外取締役(2022年〜)','Microsoft 取締役(2014年〜)','v_proxy,msft_proxy','Visaの委任状(2025/12/8)とMicrosoftの委任状(2026/10/21)の両方に記載'],
  ['us_V','us_DHR','テリ・リスト','Teri List','Visa 社外取締役(2022年〜)','Danaher 取締役','v_proxy,dhr_proxy','Visaの委任状(2025/12/8)に記載。Danaherの委任状(2026/3/25)でも確認'],
  ['us_V','us_CRM','メイナード・ウェッブ','Maynard Webb','Visa 社外取締役(2014年〜)','Salesforce 取締役','v_proxy,crm_proxy','Visaの委任状(2025/12/8)に記載。Salesforceの委任状(2026/4/16)ではWebb氏は再選に立候補しない(退任)と記載'],
  ['us_XOM','us_AXP','マイケル・アンジェラキス','Michael Angelakis','ExxonMobil 社外取締役(2021年〜)','American Express 取締役','xom_proxy,axp_proxy','Exxonの委任状(2026/4/8)に記載。American Expressの委任状(2026/3/25)でも確認'],
  ['us_XOM','us_BAM','アンジェラ・ブラリー','Angela Braly','ExxonMobil 社外取締役(2016年〜)','Brookfield Asset Management 取締役(2025年3月〜)','xom_proxy','Exxonの委任状(2026/4/8)に記載。Brookfield側の書類は未確認'],
  ['us_XOM','us_AMGN','グレゴリー・ガーランド','Gregory Garland','ExxonMobil 社外取締役(2025年11月〜)','Amgen 取締役(2013年〜)','xom_proxy,amgn_proxy','Exxonの委任状(2026/4/8)に記載。Amgenの委任状(2026/4/7)でも確認'],
  ['us_XOM','us_CSCO','ジョン・D・ハリス2世','John Harris II','ExxonMobil 社外取締役(2023年〜)','Cisco 取締役','xom_proxy,csco_proxy','Exxonの委任状(2026/4/8)に記載。Ciscoの委任状(2026/10/29)でも確認'],
  ['us_XOM','us_AMAT','アレクサンダー・カースナー','Alexander Karsner','ExxonMobil 社外取締役(2021年〜)','Applied Materials 取締役(2008年〜)','xom_proxy,amat_proxy','Exxonの委任状(2026/4/8)に記載。Applied Materialsの委任状(2026/1/28)でも確認'],
  ['us_JNJ','us_CVX','マリリン・ヒューソン','Marillyn Hewson','Johnson & Johnson 筆頭社外取締役(2019年〜)','Chevron 取締役(2021年〜)','jnj_proxy,bd_cvx','J&Jの委任状(2026/3/11)に記載。Chevronの2026年5月の株主総会の結果(8-K、SEC)にも候補として載る(出典はChevronの2026年の委任状)'],
  ['us_LLY','us_MA','ガブリエル・サルツバーガー','Gabrielle Sulzberger','Eli Lilly 社外取締役(2021年〜)','Mastercard 社外取締役(2018年〜)','lly_proxy,ma_proxy','Lillyの委任状(2026/3/20)とMastercardの委任状(2026/4/27)の両方に記載'],
  ['us_LLY','us_PG','ジョン・モエラー','Jon Moeller','Eli Lilly 社外取締役(2024年〜)','Procter & Gamble 執行会長(2026年3月時点)','lly_proxy,pg_proxy','Lillyの委任状(2026/3/20)に記載。P&Gの委任状(2026/8/28)でも確認'],
  ['us_SPCX','st_neuralink','アントニオ・グラシアス','Antonio Gracias','SpaceX 社外取締役(2010年〜)','Neuralink 取締役(2026年5月〜)','spcx_424b4','SpaceXの目論見書(2026/6/12)に記載。Neuralink側の書類は未確認'],
  ['us_SPCX','st_boring','アントニオ・グラシアス','Antonio Gracias','SpaceX 社外取締役(2010年〜)','The Boring Company 取締役(2026年5月〜)','spcx_424b4','SpaceXの目論見書(2026/6/12)に記載。The Boring Company側の書類は未確認'],
  ['us_GOOGL','us_CRM','ロビン・ワシントン','Robin Washington','Alphabet 取締役','Salesforce 社長兼最高執行・財務責任者','goog_proxy,crm_proxy','Alphabetの委任状(2026/4/24)とSalesforceの委任状(2026/4/16)でも確認']
 ].map(a=>a.length===8?[a[0],a[1],a[2],a[3],a[4],a[5],a[6],null,a[7]]:a),
];

const EXTRA_DS={
 gd_proxy:['General Dynamics 委任状説明書 DEF 14A(SEC、2026/3/27)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/40533/000130817926000168/gd014595-def14a.htm','f'],
 spgi_proxy:['S&P Global 委任状説明書 DEF 14A(SEC、2026/3/31)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/64040/000110465926037380/tm261443-1_def14a.htm','f'],
 abnb_proxy:['Airbnb 委任状説明書 DEF 14A(SEC、2026/4/24)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/1559720/000119312526175062/d936646ddef14a.htm','f'],
 lrcx_proxy:['Lam Research 委任状説明書 DEF 14A(SEC、2026/9/24)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/707549/000070754926000047/lrcx-20260924.htm','f'],
 eog_proxy:['EOG Resources 委任状説明書 DEF 14A(SEC、2026/3/27)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/821189/000110465926036125/eog-20260520xdef14a.htm','f'],
 adp_proxy:['ADP 委任状説明書 DEF 14A(SEC、2026/9/24)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/8670/000130817926000409/adp015474-def14a.htm','f'],
 dhr_proxy:['Danaher 委任状説明書 DEF 14A(SEC、2026/3/25)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/313616/000031361626000101/dhr-20260325.htm','f'],
 axp_proxy:['American Express 委任状説明書 DEF 14A(SEC、2026/3/25)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/4962/000110465926034163/tm2519434-8_def14a.htm','f'],
 amat_proxy:['Applied Materials 委任状説明書 DEF 14A(SEC、2026/1/28)。取締役候補の略歴・就任年・他社の役職','https://www.sec.gov/Archives/edgar/data/6951/000119312526027307/d71992ddef14a.htm','f'],
 bd_hilton:['Hilton 投資家向けサイト 取締役会(マリッサ・メイヤー。AT&T・Starbucksの取締役も記載)','https://ir.hilton.com/governance/board-of-directors','o'],
 bd_sbux:['Starbucks 公式発表「Dambisa MoyoとMarissa Mayerを取締役に選任」(2025/6)','https://about.starbucks.com/press/2025/starbucks-elects-dambisa-moyo-and-marissa-mayer-to-its-board-of-directors/','o'],
 bd_cvx:['Chevron 2026年 委任状説明書(2026/1/27にThomas W. Hortonを取締役に選任と記載)','https://www.chevron.com/-/media/shared-media/documents/chevron-proxy-statement-2026.pdf','f']
};
const EXCLUDE=new Set(['jp_6448|'+'小池利和']);
const BADROLE=/元|前|名誉|相談役|顧問|親会社|未確認|外部サイト|Wikidata|情報サイト|参照|^―|注|-取締役/;
const clean=r=>String(r||'').replace(/^所有株式数[（(][^）)]*[）)]/,'');
const roleOf=r=>/代表取締役/.test(r)?'代表取締役':/取締役会議長/.test(r)?'取締役会議長':/取締役会長/.test(r)?'取締役会長':/社外取締役/.test(r)?'社外取締役':'取締役';
const nk=s=>String(s||'').normalize('NFKC').replace(/[＊*]/g,'').toLowerCase().replace(/[\s　.,・]/g,'');

(async()=>{
const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+HTML,{waitUntil:'load',timeout:180000});await p.waitForTimeout(3000);
const raw=await p.evaluate(()=>{const out=[];
 for(const c of Object.keys(DATA)){if(!COMPANIES[c])continue;let d;try{d=DATA[c]()}catch(e){continue}
  d.N.forEach(n=>{if(n.kind!=='p'||!n.role||!/取締役/.test(n.role)||n.id===d.center)return;
   if(n.to)return;
   out.push({c,cn:COMPANIES[c].name,name:n.name,en:(d.EN&&d.EN[n.id])||'',role:n.role,desc:n.desc||''})});}
 return out});
await b.close();

// 日本の会社: 有価証券報告書の「役員の状況」に基づく人物だけ
const jp=[];
for(const r of raw){
  if(!/有価証券報告書の「役員の状況」/.test(r.desc))continue;
  // 2025年以前の時点の役員表は、いまの兼任と言えないので使わない
  const ym=r.desc.match(/「役員の状況」\((\d{4})年/);if(ym&&+ym[1]<2026)continue;
  // 後から退任が分かったもの(出典: イビデン有価証券報告書 2026/6/18。小池利和さんはブラザー工業の取締役会長を2026/6/24に退任予定)
  if(EXCLUDE.has(r.c+'|'+nk(r.name)))continue;
  const role=clean(r.role);if(BADROLE.test(role))continue;
  const nm=String(r.name).replace(/[＊*]/g,'');if(nm.length<3)continue;
  jp.push({...r,nm,role2:roleOf(role),k:nk(nm)});
}
const by=new Map();jp.forEach(r=>{if(!by.has(r.k))by.set(r.k,new Map());const m=by.get(r.k);if(!m.has(r.c))m.set(r.c,r)});
const pairs=new Map();
for(const [k,m] of by){if(m.size<2)continue;const cs=[...m.keys()].sort();
  // 会社名が同じ(同じ会社が2つのキーで入っているだけ)なら飛ばす
  for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const A=m.get(cs[i]),B=m.get(cs[j]);if(nk(A.cn)===nk(B.cn))continue;
    const key=cs[i]+'|'+cs[j];if(!pairs.has(key))pairs.set(key,[]);pairs.get(key).push({nm:A.nm,a:A.role2,b:B.role2,an:A.cn,bn:B.cn})}}
const L=[];
for(const [key,v] of [...pairs].sort()){const [A,B]=key.split('|');v.sort((x,y)=>x.nm<y.nm?-1:1);
  const names=v.map(x=>x.nm);const label='取締役が共通('+(names.length<=2?names.join('・'):names[0]+'ほか'+(names.length-1)+'人')+')';
  const desc=v.map(x=>`${x.nm}さんは、${x.an}の${x.a}であり、${x.bn}の${x.b}でもあります。`).join('')+'(2026年、両社の有価証券報告書「役員の状況」による。転記を自動で読み取ったもので、表記がずれている場合があります)';
  L.push([A,B,'link',label,2026,desc,['bd_jp']])}
for(const [A,B,nm,en,ra,rb,src,so,note] of MANUAL){
  L.push([A,B,'link','取締役が共通('+nm+')',2026,`${nm}さん(${en})は、${ra}、${rb}です。(${note?'2026/12/7、'+note:'2026/11/29、出典のページで確認'})`,String(src).split(',')])}

console.log('日本の会社の組み合わせ',pairs.size,'件 / 人',[...by.values()].filter(m=>m.size>=2).length,'人 / 海外',MANUAL.length,'件');
if(!APPLY){L.slice(0,200).forEach(x=>console.log(x[0],x[1],x[3]));await Promise.resolve();return}

const q=s=>JSON.stringify(s);
let h=fs.readFileSync(HTML,'utf8');
// 2026/12/30: BOARDLINKS と applyBoard のあいだに他の作業(HOLDNEW など)が書いた部分があれば、そのまま残す
let KEEP='';
{const m=h.match(/\/\*BOARD_START\*\/[\s\S]*?\nconst BOARDLINKS=\[\n[\s\S]*?\n\];\n([\s\S]*?)function applyBoard\(/);if(m)KEEP=m[1]}
const block=`/*BOARD_START*/
// ===== 取締役の兼任(会社どうしの線、2026/11/29追加) =====
// scripts/board_links.js が作る。手で直さない(直すときは scripts/board_links.js の MANUAL か、元の人物の役職を直して作り直す)
Object.assign(DS,{
 bd_jp:['各社の有価証券報告書「役員の状況」(2026年。kabutore.bizの転記を自動で読み取ったもの)','https://disclosure2.edinet-fsa.go.jp/','f'],
${MANUAL.filter(m=>m[7]).map(m=>` ${m[6]}:${q(m[7])}`).concat(Object.entries(EXTRA_DS).map(([k,v])=>` ${k}:${q(v)}`)).join(',\n')}
});
const BOARDLINKS=[
${L.map(x=>' '+q(x)).join(',\n')}
];
${KEEP}function applyBoard(c,d){
  const ids=new Set(d.N.map(n=>n.id));
  BOARDLINKS.forEach(([A,B,k,label,y,desc,src])=>{
    if(c!==A&&c!==B)return;const o=c===A?B:A;if(!COMPANIES[o])return;
    const nm=COMPANIES[o].name,names=[nm].concat(BIG_ALT[o]||[]).map(fnorm);
    const ex=d.N.find(n=>n.id!==d.center&&(n.id===o||ALIAS[n.id]===o||names.includes(fnorm(n.name))||names.includes(fnorm(d.EN[n.id]))));
    let id;if(ex)id=ex.id;else{id='bd_'+o;if(ids.has(id))return;ids.add(id);d.N.push({id,name:nm,kind:'o',from:y,desc:'取締役が共通の会社。'+desc,role:'取締役が共通の会社'})}
    const a=c===A?d.center:id,bb=c===A?id:d.center;
    if(d.E.some(e=>e.bd&&((e.a===a&&e.b===bb)||(e.a===bb&&e.b===a))))return;
    d.E.push({a,b:bb,k,label,since:y,d:desc,src,bd:1});
  });
}
/*BOARD_END*/`;
const re=/\/\*BOARD_START\*\/[\s\S]*?\/\*BOARD_END\*\//;
if(re.test(h))h=h.replace(re,()=>block);
else{const mk="Object.keys(DATA).forEach(c=>{const f=RAW[c];DATA[c]=()=>{const d=f();";
  if(!h.includes(mk)){console.error('差し込み位置が見つかりません');process.exit(1)}
  h=h.replace(mk,()=>block+'\n'+mk)}
if(!h.includes('applyBig(c,d);applyBoard(c,d);'))h=h.replace('applyBig(c,d);','applyBig(c,d);applyBoard(c,d);');
fs.writeFileSync(HTML,h);console.log('index.html に書きました');
})();
