# 売上ペース(年換算)の毎週の確認(2026/12/27追加)

新しい定期タスクは増やさず、毎週火曜の「開示ウォッチ(SEC) 毎週」の回の最後に行う。

## 手順
1. `sec_watch.py` の最後に `scripts/runrate_watch.py` が動き、各社の公式ブログ・ニュースの新しい記事を `inbox/runrate/日付.md` に候補として書く(Anthropic・OpenAI・Cognition・ElevenLabs・Sierra・Glean・Lovable・Cursor・Perplexity・Mistral・Replit・Harvey)。
2. 前の回の引き継ぎ `inbox/runrate/handoff.md` を読む(「前回確かめられなかったもの」は、その公式ページに数字が出ていないか見直す)。
3. 候補の記事を開き、年換算(ARR・run-rate)の数字と発表日が**本文に書いてあるものだけ**を `site/data/runrate.js` に足す。「年換算」と書き、決算の売上と混ぜない。報道だけのもの・目標の数字は載せない。
4. `handoff.md` の先頭に今回の日付で追記する(足したもの / 公式ページを見たが数字がなかったもの / 開けなかったもの)。足すだけ・消さない。
5. `runrate.js` を足したら共有リンクのアーティファクトにも公開し、PC・スマホの画面を保存する。

## 6月と12月の第3火曜: 大株主の出典の照合(2026/12/28追加)
- 上の手順のあとに、`docs/invest_holders.md` の「6月と12月の照合」を行う(新しい定期タスクは作らない)。
