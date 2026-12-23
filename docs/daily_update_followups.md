# 毎日更新の追加確認(2026/12/23〜)

## 共有リンクとの照合(検証値)
1. アーティファクトの `list_files` の結果(`{"files":[{path,sha256,...}]}` の形)を、Write ツールで /tmp/list.json などに保存する。長いので path と sha256 だけでもよい(2026/12/23 に5件の見本で動作確認済み: 違い・共有リンクだけ・リポジトリだけを正しく出した)
2. `python3 scripts/artifact_sha_check.py 保存したJSON` を実行する
3. index.html が違う → 共有リンク側を取り込む(従来どおり)。data/ などだけ違う → リポジトリが新しければ公開し直す。「共有リンクにだけある」は site/ に取り込む。何も消さない

## 署名待ち・続報待ち(確定したら出典つきで UPDATES に足す。足すだけ)
- 対中チップ輸出規制法案【最終確認 2026-12-24】(AI Overwatch Act・MATCH Act・Chip Security Act の合成): 下院331対0で可決・大統領へ送付(2026/12/21、CNBC)。大統領の署名・成立日・対象を確かめる。署名されたら nvidia・asml・tsmc の UPDATES に公式(ホワイトハウス・議会)か複数報道で足す
- Anthropicの約170億ドルのチップ融資【最終確認 2026-12-24】(Blackstone・Apollo・Goldman、Nvidiaが25%保証と報道。2026/12/17 Semafor): 署名・発表されたかを確かめる。発表されたら anthropic・nvidia の UPDATES と、公式で確かめられれば資金の線(investsrc.js)に足す。年明けの確定見込み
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
