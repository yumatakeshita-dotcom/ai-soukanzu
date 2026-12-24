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
  ['売上ペース(run-rate)','約9億ドル','2026年5月の4.92億ドルから(会社の発表)','2026-09-08','決算の売上・利益ではなく、会社が公表した年換算の勢い。Series Eの発表の本文より。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['Cognition「Announcing our Series E」(2026-09-08、公式)','https://cognition.ai/blog/series-e','o']]},
 st_elevenlabs:{rows:[
  ['年間の定期収益(ARR)','5億ドル超','2025年末は3.5億ドル(会社の発表)','2026-05-05','決算の売上・利益ではなく、会社が公表した年換算の勢い。この発表の時点の数字で、その後の値は会社が公表していない。']
 ],src:[['ElevenLabs「ElevenLabs crosses $500M ARR as it welcomes new investors」(2026-05-05、公式)','https://elevenlabs.io/blog/500m-arr-and-new-investors','o']]},
 st_ramp:{rows:[
  ['年換算の売上','25億ドル超(2026年12月時点)','2026年末までに前年の2倍超になる見込み(会社の発表)','2026-12-16','決算の売上・利益ではなく、会社が公表した年換算の勢い。利息・手数料・サブスクなどを含み、顧客へのインセンティブを除くと会社が注記。同じ発表で30億ドルの調達(評価額780億ドル)も発表。']
 ],src:[['Ramp プレスリリース(PR Newswire 2026-12-16、公式)','https://www.prnewswire.com/news-releases/ramp-raises-3-billion-at-78-billion-valuation-to-help-businesses-save-more-money-and-get-more-done-302968806.html','o']]},
 databricks:{rows:[
  ['売上ペース(年換算の売上、run-rate)','80億ドル超','前年比+70%超(2026年7〜9月の四半期。会社の発表)','2026-12-16','決算の売上・利益ではなく、会社が公表した年換算の勢い。非上場のため決算書は公開されていない。同じ発表で、40億ドルの資金調達(評価額2,360億ドル、TPG主導)も発表。']
 ],src:[['Databricks プレスリリース(2026-12-16、公式)','https://www.databricks.com/company/newsroom/press-releases/databricks-surpasses-8-billion-revenue-run-rate-growing-70-year','o']]}
};
function runrateHtml(){
  const R=RUNRATE[comp];if(!R)return '';
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const rows=R.rows.map(r=>`<li style="display:block;border-top:1px solid var(--line);padding-top:6px"><b>${esc(r[0])}</b> <span class="meta">${esc(r[1])} ${esc(r[2])}・${esc(r[3])}発表</span><br><span style="font-size:13px">${esc(r[4])}</span></li>`).join('');
  const src=R.src.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>(公式)`).join(' ・ ');
  return `<details style="margin-top:14px" open><summary style="cursor:pointer;font-weight:bold;font-size:14px">売上ペース(公式発表・決算ではありません)</summary><p style="font-size:13px">会社が公式発表で出した「年換算の売上ペース」です。決算で確定した売上とは別の数字で、前年と同じ条件で比べたものとは限りません。</p><ul style="list-style:none;padding:0;margin:6px 0 0">${rows}</ul><p class="meta" style="font-size:12px">出典: ${src}</p></details>`;
}
