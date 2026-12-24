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
