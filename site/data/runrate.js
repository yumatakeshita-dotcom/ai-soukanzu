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
 ],src:[['Databricks プレスリリース(2026-12-16、公式)','https://www.databricks.com/company/newsroom/press-releases/databricks-surpasses-8-billion-revenue-run-rate-growing-70-year','o']]}
};
function runrateHtml(){
  const R=RUNRATE[comp];if(!R)return '';
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const rows=R.rows.map(r=>`<li style="display:block;border-top:1px solid var(--line);padding-top:6px"><b>${esc(r[0])}</b> <span class="meta">${esc(r[1])} ${esc(r[2])}・${esc(r[3])}発表</span><br><span style="font-size:13px">${esc(r[4])}</span></li>`).join('');
  const src=R.src.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>(公式)`).join(' ・ ');
  return `<details style="margin-top:14px" open><summary style="cursor:pointer;font-weight:bold;font-size:14px">売上ペース(公式発表・決算ではありません)</summary><p style="font-size:13px">会社が公式発表で出した「年換算の売上ペース」です。決算で確定した売上とは別の数字で、前年と同じ条件で比べたものとは限りません。</p><ul style="list-style:none;padding:0;margin:6px 0 0">${rows}</ul><p class="meta" style="font-size:12px">出典: ${src}</p><p style="font-size:13px"><a href="#" onclick="showRunrateList();return false"><b>公式発表の売上ペースを会社ごとに並べて見る ▸</b></a></p></details>`;
}

/* 売上ペースの一覧(会社を並べて見る。2026/12/24追加)
   会社ごとに数字の意味(年換算・ARR・見込み)と発表日が違うので、必ず「数字の意味」「発表日」「注記」を並べて出す。
   各社の一番新しい行だけを出す(古い行は会社の概要に残る)。 */
function rrListHtml(){
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const L=Object.keys(RUNRATE).filter(k=>typeof COMPANIES!=='undefined'&&COMPANIES[k]).map(k=>{const R=RUNRATE[k],r=R.rows[0];return{k,name:COMPANIES[k].name,r,src:R.src[0]}}).sort((a,b)=>b.r[3].localeCompare(a.r[3]));
  const today=new Date();
  const items=L.map(x=>{const days=Math.max(0,Math.round((today-new Date(x.r[3]))/86400000));
    return `<div class="kk-it"><div><span class="kk-h">${esc(x.name)}</span> <span class="kk-k">${esc(x.r[3])}発表(${days}日前)</span></div><div><b>${esc(x.r[1])}</b> <span class="kk-k">数字の意味: ${esc(x.r[0])}</span></div><div style="font-size:12px">${esc(x.r[2])}</div><div class="kk-s">${esc(x.r[4])}</div><div class="kk-s"><a href="${esc(x.src[1])}" target="_blank" rel="noopener">${esc(x.src[0])}</a>(公式)</div></div>`}).join('');
  return `<div class="kk-doc"><div class="kk-k">iM.....a ・ 売上ペースの一覧</div><h1>公式発表の売上ペース(会社ごと)</h1><p class="kk-lead">会社が公式発表の本文で出した数字だけを、発表が新しい順に並べています。<b>会社ごとに発表の日付と数字の意味(年換算の売上・ARR・見込みなど)が違う</b>ので、そのまま大小を比べないでください。決算で確定した売上ではありません。</p>${items}<p class="kk-foot">公式発表のページを開いて本文で確かめたものだけ。報道だけの数字は載せていません。数字は発表時点のもので、その後の値は会社が公表していないものです。</p></div>`;
}
function showRunrateList(){
  if(typeof KK_CSS!=='undefined'&&!document.getElementById('kkcss')){const st=document.createElement('style');st.id='kkcss';st.textContent=KK_CSS;document.head.appendChild(st)}
  let w=document.getElementById('rrwrap');if(!w){w=document.createElement('div');w.id='rrwrap';w.setAttribute('role','dialog');w.setAttribute('aria-label','売上ペースの一覧');w.style.cssText='position:fixed;inset:0;z-index:60;background:var(--bg);overflow:auto;-webkit-overflow-scrolling:touch';document.body.appendChild(w)}
  w.innerHTML=`<div class="kk-in" style="max-width:820px;margin:0 auto;padding:16px 16px 48px"><div class="kk-bar"><button type="button" id="rrclose">◂ 戻る</button></div>${rrListHtml()}</div>`;
  w.style.display='block';w.scrollTop=0;document.documentElement.style.overflow='hidden';
  document.getElementById('rrclose').addEventListener('click',()=>{w.style.display='none';document.documentElement.style.overflow=''});
}
