/* 表のCSV保存と印刷(PDF保存)ボタン(2026/12/07追加。index.html は書き換えず、表が出た画面に自動で足す)
   対象: 時価総額ランキング・スタートアップ一覧などの表(3行以上)と、確かさの一覧・調査の新着・人材の流れなどの長い一覧(12項目以上)。
   CSV: Excelで文字化けしないよう UTF-8(BOMつき)。リンクのある欄は「文字 (URL)」で出典も残す。最後の行に画面の題名・保存日・サイト名。
   印刷: 表だけを印刷用に出す(ブラウザの印刷画面で「PDFに保存」を選べる)。
   すでに「CSV」の文字のあるボタン類がある表と、2社の比較の表(自前でCSV保存あり)には足さない。 */
(function(){
  let timer=null;
  const today=()=>new Date().toISOString().slice(0,10);
  const title=()=>((document.getElementById('title')||{}).textContent||'表').trim();
  const cell=s=>'"'+String(s).replace(/\s+/g,' ').trim().replace(/"/g,'""')+'"';
  function rowsOf(tb){
    if(tb.tagName==='UL'||tb.tagName==='OL')return listRows(tb);
    const out=[];
    tb.querySelectorAll('tr').forEach(tr=>{
      if(tr.offsetParent===null&&tr.getClientRects().length===0)return;
      const cs=[...tr.children].filter(c=>/^(TD|TH)$/.test(c.tagName)).map(c=>{
        let t=c.innerText||c.textContent||'';
        const a=c.querySelector('a[href^="http"]');if(a&&!t.includes(a.href))t=t.trim()+' ('+a.href+')';
        return t});
      if(cs.length)out.push(cs)});
    return out}
  /* 表でない一覧(確かさの一覧・調査の新着・人材の流れなど): 1項目=1行。項目の中の要素ごとに列を分け、最初の外部リンクを最後の列に */
  const T=(el,sel)=>{const e=el.querySelector(sel);return e?(e.innerText||e.textContent||'').replace(/\s+/g,' ').trim():''};
  /* 列を分けたい一覧(2026/12/07): 幹部の年表(ol.xt)と人材の流れ(ol.frl)。見出し行つき */
  const SPECIAL={
    xt:{head:['日付','種類','確かさ','人','英語名','役職','内容','出典(名前)','出典(URL)'],
      row:li=>{const as=[...li.querySelectorAll('.xt-s a[href^="http"]')];return[T(li,'.xt-d'),T(li,'.xt-t'),T(li,'i.cf'),T(li,'.xt-h b'),T(li,'.xt-h small'),T(li,'.xt-r'),T(li,'.xt-n'),as.map(a=>a.textContent.trim()).join(' / '),as.map(a=>a.href).join(' ')]}},
    frl:{head:['順位','会社','純増','流入','流出','主な移籍先','主な出身元'],
      row:li=>{const b=[...li.querySelectorAll('.bars>span')].map(x=>x.textContent.replace(/[^0-9]/g,''));
        const tops=li.querySelector('.tops');let to='',fr='';
        if(tops){const parts=tops.innerHTML.split(/<br\s*\/?>/i).map(h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent.replace(/\s+/g,' ').trim()});
          parts.forEach(t=>{if(/^主な移籍先/.test(t))to=t.replace(/^主な移籍先:\s*/,'');else if(/^主な出身元/.test(t))fr=t.replace(/^主な出身元:\s*/,'')})}
        return[T(li,'.rk'),T(li,'.nm'),T(li,'.nt'),b[0]||'',b[1]||'',to,fr]}}};
  function special(ul){return ['xt','frl'].find(k=>ul.classList&&ul.classList.contains(k))}
  function listRows(ul){
    const sp=special(ul);
    if(sp){const out=[SPECIAL[sp].head];[...ul.children].filter(li=>li.tagName==='LI'&&li.getClientRects().length).forEach(li=>{const r=SPECIAL[sp].row(li);if(r.some(x=>x))out.push(r)});return out}
    const out=[];
    [...ul.children].filter(li=>li.tagName==='LI').forEach(li=>{
      if(li.getClientRects().length===0)return;
      const kids=[...li.children].filter(c=>c.tagName!=='BR'&&c.tagName!=='STYLE'&&(c.innerText||'').trim());
      let cs=kids.length>1?kids.map(c=>c.innerText):[li.innerText||li.textContent||''];
      cs=cs.map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
      const a=li.querySelector('a[href^="http"]');if(a)cs.push(a.href);
      if(cs.length)out.push(cs)});
    return out}
  function toCsv(tb){
    const R=rowsOf(tb);
    R.push([]);R.push(['題名: '+title(),'保存日: '+today(),'iM.....a']);
    return '﻿'+R.map(r=>r.map(cell).join(',')).join('\r\n')}
  function msg(bar,m){const s=bar.querySelector('.ux-xmsg');if(s){s.textContent=m;setTimeout(()=>{s.textContent=''},2500)}}
  function save(tb,bar){
    const f=title().replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,40)+'_'+today()+'.csv';
    const txt=toCsv(tb);
    if(typeof saveTextFile==='function')saveTextFile(f,txt,m=>msg(bar,m));
    else{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'}));a.download=f;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);msg(bar,'保存しました')}catch(e){msg(bar,'保存できませんでした')}}}
  function print(tb){
    let cap=tb.querySelector('caption.ux-cap');const made=!tb.querySelector('caption');
    if(made){cap=document.createElement('caption');cap.className='ux-cap';cap.style.cssText='text-align:left;font-weight:700;font-size:16px;padding:0 0 8px';cap.textContent=title()+'(iM.....a '+today()+')';tb.insertBefore(cap,tb.firstChild)}
    tb.classList.add('ux-print-target');document.body.classList.add('ux-printing');
    const done=()=>{document.body.classList.remove('ux-printing');tb.classList.remove('ux-print-target');if(made&&cap)cap.remove();window.removeEventListener('afterprint',done)};
    window.addEventListener('afterprint',done);
    try{window.print()}catch(e){done()}
    setTimeout(()=>{if(document.body.classList.contains('ux-printing')&&!matchMedia('print').matches)done()},1500)}
  function scan(){
    if((document.getElementById('title')||{}).textContent==='企業と人のつながりを見る'||(document.getElementById('title')||{}).textContent==='iM.....a')return;
    /* 表のほか、項目が12個以上ある長い一覧(ul/ol)にも足す。ほかの一覧の中の入れ子は除く */
    const lists=[...document.querySelectorAll('#feedview ul,#feedview ol')].filter(l=>l.children.length>=12&&!l.parentElement.closest('ul,ol')&&!l.closest('.cm-sug,.inv-sug,#kkwrap'));
    [...document.querySelectorAll('#feedview table,#rankview table,#uniview table,#profview table'),...lists].forEach(tb=>{
      if(tb.classList.contains('cp-t')||tb.closest('#kkwrap')||tb.dataset.uxx)return;
      if(tb.offsetParent===null)return;if(tb.tagName==='TABLE'&&tb.querySelectorAll('tr').length<3)return;
      const host=tb.parentElement;if(host&&/CSV/.test(host.innerText||'')&&host.querySelector('button'))return;
      tb.dataset.uxx='1';
      const bar=document.createElement('div');bar.className='ux-xbar';bar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0';
      const mk=(t,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='font:inherit;font-size:13px;padding:6px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);cursor:pointer;min-height:34px';b.addEventListener('click',fn);return b};
      bar.append(mk(tb.tagName==='TABLE'?'この表をCSVで保存':'この一覧をCSVで保存',()=>save(tb,bar)),mk('印刷・PDFで保存',()=>print(tb)));
      const s=document.createElement('span');s.className='ux-xmsg';s.style.cssText='font-size:12px;color:var(--muted)';bar.append(s);
      tb.insertAdjacentElement('beforebegin',bar)});
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const st=document.createElement('style');
    st.textContent='@media print{body.ux-printing *{visibility:hidden!important}body.ux-printing .ux-print-target,body.ux-printing .ux-print-target *{visibility:visible!important}body.ux-printing .ux-print-target{position:absolute;left:0;top:0;width:100%;color:#000;background:#fff}body.ux-printing .ux-print-target a{color:#000;text-decoration:none}}';
    document.head.appendChild(st);
    const go=()=>{clearTimeout(timer);timer=setTimeout(()=>{try{scan()}catch(e){console.error('export scan',e)}},300)};
    ['feedview','rankview','uniview','profview'].forEach(id=>{const e=document.getElementById(id);if(e)new MutationObserver(go).observe(e,{childList:true,subtree:true})});
    go();
  });
})();
