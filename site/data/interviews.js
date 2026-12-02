/* ===== インタビュー集(メニュー「インタビュー集」、2026/12/02追加・試作版) =====
   人物ごとに、本人が話している長尺インタビュー・講演・ポッドキャスト・文章を、出典へのリンクつきで一覧する画面。
   (参考: elonmuskarchive.org/all-interviews のしくみを、相関図の人物すべてに広げる試み)
   データは site/data/interviews_data.js(IVW_PEOPLE と IVW。scripts/interviews_build.py が毎回作る。手で直さない)。画面(showInterviews)はこのファイル。
   載せるのは題名・日付・投稿元・リンクだけ。動画・音声・文字起こしは写さない。
   IVW の1行 = [人のキー, 日付, 題名, 投稿元, 種類(v動画 p音声 w文章), URL, 判定(a本人が話す題名 m名前が出る関連), 確認('o'=YouTube公式のoEmbedで実在と題名を確認 / 'archive'=elonmuskarchive.orgの一覧)]
   日付が「2026-10」のように月までのものは、投稿時期が「約◯か月前」としか分からないもの(おおよそ)。 */
let ivwP='all',ivwKind='',ivwQ='';
/* 人物カード(PERSONAL)からの導線: 英語名 → その人の「本人が話す」件数 / キー */
function ivwKeyOf(en){const p=(typeof IVW_PEOPLE!=='undefined'?IVW_PEOPLE:[]).find(p=>p.en===en);return p?p.k:''}
function ivwCount(en){const k=ivwKeyOf(en);return k?IVW.filter(r=>r[0]===k&&r[6]==='a').length:0}
function ivwEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function ivwSafe(u){return /^https?:\/\//.test(u)?u:'#'}
function ivwDate(d){if(!d)return '日付不明';const m=d.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);if(!m)return d;return m[3]?`${m[1]}/${+m[2]}/${+m[3]}`:`${m[1]}/${+m[2]}頃`}
function ivwKindName(k){return k==='p'?'音声':k==='w'?'文章':'動画'}
function showInterviews(pk){
  if(pk!==undefined)ivwP=pk;
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='インタビュー集';document.title='インタビュー集';
  document.getElementById('note').textContent='';
  ivwRender();
}
function ivwRender(){
  const people=IVW_PEOPLE,byK={};people.forEach(p=>byK[p.k]=p);
  const cnt={};IVW.forEach(r=>{if(r[6]==='a')cnt[r[0]]=(cnt[r[0]]||0)+1});
  const ranked=people.filter(p=>cnt[p.k]).sort((a,b)=>cnt[b.k]-cnt[a.k]);
  const top=ranked.slice(0,12),rest=ranked.slice(12).sort((a,b)=>a.en.localeCompare(b.en));
  if(ivwP!=='all'&&!top.some(p=>p.k===ivwP)&&cnt[ivwP]===undefined&&byK[ivwP])top.push(byK[ivwP]);
  const q=ivwQ.trim().toLowerCase();
  const pick=r=>(ivwP==='all'||r[0]===ivwP)&&(!ivwKind||r[4]===ivwKind)&&(!q||[r[2],r[3],(byK[r[0]]||{}).ja,(byK[r[0]]||{}).en].join(' ').toLowerCase().includes(q));
  const main=IVW.filter(r=>r[6]==='a'&&pick(r)).sort((a,b)=>(b[1]||'0').localeCompare(a[1]||'0'));
  const rel=IVW.filter(r=>r[6]==='m'&&pick(r)).sort((a,b)=>(b[1]||'0').localeCompare(a[1]||'0'));
  const cur=ivwP==='all'?null:byK[ivwP];
  const shown=ivwP==='all'?main.slice(0,80):main;
  const byYear={};shown.forEach(r=>{const y=(r[1]||'').slice(0,4)||'日付不明';(byYear[y]=byYear[y]||[]).push(r)});
  const row=r=>{const p=byK[r[0]];const chk=r[7]==='o'?'<span class="iv-ok" title="YouTube公式のoEmbedで、動画が実在し題名が合うことを確認">確認</span>':r[7]==='archive'?'<span class="iv-ok iv-ar" title="elonmuskarchive.org の一覧にある項目">アーカイブ</span>':r[7]==='d'?'<span class="iv-ok iv-ar" title="題名には名前がないが、説明文に本人の名前と出演を示す言葉がある">説明文で確認</span>':'';
    return `<li class="iv-r"><span class="iv-d">${ivwEsc(ivwDate(r[1]))}</span><span class="iv-t"><a href="${ivwEsc(ivwSafe(r[5]))}" target="_blank" rel="noopener noreferrer">${ivwEsc(r[2])}</a>${ivwP==='all'&&p?` <span class="cm-k">${ivwEsc(p.ja)}</span>`:''}<span class="iv-m">${ivwEsc(r[3])} · ${ivwKindName(r[4])} ${chk}</span></span></li>`};
  const yearBlocks=Object.keys(byYear).sort().reverse().map(y=>`<h3 class="iv-y">${ivwEsc(y)}${/^\d{4}$/.test(y)?'年':''} <span class="cm-k">${byYear[y].length}件</span></h3><ul class="iv-l">${byYear[y].map(row).join('')}</ul>`).join('');
  const relBlock=rel.length?`<details class="iv-rel"><summary>名前が出る関連の動画・番組(${rel.length}件。本人が話しているとは限りません)</summary><ul class="iv-l">${rel.slice(0,60).map(row).join('')}</ul>${rel.length>60?`<p class="meta">新しい順に60件まで表示しています。</p>`:''}</details>`:'';
  FEEDEL.innerHTML=`<style>
  .iv-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.iv-chips button{padding:6px 12px;border-radius:999px}
  .iv-chips button[aria-pressed=true]{border-color:var(--active);color:var(--active);font-weight:700}
  .iv-q select{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit;font-size:16px}
  .iv-q{max-width:420px;margin:0 0 12px}.iv-q input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit;font-size:16px}
  .iv-head{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px 14px;margin:0 0 12px}.iv-head h2{margin:0 0 4px;font-size:17px}
  .iv-y{margin:16px 0 6px;font-size:15px}.iv-l{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
  .iv-r{display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;padding:8px 2px;border-bottom:1px solid var(--line);font-size:14px}
  .iv-d{color:var(--muted);font-size:12px;padding-top:2px}.iv-t{min-width:0;overflow-wrap:anywhere}.iv-t a{color:var(--invest)}
  .iv-m{display:block;font-size:12px;color:var(--muted);margin-top:2px}
  .iv-ok{color:var(--active);font-size:11px;border:1px solid var(--active);border-radius:999px;padding:0 6px;margin-left:4px}.iv-ar{color:var(--deal);border-color:var(--deal)}
  .iv-rel{margin:18px 0}.iv-rel summary{cursor:pointer;font-size:13px;color:var(--muted)}
  @media(max-width:520px){.iv-r{grid-template-columns:1fr;gap:2px}}
  </style>
  <p class="meta" style="margin:0 0 12px;max-width:72ch">相関図にいる人が<b>本人として話している</b>長尺インタビュー・講演・ポッドキャストを、人物ごとに並べました。載せているのは<b>題名・日付・投稿元と出典へのリンクだけ</b>で、動画や文字起こしは写していません。<b>試作版</b>(${ranked.length}人)。</p>
  <div class="iv-chips" role="group" aria-label="人物"><button type="button" data-ip="all" aria-pressed="${ivwP==='all'}">全員(新着)</button>${top.map(p=>`<button type="button" data-ip="${ivwEsc(p.k)}" aria-pressed="${p.k===ivwP}">${ivwEsc(p.ja)}(${cnt[p.k]||0})</button>`).join('')}</div>
  <div class="iv-q"><select id="ivsel" aria-label="ほかの人を選ぶ"><option value="">ほかの人を選ぶ(${rest.length}人)</option>${rest.map(p=>`<option value="${ivwEsc(p.k)}"${p.k===ivwP?' selected':''}>${ivwEsc(p.ja)}${p.ja!==p.en?' / '+ivwEsc(p.en):''}(${cnt[p.k]})</option>`).join('')}</select></div>
  <div class="iv-chips" role="group" aria-label="種類">${[['','すべて'],['v','動画'],['p','音声'],['w','文章']].map(([k,n])=>`<button type="button" data-ik="${k}" aria-pressed="${ivwKind===k}">${n}</button>`).join('')}</div>
  <div class="iv-q"><input id="ivq" type="search" placeholder="題名・番組名で絞る(例: Lex)" value="${ivwEsc(ivwQ)}" aria-label="絞り込み"></div>
  ${cur?`<div class="iv-head"><h2>${ivwEsc(cur.ja)} <span class="cm-k">${ivwEsc(cur.en)}</span></h2><div class="meta">${ivwEsc(cur.role)} · 本人が話す ${main.length}件${cur.co&&typeof COMPANIES!=='undefined'&&COMPANIES[cur.co]?` · <a href="#${ivwEsc(cur.co)}" data-ivgo="${ivwEsc(cur.co)}">${ivwEsc(COMPANIES[cur.co].name||cur.co)}の相関図を開く</a>`:''}</div></div>`:`<p class="meta" style="margin:0 0 6px">全員の新しい順(${shown.length}件。人物を選ぶと、その人の全件を出します)</p>`}
  ${yearBlocks||'<p class="meta">当てはまるものがありません。</p>'}
  ${relBlock}
  <p class="meta" style="margin:18px 0 0;max-width:72ch">見かた: 「本人が話す」は<b>題名と投稿元から読んだ判定</b>です(動画の中身は見ていません。「説明文で確認」は、題名には名前がなく、説明文に本人の名前と出演を示す言葉があったものです)。「確認」は、YouTube公式のoEmbedで動画が実在し題名が合うことを確かめたものです。日付が「2026/10頃」の形のものは、投稿時期がおおよそです。マスクのアーカイブの項目は <a href="https://elonmuskarchive.org/all-interviews" target="_blank" rel="noopener noreferrer">elonmuskarchive.org</a> の一覧にある題名・日付へのリンクで、各ページで映像と全文を見られます。データは毎日のYouTube・ポッドキャスト確認の記録からまとめています(${ivwEsc(typeof IVW_BUILT!=='undefined'?IVW_BUILT:'')}作成)。</p>`;
  const sel=document.getElementById('ivsel');if(sel)sel.addEventListener('change',()=>{if(sel.value){ivwP=sel.value;ivwRender()}});
  FEEDEL.querySelectorAll('button[data-ip]').forEach(b=>b.addEventListener('click',()=>{ivwP=b.dataset.ip;ivwRender()}));
  FEEDEL.querySelectorAll('button[data-ik]').forEach(b=>b.addEventListener('click',()=>{ivwKind=b.dataset.ik;ivwRender()}));
  const inp=document.getElementById('ivq');
  inp.addEventListener('input',()=>{ivwQ=inp.value;const pos=inp.selectionStart;ivwRender();const n=document.getElementById('ivq');n.focus();n.setSelectionRange(pos,pos)});
  FEEDEL.querySelectorAll('a[data-ivgo]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();build(a.dataset.ivgo);window.scrollTo(0,0)}));
}
