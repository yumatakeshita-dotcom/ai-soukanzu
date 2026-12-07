/* 検索欄の改善(2026/12/07追加。index.html は書き換えず、本体の検索のあとに結果を整える。足すだけ)
   1) 見つからないとき: カタカナの呼び名(例 アンソロピック)と、スペルの打ち間違い(例 anthropc)から候補を出す
   2) 並び: 入力と名前が完全に一致するもの・プロフィールのある人を先に
   3) 検索欄をクリックしたとき(まだ何も入れていないとき): よく探される会社・人を出す */
(function(){
  const ALIAS={'アンソロピック':'Anthropic','アンスロピック':'Anthropic','オープンai':'OpenAI','オープンエーアイ':'OpenAI','グーグル':'Google','マイクロソフト':'Microsoft','アップル':'Apple','アマゾン':'Amazon','メタ':'Meta','フェイスブック':'Meta','テスラ':'Tesla','エヌビディア':'Nvidia','エヌヴィディア':'Nvidia','ディープマインド':'DeepMind','ミストラル':'Mistral','サムスン':'Samsung','インテル':'Intel','アーム':'Arm','ブロードコム':'Broadcom','オラクル':'Oracle','パランティア':'Palantir','ペルプレキシティ':'Perplexity','パープレキシティ':'Perplexity','スペースエックス':'SpaceX','台湾セミコンダクター':'TSMC','ティーエスエムシー':'TSMC','エーエスエムエル':'ASML','イーロンマスク':'Elon Musk','イーロン・マスク':'Elon Musk','ジェンスンフアン':'Jensen Huang','サムアルトマン':'Sam Altman','ダリオアモデイ':'Dario Amodei','デミスハサビス':'Demis Hassabis','マークザッカーバーグ':'Mark Zuckerberg','サティアナデラ':'Satya Nadella','スンダーピチャイ':'Sundar Pichai','孫正義':'Masayoshi Son','ソフトバンク':'SoftBank','楽天':'Rakuten','トヨタ':'Toyota','ソニー':'Sony','キオクシア':'Kioxia'};
  const POP=['OpenAI','Anthropic','Nvidia','Sam Altman','Jensen Huang','Elon Musk','TSMC','ソフトバンクグループ'];
  const nz=s=>(typeof norm==='function'?norm(s):String(s).toLowerCase());
  function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;
    for(i=1;i<=a.length;i++){let c=[i],m=i;for(j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<m)m=c[j]}if(m>max)return max+1;p=c}return p[b.length]}
  function fuzzy(q){
    const idx=(typeof buildIndex==='function'?buildIndex():[]).filter(it=>it.t==='c'||it.t==='f'||it.t==='u');
    if(q.length<4)return[];const max=q.length>=8?2:1,out=[];
    idx.forEach(it=>{const toks=new Set([nz(it.name),nz(it.en||'')].filter(Boolean));String(it.s).split(/\s+/).forEach(w=>w&&toks.add(w));
      let best=9;toks.forEach(t=>{const d=lev(q,t.length>q.length+max?t.slice(0,q.length):t,max);if(d<best)best=d});
      if(best<=max)out.push([best,it])});
    out.sort((a,b)=>a[0]-b[0]);const seen=new Set();
    return out.map(x=>x[1]).filter(it=>{const k=it.t+nz(it.name);if(seen.has(k))return false;seen.add(k);return true}).slice(0,8)}
  function byAlias(raw){
    const k=Object.keys(ALIAS).find(a=>nz(a)===nz(raw)||(nz(raw).length>=3&&nz(a).startsWith(nz(raw))));if(!k)return[];
    const w=nz(ALIAS[k]);return(buildIndex()||[]).filter(it=>it.s&&it.s.indexOf(w)>=0).sort((a,b)=>(b.t==='f')-(a.t==='f')||(b.t==='c')-(a.t==='c')).slice(0,10)}
  function after(){
    const q=qEl.value.trim();if(!q)return;const nq=nz(q);
    if(!qItems.length||(qItems.length===0)){
      let r=byAlias(q);let how='もしかして:';
      if(!r.length){r=fuzzy(nq)}
      if(r.length){qItems=r;qSel=0;qRender();const h=document.createElement('li');h.textContent='「'+q+'」はそのままでは見つかりません。'+how;h.style.cssText='color:var(--muted);font-size:12px;cursor:default';qRes.insertBefore(h,qRes.firstChild)}
      return}
    /* 並べ替え: 名前が入力と完全に一致 → プロフィールのある人 → 会社 → ほか(同じ順位なら元の並びのまま) */
    const words=it=>String(it.en||'').toLowerCase().split(/[\s・]+/).concat(String(it.name||'').toLowerCase().split(/[\s・]+/));
    const rank=it=>{const ex=nz(it.name)===nq||nz(it.en||'')===nq,st=!ex&&(nz(it.name).startsWith(nq)||nz(it.en||'').startsWith(nq)||words(it).some(w=>w&&nz(w).startsWith(nq)));
      const tp=(it.t==='f'||(it.t==='p'&&/^プロフィールあり/.test(it.sub||'')))?0:({c:1,p:2,u:3}[it.t]??4);return(ex?0:st?1:2)*10+tp};
    const o=qItems.map((it,i)=>[rank(it),i,it]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
    if(o.some((it,i)=>it!==qItems[i])){qItems=o;qSel=0;qRender()}
  }
  function suggest(){
    if(qEl.value)return;const idx=buildIndex()||[];const out=[];
    POP.forEach(n=>{const w=nz(n);const it=idx.find(x=>(x.t==='c'||x.t==='f')&&(nz(x.name)===w||nz(x.en||'')===w||nz(x.name).startsWith(w)));if(it&&!out.includes(it))out.push(it)});
    if(!out.length)return;qItems=out;qSel=-1;qRender();
    const h=document.createElement('li');h.textContent='よく探される会社・人(名前を入れると絞り込みます)';h.style.cssText='color:var(--muted);font-size:12px;cursor:default';qRes.insertBefore(h,qRes.firstChild)}
  document.addEventListener('DOMContentLoaded',()=>{
    if(typeof qEl==='undefined'||!qEl)return;
    qEl.addEventListener('input',()=>{try{after()}catch(e){}});
    qEl.addEventListener('focus',()=>setTimeout(()=>{try{suggest()}catch(e){}},0));
    qEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&qSel<0&&qItems[0]&&qEl.value)qGo(qItems[0])});
  });
})();
