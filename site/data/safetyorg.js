// AI安全の団体へ移った人の一覧(メニュー「AI安全の団体へ移った人」、2026/12/29追加)。
// データは持たず、開いたときに FINDLINKS(調査タスクが見つけた人の移籍)から「移った先」が下の団体の行だけを集める。
// 団体を足すときは SAFEORGS に1行足すだけ。同じ人・同じ団体の行は、出典が多いほうを1行にまとめる。
const SAFEORGS=[
 {id:'METR',re:/^METR\b/i,desc:'AIが人の指示から外れた事例などを調べる、独立の非営利の評価機関(metr.org/about)'},
 {id:'Encode',re:/^Encode\b/i,desc:'AIの法律づくりを働きかける非営利団体(encodeai.org/who-we-are)'},
 {id:'Coefficient Giving',re:/^Coefficient Giving|Open Philanthropy/i,desc:'AI安全の研究などにお金を出す団体(旧 Open Philanthropy)'},
 {id:'Coevolution',re:/^Coevolution/i,desc:'人とAIの共存を目指す取り組み(報道による説明)'}
];
let saOrg='all';
function saCollect(){
  const by={};
  (typeof FINDLINKS!=='undefined'?FINDLINKS:[]).forEach(r=>{
    if(r.k!=='move'||!r.to)return;
    const o=SAFEORGS.find(x=>x.re.test(String(r.to).trim()));if(!o)return;
    const en=(r.p&&r.p[1])||(r.p&&r.p[0])||'';const key=o.id+'|'+en.toLowerCase();
    const cur=by[key];
    if(!cur||(r.s||[]).length>(cur.s||[]).length)by[key]=Object.assign({org:o.id,en,ja:(r.p&&r.p[0])||''},r,{org:o.id,en});
    else if(cur&&!cur.ja&&r.p&&r.p[0])cur.ja=r.p[0];
  });
  return Object.values(by).sort((a,b)=>String(b.d).match(/20\d\d-\d\d(-\d\d)?/)?String(b.d).match(/20\d\d-\d\d(-\d\d)?/)[0].localeCompare((String(a.d).match(/20\d\d-\d\d(-\d\d)?/)||[''])[0]):0);
}
function showSafetyOrg(){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='AI安全の団体へ移った人';document.title='AI安全の団体へ移った人';
  document.getElementById('note').textContent='';
  saRender();
}
function saRender(){
  const esc=kkEsc,L=saCollect();
  const list=L.filter(r=>saOrg==='all'||r.org===saOrg);
  const btn=(id,lb)=>`<button type="button" data-so="${esc(id)}" aria-pressed="${saOrg===id}">${esc(lb)}</button>`;
  const bar=btn('all','すべて('+L.length+')')+SAFEORGS.map(o=>btn(o.id,o.id+'('+L.filter(r=>r.org===o.id).length+')')).join('');
  const rows=list.map(r=>{
    const nm=r.ja&&r.ja!==r.en?`${esc(r.ja)}(${esc(r.en)})`:esc(r.en||r.ja);
    const src=(r.s||[]).map(([t,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' / ');
    const d=(String(r.d).match(/20\d\d-\d\d(-\d\d)?/)||[''])[0];
    return `<li style="display:block;border-top:1px solid var(--line);padding:8px 0"><b style="min-width:0;overflow-wrap:anywhere">${nm}</b> <span class="meta">${esc(String(r.fr||'').replace(/\(.*$/,''))} → ${esc(r.org)}　${esc(d)}　確かさ: ${esc(r.c||'')}</span><div class="meta" style="margin-top:2px;overflow-wrap:anywhere">${esc(r.r||'')}</div><div class="meta" style="margin-top:2px;overflow-wrap:anywhere">出典: ${src||'なし'}</div></li>`}).join('');
  const orgd=SAFEORGS.filter(o=>saOrg==='all'||o.id===saOrg).map(o=>`<li style="display:block"><b>${esc(o.id)}</b>: ${esc(o.desc)}</li>`).join('');
  FEEDEL.innerHTML=`<style>.sabar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.sabar button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}</style>
  <p class="note">AIの安全を理由に、または安全を専門にする団体へ移った人を、調査タスクが見つけた移籍からまとめました。同じ人・同じ団体は1行にしています。日付は月までのものがあります。確かさは出典から決めた印で、報道だけのものは「報道」です。</p>
  <div class="sabar" role="group" aria-label="団体で絞る">${bar}</div>
  <ul class="rel">${rows||'<li>まだありません</li>'}</ul>
  <h3 style="margin:14px 0 6px;font-size:14px">団体について</h3><ul class="rel">${orgd}</ul>`;
  FEEDEL.querySelectorAll('button[data-so]').forEach(b=>b.addEventListener('click',()=>{saOrg=b.dataset.so;saRender()}));
}
