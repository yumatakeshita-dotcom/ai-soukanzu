/* ===== 出資の一覧(2026/11/20追加) =====
   「どの企業が、どの企業に出資しているか」を、会社(や人)を選んで見る画面。
   データは持たず、開いたときに本体の相関図(DATA)から cmBuild()(data/common.js)でまとめる。
   毎日の更新・調査の新着がそのまま反映される。出資の線(invest・invest2)だけを使う。
   本体(index.html)からは showInvest(名前) を呼ぶだけ。 */
let invSel=-1;
let invCo=false; /* 2026/12/29: 人を選んだとき、経営する会社の出資(本人の出資ではない)も下に分けて出す */
let invWho='all'; /* 2026/12/29: 出資している側の種類 all=すべて / p=個人だけ / c=会社・ファンドなどだけ(「出資している」の欄だけに効く) */
let invFlt='all'; /* 表示の絞り込み(2026/12/28追加): all=すべて(今までの表示) / src=出典のあるもの / off=公式・開示で確かめたものだけ */
/* 2026/12/29: hold=大株主の線だけ(会社の開示資料の株主の表で確かめたもの。出典の名前で見分ける) */
const INV_HOLDKEY=/^(yh_|us_\d|samsung_dart|tencent_ar|zhipu_ar|tsmc_20f|skh_|asml_20f|arm_20f|nv_dart|kk_dart|hm_dart|xm_ar|lv_ar|um_20f|bd_20f|hh_sh|ba_20f|sb_sr|sb_ir)/;
/* 個人か(2026/12/29): 合成した図の点には「個人」の区別がないので、名前の形から目安で分ける。点の種類が「人」なら個人。
   会社の言葉(Capital・Ventures・Fund・Holdings・株式会社・銀行・財団など)を含めば会社。残りで「カタカナ名(・つき)」「漢字2〜4字」「英字2〜3語」の形なら個人とみなす。出典のある判定ではない */
const INV_CORP=/capital|ventures?|partners|fund|holdings?|group|trust|bank|inc\b|corp|llc|ltd|plc|\bco\b|company|foundation|invest|equity|labs?|technolog|systems|management|advisors?|asset|insurance|securities|bridge|\bsa\b|\bag\b|gmbh|national|pension|sovereign|university|global|catalyst|horowitz|andreessen|lake|point|innovation|collective|baillie|gifford|rowe|templeton|pioneering|club|india|europe|brook|mantle|pershing|square|target|nazca|mountain|layer|clinic|endowment|state farm|warburg|telekom|materia|prima|van eck|harris|portfolio|vanguard|didi|electronics|electric|entertainment|interactive|life|heavy|devices|micro|kleiner|expeditions|alternatives|sachs|goldman|silver|third|general|tiger|sequoia|financial|initiative|queensland|australia|government|ministry|tech|first|market|hunt|news|viki|bundle|park|commons|mobility|health|enterprise|value|limited|nominees|hill|グローバル|バイオ|サイエンシズ|インベストメンツ|カタリスト|ホロウィッツ|パーキンス|テクノロジ|エンターテインメント|インタラクティ|インテラクティ|スタジオ|サービス|ブラザーズ|ラボラトリー|サイエンス|サイエンティフィック|インベストメント|コーポレーション|ネットワーク|リーグ|センター|ジェネラル|エレクトリック|ウォーター|リテイリング|ラウンド|ブレイン|コンピューティング|ピクチャーズ|デバイセズ|ハサウェイ|エンド|インドネシア|クイーンズランド|ヘルス|ファースト|ツー|キャリード|ケイ・エス|ティ・ティ|ファンド|キャピタル|インターナショナル|ゴールドマン|サックス|ソニー|トヨタ|鉄道|倉庫|産業|交通|水|県|市|政府|大臣|社$|ベンチャー|ホールディング|グループ|株式会社|銀行|信託|財団|証券|保険|投資|基金|大学|機構|生命|商事|電機|電気|自動車|パートナーズ|カンパニー|\(.*(ファンド|旧).*\)/i;
/* 人物カード(PERSONAL)・人として載っている点の名前に一致すれば確実に個人(2026/12/29)。表記は日本語・英語どちらでも */
const invNm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s　.,・()（）]/g,'');
let INV_PSET=null;
function invPersonSet(){if(INV_PSET)return INV_PSET;const S=new Set(),add=x=>{if(x)S.add(invNm(x))};
  try{CG.nodes.forEach(n=>{if(n.t==='p'){add(n.n);add(n.en)}})}catch(e){}
  try{if(typeof PERSONAL!=='undefined')Object.keys(PERSONAL).forEach(k=>{add(k);})}catch(e){}
  return INV_PSET=S}
function invIsPerson(e){const n=CG.nodes[e.a];if(n.t==='p')return true;if(n.t!=='i')return false;const s=String(n.n||'').trim();if(!s)return false;
  try{if(invPersonSet().has(invNm(s)))return true}catch(x){}
  if(INV_CORP.test(s))return false;
  return s.length>=6&&/^[ァ-ヶー]{1,12}(・[ァ-ヶー]{1,12}){1,3}$/.test(s)||/^[A-Z][a-z.'-]+( [A-Z]\.?)?( [A-Z][a-z.'-]+){1,2}$/.test(s)}
function invIsHold(e){return e.label==='大株主'||(e.src||[]).some(k=>INV_HOLDKEY.test(k))}
function invKeep(e){if(invFlt==='all')return true;if(invFlt==='hold')return invIsHold(e);if(invFlt==='src')return !!(e.src&&e.src.length);const c=invCfName(e);return c==='o'||c==='f'||c==='公式'||c==='開示'}
function invCfName(e){if(!e.src||typeof DS==='undefined')return '';let best='';e.src.forEach(k=>{const c=DS[k]?dsCf(k):'';if(c&&(CFRANK[c]||0)>(CFRANK[best]||0))best=c});return best}
/* data/investsrc.js の出典を、名前が合う出資の線に足す(足すだけ。すでにある出典・説明は消さない。2026/11/21) */
function invApplySrc(G){
  if(G._invsrc||typeof INVSRC==='undefined')return;G._invsrc=1;
  if(typeof DS!=='undefined'&&typeof INVSRC_DS!=='undefined')Object.keys(INVSRC_DS).forEach(k=>{if(!DS[k])DS[k]=INVSRC_DS[k]});
  const nm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s　\.\,・()（）]/g,'').replace(/(inc|corp|corporation|株式会社|holdings|group|グループ)$/,'');
  const by=new Map();G.nodes.forEach((n,i)=>{const k=nm(n.n);if(!by.has(k))by.set(k,[]);by.get(k).push(i)});
  const ix=new Map();G.edges.forEach(e=>{if(e.k==='invest'||e.k==='invest2')ix.set(e.a+'|'+e.b,e)});
  INVSRC.forEach(r=>{const A=by.get(nm(r[0]))||[],B=by.get(nm(r[1]))||[];
    A.forEach(a=>B.forEach(b=>{const e=ix.get(a+'|'+b);if(!e)return;
      e.src=(e.src||[]).slice();(r[2]||[]).forEach(k=>{if(e.src.indexOf(k)<0)e.src.push(k)});
      if(r[6]&&!e.y)e.y=String(r[6]);   /* 2026/12/29: 出典で確かめた年(7番目)を「時点」に。すでに年がある線は変えない */
      if(!e.ed&&r[3])e.ed=r[3]+(r[4]?'('+r[4]+'、出典で確認)':'')}))});
}
/* 人が創業・経営している会社の出資(本人の出資ではない)を、会社ごとに分けて出す(2026/12/29) */
function invCoHtml(G,o2,pi){const cos=new Map();
  (G.adj[pi]||[]).forEach(([j,ei])=>{const e=G.edges[ei];if(!(e.k==='member'||e.k==='link'))return;if(!/CEO|創業|会長|社長|共同創業/.test(e.l||''))return;const n=G.nodes[j];if(n&&n.t!=='p')cos.set(j,e)});
  let h='';cos.forEach((e,j)=>{const L=(o2[j]||[]).filter(invKeep);if(!L.length)return;
    h+=`<h4 style="margin:14px 0 4px;font-size:14px">${cmName(j)} の出資(本人ではなく会社の出資)<span class="cm-k"> ${L.length}件</span></h4><p class="meta" style="margin:0 0 4px">${cmEsc(G.nodes[pi].n)}の関わる会社(線の説明: ${cmEsc(e.l||'在籍')})です。本人の出資とは分けています。</p><ul class="cm-l">${invRows(L,x=>x.b)}</ul>`});
  return h||'<p class="meta">経営する会社の出資の線は、相関図にありません。</p>'}
function invEdges(){
  const G=cmBuild();
  if(G._inv)return G._inv;
  const inc=G.nodes.map(()=>[]),out=G.nodes.map(()=>[]);
  invApplySrc(G);
  try{cmMarkRev(G)}catch(x){}
  G.edges.forEach(e=>{if(e.k!=='invest'&&e.k!=='invest2')return;out[e.a].push(e);inc[e.b].push(e)});
  return G._inv={inc,out};
}
/* 線の出典のうち一番確かなものの印(公式・開示・本人・報道) */
function invCf(e){
  if(!e.src||typeof DS==='undefined')return '';
  let best='';e.src.forEach(k=>{const c=DS[k]?dsCf(k):'';if(c&&(CFRANK[c]||0)>(CFRANK[best]||0))best=c});
  return best?cfBadge(best):'';
}
function invYear(e){return Number(String(e.y||'').slice(0,4))||0}
function invRows(list,otherOf){
  const rows=list.slice().sort((x,y)=>invYear(y)-invYear(x)||(y.l?1:0)-(x.l?1:0));
  return rows.map(e=>{const i=otherOf(e);
    const rv=e.rv?`<small class="inv-rv">⚠ 向きが逆の可能性があります: ${cmEsc(CM_REV_WHY[e.rv])}(元の線は残しています)</small>`:'';
    return `<li${e.rv?' class="inv-rvli"':''}><span style="display:block">${cmName(i)} <span class="cm-k">${cmTypeLabel(i)}</span>${e.l?` <b class="inv-l">${cmEsc(e.l)}</b>`:''}${e.y?` <span class="cm-y">${cmEsc(e.y)}年〜</span>`:''} ${invCf(e)}</span>${rv}${e.ed?`<small class="cm-d">${cmEsc(e.ed)}</small>`:''}${e.src&&e.src.length?cmSrc(e):'<small class="cm-src">出典の記録なし(相関図の線のみ)</small>'}</li>`}).join('');
}
function invTop(){
  const G=cmBuild(),{inc,out}=invEdges();
  const pick=(arr)=>G.nodes.map((n,i)=>({i,c:arr[i].length})).filter(x=>x.c>0&&!G.nodes[x.i].pas).sort((a,b)=>b.c-a.c).slice(0,30);
  return {inv:pick(out),to:pick(inc)};
}
function showInvest(q){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='出資の一覧';document.title='出資の一覧';
  document.getElementById('note').textContent='';
  const G=cmBuild();
  /* 2026/12/28: 切り替えと選んだ会社をリンクで共有できる。形は #invest/all|src|off/会社名(省くと今までどおり) */
  if(typeof q!=='string'||!q){const hp=(location.hash||'').slice(1).split('/');if(hp[0]==='invest'&&hp.length>1){if(['all','src','off','hold'].includes(hp[1]))invFlt=hp[1];if(hp[2]){try{const nmq=decodeURIComponent(hp.slice(2).join('/')),i=cmPick(nmq);if(i>=0)invSel=i}catch(x){}}}}
  if(typeof q==='string'&&q){const i=cmPick(q);invSel=i}
  FEEDEL.innerHTML=`<style>
  .inv-f{position:relative;max-width:560px;display:grid;gap:4px}.inv-f label{font-size:12px;color:var(--muted)}
  .inv-f input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit;font-size:16px}
  .inv-sug{position:absolute;left:0;right:0;top:100%;z-index:20;margin:2px 0 0;padding:4px;list-style:none;background:var(--surface);border:1px solid var(--line);border-radius:8px;max-height:280px;overflow:auto;box-shadow:0 8px 24px rgba(0,0,0,.18)}
  .inv-sug li{padding:6px 10px;border-radius:6px;cursor:pointer;display:flex;gap:8px;align-items:baseline;min-width:0}
  .inv-sug li:hover{background:var(--soft)}.inv-sug small{color:var(--muted);margin-left:auto;font-size:11px;white-space:nowrap}
  .inv-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:16px}
  .inv-cols>section{min-width:0}.inv-cols h3{margin:0 0 4px;font-size:15px}.inv-cols>section>p{margin:0 0 8px;font-size:13px;color:var(--muted)}
  .inv-l{color:var(--invest)}
  .inv-rvli{opacity:.8}.inv-rv{display:block;color:var(--muted);font-size:12px;text-decoration:underline dotted;text-underline-offset:2px}
  .inv-flt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0 0;font-size:13px;color:var(--muted)}
  .inv-flt button{font:inherit;font-size:13px;padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--fg);cursor:pointer}
  .inv-flt button[aria-pressed="true"]{background:var(--active);border-color:var(--active);color:var(--bg)}
  .inv-top{list-style:none;margin:0;padding:0;display:grid;gap:4px}
  .inv-top li{display:flex;gap:8px;align-items:baseline;border-bottom:1px solid var(--line);padding:4px 0;min-width:0}
  .inv-top button{font:inherit;background:none;border:0;color:var(--active);cursor:pointer;padding:0;text-align:left;font-weight:700;overflow-wrap:anywhere}
  .inv-top small{margin-left:auto;color:var(--muted);font-family:var(--font-mono);white-space:nowrap}
  @media (max-width:720px){.inv-cols{grid-template-columns:minmax(0,1fr)}}
  </style>
  <p class="meta" style="margin:0 0 12px;max-width:72ch">会社(人でも選べます)を選ぶと、<b>その会社に出資している企業・人</b>と、<b>その会社が出資している先</b>を並べます。相関図にある出資の線から、開いたときにまとめています(網羅ではありません)。印は線の出典から自動で決まります。出典が付いていない線は「出典の記録なし」と出します。</p>
  <div class="inv-f"><label for="invq">会社・人の名前</label><input id="invq" type="search" placeholder="例: OpenAI、ソフトバンクグループ、Nvidia" autocomplete="off" value="${invSel>=0?cmEsc(G.nodes[invSel].n):''}"><ul class="inv-sug" id="invsug" hidden></ul></div>
  <div class="inv-flt" role="group" aria-label="出典で絞る"><span>表示:</span>
    <button type="button" data-flt="all" aria-pressed="${invFlt==='all'}">すべて</button><button type="button" data-flt="src" aria-pressed="${invFlt==='src'}">出典あり</button><button type="button" data-flt="off" aria-pressed="${invFlt==='off'}">公式・開示だけ</button><button type="button" data-flt="hold" aria-pressed="${invFlt==='hold'}">大株主だけ</button></div>
  <div class="inv-flt" id="invwho" role="group" aria-label="出資者の種類で絞る"><span>出資者:</span>
    <button type="button" data-who="all" aria-pressed="${invWho==='all'}">すべて</button><button type="button" data-who="p" aria-pressed="${invWho==='p'}">個人だけ</button><button type="button" data-who="c" aria-pressed="${invWho==='c'}">会社・ファンドだけ</button></div>
  <div id="invout"></div>`;
  const out=document.getElementById('invout');
  function render(){
    try{const nmh=invSel>=0?G.nodes[invSel].n:'';history.replaceState(null,'',(invFlt==='all'&&!nmh)?'#invest':'#invest/'+invFlt+(nmh?'/'+encodeURIComponent(nmh):''))}catch(x){}
    const {inc,out:o2}=invEdges();
    if(invSel<0){const t=invTop();
      out.innerHTML=`<div class="inv-cols"><section><h3>出資先が多い企業・人</h3><p>相関図に出資の線が多い順(上位30)。名前を押すと中身が見られます。</p><ul class="inv-top">${t.inv.map(x=>`<li><button type="button" data-ii="${x.i}">${cmEsc(G.nodes[x.i].n)}</button><small>${x.c}先</small></li>`).join('')}</ul></section><section><h3>出資を受けている数が多い会社</h3><p>出資者が多い順(上位30)。</p><ul class="inv-top">${t.to.map(x=>`<li><button type="button" data-ii="${x.i}">${cmEsc(G.nodes[x.i].n)}</button><small>${x.c}者</small></li>`).join('')}</ul></section></div>`;return}
    const n=G.nodes[invSel],a0=inc[invSel],b0=o2[invSel],a=a0.filter(invKeep).filter(e=>invWho==='all'||(invWho==='p')===invIsPerson(e)),b=b0.filter(invKeep),cnt=(x,y)=>invFlt==='all'?`${x.length}件`:`${x.length}件(全${y.length}件のうち)`;
    out.innerHTML=`<h2 style="font-size:18px;margin:18px 0 0">${cmName(invSel)} <span class="cm-k">${cmTypeLabel(invSel)}</span></h2><p class="meta" style="margin:2px 0 0">出資している先 ${b.length}件 ・ 出資を受けている ${a.length}件${n.code?` ・ <a href="#" data-cmgo="${cmEsc(n.code)}">この会社の相関図を開く</a>`:''}</p>
    <div class="inv-cols"><section><h3>${cmEsc(n.n)} に出資している</h3><p>${cnt(a,a0)}${invWho==='all'?'':(invWho==='p'?'(個人だけ。名前の形から分けた目安です。会社・ファンドは省いています)':'(会社・ファンドなどだけ。個人は省いています)')}</p>${a.length?`<ul class="cm-l">${invRows(a,e=>e.a)}</ul>`:(a0.length?'<p class="meta">この絞り込みに合う線がありません。「すべて」にもどすと見られます。</p>':'<p class="meta">相関図に出資の線がありません。</p>')}</section>
    <section><h3>${cmEsc(n.n)} が出資している先</h3>${n.t==='p'?`<div class="inv-flt" id="invco" role="group" aria-label="本人か会社か"><button type="button" data-co="0" aria-pressed="${!invCo}">本人の出資だけ</button><button type="button" data-co="1" aria-pressed="${invCo}">経営する会社の出資も見る</button></div>`:''}<p>${cnt(b,b0)}</p>${b.length?`<ul class="cm-l">${invRows(b,e=>e.b)}</ul>`:'<p class="meta">相関図に出資の線がありません。</p>'}${n.t==='p'&&invCo?invCoHtml(G,o2,invSel):''}</section></div>
    <p class="note" style="margin-top:16px"><button type="button" class="cm-more" id="invback">← 一覧にもどる</button></p>`;
  }
  render();
  const input=document.getElementById('invq'),sug=document.getElementById('invsug');
  function suggest(){const v=input.value.trim();if(!v){sug.hidden=true;return}
    const f=cmFind(v);sug.innerHTML=f.map(x=>`<li data-ii="${x.i}">${cmEsc(x.n)}<small>${cmTypeLabel(x.i)}・線${x.deg}本</small></li>`).join('');sug.hidden=!f.length}
  input.addEventListener('input',suggest);
  input.addEventListener('keydown',ev=>{if(ev.key==='Enter'){const i=cmPick(input.value);if(i>=0){invSel=i;sug.hidden=true;input.value=G.nodes[i].n;render()}}});
  sug.addEventListener('click',ev=>{const li=ev.target.closest('li[data-ii]');if(!li)return;invSel=Number(li.dataset.ii);sug.hidden=true;input.value=G.nodes[invSel].n;render();window.scrollTo(0,0)});
  document.getElementById('invwho').addEventListener('click',ev=>{const b=ev.target.closest('button[data-who]');if(!b)return;invWho=b.dataset.who;document.querySelectorAll('#invwho button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.who===invWho)));render()});
  document.querySelector('.inv-flt:not(#invwho)').addEventListener('click',ev=>{const b=ev.target.closest('button[data-flt]');if(!b)return;invFlt=b.dataset.flt;document.querySelectorAll('.inv-flt:not(#invwho) button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.flt===invFlt)));render()});
  out.addEventListener('click',ev=>{
    const co=ev.target.closest('button[data-co]');if(co){invCo=co.dataset.co==='1';render();return}
    const a=ev.target.closest('a[data-cmgo]');if(a){ev.preventDefault();build(a.dataset.cmgo);return}
    const bt=ev.target.closest('button[data-ii]');if(bt){invSel=Number(bt.dataset.ii);input.value=G.nodes[invSel].n;render();window.scrollTo(0,0);return}
    if(ev.target.id==='invback'){invSel=-1;input.value='';render()}});
}

/* 会社の相関図の概要に出す入口(index.html の概要の組み立てから呼ぶ。2026/11/20) */
function investBtn(){const nm=COMPANIES[comp]?COMPANIES[comp].name:'';if(!nm)return '';
  return `<div class="links"><a href="#" id="goinvest"><b>${cmEsc(nm)}への出資者と、出資している先を見る ▸</b></a><small style="display:block;color:var(--muted)">どの企業が、どの企業に出資しているか(出典の有無つき)</small></div>`}
function wireInvest(){const g=document.getElementById('goinvest');if(g)g.addEventListener('click',ev=>{ev.preventDefault();showInvest(COMPANIES[comp].name);window.scrollTo(0,0)})}
