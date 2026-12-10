// ===== 人材の流れランキング(メニュー「人材の流れ」。2026年11月18日に追加) =====
// 人の出入りが多い会社を並べる。データは持たず、開いたときに各社の図(DATA)の「出身」「移籍先」の線と、
// 調査タスク(引き抜き)が足した人の動き(finds.js の FINDLINKS。各社の図に入っている)から数える。
// 同じ人の同じ移籍が2社の図に出てくるときは1件にまとめる。
let frCmpYear='2026';
let frSort='in',frPeriod='all',frQ='',frRows=null,frMoves=null,frView='co',frPair=null;
function frKey(id,name){
  if(id&&COMPANIES[id])return id;
  if(id&&ALIAS[id]&&COMPANIES[ALIAS[id]])return ALIAS[id];
  // 名前の照らし合わせは会社だけにする(「MIT」を同じ名前のVC・ソフトなどにしない)
  const k=typeof fres==='function'?fres(name):null;
  return k&&COMPANIES[k]&&!/^(vc|aq)_/.test(k)?k:'n:'+fnorm(name);
}
// Google Brain は Google DeepMind にまとめる(移籍マップと同じ)
const FR_MERGE={'n:googlebrain':'gdm'};
// 大学・学校(出身校)と本の題名は会社の出入りに数えない
const FR_SCHOOL=/出身校|大学|University|College|カレッジ|^MIT$|^UC|Stanford|Harvard|Berkeley|高校|高等専門学校|^『/;  // 『』は本の題名(会社ではない)
function frCollect(){
  const seen=new Map();
  Reflect.ownKeys(COMPANIES).forEach(c=>{
    if(typeof c!=='string'||c.startsWith('__')||!DATA[c])return;let d;try{d=DATA[c]()}catch(e){return}
    const by=Object.fromEntries(d.N.map(n=>[n.id,n]));const cn=COMPANIES[c].name;
    d.E.forEach(e=>{
      if(e.k!=='from'&&e.k!=='moved')return;let P=by[e.a],O=by[e.b];if(!P||!O)return;
      if(P.kind!=='p'){[P,O]=[O,P]}if(P.kind!=='p'||O.kind==='p'||O.id===d.center||FR_SCHOOL.test(O.role||'')||FR_SCHOOL.test(O.name))return;
      let ok=frKey(O.id,O.name);ok=FR_MERGE[ok]||ok;const ck=FR_MERGE[c]||c;if(ok===ck)return;
      const on=COMPANIES[ok]?COMPANIES[ok].name:O.name;
      const en=(d.EN||{})[P.id]||'';
      const m=e.k==='from'?{a:ok,an:on,b:ck,bn:cn,y:+(e.since||P.from)||0}:{a:ck,an:cn,b:ok,bn:on,y:+(P.to||e.since)||0};
      const pk=fnorm(en||P.name)+'|'+m.a+'|'+m.b;
      const src=(e.src||[]).filter(k=>DS[k]);
      const old=seen.get(pk);
      if(old){if(!old.y&&m.y)old.y=m.y;src.forEach(k=>{if(!old.src.includes(k))old.src.push(k)});if(e.fd)old.fd=1;if(e.cf&&!old.cf)old.cf=e.cf;return}
      seen.set(pk,Object.assign(m,{p:P.name,en,src,fd:e.fd?1:0,cf:e.cf||P.cf||''}));
    });
  });
  // 経由の移籍(2026/11/19追加): 同じ人に A→X と X→B があるとき、図に「A出身でBへ」とある A→B は直接の移籍ではないので数えない
  // 例: シュルマンは OpenAI→Anthropic(2024)→Thinking Machines Lab(2025)。OpenAI→TML は経由として外す(データは消さない)
  const all=[...seen.values()],byP={};all.forEach(m=>{const k=fnorm(m.en||m.p);(byP[k]||(byP[k]=[])).push(m)});
  Object.values(byP).forEach(L=>{if(L.length<3)return;L.forEach(m=>{if(L.some(x=>x!==m&&x.a===m.a&&L.some(z=>z!==m&&z.a===x.b&&z.b===m.b)))m.via=1})});
  FR_VIA=all.filter(m=>m.via);
  return all.filter(m=>!m.via);
}
let FR_VIA=[];
function frAgg(moves){
  const R={};const row=(k,n)=>R[k]||(R[k]={k,name:n,inn:[],out:[]});
  moves.forEach(m=>{row(m.a,m.an).out.push(m);row(m.b,m.bn).inn.push(m)});
  return Object.values(R).map(r=>Object.assign(r,{i:r.inn.length,o:r.out.length,net:r.inn.length-r.out.length}));
}
function frTop(list,side){
  const c={};list.forEach(m=>{const n=side==='b'?m.bn:m.an,k=side==='b'?m.b:m.a;(c[k]||(c[k]=[n,0,k]))[1]++});
  return Object.values(c).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0]));
}
function showFlowRank(){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='人材の流れランキング';document.title='人材の流れランキング';
  document.getElementById('note').textContent='';
  FEEDEL.innerHTML='<p class="meta" style="padding:20px 0">各社の図から人の動きを数えています…</p>';
  setTimeout(()=>{if(!frMoves)frMoves=frCollect();frRender()},30);
}
const FR_CSS=`<style>
  .frt{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 12px}
  .frt div{border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--surface);min-width:0;max-width:100%}
  .frt b{display:block;font-size:22px;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.frt small{color:var(--muted);font-size:12px}
  .frbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:13px}
  .frbar button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}
  .frbar input{min-width:0;max-width:100%;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
  .frl{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-width:900px}
  .frl>li{border:1px solid var(--line);border-radius:8px;background:var(--surface);min-width:0}
  .frl summary{display:grid;grid-template-columns:2em minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:8px 10px;cursor:pointer;list-style:none}
  .frl summary::-webkit-details-marker{display:none}
  .frl .rk{font-variant-numeric:tabular-nums;color:var(--muted);font-size:13px}
  .frl .nm{font-weight:700;min-width:0;overflow-wrap:anywhere}
  .frl .nt{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
  .frl .up{color:var(--active)}.frl .dn{color:var(--left)}.frl .ev{color:var(--muted)}
  .frl .bars{grid-column:2/-1;display:grid;grid-template-columns:3.6em minmax(0,1fr);gap:2px 6px;font-size:12px;color:var(--muted);align-items:center}
  .frl .bars i{display:block;height:7px;border-radius:4px;min-width:2px}
  .frl .tops{grid-column:2/-1;font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}
  .frl .tops b{color:var(--fg)}
  .frd{padding:0 10px 10px 10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px;font-size:13px}
  .frd h4{margin:6px 0 4px;font-size:13px}
  .frd ul{margin:0;padding:0;list-style:none;display:grid;gap:5px}.frd li{overflow-wrap:anywhere}
  .frl .tops a,.frpr a{color:inherit;text-decoration:underline;text-decoration-color:var(--line)}
  .frsel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 12px}
  .frsel select{min-width:0;max-width:calc(100vw - 32px);width:100%;flex:1 1 200px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg)}
  .frpv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px;max-width:900px;margin:0 0 14px}
  .frpv>div{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:10px 12px;min-width:0;font-size:13px}
  .frpv h3{margin:0 0 6px;font-size:15px;overflow-wrap:anywhere}.frpv h3 b{font-size:22px;color:var(--active);font-variant-numeric:tabular-nums}
  .frpv ul{margin:0;padding:0;list-style:none;display:grid;gap:5px}.frpv li{overflow-wrap:anywhere}
  .frpv a,.frd a,.frpv li *,.frd li *{overflow-wrap:anywhere;word-break:break-word}
  .frtalk{border:1px solid var(--line);border-left:4px solid var(--invest);border-radius:8px;background:var(--surface);padding:10px 12px;max-width:900px;margin:0 0 14px;font-size:14px;overflow-wrap:anywhere}
  .frpr{list-style:none;margin:0;padding:0;display:grid;gap:5px;max-width:900px}
  .frpr li{display:grid;grid-template-columns:2em minmax(0,1fr) auto;gap:8px;align-items:center;border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:7px 10px;font-size:13.5px}
  .frpr .c{font-variant-numeric:tabular-nums;font-weight:700;text-align:right;white-space:nowrap}
  </style>`;
// 経由の移籍の一覧(2026/11/19追加): 数には入れず、「どこを経由したか」を小さく出す
function frViaPath(m){
  const k=fnorm(m.en||m.p);const L=frMoves.filter(x=>fnorm(x.en||x.p)===k);
  const x=L.find(x=>x.a===m.a&&L.some(z=>z.a===x.b&&z.b===m.b));return x?x.bn:'';
}
function frViaHtml(list,cls){
  if(!list.length)return '';
  return `<div class="${cls||''}" style="grid-column:1/-1;font-size:12.5px;color:var(--muted);max-width:900px;margin:0 0 12px"><h4 style="margin:4px 0;font-size:13px;color:var(--fg)">経由の移籍 <small class="meta">${list.length}件・数には入れていません</small></h4><ul style="margin:0;padding-left:18px;display:grid;gap:3px">${list.map(m=>{const v=frViaPath(m);return `<li><b style="color:var(--fg)">${frEsc(m.p)}</b> ${frEsc(m.an)} → ${v?`<b>${frEsc(v)}</b>(経由) → `:''}${frEsc(m.bn)}${m.y?` ・ ${m.y}年`:''}</li>`}).join('')}</ul></div>`;
}
function frEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function frRender(){
  const Y=new Date().getFullYear();
  const P={all:[0,'全期間'],y3:[Y-2,`${Y-2}年から`],y1:[Y,`${Y}年だけ`]};
  const from=P[frPeriod][0];
  const moves=frMoves.filter(m=>!from||m.y>=from);
  if(frView==='pair')return frRenderPair(moves,P);
  if(frView==='cmp')return frRenderCmp();
  let rows=frAgg(moves);
  const S={in:(a,b)=>b.i-a.i||b.net-a.net,out:(a,b)=>b.o-a.o||a.net-b.net,net:(a,b)=>b.net-a.net||b.i-a.i,loss:(a,b)=>a.net-b.net||b.o-a.o};
  rows.sort(S[frSort]);
  if(frSort==='net')rows=rows.filter(r=>r.net>0);if(frSort==='loss')rows=rows.filter(r=>r.net<0);
  const q=fnorm(frQ);if(q)rows=rows.filter(r=>fnorm(r.name).includes(q));
  const all=frAgg(moves);
  const topIn=all.slice().sort(S.in)[0],topOut=all.slice().sort(S.out)[0],topNet=all.slice().sort(S.net)[0];
  const fdN=moves.filter(m=>m.fd).length;
  const max=Math.max(1,...rows.map(r=>Math.max(r.i,r.o)));
  const yr=y=>y?y+'年':'年不明';
  const ppl=(list,side)=>list.slice().sort((x,y)=>(y.y||0)-(x.y||0)).map(m=>`<li><b>${frEsc(m.p)}</b>${m.en&&m.en!==m.p?` <small class="meta">${frEsc(m.en)}</small>`:''} <span class="meta">${side==='b'?'→ '+frEsc(m.bn):'← '+frEsc(m.an)} ・ ${yr(m.y)}${m.fd?' ・ 調査で追加':''}</span>${m.src.length?`<br><small>出典: ${dealSrcHtml(m.src,m.cf)}</small>`:''}</li>`).join('');
  const chips=(t,k,side)=>t.slice(0,3).map(([n,c,o])=>`<a href="#" data-pa="${frEsc(side==='b'?k:o)}" data-pb="${frEsc(side==='b'?o:k)}">${frEsc(n)}</a> <b>${c}</b>`).join('、')||'<span class="meta">なし</span>';
  FEEDEL.innerHTML=`${FR_CSS}
  ${frTabs()}
  <p style="font-size:13px;color:var(--muted);margin:0 0 10px;max-width:72ch">相関図に記録した「出身」「移籍先」のつながりと、毎朝の調査(引き抜き)で見つけた人の動きから、会社ごとの人の出入りを数えました。<b>流入</b>=ほかの会社から入ってきた人、<b>流出</b>=ほかの会社へ移った人、<b>純増</b>=流入−流出です。相関図に載っている人だけなので、実際の移籍の一部です。会社名を押すと、主な移籍先・出身元と人の一覧が開きます。移籍先・出身元の会社名を押すと、2社のあいだの流れを見られます。</p>
  <div class="frt"><div><b>${moves.length}</b><small>移籍の件数(${frEsc(P[frPeriod][1])})</small></div>
   ${topIn?`<div><b>${frEsc(topIn.name)}</b><small>いちばん人が入った会社(${topIn.i}人)</small></div>`:''}
   ${topOut?`<div><b>${frEsc(topOut.name)}</b><small>いちばん人が出た会社(${topOut.o}人)</small></div>`:''}
   ${topNet&&topNet.net>0?`<div><b>${frEsc(topNet.name)}</b><small>純増がいちばん多い会社(+${topNet.net})</small></div>`:''}</div>
  <div class="frbar" role="group" aria-label="期間"><span class="meta">期間</span>${Object.entries(P).map(([v,[,t]])=>`<button type="button" data-p="${v}" aria-pressed="${frPeriod===v}">${t}</button>`).join('')}</div>
  <div class="frbar" role="group" aria-label="並べ方"><span class="meta">並べ方</span>${[['in','流入が多い順'],['out','流出が多い順'],['net','純増(集まる会社)'],['loss','純減(出ていく会社)']].map(([v,t])=>`<button type="button" data-s="${v}" aria-pressed="${frSort===v}">${t}</button>`).join('')}</div>
  <div class="frbar"><input type="search" id="frq" placeholder="会社名で絞り込む" value="${frEsc(frQ)}" aria-label="会社名で絞り込む"> <span class="meta">${rows.length}社</span></div>
  <ol class="frl">${rows.slice(0,150).map((r,i)=>`<li><details><summary><span class="rk">${i+1}</span><span class="nm">${frEsc(r.name)}</span>
    <span class="nt ${r.net>0?'up':r.net<0?'dn':'ev'}" title="純増">${r.net>0?'+':''}${r.net}</span>
    <span class="bars"><span>流入 ${r.i}</span><i style="width:${r.i*100/max}%;background:var(--active)"></i><span>流出 ${r.o}</span><i style="width:${r.o*100/max}%;background:var(--left)"></i></span>
    <span class="tops">${r.o?`主な移籍先: ${chips(frTop(r.out,'b'),r.k,'b')}`:''}${r.o&&r.i?'<br>':''}${r.i?`主な出身元: ${chips(frTop(r.inn,'a'),r.k,'a')}`:''}</span></summary>
    <div class="frd">${r.i?`<div><h4>入ってきた人(${r.i}人)</h4><ul>${ppl(r.inn,'a')}</ul></div>`:''}${r.o?`<div><h4>出ていった人(${r.o}人)</h4><ul>${ppl(r.out,'b')}</ul></div>`:''}
    ${frViaHtml(FR_VIA.filter(m=>(m.a===r.k||m.b===r.k)&&(!from||m.y>=from)))}
    ${COMPANIES[r.k]?`<div style="grid-column:1/-1"><a href="#" data-k="${frEsc(r.k)}">${frEsc(r.name)}の相関図を見る ▸</a></div>`:''}</div></details></li>`).join('')}</ol>
  ${rows.length>150?`<p class="note">上位150社まで表示しています。会社名で絞り込むと、ほかの会社も見られます。</p>`:''}
  <div class="note" style="margin-top:14px;border-left:3px solid var(--line,#999);padding-left:10px"><b>参考: 業界全体の数字(報道ベース)</b><br>SignalFireの2025年5月のレポート(LinkedInのデータ)を、Fortuneなどが報じた内容です。2年間在籍する人の割合は Anthropic 80%・DeepMind 78%・OpenAI 67%・Meta 64%。OpenAIからAnthropicへ移る人は、逆の約8倍、DeepMindからAnthropicへは約11倍とされています。<span class="note">※SignalFireの原典ページは、この環境から開けず未確認です。LinkedInに載る人だけの数字で、この画面の数え方とは別物です。出典: <a href="https://fortune.com/2025/06/03/openai-deepmind-anthropic-loosing-engineers-ai-talent-war/" target="_blank" rel="noopener">Fortune(2025/6/3)</a>、<a href="https://www.signalfire.com/blog/signalfire-state-of-talent-report-2025" target="_blank" rel="noopener">SignalFire(原典)</a></span></div>
  <p class="note" style="margin-top:14px">年は、移った先に入った年(わかる場合)です。年がわからない移籍は「全期間」にだけ数えます。同じ人が同じ会社へ移った記録が2社の図にあるときは1件にまとめ、Google BrainはGoogle DeepMindにまとめ、大学などの出身校は数えていません。ほかの会社を経由した移籍(例: シュルマンのOpenAI→Thinking Machines LabはAnthropic経由)は、経由した先への移籍として数え、直接の移籍としては数えていません(${FR_VIA.length}件)。うち${fdN}件は毎朝の調査タスクが出典つきで足したもので、報道ベースのものを含みます。開いたときに各社の図から数え直すので、相関図に人が足されると自動で増えます。</p>`;
  FEEDEL.querySelectorAll('.frbar button[data-s]').forEach(b=>b.addEventListener('click',()=>{frSort=b.dataset.s;frRender()}));
  FEEDEL.querySelectorAll('.frbar button[data-p]').forEach(b=>b.addEventListener('click',()=>{frPeriod=b.dataset.p;frRender()}));
  const qi=document.getElementById('frq');qi.addEventListener('input',()=>{frQ=qi.value;const pos=qi.selectionStart;frRender();const n=document.getElementById('frq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}});
  frWire();
  FEEDEL.querySelectorAll('.frl a[data-k]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();build(a.dataset.k);window.scrollTo(0,0)}));
}

// ----- 2社のあいだの流れ(2026年11月18日に追加): 2社を選ぶと、両方向の移籍と人の一覧、営業の話題の例を出す。下に、よくある移籍ルートの一覧 -----
function frTabs(){return `<div class="frbar" role="group" aria-label="見かた"><span class="meta">見かた</span><button type="button" data-v="co" aria-pressed="${frView==='co'}">会社のランキング</button><button type="button" data-v="pair" aria-pressed="${frView==='pair'}">2社のあいだの流れ</button><button type="button" data-v="cmp" aria-pressed="${frView==='cmp'}">主要AI企業の入退社比較</button></div>`}
function frWire(){
  FEEDEL.querySelectorAll('.frbar button[data-v]').forEach(b=>b.addEventListener('click',()=>{frView=b.dataset.v;frRender()}));
  FEEDEL.querySelectorAll('a[data-pa]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();frView='pair';frPair={a:a.dataset.pa,b:a.dataset.pb};frRender();window.scrollTo(0,0)}));
}
function frPairs(moves){
  const R={};moves.forEach(m=>{const [x,y]=m.a<m.b?[m.a,m.b]:[m.b,m.a];const k=x+'\u0001'+y;const r=R[k]||(R[k]={a:m.a,an:m.an,b:m.b,bn:m.bn,ab:0,ba:0});if(m.a===r.a)r.ab++;else r.ba++});
  return Object.values(R).map(r=>{if(r.ba>r.ab)[r.a,r.an,r.b,r.bn,r.ab,r.ba]=[r.b,r.bn,r.a,r.an,r.ba,r.ab];r.t=r.ab+r.ba;return r}).sort((x,y)=>y.t-x.t||y.ab-x.ab||x.an.localeCompare(y.an));
}
function frTalk(A,B,ab,ba){
  const last=l=>l.slice().sort((x,y)=>(y.y||0)-(x.y||0))[0];
  const one=(F,T,l)=>{if(!l.length)return '';const m=last(l);return `${F}から${T}へ${l.length}人が移っています(最近は${m.p}${m.y?'、'+m.y+'年':''})。`};
  let t=one(A,B,ab)+one(B,A,ba);
  if(!t)return `${A}と${B}のあいだの移籍は、相関図にはまだ記録がありません。`;
  if(ab.length&&ba.length)t+=`人の行き来がある2社です。`;
  else if(ab.length>=3)t+=`${A}の人材が${B}に集まっている流れです。`;
  else if(ba.length>=3)t+=`${B}の人材が${A}に集まっている流れです。`;
  return t;
}
function frRenderPair(moves,P){
  const cos=frAgg(frMoves).sort((x,y)=>(y.i+y.o)-(x.i+x.o)||x.name.localeCompare(y.name));
  const pairs=frPairs(moves);
  if(!frPair||!cos.some(c=>c.k===frPair.a)||!cos.some(c=>c.k===frPair.b)){const t=frPairs(frMoves)[0];frPair=t?{a:t.a,b:t.b}:{a:cos[0].k,b:cos[1].k}}
  const nm=k=>(cos.find(c=>c.k===k)||{}).name||k;
  const A=nm(frPair.a),B=nm(frPair.b);
  const ab=moves.filter(m=>m.a===frPair.a&&m.b===frPair.b),ba=moves.filter(m=>m.a===frPair.b&&m.b===frPair.a);
  const yr=y=>y?y+'年':'年不明';
  const ppl=l=>l.length?`<ul>${l.slice().sort((x,y)=>(y.y||0)-(x.y||0)).map(m=>`<li><b>${frEsc(m.p)}</b>${m.en&&m.en!==m.p?` <small class="meta">${frEsc(m.en)}</small>`:''} <span class="meta">${yr(m.y)}${m.fd?' ・ 調査で追加':''}</span>${m.src.length?`<br><small>出典: ${dealSrcHtml(m.src,m.cf)}</small>`:''}</li>`).join('')}</ul>`:'<p class="meta" style="margin:0">記録なし</p>';
  const opt=sel=>cos.map(c=>`<option value="${frEsc(c.k)}"${c.k===sel?' selected':''}>${frEsc(c.name)}(入${c.i}・出${c.o})</option>`).join('');
  const talk=frTalk(A,B,ab,ba);
  FEEDEL.innerHTML=`${FR_CSS}${frTabs()}
  <p style="font-size:13px;color:var(--muted);margin:0 0 10px;max-width:72ch">2社を選ぶと、そのあいだで動いた人を両方向に並べます。営業先との話題づくりや、どこからどこへ人が流れているかを見るのに使えます。下の「よくある移籍ルート」を押しても選べます。</p>
  <div class="frbar" role="group" aria-label="期間"><span class="meta">期間</span>${Object.entries(P).map(([v,[,t]])=>`<button type="button" data-p="${v}" aria-pressed="${frPeriod===v}">${t}</button>`).join('')}</div>
  <div class="frsel"><select id="frpa" aria-label="1社目">${opt(frPair.a)}</select><button type="button" id="frsw" title="入れかえる" aria-label="2社を入れかえる">⇄</button><select id="frpb" aria-label="2社目">${opt(frPair.b)}</select></div>
  <div class="frpv"><div><h3>${frEsc(A)} → ${frEsc(B)} <b>${ab.length}</b>人</h3>${ppl(ab)}</div><div><h3>${frEsc(B)} → ${frEsc(A)} <b>${ba.length}</b>人</h3>${ppl(ba)}</div></div>
  ${frViaHtml(FR_VIA.filter(m=>((m.a===frPair.a&&m.b===frPair.b)||(m.a===frPair.b&&m.b===frPair.a))&&(!P[frPeriod][0]||m.y>=P[frPeriod][0])),'frpv-via')}
  <div class="frtalk"><div class="meta" style="font-size:12px;margin-bottom:4px">話題の例(そのまま使う前に、出典を確かめてください)</div><span id="frtk">${frEsc(talk)}</span>
   <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" id="frcp">文をコピー</button>${COMPANIES[frPair.a]?`<a href="#" data-k="${frEsc(frPair.a)}">${frEsc(A)}の相関図 ▸</a>`:''}${COMPANIES[frPair.b]?`<a href="#" data-k="${frEsc(frPair.b)}">${frEsc(B)}の相関図 ▸</a>`:''}${COMPANIES[frPair.a]&&COMPANIES[frPair.b]&&typeof showCommon==='function'?`<a href="#" id="frcm">2社の共通のつながりを見る ▸</a>`:''}</div></div>
  <h3 style="margin:16px 0 6px;font-size:15px">よくある移籍ルート(${frEsc(P[frPeriod][1])}、上位${Math.min(30,pairs.length)})</h3>
  <ol class="frpr">${pairs.slice(0,30).map((r,i)=>`<li><span class="meta">${i+1}</span><span style="min-width:0;overflow-wrap:anywhere"><a href="#" data-pa="${frEsc(r.a)}" data-pb="${frEsc(r.b)}">${frEsc(r.an)} → ${frEsc(r.bn)}</a>${r.ba?` <span class="meta">(逆向き ${r.ba}人)</span>`:''}</span><span class="c">${r.ab}人</span></li>`).join('')}</ol>
  <p class="note" style="margin-top:14px">数え方は会社のランキングと同じです(相関図に載っている人だけ。同じ移籍は1件、出身校は数えない)。話題の例は記録から機械的に作った文です。</p>`;
  FEEDEL.querySelectorAll('.frbar button[data-p]').forEach(b=>b.addEventListener('click',()=>{frPeriod=b.dataset.p;frRender()}));
  const pa=document.getElementById('frpa'),pb=document.getElementById('frpb');
  pa.addEventListener('change',()=>{frPair={a:pa.value,b:pb.value};frRender()});pb.addEventListener('change',()=>{frPair={a:pa.value,b:pb.value};frRender()});
  document.getElementById('frsw').addEventListener('click',()=>{frPair={a:frPair.b,b:frPair.a};frRender()});
  document.getElementById('frcp').addEventListener('click',ev=>{const b=ev.currentTarget;const done=()=>{b.textContent='コピーしました'};try{navigator.clipboard.writeText(talk).then(done,()=>{})}catch(e){}});
  const cm=document.getElementById('frcm');if(cm)cm.addEventListener('click',ev=>{ev.preventDefault();showCommon(A,B)});
  FEEDEL.querySelectorAll('.frtalk a[data-k]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();build(a.dataset.k);window.scrollTo(0,0)}));
  frWire();
}

// ----- 営業資料(1枚、common.js の cmBriefData)から使う: 2社のあいだの移籍を両方向で返す(2026年11月18日に追加) -----
function frKeyOf(code,name){let k=code&&COMPANIES[code]?code:frKey('',name);return FR_MERGE[k]||k}
function frBetween(codeA,nameA,codeB,nameB){
  if(!frMoves)frMoves=frCollect();
  const a=frKeyOf(codeA,nameA),b=frKeyOf(codeB,nameB);if(a===b)return {ab:[],ba:[]};
  const srt=l=>l.sort((x,y)=>(y.y||0)-(x.y||0));
  return {ab:srt(frMoves.filter(m=>m.a===a&&m.b===b)),ba:srt(frMoves.filter(m=>m.a===b&&m.b===a))};
}


// ----- 主要AI企業の入退社比較(2026年12月1日に追加): 幹部の年表(EXECTL・EXECTL_AUTO)の「入社」「退社」を会社ごとに数えて並べる。データは持たない -----
// 幹部級・話題になった人の記録だけなので、会社の人数全体の増減ではない。
function frCmpName(t){return String(t||'').replace(/[((].*$/,'').trim()}
function frCmpData(year){
  const A=(typeof EXECTL_AUTO!=='undefined')?EXECTL_AUTO:{};
  return Object.keys(EXECTL).map(k=>{
    const D=EXECTL[k],all=D.ev.concat(A[k]||[]).filter(e=>year==='all'||e.d.slice(0,4)===year);
    const inn=all.filter(e=>e.t==='in').sort((a,b)=>a.d<b.d?1:-1),out=all.filter(e=>e.t==='out').sort((a,b)=>a.d<b.d?1:-1);
    const cnt=(L,f)=>{const c={};L.forEach(e=>{const n=frCmpName(e[f]);if(n&&n!=='未発表')c[n]=(c[n]||0)+1});return Object.entries(c).sort((x,y)=>y[1]-x[1])};
    return {k,name:D.name,asof:D.asof,inn,out,net:inn.length-out.length,to:cnt(out,'to'),from:cnt(inn,'from'),rep:all.filter(e=>(e.t==='in'||e.t==='out')&&e.cf==='r').length,n:inn.length+out.length};
  });
}
function frCmpWeak(r,year){
  const W=[],S=[];const yl=year==='all'?'全期間':year+'年';
  if(r.out.length>r.inn.length)W.push(`${yl}は出た人(${r.out.length})が入った人(${r.inn.length})を上回っています`);
  else if(r.inn.length>r.out.length)S.push(`${yl}は入った人(${r.inn.length})が出た人(${r.out.length})を上回っています`);
  else if(r.n)S.push(`${yl}は入った人と出た人が同数(${r.inn.length})です`);
  const top=r.to.find(x=>x[1]>=2);if(top)W.push(`出た人のうち${top[1]}人が「${top[0]}」へ移っています`);
  const fr=r.from.find(x=>x[1]>=2);if(fr)S.push(`入った人のうち${fr[1]}人が「${fr[0]}」から来ています`);
  const roles=r.out.filter(e=>/責任者|CEO|CTO|CFO|COO|社長|共同創業者|VP|長|リード|Chief/.test(e.role||'')).slice(0,3).map(e=>e.p);
  if(roles.length)W.push(`責任者・共同創業者級で出た人: ${roles.join('、')}`);
  if(r.n&&r.rep===r.n)W.push('入退社の記録がすべて報道ベースです(公式・本人では未確認)');
  return {W,S};
}

// ----- 出資・資金調達の動き(2026年12月1日に追加): 入退社比較のカードに並べる。相関図の出資の線で出典を確かめたものだけを手で書いた(足すだけ)。金額は出典どおり、報道ベースは cf:'r' -----
// 1件 = [日付表示, 並べ替え用日付, 内容, 出典キー(DS), 確かさ(o公式 f開示 r報道 ''自動)]。会社は入退社比較と同じキー。
const FR_FUND={
 anthropic:[
  ['2026年11月20日','2026-11-20','上場と同時の私募で、IT・半導体の7社が議決権なし株を取得(総額260億ドル)。Google約100億・Nvidia約100億・AMD約25億・Broadcom約10億・Micron約10億・TSMC約5億ドル、ほかにMicrosoft',['v_ant424'],'f'],
  ['2025年11月','2025-11','Microsoftが最大50億ドル、Nvidiaが最大100億ドルの出資を約束',['iv_msnv','v_ant424'],'o'],
  ['2025年9月2日','2025-09-02','シリーズF 130億ドル(評価額1,830億ドル)。ICONIQ・Fidelity・Lightspeedなどが参加',['fl_1hvoy0r','fl_1497dsb'],''],
  ['2023年9月','2023-09','Amazonが最大40億ドルを出資',['iv_amz23'],'o']],
 openai:[
  ['2026年2月','2026-02','Amazon 500億・Nvidia 300億・ソフトバンク 300億ドルの出資(OpenAIの発表)',['v_oai110'],'o'],
  ['2025年12月11日','2025-12-11','Disneyが10億ドルを株式で出資(Sora向けにキャラクター200超を3年間ライセンス。発表時点の条件つき)',['fl_t92x9v','fl_1fe46fr'],'o'],
  ['2025年10月','2025-10','会社の再編後、Microsoftの持ち分は約27%(希薄化後・転換後)',['v_msopbc'],'o']],
 xai:[
  ['2026年1月6日','2026-01-06','シリーズE 200億ドル(目標150億ドルを上回った)。Nvidia・Cisco・Valor・QIA・Fidelity・MGXなど。評価額は会社が非公表',['fl_mgkyly','fl_tr4v8w'],'o'],
  ['2025年7月','2025-07','SpaceXが20億ドルを出資(500億ドルの調達の一部、報道ベース)',['fl_wmigpe'],'r'],
  ['2024年12月','2024-12','シリーズCにNvidiaなどが戦略的な出資者として参加(金額はこの画面に記録なし)',['iv_xaic'],'o']],
 gdm:[
  ['2014年','2014','Googleが買収。自社で外部から資金を調達した記録はこの画面にありません',[],'']],
 nvidia:[
  ['2026年11月17日','2026-11-17','ロボットAIのGenesis AIに5億ドルのシリーズA(評価額35億ドル)に参加',['fl_3pt0ao'],'o'],
  ['2026年2月','2026-02','OpenAIに300億ドルを出資(OpenAIの発表)',['v_oai110'],'o'],
  ['2025年11月','2025-11','Anthropicに最大100億ドルの出資を約束',['iv_msnv','v_ant424'],'o']],
 msft:[
  ['2026年11月20日','2026-11-20','AnthropicのIPOと同時の私募(IT・半導体7社で総額260億ドル)に参加。Microsoft分の金額はこの画面に記録なし',['v_ant424','fl_8rwrn7'],''],
  ['2025年11月','2025-11','Anthropicに最大50億ドルの出資を約束',['iv_msnv','v_ant424'],'o'],
  ['2025年10月','2025-10','OpenAIの再編後の持ち分は約27%(希薄化後・転換後)',['v_msopbc'],'o']],
 google:[
  ['2026年11月20日','2026-11-20','AnthropicのIPOと同時の私募で約100億ドルを出資。2026年3月の契約には最大200億ドルの追加枠があり、今回の分を引いて残り100億ドル',['v_ant424'],'f'],
  ['2026年11月17日','2026-11-17','Isomorphic LabsのシリーズC 50億ドルにAlphabet・GVなどが参加(評価額は非公表)',['fl_ky1dci','im_c15b4591'],''],
  ['2025年11月13日','2025-11-13','Cursor(Anysphere)のシリーズD 23億ドルにNvidiaとともに新たに参加',['fl_t7rrut','fl_1f2yoex'],'o']],
 amazon:[
  ['2026年2月','2026-02','OpenAIに500億ドルを出資(OpenAIの発表)',['v_oai110'],'o'],
  ['2024年10月16日','2024-10-16','原子炉のX-energyが調達した約5億ドルの中心の出資者(Amazonの基金)',['pw_xe','v_xe'],''],
  ['2023年9月25日','2023-09-25','Anthropicに最大40億ドルを出資',['iv_amz23'],'o']],
 softbank:[
  ['2026年2月','2026-02','OpenAIに300億ドルを出資(OpenAIの発表)',['v_oai110'],'o'],
  ['2025年11月5日','2025-11-05','OpenAIと日本向けの合弁会社「SB OAI Japan」を設立(出資額はこの画面に記録なし)',['sboai'],'o']]
};
const FR_INV=[['msft','Microsoft'],['google','Google(Alphabet)'],['amazon','Amazon'],['softbank','ソフトバンクグループ']];

function frFundHtml(k,esc){
  const L=FR_FUND[k];if(!L)return '';
  const who=(k==='nvidia'||FR_INV.some(x=>x[0]===k))?'出資した主な先(新しい順)':'出資・資金調達の動き(新しい順)';
  return `<h4>${who}</h4><ul class="fc-fund">${L.map(r=>`<li><b>${esc(r[0])}</b> ${esc(r[2])}${r[3].length&&typeof dealSrcHtml==='function'?`<br><small>出典: ${dealSrcHtml(r[3])}</small>`:(r[4]&&typeof cfBadge==='function'?cfBadge(r[4]):'')}</li>`).join('')}</ul>`;
}
function frRenderCmp(){
  const Y=['2026','2025','all'],yl={2026:'2026年',2025:'2025年',all:'全期間'};
  const R=frCmpData(frCmpYear).filter(r=>r.n).sort((a,b)=>b.n-a.n);
  const max=Math.max(1,...R.map(r=>Math.max(r.inn.length,r.out.length)));
  const esc=frEsc;
  const plist=(L,side)=>L.slice(0,5).map(e=>`<li><b>${esc(e.p)}</b>${e.role?` <small class="meta">${esc(String(e.role).slice(0,40))}</small>`:''} <span class="meta">${esc(e.d.slice(0,7).replace('-','/'))}${side==='to'&&e.to?' → '+esc(frCmpName(e.to)):''}${side==='from'&&e.from?' ← '+esc(frCmpName(e.from)):''}</span> ${typeof cfBadge==='function'?cfBadge(e.cf):''}</li>`).join('')||'<li class="meta">記録なし</li>';
  FEEDEL.innerHTML=`${FR_CSS}<style>
  .fc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin:0 0 14px}
  .fc-card{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:12px 14px;min-width:0}
  .fc-card h3{margin:0 0 6px;font-size:16px}
  .fc-nums{display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;margin:0 0 6px}
  .fc-nums b{font-size:24px;font-variant-numeric:tabular-nums}.fc-nums small{color:var(--muted);font-size:12px}
  .fc-in b{color:var(--active)}.fc-out b{color:var(--conflict)}
  .fc-bar{height:8px;border-radius:4px;margin:3px 0;min-width:2px}
  .fc-card h4{margin:8px 0 3px;font-size:13px}
  .fc-card ul{margin:0;padding-left:1.1em;font-size:12.5px;line-height:1.55}
  .fc-fund li{margin:0 0 4px}
  .fc-w{font-size:12.5px;margin:6px 0 0;padding:6px 8px;border-radius:6px;background:var(--bg)}
  .fc-w b{font-size:12px}
  </style>
  ${frTabs()}
  <p style="font-size:13px;color:var(--muted);margin:0 0 10px;max-width:72ch">「幹部の年表」に記録した入社・退社を、会社ごとに数えて並べました。数えているのは幹部級と話題になった人だけで、会社全体の人数の増減ではありません。「弱み」「強み」は記録の数字から自動で書いた文で、会社の評価ではありません。</p>
  <div class="frbar" role="group" aria-label="期間"><span class="meta">期間</span>${Y.map(v=>`<button type="button" data-cy="${v}" aria-pressed="${frCmpYear===v}">${yl[v]}</button>`).join('')}</div>
  <div class="fc-grid">${R.map(r=>{const w=frCmpWeak(r,frCmpYear);return `<div class="fc-card"><h3>${esc(r.name)}</h3>
   <div class="fc-nums"><span class="fc-in"><b>${r.inn.length}</b> <small>入った人</small></span><span class="fc-out"><b>${r.out.length}</b> <small>出た人</small></span><span><b>${r.net>0?'+':''}${r.net}</b> <small>差し引き</small></span></div>
   <div class="fc-bar" style="width:${r.inn.length*100/max}%;background:var(--active)" title="入った人"></div><div class="fc-bar" style="width:${r.out.length*100/max}%;background:var(--left,var(--conflict))" title="出た人"></div>
   <h4>入った主な人</h4><ul>${plist(r.inn,'from')}</ul><h4>出た主な人</h4><ul>${plist(r.out,'to')}</ul>
   ${frFundHtml(r.k,esc)}
   ${w.W.length?`<div class="fc-w"><b>弱み(記録から)</b><ul>${w.W.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}
   ${w.S.length?`<div class="fc-w"><b>強み(記録から)</b><ul>${w.S.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}
   <p style="margin:8px 0 0"><a href="#" data-xt="${esc(r.k)}">${esc(r.name)}の幹部の年表を見る ▸</a> <small class="meta">記録: ${esc(r.asof)}時点</small></p></div>`}).join('')}</div>
  <h3 style="margin:18px 0 6px;font-size:15px">出資する側の動き</h3>
  <p style="font-size:13px;color:var(--muted);margin:0 0 10px;max-width:72ch">AI企業に大きく出資している会社です。幹部の年表がないため入退社の数は出さず、出資した先だけを並べています。出典で確かめられたものだけで、報道だけのものは印を付けています。</p>
  <div class="fc-grid">${FR_INV.map(([k,n])=>`<div class="fc-card"><h3>${esc(n)}</h3>${frFundHtml(k,esc)}</div>`).join('')}</div>
  <p class="note">入退社の元データは「幹部の年表」、出資・資金調達は相関図の出資の線で出典を確かめたものを手で並べています(新しい調達は順次足します)。一覧の人数と、会社ごとの相関図の「出身」「移籍先」を数えた「会社のランキング」は、数え方が違うため一致しません。</p>`;
  FEEDEL.querySelectorAll('button[data-cy]').forEach(b=>b.addEventListener('click',()=>{frCmpYear=b.dataset.cy;frRender()}));
  FEEDEL.querySelectorAll('a[data-xt]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();showExecTl(a.dataset.xt);window.scrollTo(0,0)}));
  frWire();
}
