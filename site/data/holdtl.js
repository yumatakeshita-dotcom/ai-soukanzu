// 大株主の推移(メニュー「大株主の推移」、2026/12/29追加)。
// データは持たず、開いたときに各社の図の出資の線(説明に【過去の持ち分】【時点】の記載があるもの)を集め、
// 会社ごとに「株主の名前・今の持ち分か過去の持ち分か・時点と割合・出典」を表にする。足すときは図の線の説明に足すだけ(EDGE_NOTES など)。
let htFs='n',htSel='',htMode='co',htWin='',htSort='',htQ='',htPp='',htPmin='',htTag='',htCty='';
let htCache=null;
const HT_BOILER=/会社の開示資料の大株主の表に載っている株主。比率は出典のとおり。/g;
function htCollect(){
  if(htCache)return htCache;
  const by={};
  Object.keys(COMPANIES).forEach(k=>{
    let d;try{d=DATA[k]()}catch(e){return}
    if(!d||!d.E)return;
    const nm={};d.N.forEach(n=>nm[n.id]=n);
    d.E.forEach(e=>{
      const t=String(e.d||'');if(t.indexOf('【')<0)return;
      if(e.k!=='invest'&&e.k!=='invest2'&&!(/【(時点|過去の持ち分)/.test(t)&&/%/.test(t)))return;
      const holder=nm[e.a],tgt=nm[e.b];if(!holder||!tgt||e.b!==d.center)return;
      const parts=t.split('【');
      const segs=[];
      const cur=parts[0].replace(HT_BOILER,'').trim();
      if(cur)segs.push({k:'今',t:cur});
      parts.slice(1).forEach(p=>{
        const i=p.indexOf('】');if(i<0)return;
        const head=p.slice(0,i),body=p.slice(i+1).trim();
        segs.push({k:/^過去の持ち分/.test(head)?'過去':'時点',t:(/^過去の持ち分。/.test(head)?head.replace(/^過去の持ち分。?/,'')+' ':'')+body});
      });
      (by[k]=by[k]||{key:k,name:COMPANIES[k].name,en:((d.EN||{})[d.center])||'',rows:[]}).rows.push({person:holder.kind==='p',holder:holder.name,en:((d.EN||{})[e.a])||'',label:e.label||'',src:(e.src||[]).slice(),segs,raw:t});
    });
  });
  htCache=Object.values(by).sort((a,b)=>b.rows.length-a.rows.length);
  return htCache;
}
/* 会社どうしの比べ用: 今の持ち分の行から、最初の割合と、その表の日付(「…現在」)を取り出す。日付が書かれていないものは確認日を出す */
function htCmp(){
  const out=[];
  htCollect().forEach(c=>c.rows.forEach(r=>{
    const cur=r.segs.find(s=>s.k==='今');if(!cur)return;
    const m=cur.t.match(/(\d+(?:\.\d+)?)%/);if(!m)return;
    const dm=cur.t.match(/([A-Z][a-z]+ \d{1,2}, \d{4}|\d{2}\/\d{2}\/\d{4}|\d{4}年\d{1,2}月\d{1,2}日|\d{4}\/\d{1,2}\/\d{1,2})現在/);
    const cm=cur.t.match(/^\((\d{4}\/\d{1,2}\/\d{1,2})、出典で確認/);
    out.push({co:c.name,key:c.key,holder:r.holder,pct:parseFloat(m[1]),asof:dm?dm[1]:'',chk:cm?cm[1]:'',n:r.segs.length-1,src:r.src});
  }));
  return out.sort((a,b)=>b.pct-a.pct);
}
function showHoldTl(q){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='大株主の推移';document.title='大株主の推移';
  document.getElementById('note').textContent='';
  if(typeof q==='string')htSel=q;else{const hp=(location.hash||'').slice(1).split('/');if(hp[0]==='hold'&&hp[1]){try{htSel=decodeURIComponent(hp.slice(1).join('/'))}catch(e){}}}
  htRender();
}
const HT_GUIDE='<details class="note" style="margin:8px 0"><summary><b>画面の使い方と、数字の読み方</b></summary><ul>'
+'<li><b>割合は何の割合か</b>: 「議決権」と書いてあるものは議決権の割合。「A種」「B種」「Class B」などは、その種類の株だけの割合で、議決権や発行済み株式全体の割合ではありません。何も書いていないものは、出典の表のとおり発行済み株式に対する割合です(分母は出典の表による)。「株式1%未満」は割合が小さく数字を出していない行で、株数は説明にあります。</li>'
+'<li><b>いつ時点か</b>: 「○年○月○日現在」はその表の基準日です。説明の「(2026/12/30、出典で確かめた…)」の日付は、このサイトで確かめた日で、持ち分の時点とは別です。Form 4の行の「取引後」は、その取引の日の保有数です。</li>'
+'<li><b>Form 4は保有数で、割合ではありません</b>: 米国の役員・取締役の届け出(Form 4)の、株の種類と直接保有・間接保有(信託・配偶者・退職金口座など)の区分ごとの株数です。合計の持ち分や発行済み株式に対する割合ではないので、割合のランキングには出ません。前の行との差は計算で、株式分割をまたぐかは確かめていません(変化が大きいときは差を出しません)。取引コード F(税金の源泉の差し引き)・M(オプションの行使)は売り買いではありません。</li>'
+'<li><b>画面</b>: 「会社ごとの表」=会社を選んで株主を見る。「会社どうしの比べ」=2社を並べる。「載った・消えた」=表に新しく載った・消えた株主(消えた=売ったとは限りません)。「人ごと」=人の持ち分を会社をまたいで見る。「個人の持ち分ランキング」=割合がわかる行の大きい順(業種・国で絞れる)。「確かめた割合」=会社ごとの、公式・開示で確かめた行の割合。</li>'
+'<li><b>確かさ</b>: 行の出典に付く印(開示・公式・本人・報道・推定)のうち、一番確かなものが行の確かさです。報道だけの数字は「報道ベース」と書いてあります。</li></ul></details>';
const HT_VG='<p class="note" style="border-left:3px solid var(--deal);padding-left:8px"><b>Vanguardの名義が変わっているところ:</b> 「表から消えた」「0%」と書いてある Vanguard は、売って減ったのではありません。2026年1月12日の社内再編で、保有分が Vanguard Capital Management など別の名義に分かれて報告されるようになったためです(<a href="https://www.sec.gov/Archives/edgar/data/1326801/000162828026025532/meta-20260416.htm" target="_blank" rel="noopener">Metaの2026年の委任状</a>の説明)。名義が変わったあとの割合は、別の行を見てください。</p>';
function htAsofDate(t){if(!t)return null;let m;
  if(m=t.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/))return new Date(+m[1],m[2]-1,+m[3]);
  if(m=t.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/))return new Date(+m[1],m[2]-1,+m[3]);
  if(m=t.match(/(\d{2})\/(\d{2})\/(\d{4})/))return new Date(+m[3],m[1]-1,+m[2]);
  const d=new Date(t);return isNaN(d)?null:d}
/* 株数が両方の時点でわかり、違うものだけ(名義の組み替え・割合だけの動きは入れない)。[会社名の一部,株主,前の株数,前の時点,今の株数,今の時点,ひとこと] */
const HT_SHR=[
 ['キオクシア','東芝',164489000,'2025/3/31',96050140,'2026/3/31','有価証券報告書の大株主の表(千株単位→株)。'],
 ['キオクシア','BCPE Pangea Cayman, L.P.',118751000,'2025/3/31',7545100,'2026/3/31','Bain系の4つの会社の合計は51.11%→21.87%。'],
 ['キオクシア','BCPE Pangea Cayman 1A, L.P.',48489000,'2025/3/31',26789780,'2026/3/31',''],
 ['キオクシア','BCPE Pangea Cayman 1B, L.P.',30998000,'2025/3/31',7698220,'2026/3/31',''],
 ['Alphabet','BlackRock',415076460,'2025年4月の委任状',356934964,'2026年4月の委任状','A種株式。'],
 ['Apple','Vanguard',1317966471,'2025年1月の委任状',1415826462,'2026年1月の委任状',''],
 ['Intel','Vanguard',385750808,'2024/12/31現在(2025年3月の委任状)',404520480,'2026年3月の委任状',''],
 ['Nvidia','ジェンスン・フアン',922922938,'2025年5月の委任状',870604104,'2026年5月の委任状','創業者・CEO。理由は委任状の表からはわからない。'],
 ['Alphabet','セルゲイ・ブリン',362766628,'2025年4月の委任状(B種)',358939978,'2026年4月の委任状(B種)','創業者。理由は委任状の表からはわからない。'],
 ['Dell','マイケル・デル(C種)',36335779,'2025年5月の委任状',18840608,'2026年5月の委任状','創業者。A種は同じ246,834,081株。理由は委任状の表からはわからない。'],
 ['Meta','マーク・ザッカーバーグ(B種)',342606985,'2025年4月の委任状',341215148,'2026年11月の情報書面','創業者・CEO。'],
 ['出光興産','日章興産',127593280,'2025/3/31',109520390,'2026/3/31','有価証券報告書で「主要株主ではなくなった」と注記。'],
 ['Meta','FMR LLC(A種)',134012721,'2025年4月の委任状',134555687,'2026年4月の委任状','Fidelity系。'],
 ['Hanmi','クァク・ドンシン氏と家族',52982764,'2024/12/31(監査報告書)',53089817,'2025/12/31','割合は分母の扱いが違う可能性あり。'],
 ['Samsung','National Pension Service',433041739,'2024年末',460135840,'2025年末','5%以上の株主の表。'],
 ['Samsung','Samsung Life Insurance',513535800,'2024年末(特別勘定を含む)',null,'2025年末は割合8.59%のみ(株数は確認できず)',''],
 ['Foxconn','郭台銘',1742198518,'2024/4/2',1739698518,'2026/3/31','2026/3/5に250万株を配偶者に贈与。'],
 ['ルネサス','INCJ',1152917000,'2017/6/19',0,'2023/11/14','売出しなどで全株を手放した。']
];
function htSortSel(){return `<label>並べ方 <select id="htsort" aria-label="並べ方"><option value="">割合の大きい順</option><option value="chg"${htSort==='chg'?' selected':''}>株数が増えた・減った大きい順</option></select></label>`}
function htRenderChg(){
  const esc=kkEsc,fm=n=>n==null?'—':n.toLocaleString('ja-JP')+'株';
  const L=HT_SHR.filter(r=>r[4]!=null).map(r=>({co:r[0],h:r[1],a:r[2],ad:r[3],b:r[4],bd:r[5],n:r[6],p:(r[4]-r[2])/r[2]*100})).sort((x,y)=>Math.abs(y.p)-Math.abs(x.p));
  const rows=L.map(r=>`<tr><td data-l="会社">${esc(r.co)}</td><td data-l="株主"><b>${esc(r.h)}</b></td><td data-l="前">${fm(r.a)}<br><span class="meta">${esc(r.ad)}</span></td><td data-l="今">${fm(r.b)}<br><span class="meta">${esc(r.bd)}</span></td><td data-l="株数の増減"><b style="color:var(${r.p>=0?'--active':'--deal'})">${r.p>=0?'+':''}${r.p.toFixed(1)}%</b></td><td data-l="ひとこと">${esc(r.n)}</td></tr>`).join('');
  return `<p class="note"><b>株数そのものが増えた・減った行だけ</b>を、変化が大きい順に並べています。株数が同じで割合だけ動いた行(会社の発行済み株式数が変わっただけ)と、Vanguardのように名義が組み替わった行は、売買ではないので入れていません。前と今の両方の時点で株数が公式資料にあるものだけです。</p><table class="ht"><thead><tr><th>会社</th><th>株主</th><th>前</th><th>今</th><th>株数の増減</th><th>ひとこと</th></tr></thead><tbody>${rows}</tbody></table>`;
}
/* 「載った・消えた」。種類: a=名義の組み替え(売却ではない) b=表の基準(5%以上など)を下回った・載らなくなっただけ(売ったとは限らない) c=株数が減った(売却など。両方の株数が公式資料にある) d=新しく載った */
const HT_NE_K={a:['名義の組み替え','var(--deal)','売って減ったのではありません'],b:['表に載らなくなっただけ','var(--deal)','売ったとは限りません(5%以上などの表の基準を下回った、または名義が変わったため)'],c:['株数が減った','var(--active)','株数そのものが減っています(売却など。理由は資料にあるものだけ書く)'],d:['新しく載った','var(--active)','']};
const HT_NE=[
 ['a','Nvidia','Vanguard','2025年5月の委任状 8.36%、2025/12/31の13G/Aで9.32%','2026/3/26の13G/Aで、2026/3/13時点は0%と報告(社内再編のため)。2026年の委任状の表の名義は Vanguard Capital Management 7.31%','2026/1/12のVanguardの社内再編。保有が別の名義に分かれて報告されるようになった。'],
 ['a','Microsoft','Vanguard','2025年10月の委任状 The Vanguard Group 664,882,153株(8.95%)','2026年の委任状の名義は Vanguard Capital Management LLC 7.48%','名義が変わっただけ。'],
 ['a','Meta','Vanguard','2025年4月の委任状 A種 186,347,527株(8.5%)','2026年4月の委任状の表には載らず(2026/3/27の13G/Aで2026/3/13時点は0%)。Vanguard Capital Management が別に A種163,839,861株(7.49%、2026/3/31時点、4/30の届け出)','2026/1/12の社内再編で別の名義に分かれた。'],
 ['a','Tesla','Vanguard','2025年9月の委任状 The Vanguard Group 229,805,491株(6.9%)','2026年10月の委任状(2026/9/30現在)は Vanguard Capital Management 5.3%','名義が変わった。'],
 ['a','Micron Technology','Vanguard','2025年11月の委任状 The Vanguard Group 94,984,500株(8.4%)','2026年の委任状は Vanguard Capital Management 84,297,629株(7.4%、2026/3/31時点)','名義が変わった。株数の差は、他の部門の分が別に報告されている可能性があるが、表からはわからない。'],
 ['a','Super Micro Computer','The Vanguard Group','2025年4月の委任状 61,946,070株(10.4%)、2026年3月 68,848,777株(11.5%)','2026年8月の書類では Vanguard Capital Management 5.8%・Vanguard Portfolio Management 5.0%に分かれた','名義が2つに分かれた。'],
 ['b','Alphabet','Vanguard','2025年4月の委任状 A種 493,782,758株(8.5%)','2026年4月の委任状の5%超の表には載らず','表に載らなくなった理由は表からはわからない(名義の組み替えか、基準を下回ったか)。'],
 ['b','Tesla','BlackRock','2025年9月の委任状 188,797,465株(5.7%)','2026年4月の10-K/Aは同じ株数で5.0%、2026年10月の委任状の5%以上の表には載らず','株数が同じで割合が5%に下がっただけ。売ったのではない。'],
 ['b','TSMC','BlackRock','2022年2月末 1,317,566,696株(5.08%)、2024年2月末 1,320,767,102株(5.09%)','2026年2月末の20-Fの5%以上の表には載らず','5%以上の表の基準を下回った(または載らなくなった)。売ったかどうかは表からはわからない。'],
 ['c','ルネサス','INCJ','2017/6/19 1,152,917,000株(69.15%)','2023/11/14 0株','売出しなどで全株を手放した(会社の公式発表)。'],
 ['c','出光興産','日章興産','2025/3/31 127,593,280株(10.39%)','2026/3/31 109,520,390株(8.97%)','株数が約14%減。有価証券報告書に「主要株主ではなくなった」と記載。'],
 ['c','キオクシア','東芝','2025/3/31 164,489,000株(30.50%)','2026/3/31 96,050,140株(17.59%)','株数が約42%減(有価証券報告書の大株主の表)。'],
 ['d','Intel','米国政府','2025/8/22の発表で433,323,000株を取得する合意(当時の発行済み株式の9.9%相当)','2026年3月の委任状の5%以上の表で8.4%','Intelが新しく株を出して米国政府が取得した(取得の時期と仕組みは、会社の公式発表・10-Kで確認)。']
];
function htRenderNe(){
  const esc=kkEsc,K=HT_NE_K;
  const leg=Object.keys(K).map(k=>`<div class="ht-s"><span class="ht-b" style="border-color:${K[k][1]};color:${K[k][1]}">${K[k][0]}</span> ${K[k][2]?esc(K[k][2]):'株主の表に初めて載った'}</div>`).join('');
  const rows=HT_NE.map(r=>`<tr><td data-l="会社">${esc(r[1])}</td><td data-l="株主"><b>${esc(r[2])}</b></td><td data-l="種類"><span class="ht-b" style="border-color:${K[r[0]][1]};color:${K[r[0]][1]}">${K[r[0]][0]}</span></td><td data-l="前">${esc(r[3])}</td><td data-l="今">${esc(r[4])}</td><td data-l="ひとこと">${esc(r[5])}</td></tr>`).join('');
  const pe=(typeof HOLDPEND!=='undefined'?HOLDPEND:[]);
  const sl=pe.filter(r=>r.sale);
  const salesH=sl.length?`<h3 class="ht-h">書類に「売却」と明記された動き(自動で拾ったもの)</h3><p class="note">大量保有報告書の本文に売却したと書いてあるものだけを、自動で入れています。書いていないものは入れず、下の確認待ちに置いています。</p><table class="ht ht-ne"><thead><tr><th>書類</th><th>保有者・発行会社・株数</th><th>書類に書いてある売却</th></tr></thead><tbody>${sl.map(r=>`<tr><td data-l="書類"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.what)}</a><br>${esc(r.d)}提出</td><td data-l="保有者・発行会社・株数">${esc(r.draft||'')}</td><td data-l="売却">${esc(r.sale)}</td></tr>`).join('')}</tbody></table>`:'';
  const pend=pe.length?`<h3 class="ht-h">確認待ち(新しく出た書類。まだ表には入れていません)</h3><p class="note">毎週の開示ウォッチが見つけた委任状・年次報告書・大量保有報告書です。書類を開いて株主の表を公式資料で確かめてから、上の表に足します。</p><table class="ht"><thead><tr><th>会社</th><th>書類</th><th>提出日</th><th>状態</th></tr></thead><tbody>${pe.map(r=>`<tr><td data-l="会社">${esc(r.co)}</td><td data-l="書類"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.what)}</a></td><td data-l="提出日">${esc(r.d)}</td><td data-l="状態">${esc(r.status)}${r.draft?`<details><summary>下書き(未確認)</summary><div class="note">書類の文字を機械で切り出したもの。<b>確かめるまで本体の表・図には入れていません。</b><br>${esc(r.draft)}</div></details>`:''}</td></tr>`).join('')}</tbody></table>`:'';
  return `<p class="note"><b>「表から消えた」は「売った」ではありません。</b>理由を4つに分けて書いています。</p>${leg}<table class="ht ht-ne"><thead><tr><th>会社</th><th>株主</th><th>種類</th><th>前</th><th>今</th><th>ひとこと</th></tr></thead><tbody>${rows}</tbody></table>${salesH}${pend}`;
}

/* 会社ごとの「確かめた割合」(2026/12/30追加): 大株主の表の行のうち、出典が公式・開示・本人・報道・推定・出典なしのどれかを会社ごとに数える。データは持たず、開いたときに集める。行の確かさは、その行の出典のうち一番確かなもの */
let htCfSort='ratio';
function htRenderCf(){
  const esc=kkEsc;const rows=htCollect().map(c=>{
    const n={'公式':0,'開示':0,'本人':0,'報道':0,'推定':0,'なし':0};
    const weak=[];
    const ds=[];let nod=0;const nd=z=>{const q=z.split('/');return q[0]+'/'+q[1].padStart(2,'0')+'/'+q[2].padStart(2,'0')};
    c.rows.forEach(r=>{const m=(r.raw||'').match(/\((\d{4}\/\d{1,2}\/\d{1,2})(?:、.{0,140}?)?(?:確かめた|確認)/g);if(!m){nod++;return}ds.push(m.map(z=>nd(z.match(/\d{4}\/\d{1,2}\/\d{1,2}/)[0])).sort().pop())});
    ds.sort();
    c.rows.forEach(r=>{const c0=(typeof cfOf==='function'?cfOf(r.src.filter(x=>typeof DS!=='undefined'&&DS[x])):'');const k={f:'開示',o:'公式',s:'本人',r:'報道',e:'推定'}[c0]||'なし';n[k]++;if(k!=='開示'&&k!=='公式')weak.push({h:r.holder,k,l:r.label||''})});
    const tot=c.rows.length,ok=n['公式']+n['開示'];
    return {c,n,tot,ok,weak,nod,last:ds.length?ds[ds.length-1]:'',first:ds.length?ds[0]:'',ratio:tot?ok/tot:0}}).filter(x=>x.tot>0);
  const open=x=>x.n['報道']+x.n['推定']+x.n['なし'];
  rows.sort(htCfSort==='n'?(a,b)=>b.tot-a.tot:htCfSort==='todo'?(a,b)=>open(b)-open(a)||a.ratio-b.ratio||b.tot-a.tot:htCfSort==='old'?(a,b)=>(a.first||'0000').localeCompare(b.first||'0000')||b.tot-a.tot:(a,b)=>b.ratio-a.ratio||b.tot-a.tot);
  const all=rows.reduce((a,x)=>(a.t+=x.tot,a.o+=x.ok,a),{t:0,o:0});
  const sel=`<label>並べ方 <select id="htcfs" aria-label="並べ方"><option value="ratio"${htCfSort==='ratio'?' selected':''}>公式・開示の割合が高い順</option><option value="n"${htCfSort==='n'?' selected':''}>行の数が多い順</option><option value="todo"${htCfSort==='todo'?' selected':''}>報道・推定・出典なしの行が多い順(確かめる順番の目安)</option><option value="old"${htCfSort==='old'?' selected':''}>こちらが出典を確かめた日が古い順(見直しの目安)</option></select></label>`;
  const today=new Date();today.setHours(0,0,0,0);const ageOf=d=>d?Math.floor((today-new Date(d.replace(/\//g,'-')+'T00:00:00'))/864e5):-1;
  const soon=rows.filter(x=>x.first).map(x=>({x,a:ageOf(x.first)})).filter(y=>y.a>=45).sort((a,b)=>b.a-a.a).slice(0,20);
  const warn=`<details class="ht-soon"${soon.length?'':''}><summary>確かめた日が古い順の予告(90日を超えると見直し対象。いま${soon.length}社が45日以上)</summary>${soon.length?`<table class="ht"><thead><tr><th>会社</th><th>一番古い確かめた日</th><th>経過</th></tr></thead><tbody>${soon.map(y=>`<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(y.x.c.key)}" data-hc="${esc(y.x.c.key)}">${esc(y.x.c.name)}</a></td><td data-l="確かめた日">${esc(y.x.first)}</td><td data-l="経過">${y.a}日${y.a>=90?'(見直し対象)':'(あと'+(90-y.a)+'日)'}</td></tr>`).join('')}</tbody></table>`:'<p>45日以上たった会社はありません。</p>'}</details>`;
  const body=rows.map(x=>`<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(x.c.key)}" data-hc="${esc(x.c.key)}">${esc(x.c.name)}</a>${x.weak.length?`<details><summary class="meta">確かめていない行(${x.weak.length})</summary><ul>${x.weak.map(w=>`<li>${esc(w.h)} <span class="ht-b">${esc(w.k)}</span> <span class="meta">${esc(w.l)}</span></li>`).join('')}</ul></details>`:''}</td><td data-l="行の数">${x.tot}</td><td data-l="公式・開示で確かめた割合"><b>${Math.round(x.ratio*100)}%</b> <span class="meta">(${x.ok}/${x.tot})</span></td><td data-l="こちらが出典を確かめた日">${x.last?`最後 ${esc(x.last)}<br>最も古い行 ${esc(x.first)}`:'記載なし'}${x.nod?`<br><span class="meta">日付の記載がない行 ${x.nod}</span>`:''}</td><td data-l="内訳">公式${x.n['公式']}・開示${x.n['開示']}・本人${x.n['本人']}・報道${x.n['報道']}・推定${x.n['推定']}・出典なし${x.n['なし']}</td></tr>`).join('');
  return `<div class="htbar">${sel}</div>${warn}<p class="note">大株主の表に載っている行(株主・役員の持ち分)を、会社ごとに数えました。行の確かさは、その行の出典のうち一番確かなものです(公式・開示=会社や取引所・監督当局の資料、本人=本人の発信、報道、推定)。全体では ${all.t.toLocaleString()} 行のうち ${all.o.toLocaleString()} 行(${all.t?Math.round(all.o/all.t*100):0}%)が公式・開示で確かめた行です。出典のない行は「出典なし」に数えます。「こちらが出典を確かめた日」は、表の基準日(「○年○月○日現在」)ではなく、このサイトで出典のページを開いて確かめた日です(説明の「(2026/12/30、出典で確かめた…)」の日付。日付が書いていない行は数えません)。この表の行は、公式・開示の資料で確かめて足したものが中心なので、割合は高く出ます(確かめていない数字は、この表には入れていません)。</p><table class="ht ht-ne"><thead><tr><th>会社</th><th>行の数</th><th>公式・開示で確かめた割合</th><th>こちらが出典を確かめた日</th><th>内訳</th></tr></thead><tbody>${body}</tbody></table>`;
}
/* 人ごとの持ち分(2026/12/30追加): 図の「人」の点が大株主・役員として載っている行を、人ごとにまとめて、会社をまたいで並べる。データは持たない */
function htPeople(){
  const m={};
  htCollect().forEach(c=>c.rows.forEach(r=>{
    if(!r.person)return;
    const cur=r.segs.find(x=>x.k==='今')||r.segs[0];if(!cur)return;
    const pm=cur.t.match(/(\d+(?:\.\d+)?)%/),sm=(r.label||'').replace(/\d+(?:\.\d+)?%未満/g,'').match(/(\d+(?:\.\d+)?)%/);
    const pct=pm?parseFloat(pm[1]):sm?parseFloat(sm[1]):null;
    const dm=cur.t.match(/([A-Z][a-z]+ \d{1,2}, \d{4}|\d{4}年\d{1,2}月\d{1,2}日|\d{4}\/\d{1,2}\/\d{1,2})現在/)||(r.label||'').match(/(\d{4}\/\d{1,2}\/\d{1,2})/);
    const k=htN(r.holder);
    (m[k]=m[k]||{name:r.holder,en:r.en||'',rows:[]}).rows.push({co:c.name,key:c.key,label:r.label,pct,asof:dm?dm[1]:'',past:r.segs.some(x=>x.k==='過去')&&!r.segs.some(x=>x.k==='今'),src:r.src,txt:r.segs.map(x=>x.t).join(' ')});
  }));
  return Object.values(m).sort((a,b)=>b.rows.length-a.rows.length||Math.max(0,...b.rows.map(r=>r.pct||0))-Math.max(0,...a.rows.map(r=>r.pct||0)));
}
/* Form 4の行の新しい順と増減(2026/12/30追加): 同じ人・同じ会社で、同じ株の種類・同じ直接/間接の区分どうしだけを、前の行(取引の日付が古いもの)と比べる。株式分割をまたぐかは確かめていないので、変化が大きい(1.5倍超・2/3未満)ときは増減を出さない */
function htF4Date(r){const m=(r.label||'').match(/最新(\d{4}\/\d{2}\/\d{2})/);return m?m[1]:''}
function htF4Items(r){const o={};const re=/(直接|間接(?:\(([^)]*)\))?) ([\d,]+)株\[([^、\]]*)、(\d{4}\/\d{2}\/\d{2})の取引後\]/g;let m;const t=(r.txt||'').split('内訳:').pop();
  while((m=re.exec(t)))o[m[4]+'|'+(m[1][0]==='直'?'D':'I')+'|'+(m[2]||'')]={n:parseInt(m[3].replace(/,/g,''),10),d:m[5],k:m[1]};return o}
function htF4Delta(rows){
  const out=new Map(),by={};
  rows.forEach(r=>{if(/^Form 4の保有数/.test(r.label||''))(by[r.key]=by[r.key]||[]).push(r)});
  Object.values(by).forEach(L=>{L.sort((a,b)=>htF4Date(a).localeCompare(htF4Date(b)));
    for(let i=1;i<L.length;i++){
      const nw=htF4Items(L[i]);const parts=[],big=[];
      for(let j=i-1;j>=0;j--){const old=htF4Items(L[j]);
        Object.keys(nw).forEach(k=>{if(!old[k]||nw[k].d<=old[k].d||nw[k].done)return;nw[k].done=1;
          const dd=nw[k].n-old[k].n,ra=old[k].n?nw[k].n/old[k].n:0;
          if(old[k].n&&(ra>1.5||ra<2/3))big.push(nw[k].k+'('+old[k].d+'→'+nw[k].d+')');
          else if(dd!==0)parts.push(nw[k].k+' '+(dd>0?'+':'')+dd.toLocaleString()+'株('+old[k].d+'→'+nw[k].d+')');});}
      const txt=[];if(parts.length)txt.push('前の保有数との差(同じ株の種類・同じ区分どうし。計算): '+parts.join('、')+'。株式分割をまたぐかは確かめていません');
      if(big.length)txt.push('変化が大きいため増減は出していません(株式分割・信託の移動などの可能性。確かめていません): '+big.join('、'));
      if(txt.length)out.set(L[i],txt.join(' / '))}});
  return out}
function htRenderPpl(){
  const esc=kkEsc;let L=htPeople();
  const tot=L.length;
  if(htPmin==='1')L=L.filter(p=>p.rows.some(r=>r.pct!=null&&r.pct>=1));
  const q=htN(htPp);if(q)L=L.filter(p=>htN(p.name+' '+p.en).includes(q));
  const sel=`<label>人を探す <input id="htpp" type="search" value="${esc(htPp)}" placeholder="例: 孫正義 / Jensen Huang" style="max-width:100%"></label> <label>絞り込み <select id="htpmin" aria-label="絞り込み"><option value="">すべて(${tot}人)</option><option value="1"${htPmin==='1'?' selected':''}>1%以上の持ち分がある人だけ</option></select></label>`;
  const rows=L.slice(0,200).map(p=>{
    const mx={};p.rows.forEach(r=>{mx[r.key]=Math.max(mx[r.key]||0,r.pct||0)});
    const f4=r=>/^Form 4の保有数/.test(r.label||'');
    const lines0=p.rows.sort((a,b)=>(mx[b.key]-mx[a.key])||(a.key<b.key?-1:a.key>b.key?1:0)||(f4(a)-f4(b))||(f4(a)?htF4Date(b).localeCompare(htF4Date(a)):0)||(b.pct||0)-(a.pct||0));
    const dl=htF4Delta(lines0);
    const lines=lines0.map(r=>{
      const kind=f4(r)?'<span class="ht-b" style="border-color:var(--deal);color:var(--deal)">Form 4の保有数</span> <span class="meta">株数だけ。合計の持ち分・割合ではない</span>':(r.pct!=null?'<span class="ht-b">委任状・年次報告書などの割合</span>':'');
      const src=r.src.filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`).join('<br>');
      return `<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(r.key)}" data-hc="${esc(r.key)}">${esc(r.co)}</a></td><td data-l="持ち分">${kind?kind+'<br>':''}${dl.get(r)?'<div class="ht-s">'+esc(dl.get(r))+'</div>':''}<b>${r.pct==null?(f4(r)?'':'割合の記載なし'):r.pct>=1||r.pct===0?r.pct+'%':r.pct+'%'}</b>${r.past?' <span class="ht-b ht-past">過去</span>':''}<div class="ht-s">${esc(r.label||'')}</div></td><td data-l="時点">${r.asof?esc(r.asof)+(/現在/.test(r.asof)?'':'現在'):'<span class="meta">出典に書いてある時点を見てください</span>'}</td><td data-l="出典" class="ht-src">${src||'<span class="meta">出典の記録なし</span>'}</td></tr>`}).join('');
    return `<h3 class="ht-h">${esc(p.name)}${p.en?` <span class="meta">${esc(p.en)}</span>`:''} <span class="meta">${p.rows.length}社</span></h3><table class="ht ht-ne"><thead><tr><th>会社</th><th>持ち分</th><th>時点</th><th>出典</th></tr></thead><tbody>${lines}</tbody></table>`}).join('');
  return `<div class="htbar">${sel}</div><p class="note">図の「人」の点が、大株主や役員として載っている行を、人ごとにまとめました(会社をまたいで、持ち分の大きい順)。同じ会社の中では、委任状・年次報告書などの割合の行の次に、Form 4の保有数(直接・間接ごとの株数。割合ではない)の行を並べ、行ごとに時点を出しています。役員の「1%未満」は、割合が小さいため数字を出していない行です(株数は説明にあります)。${L.length>200?'先頭の200人を出しています。名前で探せます。':''}</p>`+(rows||'<p>合う人はまだいません。</p>');
}

/* 個人(役員・創業者)の持ち分の大きい順(2026/12/30追加): 図の「人」の点で、割合がわかる行だけを割合の大きい順に並べる。何の割合か(種類・議決権)と時点を行ごとに書く */
function htTopVal(r){
  const lb=(r.label||'').replace(/\d+(?:\.\d+)?%未満/g,'');
  const cls=lb.match(/((?:[ABC]種株式?|Class [ABC]|クラス[ABC]))\s*(\d+(?:\.\d+)?)%/),vote=lb.match(/議決権\s*(\d+(?:\.\d+)?)%/),plain=lb.match(/(\d+(?:\.\d+)?)%/);
  if(vote)return {v:parseFloat(vote[1]),b:'議決権の割合'+(cls?'(同じ行に '+cls[1]+' だけの割合 '+cls[2]+'% の記載あり)':'')};
  if(cls)return {v:parseFloat(cls[2]),b:'種類限定の割合('+cls[1].replace('Class ','')+'だけ。議決権や発行済み株式全体ではない)'};
  if(plain)return {v:parseFloat(plain[1]),b:'発行済み株式に対する割合(出典の表のとおり)'};
  return null;
}

/* 会社の業種・国の印(hq.js の HQ。公式ページ・開示で確かめたものだけ)。名前が合う会社だけに付く。印のない会社は「印なし」 */
function htHq(){
  if(htHq.c)return htHq.c;const m={};
  (typeof HQ!=='undefined'?HQ:[]).forEach(r=>{m[htN(r[0])]={cty:r[1]||'',tags:r[4]||[]}});
  return htHq.c=m;
}
function htHqOf(r){
  const m=htHq();let c=COMPANIES[r.key];const cand=[r.co,c&&c.name,r.key];
  for(const x of cand){const h=m[htN(x)];if(h)return h}
  const nm=htN(r.co);for(const k in m){if(k.length>=4&&(nm.startsWith(k)||k.startsWith(nm)&&nm.length>=4))return m[k]}
  return null;
}
function htTopFilter(){
  const hq=typeof HQ!=='undefined'?HQ:[];const tags=[...new Set(hq.flatMap(r=>r[4]||[]))].sort(),ctys=[...new Set(hq.map(r=>r[1]).filter(Boolean))].sort();
  return `<label>業種 <select id="httag" aria-label="業種"><option value="">すべて</option>${tags.map(t=>`<option value="${kkEsc(t)}"${htTag===t?' selected':''}>${kkEsc(t)}</option>`).join('')}</select></label> <label>国 <select id="htcty" aria-label="国"><option value="">すべて</option>${ctys.map(t=>`<option value="${kkEsc(t)}"${htCty===t?' selected':''}>${kkEsc(t)}</option>`).join('')}</select></label>`;
}
function htRenderTop(){
  const esc=kkEsc,out=[];
  let nohq=0;htPeople().forEach(p=>p.rows.forEach(r=>{if(r.past)return;const t=htTopVal(r);if(!(t&&t.v>0))return;if(htTag||htCty){const h=htHqOf(r);if(!h){nohq++;return}if(htTag&&!h.tags.includes(htTag))return;if(htCty&&h.cty!==htCty)return}out.push({p,r,t})}));
  out.sort((a,b)=>b.t.v-a.t.v);
  const rows=out.slice(0,150).map(({p,r,t})=>{
    const src=r.src.filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`).join('<br>');
    return `<tr><td data-l="人"><b>${esc(p.name)}</b>${p.en?`<div class="meta">${esc(p.en)}</div>`:''}</td><td data-l="会社"><a href="#hold/${encodeURIComponent(r.key)}" data-hc="${esc(r.key)}">${esc(r.co)}</a></td><td data-l="割合"><b>${t.v}%</b></td><td data-l="何の割合"><div class="ht-s">${esc(t.b)}</div><div class="ht-s meta">${esc(r.label||'')}</div></td><td data-l="時点">${r.asof?esc(r.asof)+(/現在/.test(r.asof)?'':'現在'):((m=>m?esc(m[1]):'<span class="meta">出典を見てください</span>')((r.label||'').match(/[（(]([^()（）]*20\d\d[^()（）]*)[)）]/)))}</td><td data-l="出典" class="ht-src">${src||'<span class="meta">出典の記録なし</span>'}</td></tr>`}).join('');
  return `<div class="htbar">${htTopFilter()}</div>${(htTag||htCty)?`<p class="note">業種・国の印(公式ページや開示で確かめたもの)がある会社だけに絞っています。印のない会社 ${nohq}行は含めていません。</p>`:''}<p class="note"><b>個人(創業者・社長・役員など)の持ち分を、割合の大きい順に並べました。</b>割合は出典の表のとおりで、<b>何の割合か(発行済み株式全体か、A種株など一部の種類だけか)と、いつ時点かは行ごとに違います</b>。たとえばバフェットの38.4%は、Berkshire の A種株だけの割合です。会社どうしで単純に比べないでください。行の見出しに割合が書いてある行だけを入れ、割合のない行・今は載っていない過去の持ち分は入れていません(${out.length}行)。</p><table class="ht"><thead><tr><th>人</th><th>会社</th><th>割合</th><th>何の割合</th><th>時点</th><th>出典</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function htRenderCmp(){
  if(htSort==='chg')return `<div class="htbar">${htSortSel()}</div>`+htRenderChg();
  const esc=kkEsc;let L=htCmp();
  const all=L.length;
  if(htWin){const lim=htWin==='any'?null:new Date(htWin);L=L.filter(r=>{const d=htAsofDate(r.asof);return d&&(!lim||d>=lim)})}
  const rows=L.map(r=>`<tr><td data-l="会社">${esc(r.co)}</td><td data-l="株主"><b>${esc(r.holder)}</b></td><td data-l="今の割合"><b>${r.pct}%</b></td><td data-l="時点">${r.asof?esc(r.asof)+'現在':'<span class="meta">表の日付は出典を見る'+(r.chk?'(確認日 '+esc(r.chk)+')':'')+'</span>'}</td><td data-l="推移">${r.n>0?'<a href="#hold/'+encodeURIComponent(r.key)+'" data-hc="'+esc(r.key)+'">推移 '+r.n+'件</a>':''}</td></tr>`).join('');
  const wsel=`<label>基準日で絞る <select id="htwin" aria-label="基準日で絞る"><option value="">すべて(${all}行)</option><option value="any"${htWin==='any'?' selected':''}>表の日付がわかるものだけ</option><option value="2026-01-01"${htWin==='2026-01-01'?' selected':''}>2026年1月以降の基準日だけ</option><option value="2026-07-01"${htWin==='2026-07-01'?' selected':''}>2026年7月以降の基準日だけ</option></select></label> <span class="meta">${L.length}行</span>`;
  return `<div class="htbar">${htSortSel()} ${wsel}</div><p class="note">会社どうしの比べです。割合は各社の最新の開示の数字で、<b>時点が会社ごとに違います</b>。右の「時点」を見て比べてください(分母・基準日・数え方も会社ごとに違います)。</p><table class="ht"><thead><tr><th>会社</th><th>株主</th><th>今の割合</th><th>時点</th><th>推移</th></tr></thead><tbody>${rows}</tbody></table>`;
}
/* 日本語名と英語名のどちらでも探せるように、同じものの呼び名をまとめる(足すだけ) */
const HT_ALS=[['fmr','fidelity','フィデリティ'],['ロシュ','roche'],['アラムコ','aramco'],['伊藤忠','itochu'],['野村','nomura'],['出光','idemitsu'],['ジェイソンチャン','jasonchang','jasoncschang','張虔生'],['ヤナイ','yanai','柳井'],['ベゾス','bezos','ジェフベゾス'],['滝崎','takizaki','takemitsutakizaki'],['musk','マスク','キンバルマスク','イーロンマスク'],['トヨタ','toyota'],['京セラ','kyocera'],['東芝','toshiba'],['ソフトバンク','softbank'],['孫正義','masayoshison'],['バンガード','vanguard'],['ブラックロック','blackrock'],['ファーストリテイリング','fastretailing','ユニクロ','uniqlo'],['ニトリ','nitori'],['似鳥'],['キーエンス','keyence','滝崎'],['ニデック','nidec'],['永守','nagamori'],['オービック','obic'],['野田'],['デンソー','denso'],['kddi'],['ルネサス','renesas'],['キオクシア','kioxia'],['サムスン','samsung'],['エヌビディア','nvidia'],['ジェンスン','フアン','huang','jensen'],['ペイジ','page','larrypage'],['ブリン','brin','sergeybrin'],['鴻海','foxconn'],['郭台銘','terrygou'],['マスク','musk','elonmusk'],['ベゾス','bezos'],['アルファベット','alphabet','グーグル','google'],['アップル','apple'],['マイクロソフト','microsoft'],['アマゾン','amazon'],['メタ','meta'],['ザッカーバーグ','zuckerberg'],['テスラ','tesla'],['インテル','intel'],['米国政府','usgovernment','governmentoftheunitedstates'],['ベイン','bain','bcpe'],['ゴールドマン','goldman'],['日本生命','nipponlife'],['tsmc','台積電','台湾積体電路'],['skhynix','skハイニックス'],['skスクエア','sksquare'],['国民年金','nationalpension','nps'],['アリババ','alibaba'],['テンセント','tencent'],['asml'],['ブロードコム','broadcom'],['micron','マイクロン'],['amd'],['oracle','オラクル'],['dell','デル']];
/* 図にある日本語名と英語名の組(人物・会社)から、呼び名の組を自動で作る。手書きの組(HT_ALS)に足して使う */
function htAutoAls(){
  if(htAutoAls.c)return htAutoAls.c;
  const g=[],seen=new Set();
  htCollect().forEach(c=>{
    if(c.en&&c.en!==c.name&&!seen.has('c'+c.key)){seen.add('c'+c.key);g.push([c.name,c.en])}
    c.rows.forEach(r=>{if(r.en&&r.en!==r.holder&&!seen.has(r.holder+'|'+r.en)){seen.add(r.holder+'|'+r.en);g.push([r.holder,r.en])}})});
  return htAutoAls.c=g;
}
const htN=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s　\.\,・()（）\-_]/g,'');
function htTerms(q){const n=htN(q);if(!n)return[];const t=new Set([n]);HT_ALS.concat(htAutoAls()).forEach(g=>{const gn=g.map(htN);if(gn.some(w=>w.length>=2&&((n.length>=3&&w.includes(n))||(n.length>=2&&n.includes(w)))))gn.forEach(w=>t.add(w))});return[...t]}
function htSearchHtml(q){
  const esc=kkEsc,terms=htTerms(q);if(!terms.length)return '';
  const badge=k=>`<span class="ht-b ht-${k==='今'?'now':k==='過去'?'past':'pt'}">${k==='今'?'今の持ち分':k==='過去'?'過去の持ち分':'時点'}</span>`;
  const cm={};htCmp().forEach(r=>{cm[r.key+'|'+r.holder]=r});
  const hh=[],cc=[];
  htCollect().forEach(c=>c.rows.forEach(r=>{
    const hH=htN(r.holder+' '+(r.en||'')),hC=htN(c.name+' '+(c.en||'')+' '+c.key);
    if(terms.some(t=>hH.includes(t)))hh.push([c,r]);else if(terms.some(t=>hC.includes(t)))cc.push([c,r])}));
  if(!hh.length&&!cc.length)return `<p>「${esc(q)}」に合う行はまだありません(日本語名・英語名どちらでも探せます)。</p>`;
  const full=([c,r])=>`<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(c.key)}" data-hc="${esc(c.key)}">${esc(c.name)}</a></td><td data-l="株主"><b>${esc(r.holder)}</b></td><td data-l="時点・割合">${r.segs.map(x=>`<div class="ht-s">${badge(x.k)} ${esc(x.t)}</div>`).join('')}</td></tr>`;
  const T=(rows)=>`<table class="ht"><thead><tr><th>会社</th><th>株主</th><th>時点・割合</th></tr></thead><tbody>${rows.map(full).join('')}</tbody></table>`;
  let out=`<p class="note">「${esc(q)}」の検索結果です(日本語名・英語名どちらでも探せます)。</p>`;
  if(hh.length){
    const isNow=r=>r.segs.some(x=>x.k==='今')||!r.segs.some(x=>x.k==='過去');const now=hh.filter(([c,r])=>isNow(r)),past=hh.filter(([c,r])=>!isNow(r));
    const nm=[...new Set(now.map(([c])=>c.key))].length;
    now.sort((x,y)=>((cm[y[0].key+'|'+y[1].holder]||{}).pct||0)-((cm[x[0].key+'|'+x[1].holder]||{}).pct||0));
    out+=`<h3 class="ht-h">今の大株主として載っている会社: ${nm}社</h3>`+(now.length?`<table class="ht"><thead><tr><th>会社</th><th>株主</th><th>今の割合</th><th>時点</th><th>推移</th></tr></thead><tbody>${now.map(([c,r])=>{const m=cm[c.key+'|'+r.holder];return `<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(c.key)}" data-hc="${esc(c.key)}">${esc(c.name)}</a></td><td data-l="株主"><b>${esc(r.holder)}</b></td><td data-l="今の割合">${m?'<b>'+m.pct+'%</b>':'<span class="meta">—</span>'}</td><td data-l="時点">${m?(m.asof?esc(m.asof)+'現在':'<span class="meta">表の日付は出典を見る'+(m.chk?'(確認日 '+esc(m.chk)+')':'')+'</span>'):'<span class="meta">'+esc(((r.segs.find(x=>x.k==='時点')||r.segs[0]||{}).t||'').slice(0,80))+'…</span>'}</td><td data-l="推移">${r.segs.length>1?'推移 '+(r.segs.length-1)+'件':''}</td></tr>`}).join('')}</tbody></table><p class="note">割合は各社の最新の開示の数字で、時点が会社ごとに違います。</p>`:'<p>なし</p>');
    if(past.length)out+=`<h3 class="ht-h">今は大株主として載っていない(過去の持ち分だけ): ${past.length}件</h3><p class="note">下の行は、いつの時点の持ち分かを書いてあります。今の大株主の数には入れていません。</p>`+T(past);
  }
  if(cc.length)out+=`<h3 class="ht-h">会社名が合った行: ${cc.length}件</h3>`+T(cc);
  htLastTxt=htSearchText(q,hh,cc,cm);
  out+=`<p><button type="button" id="htcopy">この検索結果をテキストでコピー</button> <span class="meta" id="htcopyst"></span></p>`;
  return out;
}
let htLastTxt='';
function htSearchText(q,hh,cc,cm){
  const L=['【大株主の推移】「'+q+'」の検索結果('+new Date().toLocaleDateString('ja-JP')+'時点の画面。出典は各行の元ページ)'],isNow=r=>r.segs.some(x=>x.k==='今')||!r.segs.some(x=>x.k==='過去');
  const line=([c,r])=>{const m=cm[c.key+'|'+r.holder];return '・'+c.name+' / '+r.holder+' / '+(m?m.pct+'%'+(m.asof?'('+m.asof+'現在)':'(表の日付は出典を見る)'):'—')+' / '+r.segs.filter(x=>x.k!=='今').map(x=>x.t).join(' ')};
  const now=hh.filter(([c,r])=>isNow(r)),past=hh.filter(([c,r])=>!isNow(r));
  if(now.length){L.push('■ 今の大株主として載っている会社('+[...new Set(now.map(([c])=>c.key))].length+'社)');now.forEach(x=>L.push(line(x)))}
  if(past.length){L.push('■ 今は載っていない(過去の持ち分だけ)');past.forEach(x=>L.push(line(x)))}
  if(cc.length){L.push('■ 会社名が合った行');cc.forEach(x=>L.push(line(x)))}
  return L.join('\n');
}
/* この会社が、ほかの会社に持っている株(大量保有報告書で確認。相手の会社の図がないもの。HOLDOUT は index.html) */
let HT_OUTK=null;
/* 図にすでにある出資の線(持つ側が上の会社)から、公式・開示・本人の出典がある線だけを時点つきで並べる。割合は、公式の出典がある線に書いてあるときだけ出し、なければ「割合は公表なし」。報道だけの線は入れない */
function htOutAuto(){
  const rows=[];
  Object.keys(COMPANIES).forEach(k=>{
    if(htSel&&htSel!==k)return;
    let d;try{d=DATA[k]()}catch(e){return}
    if(!d||!d.E)return;
    const nm={};d.N.forEach(n=>nm[n.id]=n);
    d.E.forEach(e=>{
      if(e.a!==d.center||(e.k!=='invest'&&e.k!=='invest2')||e.ho||e.bl&&/【時点】/.test(e.d||''))return;
      const tgt=nm[e.b];if(!tgt)return;
      const cfs=(e.src||[]).filter(x=>typeof DS!=='undefined'&&DS[x]).map(x=>({k:x,c:dsCf(x)}));
      const off=cfs.filter(x=>['o','f','s','公式','開示','本人'].includes(x.c));
      if(!off.length)return;
      const dd=String(e.d||'');
      const ptd=dd.indexOf('【時点】'),tail=ptd>=0?dd.slice(ptd):'';
      const base=/報道/.test(dd)?(tail&&!/報道/.test(tail)?tail:''):dd;  /* 報道の言葉が混ざる説明からは出さない。【時点】以降が公式の記載だけならそこから出す */
      const pm=base?base.match(/(?:約|最大)?\d+(?:\.\d+)?%/):null;
      rows.push({co:k,name:tgt.name,pct:pm?pm[0]+(/Class|クラス|A種|B種|議決権/.test(base)?'(種類・議決権の割合の記載を含む。説明を見てください)':''):'割合は公表なし',label:/報道/.test(e.label||'')?'出資':(e.label||'出資'),since:e.since,d:String(e.d||'').replace(/^\(\d{4}\/\d+\/\d+、出典で確認:\s*/,'(').slice(0,200),src:off.map(x=>x.k)});
    });
  });
  return rows;
}
function htOutHtml(){
  const esc=kkEsc,rows=(typeof HOLDOUT!=='undefined'?HOLDOUT:[]).filter(r=>!htSel||r[0]===htSel);
  const auto=htOutAuto();
  if(!rows.length&&!auto.length)return '';
  return (!rows.length?'':'<h3 class="ht-h">この会社が、ほかの会社に持っている株</h3><p class="note">相手の会社の図がないため、ここだけに載せています。書類(大量保有報告書)の時点つきです。</p><table class="ht"><thead><tr><th>持っている会社</th><th>相手・時点・割合</th><th>出典</th></tr></thead><tbody>'+rows.map(r=>{
    const src=r[4].filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`).join('<br>');
    const nm=(typeof COMPANIES!=='undefined'&&COMPANIES[r[0]])?COMPANIES[r[0]].name:r[0];
    return `<tr><td data-l="持っている会社"><b>${esc(nm)}</b></td><td data-l="相手・時点・割合"><b>${esc(r[1])}</b> ${esc(r[2])}<div class="ht-s">${esc(r[3])}</div></td><td data-l="出典" class="ht-src">${src}</td></tr>`}).join('')+'</tbody></table>')+(auto.length?`<details${htSel?' open':''}><summary class="ht-h"><b>図にある出資の線(公式・開示・本人の出典があるもの。${auto.length}件)</b></summary><p class="note">割合は、公式の出典がある線に書いてあるときだけ出しています。出ていないものは「割合は公表なし」です(報道の数字は並べていません)。未上場の会社への出資は、この欄が主になります。</p><table class="ht"><thead><tr><th>持っている会社</th><th>相手・割合・時点</th><th>出典</th></tr></thead><tbody>${auto.map(r=>{const src=r.src.map(k=>{const c2=dsCf(k);return `<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>${c2?' '+cfBadge(c2):''}`}).join('<br>');const nm0=(COMPANIES[r.co]||{}).name||r.co;return `<tr><td data-l="持っている会社"><b>${esc(nm0)}</b></td><td data-l="相手・割合・時点"><b>${esc(r.name)}</b> ${esc(r.pct)}${r.since?' ('+esc(r.since)+'年から)':''}<div class="ht-s">${esc(r.label)}。${esc(r.d)}</div></td><td data-l="出典" class="ht-src">${src}</td></tr>`}).join('')}</tbody></table></details>`:'');
}
/* 同じ運用会社が別の名前で並んでいる行を結び付ける(行は消さない。同じ会社の中で別名の行があるときだけ、小さな注記を付ける)。足すだけ */
const HT_SAME=[['vanguard','vanguardgroup','vanguardcapitalmanagement','vanguardportfoliomanagement'],['blackrock','blackrockinc'],['statestreet','statestreetcorporation'],['capitalresearchglobalinvestors','capitalresearchandmanagementcompany'],['fmr','fmrllc','fidelity']];
const htSameKey=h=>{const n=htN(h).replace(/(inc|llc|corporation|corp|company)$/,'');const g=HT_SAME.findIndex(a=>a.some(w=>htN(w).replace(/(inc|llc|corporation|corp|company)$/,'')===n));return g};
function htSameNote(c,r){
  const g=htSameKey(r.holder);if(g<0)return '';
  const o=c.rows.filter(x=>x!==r&&x.holder!==r.holder&&htSameKey(x.holder)===g).map(x=>x.holder);
  if(!o.length)return '';
  return '<div class="ht-s" style="opacity:.8">同じ運用会社グループの別名の行: '+[...new Set(o)].map(kkEsc).join('、')+'(行は消さず、別の届け出として並べています)</div>';
}

/* 国・年金の基金(2026/12/30追加): 大株主の表に載っている国の機関・年金基金を、表に書かれた名前のとおりにまとめる。別名を同じものとして結びつけない(「GOVERNMENT OF NORWAY」と「ノルウェー政府」は別の書き方として別々に出す) */
const HT_FUND_RE=/norway|ノルウェー|canada pension plan|ontario teachers|public sector pension|alberta investment|mubadala|temasek|wisconsin investment|california state teachers|new york state common|teacher retirement system|public employees retirement system|national pension|国民年金|年金積立金|government of|qatar|abu dhabi|kuwait|temasek|gic private|public investment|canada pension|calpers|california public|財務大臣|経済産業大臣|財務省|日本銀行|預金保険|政策投資銀行|産業革新|sovereign/i;
function htRenderFund(){
  const esc=kkEsc,by={};
  htCollect().forEach(c=>c.rows.forEach(r=>{if(HT_FUND_RE.test(r.holder)){(by[r.holder]=by[r.holder]||[]).push({c,r})}}));
  const mx=g=>Math.max(0,...g.rows.map(x=>x.r.pct||0));const groups=Object.keys(by).map(n=>({n,rows:by[n]})).sort(htFs==='p'?((a,b)=>mx(b)-mx(a)||(a.n<b.n?-1:1)):htFs==='a'?((a,b)=>a.n<b.n?-1:1):((a,b)=>b.rows.length-a.rows.length||(a.n<b.n?-1:1)));
  const badge=k=>`<span class="ht-b ht-${k==='今'?'now':k==='過去'?'past':'pt'}">${k==='今'?'今の持ち分':k==='過去'?'過去の持ち分':'時点'}</span>`;
  const ov={};Object.keys(by).forEach(h=>by[h].forEach(({c,r})=>{(ov[c.key]=ov[c.key]||{c,h:{}}).h[h]=r}));
  const ovl=Object.values(ov).filter(o=>Object.keys(o.h).length>=2).sort((a,b)=>Object.keys(b.h).length-Object.keys(a.h).length||(a.c.name<b.c.name?-1:1));
  const ovHtml=ovl.length?`<h3 class="ht-h">複数の基金・政府が持つ会社 <span class="meta">${ovl.length}社</span></h3><details><summary>一覧を開く(基金の数の多い順。名前は表に書かれたとおりで、別名の同一視はしていません)</summary><table class="ht"><thead><tr><th>会社</th><th>持っている基金・政府(割合の比べ)</th></tr></thead><tbody>${ovl.map(o=>`<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(o.c.key)}" data-hc="${esc(o.c.key)}">${esc(o.c.name)}</a></td><td data-l="基金">${Object.keys(o.h).length}件<div class="ht-cmp">${Object.keys(o.h).map(h=>{const r=o.h[h],v=r.pct||parseFloat(((r.label||'').match(/([0-9.]+)%/)||[])[1]);return `<div class="ht-cr"><span>${esc(h)}</span><b>${v?v+'%':'株数のみ'}${/13F|目安/.test(r.label||'')?'(目安)':''}</b></div>`}).join('')}</div></td></tr>`).join('')}</tbody></table></details>`:'';
  const gch=[];htCollect().forEach(c=>c.rows.forEach(r=>{if(!/GPIF/.test(r.holder))return;const t=r.raw||'';const m=t.match(/前年度末\(2025\/3\/31、GPIF公式Excel\)の保有は([\d,]+)株で、([\d,]+)株(増|減)\(([+-][\d.]+)%\)/),q=(r.label||'').match(/株式 ([\d,]+)株/);if(m&&q)gch.push({c,d:(m[3]==='増'?1:-1)*parseInt(m[2].replace(/,/g,'')),pc:m[4],q0:m[1],q1:q[1]})}));
  const gtab=(L,lb)=>`<h4 class="ht-h">${lb}</h4><table class="ht"><thead><tr><th>会社</th><th>株数の変化</th><th>前年度末→今(2026/3/31)</th></tr></thead><tbody>${L.map(x=>`<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(x.c.key)}" data-hc="${esc(x.c.key)}">${esc(x.c.name)}</a></td><td data-l="株数の変化">${x.d>0?'+':''}${x.d.toLocaleString()}株(${esc(x.pc)}%)</td><td data-l="前→今">${esc(x.q0)}株→${esc(x.q1)}株</td></tr>`).join('')}</tbody></table>`;
  const gInc=gch.filter(x=>x.d>0).sort((a,b)=>b.d-a.d).slice(0,10),gDec=gch.filter(x=>x.d<0).sort((a,b)=>a.d-b.d).slice(0,10);
  const gHtml=gch.length?`<h3 class="ht-h">GPIFの保有の増減(2025/3/31→2026/3/31) <span class="meta">${gch.length}社で比較</span></h3><p class="note">GPIF公式の保有全銘柄Excelの2年分の比べです。<b>株数の変化量の順</b>で、もとの保有が小さい会社の大きな比率の動きが目立ちすぎないようにしています。株式分割などの可能性がある会社は増減を出していません。</p><details><summary>増やした上位10社・減らした上位10社を開く</summary>${gtab(gInc,'増やした(株数の増加が大きい順)')}${gtab(gDec,'減らした(株数の減少が大きい順)')}</details>`:'';
  const tlHtml=(()=>{if(typeof GPIFTL==='undefined')return'';const A=GPIFTL.asof,up=[],dn=[];let flg=0,tot=0;
    GPIFTL.rows.forEach(r=>{const sf=r[5]||[1,1,1],f=sf[0]*sf[1]*sf[2],q=[r[1]*sf[0]*sf[1]*sf[2],r[2]*sf[1]*sf[2],r[3]*sf[2],r[4]];if(q.some(v=>!v))return;tot++;const st=[1,2,3].map(i=>q[i]/q[i-1]);
      if(st.some(x=>x>=1.8||x<=0.55)){flg++;return}
      const o={n:r[0],q,f,note:r[6]||'',raw:[r[1],r[2],r[3],r[4]],d:q[3]-q[0],pc:(q[3]/q[0]-1)*100};
      if(st.every(x=>x>1))up.push(o);else if(st.every(x=>x<1))dn.push(o)});
    up.sort((a,b)=>b.d-a.d);dn.sort((a,b)=>a.d-b.d);const fm=x=>x.toLocaleString();
    const tb=(L,lb)=>`<h4 class="ht-h">${lb} <span class="meta">${L.length}社</span></h4><table class="ht"><thead><tr><th>会社</th>${A.map(d=>`<th>${d}</th>`).join('')}<th>3年の変化</th><th>分割の換算</th></tr></thead><tbody>${L.slice(0,10).map(x=>`<tr><td data-l="会社">${esc(x.n)}</td>${x.q.map((v,i)=>`<td data-l="${A[i]}">${fm(v)}株</td>`).join('')}<td data-l="3年の変化">${x.d>0?'+':''}${fm(x.d)}株(${x.pc>0?'+':''}${x.pc.toFixed(1)}%)</td><td data-l="分割の換算">${x.f>1?'換算済('+esc(x.note)+'。元の数: '+x.raw.slice(0,3).map(fm).join('→')+')':'なし'}</td></tr>`).join('')}</tbody></table>`;
    return `<h3 class="ht-h">GPIFの3年の推移(${A[0]}→${A[3]}) <span class="meta">${tot}社で比較</span></h3><p class="note">GPIF公式の保有全銘柄Excel(各年度末=3/31)4年分で、<b>3年続けて増やした会社・3年続けて減らした会社</b>を株数の変化量の順に10社ずつ出します(全体の件数は見出しのとおり)。株数が1年で1.8倍以上・0.55倍以下に動いた会社(株式分割などの可能性)${flg}社は、倍率を開示で確かめられていないため入れていません。有価証券報告書で分割の日と倍率を確かめ、GPIFの株数がその分割で動いていた43社は、古い年の株数を換算して比べています(右の列に分割の日と倍率、元の数を出します)。確かめられていない分割は換算していません。</p><details><summary>増やし続けた上位10社・減らし続けた上位10社を開く</summary>${tb(up,'3年続けて増やした(変化量の大きい順)')}${tb(dn,'3年続けて減らした(変化量の大きい順)')}</details>`})();
  const tlUs=(()=>{if(typeof GPIFTLUS==='undefined')return'';const A=GPIFTLUS.asof,up=[],dn=[];let flg=0,tot=0;
    GPIFTLUS.rows.forEach(r=>{const sf=r[5]||[1,1,1],f=sf[0]*sf[1]*sf[2],raw=r.slice(1,5),q=[raw[0]*sf[0]*sf[1]*sf[2],raw[1]*sf[1]*sf[2],raw[2]*sf[2],raw[3]];if(raw.some(v=>!v))return;tot++;const st=[1,2,3].map(i=>q[i]/q[i-1]);
      if(st.some(x=>x>=1.4||x<=0.7)){flg++;return}
      const o={n:r[0],q,f,raw,note:r[6]||'',d:q[3]-q[0],pc:(q[3]/q[0]-1)*100};
      if(st.every(x=>x>1))up.push(o);else if(st.every(x=>x<1))dn.push(o)});
    up.sort((a,b)=>b.d-a.d);dn.sort((a,b)=>a.d-b.d);const fm=x=>x.toLocaleString();
    const tb=(L,lb)=>`<h4 class="ht-h">${lb} <span class="meta">${L.length}社</span></h4><table class="ht"><thead><tr><th>会社(GPIFの表記)</th>${A.map(d=>`<th>${d}</th>`).join('')}<th>3年の変化</th><th>分割の換算</th></tr></thead><tbody>${L.slice(0,10).map(x=>`<tr><td data-l="会社">${esc(x.n)}</td>${x.q.map((v,i)=>`<td data-l="${A[i]}">${fm(v)}株</td>`).join('')}<td data-l="3年の変化">${x.d>0?'+':''}${fm(x.d)}株(${x.pc>0?'+':''}${x.pc.toFixed(1)}%)</td><td data-l="分割の換算">${x.f>1?'換算済('+esc(x.note)+'。元の数: '+x.raw.slice(0,3).map(fm).join('→')+')':'なし'}</td></tr>`).join('')}</tbody></table>`;
    return `<h3 class="ht-h">GPIFの米国株の3年の推移(${A[0]}→${A[3]}) <span class="meta">${tot}社で比較</span></h3><p class="note">GPIF公式の保有全銘柄Excelの外国株式のうち米国の銘柄を、日本株と同じく年度末(3/31)4年分で比べ、<b>3年続けて増やした・減らした会社</b>を株数の変化量の順に10社ずつ出します。会社がSECに出した10-K・10-Qの「株式分割の比率」(XBRL)で分割の倍率を確かめ、GPIFの株数がその分割で動いていた会社は古い年の株数を換算して比べています(右の列に出します)。確かめられない会社のうち、1年で1.4倍以上・0.7倍以下に動いた会社(分割の可能性)${flg}社は入れていません(分割ではない大きな売買も外れます)。</p><details><summary>米国株で増やし続けた上位10社・減らし続けた上位10社を開く</summary>${tb(up,'3年続けて増やした(変化量の大きい順)')}${tb(dn,'3年続けて減らした(変化量の大きい順)')}</details>`})();
  const tl13=(()=>{if(typeof P13TL==='undefined')return'';const A=P13TL.asof,by={};let flg=0,tot=0;
    P13TL.rows.forEach(r=>{const sf=r[5]||[1,1,1],raw=r[4],q=[raw[0]*sf[0]*sf[1]*sf[2],raw[1]*sf[1]*sf[2],raw[2]*sf[2],raw[3]];tot++;const st=[1,2,3].map(i=>q[i]/q[i-1]);if(st.some(x=>x>=1.4||x<=0.7)){flg++;return}
      const o={c:r[0],n:r[1],q,sp:sf[0]*sf[1]*sf[2]>1?r[6]:'',d:q[3]-q[0],pc:(q[3]/q[0]-1)*100,dir:st.every(x=>x>1)?1:st.every(x=>x<1)?-1:0};if(!o.dir)return;(by[r[3]]=by[r[3]]||[]).push(o)});
    const fm=x=>x.toLocaleString();
    const tb=(f,L)=>{const u=L.filter(x=>x.dir>0).sort((a,b)=>b.d-a.d).slice(0,5),d=L.filter(x=>x.dir<0).sort((a,b)=>a.d-b.d).slice(0,5);
      const rw=(x,lb)=>`<tr><td data-l="向き">${lb}</td><td data-l="会社"><a href="#hold/${encodeURIComponent(x.c)}" data-hc="${esc(x.c)}">${esc(x.n)}</a></td>${x.q.map((v,i)=>`<td data-l="${A[i]}">${fm(v)}株</td>`).join('')}<td data-l="3年の変化">${x.d>0?'+':''}${fm(x.d)}株(${x.pc>0?'+':''}${x.pc.toFixed(1)}%)${x.sp?'<br><span class="meta">換算済: '+esc(x.sp)+'</span>':''}</td></tr>`;
      return `<h4 class="ht-h">${esc(f)} <span class="meta">増やし続け${L.filter(x=>x.dir>0).length}社・減らし続け${L.filter(x=>x.dir<0).length}社</span></h4><table class="ht"><thead><tr><th>向き</th><th>会社</th>${A.map(x=>`<th>${x}</th>`).join('')}<th>3年の変化</th></tr></thead><tbody>${u.map(x=>rw(x,'増')).join('')}${d.map(x=>rw(x,'減')).join('')}</tbody></table>`};
    return `<h3 class="ht-h">ほかの基金の3年の推移(13F。${A[0]}→${A[3]}の4時点) <span class="meta">${Object.keys(by).length}基金</span></h3><p class="note">13Fは四半期ごとの報告ですが、ここでは<b>毎年9/30現在の4回分(${A.join('・')})</b>を比べています(3年分の変化)。4回とも載っている会社のうち、3回続けて増えた・減った会社を、基金ごとに株数の変化量の順で5社ずつ出します。会社がSECに出した10-K・10-Qの「株式分割の比率」(XBRL)で分割の倍率を確かめられた会社は、古い時点の株数を換算して比べています(行の右に「換算済」と出します)。確かめられない会社のうち、1年で1.4倍以上・0.7倍以下に動いた行(${flg}行)は入れていません。13Fが4回分そろわない基金(QIA・Mubadala・Kuwait)と、13Fに2銘柄しかないWSIBは出ません。対象は相関図にある米国の会社だけです。</p><details><summary>基金ごとの増やし続け・減らし続けを開く</summary>${Object.keys(by).map(f=>tb(f,by[f])).join('')}</details>`})();
  const tlQ=(()=>{if(typeof P13Q==='undefined')return'';const A=P13Q.asof,by={};let flg=0;
    P13Q.rows.forEach(r=>{const q=r[4],x=q[1]/q[0];if(x>=1.4||x<=0.7){flg++;return}(by[r[3]]=by[r[3]]||[]).push({c:r[0],n:r[1],q,d:q[1]-q[0],pc:(x-1)*100})});
    const fm=v=>v.toLocaleString();
    const tb=(f,L)=>{const u=L.filter(x=>x.d>0).sort((a,b)=>b.d-a.d).slice(0,3),d=L.filter(x=>x.d<0).sort((a,b)=>a.d-b.d).slice(0,3);
      const rw=(x,lb)=>`<tr><td data-l="向き">${lb}</td><td data-l="会社"><a href="#hold/${encodeURIComponent(x.c)}" data-hc="${esc(x.c)}">${esc(x.n)}</a></td><td data-l="${A[0]}">${fm(x.q[0])}株</td><td data-l="${A[1]}">${fm(x.q[1])}株</td><td data-l="変化">${x.d>0?'+':''}${fm(x.d)}株(${x.pc>0?'+':''}${x.pc.toFixed(1)}%)</td></tr>`;
      return `<h4 class="ht-h">${esc(f)} <span class="meta">増えた${L.filter(x=>x.d>0).length}社・減った${L.filter(x=>x.d<0).length}社</span></h4><table class="ht"><thead><tr><th>向き</th><th>会社</th><th>${A[0]}</th><th>${A[1]}</th><th>前回からの変化</th></tr></thead><tbody>${u.map(x=>rw(x,'増')).join('')}${d.map(x=>rw(x,'減')).join('')}</tbody></table>`};
    return `<h3 class="ht-h">ほかの基金の前回の四半期との比べ(13F。${A[0]}→${A[1]}) <span class="meta">${Object.keys(by).length}基金</span></h3><p class="note">13Fの最新の四半期(${A[1]})と、1つ前の四半期(${A[0]})の保有株数を比べ、基金ごとに株数の変化量が大きい会社を増えた・減った3社ずつ出します。分割の換算はしていないため、1.4倍以上・0.7倍以下に動いた行(${flg}行)は入れていません。対象は相関図にある米国の会社だけで、2回分そろわない基金は出ません。</p><details><summary>基金ごとの前回との比べを開く</summary>${Object.keys(by).map(f=>tb(f,by[f])).join('')}</details>`})();
  const body=gHtml+tlHtml+tlUs+tl13+tlQ+ovHtml+groups.map(g=>{
    const pv0=x=>x.r.pct||parseFloat(((x.r.label||'').match(/([0-9.]+)%/)||[])[1])||0;const rows=g.rows.slice().sort((a,b)=>pv0(b)-pv0(a)).map(({c,r})=>{
      const src=r.src.filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`).join('<br>');
      return `<tr><td data-l="会社"><a href="#hold/${encodeURIComponent(c.key)}" data-hc="${esc(c.key)}">${esc(c.name)}</a></td><td data-l="時点・割合">${r.segs.map(s=>`<div class="ht-s">${badge(s.k)} ${esc(s.t)}</div>`).join('')}</td><td data-l="出典" class="ht-src">${src}</td></tr>`}).join('');
    const rr=rows.match(/<tr>[\s\S]*?<\/tr>/g)||[],th='<table class="ht"><thead><tr><th>会社</th><th>時点・割合</th><th>出典</th></tr></thead><tbody>';
    const top=rr.slice(0,10).join(''),rest=rr.slice(10).join('');
    const pv=x=>x.r.pct||parseFloat(((x.r.label||'').match(/([0-9.]+)%/)||[])[1])||0;const bs=g.rows.filter(x=>pv(x)>0).slice().sort((a,b)=>pv(b)-pv(a)).slice(0,10),bm=Math.max(0.0001,...bs.map(pv));
    const bars=bs.length?`<div class="ht-bars" aria-label="割合の大きい上位${bs.length}社の棒グラフ">${bs.map(x=>`<div class="ht-bar"><span class="ht-bn">${esc(x.c.name)}</span><span class="ht-bt"><i style="width:${Math.max(2,pv(x)/bm*100).toFixed(1)}%"></i></span><span class="ht-bv">${pv(x)}%${/13F/.test(x.r.label||'')?'(目安)':''}</span></div>`).join('')}</div>`:'';
    return `<h3 class="ht-h">${esc(g.n)} <span class="meta">${g.rows.length}社(割合の大きい上位10社を表示)</span></h3>${bars}${th}${top}</tbody></table>`+(rest?`<details><summary>残り${rr.length-10}社を見る</summary>${th}${rest}</tbody></table></details>`:'')}).join('');
  const fb=(m,lb)=>`<button type="button" data-fs="${m}" aria-pressed="${htFs===m}">${lb}</button>`;
  return `<p class="note">大株主の表に載っている国の機関・年金基金・政府を、<b>表に書かれた名前のとおり</b>にまとめました。<b>米国の州の年金(13F由来)の割合は目安</b>です(13Fの四半期末の株数÷会社の最新の発行済み株数で、日付が違い、5%を超える大株主の届け出ではありません)。同じ基金が別の書き方(英語・日本語・国ごとの呼び名)で載っていても、同じものとは決めつけず、別々に並べています(取り違えを避けるため)。並べ方: ${fb('n','社数の多い順')}${fb('p','割合の大きい順')}${fb('a','名前順')}</p>${body||'<p>まだありません</p>'}`;
}
function htRender(){
  const esc=kkEsc,L=htCollect();
  const list=L.filter(c=>!htSel||c.key===htSel);
  const _hs=htSel;htSel='';const _ao=htOutAuto();htSel=_hs;const _ex={};_ao.forEach(r=>{if(!L.some(c=>c.key===r.co))_ex[r.co]=(_ex[r.co]||0)+1});
  const opts='<option value="">すべての会社('+L.length+'社)</option>'+L.map(c=>`<option value="${esc(c.key)}"${c.key===htSel?' selected':''}>${esc(c.name)}(${c.rows.length})</option>`).join('')+Object.keys(_ex).map(k=>`<option value="${esc(k)}"${k===htSel?' selected':''}>${esc((COMPANIES[k]||{}).name||k)}(持っている株 ${_ex[k]})</option>`).join('');
  const badge=k=>`<span class="ht-b ht-${k==='今'?'now':k==='過去'?'past':'pt'}">${k==='今'?'今の持ち分':k==='過去'?'過去の持ち分':'時点'}</span>`;
  const tbl=c=>`<h3 class="ht-h">${esc(c.name)}</h3><table class="ht"><thead><tr><th>株主</th><th>時点・割合</th><th>出典</th></tr></thead><tbody>`+c.rows.map(r=>{
    const src=r.src.filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>{const c2=dsCf(k);return `<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>${c2?' '+cfBadge(c2):''}`}).join('<br>');
    return `<tr><td data-l="株主"><b>${esc(r.holder)}</b>${htSameNote(c,r)}</td><td data-l="時点・割合">${r.segs.map(s=>`<div class="ht-s">${badge(s.k)} ${esc(s.t)}</div>`).join('')}</td><td data-l="出典" class="ht-src">${src||'<span class="meta">出典の記録なし</span>'}</td></tr>`}).join('')+'</tbody></table>';
  const mbtn=(m,lb)=>`<button type="button" data-hm="${m}" aria-pressed="${htMode===m}">${lb}</button>`;
  FEEDEL.innerHTML=`<style>.ht-cmp{margin-top:4px}.ht-cr{display:flex;justify-content:space-between;gap:8px;font-size:12px;border-bottom:1px dotted var(--line,#ddd);padding:1px 0}.ht-bars{margin:6px 0 10px}.ht-bar{display:grid;grid-template-columns:minmax(80px,30%) 1fr 84px;gap:8px;align-items:center;font-size:12px;margin:2px 0}.ht-bn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ht-bt{background:var(--line,#ddd);border-radius:3px;height:8px;display:block;overflow:hidden}.ht-bt i{display:block;height:100%;background:var(--active,#2a6)}.ht-bv{text-align:right}
.ht{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}.ht th,.ht td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
.ht-ne{table-layout:auto}.ht-ne th:nth-child(n){width:auto}.ht th:nth-child(1){width:16%}.ht th:nth-child(3){width:30%}.ht-h{margin:16px 0 6px;font-size:15px}.ht-s{margin:0 0 6px}
.ht-b{display:inline-block;font-size:11px;padding:0 6px;border-radius:8px;border:1px solid var(--line);white-space:nowrap}
.ht-now{background:var(--active);color:var(--bg);border-color:var(--active)}.ht-past{background:var(--deal);color:var(--bg);border-color:var(--deal)}.ht-pt{background:none}
.ht-src a{display:inline-block;margin-bottom:3px}.htbar{margin:6px 0 10px}.htm button{margin-right:6px}.htm button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}.htbar select{max-width:100%}
@media(max-width:640px){.ht,.ht thead,.ht tbody,.ht tr,.ht td{display:block;width:100%}.ht thead{display:none}.ht tr{border-top:1px solid var(--line);padding:6px 0}.ht td{border:0;padding:3px 0}.ht td::before{content:attr(data-l);display:block;font-size:11px;color:var(--mute,var(--fg));opacity:.7}}
</style>
<p class="note">会社ごとに、大株主の持ち分の移り変わりを表にしました。「今の持ち分」は最新の開示、「過去の持ち分」は今は載っていない分、「時点」は年ごとの数字の比べです。どれも公式の資料で確かめたものだけで、出典も付けています。株数が同じで割合だけ変わっているときは、分母(発行済み株式数)の違いです。</p>
${HT_GUIDE}
${HT_VG}
<div class="htbar"><label>株主・会社を探す <input id="htq" type="search" value="${esc(htQ)}" placeholder="例: トヨタ / Toyota / 柳井 / Vanguard" style="max-width:100%"></label></div>
<div class="htbar"><span class="htm">${mbtn('co','会社ごとの表')}${mbtn('cmp','会社どうしの比べ')}${mbtn('ne','載った・消えた')}${mbtn('ppl','人ごと')}${mbtn('top','個人の持ち分ランキング')}${mbtn('cf','確かめた割合')}${mbtn('fund','国・年金の基金')}</span> ${htMode==='co'?`<label>会社 <select id="htsel" aria-label="会社を選ぶ">${opts}</select></label>`:''}</div>
<div id="htbody">${htQ?htSearchHtml(htQ):htMode==='co'?((list.map(tbl).join('')||(htSel?'':'<p>まだありません</p>'))+htOutHtml()):htMode==='ne'?htRenderNe():htMode==='ppl'?htRenderPpl():htMode==='top'?htRenderTop():htMode==='cf'?htRenderCf():htMode==='fund'?htRenderFund():htRenderCmp()}</div>`;
  const hq=document.getElementById('htq');const bindCopy=()=>{const b=document.getElementById('htcopy');if(!b)return;b.addEventListener('click',async()=>{const st=document.getElementById('htcopyst');try{await navigator.clipboard.writeText(htLastTxt);st.textContent='コピーしました'}catch(e){const ta=document.createElement('textarea');ta.value=htLastTxt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');st.textContent='コピーしました'}catch(x){st.textContent='コピーできませんでした'}ta.remove()}})};bindCopy();if(hq)hq.addEventListener('input',e=>{htQ=e.target.value.trim();const body=document.getElementById('htbody');body.innerHTML=htQ?htSearchHtml(htQ):'';if(!htQ){htRender();document.getElementById('htq').focus()}else{bindHc();bindCopy()}});
  function bindHc(){FEEDEL.querySelectorAll('a[data-hc]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();htQ='';htSel=a.dataset.hc;htMode='co';htRender()}))}
  FEEDEL.querySelectorAll('button[data-hm]').forEach(b=>b.addEventListener('click',()=>{htMode=b.dataset.hm;htRender()}));FEEDEL.querySelectorAll('button[data-fs]').forEach(b=>b.addEventListener('click',()=>{htFs=b.dataset.fs;htRender()}));
  const hpp=document.getElementById('htpp');if(hpp)hpp.addEventListener('keydown',e=>{if(e.key==='Enter'){htPp=hpp.value;htRender();setTimeout(()=>{const x=document.getElementById('htpp');if(x)x.focus()},0)}});
  const hgt=document.getElementById('httag');if(hgt)hgt.addEventListener('change',e=>{htTag=e.target.value;htRender()});
  const hcf=document.getElementById('htcfs');if(hcf)hcf.addEventListener('change',e=>{htCfSort=e.target.value;htRender()});
  const hgc=document.getElementById('htcty');if(hgc)hgc.addEventListener('change',e=>{htCty=e.target.value;htRender()});
  const hpm=document.getElementById('htpmin');if(hpm)hpm.addEventListener('change',e=>{htPmin=e.target.value;htRender()});
  const hs2=document.getElementById('htsort');if(hs2)hs2.addEventListener('change',e=>{htSort=e.target.value;htRender()});
  const hw=document.getElementById('htwin');if(hw)hw.addEventListener('change',e=>{htWin=e.target.value;htRender()});
  FEEDEL.querySelectorAll('a[data-hc]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();htSel=a.dataset.hc;htMode='co';htRender()}));
  const hs=document.getElementById('htsel');if(hs)hs.addEventListener('change',e=>{htSel=e.target.value;try{history.replaceState(null,'','#hold'+(htSel?'/'+encodeURIComponent(htSel):''))}catch(x){}htRender()});
}
