# 毎日更新の追加確認(2026/12/23〜)

## 共有リンクとの照合(検証値)
1. アーティファクトの `list_files` の結果(`{"files":[{path,sha256,...}]}` の形)を、Write ツールで /tmp/list.json などに保存する。長いので path と sha256 だけでもよい(2026/12/23 に5件の見本で動作確認済み: 違い・共有リンクだけ・リポジトリだけを正しく出した)
2. `python3 scripts/artifact_sha_check.py 保存したJSON` を実行する
3. index.html が違う → 共有リンク側を取り込む(従来どおり)。data/ などだけ違う → リポジトリが新しければ公開し直す。「共有リンクにだけある」は site/ に取り込む。何も消さない

## 署名待ち・続報待ち(確定したら出典つきで UPDATES に足す。足すだけ)
- 対中チップ輸出規制法案(AI Overwatch Act・MATCH Act・Chip Security Act の合成): 下院331対0で可決・大統領へ送付(2026/12/21、CNBC)。大統領の署名・成立日・対象を確かめる。署名されたら nvidia・asml・tsmc の UPDATES に公式(ホワイトハウス・議会)か複数報道で足す
- Anthropicの約170億ドルのチップ融資(Blackstone・Apollo・Goldman、Nvidiaが25%保証と報道。2026/12/17 Semafor): 署名・発表されたかを確かめる。発表されたら anthropic・nvidia の UPDATES と、公式で確かめられれば資金の線(investsrc.js)に足す。年明けの確定見込み
- 確定したら、このファイルの該当行に「確定 日付」を書き足す(消さない)
