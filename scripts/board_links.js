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
 ['msft','stripe','ジョン・コリソン','John Collison','Microsoft 取締役の候補(2026/12/8の株主総会で選ばれた場合、同日から就任。2026/12/4時点ではまだ取締役ではない)','Stripe 社長・共同創業者・取締役','bd_msft26',null]
];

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
for(const [A,B,nm,en,ra,rb,src] of MANUAL){
  L.push([A,B,'link','取締役が共通('+nm+(/候補/.test(ra+rb)?'・候補':'')+')',2026,`${nm}さん(${en})は、${ra}、${rb}です。(2026/11/29、出典のページで確認)`,[src]])}

console.log('日本の会社の組み合わせ',pairs.size,'件 / 人',[...by.values()].filter(m=>m.size>=2).length,'人 / 海外',MANUAL.length,'件');
if(!APPLY){L.slice(0,200).forEach(x=>console.log(x[0],x[1],x[3]));await Promise.resolve();return}

const q=s=>JSON.stringify(s);
const block=`/*BOARD_START*/
// ===== 取締役の兼任(会社どうしの線、2026/11/29追加) =====
// scripts/board_links.js が作る。手で直さない(直すときは scripts/board_links.js の MANUAL か、元の人物の役職を直して作り直す)
Object.assign(DS,{
 bd_jp:['各社の有価証券報告書「役員の状況」(2026年。kabutore.bizの転記を自動で読み取ったもの)','https://disclosure2.edinet-fsa.go.jp/','f'],
${MANUAL.filter(m=>m[7]).map(m=>` ${m[6]}:${q(m[7])}`).join(',\n')}
});
const BOARDLINKS=[
${L.map(x=>' '+q(x)).join(',\n')}
];
function applyBoard(c,d){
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
let h=fs.readFileSync(HTML,'utf8');
const re=/\/\*BOARD_START\*\/[\s\S]*?\/\*BOARD_END\*\//;
if(re.test(h))h=h.replace(re,()=>block);
else{const mk="Object.keys(DATA).forEach(c=>{const f=RAW[c];DATA[c]=()=>{const d=f();";
  if(!h.includes(mk)){console.error('差し込み位置が見つかりません');process.exit(1)}
  h=h.replace(mk,()=>block+'\n'+mk)}
if(!h.includes('applyBig(c,d);applyBoard(c,d);'))h=h.replace('applyBig(c,d);','applyBig(c,d);applyBoard(c,d);');
fs.writeFileSync(HTML,h);console.log('index.html に書きました');
})();
