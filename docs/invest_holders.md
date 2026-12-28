# 大株主の線の出典(有価証券報告書、2026/12/28追加)
- `node scripts/holders_dump.js /tmp/holders.json` が、出典のない「大株主の持株比率の線」(日本の上場会社173社・1,727本)を書き出す。
- `python3 scripts/holders_check.py --max 30 --skip 0 --apply` が、会社ごとに j-lic.com の会社ページから最新の有価証券報告書の書類番号を取り、EDINETのPDF(disclosure2dl.edinet-fsa.go.jp)を開いて「大株主の状況」の表を読み、線の株主名のすぐあとに同じ比率があるものだけ `site/data/investsrc.js` に足す(足すだけ。確かさ「開示」、提出日つき)。
- 合わないもの(別の期の数字・名前の書き方の違いなど)は直さずに `inbox/holders/mismatch.md` に残す。
- 2026/12/28: 173社を一巡。合う線は約1,240本、合わない約480本。有価証券報告書は半年〜1年ごとに変わるので、新しい報告書が出たら同じ手順で足し直せる(足すだけ)。
- 行が1,700を超えたため、index.html の `applyInvSrc` は行を名前で先に引く形にした(結果は同じ。読み込みは元より速い)。

## 前の期でも照合(2026/12/28追加)
- `node scripts/holders_dump.js /tmp/holders_after.json` のあと `python3 scripts/holders_check2.py --src /tmp/holders_after.json --skip 0 --max 30 --apply`(30社ずつ。1社は数秒〜十数秒)。最新の有価証券報告書と合わなかった線を、前の有価証券報告書・半期報告書(新しい順に4件)でも照らす。合うと確かめられた線だけ、「どの報告書(種類・期・提出日・基準日)か」を付けて足す。
- 2026/12/28の結果: 最新と合わなかった510本のうち383本が、前の期か半期報告書に載っていた(期の違い)。残り127本(53社)は4件のどれにも無く、`inbox/holders/mismatch2.md` に残した(多くは「STATE STREET … 505103」のように口座番号つきの名義で、名前の書き方が表と合わないもの)。線の数字は書き換えていない。
- 米国: 地図に「持株比率つきの米国の線」はほぼ無い(出典のない比率の線は日本の173社のみ。例外は Phillips 66→Chevron Phillips Chemical の50%1本で、10-Kの本文を開いて確かめられていないため足していない)。米国の大株主を載せるには、SECの委任状(DEF 14A)の表から線を新しく足す作業になる(足すだけ)。

## 6月と12月の照合(2026/12/28追加。新しい定期タスクは作らない)
- 毎週火曜の「開示ウォッチ(SEC) 毎週」の回で、**6月の第3火曜と12月の第3火曜**(3月決算の有価証券報告書が6月下旬に出そろう時期と、12月決算・半期報告書の時期)に、上の2つの手順(`holders_dump.js` → `holders_check.py` → `holders_check2.py`)を動かす。足すだけ・書き換えない。新しい報告書が出た会社の線は、基準日の新しい数字として出典が付く(古い期の出典は残す)。
- 動かしたら `inbox/holders/` の記録に日付を足し、`site/data/investsrc.js` を共有リンクにも公開する。

## 米国の大株主(2026/12/28追加)
- `SEC_UA=... python3 scripts/us_holders.py --ciks /tmp/us_ciks.json --apply`: 相関図に「Vanguard・BlackRock・State Street → 米国上場会社」の線(出資、数字なし)がある会社について、最新の委任状(DEF 14A)の「主要株主」の表から、**株主名 → 株数 → 比率%** の行だけを読み、比率が4.9%以上のものを、すでにある線に出典(確かさ「開示」)と比率(基準日つき)として足す。新しい線は足さない。表に名前が無い(5%未満など)・表の形が違って読めないものは足さない。
- 結果: 約130社を調べ、149行・68の委任状を足した。Nvidia・Microsoftは委任状の表では確かめられたが、地図に Vanguard・BlackRock の線が無いため足していない(線を足すなら別の作業)。Vanguardの名義は表の書き方のまま残す(例: 「Vanguard Capital Management LLC」)。
- 出資の一覧の画面に、表示の切り替え「すべて / 出典あり / 公式・開示だけ」を足した(`site/data/invest.js` の `invFlt`。今までの表示は「すべて」)。
- 口座番号つきの名義(「STATE STREET BANK AND TRUST COMPANY 505103」など)は、名前の頭10字が表のどの行にあっても、そのすぐあとに同じ比率があれば合う、と照らし直した(`holders_check2.py`)。127本のうち49本が合った。残りは `inbox/holders/mismatch2.md`。

## 2026/12/28 仕上げ(米国の大株主)
- `scripts/us_holders.py` の読み取りを改良: 株数と%のあいだの脚注「(2)」、「8.8 %」の空白・見えない文字を許す。Apple・Amazon・Applied Materials・Lam・TIなどが読めるようになり、78行・出典37を追加(足すだけ)。読めないままのもの: Alphabet(A/B種の表)、Palantir・Oracle(Vanguardの記載なし)、Meta(Vanguardは2026/1の再編で0と記載。足さない)。
- 図に線がなかったAI・半導体の主要企業に、委任状の表で確かめた大株主の線を足した(`index.html` の `HOLDNEW` / `applyHoldNew`): NVIDIA←Vanguard・BlackRock、Microsoft←Vanguard・BlackRock。出典と%は investsrc.js の行が名前で合って付く。ほかの会社(eBay・EOG・Gen Digital・NextEra)は主要AI・半導体ではないので足していない。足すときは `HOLDNEW` に [会社キー, 名前] を足すだけ。
- 出資の一覧の切り替えをリンクで共有できる: `#invest/all|src|off/会社名`(例 `#invest/off/Nvidia`)。
- 読み込み時間(同じ条件・前後5回ずつ交互、読み込み完了の中央値): 前 9.9秒 → 後 9.0秒(この環境は動きが重く、ばらつきあり。遅くなっていない)。

## 2026/12/28 起動の速さ
- 原因: 起動時に全社(約4,900)の図を作るとき、`applyFinds` が同じ名前の照らし合わせ(`fres`・`fnorm`)を何千回も繰り返していた(全体の約7割)。
- 直し方: `fres`・`fnorm` の答えを覚える(`FRES_C`・`FNORM_C`)だけ。データ・画面は変えない。全4,884社の図の点・線・出典の数が前後で同じことを確認。
- 前後(同条件・交互3回、中央値): 読み込み 8.3秒→2.4秒、全社の図づくり 8.0秒→1.1秒。
