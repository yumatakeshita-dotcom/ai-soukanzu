// ===== 重要度ランキング(メニュー「重要度ランキング」、2026/12/23追加) =====
// 順位・点数・内訳(つながり・直近90日の動き・ニュース見出し)を並べる。データは rankdata.js(週1回 importance_rank.py → rank_export.py)。
// 相関図に会社のページがあるものは、名前から探してリンクにする(無いものは名前だけ)。
function showImpRank(){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='重要度ランキング';document.title='重要度ランキング';
  document.getElementById('note').textContent='';
  const R=RANKDATA,W=R.weights,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const mx={links:1,recent:1,news:1};R.top.forEach(r=>{for(const k in mx)mx[k]=Math.max(mx[k],r[k])});
  const bar=(v,k,c)=>`<span class="ir-b" title="${v}"><i style="width:${Math.max(2,Math.round(100*Math.log(1+v)/Math.log(1+mx[k])))}%;background:var(${c})"></i></span>`;
  const mv=r=>{if(!R.prevdate)return'';if(r.prev==null)return'<span class="ir-v ir-new">NEW</span>';const x=r.prev-r.rank;return x>0?`<span class="ir-v ir-up">▲${x}</span>`:x<0?`<span class="ir-v ir-dn">▼${-x}</span>`:'<span class="ir-v">–</span>'};
  // 写真は、サイトですでに使っている自由ライセンスのもの(PORTRAITS)だけ。名前に、記録の照合語(ja)が入る人物に出す。無い人は写真なし
  const ph=r=>{if(r.kind!=='人物'||typeof PORTRAITS==='undefined')return'';const k=Object.keys(PORTRAITS).find(k=>PORTRAITS[k]&&PORTRAITS[k].f&&(PORTRAITS[k].ja||[]).some(j=>r.name.includes(j)));if(!k)return'';const v=PORTRAITS[k];return `<a class="ir-ph" href="${esc(v.src)}" target="_blank" rel="noopener" title="${esc(v.lic)} / ${esc(v.by)}"><img src="portraits/${esc(v.f)}" alt="${esc(r.name)}" loading="lazy"></a>`};
  let kind='all';
  const draw=()=>{
    const rows=R.top.filter(r=>kind==='all'||r.kind===kind);
    const kinds=['all',...new Set(R.top.map(r=>r.kind))];
    document.getElementById('irbody').innerHTML=`<div class="ir-f">${kinds.map(k=>`<button type="button" data-k="${esc(k)}" aria-pressed="${k===kind}">${k==='all'?'すべて':esc(k)}</button>`).join('')}</div>`+
    `<ol class="ir-l">${rows.map(r=>{const key=typeof fres==='function'?fres(r.name):null;const ok=key&&COMPANIES[key]&&!/^(vc|aq)_/.test(key);
      return `<li><span class="ir-n">${r.rank}</span>${ph(r)}<div class="ir-m"><div class="ir-t">${ok?`<a href="#" data-c="${esc(key)}">${esc(r.name)}</a>`:esc(r.name)} <small>${esc(r.kind)}</small></div>
      <div class="ir-d"><span>つながり ${r.links}${bar(r.links,'links','--active')}</span><span>直近90日の動き ${r.recent}${bar(r.recent,'recent','--deal')}</span><span>ニュース見出し ${r.news}${bar(r.news,'news','--invest')}</span></div></div>${mv(r)}<b class="ir-s">${r.score}</b></li>`}).join('')}</ol>`;
    document.querySelectorAll('#irbody [data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;draw()});
    document.querySelectorAll('#irbody [data-c]').forEach(a=>a.onclick=e=>{e.preventDefault();build(a.dataset.c);window.scrollTo(0,0)});
  };
  FEEDEL.innerHTML=`<style>
  .ir-p{margin:0 0 10px;font-size:13px;color:var(--muted);line-height:1.7}
  .ir-f{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}.ir-f button{font:inherit;font-size:13px;padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--fg);cursor:pointer}
  .ir-f button[aria-pressed=true]{background:var(--fg);color:var(--bg)}
  .ir-l{list-style:none;margin:0;padding:0;display:grid;gap:6px}
  .ir-l li{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--surface);min-width:0}
  .ir-n{font-variant-numeric:tabular-nums;color:var(--muted);width:2.4em;text-align:right;flex:none}
  .ir-m{flex:1;min-width:0}.ir-t{font-weight:700;overflow-wrap:anywhere}.ir-t small{font-weight:400;color:var(--muted);margin-left:4px}
  .ir-d{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin-top:4px}.ir-d span{display:inline-flex;align-items:center;gap:6px}
  .ir-b{display:inline-block;width:56px;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.ir-b i{display:block;height:100%}
  .ir-v{font-size:12px;flex:none;color:var(--muted);font-variant-numeric:tabular-nums;min-width:2.6em;text-align:right}.ir-up{color:var(--active)}.ir-dn{color:var(--deal)}.ir-new{color:var(--invest)}
  .ir-ph{flex:none;width:36px;height:45px;border-radius:6px;overflow:hidden;background:var(--line);display:block}.ir-ph img{width:100%;height:100%;object-fit:cover;display:block}
  .ir-s{font-size:20px;font-variant-numeric:tabular-nums;flex:none}
  </style><p class="ir-p">${esc(R.date)} 時点。点数(0〜100)=つながり${Math.round(W.links*100)}%+直近90日の動き${Math.round(W.recent*100)}%+ニュース見出し${Math.round(W.news*100)}%。各指標は対数で0〜1にそろえています(${R.total.toLocaleString()}件から上位${R.top.length}件)。閲覧数ではなく、相関図の中の数字です。${R.prevdate?`▲▼は${esc(R.prevdate)}の順位との差です。`:'順位の上がり下がりは、来週から出ます(今週が最初の記録です)。'}</p><div id="irbody"></div>`;
  draw();
}
