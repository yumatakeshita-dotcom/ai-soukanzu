/* 画面ごとのURL(共有リンク)と「リンクをコピー」ボタン(2026/12/07追加)
   見ている画面(会社の図・人物・組織・各ページ・2社の共通のつながり)をアドレスの # 以降に入れる。
   そのURLを開くと同じ画面が開く。ブラウザの「戻る」も使える。データは持たない・index.html は書き換えない(足すだけ)。
     #openai            会社の相関図(会社のキー)      #rank など  各ページ(メニューのキー)
     #p/名前            人物のプロフィール              #org/名前   組織のページ
     #common/A/B        2社の共通のつながり             #cmp/A/B    2社の比較(compare.js) */
(function(){
  const enc=encodeURIComponent,dec=s=>{try{return decodeURIComponent(s)}catch(e){return s}};
  let ready=false,silent=false;
  function setHash(h,replace){
    if(!ready||silent)return;const nh='#'+h;if(location.hash===nh||(!h&&!location.hash))return;
    try{history[replace?'replaceState':'pushState'](null,'',nh||location.pathname+location.search)}catch(e){}
    updBtn();
  }
  const wrap=(name,fn)=>{const o=window[name];if(typeof o!=='function'||o.__ux)return;
    const w=function(){const r=o.apply(this,arguments);try{fn.apply(null,arguments)}catch(e){}return r};w.__ux=1;window[name]=w};
  function route(h){
    h=h.replace(/^#/,'');if(!h)return false;const a=h.split('/').map(dec);
    silent=true;try{
      if(a[0]==='p'&&a[1]&&typeof showProfile==='function'){showProfile(a[1]);return true}
      if(a[0]==='org'&&a[1]&&typeof showOrg==='function'){showOrg(a[1],'',()=>showHome());return true}
      if(a[0]==='common'&&typeof showCommon==='function'){showCommon(a[1]||'',a[2]||'');if(a[1]&&a[2]&&typeof cmRun==='function')setTimeout(()=>cmRun(),0);return true}
      if(a[0]==='news'&&typeof showFeed==='function'&&typeof feedState!=='undefined'){const go=()=>{feedState.f=['all','ai','money','semi','jp'].includes(a[1])?a[1]:'all';feedState.co=a[2]&&a[2]!=='-'?a[2]:'';feedState.per=[0,1,7,30].includes(+a[3])?+a[3]:0;feedState.sv=a[4]==='1';feedState.q=a[5]||'';feedState.lim=100;showFeed('all',false)};if(typeof RELNEWS==='undefined'&&typeof loadRelnews==='function')loadRelnews().then(go);else go();return true}
      if(a[0]==='cmp'&&typeof window.showCompare==='function'){window.showCompare(a[1]||'',a[2]||'');return true}
      if(a.length===1){
        if(a[0]==='home'&&typeof showHome==='function'){showHome();return true}
        if(typeof COMPANIES!=='undefined'&&COMPANIES[a[0]]&&typeof build==='function'){build(a[0]);return true}
        if(typeof NAVGO!=='undefined'&&NAVGO[a[0]]){NAVGO[a[0]]();return true}
      }
    }catch(e){}finally{silent=false}
    return false;
  }
  /* リンクをコピーするボタン(メニューの右) */
  let btn=null;
  function updBtn(){if(btn)btn.hidden=false}
  function copy(){
    const u=location.href;
    const done=()=>{btn.textContent='コピーしました';setTimeout(()=>{btn.textContent='リンクをコピー'},1800)};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(done,()=>fallback(u,done))}else fallback(u,done);
  }
  function fallback(u,done){const t=document.createElement('textarea');t.value=u;t.style.cssText='position:fixed;left:-999px';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();done()}
  function addBtn(){
    const nav=document.getElementById('topnav');if(!nav||document.getElementById('uxcopy'))return;
    btn=document.createElement('button');btn.type='button';btn.id='uxcopy';btn.textContent='リンクをコピー';
    btn.title='いま見ている画面のURLをコピーして、そのまま人に送れます';
    btn.style.cssText='display:inline-block;font:inherit;font-size:13px;padding:6px 12px;margin-left:10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);cursor:pointer;white-space:nowrap;min-height:36px';
    btn.addEventListener('click',copy);
    const lab=nav.querySelector('.navsel');(lab||nav).insertAdjacentElement('afterend',btn);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    addBtn();
    wrap('build',key=>{if(typeof key==='string')setHash(key)});
    wrap('showProfile',en=>setHash('p/'+enc(en)));
    wrap('showOrg',name=>setHash('org/'+enc(name)));
    wrap('cmRun',()=>{if(typeof commonA!=='undefined'&&commonA&&commonB)setHash('common/'+enc(commonA)+'/'+enc(commonB),true)});
    if(typeof NAVGO!=='undefined')Object.keys(NAVGO).forEach(k=>{const o=NAVGO[k];if(k==='company'||o.__ux)return;const w=function(){const r=o.apply(this,arguments);try{setHash(k)}catch(e){}return r};w.__ux=1;NAVGO[k]=w});
    /* 最初に開いたURLが、複合の形(p/ org/ common/ cmp/)のときだけ、本体の起動のあとに開き直す。ふつうの #キー は本体がすでに処理する */
    const h0=location.hash.replace(/^#/,'');
    if(/^(p|org|common|cmp|news)\//.test(h0))route(h0);
    ready=true;
    window.addEventListener('popstate',()=>{route(location.hash)||(typeof showHome==='function'&&!location.hash&&(silent=true,showHome(),silent=false))});
  });
})();
