/* ===== 質問欄(右下の「質問する」、2026/12/29追加) =====
   相関図のデータだけから答える。AIの記憶では答えない。データに無いことは「載っていません」と答える。
   データは持たず、開いたときに cmBuild()(data/common.js)の全社の線から集める。毎日の更新がそのまま反映される。
   答えの事実は必ずデータの検索結果から。AI(Cloudflare Workers AIの無料枠、kigyo-ask)は 言い回しの違う質問から名前と種類を読み取るの1つだけに使う(答えの文章は書かせない=名前・数字をAIが作れない)。2026/12/29の試験で、AIに要約を書かせると数字の単位の取り違え・本人と会社の混同が出たので、要約には使っていない。回数の上限・無料枠切れ・通信の失敗のときは、検索だけの答えにそのまま戻る。
   質問の文章は保存しない。足すだけ・本体の既存の画面は書き換えない。
   質問の読み方: 名前(会社・人)を探す → 「出資している」「株主は」「取締役は」「移籍」「取引」などの言葉で線の種類を選ぶ。 */
(function(){
  if(window.__askLoaded)return;window.__askLoaded=1;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const nz=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s　\.\,・()（）'’"“”「」\-_]/g,'');
  /* よく使う呼び名(足すだけ) */
  const ALIAS={'德永俊昭':'徳永俊昭','髙橋英丈':'高橋英丈','喜㔟陽一':'喜勢陽一','髙田芳樹':'高田芳樹','髙橋秀仁':'高橋秀仁','吉田幸弘':'吉田行宏','水谷武彦':'水谷健彦','下村正之':'下村将之','藤岡大輔':'藤岡大祐','鴻海':'Foxconn(鴻海)','ホンハイ':'Foxconn(鴻海)','hon hai':'Foxconn(鴻海)','孫さん':'孫正義','孫氏':'孫正義','孫社長':'孫正義','孫会長':'孫正義','马斯克':'イーロン・マスク','埃隆·马斯克':'イーロン・マスク','奥特曼':'サム・アルトマン','黄仁勋':'ジェンスン・フアン','英伟达':'NVIDIA','软银':'ソフトバンクグループ','孙正义':'孫正義','微软':'Microsoft','谷歌':'Google','亚马逊':'Amazon','台积电':'TSMC','三星':'Samsung','머스크':'イーロン・マスク','일론 머스크':'イーロン・マスク','올트먼':'サム・アルトマン','엔비디아':'NVIDIA','소프트뱅크':'ソフトバンクグループ','손정의':'孫正義','마이크로소프트':'Microsoft','구글':'Google','삼성':'Samsung','サムスン':'Samsung','サムスン電子':'Samsung','PFN':'Preferred Networks','ピーエフエヌ':'Preferred Networks','マスク':'イーロン・マスク','イーロンマスク':'イーロン・マスク','elon':'Elon Musk','musk':'Elon Musk','アルトマン':'サム・アルトマン','フアン':'ジェンスン・フアン','ジェンスンフアン':'ジェンスン・フアン','ジェンスンファン':'ジェンスン・フアン','ジェンスン':'ジェンスン・フアン','孫正義':'孫正義','ソフバン':'ソフトバンクグループ','エヌビディア':'NVIDIA','オープンai':'OpenAI','オープンエーアイ':'OpenAI','アンソロピック':'Anthropic','グーグル':'Google','マイクロソフト':'Microsoft','アマゾン':'Amazon','テスラ':'Tesla','アップル':'Apple','アリババ':'Alibaba','ティール':'ピーター・ティール','ザッカーバーグ':'マーク・ザッカーバーグ','ベゾス':'ジェフ・ベゾス','イーロン':'イーロン・マスク','ムラティ':'ミラ・ムラティ','メタ':'Meta','スペースx':'SpaceX','エックスエーアイ':'xAI'};
  const EX=['イーロン・マスクが投資している企業を教えて','OpenAIの株主は誰?','Anthropicに出資している企業は?','NVIDIAが出資している先','サム・アルトマンの取引・つながり','OpenAIからAnthropicへ移った人は?'];
  let G=null,IDX=null,busy=false,FACTS=[],NOFACT=false;
  const ASK_API='https://kigyo-ask.yuma-takeshita.workers.dev/ask';
  const useAI=()=>{try{return location.hostname==='kigyo-relmap.yuma-takeshita.workers.dev'||localStorage.getItem('askapi')==='1'}catch(e){return false}};
  const kindOf=n=>n.t==='p'?'人':(n.code?'会社':'団体・会社');

  /* ---- 向きが逆の疑いのある出資の線(2026/12/29追加)。元のデータは書き換えず、線に rv(理由の番号)を付けて、出資先・出資者の一覧から除く。除いた線は答えの終わりに理由つきで出す ---- */
  const REV_WHY=CM_REV_WHY,REV_NOM=CM_REV_NOM,REV_VC=CM_REV_VC,markRev=cmMarkRev;   /* 決まりは data/common.js(質問欄・出資の一覧・本体で共通) */
  function index(){
    if(IDX)return IDX;G=cmBuild();
    try{if(typeof invApplySrc==='function')invApplySrc(G)}catch(e){}
    try{markRev(G)}catch(e){}
    const m=new Map();   /* 名前(そろえたもの) → 点の番号の一覧 */
    const put=(k,i)=>{if(!k||k.length<2)return;if(!m.has(k))m.set(k,[]);const a=m.get(k);if(a.indexOf(i)<0)a.push(i)};
    G.nodes.forEach((n,i)=>{if(n.t==='f'||n.t==='i'&&!n.n)return;put(nz(n.n),i);if(n.en)put(nz(n.en),i)});
    return IDX={m,keys:Array.from(m.keys()).sort((a,b)=>b.length-a.length)};
  }
  /* 質問の中の名前を探す。長い名前を先に取り、取った部分は消す */
  function findEntities(q){
    const I=index();let s=nz(q);const out=[];
    Object.keys(ALIAS).forEach(a=>{const k=nz(a);if(s.indexOf(k)>=0&&!I.keys.some(x=>x.length>k.length&&x.indexOf(k)>=0&&s.indexOf(x)>=0&&x!==nz(ALIAS[a]))&&!out.some(o=>o.key===nz(ALIAS[a]))){out.push({key:nz(ALIAS[a]),pos:s.indexOf(k),via:a});s=s.split(k).join('\u0000'.repeat(k.length))}});
    for(const k of I.keys){if(k.length<3&&!/[^\x00-\x7f]/.test(k))continue;
      const p=s.indexOf(k);if(p<0)continue;
      /* 英字だけの短い名前は、単語の途中に出たものを除く */
      if(/^[a-z0-9]+$/.test(k)&&k.length<5){const pre=s[p-1],post=s[p+k.length];if((pre&&/[a-z0-9]/.test(pre))||(post&&/[a-z0-9]/.test(post)))continue}
      out.push({key:k,pos:p});s=s.split(k).join('\u0000'.repeat(k.length));if(out.length>=3)break}
    out.sort((a,b)=>a.pos-b.pos);
    return out.map(o=>{let ids=(I.m.get(o.key)||[]).slice();
      if(!ids.length&&o.via){I.keys.filter(x=>x.indexOf(o.key)===0).forEach(x=>(I.m.get(x)||[]).forEach(i=>ids.push(i)));if(ids.length)o.key=nz(G.nodes[ids.sort((a,b)=>G.adj[b].length-G.adj[a].length)[0]].n)}   /* 別名の先が「Alibaba(Qwen)」のように後ろに言葉が付いているとき */
      if(!ids.length)return null;
      ids.sort((a,b)=>G.adj[b].length-G.adj[a].length);
      return {key:o.key,ids,name:G.nodes[ids[0]].n,en:G.nodes[ids[0]].en,node:G.nodes[ids[0]]}}).filter(Boolean);
  }
  /* 短い呼び方(「ソフトバンク」「アルトマン」「ベゾス」など)。名前がそのまま見つからないときだけ、前方一致(会社)・部分一致(人)で探す。読み替えは画面に出す */
  function fuzzyEntities(q){
    const I=index(),T=q.normalize('NFKC'),toks=(T.match(/[ァ-ヶー]{3,}|[A-Za-z][A-Za-z0-9.&\-]{2,}/g)||[]).map(nz),out=[],used=new Set();
    toks.forEach(t=>{if(out.length>=2||t.length<3)return;
      let ids=[];
      const pk=I.keys.filter(x=>x.indexOf(t)===0&&x!==t);
      pk.forEach(x=>(I.m.get(x)||[]).forEach(i=>ids.push(i)));
      if(!ids.length){I.keys.forEach(x=>{if(x.length>t.length&&x.indexOf(t)>0){(I.m.get(x)||[]).forEach(i=>{if(G.nodes[i].t==='p')ids.push(i)})}})}   /* 人の姓だけ */
      ids=[...new Set(ids)];if(!ids.length)return;
      ids.sort((a,b)=>G.adj[b].length-G.adj[a].length);const top=ids[0];if(G.adj[top].length<3||used.has(top))return;used.add(top);
      const key=nz(G.nodes[top].n);let all=(I.m.get(key)||[top]).slice();
      if(G.nodes[top].t!=='p'&&pk.length>1){all=[...new Set(ids.filter(i=>G.nodes[i].t!=='p'))]}   /* 「Google」のように、前半が同じ会社の点をまとめる(「Google DeepMind」「Google LLC」など) */
      out.push({key,ids:all,name:G.nodes[top].n,en:G.nodes[top].en,node:G.nodes[top],via:t,fuzzy:true})});
    return out}
  /* 同じ名前の点が複数あるとき(人の別表記など)は線を合わせて扱う */
  const idset=ent=>new Set(ent.ids);
  function edgesOf(ent){const set=idset(ent),seen=new Set(),out=[];
    ent.ids.forEach(i=>G.adj[i].forEach(([j,ei])=>{if(seen.has(ei))return;seen.add(ei);out.push(G.edges[ei])}));return out}
  const isInvRaw=e=>e.k==='invest'||e.k==='invest2';
  const isInv=e=>isInvRaw(e)&&!e.rv;
  const txt=e=>[e.l,e.ed,e.d].filter(Boolean).join(' ');
  /* 「過去」= 説明の先頭(今の説明の部分)が過去・売却などのとき。今の持ち分と過去の推移が両方書いてあるものは「過去」にしない */
  const core=e=>txt(e).trim().replace(/^[\(（][^)）]{0,40}出典で確認[:：]?\s*/,'');   /* 先頭の「(2026/12/29、出典で確認: 」を除く */
  const headOf=e=>core(e).split('【')[0];
  const isPast=e=>{const t=core(e);return /^【過去の持ち分/.test(t)||/売却した|売却済|手放し|退出|撤退|清算|退任|解消|終了した/.test(headOf(e))};
  const hasHist=e=>!isPast(e)&&/【過去の持ち分/.test(txt(e));
  const clip=(t,n)=>t.length>n?t.slice(0,n)+'…':t;
  const other=(e,set)=>set.has(e.a)?e.b:e.a;
  const link=(i)=>{const n=G.nodes[i];return n.code&&typeof COMPANIES!=='undefined'&&COMPANIES[n.code]?`<a href="#${esc(n.code)}" data-co="${esc(n.code)}">${esc(n.n)}</a>`:esc(n.n)};
  const srcHtml=e=>{
    let s='';
    if(e.src&&e.src.length&&typeof DS!=='undefined'){const l=e.src.map(k=>DS[k]?`<a href="${esc(DS[k][1])}" target="_blank" rel="noopener">${esc(DS[k][0])}</a>`:'').filter(Boolean);if(l.length)s=l.join(' / ')}
    let cf='';try{if(e.src&&typeof dsCf==='function'){let best='';const rank={o:5,f:4,s:3,'公式':5,'開示':4,'本人':3,'報道':2,'推定':1};e.src.forEach(k=>{if(typeof DS!=='undefined'&&DS[k]){const c=dsCf(k);if(c&&(rank[c]||0)>(rank[best]||0))best=c}});if(best&&typeof cfBadge==='function')cf=cfBadge(best)}}catch(x){}
    return s?`<small class="ask-src">${cf} 出典: ${s}</small>`:`<small class="ask-src ask-none">出典の記録なし</small>`;
  };
  /* 1行(線1本) */
  let BADGEINV=false;
  function row(e,set,mode){
    const j=other(e,set),yr=e.y?`${esc(String(e.y).slice(0,4))}年〜`:'時点の記載なし';
    const own=e.k==='owns'?'<b class="ask-tag ask-hist">保有・買収</b>':(BADGEINV&&(e.k==='invest'||e.k==='invest2')?'<b class="ask-tag ask-hist">出資</b>':'');
    const f4t=/^Form 4の保有数/.test(e.l||'')?'<b class="ask-tag ask-hist">保有数(割合ではない)</b>':'';
    const past=own+f4t+(isPast(e)?'<b class="ask-tag ask-past">過去</b>':(hasHist(e)?'<b class="ask-tag ask-hist">過去の持ち分の記載あり</b>':''));
    const memo=[e.l,HIST?(e.ed||e.d||''):clip(e.ed||e.d||'',260)].filter(Boolean).map(esc).join(' / ');
    if(!NOFACT)FACTS.push({n:G.nodes[j].n,t:`${isPast(e)?'過去・':''}${e.y?String(e.y).slice(0,4)+'年〜':'時点の記載なし'}${e.l?'・'+clip(e.l,40):''}・${e.src&&e.src.length?'出典あり':'出典の記録なし'}`});
    return `<li>${past}<span class="ask-nm">${link(j)}</span> <small${e.y?'':' class="ask-nodate"'}>${yr}${e.y?'':(e.src&&e.src.length?'(出典に年の記載なし)':'(出典を確かめ中)')}</small>${memo?`<small class="ask-memo">${memo}</small>`:''}${srcHtml(e)}</li>`;
  }
  function section(title,list,set,note,nofact){NOFACT=!!nofact;try{return section0(title,list,set,note)}finally{NOFACT=false}}
  function section0(title,list,set,note){
    if(!list.length)return '';
    const shown=list.slice(0,25),more=list.length-shown.length;
    if(!NOFACT)FACTS.push({h:title});
    return `<h4>${esc(title)}<span>${list.length}件</span></h4>${note?`<p class="ask-note">${note}</p>`:''}<ul>${shown.map(e=>row(e,set)).join('')}</ul>${more>0?`<p class="ask-note">ほか${more}件(「出資の一覧」で全部見られます)</p>`:''}`;
  }
  const toolLink=(label,fn)=>`<button type="button" class="ask-lnk" data-fn="${fn}">${esc(label)}</button>`;

  /* ---- 大株主の表(data/holdtl.js の htCollect。開示書類の株主の表から。線の「出資」とは別に持っている) ---- */
  function holdAll(){try{return typeof htCollect==='function'?htCollect():[]}catch(e){return[]}}
  const entKeys=ent=>{const k=new Set();ent.ids.forEach(i=>{k.add(nz(G.nodes[i].n));if(G.nodes[i].en)k.add(nz(G.nodes[i].en))});k.add(ent.key);return k};
  /* 先頭の「(2026/12/29、出典で確認: 」だけの「今」の段は空として扱う */
  const segsOf=r=>r.segs.filter(x=>!(x.k==='今'&&x.t.length<100&&/確認/.test(x.t)&&!/[%％株]/.test(x.t)));
  const segText=r=>{const S=segsOf(r),cur=S.find(x=>x.k==='今'),pt=S.find(x=>x.k==='時点'),pa=S.filter(x=>x.k==='過去');
    const t=(cur||pt||pa[0]||S[0]||{}).t||'';return {t:t.length>230?t.slice(0,230)+'…':t,past:pa.length,kind:cur?'今':'時点'}};
  const holdSrc=r=>srcHtml({src:r.src});
  /* 人・会社が「大株主として載っている会社」 */
  function holdingsBy(ent){const ks=entKeys(ent),out=[];
    holdAll().forEach(c=>c.rows.forEach(r=>{if(ks.has(nz(r.holder))||(r.en&&ks.has(nz(r.en))))out.push({c,r})}));return out}
  /* 会社の大株主(表にある株主) */
  /* 大株主の表は、SpaceXについては「xAI」の図(SpaceX・xAI・X・Cursorを含む)に入っている。同じ会社として扱う */
  const HOLD_SYN={us_SPCX:['xai'],spacex:['xai'],xai:['xai']};
  const HOLD_NAME={xai:'SpaceX(xAI・X・Cursorを含む)'};
  function holdersOf(ent){const ks=entKeys(ent),out=[],syn=HOLD_SYN[ent.node.code]||[];
    holdAll().forEach(c=>{if(ks.has(nz(c.name))||(c.en&&ks.has(nz(c.en)))||syn.indexOf(c.key)>=0)c.rows.forEach(r=>out.push({c,r}))});return out}
  let HIST=false;   /* 「推移」「時点ごと」と聞かれたとき: 持ち分の時点・過去の記載を全部、新しい順でなく書いてある順に出す */
  const segKind={'今':'今','時点':'時点','過去':'過去'};
  /* 推移の表: 書いてある段ごとに 日付・株数・割合 を抜き出す(書いていない欄は「記載なし」。推測しない) */
  const segRow=x=>{const t=x.t||'';
    const d=(t.match(/\d{4}(?:[\/.]\d{1,2}(?:[\/.]\d{1,2})?|年\d{1,2}月(?:\d{1,2}日)?|年)/)||[''])[0],
      sh=(t.match(/[\d,.]+\s*(?:億|万)?\s*株/)||[''])[0],
      pc=(t.match(/\d+(?:\.\d+)?\s*[%％]/)||[''])[0];
    return `<tr><td>${esc(d||'記載なし')}</td><td>${esc(sh||'記載なし')}</td><td>${esc(pc||'記載なし')}</td><td><b class="ask-tag ${x.k==='過去'?'ask-past':'ask-hist'}">${esc(segKind[x.k]||x.k)}</b></td></tr>`};
  const histTable=r=>{const S=segsOf(r);return S.length<2?'':`<table class="ask-ht"><thead><tr><th>日付</th><th>株数</th><th>割合</th><th>種類</th></tr></thead><tbody>${S.map(segRow).join('')}</tbody></table>`};
  const histHtml=r=>histTable(r)+`<ol class="ask-hl">${segsOf(r).map(x=>`<li><b class="ask-tag ${x.k==='過去'?'ask-past':'ask-hist'}">${esc(segKind[x.k]||x.k)}</b> ${esc(x.t)}</li>`).join('')}</ol>`;
  function holdLi({c,r},mode){const x=segText(r);
    const nm=mode==='by'?`<a href="#${esc(c.key)}" data-co="${esc(c.key)}">${esc(HOLD_NAME[c.key]||c.name)}</a>`:esc(r.holder);
    FACTS.push({n:mode==='by'?c.name:r.holder,t:`${x.t.replace(/\s+/g,' ').slice(0,90)}・${r.src&&r.src.length?'出典あり':'出典の記録なし'}`});
    return `<li><span class="ask-nm">${nm}</span> <small>${x.kind==='今'?'今の持ち分':'時点の記載'}</small>${/^Form 4の保有数/.test(r.label||'')?' <b class="ask-tag ask-hist">保有数(割合ではない)</b>':''}${x.past?` <b class="ask-tag ask-hist">過去の持ち分の記載${x.past}件</b>`:''}${HIST?histHtml(r):`<small class="ask-memo">${esc(x.t)}</small>`}${holdSrc(r)}</li>`}
  function holdRows(list,mode){
    if(!list.length)return '';
    FACTS.push({h:mode==='by'?'大株主として載っている会社(開示書類)':'大株主の表にある株主(開示書類)'});
    return `<ul>${list.slice(0,20).map(x=>holdLi(x,mode)).join('')}</ul>`}

  /* ---- 国・業種の印(データにある分だけ。印がない会社は条件に当てはめず、「含まれていません」と出す) ----
     国: 世界のユニコーン(UNI)・YC(YCS)・世界の会社(WORLD)・日本の上場(JPCO のうち jp_ の会社)・日本のスタートアップ(JPSU のうち日本の住所があるもの)。AI: ユニコーンの業種・AIスタートアップ(AIWD・STARTUPS)。
     「半導体」「ヘルスケア」などの業種は、全社分の印がないので条件には使わない。 */
  const CN={'United States':'米国','USA':'米国','China':'中国','Japan':'日本','India':'インド','United Kingdom':'英国','France':'フランス','Germany':'ドイツ','South Korea':'韓国','Israel':'イスラエル','Singapore':'シンガポール','Canada':'カナダ','Taiwan':'台湾','Hong Kong':'香港','Australia':'オーストラリア','Brazil':'ブラジル','Sweden':'スウェーデン','Switzerland':'スイス','Netherlands':'オランダ','Finland':'フィンランド','Ireland':'アイルランド','Indonesia':'インドネシア','Spain':'スペイン'};
  const IND=['金融','ヘルスケア','エネルギー','自動車','通信・IT','小売','商社','不動産','電機','機械','食品','建設','運輸','素材','サービス','精密機器'];
  /* [名前だけで当てる言葉, 「〜企業」「〜会社」などが付いたときだけ当てる言葉] */
  const INDRE={'金融':['銀行|保険|証券','金融'],'ヘルスケア':['ヘルスケア|製薬|医薬','医療'],'エネルギー':['エネルギー|石油|電力','ガス会社'],'自動車':['自動車','車'],'通信・IT':['通信会社|通信企業','情報通信|IT|通信'],'小売':['小売','流通'],'商社':['商社|卸売','総合商社'],'不動産':['不動産','デベロッパー'],'電機':['電機|電気機器','家電'],'機械':['機械メーカー|重工','機械'],'食品':['食品|食料品','飲料'],'建設':['建設|ゼネコン','建築'],'運輸':['運輸|物流|海運|空運|鉄道','輸送'],'素材':['素材|化学|鉄鋼|非鉄','金属'],'サービス':['サービス業','サービス'],'精密機器':['精密機器','計測機器']};
  const indRe=v=>'(?:'+INDRE[v][0]+')(?:企業|会社|機関|メーカー|関連|系|業)?|(?:'+INDRE[v][1]+')(?:企業|会社|機関|メーカー|関連|系|業)';
  let ATTR=null;
  function attrs(){
    if(ATTR)return ATTR;const m=new Map();
    const get=n=>{const k=nz(n);if(!k)return null;if(!m.has(k))m.set(k,{c:new Set(),ci:false,ai:false,aik:false,semi:false,ind:new Set()});return m.get(k)};
    const cn=c=>CN[c]||c;
    try{(typeof UNI!=='undefined'?UNI:[]).forEach(u=>{[u.n,u.w].forEach(n=>{const a=get(n);if(!a)return;(u.c||[]).forEach(c=>{if(CN[c]||/^[A-Za-z ]+$/.test(c))a.c.add(cn(c))});if(u.i){a.aik=true;if(/artificial intelligence/i.test(u.i))a.ai=true}})})}catch(e){}
    try{(typeof YCS!=='undefined'?YCS:[]).forEach(y=>{const a=get(y[0]);if(a&&y[2]&&y[2]!=='Remote')a.c.add(cn(y[2]))})}catch(e){}
    try{(typeof WORLD!=='undefined'?WORLD.r:[]).forEach(w=>{const a=get(w.n);if(a&&w.c&&!/[・(]/.test(w.c))a.c.add(w.c)})}catch(e){}
    try{(typeof JPCO!=='undefined'?JPCO:[]).forEach(j=>{if(/^jp_/.test(String(j.key))){const a=get(j.name);if(a)a.c.add('日本')}})}catch(e){}
    try{(typeof JPSU!=='undefined'?JPSU:[]).forEach(j=>{if(j.hq&&/[〒都道府県市区町村]/.test(j.hq)){const a=get(j.n);if(a)a.c.add('日本')}})}catch(e){}
    try{[(typeof AIWD!=='undefined'?AIWD:[]),(typeof STARTUPS!=='undefined'?STARTUPS:[])].forEach(L=>L.forEach(x=>{const a=get(x.name);if(a){a.ai=true;a.aik=true}}))}catch(e){}
    try{(typeof HQ!=='undefined'?HQ:[]).forEach(h=>{const a=get(h[0]);if(!a)return;if(h[1])a.c.add(h[1]);(h[4]||[]).forEach(t=>{if(t==='AI'){a.ai=true;a.aik=true}if(t==='半導体')a.semi=true;if(IND.indexOf(t)>=0)a.ind.add(t)})})}catch(e){}
    return ATTR=m;
  }
  const attrOf=(name,idsOrNode)=>{const m=attrs(),a=m.get(nz(name));let r=a?{c:new Set(a.c),ai:a.ai,aik:a.aik,semi:a.semi,ind:new Set(a.ind)}:{c:new Set(),ai:false,aik:false,semi:false,ind:new Set()};
    const code=idsOrNode&&idsOrNode.code;if(code&&/^jp_/.test(code))r.c.add('日本');return r};
  /* 質問の条件(国・AI)。"以外" "除く" がつくとその条件を逆にする */
  const CWORDS=[['オランダ','オランダ'],['日本','日本|国内|ジャパン'],['米国','米国|アメリカ|米企業|米国内'],['中国','中国|チャイナ'],['インド','インド'],['英国','英国|イギリス|UK'],['フランス','フランス'],['ドイツ','ドイツ'],['韓国','韓国'],['イスラエル','イスラエル'],['シンガポール','シンガポール'],['カナダ','カナダ'],['台湾','台湾']];
  /* 国・AIの条件の言葉は、名前探しから外す(「インド企業」の「インド」が「インドラ・ヌーイ」に当たらないように) */
  function stripFilterWords(q){let T=q.normalize('NFKC');
    CWORDS.forEach(([c,re])=>{T=T.replace(new RegExp('(?:'+re+')(?:企業|会社|系|発)?(?:以外|を除く|を除いた|じゃない|ではない|の)?','g'),'　')});
    T=T.replace(/半導体(?:企業|会社|メーカー|関連|系)?(?:以外|を除く)?/g,'　');
    IND.forEach(v=>{T=T.replace(new RegExp('(?:'+indRe(v)+')(?:以外|を除く)?','g'),'　')});
    return T.replace(/(?:AI|人工知能)(?:企業|会社|スタートアップ|系|関連)(?:だけ|のみ)?(?:以外|を除く)?/g,'　')}
  function parseFilter(q){
    const f=[];const T=q.normalize('NFKC');
    CWORDS.forEach(([c,re])=>{
      if(new RegExp('(?:'+re+')(?:企業|会社|系|発)?(?:以外|を除く|を除いた|じゃない|ではない)').test(T))f.push({t:'c',v:c,neg:true});
      else if(new RegExp('(?:'+re+')(?:の|企業|系|発)').test(T)&&!new RegExp('(?:'+re+')(?:企業|会社|の).{0,3}(?:株主|出資者)').test(T))f.push({t:'c',v:c,neg:false})});
    const ai=T.match(/(?:AI|エーアイ|人工知能)(?:企業|会社|スタートアップ|系|関連)?(?:だけ|のみ)?(以外|を除く|じゃない|ではない)?/);
    if(ai&&/(AI|人工知能)(企業|会社|スタートアップ|系|関連)/.test(T))f.push({t:'ai',neg:!!ai[1]});
    const sm=T.match(/半導体(?:企業|会社|メーカー|関連|系)?(以外|を除く)?/);if(sm)f.push({t:'semi',neg:!!sm[1]});
    IND.forEach(v=>{const m=T.match(new RegExp('(?:'+indRe(v)+')(以外|を除く)?'));if(m)f.push({t:'ind',v,neg:!!m[m.length-1]})});
    return f;
  }
  const FLT_UNSUP=q=>(q.match(/フィンテック|ロボット|ゲーム/)||[])[0]||'';
  /* 1件を判定: 'ok'=当てはまる / 'no'=印があり当てはまらない / 'unk'=印がない */
  function fltJudge(f,name,node){
    const a=attrOf(name,node);let unk=false,bad=false;
    f.forEach(x=>{
      if(x.t==='c'){if(!a.c.size){unk=true;return}const has=a.c.has(x.v);if(x.neg?has:!has)bad=true}
      else if(x.t==='ind'){if(a.ind.has(x.v)){if(x.neg)bad=true}else unk=true}
      else if(x.t==='semi'){if(a.semi){if(x.neg)bad=true}else unk=true}
      else{ if(a.ai){if(x.neg)bad=true}else if(a.aik){if(!x.neg)bad=true}else unk=true}});
    return bad?'no':(unk?'unk':'ok');
  }
  let FLT=[],FLTSTAT=null;
  const fltLabel=f=>f.map(x=>x.t==='c'?`国=${x.neg?'「'+x.v+'」以外':x.v}`:x.t==='semi'?`${x.neg?'半導体企業以外':'半導体企業'}`:x.t==='ind'?`${x.v}${x.neg?'以外':'の企業'}`:`${x.neg?'AI企業以外':'AI企業'}`).join(' かつ ');
  /* 条件で絞る(絞らない質問は何もしない)。items: [{name,node,v}] → 当てはまるものだけ返し、集計を FLTSTAT に足す */
  function fltApply(items){
    if(!FLT.length)return items;
    FLTSTAT=FLTSTAT||{ok:0,no:0,unk:[]};
    return items.filter(it=>{const j=fltJudge(FLT,it.name,it.node);if(j==='ok'){FLTSTAT.ok++;return true}if(j==='no')FLTSTAT.no++;else FLTSTAT.unk.push(it.name);return false});
  }
  function fltNote(){
    if(!FLT.length)return '';const S=FLTSTAT||{ok:0,no:0,unk:[]};const u=[...new Set(S.unk)];
    return `<div class="ask-flt"><b>条件: ${esc(fltLabel(FLT))}</b>(データにある国・業種の印で絞っています)<br>当てはまる ${S.ok}件 / 印があり当てはまらない ${S.no}件 / <b>印がないため含まれていない ${u.length}社</b>${u.length?`<details><summary>印がない会社を見る</summary><small>${esc(u.slice(0,60).join('、'))}${u.length>60?` ほか${u.length-60}社`:''}</small></details>`:''}<small class="ask-memo">印がない会社を勝手に外したり当てはめたりはしていません。国・業種の印は、ユニコーン・YC・日本の上場企業など一部の一覧と、公式ページ・開示で本社を確かめた会社(hq.js)にだけあります。</small></div>`;
  }

  /* ---- 質問の種類 ---- */
  function intentOf(q){
    const has=re=>re.test(q);
    if(!/[぀-ヿ]/.test(q)&&/[가-힣]/.test(q)){   /* 韓国語の質問 */
      if(/에\s*(투자|출자)(한|했)/.test(q))return 'in_invest';
      if(/주주|누가 (투자|출자)|투자자|출자자|투자받|지분율|대주주/.test(q))return 'in_invest';
      if(/지분|보유 비율|보유율/.test(q))return 'holding';
      if(/투자|인수|출자|보유/.test(q))return 'out_invest';
      if(/이직|이적|옮긴|떠난|퇴사|영입|출신/.test(q))return 'move';
      if(/CEO|창업자|임원|경영진|이사|구성원|직원/i.test(q))return 'member';
      if(/계약|제휴|거래|협력|공급|고객|클라우드/.test(q))return 'deal';
      if(/소송|분쟁|대립|경쟁/.test(q))return 'conflict';
      return 'summary'}
    if(!/[぀-ヿ]/.test(q)&&/[谁资买转离关联东发权这们个与为马项持]/.test(q)&&!/[A-Za-z]{3,}.*(invest|stake)/i.test(q)){   /* 簡体字の中国語の質問 */
      if(/股东|投资人|投资方|谁投资了|谁持有|谁出资|被谁投资|大股东/.test(q))return 'in_invest';
      if(/持股|股份|持有比例|占比/.test(q))return 'holding';
      if(/投资|收购|入股|持有|出资/.test(q))return 'out_invest';
      if(/跳槽|离职|转投|加入|转会|来自|出身|挖角/.test(q))return 'move';
      if(/CEO|创始人|高管|管理层|董事|成员|员工/i.test(q))return 'member';
      if(/合作|合同|交易|供应|客户|云|算力/.test(q))return 'deal';
      if(/诉讼|纠纷|对立|竞争/.test(q))return 'conflict';
      if(/关系|联系|关联|全部/.test(q))return 'summary';
      return 'summary'}
    if(!/[぀-ヿ㐀-鿿]/.test(q)&&/[A-Za-z]{3,}/.test(q)){   /* 英語の質問(画面を英語などにしたとき) */
      if(/who (sold|exited|dumped)|sold (its|their|his|her) (stake|shares)|former (shareholders?|investors?)|past (shareholders?|investors?)/i.test(q))return 'in_invest';
      if(/(which|what) companies (does|did|has) .* (invest|buy|bought|hold|own)|(does|did) .* (invest|put money)|portfolio|investments? of/i.test(q))return 'out_invest';
      if(/shareholder|investors? (in|of)|who (invests?|invested|funds?|funded|owns?|backs?|backed)|backed by|funded by|owned by|stakeholders?|cap table|(major|top) holders?/i.test(q))return 'in_invest';
      if(/stake|holding|ownership|% of|percent/i.test(q))return 'holding';
      if(/invest|where does .* (put|hold)|acquir|bought|owns?\b/i.test(q))return 'out_invest';
      if(/moved|move from|left|joined|poach|hired|departed|from .* to /i.test(q))return 'move';
      if(/ex-|former employees?|alumni|who (works?|worked) (at|for)|who left/i.test(q))return 'move';
      if(/ceo|founder|executive|board|director|members?|team|staff|employees/i.test(q))return 'member';
      if(/deal|partner|contract|supplier|customer|cloud|compute|gpu|chips?\b/i.test(q))return 'deal';
      if(/sue|lawsuit|conflict|rival|dispute/i.test(q))return 'conflict';
      return 'summary'}
    /* 2026/12/30: 「日本生命が大株主の会社は?」「みずほ銀行が大株主として載っている会社」は、その株主が載っている会社の一覧(out) */
    if(has(/が(?:大株主|株主)(?:として載っている|になっている|として)?の?(?:会社|企業)/)&&!has(/誰が|何が/))return 'out_invest';
    /* 「トヨタ自動車が出資している企業は?」は、トヨタの出資先(out)。「OpenAIに出資している企業は?」(in)とは「が」と「に」で分ける */
    if(has(/(?:[^誰何]|^)が(?:出資|投資)(?:して|し)(?:いる|た)(?:企業|会社|先|人)/)&&!has(/(?:に|へ)(?:出資|投資)|誰が|何が/))return 'out_invest';
    if(has(/株主|出資者|投資家|出資を受|投資を受|誰が(出資|投資)|出資されて|出資している(企業|会社|人)は|どこから出資|出資元|大株主/))return 'in_invest';
    if(has(/持ち分|持分|持株|持ち株|保有比率/))return 'holding';   /* 人なら本人の持ち分(out)、会社なら株主(in)に、名前が分かってから決める */
    if(has(/出資|投資|買収|保有|持って|持つ|株/))return 'out_invest';
    if(has(/つながり|関係は|関係を|全部|すべて/))return 'summary';
    if(has(/移籍|転職|引き抜|出身|元[^気]|移った|辞め|退社/))return 'move';
    if(has(/取締役|役員|経営|メンバー|在籍|社長|CEO|創業|共同|誰が働|人は/))return 'member';
    if(has(/取引|契約|提携|協業|計算資源|クラウド|GPU|チップ|供給|使って/))return 'deal';
    if(has(/対立|訴訟|提訴|訴え|訴えた|裁判|争/))return 'conflict';
    return 'summary';
  }

  /* 名前のない質問(「日本のAI企業に出資しているのは誰」など): 国・AIの印がある会社だけを対象に、出資の線を並べる。印がない会社の数も出す */
  function namelessAnswer(q,intent){
    const isInvN=e=>isInv(e)||e.k==='owns';BADGEINV=true;
    const toward=!/が(?:出資|投資)(?:して|し)(?:いる|た)(?:企業|会社|先)|(?:出資|投資)している(?:企業|会社|先)/.test(q)||/(?:に|へ)(?:出資|投資)|株主|出資者|投資家|誰が|誰/.test(q);
    FLTSTAT={ok:0,no:0,unk:[]};const tgt=new Set(),seen=new Set();
    const HA=holdAll(),holdNames=new Set();HA.forEach(c=>{holdNames.add(nz(c.name));if(c.en)holdNames.add(nz(c.en))});
    const seenJ=new Map();
    G.nodes.forEach((n,i)=>{if(n.t==='p'||n.t==='i')return;if(!(G.adj[i]&&G.adj[i].some(([k,ei])=>isInvN(G.edges[ei])))&&!holdNames.has(nz(n.n)))return;
      const j=fltJudge(FLT,n.n,n);seenJ.set(nz(n.n),j);if(j==='ok'){FLTSTAT.ok++;tgt.add(i)}else if(j==='no')FLTSTAT.no++;else FLTSTAT.unk.push(n.n)});
    const E=[];G.edges.forEach(e=>{if(!isInvN(e))return;const t=toward?e.b:e.a;if(tgt.has(t))E.push(e)});
    /* 大株主の表: 表の会社が条件に当てはまるもの(名前で照らす) */
    const H=[];
    if(!toward)HA.forEach(c=>c.rows.forEach(r=>{if(fltJudge(FLT,r.holder,null)==='ok')H.push({c,r})}));
    else HA.forEach(c=>{let j=seenJ.get(nz(c.name));if(j===undefined&&c.en)j=seenJ.get(nz(c.en));if(j===undefined){j=fltJudge(FLT,c.name,null);if(j==='ok'){FLTSTAT.ok++}else if(j==='no')FLTSTAT.no++;else FLTSTAT.unk.push(c.name)}
      if(j==='ok')c.rows.forEach(r=>H.push({c,r}))});
    const hn=new Set(H.map(x=>nz(x.c.name)+'|'+nz(x.r.holder)));
    const E2=E.filter(e=>!hn.has(nz(G.nodes[e.b].n)+'|'+nz(G.nodes[e.a].n)));
    const hmode=toward?'of':'by';
    const sure=c=>c==='公式'||c==='開示'||c==='o'||c==='f';
    const cfOf=src=>{let best='';const rk={'公式':5,'o':5,'開示':4,'f':4,'本人':3,'s':3,'報道':2,'r':2,'推定':1,'e':1};(src||[]).forEach(k=>{try{if(typeof DS!=='undefined'&&DS[k]){const c=dsCf(k);if((rk[c]||0)>(rk[best]||0))best=c}}catch(x){}});return best};
    const T={A:[],B:[],C:[]};
    E2.forEach(e=>T[isPast(e)?'C':(sure(cfOf(e.src))?'A':'B')].push({e}));
    H.forEach(x=>{const S=segsOf(x.r);T[(S.length&&S.every(y=>y.k==='過去'))?'C':(sure(cfOf(x.r.src))?'A':'B')].push({h:x})});
    const total=E2.length+H.length;
    FACTS.push({h:'条件に当てはまる会社の出資・大株主'});
    const titles={A:'今の持ち分(公式・開示で確かめたもの)',B:'今も持っているかは未確認',C:'過去(買収・売却などで終わったとみられるもの)'};
    let h=`<p class="ask-who"><b>${toward?'条件に当てはまる会社への出資者':'条件に当てはまる会社の出資先'}</b> <small>(印のある会社${FLTSTAT.ok}社・出資の線${E2.length}本・大株主の表${H.length}行)</small></p>`+fltNote();
    if(!total)return {html:h+'<p>条件に当てはまると確かめられた出資・大株主は、データにありません。</p>',ok:true,facts:FACTS.slice(0)};
    ['A','B','C'].forEach(k=>{const L=T[k];if(!L.length)return;FACTS.push({h:titles[k]});
      h+=`<h4>${titles[k]}<span>${L.length}件</span></h4><ul>${L.slice(0,20).map(x=>{
        if(x.e){const a=toward?x.e.b:x.e.a;return row(x.e,new Set([a])).replace('<li>',`<li><small>${toward?'出資先':'出資元'}: <b>${esc(G.nodes[a].n)}</b> ←→ </small>`)}
        return holdLi(x.h,hmode).replace('<li>',toward?`<li><small>${esc(HOLD_NAME[x.h.c.key]||x.h.c.name)} の大株主: </small>`:`<li><small>${esc(x.h.r.holder)} が大株主になっている会社: </small>`)}).join('')}</ul>${L.length>20?`<p class="ask-note">ほか${L.length-20}件。会社の名前を入れて聞くと全部出ます。</p>`:''}`});
    h+=`<p class="ask-note">国・業種の印がある会社だけを対象にしています。印がない会社は、上の数のとおり含まれていません(推測で当てはめていません)。</p>`;
    return {html:h,ok:true,facts:FACTS.slice(0)};
  }

  /* 2026/12/29: 「日本のAI企業の一覧」のように、出資の言葉がなく国・業種・AIの印だけで会社を聞かれたとき。印のある会社を、出資者の数(公式・開示で確かめた数も)の多い順に並べる。印がない会社は含めない(推測しない) */
  function listAnswer(q){
    FLTSTAT={ok:0,no:0,unk:[]};const rk=c=>c==='公式'||c==='開示'||c==='o'||c==='f';
    const rows=[];
    G.nodes.forEach((n,i)=>{if(n.t==='p'||n.t==='i')return;const j=fltJudge(FLT,n.n,n);
      if(j==='ok'){FLTSTAT.ok++;let inv=new Set(),sure=new Set();
        (G.adj[i]||[]).forEach(([k,ei])=>{const e=G.edges[ei];if(e.b!==i||!(e.k==='invest'||e.k==='invest2')||e.rv)return;const a=G.nodes[e.a].n;inv.add(a);
          if((e.src||[]).some(x=>{try{return typeof DS!=='undefined'&&DS[x]&&rk(dsCf(x))}catch(z){return false}}))sure.add(a)});
        /* 2026/12/30: 出資の線の説明(ed・l)に日付(2026-12-22 など)が書いてあるものの中で一番新しい日。書いてあるものだけ(推測しない) */
        let lat='';(G.adj[i]||[]).forEach(([k,ei])=>{const e=G.edges[ei];if(e.b!==i||!(e.k==='invest'||e.k==='invest2')||e.rv)return;[...String((e.ed||'')+' '+(e.l||'')).matchAll(/(20\d\d)-(\d\d)-(\d\d)/g)].forEach(m=>{const d=m[1]+'-'+m[2]+'-'+m[3];if(d>lat)lat=d})});
        const a=attrOf(n.n,n);rows.push({n,i,inv:inv.size,sure:sure.size,lat,c:[...a.c].join('・')})}
      else if(j==='no')FLTSTAT.no++;else FLTSTAT.unk.push(n.n)});
    /* 2026/12/30: 「大株主の表で確かめた」と聞かれたら、開示書類の大株主の表(htCollect)に載っている会社だけに絞る */
    const holdOnly=/大株主の表|株主の表で|株主表で|大株主.{0,6}確かめ/.test(q);let holdCut=0;
    if(holdOnly&&!/__skip__/.test(q)){const HS=new Set();holdAll().forEach(c=>{if(c.rows&&c.rows.length){HS.add(nz(c.name));if(c.en)HS.add(nz(c.en))}});
      const k=rows.filter(r=>HS.has(nz(r.n.n))||(r.n.en&&HS.has(nz(r.n.en))));holdCut=rows.length-k.length;rows.length=0;k.forEach(r=>rows.push(r))}
    /* 2026/12/30: 「大株主の割合が大きい順」と聞かれたら、大株主の表にある一番大きい割合(今の持ち分の段の最初の%)で並べる。表にない会社は後ろ */
    const byPct=/(大株主|株主|持ち?分)の?割合(?:が|の)?大きい順|割合が大きい順|割合の大きい順/.test(q);
    if(byPct){const best=new Map();holdAll().forEach(c=>c.rows.forEach(r=>{const cur=segsOf(r).find(x=>x.k==='今'&&/%|％/.test(x.t))||segsOf(r).find(x=>x.k==='時点'&&/%|％/.test(x.t));const m=cur&&String(cur.t).match(/(\d+(?:\.\d+)?)\s*[%％]/);if(!m)return;const v=parseFloat(m[1]);[nz(c.name),c.en?nz(c.en):''].filter(Boolean).forEach(k=>{if(!best.has(k)||best.get(k).v<v)best.set(k,{v,h:r.holder})})}));
      rows.forEach(r=>{const b=best.get(nz(r.n.n))||(r.n.en&&best.get(nz(r.n.en)));if(b){r.pct=b.v;r.pcth=b.h}})}
    const byNew=/直近|最近|新しい順|新着|いつ/.test(q.normalize('NFKC'));
    /* 2026/12/30: 「公式で確かめた出資だけ」と聞かれたら、公式・開示で確かめた出資者がいる会社だけに絞り、その数の多い順に並べる(絞って外した数は注記で出す) */
    const offOnly=/公式で確かめ|公式・開示で確かめ|公式だけ|確かめた出資だけ|確かめた出資者だけ|開示で確かめ/.test(q);let offCut=0;
    if(offOnly){const k=rows.filter(r=>r.sure>0);offCut=rows.length-k.length;rows.length=0;k.forEach(r=>rows.push(r))}
    rows.sort((x,y)=>(byPct?(y.pct||0)-(x.pct||0):0)||(offOnly&&!byNew?y.sure-x.sure:0)||(byNew?String(y.lat).localeCompare(String(x.lat)):0)||(offOnly?y.sure-x.sure:0)||y.inv-x.inv||y.sure-x.sure||G.adj[y.i].length-G.adj[x.i].length||String(x.n.n).localeCompare(String(y.n.n),'ja'));
    FACTS.push({h:'条件に当てはまる会社の一覧'});
    let h=`<p class="ask-who"><b>条件に当てはまる会社の一覧</b> <small>(印のある会社${rows.length}社。${byPct?'大株主の表の一番大きい割合の大きい順(表にない会社は後ろ)':byNew?'直近の出資の日付が新しい順(日付の記載がある会社が先)':'出資者の多い順'})</small></p>`+fltNote();
    if(!rows.length)return {html:h+'<p>条件に当てはまると確かめられた会社は、データにありません。</p>'+(holdOnly?`<p class="ask-note">開示書類の大株主の表に載っている会社だけに絞りました(外した会社 ${holdCut}社は、大株主の表がデータにありません)。</p>`:''),ok:true,facts:FACTS.slice(0)};
    h+=`<ul>${rows.slice(0,30).map(r=>{FACTS.push({h:r.n.n});return `<li><b>${esc(r.n.n)}</b>${r.c?` <small>(${esc(r.c)})</small>`:''} <small>出資者 ${r.inv}社${r.inv?`(うち公式・開示で確かめた ${r.sure}社)`:'(相関図にまだ記録なし)'}</small>${r.lat?` <small>直近の出資の記録: ${r.lat}</small>`:''}${r.pct?` <small>大株主の表で一番大きい割合: ${r.pct}%(${esc(r.pcth)})</small>`:''}</li>`}).join('')}</ul>${rows.length>30?`<p class="ask-note">ほか${rows.length-30}社。会社の名前を入れて聞くと、出資者や出資先を出します。</p>`:''}`;
    h+=`<p class="ask-note">国・業種・AIの印がある会社だけを対象にしています(上の数のとおり、印がない会社は含まれていません。推測で当てはめていません)。出資者の数は、相関図にある出資の線から数えたもので、記録がまだ少ない会社は少なく出ます。</p>`;
    if(holdOnly)h+=`<p class="ask-note">開示書類の大株主の表に載っている会社だけに絞りました(外した会社 ${holdCut}社は、大株主の表がデータにありません)。</p>`;
    if(offOnly)h+=`<p class="ask-note">公式・開示で確かめた出資者がいる会社だけに絞りました(外した会社 ${offCut}社は、出資者がいても公式・開示では確かめられていません)。</p>`;
    return {html:h,ok:true,facts:FACTS.slice(0)};
  }

  /* 最近の動き: 本体の「毎日の更新記録(UPDATES)」から、その会社の分を新しい順に。日付・出典・確かさの印つき(記録にあるものだけ) */
  function recentHtml(A){
    try{if(typeof UPDATES==='undefined')return '';let L,pnote='';
      if(A.node.t==='p'){
        /* 人物: 同じ名前の別人が混ざらないよう、(1)図の中でその名前の人物が1人だけ (2)記事の文に氏名がそのまま入っている (3)その人の所属先の会社の記事、の3つがそろったものだけ */
        const nm=String(A.node.n||'');const en=String(A.node.en||'');
        if(G.nodes.filter(x=>x.t==='p'&&(x.n===nm||(en&&x.en===en))).length!==1)return '';
        const names=[nm].concat(en&&/\s/.test(en)?[en]:[]).filter(x=>x.length>=3);if(!names.length)return '';
        const codes=new Set();(A.node.r||[]).forEach(r=>{const c=G.nodes.find(x=>x.t==='c'&&x.n===r[0]);if(c&&c.code)codes.add(c.code)});
        if(!codes.size)return '';
        L=UPDATES.filter(u=>u.co&&u.co.some(c=>codes.has(c))&&names.some(x=>String(u.t).indexOf(x)>=0));
        /* ニュースの見出し(RELNEWS・GNEWS): 氏名(フルネーム)が見出しにそのまま入っているものだけ。姓だけの一致は使わない(キンバル・マスク、ジャック・アルトマンなど別人を混ぜないため)。つながりの少ない人は、所属先の会社名も見出しに入っているものだけ */
        const known=(A.node&&G.adj[G.nodes.indexOf(A.node)]||[]).length>=8;const cnames=(A.node.r||[]).map(r=>String(r[0])).filter(x=>x.length>=2);
        const full=names.concat(nm.indexOf('・')>0?[nm.replace(/・/g,'')]:[]);
        const sur=[nm.indexOf('・')>0?nm.split('・').pop():'',/\s/.test(en)?en.split(/\s+/).pop():''].filter(x=>x.length>=3&&!(/^[A-Za-z]+$/.test(x)&&x.length<4));
        /* 同じ姓の別の人(キンバル・マスク、ジャック・アルトマンなど)の氏名が見出しにあれば使わない */
        const others=G.nodes.filter(x=>x.t==='p'&&x!==A.node&&sur.some(z=>String(x.n).slice(-z.length)===z||(x.en&&String(x.en).slice(-z.length)===z))).map(x=>[String(x.n),String(x.en||'')]).reduce((a,b)=>a.concat(b),[]).filter(x=>x.length>=3);
        const cn3=cnames.filter(c=>c.length>=3);
        const hit=t=>{const tl=t.toLowerCase();
          if(full.some(x=>t.indexOf(x)>=0||tl.indexOf(x.toLowerCase())>=0)&&(known||cnames.some(c=>t.indexOf(c)>=0)))return true;
          /* 姓だけ(「アルトマン氏」「Altman」など): 所属先の会社名も同じ見出しにあり、別の人の氏名がないときだけ */
          return others.length===0&&sur.some(z=>tl.indexOf(z.toLowerCase())>=0)&&cn3.some(c=>tl.indexOf(c.toLowerCase())>=0)}
        const NW=[];try{if(typeof RELNEWS!=='undefined')RELNEWS.forEach(x=>{if(x&&x.t&&hit(x.t))NW.push({d:x.d,t:x.t,src:[x.s||'ニュース',x.u],cf:'報道',news:1})})}catch(e){}
        try{if(typeof GNEWS!=='undefined')Object.keys(GNEWS).forEach(k=>(GNEWS[k]||[]).forEach(x=>{if(x&&x[1]&&hit(x[1]))NW.push({d:x[0],t:x[1],src:[x[3]||'ニュース',x[2]],cf:'報道',news:1})}))}catch(e){}
        /* 更新記録(公式・開示などの確かめ済み)を先に最大3件、残りをニュースの見出しで埋める */
        const byD=(a,b)=>String(b.d).localeCompare(String(a.d));L.sort(byD);L=L.slice(0,3);NW.sort(byD);
        const U=L.slice(),seenT=new Set(),seenU=new Set();U.forEach(u=>{seenT.add(String(u.t).slice(0,30));if(u.src&&u.src[1])seenU.add(u.src[1])});
        const NN=NW.filter(u=>{const k=String(u.t).slice(0,30);const uu=u.src&&u.src[1];if(seenT.has(k)||(uu&&seenU.has(uu)))return false;seenT.add(k);if(uu)seenU.add(uu);return true}).slice(0,5-U.length);
        L=U.concat(NN).sort(byD);
        pnote='氏名が入っている記事・見出しだけを出しています(姓だけの場合は、同じ姓の別の人が図にいなくて、所属先の会社名も同じ見出しにあるものだけ。別の人を混ぜないため)。見出しは報道ベースです。';
      }else{const code=A.node.code;if(!code)return '';
        L=UPDATES.filter(u=>u.co&&u.co.indexOf(code)>=0).sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,5)}
      if(!L.length)return '';
      FACTS.push({h:'最近の動き'});
      const cfOfU=u=>{const m={o:'公式',f:'開示',s:'本人',r:'報道',e:'推定'};if(u.cf)return u.cf;const t=u.src&&u.src[2];return t?(m[t]||t):''};
      return `<h4>最近の動き<span>${L.length}件</span></h4><p class="ask-note">${pnote?'本体の「毎日の更新記録」とニュースの見出しにあるものです(新しい順)。':'本体の「毎日の更新記録」にあるものです(新しい順)。'}${pnote}</p><ul>${L.map(u=>{const cf=cfOfU(u);FACTS.push({n:A.name,t:`${u.d}・${String(u.t).slice(0,60)}`});
        const sr=u.src&&u.src[1]?`<small class="ask-src">出典: <a href="${esc(u.src[1])}" target="_blank" rel="noopener">${esc(u.src[0]||'出典')}</a></small>`:'<small class="ask-src">出典の記録なし</small>';
        return `<li><small>${esc(u.d)}</small> ${cf?`<b class="ask-tag ask-hist">${esc(cf)}</b> `:'<b class="ask-tag ask-past">確かさの記録なし</b> '}${esc(u.t)}${sr}</li>`}).join('')}</ul>`}catch(e){return ''}}

  /* ---- 答えを作る(opt: AIが読み取った名前の並びと種類) ---- */
  /* 2026/12/30: 英字の名前が「姓 名」の順で聞かれたとき(例: Altman Sam)、図に「名 姓」の人がいれば入れ替えて探す(人の名前だけ。会社名は入れ替えない) */
  function swapEnOrder(q){try{const I=index();return String(q).replace(/\b([A-Za-z][A-Za-z.'-]{1,})\s+([A-Za-z][A-Za-z.'-]{1,})\b/g,(m,a,b)=>{const k1=nz(a+' '+b),k2=nz(b+' '+a);if(I.m.has(k1))return m;const hit=I.m.get(k2);return hit&&hit.some(i=>G.nodes[i].t==='p')?b+' '+a:m})}catch(e){return q}}
  function answer(q,opt){
    q=swapEnOrder(q);index();FACTS=[];BADGEINV=false;opt=opt||{};FLT=parseFilter(q);FLTSTAT=null;HIST=/推移|変化|時点ごと|いつから|過去と今|増減|経緯/.test(q);
    /* 「三菱UFJ銀行」の「銀行」のように、業種の言葉が会社名の一部のときは、業種の条件にしない(名前を優先) */
    let keepRaw=false;if(FLT.some(x=>x.t==='ind')){const raw=findEntities(q);const rm=x=>x.t==='ind'&&raw.some(e=>new RegExp(INDRE[x.v][0]+'|'+INDRE[x.v][1]).test(e.name+' '+(e.en||'')));if(FLT.some(rm)){FLT=FLT.filter(x=>!rm(x));keepRaw=true}}
    let ents=opt.ents||findEntities(!keepRaw&&FLT.length?stripFilterWords(q):q);let intent=opt.intent||intentOf(q);let fz='';
    if(ents.length===1&&!opt.ents&&!FLT.length){   /* 片方だけ見つかったとき、残りの言葉から略称(「ソフトバンク」など)をもう1つ探す */
      let rest=q.normalize('NFKC');[ents[0].name,ents[0].en,ents[0].key].filter(Boolean).forEach(x=>{rest=rest.split(x).join('　')});
      const f2=fuzzyEntities(rest).filter(e=>e.node!==ents[0].node);if(f2.length&&/と|&|・|vs|VS|の関係|のつながり|共通/.test(q)){ents=[ents[0],f2[0]].sort((a,b)=>q.indexOf(a.via||a.name)-q.indexOf(b.via||b.name));fz=`<p class="ask-note">「${esc(f2[0].via)}」は「${esc(f2[0].name)}」として探しました。違うときは正式な名前で聞いてください。</p>`}}
    if(!ents.length&&!opt.ents){const f=fuzzyEntities(parseFilter(q).length?stripFilterWords(q):q);if(f.length){ents=f;fz=`<p class="ask-note">${f.map(e=>`「${esc(e.via)}」は「${esc(e.name)}」として探しました`).join('、')}。違うときは正式な名前で聞いてください。</p>`}}
    if(!ents.length&&!opt.ents&&FLT.length&&/出資|投資|株主/.test(q)&&!/大株主の表|株主の表で|株主表で|割合が大きい順|割合の大きい順/.test(q))return namelessAnswer(q,intent);
    if(!ents.length&&!opt.ents&&/足した履歴|最近足した内容|何を足した|更新履歴/.test(q)){FACTS.push({h:'最近足した内容'});return {html:`<p class="ask-who"><b>最近足した内容(新しい順)</b></p><ul>${RECENT.map(r=>`<li>${esc(r.d)} ${esc(r.ja)}${r.n?`(会社${r.n}社${r.s?`・出典${r.s}件`:''})`:''}</li>`).join('')}</ul><p class="ask-note">足した内容の記録は、足すたびに先頭に増えます(消しません)。</p>`,ok:true,facts:FACTS.slice(0)}}
    if(!ents.length&&!opt.ents&&!FLT.length&&/資金調達|調達した|出資した|出資の新着/.test(q)&&/最近|直近|新しい|新着|今/.test(q))return listAnswer(q+' 直近の調達が新しい順');
    if(!ents.length&&!opt.ents&&FLT.length&&/一覧|リスト|どんな|どこ|どれ|教えて|ある\?|ありますか|知りたい|企業は|会社は/.test(q.normalize('NFKC')))return listAnswer(q);
    if(!ents.length&&!opt.ents&&FLT.length&&q.length<=22)return listAnswer(q);
    /* 2026/12/30: 名前なしの「最近の移籍・引き抜き」は、調査の新着(FINDLINKS)の人の動きを日付の新しい順に出す。日付は説明の「、2026-07-31」の形のものだけ */
    if((!ents.length||(ents.length===1&&ents[0].node.t!=='p'))&&!opt.ents&&!FLT.length&&/移籍|引き抜き|転職|入社|退社|就任|退任/.test(q)&&/最近|直近|新しい|新着|今週|今月/.test(q)&&typeof FINDLINKS!=='undefined'){
      /* 会社が指定されたとき(「OpenAIから」「Anthropicへ」)は、その会社が出身側・移籍先側に書いてある動きだけ。向きは「から・出身・辞め」=出身側、「へ・に移・入社・加わ」=移籍先側 */
      const cn=ents.length?[ents[0].name,ents[0].en].filter(Boolean).map(x=>String(x).toLowerCase()):[];const hasC=x=>cn.length&&cn.some(c=>x&&String(x).toLowerCase().indexOf(c)>=0);
      const dir=/から|出身|辞め|去|離れ/.test(q)?'fr':/へ|に移|入社|加わ|参加|採用|行っ/.test(q)?'to':'';
      const L=FINDLINKS.filter(x=>x.k==='move'&&x.p&&x.p[0]).filter(x=>!cn.length||(dir==='fr'?hasC(x.fr):dir==='to'?hasC(x.to):(hasC(x.fr)||hasC(x.to)))).map(x=>({x,d:((String(x.d||'').match(/(\d{4}-\d{2}-\d{2})/g)||[]).slice(-1)[0]||'')})).filter(o=>o.d).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,12);
      if(L.length){FACTS.push({h:'最近の人の動き'});L.forEach(o=>FACTS.push({n:o.x.p[0],t:o.d}));
        return {html:`<p class="ask-who"><b>${cn.length?esc(ents[0].name)+(dir==='fr'?'からの':dir==='to'?'への':'に関する'):''}最近の人の動き(調査の新着、日付が新しい順)</b></p><p class="ask-note">調査タスクが集めた候補のうち、日付が説明に書いてあるものだけを新しい順に出しています。日付は説明に書いてある日で、先の発効日のものも含みます。確かさの印と出典つきです。</p><ul>${L.map(o=>{const x=o.x,sr=(x.s||[])[0];return `<li><small>${esc(o.d)}</small> <b>${esc(x.p[0])}</b>${x.fr?`(${esc(x.fr)} → ${esc(x.to||'')})`:` → ${esc(x.to||'')}`} ${esc(x.r||'')} ${typeof cfBadge==='function'&&x.c?cfBadge(x.c):''}${sr?`<small class="ask-src">出典: <a href="${esc(sr[1])}" target="_blank" rel="noopener">${esc(sr[0])}</a></small>`:''}</li>`}).join('')}</ul>`,ok:true,facts:FACTS.slice(0)}}
    }
    /* 人の移籍の流れ: 人の名前+「移籍・経歴・どこ」の質問は、調査の新着(FINDLINKS)にある、その人の動きを日付の古い順に最初に並べる(日付が説明に書いてあるものだけ。そのあとにいつもの答え) */
    if(ents.length===1&&!opt.ents&&ents[0].node.t==='p'&&/移籍|経歴|流れ|どこ(?:に|へ|で)|転職|キャリア|辞め/.test(q)&&typeof FINDLINKS!=='undefined'){
      const nm=[ents[0].name,ents[0].en].filter(Boolean).map(x=>String(x).toLowerCase());
      const T=FINDLINKS.filter(x=>x.k==='move'&&x.p&&nm.some(n=>String(x.p[0]||'').toLowerCase()===n||String(x.p[1]||'').toLowerCase()===n)).map(x=>({x,d:((String(x.d||'').match(/(\d{4}-\d{2}-\d{2})/g)||[]).slice(-1)[0]||'')})).filter(o=>o.d).sort((a,b)=>a.d.localeCompare(b.d));
      if(T.length){FACTS.push({h:'移籍の流れ'});T.forEach(o=>FACTS.push({n:o.x.p[0],t:o.d}));
        fz+=`<h4>移籍の流れ(日付の古い順)<span>${T.length}件</span></h4><p class="ask-note">調査の新着のうち、日付が説明に書いてあるものだけを並べています。日付のないものは、下の一覧にあります。</p><ul>${T.map(o=>{const x=o.x,sr=(x.s||[])[0];return `<li><small>${esc(o.d)}</small> ${x.fr?esc(x.fr)+' → ':'→ '}<b>${esc(x.to||'')}</b> ${esc(x.r||'')} ${typeof cfBadge==='function'&&x.c?cfBadge(x.c):''}${sr?`<small class="ask-src">出典: <a href="${esc(sr[1])}" target="_blank" rel="noopener">${esc(sr[0])}</a></small>`:''}</li>`}).join('')}</ul>`}
    }
    if(!ents.length){const nr=nearNames(q);return {html:`<p>質問の中に、相関図にある会社・人の名前が見つかりませんでした。名前(例:OpenAI、イーロン・マスク、NVIDIA)を入れて聞いてみてください。</p>`+(nr.length?`<p class="ask-note">近い名前の候補:</p><div class="ask-ex">${nr.map(x=>`<button type="button" data-q="${esc(x+'について教えて')}">${esc(x)}</button>`).join('')}</div>`:'')+exHtml(),ok:false,noent:true,facts:[]}}
    /* 「Googleの利益」は決算を出しているAlphabetとして探す */
    if(ents.length===1&&/売上|利益|決算|増収|減収|増益|減益|赤字|黒字|業績/.test(q)&&/google|グーグル/i.test(q)&&!(typeof EARN!=='undefined'&&EARN[ents[0].node.code])){const al=findEntities('Alphabet');if(al.length){ents=[al[0]];fz=`<p class="ask-note">決算を出しているのは親会社の「Alphabet」なので、Alphabetとして探しました。</p>`}}
    /* 2026/12/30: 売上・利益・決算の質問は、会社の決算資料を読んで足してある「売上・利益の増減と理由」(data/earnings.js の EARN)をそのまま出す。理由が書いていないものは「説明なし」のまま。AIは文章を作らない */
    if(ents.length===1&&/売上|利益|決算|増収|減収|増益|減益|赤字|黒字|業績/.test(q)&&typeof EARN!=='undefined'&&ents[0].node.code&&EARN[ents[0].node.code]){
      const E=EARN[ents[0].node.code],A0=ents[0];
      const hd=e=>`<p class="ask-who"><b>${esc(e.name)}</b>${e.en?` <small>${esc(e.en)}</small>`:''} <small>(${kindOf(e.node)}・つながり${edgesOf(e).length}本)</small></p>`;
      const cfT=c=>typeof cfBadge==='function'?cfBadge({o:'公式',f:'開示',r:'報道',s:'本人'}[c]||c):'';
      FACTS.push({h:'決算'});E.rows.forEach(r=>FACTS.push({n:r[0],t:E.p}));
      let rows=E.rows.filter(r=>!/^【月次】/.test(r[0])||/月次|月/.test(q));
      /* 絞り込み: 「減った項目だけ」「増えた項目だけ」「利益だけ」「売上だけ」(足りない行を作らない・元の行は変えない) */
      let enote='';const n0=rows.length;
      if(/減っ|減少|下がっ|マイナス|悪化|減益|減収/.test(q)&&/だけ|のみ|項目|どれ/.test(q))rows=rows.filter(r=>/^[−\-▲△]/.test(String(r[3]||'').trim()));
      else if(/増え|増加|上がっ|プラス|増益|増収/.test(q)&&/だけ|のみ|項目|どれ/.test(q))rows=rows.filter(r=>/^[+＋]/.test(String(r[3]||'').trim()));
      if(/利益だけ|利益のみ|利益の/.test(q)&&!/売上/.test(q))rows=rows.filter(r=>/利益|損益/.test(r[0]));
      else if(/売上だけ|売上のみ/.test(q))rows=rows.filter(r=>/売上|収益/.test(r[0]));
      if(rows.length!==n0)enote=`<p class="ask-note">質問の条件で絞っています(${n0}行のうち${rows.length}行)。${/減っ|減少|下がっ|マイナス|悪化|減益|減収|増え|増加|上がっ|プラス|増益|増収/.test(q)?'増減の欄が「+」「−」で始まる行だけを数えています。':''}</p>`;
      if(!rows.length)return {html:fz+hd(A0)+`<p>条件に当てはまる行は、この会社の決算(${esc(E.p)})にはありませんでした。絞らずに聞くと全部の行を出します。</p>`,ok:true,facts:FACTS.slice(0)};
      return {html:fz+hd(A0)+`<h4>売上・利益の増減と理由<span>${esc(E.p)}</span></h4><p class="ask-note">会社の決算資料に書いてある数字と理由です。会社が理由を書いていないものは「説明なし」と出しています(推測では書きません)。</p>${enote}<ul>${rows.slice(0,14).map(r=>`<li><b>${esc(r[0])}</b> ${esc(r[1])}${r[2]?`(前年 ${esc(r[2])})`:''} ${esc(r[3]||'')}<br><small>${esc(r[4]||'')}</small></li>`).join('')}</ul>${rows.length>14?`<p class="ask-note">ほか${rows.length-14}行あります(会社の概要に全部あります)。</p>`:''}<p class="ask-src">出典: ${(E.src||[]).map(x=>`<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a> ${cfT(x[2])}`).join(' ・ ')}</p>`,ok:true,facts:FACTS.slice(0)};
    }
    /* 決算を出していない会社でも、公式発表の「売上ペース(年換算)」があれば、決算の売上とは別物と断って出す(data/runrate.js) */
    if(ents.length===1&&/売上|収益|業績|run.?rate|ランレート|年換算/i.test(q)&&typeof RUNRATE!=='undefined'&&ents[0].node.code&&RUNRATE[ents[0].node.code]&&!(typeof EARN!=='undefined'&&EARN[ents[0].node.code])){
      const R=RUNRATE[ents[0].node.code],A0=ents[0];FACTS.push({h:'売上ペース'});R.rows.forEach(r=>FACTS.push({n:r[0],t:r[3]}));
      const hd=e=>`<p class="ask-who"><b>${esc(e.name)}</b>${e.en?` <small>${esc(e.en)}</small>`:''} <small>(${kindOf(e.node)}・つながり${edgesOf(e).length}本)</small></p>`;
      return {html:fz+hd(A0)+`<h4>売上ペース(公式発表・決算ではありません)<span>${R.rows.length}件</span></h4><p class="ask-note">会社が公式発表で出した「年換算の売上ペース」です。決算の売上・利益ではありません。決算の増減と理由は、この会社にはまだ載っていません。</p><ul>${R.rows.map(r=>`<li><b>${esc(r[0])}</b> ${esc(r[1])} ${esc(r[2])}・${esc(r[3])}発表<br><small>${esc(r[4])}</small></li>`).join('')}</ul><p class="ask-src">出典: ${(R.src||[]).map(x=>`<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a>`).join(' ・ ')} <b class="ask-tag">公式</b></p>`,ok:true,facts:FACTS.slice(0)};
    }
    if(ents.length===1&&/売上|利益|決算|増収|減収|増益|減益|赤字|黒字|業績/.test(q)&&ents[0].node.t==='c'&&!(typeof EARN!=='undefined'&&EARN[ents[0].node.code])&&!/出資|株主|投資/.test(q))fz+=`<p class="ask-note">「${esc(ents[0].name)}」の売上・利益の増減と理由は、相関図にまだ載っていません(決算が公開されていない会社や、まだ決算資料を読めていない会社です)。つながりの情報を出します。</p>`;
    if(intent==='holding')intent=ents[0].node.t==='p'?'out_invest':'in_invest';
    const wantIn=intent==='in_invest',wantOut=intent==='out_invest',wantMove=intent==='move',wantMem=intent==='member',wantDeal=intent==='deal',wantFight=intent==='conflict';
    const A=ents[0],B=ents[1];
    const head=e=>`<p class="ask-who"><b>${esc(e.name)}</b>${e.en?` <small>${esc(e.en)}</small>`:''} <small>(${kindOf(e.node)}・つながり${edgesOf(e).length}本)</small></p>`;
    let h=fz;
    /* 2026/12/30: 公式の開示で上場廃止が確かめられた会社には、答えの先頭に一言(点も線も消さない)。会社名と証券コードの両方が公式の一覧と合ったものだけ足す */
    const DELISTED=NOTE_DL=[[/^(ラクスル|raksul)$/i,'4384','2026','5/29',{ja:'ラクスル(証券コード4384)は2026年5月29日に東京証券取引所プライム市場で上場廃止になりました(ラクスル公式IR)。',en:'Raksul (securities code 4384) was delisted from the Tokyo Stock Exchange Prime Market on 29 May 2026 (Raksul official IR).',zh:'Raksul(证券代码4384)已于2026年5月29日从东京证券交易所Prime市场退市(Raksul官方IR)。',ko:'라쿠스루(증권코드 4384)는 2026년 5월 29일 도쿄증권거래소 프라임시장에서 상장폐지되었습니다(라쿠스루 공식 IR). ',es:'Raksul (código 4384) fue excluida de la cotización del segmento Prime de la Bolsa de Tokio el 29 de mayo de 2026 (IR oficial de Raksul).',fr:'Raksul (code 4384) a été retirée de la cote du marché Prime de la Bourse de Tokyo le 29 mai 2026 (IR officiel de Raksul).',de:'Raksul (Wertpapierkennnummer 4384) wurde am 29. Mai 2026 vom Prime-Markt der Tokioter Börse dekotiert (offizielle IR von Raksul).'}],[/^slack$/i,'CIK1764925','2021','7/21',{ja:'Slack(Slack Technologies、SECのCIK 1764925)は、2021年7月21日にニューヨーク証券取引所の上場廃止の届け出(Form 25-NSE)と、買収の完了を含む臨時報告書(8-K、項目2.01)が出され、2021年8月2日に登録の廃止(Form 15-12B)が出ています(SECの提出書類)。',en:'Slack (Slack Technologies, SEC CIK 1764925) has SEC filings of a delisting notice from the New York Stock Exchange (Form 25-NSE) and a Form 8-K including completion of an acquisition (Item 2.01) on 21 July 2021, and a deregistration (Form 15-12B) on 2 August 2021 (SEC filings).',zh:'Slack(Slack Technologies,SEC的CIK 1764925)在SEC的记录中,2021年7月21日提交了纽约证券交易所的退市通知(Form 25-NSE)和包含收购完成的8-K(第2.01项),2021年8月2日提交了注销登记(Form 15-12B)(SEC提交文件)。',ko:'슬랙(Slack Technologies, SEC CIK 1764925)은 SEC 제출 서류에 2021년 7월 21일 뉴욕증권거래소 상장폐지 신고(Form 25-NSE)와 인수 완료를 포함한 8-K(항목 2.01), 2021년 8월 2일 등록 폐지(Form 15-12B)가 있습니다(SEC 제출 서류).',es:'Slack (Slack Technologies, CIK 1764925 de la SEC) presentó el 21 de julio de 2021 un aviso de exclusión de la Bolsa de Nueva York (Form 25-NSE) y un 8-K que incluye la finalización de una adquisición (punto 2.01), y el 2 de agosto de 2021 la baja del registro (Form 15-12B) (documentos de la SEC).',fr:'Slack (Slack Technologies, CIK 1764925 de la SEC) a déposé le 21 juillet 2021 un avis de retrait de cote du NYSE (Form 25-NSE) et un 8-K incluant la finalisation d\'une acquisition (point 2.01), puis le 2 août 2021 une radiation de l\'enregistrement (Form 15-12B) (documents de la SEC).',de:'Slack (Slack Technologies, SEC-CIK 1764925) hat laut SEC-Unterlagen am 21. Juli 2021 eine Delisting-Meldung der New Yorker Börse (Form 25-NSE) und einen 8-K mit Abschluss einer Übernahme (Punkt 2.01) sowie am 2. August 2021 die Löschung der Registrierung (Form 15-12B) eingereicht (SEC-Unterlagen).'}],[/^(東芝|toshiba)$/i,'6502','2023','12/20',{ja:'東芝(証券コード6502)は2023年12月20日に東京証券取引所プライム市場・名古屋証券取引所プレミア市場で上場廃止になりました(日本取引所グループの発表・東芝公式IR)。',en:'Toshiba (securities code 6502) was delisted from the Tokyo Stock Exchange Prime Market and the Nagoya Stock Exchange Premier Market on 20 December 2023 (Japan Exchange Group announcement, Toshiba official IR).',zh:'东芝(证券代码6502)已于2023年12月20日从东京证券交易所Prime市场及名古屋证券交易所Premier市场退市(日本交易所集团公告、东芝官方IR)。',ko:'도시바(증권코드 6502)는 2023년 12월 20일 도쿄증권거래소 프라임시장과 나고야증권거래소 프리미어시장에서 상장폐지되었습니다(일본거래소그룹 발표, 도시바 공식 IR).',es:'Toshiba (código 6502) fue excluida de la cotización del segmento Prime de la Bolsa de Tokio y del Premier de la Bolsa de Nagoya el 20 de diciembre de 2023 (anuncio del Japan Exchange Group, IR oficial de Toshiba).',fr:'Toshiba (code 6502) a été retirée de la cote du marché Prime de la Bourse de Tokyo et du Premier de la Bourse de Nagoya le 20 décembre 2023 (annonce du Japan Exchange Group, IR officiel de Toshiba).',de:'Toshiba (Wertpapierkennnummer 6502) wurde am 20. Dezember 2023 vom Prime-Markt der Tokioter Börse und vom Premier-Markt der Nagoya-Börse dekotiert (Mitteilung der Japan Exchange Group, offizielle IR von Toshiba).'}]];
    const DLS=NOTE_DLS={ja:'株主・出資の表は、上場していた時点のものを含みます。',en:' Shareholder and investment tables include records from the time it was listed.',zh:'股东・出资表包含上市期间的记录。',ko:' 주주・출자 표에는 상장 당시의 기록이 포함됩니다.',es:' Las tablas de accionistas e inversiones incluyen registros de cuando cotizaba.',fr:' Les tableaux d\'actionnaires et d\'investissements incluent des données de l\'époque où elle était cotée.',de:' Die Tabellen zu Aktionären und Beteiligungen enthalten Angaben aus der Börsenzeit.'};
    const DLH=NOTE_DLH={ja:'【上場廃止】',en:'[Delisted] ',zh:'【已退市】',ko:'【상장폐지】',es:'[Excluida de bolsa] ',fr:'[Retirée de la cote] ',de:'[Dekotiert] '};
    if(A&&A.name){const nm=String(A.name).normalize('NFKC').trim();const dl=DELISTED.find(x=>x[0].test(nm));if(dl)h+=`<p class="ask-note">${DLH.ja}${dl[4].ja}${DLS.ja}</p>`}
    /* 「ソフトバンク」「ソフトバンク株式会社」はソフトバンクグループとして探す。通信会社の方は別の点なので、どちらの答えか分かるように一言足す */
    if(/ソフトバンク/.test(q.normalize('NFKC'))&&!/グループ|通信|softbank group/i.test(q.normalize('NFKC'))&&/ソフトバンクグループ/.test(A.name||'')&&!B){const SBN=NOTE_SB={ja:'これは親会社の「ソフトバンクグループ」の答えです。通信会社の「ソフトバンク株式会社」の答えは、「ソフトバンク株式会社(通信)」と聞くと出ます。',en:'This is the answer for the parent company "SoftBank Group". For the telecom company "SoftBank Corp.", ask "ソフトバンク株式会社(通信)".',zh:'这是母公司“软银集团(SoftBank Group)”的答案。通信公司“软银公司(SoftBank Corp.)”的答案,请用“ソフトバンク株式会社(通信)”提问。',ko:'이것은 모회사 “소프트뱅크 그룹”의 답입니다. 통신회사 “소프트뱅크 주식회사”의 답은 “ソフトバンク株式会社(通信)”로 물어보세요.',es:'Esta es la respuesta de la matriz «SoftBank Group». Para la empresa de telecomunicaciones «SoftBank Corp.», pregunte por «ソフトバンク株式会社(通信)».',fr:'Voici la réponse pour la maison mère « SoftBank Group ». Pour l\'opérateur « SoftBank Corp. », demandez « ソフトバンク株式会社(通信) ».',de:'Dies ist die Antwort für die Muttergesellschaft „SoftBank Group“. Für den Telekomkonzern „SoftBank Corp.“ fragen Sie nach „ソフトバンク株式会社(通信)“.'};h+=`<p class="ask-note">${SBN.ja}</p>`}
    /* 2つの名前: 直接の線と共通の相手 */
    if(B){
      const sa=idset(A),sb=idset(B);
      const direct=edgesOf(A).filter(e=>(sb.has(e.a)||sb.has(e.b))&&!e.rv);
      h+=`<p class="ask-who"><b>${esc(A.name)}</b> と <b>${esc(B.name)}</b> のつながり</p>`;
      h+=direct.length?`<ul>${direct.map(e=>{FACTS.push({n:typeof cmSentence==='function'?cmSentence(e):'',t:'直接の線'});return `<li>${typeof cmSentence==='function'?esc(cmSentence(e)):''}${isPast(e)?' <b class="ask-tag ask-past">過去</b>':''}${e.y?` <small>${esc(String(e.y).slice(0,4))}年〜</small>`:''}${e.d||e.ed?`<small class="ask-memo">${esc(e.d||e.ed)}</small>`:''}${srcHtml(e)}</li>`}).join('')}</ul>`:`<p>2つのあいだの直接の線は、データに載っていません。</p>`;
      /* 一方が他方の大株主として載っているとき */
      const hb=holdingsBy(A).filter(x=>entKeys(B).has(nz(x.c.name))).concat(holdingsBy(B).filter(x=>entKeys(A).has(nz(x.c.name))));
      if(hb.length)h+=`<h4>大株主の表<span>${hb.length}件</span></h4>${holdRows(hb,'by')}`;
      /* 2026/12/30: 2社の大株主の表に同じ株主(名前が同じ。信託口などの名義は除く)がいれば、共通の大株主として並べる。表に会社が増えれば自動で対象になる */
      try{const HA=holdersOf(A),HB=holdersOf(B),nmk=r=>nz(r.holder);const mapB=new Map();HB.forEach(x=>{[nz(x.r.holder),x.r.en?nz(x.r.en):''].filter(Boolean).forEach(k=>{if(!mapB.has(k))mapB.set(k,x)})});
        const seen=new Set(),sh=[];HA.forEach(x=>{if(REV_NOM.test(String(x.r.holder)))return;const y=mapB.get(nz(x.r.holder))||(x.r.en&&mapB.get(nz(x.r.en)));if(!y||seen.has(nmk(x.r)))return;seen.add(nmk(x.r));sh.push([x,y])});
        if(sh.length){FACTS.push({h:'共通の大株主(開示書類の大株主の表)'});h+=`<h4>共通の大株主<span>${sh.length}件</span></h4><ul>${sh.slice(0,15).map(([x,y])=>{FACTS.push({n:x.r.holder,t:'共通の大株主'});const tx=segText(x.r),ty=segText(y.r);return `<li><span class="ask-nm">${esc(x.r.holder)}</span><br><small>${esc(A.name)}: ${esc(tx.t)}</small><br><small>${esc(B.name)}: ${esc(ty.t)}</small></li>`}).join('')}</ul><p class="ask-note">開示書類の大株主の表に、2社とも同じ名前で載っている株主です(信託口・カストディなどの名義は除いています)。</p>`}
      }catch(e){console.error(e)}
      if(intent==='move'&&A.node.code&&B.node.code&&typeof frBetween==='function'){
        try{const mv=frBetween(A.node.code,A.name,B.node.code,B.name);
          [[mv.ab,A.name,B.name],[mv.ba,B.name,A.name]].forEach(([L,x,y])=>{
            h+=`<h4>${esc(x)} → ${esc(y)} へ移った人<span>${L.length}件</span></h4>`;
            if(!L.length){h+=`<p class="ask-note">データに載っていません。</p>`;return}
            FACTS.push({h:`${x}→${y}へ移った人`});
            h+=`<ul>${L.slice(0,25).map(m=>{FACTS.push({n:m.p,t:String(m.y||'')});const cf=typeof cfBadge==='function'&&m.cf?cfBadge({o:'公式',f:'開示',s:'本人',r:'報道',e:'推定'}[m.cf]||m.cf):'';
              return `<li><span class="ask-nm">${esc(m.p)}</span> <small>${m.y?esc(m.y)+'年':'時点の記載なし'}${m.en?'・'+esc(m.en):''}</small>${srcHtml({src:m.src})}${cf?`<small>${cf}</small>`:''}</li>`}).join('')}</ul>`});
          h+=`<p class="ask-more">${toolLink('「人材の流れ」で2社のあいだを見る','flow')}</p>`}catch(e){console.error(e)}}
      const na=new Map(),nb=new Map();
      edgesOf(A).forEach(e=>{const j=other(e,sa);if(!sa.has(j)&&!sb.has(j))na.set(j,e)});
      edgesOf(B).forEach(e=>{const j=other(e,sb);if(!sa.has(j)&&!sb.has(j))nb.set(j,e)});
      const com=[...na.keys()].filter(j=>nb.has(j)).sort((x,y)=>G.adj[y].length-G.adj[x].length).slice(0,12);
      if(com.length){FACTS.push({h:'共通の相手'});h+=`<h4>共通の相手<span>${com.length}件</span></h4><ul>${com.map(j=>{FACTS.push({n:G.nodes[j].n,t:'共通の相手'});return `<li><span class="ask-nm">${link(j)}</span><small class="ask-memo">${esc(typeof cmSentence==='function'?cmSentence(na.get(j)):'')}<br>${esc(typeof cmSentence==='function'?cmSentence(nb.get(j)):'')}</small></li>`}).join('')}</ul>`}
      h+=`<p class="ask-more">${toolLink('「2社の共通のつながり」で詳しく見る','common')}</p>`;
      return {html:h,ok:true,facts:FACTS.slice(0)};
    }
    const set=idset(A),all=edgesOf(A),person=A.node.t==='p'||A.node.t==='i';
    h+=head(A);
    if(wantOut||wantIn){
      /* 出資: 本人・会社を分ける。向きは出資する側→される側。並びは「今の持ち分(公式・開示で確かめたもの) → 今も持っているかは未確認 → 過去」 */
      const outL=all.filter(e=>(isInv(e)||e.k==='owns')&&set.has(e.a)),inL=all.filter(e=>isInv(e)&&set.has(e.b));
      const sureCf=c=>c==='公式'||c==='開示'||c==='o'||c==='f';
      const edgeCf=e=>{let best='';const rk={'公式':5,'o':5,'開示':4,'f':4,'本人':3,'s':3,'報道':2,'r':2,'推定':1,'e':1};(e.src||[]).forEach(k=>{try{if(typeof DS!=='undefined'&&DS[k]){const c=dsCf(k);if((rk[c]||0)>(rk[best]||0))best=c}}catch(x){}});return best};
      const holdCf=r=>edgeCf({src:r.src});
      const clsE=e=>isPast(e)?'C':(sureCf(edgeCf(e))?'A':'B');
      const clsH=r=>{const S=segsOf(r);if(S.length&&S.every(x=>x.k==='過去'))return 'C';return sureCf(holdCf(r))?'A':'B'};
      const staged=(edges,holds,eset,hmode,who)=>{
        const hn=new Set(holds.map(x=>nz(hmode==='by'?x.c.name:x.r.holder)));
        let E=edges.filter(e=>!hn.has(nz(G.nodes[other(e,eset)].n)));
        if(FLT.length){E=fltApply(E.map(e=>({e,name:G.nodes[other(e,eset)].n,node:G.nodes[other(e,eset)]}))).map(x=>x.e);holds=fltApply(holds.map(x=>({x,name:hmode==='by'?x.c.name:x.r.holder,node:null}))).map(y=>y.x)}
        const T={A:[],B:[],C:[]};
        E.forEach(e=>T[clsE(e)].push({e}));holds.forEach(x=>T[clsH(x.r)].push({h:x}));
        const titles={A:`${who?'本人の':''}今の持ち分(公式・開示で確かめたもの)`,B:`${who?'本人が':''}今も持っているかは未確認`,C:`${who?'本人の':''}過去(買収・売却などで終わったとみられるもの)`};
        const notes={A:'公式発表・開示書類(SECの大量保有報告書、株主の表など)で確かめた持ち分です。時点は各行にあります。',B:'出典が報道だけ、または出典がない線です。過去にあったことは分かっても、今も持っているかは確かめられていません。',C:'説明に、買収・売却・過去の持ち分などの記載があるものです。今は持っていないとみられます。'};
        let o='';
        ['A','B','C'].forEach(k=>{const L=T[k];if(!L.length)return;
          FACTS.push({h:titles[k]});
          const li=L.slice(0,25).map(x=>x.e?row(x.e,eset):holdLi(x.h,hmode)).join('');
          o+=`<h4>${esc(titles[k])}<span>${L.length}件</span></h4><p class="ask-note">${notes[k]}</p><ul>${li}</ul>${L.length>25?`<p class="ask-note">ほか${L.length-25}件(「出資の一覧」で全部見られます)</p>`:''}`});
        return {html:o,n:E.length+holds.length};
      };
      let any=false,none=true;
      if(wantOut){
        const hb=holdingsBy(A);
        const ownOnly=person&&/個人(で|として|の|が)|本人(だけ|のみ|自身|個人)|会社(の出資)?(は|を)?(除|含めず|抜き)/.test(q);   /* 「個人として」「本人だけ」: 本人の出資だけ */
        const coOnly=person&&/(会社|法人)(として|の出資)?(だけ|のみ)|会社(の方|側)/.test(q)&&!ownOnly;   /* 「会社の出資だけ」: 経営する会社の出資だけ */
        const st=staged(outL,hb,set,'by',person);
        if(!coOnly){h+=st.html;if(st.n)none=false}
        else h+=`<p class="ask-note">「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。</p>`;
        if(ownOnly)h+=`<p class="ask-note">「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。</p>`;
        if(person&&!ownOnly){
          /* 本人が創業・経営している会社の出資(本人の出資ではない) */
          const cos=new Map();
          all.forEach(e=>{if((e.k==='member'||e.k==='link')&&/CEO|創業|会長|社長|共同創業/.test(e.l||'')||(e.k==='link'&&/創業者/.test(e.l||''))){const j=other(e,set);const n=G.nodes[j];if(n&&n.t!=='p'&&n.code)cos.set(j,e)}});
          cos.forEach((e,j)=>{let o=G.adj[j].map(([k,ei])=>G.edges[ei]).filter(x=>isInv(x)&&x.a===j);if(FLT.length)o=fltApply(o.map(x=>({x,name:G.nodes[x.b].n,node:G.nodes[x.b]}))).map(y=>y.x);if(!o.length)return;any=true;
            h+=section(`${G.nodes[j].n} の出資(本人ではなく会社の出資)`,o,new Set([j]),`${esc(A.name)}の関わる会社(線の説明: ${esc(e.l||'在籍')})です。本人の出資とは分けています。`,true)});
        }
        if(none&&!any)h+=FLT.length?`<p>条件に当てはまると確かめられた出資先は、データにありません。印がない会社は、当てはまるかどうか分かりません(上の「印がない会社を見る」)。</p>`:`<p>${esc(A.name)}が出資している先は、データに載っていません。</p>`;
      }
      if(wantIn){
        const st=staged(inL,holdersOf(A),set,'of','');
        h+=st.html;
        if(!st.n)h+=FLT.length?`<p>条件に当てはまると確かめられた出資者は、データにありません。印がない会社は、当てはまるかどうか分かりません(上の「印がない会社を見る」)。</p>`:`<p>${esc(A.name)}への出資者は、データに載っていません。</p>`;
      }
      {const sus=all.filter(e=>isInvRaw(e)&&e.rv&&(wantOut?set.has(e.a):set.has(e.b)));
       if(sus.length){FACTS.push({h:'向きが逆の可能性があるため除いた行'});
        h+=`<h4>向きが逆の可能性があるため除いた行<span>${sus.length}件</span></h4><p class="ask-note">出典がなく、向きが逆(相手が出資者・株主の側)かもしれない線です。答えの一覧には入れていません。元のデータは消していません。</p><ul>${sus.map(e=>{const nm=G.nodes[wantOut?e.b:e.a].n;FACTS.push({n:nm,t:'除いた行・'+REV_WHY[e.rv]});return `<li><span class="ask-nm">${esc(nm)}</span> <small>${esc(REV_WHY[e.rv])}</small></li>`}).join('')}</ul>`}}
      if(FLT.length)h=h.replace(/(<p class="ask-who">.*?<\/p>)/,'$1'+fltNote().replace(/\$/g,'$$$$'));
      const un=FLT_UNSUP(q);if(un)h+=`<p class="ask-note">「${esc(un)}」のような業種の印は、全社分のデータがないので、条件には使っていません(上の一覧は業種で絞っていません)。</p>`;
      if(!FLT.length)h+=recentHtml(A);
      h+=`<p class="ask-more">${toolLink('「出資の一覧」で全部見る','invest:'+A.name)} ${A.node.code?toolLink('相関図を開く','co:'+A.node.code):''}</p>`;
      return {html:h,ok:true,facts:FACTS.slice(0)};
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
    h+=recentHtml(A);
    h+=`<p class="ask-more">${A.node.code?toolLink('相関図を開く','co:'+A.node.code):''}</p>`;
    return {html:h,ok:true,facts:FACTS.slice(0),summary:intent==='summary'};
  }

  /* ---- AI(kigyo-ask)。使えないとき・断られたときは null を返し、検索だけの答えに戻る ---- */
  let aiToday=0;
  async function callAI(mode,q,facts){
    if(!useAI())return null;
    try{const d=new Date().toISOString().slice(0,10),k='askai:'+d;let n=+(localStorage.getItem(k)||0);if(n>=30)return null;localStorage.setItem(k,String(n+1))}catch(e){}
    if(++aiToday>40)return null;
    const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);
    try{const r=await fetch(ASK_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode,q:q.slice(0,200),facts:facts||''}),signal:ac.signal});
      if(!r.ok)return null;const j=await r.json();return j&&j.ok&&j.text?String(j.text):null}catch(e){return null}finally{clearTimeout(tm)}
  }
  const INTENTS=['out_invest','in_invest','move','member','deal','conflict','pair','summary'];
  /* AIが読み取った名前は、質問に書いてある表記か、データにある名前で、質問に含まれるものだけ採る(AIが作った名前は捨てる) */
  async function aiParse(q){
    const t=await callAI('parse',q);if(!t)return null;
    let j;try{const m=t.match(/\{[\s\S]*\}/);j=JSON.parse(m?m[0]:t)}catch(e){return null}
    if(!j||!Array.isArray(j.names))return null;
    const I=index(),nq=nz(q),ents=[];
    j.names.slice(0,3).forEach(n=>{const k=nz(n);if(!k||k.length<2||nq.indexOf(k)<0)return;
      let key=k;if(!I.m.has(key)){const al=Object.keys(ALIAS).find(a=>nz(a)===k);if(al)key=nz(ALIAS[al])}
      let ids=(I.m.get(key)||[]).slice();
      if(!ids.length&&key.length>=3){const pk=I.keys.filter(x=>x.indexOf(key)===0);if(pk.length){ids=[];pk.forEach(x=>(I.m.get(x)||[]).forEach(i=>ids.push(i)));key=pk[pk.length-1]}}   /* 「ソフトバンク」→「ソフトバンクグループ」のように、名前の前半だけのとき */
      if(!ids.length)return;
      if(ents.some(e=>e.key===key))return;
      ids.sort((a,b)=>G.adj[b].length-G.adj[a].length);
      ents.push({key,ids,name:G.nodes[ids[0]].n,en:G.nodes[ids[0]].en,node:G.nodes[ids[0]]})});
    if(!ents.length)return null;
    return {ents,intent:INTENTS.indexOf(j.intent)>=0?j.intent:'summary'};
  }
  window.__askTest={IND,CWORDS,cfRatio,trAsk,answer,aiParse,findEntities,index,intentOf,attrOf,attrs,
    /* 向きの確認(試験用): 除いた線の数、除かずに残った「名義が出資先」「VCとの逆向きの組」の数 */
    revCheck:()=>{index();const inv=G.edges.filter(e=>isInvRaw(e)),key={};inv.forEach(e=>{key[e.a+'>'+e.b]=1});const hs=e=>!!(e.src&&e.src.length);
      const keep=inv.filter(e=>!e.rv&&!hs(e));
      return {rv:inv.filter(e=>e.rv).length,nomLeft:keep.filter(e=>REV_NOM.test(G.nodes[e.b].n)).map(e=>G.nodes[e.a].n+'→'+G.nodes[e.b].n),
        mutLeft:keep.filter(e=>key[e.b+'>'+e.a]&&(REV_VC.test(G.nodes[e.a].n)!==REV_VC.test(G.nodes[e.b].n))&&REV_VC.test(G.nodes[e.a].n)===false).map(e=>G.nodes[e.a].n+'→'+G.nodes[e.b].n)}}};

  const EXEN=['Which companies does Elon Musk invest in?','Who are the shareholders of OpenAI?','Which companies invest in Anthropic?','Where does NVIDIA invest?','Sam Altman connections','Who moved from OpenAI to Anthropic?'];
  const LG=()=>String(window.LANG||'ja');
  let NOTE_DL=null,NOTE_DLH=null,NOTE_SB=null,NOTE_DLS=null;
  /* 答えの終わりに出す、時点の説明(2026/12/29追加): サイトの更新日(LAST_CHECK)と、各行の「時点」(その出資・数字が確かめられた日)は別のもの */
  /* 答えの行のうち、公式・開示で確かめたものの割合(2026/12/29追加)。出た行の確かさの印を数えるだけ(足し算の説明つき) */
  function cfRatio(html){try{const d=document.createElement('div');d.innerHTML=html||'';const li=[...d.querySelectorAll('li')].filter(x=>x.querySelector('.ask-nm'));if(!li.length)return '';
    const off=li.filter(x=>x.querySelector('i.cf-o,i.cf-f')).length,rep=li.filter(x=>x.querySelector('i.cf-r,i.cf-s,i.cf-e')).length;
    return `<p class="ask-note ask-ratio">この答えの${li.length}行のうち、公式・開示で確かめたものは${off}行(${Math.round(off*100/li.length)}%)、報道・本人・推定は${rep}行、印がない行は${li.length-off-rep}行です。</p>`}catch(e){return ''}}
  function asofNote(html){const d=typeof LAST_CHECK!=='undefined'?LAST_CHECK:'';return `${cfRatio(html)}<p class="ask-note ask-asof">データの時点: 相関図の記録は${d}時点(サイトの最終確認日)です。各行の「時点」は、その出資・数字が確かめられた日で、サイトの更新日とは別です。</p>${latestChk(html)}${recentNote()}`}
  /* 2026/12/30: この答えの行のうち、出典で確かめた日が一番新しいものを一言で出す(行に「(日付、出典で確認」と書いてあるものだけ) */
  /* 2026/12/30: 直近で足した内容を一言で出す(手で足すだけ。古いものは消さず、新しい1件を先頭に足す) */
  const RECENT=[{d:'2026/12/30',n:7,s:21,ja:'日本のAI・ロボット企業(Mujin・TURING・Telexistence・Flyle・JAPAN AI・Black AIなど)の出資と役員',tr:{en:'investments and executives of Japanese AI and robotics companies (Mujin, TURING, Telexistence, Flyle, JAPAN AI, Black AI and others)',zh:'日本AI与机器人企业(Mujin、TURING、Telexistence、Flyle、JAPAN AI、Black AI等)的出资与高管',ko:'일본 AI·로봇 기업(Mujin, TURING, Telexistence, Flyle, JAPAN AI, Black AI 등)의 출자와 임원',es:'inversiones y directivos de empresas japonesas de IA y robótica (Mujin, TURING, Telexistence, Flyle, JAPAN AI, Black AI y otras)',fr:'investissements et dirigeants d\'entreprises japonaises d\'IA et de robotique (Mujin, TURING, Telexistence, Flyle, JAPAN AI, Black AI, etc.)',de:'Beteiligungen und Führungskräfte japanischer KI- und Robotikfirmen (Mujin, TURING, Telexistence, Flyle, JAPAN AI, Black AI u. a.)'}},{d:'2026/12/29',n:20,ja:'日本のAI企業(ABEJA・エクサウィザーズ・ELYZA・LayerX・RevComm・ストックマーク・カラクリなど)の図と出資・役員'}];
  const RECT={ja:r=>`最近足した内容: ${r.d} ${r.ja}${r.n?`(会社${r.n}社${r.s?`・出典${r.s}件`:''})`:''}。`,en:r=>`Recently added: ${r.d} ${r.tr.en}${r.n?` (${r.n} companies${r.s?`, ${r.s} sources`:''})`:''}.`,zh:r=>`最近新增:${r.d} ${r.tr.zh}${r.n?`(${r.n}家公司${r.s?`,出处${r.s}条`:''})`:''}。`,ko:r=>`최근 추가: ${r.d} ${r.tr.ko}${r.n?` (${r.n}개 회사${r.s?`, 출처 ${r.s}건`:''})`:''}.`,es:r=>`Añadido recientemente: ${r.d} ${r.tr.es}${r.n?` (${r.n} empresas${r.s?`, ${r.s} fuentes`:''})`:''}.`,fr:r=>`Ajouté récemment : ${r.d} ${r.tr.fr}${r.n?` (${r.n} entreprises${r.s?`, ${r.s} sources`:''})`:''}.`,de:r=>`Kürzlich ergänzt: ${r.d} ${r.tr.de}${r.n?` (${r.n} Firmen${r.s?`, ${r.s} Quellen`:''})`:''}.`};
  function recentNote(){const r=RECENT[0];return r?`<p class="ask-note ask-recent">${RECT.ja(r)}</p>`:''}
  function latestChk(html){const ds=[...String(html).matchAll(/(\d{4}\/\d{2}\/\d{2})、出典で確認/g)].map(m=>m[1]).sort();if(!ds.length)return '';
    return `<p class="ask-note ask-asof2">この答えの行で、出典を確かめた日が一番新しいのは${ds[ds.length-1]}です(${ds.length}行)。</p>`}
  const LCT={en:(d,n)=>`In this answer, the most recent date a source was checked is ${d} (${n} rows).`,zh:(d,n)=>`本回答中最近一次核对出处的日期是${d}(共${n}行)。`,ko:(d,n)=>`이 답에서 출처를 확인한 가장 최근 날짜는 ${d}입니다(${n}행).`,es:(d,n)=>`En esta respuesta, la fecha más reciente en que se verificó una fuente es ${d} (${n} filas).`,fr:(d,n)=>`Dans cette réponse, la date de vérification de source la plus récente est le ${d} (${n} lignes).`,de:(d,n)=>`In dieser Antwort ist ${d} das jüngste Datum, an dem eine Quelle geprüft wurde (${n} Zeilen).`};
  /* 上場廃止・ソフトバンクの一言・確認日の一言を、表示の言語に直す(試験は日本語のまま) */
  function noteTr(k){const lg=LG();if(lg==='ja')return null;
    let m=/^この答えの行で、出典を確かめた日が一番新しいのは(\d{4}\/\d{2}\/\d{2})です\((\d+)行\)。$/.exec(k);if(m&&LCT[lg])return LCT[lg](m[1],m[2]);
    {const r=RECENT[0];if(r&&k===RECT.ja(r)&&RECT[lg])return RECT[lg](r)}
    if(NOTE_SB&&k===NOTE_SB.ja&&NOTE_SB[lg])return NOTE_SB[lg];
    if(NOTE_DL&&k.startsWith(NOTE_DLH.ja)){const body=k.slice(NOTE_DLH.ja.length);const d=NOTE_DL.find(x=>x[4].ja+NOTE_DLS.ja===body);if(d&&d[4][lg])return NOTE_DLH[lg]+d[4][lg]+NOTE_DLS[lg]}
    return null}
  /* 2026/12/30: 名前が見つからなかったとき、質問と3文字以上の同じ並びがある点の名前を、つながりの多い順に3つまで出す(推測で答えず、候補を出すだけ) */
  const NEAR_STOP=/について|教えて|ください|ですか|でしょうか|株主|出資|投資|会社|企業|どこ|だれ|誰|とは|って|何|どんな|いくつ|いつ|つながり|関係|してる|している|いる|ある|です|ます/g;
  /* 2026/12/30: 表記ゆれ(ィ/イ・ェ/エ・ヴ/ブ・長音・ハイフン・全角半角・大文字小文字)をそろえて比べる */
  const nzv=x=>nz(x).replace(/[ーｰ‐‑–—−]/g,'').replace(/ィ/g,'イ').replace(/ェ/g,'エ').replace(/ヴ/g,'ブ').replace(/ゥ/g,'ウ').replace(/ォ/g,'オ').replace(/ャ/g,'ヤ').replace(/ュ/g,'ユ').replace(/ョ/g,'ヨ');
  function nearNames(q){try{const t=nzv(String(q).replace(NEAR_STOP,' ')).replace(/[?？!！。、]/g,'');if(t.length<3)return[];
    const parts=String(q).replace(NEAR_STOP,' ').split(/[\s?？!！。、,]+/).map(nzv).filter(x=>x.length>=3);if(!parts.length)return[];
    const sc=[];G.nodes.forEach((n,i)=>{if(n.t==='i')return;const nm=nzv(n.n);if(nm.length<3)return;let best=0;
      parts.forEach(pt=>{for(let L=Math.min(pt.length,nm.length);L>=3&&L>best;L--){let hit=false;for(let a=0;a+L<=pt.length&&!hit;a++){if(nm.indexOf(pt.substr(a,L))>=0)hit=true}if(hit){best=L;break}}});
      if(best>=3)sc.push([best,(G.adj[i]||[]).length,n.n])});
    sc.sort((x,y)=>y[0]-x[0]||y[1]-x[1]);const out=[],seen=new Set();sc.forEach(x=>{if(out.length<3&&!seen.has(nz(x[2]))){seen.add(nz(x[2]));out.push(x[2])}});return out}catch(e){return[]}}
  function exHtml(){return `<p class="ask-note">例:</p><div class="ask-ex">${(LG()==='ja'?EX:EXEN).map(x=>`<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}


  /* ---- 画面を日本語以外にしたときの、固定の文言(質問欄の中だけ。人名・社名・出典・データの説明文は原文のまま) ---- */
  const AEN={'💬 質問する':'💬 Ask','質問する':'Ask','相関図に質問する':'Ask the map','閉じる':'Close','聞く':'Ask','質問欄':'Question box','質問':'Question','例:':'e.g.',
   '相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':"Answers come only from the map's data. If something is not in the data, it says so (no guessing from AI memory).",
   '事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'Facts come from the map data. AI only reads the question and never writes the answer. “Past” marks lines described as past / sold, etc.',
   '例: イーロン・マスクが投資している企業':'e.g. Who invests in OpenAI?',
   '今の持ち分(公式・開示で確かめたもの)':'Current holdings (confirmed by official sources / filings)','本人の今の持ち分(公式・開示で確かめたもの)':"The person's current holdings (confirmed by official sources / filings)",
   '公式発表・開示書類(SECの大量保有報告書、株主の表など)で確かめた持ち分です。時点は各行にあります。':'Holdings confirmed by official announcements and filings (SEC large-holder reports, shareholder tables, etc.). The date is on each row.',
   '今も持っているかは未確認':'Not confirmed whether still held','本人が今も持っているかは未確認':'Not confirmed whether the person still holds',
   '出典が報道だけ、または出典がない線です。過去にあったことは分かっても、今も持っているかは確かめられていません。':'Press-only or unsourced lines. A past holding may be known, but whether it is still held is not confirmed.',
   '過去(買収・売却などで終わったとみられるもの)':'Past (appear to have ended by acquisition, sale, etc.)','本人の過去(買収・売却などで終わったとみられるもの)':"The person's past holdings (appear to have ended)",
   '説明に、買収・売却・過去の持ち分などの記載があるものです。今は持っていないとみられます。':'The description mentions an acquisition, sale or past holding. Probably not held now.',
'「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"You asked for company investments only, so the person's own investments are left out (ask again to see them).",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"You asked for the person's own investments only, so investments by companies they run are left out (ask for 'company investments only' to see them).",   '最近の動き':'Recent activity','本体の「毎日の更新記録」にあるものです(新しい順)。':"From the site's daily update log (newest first).",
   '本体の「毎日の更新記録」とニュースの見出しにあるものです(新しい順)。氏名が入っている記事・見出しだけを出しています(姓だけの場合は、同じ姓の別の人が図にいなくて、所属先の会社名も同じ見出しにあるものだけ。別の人を混ぜないため)。見出しは報道ベースです。':"From the site's daily update log and news headlines (newest first). Only items that contain the person's name (surname-only matches are used only when no other person with that surname is on the map and the person's company is in the same headline, so different people are not mixed up). Headlines are press-based.",
   '時点の記載なし':'No date','(出典に年の記載なし)':'(source gives no year)','向きが逆の可能性があるため除いた行':'Rows left out because the direction may be reversed','出典がなく、向きが逆(相手が出資者・株主の側)かもしれない線です。答えの一覧には入れていません。元のデータは消していません。':'These lines have no source and may point the wrong way (the other party may be the investor or shareholder). They are left out of the list above. The original data is not deleted.','相手は株主名簿の名義(信託口・カストディなど)で、出資先ではなく株主側の記載の可能性があります':'The other party is a shareholder-register nominee (trust or custody account), so this may be on the shareholder side, not an investee','逆の向きに出典つきの線があり、この向きには出典がありません':'A sourced line exists in the opposite direction; this direction has no source','逆の向きの線もあり、相手が出資者(VC)の側とみられます':'A line also exists in the opposite direction; the other party looks like the investor (VC)','相手が出資者(VC)の側とみられ、この向きには出典がありません':'The other party looks like the investor (VC) and this direction has no source','(出典を確かめ中)':'(source being checked)','出典の記録なし':'No source on record','確かさの記録なし':'No confidence mark on record','出典:':'Source:','時点の記載':'Dated in text',
   '保有・買収':'Held / acquired','保有数(割合ではない)':'Shares held (not a percentage)','出資':'Investment','買収':'Acquisition','在籍':'Members','移籍':'Moves','つながり':'Links','対立':'Conflict','取引':'Deals','取引・提携':'Deals & partnerships','出身':'Origin','共通の相手':'Common counterparties','近い名前の候補:':'Did you mean:','共通の大株主':'Common major shareholders','開示書類の大株主の表に、2社とも同じ名前で載っている株主です(信託口・カストディなどの名義は除いています)。':'Shareholders listed under the same name in both companies\' major-shareholder tables (filings). Trust-account and custody names are excluded.','と':'and','のつながり':' — links',
   '日付':'Date','株数':'Shares','割合':'Share','種類':'Type','記載なし':'n/a','今':'Now','時点':'As of','過去':'Past','今の持ち分':'Current holding','過去の持ち分の記載1件':'1 past holding noted','本人':'Self','公式':'Official','開示':'Filing','報道':'Press',
   '「出資の一覧」で全部見る':'See all in “Investments”','相関図を開く':'Open the map','「2社の共通のつながり」で詳しく見る':'See details in “Common ground of two companies”',
   '印がない会社を見る':'Show companies without marks','条件に当てはまる会社への出資者':'Investors in companies matching the condition','条件に当てはまる会社の出資先':'Investments by companies matching the condition','(データにある国・業種の印で絞っています)':'(filtered by the country / industry marks in the data)',
   '印がない会社を勝手に外したり当てはめたりはしていません。国・業種の印は、ユニコーン・YC・日本の上場企業など一部の一覧と、公式ページ・開示で本社を確かめた会社(hq.js)にだけあります。':'Companies without marks are neither dropped nor matched by guess. Country / industry marks exist only for some lists (unicorns, YC, Japanese listed companies) and companies whose headquarters were confirmed from official pages or filings.',
   '国・業種の印がある会社だけを対象にしています。印がない会社は、上の数のとおり含まれていません(推測で当てはめていません)。':'Only companies with country / industry marks are covered. Companies without marks are not included, as counted above (nothing is guessed).',
   '出資先:':'Invests in:','出資元:':'Invested by:','うまく答えられませんでした。名前を変えて聞いてみてください。':'Could not answer. Try a different name.','AIで質問を読み取っています…':'AI is reading the question…'};
  const ARX=[[/^この答えの(\d+)行のうち、公式・開示で確かめたものは(\d+)行\((\d+)%\)、報道・本人・推定は(\d+)行、印がない行は(\d+)行です。$/,m=>'Of the '+m[1]+' rows in this answer, '+m[2]+' ('+m[3]+'%) are confirmed by official sources or filings, '+m[4]+' rest on news reports, the person’s own statements or estimates, and '+m[5]+' carry no mark.'],[/^データの時点: 相関図の記録は(.*)時点\(サイトの最終確認日\)です。各行の「時点」は、その出資・数字が確かめられた日で、サイトの更新日とは別です。$/,m=>'Data as of: the map’s records are as of '+m[1]+' (the site’s last check). The “as of” on each row is the date that holding or figure was confirmed, which is separate from the site update date.'],[/^(\d+)件$/,m=>m[1]+' items'],[/^(\d{4})年〜$/,m=>m[1]+'–'],[/^\((会社|人|団体・会社)・つながり(\d+)本\)$/,m=>'('+({'会社':'company','人':'person','団体・会社':'organization'})[m[1]]+' · '+m[2]+' links)'],[/^ほか(\d+)件.*$/,m=>m[1]+' more (see all in “Investments”)'],
   [/^「(.+)」は「(.+)」として探しました。違うときは正式な名前で聞いてください。$/,m=>'Searched “'+m[1]+'” as “'+m[2]+'”. If wrong, ask with the official name.'],[/^質問の中に、相関図にある会社・人の名前が見つかりませんでした。.*$/,()=>'No company or person from the map was found in the question. Include a name (e.g. OpenAI, Elon Musk, NVIDIA).'],
   [/^(.+) の出資(本人ではなく会社の出資)$/,m=>m[1]+' — company investments (not the person’s own)'],[/^(.+) と (.+) のつながり$/,m=>m[1]+' and '+m[2]+' — links'],[/^2つのあいだの直接の線は、データに載っていません。$/,()=>'No direct line between the two is in the data.'],
   [/^(.+)が出資している先は、データに載っていません。$/,m=>m[1]+' has no investments in the data.'],[/^(.+) → (.+) へ移った人$/,m=>'Moved from '+m[1]+' to '+m[2]],[/^(\d{4})年・(.+)$/,m=>m[1]+' · '+m[2]]];

  /* 中国語・韓国語の固定の文言(質問欄の中だけ。ここに無い文言は英語で出す。人名・社名・出典・データの説明文は原文のまま。2026/12/29追加) */
  const ATR={
   zh:{'💬 質問する':'💬 提问','質問する':'提问','相関図に質問する':'向关系图提问','閉じる':'关闭','聞く':'提问','質問欄':'提问栏','質問':'问题','例:':'例:',
    '相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':'只根据关系图的数据回答。数据里没有的内容会回答“未收录”(不会用AI的记忆来补充)。',
    '事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'事实来自关系图的数据。AI只负责理解问题,不撰写答案。“过去”表示说明中为已结束、已出售等的连线。',
    '例: イーロン・マスクが投資している企業':'例如:谁投资了OpenAI?',
    '今の持ち分(公式・開示で確かめたもの)':'目前持股(经官方发布/披露文件确认)','本人の今の持ち分(公式・開示で確かめたもの)':'本人目前持股(经官方发布/披露文件确认)',
    '今も持っているかは未確認':'是否仍持有未确认','本人が今も持っているかは未確認':'本人是否仍持有未确认',
    '過去(買収・売却などで終わったとみられるもの)':'过去(似已因收购、出售等结束)','本人の過去(買収・売却などで終わったとみられるもの)':'本人过去(似已结束)',
'「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"您问的是“仅公司的投资”,因此省略了本人的投资(再次提问即可查看)。",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"您问的是“仅本人”,因此省略了本人经营的公司的投资(提问“仅公司的投资”即可查看)。",    '最近の動き':'近期动态','時点の記載なし':'无时点记载','出典の記録なし':'无来源记录','確かさの記録なし':'无可信度标记','出典:':'来源:','時点の記載':'文中的时点',
    '保有・買収':'持有/收购','保有数(割合ではない)':'持股数(不是比例)','出資':'投资','買収':'收购','在籍':'成员','移籍':'人员流动','つながり':'关联','対立':'对立','取引':'交易','取引・提携':'交易与合作','出身':'出身','共通の相手':'共同对象','近い名前の候補:':'相近的名称:','共通の大株主':'共同大股东','開示書類の大株主の表に、2社とも同じ名前で載っている株主です(信託口・カストディなどの名義は除いています)。':'在两家公司披露文件的大股东表中以同一名称出现的股东(已排除信托账户、托管名义)。',
    '日付':'日期','株数':'股数','割合':'比例','種類':'类型','記載なし':'无记载','今':'现在','時点':'时点','過去':'过去','今の持ち分':'目前持股','本人':'本人','公式':'官方','開示':'披露','報道':'报道',
    '出資先:':'投资对象:','出資元:':'投资方:','うまく答えられませんでした。名前を変えて聞いてみてください。':'未能回答。请换个名称再问。','AIで質問を読み取っています…':'AI正在理解问题…',
    '「出資の一覧」で全部見る':'在“投资一览”中查看全部','相関図を開く':'打开关系图'},
   ko:{'💬 質問する':'💬 질문','質問する':'질문','相関図に質問する':'상관도에 질문하기','閉じる':'닫기','聞く':'질문','質問欄':'질문창','質問':'질문','例:':'예:',
    '相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':'상관도의 데이터만으로 답합니다. 데이터에 없는 내용은 “실려 있지 않습니다”라고 답합니다(AI의 기억으로 채우지 않습니다).',
    '事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'사실은 상관도의 데이터에서 가져옵니다. AI는 질문을 읽기만 하고 답변 문장은 쓰지 않습니다. “과거”는 설명이 과거·매각 등인 선입니다.',
    '例: イーロン・マスクが投資している企業':'예: OpenAI에 투자한 곳은?',
    '今の持ち分(公式・開示で確かめたもの)':'현재 지분(공식 발표·공시로 확인)','本人の今の持ち分(公式・開示で確かめたもの)':'본인의 현재 지분(공식 발표·공시로 확인)',
    '今も持っているかは未確認':'현재도 보유 중인지 미확인','本人が今も持っているかは未確認':'본인이 현재도 보유 중인지 미확인',
    '過去(買収・売却などで終わったとみられるもの)':'과거(인수·매각 등으로 끝난 것으로 보임)','本人の過去(買収・売却などで終わったとみられるもの)':'본인의 과거(끝난 것으로 보임)',
'「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"'회사의 투자만'으로 물으셔서 본인의 투자는 생략했습니다(다시 물으면 볼 수 있습니다).",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"'본인만'으로 물으셔서 본인이 경영하는 회사의 투자는 생략했습니다('회사의 투자만'으로 물으면 볼 수 있습니다).",    '最近の動き':'최근 동향','時点の記載なし':'시점 기재 없음','出典の記録なし':'출처 기록 없음','確かさの記録なし':'신뢰도 표시 없음','出典:':'출처:','時点の記載':'본문의 시점',
    '保有・買収':'보유·인수','保有数(割合ではない)':'보유 주식 수(비율 아님)','出資':'투자','買収':'인수','在籍':'구성원','移籍':'이직','つながり':'연결','対立':'대립','取引':'거래','取引・提携':'거래·제휴','出身':'출신','共通の相手':'공통 상대','近い名前の候補:':'비슷한 이름:','共通の大株主':'공통 대주주','開示書類の大株主の表に、2社とも同じ名前で載っている株主です(信託口・カストディなどの名義は除いています)。':'두 회사의 공시 대주주 표에 같은 이름으로 실린 주주입니다(신탁계좌·수탁 명의는 제외).',
    '日付':'날짜','株数':'주식 수','割合':'비율','種類':'종류','記載なし':'기재 없음','今':'현재','時点':'시점','過去':'과거','今の持ち分':'현재 지분','本人':'본인','公式':'공식','開示':'공시','報道':'보도',
    '出資先:':'투자처:','出資元:':'투자자:','うまく答えられませんでした。名前を変えて聞いてみてください。':'답하지 못했습니다. 이름을 바꿔 다시 물어보세요.','AIで質問を読み取っています…':'AI가 질문을 읽고 있습니다…',
    '「出資の一覧」で全部見る':'“투자 목록”에서 전체 보기','相関図を開く':'상관도 열기'},
   es:{'💬 質問する':'💬 Preguntar','質問する':'Preguntar','相関図に質問する':'Pregunta al mapa','閉じる':'Cerrar','聞く':'Preguntar','質問欄':'Cuadro de preguntas','質問':'Pregunta','相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':'Responde solo con los datos del mapa. Lo que no está en los datos se indica como «no figura» (sin completar con memoria de IA).','事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'Los hechos salen de los datos del mapa. La IA solo interpreta la pregunta y no redacta la respuesta. «Pasado» marca líneas descritas como pasadas o vendidas.','例: イーロン・マスクが投資している企業':'p. ej. ¿Quién invierte en OpenAI?','今の持ち分(公式・開示で確かめたもの)':'Participación actual (confirmada con fuentes oficiales / documentos)','本人の今の持ち分(公式・開示で確かめたもの)':'Participación actual de la persona (confirmada con fuentes oficiales / documentos)','今も持っているかは未確認':'No confirmado si aún la mantiene','本人が今も持っているかは未確認':'No confirmado si la persona aún la mantiene','過去(買収・売却などで終わったとみられるもの)':'Pasado (parece haber terminado por compra, venta, etc.)','本人の過去(買収・売却などで終わったとみられるもの)':'Pasado de la persona (parece haber terminado)','「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"Preguntó solo por las inversiones de empresas, así que se omiten las inversiones personales (vuelva a preguntar para verlas).",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"Preguntó solo por las inversiones personales, así que se omiten las de las empresas que dirige (pregunte por «solo inversiones de empresas» para verlas).",'最近の動き':'Actividad reciente','時点の記載なし':'Sin fecha','出典の記録なし':'Sin fuente registrada','確かさの記録なし':'Sin marca de fiabilidad','出典:':'Fuente:','保有・買収':'Tenencia / adquisición','出資':'Inversión','保有数(割合ではない)':'Acciones en cartera (no es un porcentaje)','買収':'Adquisición','移籍':'Movimientos','つながり':'Vínculos','日付':'Fecha','株数':'Acciones','割合':'Porcentaje','今':'Ahora','時点':'Fecha de referencia','過去':'Pasado','今の持ち分':'Participación actual','本人':'Propio','公式':'Oficial','開示':'Documento','報道':'Prensa','出資先:':'Invierte en:','出資元:':'Invertido por:','うまく答えられませんでした。名前を変えて聞いてみてください。':'No se pudo responder. Prueba con otro nombre.','AIで質問を読み取っています…':'La IA está leyendo la pregunta…','「出資の一覧」で全部見る':'Ver todo en «Inversiones»','相関図を開く':'Abrir el mapa'},
   fr:{'💬 質問する':'💬 Demander','質問する':'Demander','相関図に質問する':'Interroger la carte','閉じる':'Fermer','聞く':'Demander','質問欄':'Zone de questions','質問':'Question','相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':'Répond uniquement à partir des données de la carte. Ce qui n’y figure pas est indiqué comme tel (sans compléter avec la mémoire d’une IA).','事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'Les faits viennent des données de la carte. L’IA ne fait que lire la question et n’écrit pas la réponse. « Passé » marque les liens décrits comme passés ou vendus.','例: イーロン・マスクが投資している企業':'p. ex. Qui investit dans OpenAI ?','今の持ち分(公式・開示で確かめたもの)':'Participation actuelle (confirmée par sources officielles / documents)','本人の今の持ち分(公式・開示で確かめたもの)':'Participation actuelle de la personne (confirmée par sources officielles / documents)','今も持っているかは未確認':'Non confirmé si toujours détenue','本人が今も持っているかは未確認':'Non confirmé si la personne la détient encore','過去(買収・売却などで終わったとみられるもの)':'Passé (semble terminé par rachat, vente, etc.)','本人の過去(買収・売却などで終わったとみられるもの)':'Passé de la personne (semble terminé)','「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"Vous avez demandé uniquement les investissements des sociétés ; les investissements personnels sont donc omis (reposez la question pour les voir).",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"Vous avez demandé uniquement les investissements personnels ; ceux des sociétés dirigées sont donc omis (demandez « investissements des sociétés uniquement » pour les voir).",'最近の動き':'Activité récente','時点の記載なし':'Sans date','出典の記録なし':'Aucune source enregistrée','確かさの記録なし':'Aucune marque de fiabilité','出典:':'Source :','保有・買収':'Détention / acquisition','出資':'Investissement','保有数(割合ではない)':'Nombre d’actions détenues (pas un pourcentage)','買収':'Acquisition','移籍':'Mouvements','つながり':'Liens','日付':'Date','株数':'Actions','割合':'Part','今':'Maintenant','時点':'À la date de','過去':'Passé','今の持ち分':'Participation actuelle','本人':'Personnel','公式':'Officiel','開示':'Document','報道':'Presse','出資先:':'Investit dans :','出資元:':'Investi par :','うまく答えられませんでした。名前を変えて聞いてみてください。':'Impossible de répondre. Essayez un autre nom.','AIで質問を読み取っています…':'L’IA lit la question…','「出資の一覧」で全部見る':'Tout voir dans « Investissements »','相関図を開く':'Ouvrir la carte'},
   de:{'💬 質問する':'💬 Fragen','質問する':'Fragen','相関図に質問する':'Die Karte fragen','閉じる':'Schließen','聞く':'Fragen','質問欄':'Fragefeld','質問':'Frage','相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。':'Antwortet nur aus den Daten der Karte. Was nicht in den Daten steht, wird als „nicht enthalten“ angegeben (keine Ergänzung aus dem KI-Gedächtnis).','事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。':'Die Fakten stammen aus den Daten der Karte. Die KI liest nur die Frage und schreibt keine Antwort. „Vergangen“ kennzeichnet Verbindungen, die als vergangen oder verkauft beschrieben sind.','例: イーロン・マスクが投資している企業':'z. B. Wer investiert in OpenAI?','今の持ち分(公式・開示で確かめたもの)':'Aktueller Anteil (durch offizielle Quellen / Unterlagen bestätigt)','本人の今の持ち分(公式・開示で確かめたもの)':'Aktueller Anteil der Person (durch offizielle Quellen / Unterlagen bestätigt)','今も持っているかは未確認':'Nicht bestätigt, ob noch gehalten','本人が今も持っているかは未確認':'Nicht bestätigt, ob die Person noch hält','過去(買収・売却などで終わったとみられるもの)':'Vergangen (scheint durch Kauf, Verkauf usw. beendet)','本人の過去(買収・売却などで終わったとみられるもの)':'Vergangenes der Person (scheint beendet)','「会社の出資だけ」と聞かれたので、本人の出資は省いています(聞き直すと本人の分も見られます)。':"Sie haben nur nach Investitionen von Unternehmen gefragt, daher fehlen die persönlichen Investitionen (erneut fragen, um sie zu sehen).",'「本人だけ」と聞かれたので、本人が経営する会社の出資は省いています(省いた分は「会社の出資だけ」と聞くと出ます)。':"Sie haben nur nach persönlichen Investitionen gefragt, daher fehlen die Investitionen der geleiteten Unternehmen (fragen Sie nach „nur Investitionen von Unternehmen“, um sie zu sehen).",'最近の動き':'Aktuelle Entwicklungen','時点の記載なし':'Ohne Datum','出典の記録なし':'Keine Quelle erfasst','確かさの記録なし':'Keine Verlässlichkeitsmarke','出典:':'Quelle:','保有・買収':'Besitz / Übernahme','出資':'Investition','保有数(割合ではない)':'Gehaltene Aktien (kein Prozentsatz)','買収':'Übernahme','移籍':'Wechsel','つながり':'Verbindungen','日付':'Datum','株数':'Aktien','割合':'Anteil','今':'Jetzt','時点':'Stand','過去':'Vergangen','今の持ち分':'Aktueller Anteil','本人':'Selbst','公式':'Offiziell','開示':'Unterlagen','報道':'Presse','出資先:':'Investiert in:','出資元:':'Investiert von:','うまく答えられませんでした。名前を変えて聞いてみてください。':'Konnte nicht antworten. Versuchen Sie einen anderen Namen.','AIで質問を読み取っています…':'Die KI liest die Frage…','「出資の一覧」で全部見る':'Alles unter „Investitionen“ ansehen','相関図を開く':'Karte öffnen'}};
  const ASOF={es:d=>'Fecha de los datos: los registros del mapa son de '+d+' (última comprobación del sitio). La «fecha» de cada fila es el día en que se confirmó esa inversión o cifra, distinto de la fecha de actualización del sitio.',fr:d=>'Date des données : les enregistrements de la carte datent du '+d+' (dernière vérification du site). La « date » de chaque ligne est le jour où cet investissement ou ce chiffre a été confirmé, distinct de la date de mise à jour du site.',de:d=>'Datenstand: Die Einträge der Karte stammen vom '+d+' (letzte Prüfung der Seite). Der „Stand“ in jeder Zeile ist der Tag, an dem diese Investition bzw. Zahl bestätigt wurde, getrennt vom Aktualisierungsdatum der Seite.',zh:d=>'数据时点:关系图的记录截至'+d+'(网站最后确认日)。各行的“时点”是该投资/数字被确认的日期,与网站更新日不同。',ko:d=>'데이터 시점: 상관도의 기록은 '+d+' 기준(사이트의 마지막 확인일)입니다. 각 행의 “시점”은 해당 투자·수치가 확인된 날로, 사이트 갱신일과는 별개입니다.'};
  function trAsk(root){
    if(LG()==='ja'||!root)return;
    const t1=v=>{const k=v.replace(/\s+/g,' ').trim();if(!k||!/[぀-ヿ㐀-鿿]/.test(k))return null;{const nt=noteTr(k);if(nt)return nt}const Z=ATR[LG()];if(Z&&Object.prototype.hasOwnProperty.call(Z,k))return Z[k];{const m0=/^データの時点: 相関図の記録は(.*)時点\(/.exec(k);if(m0&&ASOF[LG()])return ASOF[LG()](m0[1])}if(Object.prototype.hasOwnProperty.call(AEN,k))return AEN[k];for(const [re,f] of ARX){if(!f)continue;const m=re.exec(k);if(m)return f(m)}return null};
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const L=[];while(n=w.nextNode())L.push(n);
    L.forEach(n=>{const v=n.nodeValue;const r=t1(v);if(r!=null){const lead=(v.match(/^\s*/)||[''])[0],trail=(v.match(/\s*$/)||[''])[0];n.nodeValue=lead+r+trail}});
    root.querySelectorAll&&root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e=>['placeholder','aria-label','title'].forEach(a=>{const v=e.getAttribute(a);if(v){const r=t1(v);if(r!=null)e.setAttribute(a,r)}}));
    if(root.getAttribute)['placeholder','aria-label','title'].forEach(a=>{const v=root.getAttribute(a);if(v){const r=t1(v);if(r!=null)root.setAttribute(a,r)}})}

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
#ask-log small{color:var(--muted)}#ask-log small.ask-nodate{opacity:.75;text-decoration:underline dotted;text-underline-offset:2px}.ask-memo,.ask-src{display:block}.ask-src a,#ask-log li a{color:var(--invest)}
.ask-none{color:var(--muted);font-style:italic}.ask-note{margin:2px 0 6px;color:var(--muted);font-size:12px}
.ask-hist{border-color:var(--muted);color:var(--muted)}.ask-tag{display:inline-block;font-size:11px;padding:0 6px;border-radius:6px;margin-right:6px;border:1px solid var(--left);color:var(--left)}
.ask-ex{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.ask-ex button,.ask-lnk{font:inherit;font-size:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:8px;padding:4px 10px;cursor:pointer;text-align:left}
.ask-more{margin:10px 0 0}.ask-who{margin:4px 0}
#ask-form{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line)}
#ask-in{flex:1;min-width:0;font:inherit;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg)}
#ask-go{font:inherit;font-weight:700;border:2px solid var(--rule);background:var(--pop);color:var(--pop-ink);border-radius:8px;padding:6px 14px;cursor:pointer}
.ask-lead{margin:6px 0 10px;padding:8px 10px;border:1px solid var(--line);border-left:4px solid var(--pop);border-radius:8px;background:var(--bg)}.ask-lead small{display:block;color:var(--muted);font-size:11px}
.ask-flt{margin:6px 0 10px;padding:8px 10px;border:1px solid var(--line);border-left:4px solid var(--sun);border-radius:8px;background:var(--bg);font-size:12px}.ask-flt small{display:block;color:var(--muted)}.ask-flt summary{cursor:pointer;color:var(--invest)}
.ask-ht{border-collapse:collapse;font-size:12px;margin:4px 0;width:100%}.ask-ht th,.ask-ht td{border:1px solid var(--line,#8884);padding:2px 6px;text-align:left}
.ask-hl{margin:4px 0 0;padding-left:0;list-style:none;font-size:12px}.ask-hl li{padding:3px 0;border:0}
.ask-foot{font-size:11px;color:var(--muted);padding:0 12px 8px}`;
  function mount(){
    if(document.getElementById('ask-fab'))return;
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const fab=document.createElement('button');fab.id='ask-fab';fab.type='button';fab.textContent='💬 質問する';fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','ask-box');
    const box=document.createElement('section');box.id='ask-box';box.hidden=true;box.setAttribute('aria-label','質問欄');
    box.innerHTML=`<header><b>相関図に質問する</b><button type="button" id="ask-x" aria-label="閉じる">閉じる</button></header>
<div id="ask-log" aria-live="polite"><p>相関図のデータだけから答えます。載っていないことは「載っていません」と答えます(AIの記憶では補いません)。</p>${exHtml()}${recentNote()}</div>
<form id="ask-form"><input id="ask-in" type="text" placeholder="例: イーロン・マスクが投資している企業" autocomplete="off" aria-label="質問"><button id="ask-go" type="submit">聞く</button></form>
<div class="ask-foot">事実は相関図のデータから出しています。AIは質問の読み取りだけで、答えの文章は書きません。「過去」は説明が過去・売却などの線です。</div>`;
    document.body.appendChild(fab);document.body.appendChild(box);
    if(LG()!=='ja'){trAsk(fab);trAsk(box)}
    const log=box.querySelector('#ask-log'),inp=box.querySelector('#ask-in');
    /* 会社の相関図を開いているときは、その会社について聞くボタンを出す */
    function ctxName(){try{if(typeof MAINEL!=='undefined'&&!MAINEL.hidden&&typeof comp!=='undefined'&&COMPANIES[comp])return COMPANIES[comp].name}catch(e){}return ''}
    function ctxChips(){const old=log.querySelector('.ask-ctx');if(old)old.remove();const n=ctxName();if(!n)return;
      const d=document.createElement('div');d.className='ask-ctx';
      d.innerHTML=`<p class="ask-note">${LG()==='ja'?'いま開いている会社:':'Currently open company:'} <b>${esc(n)}</b></p><div class="ask-ex">${(LG()==='ja'?[n+'の株主は?',n+'が出資している先',n+'の取締役・経営陣',n+'の大株主の推移']:['Who are the shareholders of '+n+'?','Where does '+n+' invest?',n+' executives and board',n+' shareholders over time']).map(x=>`<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
      log.prepend(d);inp.placeholder=LG()==='ja'?'例: '+n+'の株主は?':'e.g. Who are the shareholders of '+n+'?'}
    const open=v=>{box.hidden=!v;fab.setAttribute('aria-expanded',String(v));if(v){ctxChips();setTimeout(()=>inp.focus(),0)}};
    fab.addEventListener('click',()=>open(box.hidden));
    box.querySelector('#ask-x').addEventListener('click',()=>{open(false);fab.focus()});
    document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!box.hidden){open(false);fab.focus()}});
    async function ask(q){q=q.trim();if(!q||busy)return;busy=true;
      const qd=document.createElement('div');qd.className='q';qd.textContent='Q. '+q;log.appendChild(qd);
      const ad=document.createElement('div');log.appendChild(ad);
      let res;
      try{res=answer(q)}catch(e){ad.innerHTML='<p>うまく答えられませんでした。名前を変えて聞いてみてください。</p>';console.error(e);busy=false;return}
      ad.innerHTML=res.html+(res.ok?asofNote(res.html):'');trAsk(ad);log.scrollTop=qd.offsetTop-log.offsetTop-4;inp.value='';
      /* 名前や種類が読み取れなかった・種類を言っていない質問は、AIに読み取りを頼んでもう一度検索する */
      if((res.noent||res.summary)&&q.length>=6&&useAI()){
        const st=document.createElement('p');st.className='ask-note';st.textContent='AIで質問を読み取っています…';ad.prepend(st);
        const p=await aiParse(q);st.remove();
        if(p&&(res.noent||p.intent!=='summary')){try{const r2=answer(q,p);ad.innerHTML=`<p class="ask-note">AIが質問を「${esc(p.ents.map(e=>e.name).join('・'))}」について読み取りました。答えの中身はデータの検索結果です。</p>`+r2.html+asofNote(r2.html);res=r2;trAsk(ad)}catch(e){console.error(e)}}
      }
      busy=false}
    box.querySelector('#ask-form').addEventListener('submit',ev=>{ev.preventDefault();ask(inp.value)});
    log.addEventListener('click',ev=>{
      const b=ev.target.closest('button[data-q]');if(b){ask(b.dataset.q);return}
      const l=ev.target.closest('button[data-fn]');if(l){const [f,arg]=[l.dataset.fn.split(':')[0],l.dataset.fn.split(':').slice(1).join(':')];open(false);
        try{if(f==='invest')showInvest(arg);else if(f==='common')showCommon();else if(f==='flow')showFlowRank();else if(f==='co')build(arg)}catch(e){console.error(e)};return}
      const a=ev.target.closest('a[data-co]');if(a){ev.preventDefault();open(false);try{build(a.dataset.co)}catch(e){console.error(e)}}});
    window.askAI=q=>{open(true);if(q)ask(q)};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
