// 台湾の会社の月次売上の一覧(メニュー「台湾の月次売上」、2026/12/29追加)。
// データは持たず、開いたときに EARN(earnings.js)の各社の「【月次】○年○月の売上」の行から、一番新しい月を集めて並べる。
// 会社を足すときは TWM に [図のキー, 会社コード] を足すだけ(earnings.js に月次の行がある会社だけ出る)。
// 理由は会社が台湾証券取引所に出した備考欄の原文。空なら「説明なし」。TSMCだけ、SECの6-Kの月次報告が出典。
const TWM=[['tsmc','2330'],['foxconn','2317'],['quanta','2382'],['mediatek','2454'],['wistron','3231'],['wiwynn','6669'],['ase','3711'],['deltaelec','2308'],['inventec','2356']];
let twmSort='yoy';
// 過去13か月の並び。公式の数字が取れた月だけ棒を出し、取れない月は空欄(数字・棒なし)。履歴は twmhist.js(scripts/twm_hist.py)
function twmStrip(k,lastYm){
  const H=(typeof TWMHIST!=='undefined'&&TWMHIST[k])||{};
  const ms=[];let y=+lastYm.slice(0,4),m=+lastYm.slice(5);
  for(let i=0;i<13;i++){ms.unshift(y+'-'+String(m).padStart(2,'0'));m--;if(!m){m=12;y--}}
  const vals=ms.map(q=>H[q]?H[q][0]:null),mx=Math.max(...vals.filter(v=>v!=null),1),have=vals.filter(v=>v!=null).length;
  const bars=ms.map((q,i)=>{const v=vals[i];const lb=(+q.slice(5))+'月';
    return `<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:44px" title="${q} ${v==null?'(公式の数字が取れず空欄)':v.toLocaleString()+'億台湾ドル'}">${v==null?'':`<div style="width:70%;height:${Math.max(2,Math.round(v/mx*34))}px;background:var(--invest);border-radius:2px 2px 0 0"></div>`}<span class="meta" style="font-size:9px;line-height:1.2">${lb}</span></div>`}).join('');
  return `<div style="display:flex;gap:1px;margin-top:6px;border-bottom:1px solid var(--line)" role="img" aria-label="過去13か月の月次売上(取れない月は空欄)">${bars}</div><div class="meta" style="margin-top:2px">過去13か月(${ms[0].replace('-','年')}月〜${ms[12].replace('-','年')}月)の売上。公式の数字が取れた${have}か月だけ棒を出し、取れない月は空欄です。</div>`;
}
function twmCollect(){
  const num=x=>parseFloat(String(x||'').replace(/,/g,''));
  return TWM.map(([k,code])=>{
    const E=(typeof EARN!=='undefined')&&EARN[k];if(!E)return null;
    const rows=E.rows.filter(r=>/^【月次】/.test(r[0]));if(!rows.length)return null;
    const r=rows[0],m=/(\d+)年(\d+)月/.exec(r[0]);
    const src=E.src.filter(s=>/月次|台湾証券取引所|決算|7〜9月|四半期/.test(s[0]));
    const qr=E.rows.find(r=>!/^【月次】/.test(r[0])&&/^売上/.test(r[0])),qp=/(\d{4})年(\d+〜\d+)月/.exec(E.p||'');
    const q=qr?{lb:qp?qp[1]+'年'+qp[2]+'月':'四半期',amt:qr[1],ly:qr[2],tx:qr[3],yoy:num(qr[3]),why:qr[4]}:null;
    const lastYm=m?m[1]+'-'+String(m[2]).padStart(2,'0'):'';
    return{k,code,lastYm,q,name:(typeof COMPANIES!=='undefined'&&COMPANIES[k]&&COMPANIES[k].name)||k,ym:m?m[1]+'年'+m[2]+'月':'',amt:r[1],ly:r[2],yoy:num(r[3]),yoyTx:r[3],why:r[4],src:src.length?src:E.src.slice(-1),n:rows.length};
  }).filter(Boolean);
}
function showTwMonthly(){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='台湾の月次売上';document.title='台湾の月次売上';
  document.getElementById('note').textContent='';
  twmRender();
}
function twmRender(){
  const esc=kkEsc;let L=twmCollect();
  L=L.sort((a,b)=>twmSort==='name'?a.name.localeCompare(b.name):twmSort==='q'?((b.q?b.q.yoy:-1e9)-(a.q?a.q.yoy:-1e9)):b.yoy-a.yoy);
  const btn=(id,lb)=>`<button type="button" data-tws="${id}" aria-pressed="${twmSort===id}">${lb}</button>`;
  const rows=L.map((x,i)=>{
    const src=x.src.map(([t,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' / ');
    const w=Math.max(2,Math.min(100,x.yoy));
    return `<li style="display:block;border-top:1px solid var(--line);padding:10px 0"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><span class="meta">${i+1}位</span><b style="min-width:0;overflow-wrap:anywhere"><a href="#" data-tk="${esc(x.k)}">${esc(x.name)}</a></b><span class="meta">${esc(x.ym)}の売上 <b>${esc(x.amt)}</b>(前年の同じ月 ${esc(x.ly)})</span></div><div style="height:8px;background:var(--line);border-radius:4px;margin:6px 0"><div style="height:8px;width:${w}%;background:var(--invest);border-radius:4px"></div></div><div><b>前年の同じ月から ${esc(x.yoyTx)}</b></div><div class="meta" style="margin-top:2px;overflow-wrap:anywhere">理由: ${esc(String(x.why).replace(/。前月比は.*$/,'。'))}</div><div class="meta" style="margin-top:2px;overflow-wrap:anywhere">${esc(String(x.why).match(/前月比は.*$/)||'')}</div>${x.lastYm?twmStrip(x.k,x.lastYm):''}${x.q?`<div style="margin-top:6px"><b>四半期(${esc(x.q.lb)})の売上 ${esc(x.q.amt)}${x.q.ly?'(前年 '+esc(x.q.ly)+')':''} 前年比 ${esc(x.q.tx)}</b></div><div class="meta" style="margin-top:2px;overflow-wrap:anywhere">四半期の理由: ${esc(x.q.why)}</div>`:''}<div class="meta" style="margin-top:2px;overflow-wrap:anywhere">出典: ${src||'なし'}</div></li>`}).join('');
  FEEDEL.innerHTML=`<style>.twbar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.twbar button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}</style>
  <p class="note">台湾の主なAI関連の会社の、最新月の売上(台湾ドル)を、前年の同じ月と比べた増減の大きい順に並べています。理由は、会社が台湾証券取引所に出した備考欄の原文(日本語訳つき)です。備考欄が空の会社は「説明なし」と出します。TSMCだけ、SECに出された月次報告(6-K)が出典です。各社の下の棒は過去13か月の推移で、会社の報告に載った月(当月・前月・前年の同じ月)だけ数字が取れるため、ほかの月は空欄です(毎週の更新で増えます)。数字は会社の月次の報告で、決算(四半期・通期)とは別です。四半期の行は、各社の決算発表に載った7〜9月の売上と前年比で、「四半期の前年比の大きい順」でも並べ替えられます(前年の数字が公式にない会社は増減率だけです)。会社の名前を押すと、その会社の図が開きます。</p>
  <div class="twbar" role="group" aria-label="並べ方">${btn('yoy','前年比の大きい順')}${btn('q','四半期の前年比の大きい順')}${btn('name','名前順')}</div>
  <ul class="rel">${rows||'<li>まだありません</li>'}</ul>`;
  FEEDEL.querySelectorAll('button[data-tws]').forEach(b=>b.addEventListener('click',()=>{twmSort=b.dataset.tws;twmRender()}));
  FEEDEL.querySelectorAll('a[data-tk]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();ctrail=[];build(a.dataset.tk)}));
}
