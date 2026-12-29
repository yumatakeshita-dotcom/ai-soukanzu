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

## 2026/12/28 欧州・アジアの上場企業
- 相関図にある欧州・アジアの上場企業で、出典のない大株主の線は2本だけだった(ほかは出典つきか、線自体がない)。公式の開示で確かめて足した: TSMC←国家発展基金 6.38%(20-F、2026/4/16)、SK hynix←SKスクエア 20.50%(目論見書424B4、2026/7/10。SK hynixの図の「SKグループ(SKスクエア)」)。
- 残り: SK hynix←崔泰源(チェ・テウォン)の線は、開示の表に名前がなく確かめられないので出典なしのまま。国民年金公団8.06%・BlackRock 5.11%も同じ表にあるが、図に線がないので足していない。
- 起動の速さ(2回目): 人の確認の行を名前で先に引く。読み込み 2.2秒→1.8秒、全社の図は前後で同じ(点・線・出典・説明・確かさが一致)。
- 2026/12/28(続き): 新しい線を足した(`HOLDNEW`): ASML←BlackRock 6.83%・Capital Research 5.09%(20-F、2026/2/25)、SK hynix←国民年金公団 8.06%・BlackRock 5.11%(424B4)。Armの「SoftBank 支配株主」の線には、20-F(2026/5/26)の「約86%」の出典を足した(`EDGE_NOTES`)。Samsung(DARTの表を開けず)・Tencent(公式PDFが取得を断る)・Alibaba(20-Fに5%超の表なし)は足していない。開けるようになったら同じ方法で足す。
- 2026/12/29: Samsung(DART 事業報告書 2026/3/10・基準日2025/12/31: 三星生命 8.51%・国民年金公団 7.77%・三星物産 5.05%)と Tencent(香港取引所 Annual Report 2025: Prosus 22.80%・馬化騰氏の会社 8.82%)を新しい線として足した。DARTの開き方: `POST https://dart.fss.or.kr/dsab007/detailSearch.ax`(textCrpCik=企業コード, publicType=A001)で rcpNo → `dsaf001/main.do?rcpNo=` の目次の VII.株主に関する事項 → `report/viewer.do`(dcmNo・eleId・offset・length・dtd=dart4.xsd)。香港取引所: `www1.hkexnews.hk/search/titleSearchServlet.do`(stockId=内部ID)でPDFのURLが取れる。BlackRock Fund Advisors 5.07%(Samsung)は2019年基準で古いので足していない。
- 2026/12/29: 日本の出典なしの残り(11社・78行)を最新の前の報告書で照合し直したが、新しく一致したものは0。口座番号つきの外国の信託銀行(STATE STREET 505xxx など)や信託口の一部は、有報の表にその名前で載っていないため。確かめられないものは足さず、`inbox/holders/mismatch2.md` に記録のまま。6月・12月の再照合で新しい報告書が出たら再実行する。
- 2026/12/29: 韓国・香港の上場企業の確認。相関図にある韓国・香港上場でまだ線がないのは Zhipu AI・MiniMax だけ(Naver・Kakao・Xiaomi・現代などは図に会社の点がない)。Zhipu(香港取引所 Annual Report 2025)で Meituan 3.86%・Ant Group 3.61% を公式の出典として足した。Zhipuの Alibaba・Xiaomi の線は5%の表になく、確かめられないので出典なしのまま。MiniMax は Alibaba 17.06%(A種株に対する割合)・miHoYo 6.89% で、すでに出典つきの線があり、割合の基準が違うので足していない。
- 出資の一覧に「大株主だけ」の絞り込みを足した(`#invest/hold/会社名`)。6月の第3火曜に日本の大株主を照合し直す予約を1回だけ入れた(新しい定期タスクではない)。

## 2026/12/29 韓国・台湾・香港の上場企業の図(6社)
- 追加: Xiaomi・Lenovo(香港取引所の年次報告書)、NAVER・Kakao・Hanmi Semiconductor(DARTの事業報告書)、UMC(SECの20-F)。`index.html` の `DATA.xiaomi` から `DATA.umc`(`mk()`)、`COMPANIES`・`ALIAS`、DSの `xm_ar25 lv_ar26 nv_dart25 kk_dart25 hm_dart25 um_20f25`。ホームに「アジアの上場企業」の組を足した。
- 会社の名前は「NAVER」「Xiaomi」のように記号なしにする(出資の一覧は名前で他の図の同じ会社を1つにまとめるため。「NAVER(ネイバー)」だと別の会社になる)。
- 足せなかったもの: MediaTek・Hon Hai(Foxconn)・ASE は、台湾の公開情報観測所(MOPS)や公式サイトの年次報告書を開けず、5%以上の株主を確かめられなかった。AI企業との取引関係(Hanmi→SK hynixなど)は、公式の資料で本文を確かめるまで線にしていない。

## 2026/12/29 続き(候補1〜3)
- 鴻海(Hon Hai): 会社が公表する主要株主の一覧(2026/3/31、honhai.com)で、5%を超えるのは創業者の郭台銘氏12.40%だけ。図に足した(DSキー `hh_sh26`)。次は労働年金基金1.77%。
- MediaTek: 2025年の年次報告書(2026/1/8現在)の上位10株主は最大でもシンガポール政府2.77%で、5%を超える株主はいない。足すものなし。
- ASE: 20-F(2026/3/18現在)で5%超はジェイソン・チャン氏21.35%だけ。前のスレッドで足し済み。
- Hanmi→SK hynix: DARTの単一販売・供給契約(2026/6/8、442億ウォン、HBM4用TC BONDER 4.5 GRIFFIN、前年売上の7.66%)で確認し、`DATA.hanmi` に取引の線(`hm_sup26`)を足した。事業報告書の「2017年にSK hynixと共同開発」の記述も根拠。個別の売上割合は顧客名が伏せられているので数字にしていない。
- Baidu: 新しく図を足した(`DATA.baidu`)。20-F(2026/3/17)で、ロビン・リー氏(会長兼CEO)18.6%・議決権59.9%、Handsome Reward Limited(同氏が全額保有)16.5%・議決権59.2%、BlackRock 4.7%(5%未満だが表に載る)。AIとの取引関係は未確認なので線なし。
- Alibaba: 20-F(2026年3月期)に5%以上の株主はいない。香港の年次報告書(FY2026)の「Substantial Shareholders」にJPMorgan 7.94%などがあるが、貸株・預かり分を含む名義で、実質の大株主ではないため足していない。

## 2026/12/29 続き2(取引の線と過去の持ち分)
- 足す前に、OpenAI・NVIDIA・Uberの図に同じ線がないか見た(なかった)。足したのは公式の発表で確かめた分だけ:
  - Kakao→OpenAI(2025/2/4の戦略的協力、2025/10/28の「ChatGPT for Kakao」公開。Kakaoの発表)
  - NAVER→NVIDIA(2025/10/30のNVIDIA発表でNAVER Cloudが6万枚超のGPU導入計画、10/31のNAVERの発表で物理AIのMOU)
  - Baidu→Uber(2025/7/15)、Baidu→Lyft(2025/8/4)。各社の発表とBaiduの決算発表
- 見送り: MediaTek–Googleなどは、公式の発表文が見つからず足していない。Kakao→NVIDIAは国の事業(MSIT)の一部としてNVIDIAが名前を挙げた段階なので足していない。
- Alibaba←SoftBank Group の過去の持ち分(過去の線。今の持ち分ではない): 20-Fの5%以上の株主の表で 2020/7/2=24.9%、2021/7/22=24.8%、2022/7/15=23.9%、2023/7/12=13.9%。2026/5/18の20-Fには載らない。線の名前と説明に時点を書いた(DSキー `ba_20f20` `ba_20f21` `ba_20f22` `ba_20f23` `ba_20f26`)。
