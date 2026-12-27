/* 売上ペース(年換算)の公式発表(2026/12/24追加)
   決算の売上とは別物。会社が公式発表で「年換算の売上ペース(run-rate)」を出したものだけ、日付と出典つきで並べる。
   - 1件 = [項目, 数字, 前年との比べ, 発表の日付, 補足]。足すだけ。公式発表のページを実際に開いて確かめたものだけ。
   - 画面は runrateHtml()(index.html の会社の概要から呼ぶ)。決算の「増減と理由」(earnings.js)とは別ファイル。
   - このファイルを足した・変えたときは共有リンクのアーティファクトにも公開する */
const RUNRATE={
 anthropic:{rows:[
  ['売上ペース(年換算の売上、run-rate)','470億ドル超','2026年5月上旬に到達(会社の発表)','2026-05-28','決算の売上・利益ではなく、会社が公表した年換算の勢い。650億ドル(Series H、評価額9,650億ドル)の資金調達の発表の中で「earlier this month」と書かれた数字。公式発表の最新値で、その後の値は会社が公表していない。'],
  ['売上ペース(年換算の売上、run-rate)','300億ドル超','2025年末は約90億ドル(会社の発表)','2026-04-06','決算の売上・利益ではなく、会社が公表した年換算の勢い。過去の数字(2026年4月時点)。新しい値は上の行。年100万ドル超を使う法人顧客が1,000社超になったとも発表。']
 ],src:[['Anthropic「Anthropic raises $65B Series H at $965B valuation」(2026-05-28、公式)','https://www.anthropic.com/news/series-h','o'],['Anthropic「Anthropic expands Google and Broadcom compute deal」(2026-04-06、公式)','https://www.anthropic.com/news/google-broadcom-partnership-compute','o']]},
 openai:{rows:[
  ['年換算の売上(ARR)','200億ドル超(2025年)','2024年は約60億ドル、2023年は約20億ドル(会社の発表)','2026-01-18','決算の売上・利益ではなく、会社が公表した年換算の勢い。この発表の時点の数字(2025年の実績)で、その後の値は会社が公表していない。']
 ],src:[['OpenAI「A business that scales with the value of intelligence」(2026-01-18、公式)','https://openai.com/index/a-business-that-scales-with-the-value-of-intelligence/','o']]},
 st_cognition:{rows:[
  ['売上ペース(run-rate)','14億ドル超','2026年9月は約9億ドル(会社の発表)','2026-12-03','決算の売上・利益ではなく、会社が公表した年換算の勢い。$780億ドルの評価額の調達の発表の本文より。この発表の時点の数字で、その後の値は会社が公表していない。'],
  ['売上ペース(run-rate)','約9億ドル','2026年5月の4.92億ドルから(会社の発表)','2026-09-08','決算の売上・利益ではなく、会社が公表した年換算の勢い。Series Eの発表の本文より。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['Cognition「Cognition at $78B」(2026-12-03、公式)','https://cognition.ai/blog/cognition-at-78b','o'],['Cognition「Announcing our Series E」(2026-09-08、公式)','https://cognition.ai/blog/series-e','o']]},
 st_elevenlabs:{rows:[
  ['年間の定期収益(ARR)','5億ドル超','2025年末は3.5億ドル(会社の発表)','2026-05-05','決算の売上・利益ではなく、会社が公表した年換算の勢い。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['ElevenLabs「ElevenLabs crosses $500M ARR as it welcomes new investors」(2026-05-05、公式)','https://elevenlabs.io/blog/500m-arr-and-new-investors','o']]},
 st_ramp:{rows:[
  ['年換算の売上','25億ドル超(2026年12月時点)','2026年末までに前年の2倍超になる見込み(会社の発表)','2026-12-16','決算の売上・利益ではなく、会社が公表した年換算の勢い。利息・手数料・サブスクなどを含み、顧客へのインセンティブを除くと会社が注記。同じ発表で30億ドルの調達(評価額780億ドル)も発表。']
 ],src:[['Ramp プレスリリース(PR Newswire 2026-12-16、公式)','https://www.prnewswire.com/news-releases/ramp-raises-3-billion-at-78-billion-valuation-to-help-businesses-save-more-money-and-get-more-done-302968806.html','o']]},
 st_sierra:{rows:[
  ['年間の定期収益(ARR)','4億ドル超','2026年7〜9月だけで1.5億ドル超増えたと会社が説明','2026-11-23','決算の売上・利益ではなく、会社が公表した年換算の勢い。Series Fの発表の本文より。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['Sierra「Series F」(2026-11-23、公式)','https://sierra.ai/blog/series-f-30b','o']]},
 st_glean:{rows:[
  ['年間の定期収益(ARR)','3億ドル','1億ドルに到達してから15か月(会社の発表)','2026-05-28','決算の売上・利益ではなく、会社が公表した年換算の勢い。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['Glean プレスリリース(2026-05-28、公式)','https://www.glean.com/press/glean-surpasses-300m-arr-unrivaled-enterprise-context-fuels-ai-adoption','o']]},
 databricks:{rows:[
  ['売上ペース(年換算の売上、run-rate)','80億ドル超','前年比+70%超(2026年7〜9月の四半期。会社の発表)','2026-12-16','決算の売上・利益ではなく、会社が公表した年換算の勢い。非上場のため決算書は公開されていない。同じ発表で、40億ドルの資金調達(評価額2,360億ドル、TPG主導)も発表。']
 ],src:[['Databricks プレスリリース(2026-12-16、公式)','https://www.databricks.com/company/newsroom/press-releases/databricks-surpasses-8-billion-revenue-run-rate-growing-70-year','o']]},
 st_lovable:{rows:[
  ['年換算の売上(ARR)','1億ドル超','最初の100万ドルから8か月(会社の発表)','2025-07-23','決算の売上・利益ではなく、会社が公表した年換算の勢い。公式ブログの本文に「Today, Lovable officially passed $100m in ARR - in just 8 months since our first $1M」とある。その後の値(報道では2026年2月に4億ドル超)は会社の公式ページでは確かめられていないため載せていない。'],
  ['年換算の売上(ARR)','1,000万ドル','2か月で到達(会社の発表。記事の見出しのみ)','2025-01-28','決算の売上・利益ではなく、会社が公表した年換算の勢い。公式ブログの見出し「Zero to $10M ARR in 2 months」で確かめた(本文に詳しい説明はない)。過去の数字。']
 ],src:[['Lovable公式ブログ「$100M ARR & Lovable Agent」(2025-07-23、公式)','https://lovable.dev/blog/agent','o'],['Lovable公式ブログ「Zero to $10M ARR in 2 months」(2025-01-28、公式)','https://lovable.dev/blog/2025-01-29-zero-to-10m-arr-in-2-months','o']]}
};
function runrateHtml(){
  const R=RUNRATE[comp];if(!R)return '';
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const rows=R.rows.map(r=>`<li style="display:block;border-top:1px solid var(--line);padding-top:6px"><b>${esc(r[0])}</b> <span class="meta">${esc(r[1])} ${esc(r[2])}・${esc(r[3])}発表</span><br><span style="font-size:13px">${esc(r[4])}</span></li>`).join('');
  const src=R.src.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>(公式)`).join(' ・ ');
  return `<details style="margin-top:14px" open><summary style="cursor:pointer;font-weight:bold;font-size:14px">売上ペース(公式発表・決算ではありません)</summary><p style="font-size:13px">会社が公式発表で出した「年換算の売上ペース」です。決算で確定した売上とは別の数字で、前年と同じ条件で比べたものとは限りません。</p><ul style="list-style:none;padding:0;margin:6px 0 0">${rows}</ul><p class="meta" style="font-size:12px">出典: ${src}</p><p style="font-size:13px"><a href="#" onclick="showRunrateList();return false"><b>公式発表の売上ペースを会社ごとに並べて見る ▸</b></a></p></details>`;
}

/* 評価額と売上ペースの倍率(2026/12/24追加)
   RRVAL[会社] = {rr:売上ペースの数字(ドル), rd:その発表日, v:評価額(ドル), vt:評価額の表示, vd:評価額の発表日, cf:評価額の確かさ(公式/報道), vs:[出典名,URL]}
   倍率は「評価額と売上ペースの発表日が31日以内」の会社だけ計算する。離れていれば計算せず理由を出す。評価額が報道だけのときはそう表示する。
   評価額は会社が公式に書いたものだけ「公式」。足すだけ。 */
const RRVAL={
 anthropic:{rr:47e9,rd:'2026-05-28',v:965e9,vt:'9,650億ドル(調達後)',vd:'2026-05-28',cf:'公式',vs:['Anthropic Series H(公式)','https://www.anthropic.com/news/series-h']},
 databricks:{rr:8e9,rd:'2026-12-16',v:236e9,vt:'2,360億ドル(新資金を含むかは発表に記載なし)',vd:'2026-12-16',cf:'公式',vs:['Databricks プレスリリース(公式)','https://www.databricks.com/company/newsroom/press-releases/databricks-surpasses-8-billion-revenue-run-rate-growing-70-year']},
 st_ramp:{rr:2.5e9,rd:'2026-12-16',v:78e9,vt:'780億ドル',vd:'2026-12-16',cf:'公式',vs:['Ramp プレスリリース(公式)','https://www.prnewswire.com/news-releases/ramp-raises-3-billion-at-78-billion-valuation-to-help-businesses-save-more-money-and-get-more-done-302968806.html']},
 st_cognition:{rr:1.4e9,rd:'2026-12-03',v:78e9,vt:'780億ドル',vd:'2026-12-03',cf:'公式',vs:['Cognition at $78B(公式)','https://cognition.ai/blog/cognition-at-78b']},
 st_sierra:{rr:0.4e9,rd:'2026-11-23',v:30e9,vt:'300億ドル(調達の発表時点の評価額)',vd:'2026-11-23',cf:'公式',vs:['Sierra Series F(公式)','https://sierra.ai/blog/series-f-30b']},
 openai:{rr:20e9,rd:'2026-01-18',v:1.25e12,vt:'1.25兆ドル',vd:'2026-11-06',cf:'報道',vs:['Bloomberg(2026-11-06、報道)','https://www.bloomberg.com/news/articles/2026-11-06/openai-completes-11-billion-portion-of-funding-at-1-25-trillion-value']}
};
function rrMultiple(k){
  const V=typeof RRVAL!=='undefined'&&RRVAL[k];
  if(!V)return {txt:'評価額は公式発表で確かめられていないため、倍率は計算しません。',ok:false};
  const gap=Math.abs((new Date(V.rd)-new Date(V.vd))/86400000);
  const cf=V.cf==='公式'?'公式発表':'報道ベース';
  const base=`評価額 ${V.vt}(${V.vd}発表・${cf}) / 売上ペース(${V.rd}発表)`;
  if(gap>31)return {txt:`${base}。発表日が${Math.round(gap)}日離れていて時期が違うため、倍率は計算しません。`,ok:false};
  const m=V.v/V.rr;
  return {txt:`${base}。評価額÷売上ペース = 約${m>=100?Math.round(m):m.toFixed(1)}倍${V.cf==='公式'?'':'(評価額が報道だけの値)'}。`,ok:true,src:V.vs};
}

/* 売上ペースの一覧(会社を並べて見る。2026/12/24追加)
   会社ごとに数字の意味(年換算・ARR・見込み)と発表日が違うので、必ず「数字の意味」「発表日」「注記」を並べて出す。
   各社の一番新しい行だけを出す(古い行は会社の概要に残る)。 */
const RRNUM={openai:20e9,anthropic:47e9,databricks:8e9,st_ramp:2.5e9,st_cognition:1.4e9,st_sierra:0.4e9,st_elevenlabs:0.5e9,st_glean:0.3e9}; // 並べ替え用の大きさ(ドル)。表示の数字とは別
let rrSort='new';
function rrListHtml(){
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const L=Object.keys(RUNRATE).filter(k=>typeof COMPANIES!=='undefined'&&COMPANIES[k]).map(k=>{const R=RUNRATE[k],r=R.rows[0];return{k,name:COMPANIES[k].name,r,src:R.src[0],mul:rrMultiple(k)}}).sort((a,b)=>rrSort==='size'?(RRNUM[b.k]||0)-(RRNUM[a.k]||0):b.r[3].localeCompare(a.r[3]));
  const today=new Date();
  const items=L.map(x=>{const days=Math.max(0,Math.round((today-new Date(x.r[3]))/86400000));
    return `<div class="kk-it"><div><span class="kk-h">${esc(x.name)}</span> <span class="kk-k">${esc(x.r[3])}発表(${days}日前)</span></div><div><b>${esc(x.r[1])}</b> <span class="kk-k">数字の意味: ${esc(x.r[0])}</span></div><div style="font-size:12px">${esc(x.r[2])}</div><div class="kk-s">${esc(x.r[4])}</div><div class="kk-s"><b>評価額との倍率:</b> ${esc(x.mul.txt)}${x.mul.src?` <a href="${esc(x.mul.src[1])}" target="_blank" rel="noopener">${esc(x.mul.src[0])}</a>`:''}</div><div class="kk-s"><a href="${esc(x.src[1])}" target="_blank" rel="noopener">${esc(x.src[0])}</a>(公式)</div></div>`}).join('');
  return `<div class="kk-doc"><div class="kk-k">iM.....a ・ 売上ペースの一覧</div><h1>公式発表の売上ペース(会社ごと)</h1><div class="kk-bar"><button type="button" data-rrs="new" ${rrSort==='new'?'class="kk-primary"':''}>発表が新しい順</button><button type="button" data-rrs="size" ${rrSort==='size'?'class="kk-primary"':''}>数字の大きい順</button></div><p class="kk-lead">会社が公式発表の本文で出した数字だけを並べています(初めは発表が新しい順。「数字の大きい順」にもできます)。<b>会社ごとに発表の日付と数字の意味(年換算の売上・ARR・見込みなど)が違う</b>ので、そのまま大小を比べないでください。決算で確定した売上ではありません。評価額との倍率は、評価額と売上ペースの発表日が31日以内の会社だけ計算しています。</p>${items}<p class="kk-foot">公式発表のページを開いて本文で確かめたものだけ。報道だけの数字は載せていません。数字は発表時点のもので、その後の値は会社が公表していないものです。</p></div>`;
}
function showRunrateList(){
  if(typeof KK_CSS!=='undefined'&&!document.getElementById('kkcss')){const st=document.createElement('style');st.id='kkcss';st.textContent=KK_CSS;document.head.appendChild(st)}
  let w=document.getElementById('rrwrap');if(!w){w=document.createElement('div');w.id='rrwrap';w.setAttribute('role','dialog');w.setAttribute('aria-label','売上ペースの一覧');w.style.cssText='position:fixed;inset:0;z-index:60;background:var(--bg);overflow:auto;-webkit-overflow-scrolling:touch';document.body.appendChild(w)}
  w.innerHTML=`<div class="kk-in" style="max-width:820px;margin:0 auto;padding:16px 16px 48px"><div class="kk-bar"><button type="button" id="rrclose">◂ 戻る</button></div>${rrListHtml()}</div>`;
  w.style.display='block';w.scrollTop=0;document.documentElement.style.overflow='hidden';
  w.querySelectorAll('[data-rrs]').forEach(b=>b.addEventListener('click',()=>{rrSort=b.dataset.rrs;showRunrateList()}));
  document.getElementById('rrclose').addEventListener('click',()=>{w.style.display='none';document.documentElement.style.overflow=''});
}
