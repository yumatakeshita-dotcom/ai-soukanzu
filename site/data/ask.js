/* ===== 質問欄(右下の「質問する」、2026/12/29追加) =====
   相関図のデータだけから答える。AIの記憶では答えない。データに無いことは「載っていません」と答える。
   データは持たず、開いたときに cmBuild()(data/common.js)の全社の線から集める。毎日の更新がそのまま反映される。
   外部のサービス・鍵は使わない(回数の上限も要らない)。足すだけ・本体の既存の画面は書き換えない。
   質問の読み方: 名前(会社・人)を探す → 「出資している」「株主は」「取締役は」「移籍」「取引」などの言葉で線の種類を選ぶ。 */
(function(){
  if(window.__askLoaded)return;window.__askLoaded=1;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const nz=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s　\.\,・()（）'’"“”「」\-_]/g,'');
  /* よく使う呼び名(足すだけ) */
  const ALIAS={'マスク':'イーロン・マスク','イーロンマスク':'イーロン・マスク','elon':'Elon Musk','musk':'Elon Musk','アルトマン':'サム・アルトマン','ファン':'ジェンスン・ファン','ジェンスンファン':'ジェンスン・ファン','孫正義':'孫正義','ソフバン':'ソフトバンクグループ','エヌビディア':'NVIDIA','オープンai':'OpenAI','オープンエーアイ':'OpenAI','アンソロピック':'Anthropic','グーグル':'Google','マイクロソフト':'Microsoft','アマゾン':'Amazon','テスラ':'Tesla','スペースx':'SpaceX','エックスエーアイ':'xAI'};
  const EX=['イーロン・マスクが投資している企業を教えて','OpenAIの株主は誰?','Anthropicに出資している企業は?','NVIDIAが出資している先','サム・アルトマンの取引・つながり','OpenAIからAnthropicへ移った人は?'];
  let G=null,IDX=null,busy=false;
  const kindOf=n=>n.t==='p'?'人':(n.code?'会社':'団体・会社');

  function index(){
    if(IDX)return IDX;G=cmBuild();
    try{if(typeof invApplySrc==='function')invApplySrc(G)}catch(e){}
    const m=new Map();   /* 名前(そろえたもの) → 点の番号の一覧 */
    const put=(k,i)=>{if(!k||k.length<2)return;if(!m.has(k))m.set(k,[]);const a=m.get(k);if(a.indexOf(i)<0)a.push(i)};
    G.nodes.forEach((n,i)=>{if(n.t==='f'||n.t==='i'&&!n.n)return;put(nz(n.n),i);if(n.en)put(nz(n.en),i)});
    return IDX={m,keys:Array.from(m.keys()).sort((a,b)=>b.length-a.length)};
  }
  /* 質問の中の名前を探す。長い名前を先に取り、取った部分は消す */
  function findEntities(q){
    const I=index();let s=nz(q);const out=[];
    Object.keys(ALIAS).forEach(a=>{const k=nz(a);if(s.indexOf(k)>=0&&!out.some(o=>o.key===nz(ALIAS[a]))){out.push({key:nz(ALIAS[a]),pos:s.indexOf(k),via:a});s=s.split(k).join('\u0000'.repeat(k.length))}});
    for(const k of I.keys){if(k.length<3&&!/[^\x00-\x7f]/.test(k))continue;
      const p=s.indexOf(k);if(p<0)continue;
      /* 英字だけの短い名前は、単語の途中に出たものを除く */
      if(/^[a-z0-9]+$/.test(k)&&k.length<5){const pre=s[p-1],post=s[p+k.length];if((pre&&/[a-z0-9]/.test(pre))||(post&&/[a-z0-9]/.test(post)))continue}
      out.push({key:k,pos:p});s=s.split(k).join('\u0000'.repeat(k.length));if(out.length>=3)break}
    out.sort((a,b)=>a.pos-b.pos);
    return out.map(o=>{const ids=(I.m.get(o.key)||[]).slice();if(!ids.length)return null;
      ids.sort((a,b)=>G.adj[b].length-G.adj[a].length);
      return {key:o.key,ids,name:G.nodes[ids[0]].n,en:G.nodes[ids[0]].en,node:G.nodes[ids[0]]}}).filter(Boolean);
  }
  /* 同じ名前の点が複数あるとき(人の別表記など)は線を合わせて扱う */
  const idset=ent=>new Set(ent.ids);
  function edgesOf(ent){const set=idset(ent),seen=new Set(),out=[];
    ent.ids.forEach(i=>G.adj[i].forEach(([j,ei])=>{if(seen.has(ei))return;seen.add(ei);out.push(G.edges[ei])}));return out}
  const isInv=e=>e.k==='invest'||e.k==='invest2';
  const pastRe=/過去の持ち分|売却|手放|退出|撤退|清算|退任|解消|終了/;
  const txt=e=>[e.l,e.ed,e.d].filter(Boolean).join(' ');
  const isPast=e=>pastRe.test(txt(e));
  const other=(e,set)=>set.has(e.a)?e.b:e.a;
  const link=(i)=>{const n=G.nodes[i];return n.code&&typeof COMPANIES!=='undefined'&&COMPANIES[n.code]?`<a href="#${esc(n.code)}" data-co="${esc(n.code)}">${esc(n.n)}</a>`:esc(n.n)};
  const srcHtml=e=>{
    let s='';
    if(e.src&&e.src.length&&typeof DS!=='undefined'){const l=e.src.map(k=>DS[k]?`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`:'').filter(Boolean);if(l.length)s=l.join(' / ')}
    let cf='';try{if(e.src&&typeof dsCf==='function'){let best='';const rank={o:5,f:4,s:3,'公式':5,'開示':4,'本人':3,'報道':2,'推定':1};e.src.forEach(k=>{if(typeof DS!=='undefined'&&DS[k]){const c=dsCf(k);if(c&&(rank[c]||0)>(rank[best]||0))best=c}});if(best&&typeof cfBadge==='function')cf=cfBadge(best)}}catch(x){}
    return s?`<small class="ask-src">${cf} 出典: ${s}</small>`:`<small class="ask-src ask-none">出典の記録なし</small>`;
  };
  /* 1行(線1本) */
  function row(e,set,mode){
    const j=other(e,set),yr=e.y?`${esc(String(e.y).slice(0,4))}年〜`:'時点の記載なし';
    const past=isPast(e)?'<b class="ask-tag ask-past">過去</b>':'';
    const memo=[e.l,e.ed||e.d].filter(Boolean).map(esc).join(' / ');
    return `<li>${past}<span class="ask-nm">${link(j)}</span> <small>${yr}</small>${memo?`<small class="ask-memo">${memo}</small>`:''}${srcHtml(e)}</li>`;
  }
  function section(title,list,set,note){
    if(!list.length)return '';
    const shown=list.slice(0,25),more=list.length-shown.length;
    return `<h4>${esc(title)}<span>${list.length}件</span></h4>${note?`<p class="ask-note">${note}</p>`:''}<ul>${shown.map(e=>row(e,set)).join('')}</ul>${more>0?`<p class="ask-note">ほか${more}件(「出資の一覧」で全部見られます)</p>`:''}`;
  }
  const toolLink=(label,fn)=>`<button type="button" class="ask-lnk" data-fn="${fn}">${esc(label)}</button>`;

  /* ---- 答えを作る ---- */
  function answer(q){
    index();const ents=findEntities(q);
    const has=re=>re.test(q);
    const wantIn=has(/株主|出資者|投資家|出資を受|投資を受|誰が(出資|投資)|出資されて|出資している(企業|会社|人)は|どこから出資|出資元/);
    const wantOut=!wantIn&&has(/出資|投資|買収|保有|持って|持つ|株/);
    const wantMove=has(/移籍|転職|引き抜|出身|元[^気]|移った|辞め|退社/);
    const wantMem=has(/取締役|役員|経営|メンバー|在籍|社長|CEO|創業|共同|誰が働|人は/);
    const wantDeal=has(/取引|契約|提携|協業|計算資源|クラウド|GPU|チップ|供給|使って/);
    const wantFight=has(/対立|訴訟|提訴|裁判|争/);
    if(!ents.length)return {html:`<p>質問の中に、相関図にある会社・人の名前が見つかりませんでした。名前(例:OpenAI、イーロン・マスク、NVIDIA)を入れて聞いてみてください。</p>`+exHtml(),ok:false};
    const A=ents[0],B=ents[1];
    const head=e=>`<p class="ask-who"><b>${esc(e.name)}</b>${e.en?` <small>${esc(e.en)}</small>`:''} <small>(${kindOf(e.node)}・つながり${edgesOf(e).length}本)</small></p>`;
    let h='';
    /* 2つの名前: 直接の線と共通の相手 */
    if(B){
      const sa=idset(A),sb=idset(B);
      const direct=edgesOf(A).filter(e=>sb.has(e.a)||sb.has(e.b));
      h+=`<p class="ask-who"><b>${esc(A.name)}</b> と <b>${esc(B.name)}</b> のつながり</p>`;
      h+=direct.length?`<ul>${direct.map(e=>`<li>${typeof cmSentence==='function'?esc(cmSentence(e)):''}${isPast(e)?' <b class="ask-tag ask-past">過去</b>':''}${e.y?` <small>${esc(String(e.y).slice(0,4))}年〜</small>`:''}${e.d||e.ed?`<small class="ask-memo">${esc(e.d||e.ed)}</small>`:''}${srcHtml(e)}</li>`).join('')}</ul>`:`<p>2つのあいだの直接の線は、データに載っていません。</p>`;
      const na=new Map(),nb=new Map();
      edgesOf(A).forEach(e=>{const j=other(e,sa);if(!sa.has(j)&&!sb.has(j))na.set(j,e)});
      edgesOf(B).forEach(e=>{const j=other(e,sb);if(!sa.has(j)&&!sb.has(j))nb.set(j,e)});
      const com=[...na.keys()].filter(j=>nb.has(j)).sort((x,y)=>G.adj[y].length-G.adj[x].length).slice(0,12);
      if(com.length)h+=`<h4>共通の相手<span>${com.length}件</span></h4><ul>${com.map(j=>`<li><span class="ask-nm">${link(j)}</span><small class="ask-memo">${esc(typeof cmSentence==='function'?cmSentence(na.get(j)):'')}<br>${esc(typeof cmSentence==='function'?cmSentence(nb.get(j)):'')}</small></li>`).join('')}</ul>`;
      h+=`<p class="ask-more">${toolLink('「2社の共通のつながり」で詳しく見る','common')}</p>`;
      return {html:h,ok:true};
    }
    const set=idset(A),all=edgesOf(A),person=A.node.t==='p';
    h+=head(A);
    if(wantOut||wantIn){
      /* 出資: 本人・会社を分ける。向きは出資する側→される側 */
      const outL=all.filter(e=>isInv(e)&&set.has(e.a)),inL=all.filter(e=>isInv(e)&&set.has(e.b));
      const own=all.filter(e=>e.k==='owns'&&set.has(e.a));
      if(wantOut){
        h+=section(person?'本人が出資している先':'出資している先',outL,set);
        h+=section(person?'本人が保有・買収した会社':'保有・買収している会社',own,set,'「保有」「買収」の線です(出資とは別の種類の線)。');
        if(person){
          /* 本人が創業・経営している会社の出資(本人の出資ではない) */
          const cos=new Map();
          all.forEach(e=>{if((e.k==='member'||e.k==='link')&&/CEO|創業|会長|社長|共同創業/.test(e.l||'')||(e.k==='link'&&/創業者/.test(e.l||''))){const j=other(e,set);const n=G.nodes[j];if(n&&n.t!=='p'&&n.code)cos.set(j,e)}});
          let any=false;
          cos.forEach((e,j)=>{const cs=new Set([j]);const o=G.adj[j].map(([k,ei])=>G.edges[ei]).filter(x=>isInv(x)&&x.a===j);if(!o.length)return;any=true;
            h+=section(`${G.nodes[j].n} の出資(本人ではなく会社の出資)`,o,cs,`${esc(A.name)}の関わる会社(線の説明: ${esc(e.l||'在籍')})です。本人の出資とは分けています。`)});
          if(!outL.length&&!own.length&&!any)h+=`<p>${esc(A.name)}が出資している先は、データに載っていません。</p>`;
        }else if(!outL.length&&!own.length)h+=`<p>${esc(A.name)}が出資している先は、データに載っていません。</p>`;
      }
      if(wantIn){
        h+=section('出資している企業・人(株主)',inL,set);
        if(!inL.length)h+=`<p>${esc(A.name)}への出資者は、データに載っていません。</p>`;
      }
      h+=`<p class="ask-more">${toolLink('「出資の一覧」で全部見る','invest:'+A.name)} ${A.node.code?toolLink('相関図を開く','co:'+A.node.code):''}</p>`;
      return {html:h,ok:true};
    }
    const by=(...ks)=>all.filter(e=>ks.indexOf(e.k)>=0);
    if(wantMove){
      const from=by('from','moved');
      h+=section('出身・移籍',from,set);
      if(!from.length)h+=`<p>移籍・出身の線は、データに載っていません。</p>`;
    }else if(wantMem){
      const m=by('member');h+=section(person?'在籍している会社':'在籍している人',m,set);
      if(!m.length)h+=`<p>在籍の線は、データに載っていません。</p>`;
    }else if(wantDeal){
      const d=by('deal','uses','link').filter(e=>e.k!=='link'||/契約|提携|供給|クラウド|計算|共同|合弁/.test(txt(e)));
      h+=section('取引・提携',d,set);
      if(!d.length)h+=`<p>取引・提携の線は、データに載っていません。</p>`;
    }else if(wantFight){
      const c=by('conflict');h+=section('対立・訴訟',c,set);if(!c.length)h+=`<p>対立の線は、データに載っていません。</p>`;
    }else{
      /* 種類を決めない質問: 種類ごとに数と上位を出す */
      const names={member:'在籍',invest:'出資',invest2:'出資',owns:'保有・買収',moved:'移籍',from:'出身',deal:'取引',uses:'AI利用',link:'つながり',conflict:'対立',govern:'管理'};
      const g=new Map();all.forEach(e=>{const k=names[e.k];if(!k)return;if(!g.has(k))g.set(k,[]);g.get(k).push(e)});
      g.forEach((l,k)=>{h+=section(k,l.slice(0,6),set)+(l.length>6?`<p class="ask-note">${esc(k)}はほか${l.length-6}件。「${esc(A.name)}の${esc(k)}」と聞くと全部出ます。</p>`:'')});
      if(!g.size)h+='<p>線がデータに載っていません。</p>';
    }
    h+=`<p class="ask-more">${A.node.code?toolLink('相関図を開く','co:'+A.node.code):''}</p>`;
    return {html:h,ok:true};
  }
  function exHtml(){return `<p class="ask-note">例:</p><div class="ask-ex">${EX.map(x=>`<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}

  /* ---- 画面 ---- */
  const css=`#ask-fab{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:9000;font:inherit;font-size:14px;font-weight:700;padding:10px 16px;border-radius:999px;border:2px solid var(--rule);background:var(--vm);color:var(--vm-ink);cursor:pointer;box-shadow:0 3px 0 var(--rule)}
#ask-fab:focus-visible,#ask-box button:focus-visible,#ask-in:focus-visible{outline:3px solid var(--invest);outline-offset:2px}
#ask-box{position:fixed;right:max(10px,env(safe-area-inset-right,0px));bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 52px);z-index:9001;width:min(440px,calc(100vw - 20px));max-height:min(78vh,640px);display:flex;flex-direction:column;border:2px solid var(--rule);border-radius:14px;background:var(--surface);color:var(--fg);box-shadow:0 6px 0 var(--rule)}
#ask-box[hidden]{display:none}
#ask-box header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);margin:0}
#ask-box header b{flex:1;font-size:14px}#ask-box header button{font:inherit;border:1px solid var(--line);background:transparent;color:var(--fg);border-radius:8px;padding:2px 10px;cursor:pointer}
#ask-log{overflow:auto;padding:10px 12px;flex:1;min-height:120px;overflow-wrap:anywhere;font-size:13px;line-height:1.6}
#ask-log .q{margin:10px 0 6px;font-weight:700;color:var(--invest)}
#ask-log h4{margin:12px 0 4px;font-size:13px}#ask-log h4 span{margin-left:8px;font-weight:400;color:var(--muted);font-size:12px}
#ask-log ul{margin:0 0 6px;padding:0;list-style:none}#ask-log li{padding:6px 0;border-bottom:1px solid var(--line)}
#ask-log small{color:var(--muted)}.ask-memo,.ask-src{display:block}.ask-src a,#ask-log li a{color:var(--invest)}
.ask-none{color:var(--muted);font-style:italic}.ask-note{margin:2px 0 6px;color:var(--muted);font-size:12px}
.ask-tag{display:inline-block;font-size:11px;padding:0 6px;border-radius:6px;margin-right:6px;border:1px solid var(--left);color:var(--left)}
.ask-ex{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.ask-ex button,.ask-lnk{font:inherit;font-size:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:8px;padding:4px 10px;cursor:pointer;text-align:left}
.ask-more{margin:10px 0 0}.ask-who{margin:4px 0}
#ask-form{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line)}
#ask-in{flex:1;min-width:0;font:inherit;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg)}
#ask-go{font:inherit;font-weight:700;border:2px solid var(--rule);background:var(--pop);color:var(--pop-ink);border-radius:8px;padding:6px 14px;cursor:pointer}
.ask-foot{font-size:11px;color:var(--muted);padding:0 12px 8px}`;
  function mount(){
    if(document.getElementById('ask-fab'))return;
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const fab=document.createElement('button');fab.id='ask-fab';fab.type='button';fab.textContent='💬 質問する';fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','ask-box');
    const box=document.createElement('section');box.id='ask-box';box.hidden=true;box.setAttribute('aria-label','質問欄');
    box.innerHTML=`<header><b>相関図に質問する</b><button type="button" id="ask-x" aria-label="閉じる">閉じる</button></header>
<div id="ask-log" aria-live="polite"><p>相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。</p>${exHtml()}</div>
<form id="ask-form"><input id="ask-in" type="text" placeholder="例: イーロン・マスクが投資している企業" autocomplete="off" aria-label="質問"><button id="ask-go" type="submit">聞く</button></form>
<div class="ask-foot">出典と確かさの印は、各行に付いています。「過去」は説明に過去・売却などの記載がある線です。</div>`;
    document.body.appendChild(fab);document.body.appendChild(box);
    const log=box.querySelector('#ask-log'),inp=box.querySelector('#ask-in');
    const open=v=>{box.hidden=!v;fab.setAttribute('aria-expanded',String(v));if(v)setTimeout(()=>inp.focus(),0)};
    fab.addEventListener('click',()=>open(box.hidden));
    box.querySelector('#ask-x').addEventListener('click',()=>{open(false);fab.focus()});
    document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!box.hidden){open(false);fab.focus()}});
    function ask(q){q=q.trim();if(!q||busy)return;busy=true;
      const qd=document.createElement('div');qd.className='q';qd.textContent='Q. '+q;log.appendChild(qd);
      const ad=document.createElement('div');
      try{ad.innerHTML=answer(q).html}catch(e){ad.innerHTML='<p>うまく答えられませんでした。名前を変えて聞いてみてください。</p>';console.error(e)}
      log.appendChild(ad);log.scrollTop=qd.offsetTop-log.offsetTop-4;busy=false;inp.value=''}
    box.querySelector('#ask-form').addEventListener('submit',ev=>{ev.preventDefault();ask(inp.value)});
    log.addEventListener('click',ev=>{
      const b=ev.target.closest('button[data-q]');if(b){ask(b.dataset.q);return}
      const l=ev.target.closest('button[data-fn]');if(l){const [f,arg]=[l.dataset.fn.split(':')[0],l.dataset.fn.split(':').slice(1).join(':')];open(false);
        try{if(f==='invest')showInvest(arg);else if(f==='common')showCommon();else if(f==='co')build(arg)}catch(e){console.error(e)};return}
      const a=ev.target.closest('a[data-co]');if(a){ev.preventDefault();open(false);try{build(a.dataset.co)}catch(e){console.error(e)}}});
    window.askAI=q=>{open(true);if(q)ask(q)};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
