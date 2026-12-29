// 大株主の推移(メニュー「大株主の推移」、2026/12/29追加)。
// データは持たず、開いたときに各社の図の出資の線(説明に【過去の持ち分】【時点】の記載があるもの)を集め、
// 会社ごとに「株主の名前・今の持ち分か過去の持ち分か・時点と割合・出典」を表にする。足すときは図の線の説明に足すだけ(EDGE_NOTES など)。
let htSel='';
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
      if(e.k!=='invest'&&e.k!=='invest2')return;
      const t=String(e.d||'');if(t.indexOf('【')<0)return;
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
      (by[k]=by[k]||{key:k,name:COMPANIES[k].name,rows:[]}).rows.push({holder:holder.name,label:e.label||'',src:(e.src||[]).slice(),segs});
    });
  });
  htCache=Object.values(by).sort((a,b)=>b.rows.length-a.rows.length);
  return htCache;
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
function htRender(){
  const esc=kkEsc,L=htCollect();
  const list=L.filter(c=>!htSel||c.key===htSel);
  const opts='<option value="">すべての会社('+L.length+'社)</option>'+L.map(c=>`<option value="${esc(c.key)}"${c.key===htSel?' selected':''}>${esc(c.name)}(${c.rows.length})</option>`).join('');
  const badge=k=>`<span class="ht-b ht-${k==='今'?'now':k==='過去'?'past':'pt'}">${k==='今'?'今の持ち分':k==='過去'?'過去の持ち分':'時点'}</span>`;
  const tbl=c=>`<h3 class="ht-h">${esc(c.name)}</h3><table class="ht"><thead><tr><th>株主</th><th>時点・割合</th><th>出典</th></tr></thead><tbody>`+c.rows.map(r=>{
    const src=r.src.filter(k=>typeof DS!=='undefined'&&DS[k]).map(k=>{const c2=dsCf(k);return `<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>${c2?' '+cfBadge(c2):''}`}).join('<br>');
    return `<tr><td data-l="株主"><b>${esc(r.holder)}</b></td><td data-l="時点・割合">${r.segs.map(s=>`<div class="ht-s">${badge(s.k)} ${esc(s.t)}</div>`).join('')}</td><td data-l="出典" class="ht-src">${src||'<span class="meta">出典の記録なし</span>'}</td></tr>`}).join('')+'</tbody></table>';
  FEEDEL.innerHTML=`<style>
.ht{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}.ht th,.ht td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
.ht th:nth-child(1){width:16%}.ht th:nth-child(3){width:30%}.ht-h{margin:16px 0 6px;font-size:15px}.ht-s{margin:0 0 6px}
.ht-b{display:inline-block;font-size:11px;padding:0 6px;border-radius:8px;border:1px solid var(--line);white-space:nowrap}
.ht-now{background:var(--active);color:var(--bg);border-color:var(--active)}.ht-past{background:var(--deal);color:var(--bg);border-color:var(--deal)}.ht-pt{background:none}
.ht-src a{display:inline-block;margin-bottom:3px}.htbar{margin:6px 0 10px}.htbar select{max-width:100%}
@media(max-width:640px){.ht,.ht thead,.ht tbody,.ht tr,.ht td{display:block;width:100%}.ht thead{display:none}.ht tr{border-top:1px solid var(--line);padding:6px 0}.ht td{border:0;padding:3px 0}.ht td::before{content:attr(data-l);display:block;font-size:11px;color:var(--mute,var(--fg));opacity:.7}}
</style>
<p class="note">会社ごとに、大株主の持ち分の移り変わりを表にしました。「今の持ち分」は最新の開示、「過去の持ち分」は今は載っていない分、「時点」は年ごとの数字の比べです。どれも公式の資料で確かめたものだけで、出典も付けています。株数が同じで割合だけ変わっているときは、分母(発行済み株式数)の違いです。</p>
<div class="htbar"><label>会社 <select id="htsel" aria-label="会社を選ぶ">${opts}</select></label></div>
${list.map(tbl).join('')||'<p>まだありません</p>'}`;
  document.getElementById('htsel').addEventListener('change',e=>{htSel=e.target.value;try{history.replaceState(null,'','#hold'+(htSel?'/'+encodeURIComponent(htSel):''))}catch(x){}htRender()});
}
