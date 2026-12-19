/* ホームの「はじめての方へ」ガイドと、お気に入り(2026/12/07追加。index.html は書き換えず、ホームの画面ができたあとに足す)
   - はじめての方へ: 3ステップと、おすすめコース(ワンクリックで開く)。初めて開いたときだけ開いた状態、あとは閉じた状態
   - お気に入り: 見ている画面(会社の図・人物・各ページ・2社の共通)を★で登録。ホームに並び、会社は「前回来てから」の新しい動き(最近の変化)を出す
     保存先はこのブラウザの中だけ(localStorage)。メール・LINEの通知はまだ無い(この画面が、通知を作るときの土台になる)
   画面ごとのURLは ux_url.js が付ける(# の形)。 */
(function(){
  const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const favs=()=>{try{const a=JSON.parse(LS.get('uxFavs')||'[]');return Array.isArray(a)?a.filter(x=>x&&x.h):[]}catch(e){return[]}};
  const saveFavs=a=>LS.set('uxFavs',JSON.stringify(a.slice(0,50)));
  const HOME_TITLE='企業と人のつながりを見る';
  const curLabel=()=>{const t=(document.getElementById('title')||{}).textContent||'';return t.replace(/\s*相関図.*$/,'').replace(/\s*プロフィール$/,'').trim()||location.hash};
  const isHome=()=>(document.getElementById('title')||{}).textContent===HOME_TITLE||(document.getElementById('title')||{}).textContent==='iM.....a';
  /* ---- ★ボタン ---- */
  let fb=null;
  function paintFav(){
    if(!fb)return;const h=location.hash;
    fb.style.display=(!h||h==='#home'||isHome())?'none':'inline-block';
    const on=favs().some(x=>x.h===h);
    fb.textContent=on?'★ お気に入り済み':'☆ お気に入りに追加';fb.setAttribute('aria-pressed',String(on));
  }
  function toggleFav(){
    const h=location.hash;if(!h)return;let a=favs();
    if(a.some(x=>x.h===h))a=a.filter(x=>x.h!==h);else a.unshift({h,label:curLabel(),t:new Date().toISOString().slice(0,10)});
    saveFavs(a);paintFav();
  }
  function addBtn(){
    const nav=document.getElementById('topnav');if(!nav||document.getElementById('uxfav'))return;
    fb=document.createElement('button');fb.type='button';fb.id='uxfav';
    fb.style.cssText='display:none;font:inherit;font-size:13px;padding:6px 12px;margin-left:10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);cursor:pointer;white-space:nowrap;min-height:36px';
    fb.addEventListener('click',toggleFav);
    const lab=nav.querySelector('.navsel');(lab||nav).insertAdjacentElement('afterend',fb);paintFav();
  }
  /* ---- ホームの足し込み ---- */
  const COURSES=[
    ['#common/'+encodeURIComponent('トヨタ自動車')+'/'+encodeURIComponent('ソフトバンクグループ'),'2社の共通のつながりを見る','営業先との接点探しに。例はトヨタ自動車とソフトバンクグループ'],
    ['#openai','OpenAIの相関図を開く','出資者・経営陣・取引先が線でつながる。点を押すと説明と出典'],
    ['#extl','幹部の入れ替わり年表','OpenAI・Anthropicなどの経営陣の入社・退社を時系列で'],
    ['#flow','人材の流れランキング','どの会社へ人が流れているか。2社のあいだの移籍も'],
    ['#cf','確かさの一覧','公式発表・開示書類で確かめた割合を会社ごとに']];
  function guideHtml(first){
    return `<details id="uxguide" ${first?'open':''} style="margin:0 0 18px;padding:12px 16px;border:1px solid var(--line);border-radius:10px;background:var(--surface)">
      <summary style="cursor:pointer;font-weight:700;font-size:15px">はじめての方へ(30秒でわかる使い方)</summary>
      <ol style="margin:10px 0 6px;padding-left:20px;line-height:1.8;font-size:14px">
        <li>上の検索欄に、会社名か人名を入れる(カタカナ・英語どちらでも)。出てきた候補を選ぶと相関図が開きます。</li>
        <li>図の点(人・会社)を押すと、説明と出典のリンクが出ます。線はつながりの種類(出資・在籍・取引など)です。</li>
        <li>数字や線には「確かさ」の印(公式・開示・本人・報道・推定)が付いています。報道だけのものは、確かめ直し中です。</li>
      </ol>
      <div style="font-size:13px;color:var(--muted);margin:10px 0 6px">まず試すなら(押すとそのページが開きます)</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${COURSES.map(c=>`<a href="${c[0]}" title="${esc(c[2])}" style="display:inline-block;padding:7px 12px;border:1px solid var(--line);border-radius:8px;color:var(--fg);text-decoration:none;font-size:13px;min-height:20px">${esc(c[1])}</a>`).join('')}</div>
      <div style="font-size:12px;color:var(--muted);margin-top:10px">見ている画面のアドレスは、そのまま人に送れます(「リンクをコピー」)。気に入った画面は「☆ お気に入りに追加」で、このホームに並びます。</div>
    </details>`;
  }
  function favHtml(){
    const a=favs();
    const last=LS.get('uxLastVisit')||'';
    /* お気に入りの会社の新しい動き: UPDATES(最近の変化)のうち、会社のキーが一致するもの */
    const keys=new Set(a.map(x=>x.h.replace(/^#/,'')).filter(k=>typeof COMPANIES!=='undefined'&&COMPANIES[k]));
    let ups=[];try{if(typeof UPDATES!=='undefined')ups=UPDATES.filter(u=>(u.co||[]).some(c=>keys.has(c))).sort((x,y)=>y.d.localeCompare(x.d))}catch(e){}
    const fresh=last?ups.filter(u=>u.d>last):[];
    const show=(fresh.length?fresh:ups).slice(0,6);
    const nm=u=>{const c=(u.co||[]).find(k=>keys.has(k));return c&&COMPANIES[c]?COMPANIES[c].name:''};
    return `<div id="uxfavbox" style="margin:0 0 18px">
      <h3 style="margin:0 0 8px;font-size:15px">お気に入り${a.length?` <span style="color:var(--muted);font-weight:400">(${a.length})</span>`:''}</h3>
      ${a.length?`<div style="display:flex;flex-wrap:wrap;gap:8px">${a.map((x,i)=>`<span style="display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:8px;background:var(--surface)"><a href="${esc(x.h)}" style="padding:7px 4px 7px 12px;color:var(--fg);text-decoration:none;font-size:13px">${esc(x.label)}</a><button type="button" data-uxrm="${i}" aria-label="${esc(x.label)}をお気に入りから外す" style="font:inherit;font-size:13px;border:0;background:none;color:var(--muted);cursor:pointer;padding:7px 10px;min-height:32px">×</button></span>`).join('')}</div>`
      :`<p style="font-size:13px;color:var(--muted);margin:0">会社の図や人物のページで「☆ お気に入りに追加」を押すと、ここに並びます(このブラウザの中だけに保存)。</p>`}
      ${keys.size?`<h4 style="margin:14px 0 6px;font-size:13px">お気に入りの会社の動き${last&&fresh.length?`<span style="font-weight:400;color:var(--muted)">(前回 ${esc(last)} から ${fresh.length}件)</span>`:`<span style="font-weight:400;color:var(--muted)">${last?'(前回から新しい動きはありません。最近のものを出しています)':''}</span>`}</h4>
        ${show.length?`<ul style="list-style:none;padding:0;margin:0">${show.map(u=>`<li style="padding:5px 0;border-bottom:1px solid var(--line);font-size:13px"><b>${esc(u.d.slice(5).replace('-','/'))}</b> ${esc(nm(u))}: ${esc(u.t)} <small style="color:var(--muted)">(<a href="${esc(u.src&&u.src[1])}" target="_blank" rel="noopener">${esc(u.src&&u.src[0])}</a>)</small></li>`).join('')}</ul>`:'<p style="font-size:13px;color:var(--muted);margin:0">いまのところ動きの記録はありません。</p>'}`:''}
      ${a.length?`<p style="font-size:12px;color:var(--muted);margin:8px 0 0">メール・LINEでのお知らせはまだありません。動きは、毎朝の更新のあとこの画面で確かめられます。</p>`:''}
    </div>`;
  }
  let busy=false;
  function inject(){
    if(busy||!isHome()||document.getElementById('uxguide'))return;
    const root=document.getElementById('feedview');if(!root)return;
    const box=root.firstElementChild;if(!box)return;
    busy=true;
    try{
      const first=!LS.get('uxGuideSeen')&&innerWidth>600; /* 2026/12/19 スマホ幅では最初から閉じて、入口カードを先に見せる */
      const p=box.querySelector('.hm-hero')||box.querySelector('p'); /* 2026/12/19 ヒーロー(.hm-hero)があればその直後に入れる */
      const wrap=document.createElement('div');wrap.innerHTML=guideHtml(first)+favHtml();
      if(p)p.insertAdjacentElement('afterend',wrap);else box.insertBefore(wrap,box.firstChild);
      /* 開いた/閉じたを覚える(初回に見せたら、次からは閉じた状態) */
      LS.set('uxGuideSeen','1');
      wrap.querySelectorAll('[data-uxrm]').forEach(b=>b.addEventListener('click',()=>{const a=favs();a.splice(+b.dataset.uxrm,1);saveFavs(a);document.getElementById('uxguide').parentElement.remove();inject()}));
      /* 「前回来た日」は、ホームを開いたこの回の表示のあとに更新する(次に開いたとき、この日より新しい動きを出す) */
      LS.set('uxLastVisit',new Date().toISOString().slice(0,10));
    }finally{busy=false}
    paintFav();
  }
  document.addEventListener('DOMContentLoaded',()=>{
    addBtn();
    const root=document.getElementById('feedview');
    if(root)new MutationObserver(()=>setTimeout(()=>{inject();paintFav()},0)).observe(root,{childList:true});
    const t=document.getElementById('title');if(t)new MutationObserver(paintFav).observe(t,{childList:true,characterData:true,subtree:true});
    window.addEventListener('popstate',paintFav);
    setTimeout(()=>{inject();paintFav()},0);
  });
})();
