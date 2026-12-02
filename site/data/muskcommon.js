/* ===== マスク関連会社の共通点(メニュー「マスク関連の共通点」、2026/11/29追加) =====
   SpaceXの取締役と、Tesla・Neuralink・The Boring Company・xAI・PayPalのつながりを、人 × 会社の図と表で見る画面。
   データ(MC_*)と画面(showMuskCommon)が同じファイル。足すだけ・既存の行は消さない。
   出典は SpaceXの目論見書424B4(SEC、2026/6/12)と8-K 2通。2026/11/29に原文を開いて確かめたものだけ。
   出典で確かめられていないこと(例: Neuralink・Boringのほかの取締役)は、画面の「わからないこと」に書き、線は引かない。
   1件の線 = {p:人のキー, c:会社のキー, t:'now'現在|'past'過去, role:役割, term:期間, src:出典キー} */
const MC_SRC={
 k424:['SpaceX 目論見書 424B4(SEC、2026/6/12)','https://www.sec.gov/Archives/edgar/data/1181412/000162828026042639/spaceexplorationtechnologi.htm'],
 k8kb:['SpaceX 8-K(SEC、2026/6/17提出、ボタの取締役選任)','https://www.sec.gov/Archives/edgar/data/1181412/000162828026043865/spaceexplorationtechnologi.htm'],
 k8kh:['SpaceX 8-K(SEC、2026/11/6提出、ハリソンの辞任)','https://www.sec.gov/Archives/edgar/data/1181412/000162828026071689/spcx-20261104.htm']
};
/* 会社(右の列)。SpaceXは全員の共通の土台なので線は引かず、表の「SpaceXでの役」で見せる */
const MC_COS=[
 {k:'tesla',n:'Tesla',d:'マスクがCEO'},
 {k:'neuralink',n:'Neuralink',d:'脳とコンピューターをつなぐ会社'},
 {k:'boring',n:'The Boring Company',d:'トンネル・インフラの会社'},
 {k:'xai',n:'xAI',d:'2026年2月にSpaceXが買収'},
 {k:'paypal',n:'PayPal',d:'2002年にeBayが買収'}
];
/* 人(左の列)。SpaceXでの役は目論見書・8-Kのとおり */
const MC_PPL=[
 {k:'ehrenpreis',n:'アイラ・エーレンプレイス',en:'Ira Ehrenpreis',sp:'取締役(2026年2月〜)',inv:'DBL Partners 創業者'},
 {k:'jurvetson',n:'スティーブ・ジャーベットソン',en:'Steve Jurvetson',sp:'取締役(2009年3月〜)',inv:'Future Ventures 共同創業者'},
 {k:'gracias',n:'アントニオ・グラシアス',en:'Antonio J. Gracias',sp:'取締役(2010年10月〜)',inv:'Valor Management 創業者・CEO兼CIO'},
 {k:'musk',n:'イーロン・マスク',en:'Elon Musk',sp:'CEO・会長・CTO(2002年5月〜)',inv:''},
 {k:'nosek',n:'ルーク・ノセク',en:'Luke Nosek',sp:'取締役(2008年7月〜)',inv:'Gigafund 共同創業者・Founders Fund 共同創業者'},
 {k:'botha',n:'ロエロフ・ボタ',en:'Roelof Botha',sp:'取締役(2026年6月16日〜)',inv:'Sequoia Capital(2003年〜)'}
];
const MC_EDGES=[
 {p:'ehrenpreis',c:'tesla',t:'now',role:'取締役',term:'現職',src:'k424'},
 {p:'jurvetson',c:'tesla',t:'past',role:'取締役',term:'2009〜2020年',src:'k424'},
 {p:'gracias',c:'tesla',t:'past',role:'取締役(筆頭社外取締役を8年)',term:'2007〜2021年',src:'k424'},
 {p:'gracias',c:'neuralink',t:'now',role:'取締役',term:'2026年5月〜',src:'k424'},
 {p:'gracias',c:'boring',t:'now',role:'取締役',term:'2026年5月〜',src:'k424'},
 {p:'musk',c:'tesla',t:'now',role:'CEO(取締役も)',term:'2008年10月〜',src:'k424'},
 {p:'musk',c:'neuralink',t:'now',role:'創業者の一人・CEO',term:'現職',src:'k424'},
 {p:'musk',c:'boring',t:'now',role:'創業者の一人・CEO',term:'現職',src:'k424'},
 {p:'musk',c:'xai',t:'past',role:'CEO・取締役(合併前のXはCTO・取締役)',term:'2023年3月〜2026年2月',src:'k424'},
 {p:'musk',c:'paypal',t:'past',role:'共同創業者',term:'〜2002年',src:'k424'},
 {p:'nosek',c:'paypal',t:'past',role:'共同創業者(事業開発・マーケティング・戦略のVP)',term:'1998年11月〜2002年2月',src:'k424'},
 {p:'botha',c:'paypal',t:'past',role:'CFOなど',term:'2000〜2003年',src:'k8kb'}
];
/* 見つかった共通点。数字は上のMC_EDGESと目論見書から数えたもの */
const MC_FINDS=[
 {h:'マスク以外で、Teslaの取締役だった人が3人いる',b:'SpaceXの取締役のうち、エーレンプレイス(現職)・ジャーベットソン(2009〜2020年)・グラシアス(2007〜2021年)がTeslaの取締役の経験者。マスクを入れると4人。',s:['k424']},
 {h:'グラシアスは、マスクの4社すべてに取締役として関わる',b:'SpaceX(2010年〜)とTesla(2007〜2021年)に加え、2026年5月からNeuralinkとThe Boring Companyの取締役。この資料で、4社すべてに取締役として名前が出るのは本人だけ。',s:['k424']},
 {h:'PayPalの出身者が3人いる',b:'マスクとノセクが共同創業者、ボタは2000〜2003年のCFO。PayPalが2002年にeBayに買収されたあとも、同じ取締役会に集まっている。',s:['k424','k8kb']},
 {h:'取締役の大半は、ベンチャーキャピタル(VC)・投資会社の人',b:'エーレンプレイス(DBL)・グレイン(DFJ Growth)・グラシアス(Valor)・ジャーベットソン(Future Ventures)・ノセク(Gigafund)・ボタ(Sequoia)の6人。ハリソン(11/4辞任)を除いた現職8人のうち6人。',s:['k424','k8kb','k8kh']}
];
const MC_UNKNOWN=[
 'NeuralinkとThe Boring Companyの取締役は、この資料ではグラシアスしか確かめられていません(ほかの人は出典なしのため線を引いていません)。',
 'Teslaの現在の取締役の全員分は、SpaceXの目論見書には載っていません。SpaceXの取締役のうち「Teslaの取締役」と書いてあるのはマスクとエーレンプレイスだけです。',
 'xAIの幹部の動きは「幹部の年表」(メニュー)にあります。このページは取締役の兼任だけを扱います。'
];
let mcView=null;
function mcEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function mcSrcLinks(keys){return keys.map(k=>`<a href="${mcEsc(MC_SRC[k][1])}" target="_blank" rel="noopener noreferrer">${mcEsc(MC_SRC[k][0])}</a>`).join(' / ')}
function mcSvg(){
  const W=820,rowH=62,top=50,H=top+rowH*MC_PPL.length+10,lx=270,rx=580;
  const py=i=>top+rowH*i+rowH/2-6;
  const cy=i=>top+(H-top-10)/(MC_COS.length)*i+ (H-top-10)/(MC_COS.length)/2-6;
  const pIdx={},cIdx={};MC_PPL.forEach((p,i)=>pIdx[p.k]=i);MC_COS.forEach((c,i)=>cIdx[c.k]=i);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="SpaceXの取締役と、Tesla・Neuralink・The Boring Company・xAI・PayPalとの関係の図" style="width:100%;height:auto;display:block">`;
  s+=`<text x="${lx}" y="22" text-anchor="end" font-size="13" fill="var(--muted)">SpaceXの経営陣・取締役</text><text x="${rx}" y="22" font-size="13" fill="var(--muted)">つながりのある会社</text>`;
  MC_EDGES.forEach(e=>{
    const y1=py(pIdx[e.p]),y2=cy(cIdx[e.c]);
    const col=e.t==='now'?'var(--active)':'var(--left)';
    s+=`<line x1="${lx+8}" y1="${y1}" x2="${rx-8}" y2="${y2}" stroke="${col}" stroke-width="2.2"${e.t==='past'?' stroke-dasharray="6 4"':''} opacity=".85"><title>${mcEsc(MC_PPL[pIdx[e.p]].n)} - ${mcEsc(MC_COS[cIdx[e.c]].n)}: ${mcEsc(e.role)}(${mcEsc(e.term)})</title></line>`;
  });
  MC_PPL.forEach((p,i)=>{const y=py(i);s+=`<circle cx="${lx+8}" cy="${y}" r="5" fill="var(--fg)"/><text x="${lx-6}" y="${y+5}" text-anchor="end" font-size="15" fill="var(--fg)" font-weight="700">${mcEsc(p.n)}</text>`});
  MC_COS.forEach((c,i)=>{const y=cy(i);s+=`<circle cx="${rx-8}" cy="${y}" r="5" fill="var(--invest)"/><text x="${rx+6}" y="${y+5}" font-size="15" fill="var(--fg)" font-weight="700">${mcEsc(c.n)}</text>`});
  return s+'</svg>';
}
function mcTable(){
  const cell=(p,c)=>{const e=MC_EDGES.find(x=>x.p===p.k&&x.c===c.k);if(!e)return '<td class="mc-n">―</td>';
    return `<td class="mc-${e.t}"><b>${mcEsc(e.role)}</b><br><small>${mcEsc(e.term)}(${e.t==='now'?'現在':'過去'})</small></td>`};
  return `<div class="mc-sc"><table class="mc-t"><thead><tr><th>人(SpaceXでの役)</th>${MC_COS.map(c=>`<th>${mcEsc(c.n)}</th>`).join('')}</tr></thead><tbody>${
    MC_PPL.map(p=>`<tr><th><b>${mcEsc(p.n)}</b><br><small>${mcEsc(p.sp)}${p.inv?'<br>'+mcEsc(p.inv):''}</small></th>${MC_COS.map(c=>cell(p,c)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function showMuskCommon(){
  stop();leavePerson();ctrail=[];
  MAINEL.hidden=true;controls.hidden=true;trailbar.hidden=true;document.getElementById('subbar').hidden=true;RANKEL.hidden=true;PROFEL.hidden=true;UNIEL.hidden=true;FEEDEL.hidden=false;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.getElementById('title').textContent='マスク関連の共通点';document.title='マスク関連の共通点';
  document.getElementById('note').textContent='';
  const badge=typeof cfBadge==='function'?cfBadge('開示'):'';
  FEEDEL.innerHTML=`<style>
  #feedview{min-width:0}.mc-w{max-width:980px;width:100%;min-width:0;box-sizing:border-box}.mc-f{list-style:none;margin:0 0 16px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}
  .mc-f li{min-width:0;border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:14px}
  .mc-f h3{margin:0 0 6px;font-size:15px;overflow-wrap:anywhere}.mc-f p{margin:0 0 8px;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
  .mc-f .mc-s{font-size:12px;margin:0}.mc-f a,.mc-src a,.mc-u a{color:var(--invest);overflow-wrap:anywhere}
  .mc-g{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px;margin:0 0 16px}
  .mc-lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--muted);margin:6px 0 0}
  .mc-lg i{display:inline-block;width:26px;height:0;border-top:3px solid var(--active);vertical-align:middle;margin-right:5px}.mc-lg i.p{border-top:3px dashed var(--left)}
  .mc-big{display:none}@media(min-width:640px){.mc-big{display:block}.mc-sm{display:none}}
  .mc-sc{overflow-x:auto;max-width:100%;margin:0 0 16px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
  .mc-t{border-collapse:collapse;font-size:13px;min-width:720px;width:100%}.mc-t th,.mc-t td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
  .mc-t thead th{font-size:12px;color:var(--muted)}.mc-t tbody th{min-width:170px}.mc-t small{color:var(--muted)}
  .mc-now{border-left:3px solid var(--active)}.mc-past{border-left:3px dashed var(--left)}.mc-n{color:var(--muted)}
  .mc-u{margin:0 0 16px;padding-left:20px;font-size:13px;color:var(--muted)}.mc-src{font-size:12px;line-height:1.9}
  </style><div class="mc-w">
  <p class="meta" style="margin:0 0 12px;max-width:72ch">SpaceXの取締役が、Tesla・Neuralink・The Boring Company・xAI・PayPalと、どうつながっているかを見る画面です。${badge} 出典は<b>SpaceXの上場書類(SEC)</b>だけで、原文を2026/11/29に開いて確かめたものだけを載せています。書類に書かれていないことは線にしていません。</p>
  <h3 style="margin:4px 0 8px;font-size:14px">見つかった共通点</h3>
  <ul class="mc-f">${MC_FINDS.map(f=>`<li><h3>${mcEsc(f.h)}</h3><p>${mcEsc(f.b)}</p><p class="mc-s">${mcSrcLinks(f.s)}</p></li>`).join('')}</ul>
  <h3 style="margin:4px 0 8px;font-size:14px">図(人 × 会社)</h3>
  <div class="mc-g"><div class="mc-big">${mcSvg()}</div><p class="meta mc-sm" style="margin:0 0 4px">${'横幅がせまい画面では図を省き、下の表で見られます。'}</p>
  <div class="mc-lg"><span><i></i>現在の役</span><span><i class="p"></i>過去の役(退任・買収・創業のとき)</span></div></div>
  <h3 style="margin:4px 0 8px;font-size:14px">表(役と期間)</h3>${mcTable()}
  <h3 style="margin:4px 0 8px;font-size:14px">わからないこと</h3>
  <ul class="mc-u">${MC_UNKNOWN.map(u=>`<li>${mcEsc(u)}</li>`).join('')}</ul>
  <h3 style="margin:4px 0 8px;font-size:14px">出典</h3>
  <p class="mc-src">${Object.keys(MC_SRC).map(k=>mcSrcLinks([k])).join('<br>')}<br>確認日: 2026/11/29。</p>
  </div>`;
}
