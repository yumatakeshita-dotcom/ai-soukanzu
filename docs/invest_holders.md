# 大株主の線の出典(有価証券報告書、2026/12/28追加)
- `node scripts/holders_dump.js /tmp/holders.json` が、出典のない「大株主の持株比率の線」(日本の上場会社173社・1,727本)を書き出す。
- `python3 scripts/holders_check.py --max 30 --skip 0 --apply` が、会社ごとに j-lic.com の会社ページから最新の有価証券報告書の書類番号を取り、EDINETのPDF(disclosure2dl.edinet-fsa.go.jp)を開いて「大株主の状況」の表を読み、線の株主名のすぐあとに同じ比率があるものだけ `site/data/investsrc.js` に足す(足すだけ。確かさ「開示」、提出日つき)。
- 合わないもの(別の期の数字・名前の書き方の違いなど)は直さずに `inbox/holders/mismatch.md` に残す。
- 2026/12/28: 173社を一巡。合う線は約1,240本、合わない約480本。有価証券報告書は半年〜1年ごとに変わるので、新しい報告書が出たら同じ手順で足し直せる(足すだけ)。
- 行が1,700を超えたため、index.html の `applyInvSrc` は行を名前で先に引く形にした(結果は同じ。読み込みは元より速い)。
