/* 2社の比較(2026/12/07追加。メニュー「2社の比較」)
   2つの会社を並べて、つながりの数・種類・出資者・出資先・主な人・最近の動き・2社のあいだの関係を一目で見る。
   データは持たず、開いたときに common.js の cmBuild()(全社の図をまとめたもの)から作る。index.html は書き換えない(足すだけ)。
   CSV保存つき(見出し行・出典の有無つき)。#cmp/会社A/会社B のURLでも開ける(ux_url.js と組み合わせたとき) */
(function(){
  const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let A0='',B0='';
  const isInv=e=>e.k==='invest'||e.k==='invest2';
  function facts(i){
    const G=cmBuild(),n=G.nodes[i],code=n.code,es=G.adj[i].map(([y,ei])=>[y,G.edges[ei]]);
    const kinds={};es.forEach(([,e])=>{const l=(typeof CM_KLAB!=='undefined'&&CM_KLAB[e.k])||e.k;kinds[l]=(kinds[l]||0)+1});
    const invIn=es.filter(([y,e])=>isInv(e)&&e.b===i).map(([y])=>G.nodes[y].n);
    const invOut=es.filter(([y,e])=>isInv(e)&&e.a===i).map(([y])=>G.nodes[y].n);
    const uniq=a=>[...new Set(a)];
    const withSrc=es.filter(([,e])=>e.src&&e.src.length).length;
    let staff=[];try{staff=cmStaffOf(code).slice(0,5)}catch(e){}
    let news=[];try{news=cmNewsOf(code,n.n).slice(0,3)}catch(e){}
    return {i,name:n.n,code,deg:es.length,kinds,invIn:uniq(invIn),invOut:uniq(invOut),withSrc,staff,news};
  }
  function between(s,t){
    const G=cmBuild();let direct=[],grp={person:[],investor:[],deal:[],invested:[],other:[]},mv={ab:[],ba:[]};
    try{direct=cmEdgesBetween(s,t)}catch(e){}
    try{grp=cmCommon(s,t,false).groups}catch(e){}
    try{if(typeof frBetween==='function')mv=frBetween(G.nodes[s].code,G.nodes[s].n,G.nodes[t].code,G.nodes[t].n)}catch(e){}
    return {direct,grp,mv};
  }
  const list=a=>a.length?a.slice(0,5).map(E).join('、')+(a.length>5?`ほか${a.length-5}`:''):'<span style="color:var(--muted)">記録なし</span>';
  function rowsOf(a,b,bt){
    const G=cmBuild();
    const R=[
      ['つながりの数(線)',a.deg+'本',b.deg+'本'],
      ['うち出典つき',a.withSrc+'本',b.withSrc+'本'],
      ['出資している先(例)',a.invOut.slice(0,5).join('、')||'記録なし',b.invOut.slice(0,5).join('、')||'記録なし'],
      ['出資している企業・人(例)',a.invIn.slice(0,5).join('、')||'記録なし',b.invIn.slice(0,5).join('、')||'記録なし'],
      ['主な人(役職)',a.staff.map(p=>p.n+(p.role?'('+p.role+')':'')).join('、')||'記録なし',b.staff.map(p=>p.n+(p.role?'('+p.role+')':'')).join('、')||'記録なし'],
      ['最近の動き',a.news.map(n=>n.d.slice(0,10)+' '+n.t).join(' / ')||'記録なし',b.news.map(n=>n.d.slice(0,10)+' '+n.t).join(' / ')||'記録なし']];
    const ks=[...new Set(Object.keys(a.kinds).concat(Object.keys(b.kinds)))];
    ks.forEach(k=>R.splice(2,0,['線の種類: '+k,(a.kinds[k]||0)+'本',(b.kinds[k]||0)+'本']));
    return R;
  }
  function render(a,b){
    const G=cmBuild(),bt=between(a.i,b.i);
    const g=bt.grp,n=k=>g[k].length;
    const N=(x,l)=>`<div style="padding:8px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface)"><div style="font-size:12px;color:var(--muted)">${l}</div><b style="font-size:18px">${x}</b></div>`;
    const rows=[['出資の一覧・人・取引のどれか','','']];rows.length=0;
    const kindRows=Object.keys(Object.assign({},a.kinds,b.kinds)).map(k=>`<tr><th scope="row">${E(k)}</th><td>${a.kinds[k]||0}本</td><td>${b.kinds[k]||0}本</td></tr>`).join('');
    const nl=(x)=>x.news.length?`<ul style="margin:0;padding-left:16px">${x.news.map(n=>`<li style="margin:2px 0"><small>${E(n.d.slice(0,10))}</small> <a href="${E(n.u)}" target="_blank" rel="noopener">${E(n.t.slice(0,60))}</a></li>`).join('')}</ul>`:'<span style="color:var(--muted)">記録なし</span>';
    const st=x=>x.staff.length?x.staff.map(p=>E(p.n)+(p.role?`<small style="color:var(--muted)">(${E(p.role)})</small>`:'')).join('<br>'):'<span style="color:var(--muted)">記録なし</span>';
    const q=encodeURIComponent;
    const mvN=bt.mv.ab.length+bt.mv.ba.length;
    FEEDEL.innerHTML=`<style>
      .cp-t{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}.cp-t th,.cp-t td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left;overflow-wrap:anywhere}
      .cp-t thead th{font-size:15px;border-bottom:2px solid var(--fg)}.cp-t tbody th{width:22%;color:var(--muted);font-weight:400;font-size:13px}
      .cp-g{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
      @media (max-width:720px){.cp-t{font-size:13px}.cp-t tbody th{width:26%}}
    </style><div style="max-width:960px;margin:0 auto;padding:8px 0 40px">
      <div class="cp-pick" style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:6px">
        <label style="display:grid;gap:4px;font-size:12px;color:var(--muted);flex:1 1 200px">会社A<input id="cpa" list="cplist" value="${E(a.name)}" style="font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg)"></label>
        <label style="display:grid;gap:4px;font-size:12px;color:var(--muted);flex:1 1 200px">会社B<input id="cpb" list="cplist" value="${E(b.name)}" style="font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg)"></label>
        <button type="button" id="cpgo" style="font:inherit;font-size:14px;padding:9px 16px;border:1px solid var(--active);color:var(--active);border-radius:8px;background:var(--surface);cursor:pointer;min-height:40px">比べる</button>
      </div>
      <datalist id="cplist">${Object.keys(COMPANIES).filter(k=>DATA[k]&&COMPANIES[k].name).map(k=>`<option value="${E(COMPANIES[k].name)}">`).join('')}</datalist>
      <h3 style="margin:18px 0 6px;font-size:15px">2社のあいだ</h3>
      <div class="cp-g">${N(bt.direct.length+'本','直接の関係の線')}${N(n('person')+'人','共通の人物')}${N(n('investor')+'社','共通の出資者・株主')}${N(n('deal')+'社','共通の取引先・使うAI')}${N(mvN+'人','2社のあいだを移った人')}</div>
      ${bt.direct.length?`<ul style="margin:6px 0;padding-left:18px;font-size:13px">${bt.direct.slice(0,5).map(e=>`<li>${E(cmSentence(e))}</li>`).join('')}</ul>`:''}
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 18px;font-size:13px">
        <a href="#common/${q(a.name)}/${q(b.name)}" id="cplc" style="padding:7px 12px;border:1px solid var(--line);border-radius:8px;color:var(--fg);text-decoration:none">共通のつながりをくわしく見る</a>
        <button type="button" id="cpbrief" style="font:inherit;font-size:13px;padding:7px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);cursor:pointer">営業資料(1枚)を作る</button>
        <button type="button" id="cpcsv" style="font:inherit;font-size:13px;padding:7px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);cursor:pointer">比較表をCSVで保存</button>
        <span id="cpmsg" style="color:var(--muted);align-self:center"></span></div>
      <h3 style="margin:18px 0 6px;font-size:15px">並べて比べる</h3>
      <table class="cp-t"><thead><tr><th></th><th>${E(a.name)}</th><th>${E(b.name)}</th></tr></thead><tbody>
        <tr><th scope="row">つながりの数</th><td>${a.deg}本(出典つき ${a.withSrc}本)</td><td>${b.deg}本(出典つき ${b.withSrc}本)</td></tr>
        ${kindRows}
        <tr><th scope="row">出資している先</th><td>${list(a.invOut)}</td><td>${list(b.invOut)}</td></tr>
        <tr><th scope="row">出資している企業・人</th><td>${list(a.invIn)}</td><td>${list(b.invIn)}</td></tr>
        <tr><th scope="row">主な人</th><td>${st(a)}</td><td>${st(b)}</td></tr>
        <tr><th scope="row">最近の動き</th><td>${nl(a)}</td><td>${nl(b)}</td></tr>
      </tbody></table>
      <p class="note" style="margin-top:14px">線の数は、企業の相関図に載っているものを2社分まとめた数です(載っていないつながりは数えません)。出典のない線は「出典の記録なし」で、確かめ直し中のものを含みます。</p></div>`;
    const $=id=>document.getElementById(id);
    const go=()=>{const x=cmPick($('cpa').value),y=cmPick($('cpb').value);
      if(x<0||y<0||x===y){$('cpmsg').textContent=x===y&&x>=0?'別の会社を選んでください':'候補から会社を選んでください';return}
      const G=cmBuild();A0=G.nodes[x].n;B0=G.nodes[y].n;window.showCompare(A0,B0)};
    $('cpgo').addEventListener('click',go);[$('cpa'),$('cpb')].forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter')go()}));
    $('cpbrief').addEventListener('click',()=>{if(typeof cmShowBrief==='function')cmShowBrief(a.i,b.i)});
    $('cpcsv').addEventListener('click',()=>{
      const cell=s=>'"'+String(s).replace(/"/g,'""')+'"';
      const R=[['項目',a.name,b.name]].concat(rowsOf(a,b));
      R.push(['2社のあいだ: 直接の関係の線',bt.direct.length+'本','']);R.push(['2社のあいだ: 共通の人物',n('person')+'人','']);R.push(['2社のあいだ: 共通の出資者・株主',n('investor')+'社','']);R.push(['2社のあいだ: 共通の取引先・使うAI',n('deal')+'社','']);R.push(['2社のあいだ: 移った人',mvN+'人','']);
      R.push(['出典','AI企業の相関図(企業の相関図の線を集計。各線の出典はサイト上)','作成日 '+new Date().toISOString().slice(0,10)]);
      const txt='﻿'+R.map(r=>r.map(cell).join(',')).join('\r\n');
      const f='比較_'+a.name+'_'+b.name+'.csv';
      if(typeof saveTextFile==='function')saveTextFile(f,txt,m=>{$('cpmsg').textContent=m});else $('cpmsg').textContent='保存できませんでした';
    });
  }
  window.showCompare=function(an,bn){
    stop();leavePerson();ctrail=[];
    MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
    document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
    document.getElementById('title').textContent='2社の比較';document.title='2社の比較';document.getElementById('note').textContent='';
    if(typeof an==='string'&&an)A0=an;if(typeof bn==='string'&&bn)B0=bn;
    if(!A0&&!B0){A0='OpenAI';B0='Anthropic'}
    const x=cmPick(A0),y=cmPick(B0);
    if(x<0||y<0){FEEDEL.innerHTML='<div style="max-width:960px;margin:0 auto;padding:8px 0 40px"><p>会社が見つかりませんでした。「2社の比較」のメニューから、もう一度選んでください。</p></div>';A0=B0='';return}
    render(facts(x),facts(y));
    try{history.replaceState(null,'','#cmp/'+encodeURIComponent(cmBuild().nodes[x].n)+'/'+encodeURIComponent(cmBuild().nodes[y].n))}catch(e){}
    setTimeout(()=>{const ts=document.getElementById('topsel');if(ts){ts.dataset.cur='compare';ts.value='compare'}},0);
    window.scrollTo(0,0);
  };
  document.addEventListener('DOMContentLoaded',()=>{
    if(typeof NAVGO!=='undefined')NAVGO.compare=()=>window.showCompare();
    const ts=document.getElementById('topsel');
    if(ts&&!ts.querySelector('option[value="compare"]')){
      const o=document.createElement('option');o.value='compare';o.textContent='2社の比較';
      const c=ts.querySelector('option[value="common"]');if(c)c.insertAdjacentElement('afterend',o);else ts.appendChild(o)}
    /* 「共通のつながり」の画面から、同じ2社の比較へ行けるリンク */
    const root=document.getElementById('feedview');
    if(root)new MutationObserver(()=>{
      if((document.getElementById('title')||{}).textContent!=='2社の共通のつながり'||document.getElementById('cmplink'))return;
      const pick=root.querySelector('.cm-pick');if(!pick)return;
      const p=document.createElement('p');p.id='cmplink';p.style.cssText='margin:8px 0 0;font-size:13px';
      p.innerHTML='<a href="#" style="color:var(--fg)">この2社を並べて比べる ▸</a>';
      p.querySelector('a').addEventListener('click',e=>{e.preventDefault();window.showCompare(document.getElementById('cma').value,document.getElementById('cmb').value)});
      pick.insertAdjacentElement('afterend',p)}).observe(root,{childList:true});
  });
})();
