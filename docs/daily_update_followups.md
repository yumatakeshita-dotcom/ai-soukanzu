# 毎日更新の追加確認(2026/12/23〜)

## 共有リンクとの照合(検証値)
1. アーティファクトの `list_files` の結果(`{"files":[{path,sha256,...}]}` の形)を、Write ツールで /tmp/list.json などに保存する。長いので path と sha256 だけでもよい(2026/12/23 に5件の見本で動作確認済み: 違い・共有リンクだけ・リポジトリだけを正しく出した)
2. `python3 scripts/artifact_sha_check.py 保存したJSON` を実行する
3. index.html が違う → 共有リンク側を取り込む(従来どおり)。data/ などだけ違う → リポジトリが新しければ公開し直す。「共有リンクにだけある」は site/ に取り込む。何も消さない

## 署名待ち・続報待ち(確定したら出典つきで UPDATES に足す。足すだけ)
- 対中チップ輸出規制法案【最終確認 2026-12-28】【最後の動き 2026-12-25】(AI Overwatch Act・MATCH Act・Chip Security Act の合成): 下院331対0で可決・大統領へ送付(2026/12/21、CNBC)。大統領の署名・成立日・対象を確かめる。署名されたら nvidia・asml・tsmc の UPDATES に公式(ホワイトハウス・議会)か複数報道で足す
- Anthropicの約170億ドルのチップ融資【最終確認 2026-12-28】【最後の動き 2026-12-22】(Blackstone・Apollo・Goldman、Nvidiaが25%保証と報道。2026/12/17 Semafor): 署名・発表されたかを確かめる。発表されたら anthropic・nvidia の UPDATES と、公式で確かめられれば資金の線(investsrc.js)に足す。年明けの確定見込み
- 中国の対抗措置(対中チップ輸出規制法案への報復)【最終確認 2026-12-28】【最後の動き 2026-12-22】: 中国商務部が2026/12/22に「対抗措置を取る」と表明したが具体策は未発表(報道ベース。Qz・ANI・SCMP)。中国半導体工業協会は強い対抗措置・米国製半導体の関税見直しを要請。米中の貿易休戦は2027/7/10まで延長(AP、12/24)。具体的な措置(制裁・関税・輸出管理)が公式発表されたら nvidia・tsmc・asml の UPDATES に足す。公式(商務部)か複数報道が条件
- Anthropic×Decart(イスラエルのAI企業。約60億ドルで買収を協議中と報道、Bloomberg系。確定の発表なし。まだ「買収した」とは書かない)【最終確認 2026-12-28】【最後の動き 2026-12-25】: 公式発表か複数の報道で確定したら出典つきで足す。検索語: Anthropic Decart acquisition 〔2026/12/28 確認: 協議の撤回(買収見送り)をBloomberg系の報道が伝えた。Anthropic Pulls Out of ~$6B Decart Buyout After Diligence(AI Weekly)https://aiweekly.co/alerts/anthropic-pulls-out-of-6b-decart-buyout-after-diligence 、Anthropic Abandons Decart Acquisition(Tech Times、2026/09/08)https://www.techtimes.com/articles/327016/20260908/anthropic-abandons-decart-acquisition-leaving-claude-compute-cost-gap-unsolved.htm 、Anthropic Decart AI Acquisition Ends After Due Diligence(Cryptonomist、2026/09/08)https://en.cryptonomist.ch/2026/09/08/anthropic-decart-ai-acquisition/ 。買収は成立せず。公式発表はなし(両社ともコメントせず)。UPDATESに足すかは次の回で判断〕
- SB Energyの上場の一時停止【最終確認 2026-12-27】【最後の動き 2026-12-26】(Bloomberg報道、二次引用のみ。公式・SoftBankの発表で確かめるまで「報道ベース」。1,050億ドルの保証はNVIDIA 8-Kで確認済みで別件)
- SK hynixの外部ファンド(13.4兆ウォン・2027年に分割出資と2026/12/24に開示と報道。ファンドの拠点・運用先は未定)【最終確認 2026-12-27】【最後の動き 2026-12-24】: 運用先が決まったら出資の一覧に足す
- 確定したら、このファイルの該当行に「確定 日付」を書き足す(消さない)

## 毎日更新の手順への追加(2026/12/24)
### 1. 共有リンクの照合を軽くする
- 全件のJSONを保存しなくても、`list_files` の結果から **index.html と data/watchstatus.js の sha256 だけ**を見て、`sha256sum site/index.html site/data/watchstatus.js` と比べればよい(同じなら取り込み不要)
- 違うときは、アーティファクトの index.html を read_file(paths)で保存して `diff` を取る。2026/12/24 の例: 違いは `const BUILT=` の時刻だけで、リポジトリのほうが新しかった(取り込まない)。違いが BUILT だけ・または リポジトリのほうが新しい場合は、取り込まずそのまま公開してよい

### 2. 署名待ちの毎日確認
- `python3 scripts/pending_list.py` が、このファイルの「署名待ち」の行を、検索する言葉つきで出す(読むだけ)。毎朝のニュース検索のときに、出た言葉でも1回ずつ検索する
- 2026/12/24 の確認: 対中チップ規制法案の署名・成立の報道は見つからず(ARIの記事は委員会通過・NDAA案の段階)。Anthropicの約170億ドルの融資は「交渉中」の報道(AOL 12/22)のみ。確定なし

### 3. 検索が薄い日の代わりの調べ方
- WebSearch に日付つきの言葉で当たっても過去の記事ばかり出る日は、会社ごとの一次の置き場を直接見る: SEC EDGAR(8-K。`scripts/sec_watch.py` の出力 `inbox/disclosures/`)、各社のニュースルーム、TDnet・HKEX(`inbox/ir/`)
- それでも確かめられなければ「大きな変化なし」で LAST_CHECK だけ更新する(推測で足さない)

## 追加(2026/12/24 その2)
- 署名待ちの行には `【最終確認 日付】` を付ける。毎日更新で確かめたら日付を書き換える(確認だけで内容は変えない)。7日以上そのままだと、見張り役(`watchdog.py`)が「署名待ちの確認が止まっている」と注意に出す
- 確定の下書き: `python3 scripts/pending_list.py --draft --co anthropic,nvidia --date 2026-12-24 --text '60字以内の一文' --src '媒体名(日付)|URL' --src '媒体名(日付)|URL'` が UPDATES の1件分(`{d:...}`)を出す。**出典が公式(sec.gov・whitehouse.gov・congress.gov・各社の公式サイトなど)1つ、または2つ以上の別の媒体のときだけ**出す。足りなければ断る。出力は画面に出すだけで、index.html は書き換えない(貼るのは確かめた人)
- 検索語の固定: `python3 scripts/pending_list.py --terms` が、毎朝の検索で必ず当てる会社ごとの言葉(docs/daily_search_terms.txt)を出す

## 追加(2026/12/24 その3: 確認した日と動いた日を分ける)
- 署名待ちの行に2つの日付を付ける。`【最終確認 日付】`=その日に実際に調べた件だけ書き換える。`【最後の動き 日付】`=報道・公式で状況が変わった日(新しい報道が出た・段階が進んだ)。調べただけで変化がなければ動きの日付は変えない
- 見張り役の「注意」: 最後の動きが7日以上前=「長く動いていない」、最終確認が3日以上前=「確認が止まっている」。確認の日付を毎日書き換えても、動きの日付は変わらないので知らせは消えない
- 書き換えは `python3 scripts/pending_list.py --touch '行の名前の一部'`(確認日を今日に)、動きがあったときは `--moved 'YYYY-MM-DD'` も付ける。名前を指定した行だけ書き換える
- 検索語の記録: `python3 scripts/pending_list.py --log 会社キー --hit|--miss --note 一言` が `inbox/search_terms_log.jsonl` に1行足す(消さない・外れた語も残す)。`--stats` で会社ごとの当たり・外れの数を出す。語を直すときも元の行は残し、`docs/daily_search_terms.txt` には足すだけ

## 追加(2026/12/24 その4)
- 毎日の手順は CLAUDE.md の「毎日更新の追加確認」に入れた(明日の回から使われる)
- `--draft` に `--confirm 行の名前の一部` を付けると、確定の書き足し方(`--touch` と「確定 日付」)も出す
- 検索語の当たり外れ(`--log`)は、まだ記録が少ない。**数日分(目安5日)たまってから**、毎日更新の中で `--stats` を見て、当たりが続く語を `docs/daily_search_terms.txt` に足す(元の行は残す)。それまでは記録だけ
- この仕組みは、2026/12/25 の回で実際に動くのを見てから次を決める

## 毎朝の取り込み(調査の新着)の注意(2026/12/24追加)
- commit は `site/data/finds.js` `site/data/relnews.js` `site/index.html` だけを `git add` する。`inbox/gemini/usage.jsonl` は別の記録なので一緒に入れない(2026/12/24は誤って一緒に入った)。
- 公開のあと、`list_files` の結果を `python3 scripts/artifact_sha_check.py` に渡して、共有リンクとmainの違いを確かめる。ほかのスレッドが同じ共有リンクに公開していることがあるので、公開のたびに最新版(`live`)を取り直し、違うファイルだけ足す。
- 公開するファイルの選び方(2026/12/24): `list_files` の結果を保存し `python3 scripts/artifact_publish_plan.py 結果.json [パスの一部]` で、共有リンクと中身が違うファイルだけを publish_files 用のJSONで出す。
- 出資の出典の週次記録(2026/12/24): `python3 scripts/invest_src_stats.py` が `inbox/quality/invest_src_history.json` に 行数・公式/開示つき・格下げの数を足す。毎週の確かめ直し(日曜)のあとに実行する。出典を足す前の名前照合は `invest_src_from_money.py`(別名は `ALIAS`)。
- 出資の出典の今後の手順(2026/12/24):
  - 足す前の照合は2段階(公式の本文→報道の本文)。どちらにも名前がなければ足さない。`invest_src_from_money.py` が自動でやる。
  - 日曜の回: `inbox/quality/invest_src_unchecked.md` の残り(BusinessWireだけの行・未確認の行)を会社ごとに公式サイトか報道で照合して付け替える。
  - 週次の記録(`invest_src_history.json`)が4回分ほどたまってから、「確かさの一覧」に折れ線で出す。
- 出資の名前照合の決まり(2026/12/24): 全角半角と「株式会社」の有無は同じ扱い。別名(`ALIAS`)は同じ会社だと確かめられたものだけ。グループ会社・別ファンドは同じ扱いにしない(出資者名の直後に「銀行・キャピタル・証券・信託・アセット・ホールディングス・alternatives・bank」などが続く場合は別会社として、一致にしない)。例: 三菱UFJ銀行と三菱UFJキャピタル、Goldman Sachs と Goldman Sachs Alternatives。`--audit` は機械で読めるページしか照合できない(読めない行は人が目で確かめた記録を優先)。

## 年表と相関図の役職の食い違い(2026/12/24追加)
- `scripts/role_mismatch.py` が、幹部の年表(`site/data/exectl.js`)の最新の入社・退社(復帰も)と、同じ会社の相関図の人物の役職・`to` を比べ、合わないものを `inbox/quality/role_mismatch/日付.md` に一覧で出す(読むだけ。自動では書き換えない)。毎朝の品質チェック(`quality_check.py`、9:05)の最後に自動で動く。毎朝の更新では、この一覧を見て、出たものを年表の行の出典(8-Kや公式発表)で確かめてから、`site/index.html` の役職・説明を足す形で直す(退任・退社の記録は消さない)
- 対象の会社は `COKEY`(openai・anthropic・nvidia・xai・gdm・amd)。年表に会社を足したら `COKEY` にも足す
- 初回(2026/12/24)は2件(プリ氏=Nvidia、ノロッド氏=AMD)。8-Kで確かめて直した
- 年表の日付の照らし合わせ(2026/12/24): 幹部の年表の8-Kの行を、本文の「実際に起きた日」と照らした。ずれていた行は0件(着任日・発効日で入れた4件=ガウェル・ノラ・ジョンソン・パーカー・パパマスターは、説明に選任日などを添えてある)。`role_mismatch.py` は、8-Kのファイル名の日付(最初の出来事の日)とずれていて、説明に着任・発効などの言葉がない行も、同じ一覧の下に出す。ずれていたら8-Kの本文で実際の日を確かめて、実際の日に揃え、発表日を説明に添える

## 公開前の門番(2026/12/27追加)
毎朝の更新の手順7(公開)の前に必ず実行する。共有リンクにだけある内容が消えそうなら、公開せず報告に書く。
1. `list_files`(共有リンク)の結果を JSON で保存し、`read` の `index.html` も保存する
2. `python3 scripts/artifact_sha_check.py list.json --gate --art-index 保存したindex.html`
3. 「公開してよい」(終了コード0)なら公開。「公開を止める」(終了コード2)なら、先に共有リンク側の内容を取り込む。取り込めなければ公開せず、理由を報告に書く
- 別の更新が公開済みで版が変わっていたときも、公開前に取り直して同じ確認をする(上書きしない)

## 毎朝の定点確認と検索語の記録(2026/12/28追加)
- 毎朝の更新の手順3(ニュース検索)のとき、`inbox/thin/followups.md` を読み、次の2つをWebSearchで確かめる。新しい確認が取れたらその行に日付を足す(足すだけ)。
  1. 呉永輝(Wu Yonghui)の次の所属: 「Wu Yonghui joins」「吴永辉 加入」。本人の投稿・会社の発表・大手報道の本文で確かめられたら `inbox/moves/` に足し、UPDATES にも1件。確かめられなければ何も足さない。※2026/12/28時点、検索に出るのは2月のByteDance入りの報道だけで、12月の退社後の次の所属は出ていない。
  2. Nscaleの資金・契約解除: 「Nscale Anthropic financing」。資金の確定や契約解除が公式(Nscaleの発表・SEC書類)か複数の大手報道で確かめられたら `inbox/money/` に足し、UPDATES にも1件。2026/12/28時点は12/9の工事一時停止・資金は2027年Q1完了予定のまま(確定・解除の報道なし)。
- 検索語の固定: 毎朝、対象会社ごとに「会社名 + 契約/経営陣/資金調達 + 日付(過去48時間)」の形で検索する。当たり外れは `python3 scripts/pending_list.py --log 会社キー --hit|--miss --note 一言` で記録する(何も出なかった日も `--miss` で残す)。
- 週のまとめ(第7号 2026-12-28)の引き継ぎ: SB Energyの上場一時停止はBloomberg原文・公式で確認が取れたら、次号(2026-01-04号)の今週のポイントで「報道ベース」を外して書き直す。note下書き `posts/drafts/2026-12-28_sb-energy-ohio-note.md` も同時に直す。約4,300億ドルのリースはS-1の記載を直接確認してから数字を使う。

## 確認が抜けた原因と対策(2026/12/28追加)
- 2026/12/28朝の更新(6:43)で、署名待ちの続報の確認(`pending_list.py`)を実行しなかった。原因: 毎朝の定期タスクの本文(手順1〜9)にこの確認が書かれておらず、CLAUDE.md の1行だけが頼りで、その回は読み落とした。12/25夜〜12/27の利用上限の影響ではなく、手順の書き方の問題(確認は日曜日以外に自動で防ぐ仕組みもなかった)。
- 対策: 毎朝の更新は、手順3(ニュース検索)の最初に必ず `python3 scripts/pending_list.py` を実行し、出た行を1件ずつ検索して `--touch` する。見張り役(watchdog.py)が3日止まると注意を出すので、出たらその日のうちに確認する。定期タスクの本文にも、この1行を足すのがよい(本文の変更は持ち主の定期タスク設定側)。
- 2026/12/28の確認結果: 対中チップ輸出規制法案(署名の報道なし)、Anthropicのチップ融資(約170億ドル・Nvidia保証は確認できず。見つかったのはApollo・Blackstoneの約350億ドル・Broadcom/Google保証の別件報道のみ)、中国の対抗措置(具体策の公式発表なし)、Anthropic×Decart(8月の協議報道のみ、確定なし)。いずれも状況は変わらず、最終確認だけ更新した。
