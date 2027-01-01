# 過去の動画・番組の手がかりを少しずつ確かめる(2026/11/21追加)

過去の動画・ポッドキャストのタイトル・説明文から拾った「移籍・出資・買収の手がかり」のうち、まだ確かめていないものを毎日10件ほどずつ確かめる。

## ファイル
- 未確認リスト: `inbox/backlog/queue.json`(足すだけ。状態 todo / done / checked / unverified と理由)
- 進み具合と「確かめられなかったもの(理由つき)」: `inbox/backlog/README.md`
- 道具: `scripts/media_backlog.py`
  - `sync` 新しい手がかりを足す / `next -n 8` 次の候補 / `mark ID 状態 "理由"` / `status` 進み具合
- 直近3日分は毎日の `media_digest.py` が見るので、このリストには入れない

## 手順(1回あたり10件まで)
1. `git pull`、`python3 scripts/media_backlog.py sync`、`python3 scripts/media_backlog.py next -n 10`
2. 各候補の説明文から、**具体的な動き**(だれがどこへ移った・だれがいくら出資・どこがどこを買収)を取り出す。司会やゲストの紹介だけのものは `checked`(理由:動きではない)
3. 独立した情報源(公式発表・複数の報道)で、**名前・日付・金額**を WebSearch で確かめる。動画の説明文だけで入れない。名前の取り違えに注意
4. 通ったものだけ `inbox/money/日付-backlog.json`・`inbox/moves/日付-backlog.json` に**足すだけ**(形は `inbox/money/2026-11-21-backlog.json` と同じ。`via:"backlog"`、移籍は `backfill:true`)。すでに inbox か相関図にあるものは足さず `checked`(理由:すでにある)
5. 状態を `mark` で記録。入れたら `done`、確認できないものは `unverified` に理由つき(例:報道が1件だけ・日付が合わない・見つからない)。削除はしない
6. `python3 scripts/media_backlog.py status` で README と進み具合の記録(`inbox/backlog/history.json`、画面用の `site/data/backlog.js`)を更新 → `python3 scripts/merge_inbox.py` → commit して main に push
7. `site/data/backlog.js` が変わっていたら、本体の共有リンクのアーティファクト(https://claude.ai/artifact/FzzqJz3KhB1fptjKvFvWZu)にも `data/backlog.js` を files に足して公開する(先に read で今の中身を確かめ、他のファイルは書き換えない)
8. 報告は「確かめた○件・入れた○件・確かめられなかった○件・残り○件」の1行

## 過去動画の一覧も入れた(2026/11/21)
- `media_backlog.py sync` が `inbox/youtube/backfill/`(各チャンネル最新100本の題名。`scripts/yt_backfill.py`)も読む。説明文が無く古さだけなので、日付は「3mo ago」などからおおよそ作る(`approx_date`)
- 各手がかりに `newnames`(題名にある英字の固有名詞のうち、相関図のデータに1回も無いもの)を付け、`next` の並びで少しだけ先にする。ゲスト名なども拾うので、あくまで軽い加点

## 出演の意味の「joins」を除いた(2026/11/21)
- 確かめて外れた288件のうち259件(9割)は、「○○ joins the show / joins 司会者…」という出演の意味で、移籍ではなかった
- `media_digest.py` の `join_move()` が、「joins ... as / to lead」の形(説明文も見る)か、題名で「joins 会社名」と直接続く形(続きが to discuss・for・on などでないもの)のときだけ移籍の手がかりとして数える。`media_backlog.py` も同じ判定を使う
- すでにリストにあった未確認のうち、出演の意味だけだった34件は、状態を checked にして理由を書いた(消していない)。毎日の手がかりのまとめは51本→40本に減った

## 残りの外れ29件の理由を集計して、リストの段階で除いた(2026/11/22)
- 理由: 直近3日のもの20件(毎日の手がかりのまとめが見るので、過去分のリストでは見ない。すでに `RECENT_DAYS` で除外)、すでに相関図にあったもの9件(20VCなど複数の話題のまとめ回)
- 追加した条件(`media_backlog.py` の `noise_reason`): (1)buy・leave・left・join の原形が説明文にあるだけで題名にない(2)「20VC:」か「|」で区切った複数話題のまとめ回で、題名の名前がすべて相関図にすでにある。人の動きを思わせる題名(exodus・shakeup・quit・poach・hires など)は残す
- `python3 scripts/media_backlog.py prune` が、すでにある todo のうち当てはまるものを checked にして理由を書く(消さない)。60件を checked に(todo 413→353)。まちがいなら `mark ID todo` で戻せる
- `sync` も、当てはまるものは新しくリストに足さない

## 進み具合を画面に出した(2026/11/22)
- `status` を動かすたびに、その日の件数(todo/done/checked/unverified)を `inbox/backlog/history.json` に足し(同じ日は置き換え・前の日は消さない)、`site/data/backlog.js` を書き直す。11/21分は git の履歴から埋めた
- 「確かめられなかったもの」(unverified)の理由は、同じ欄の折りたたみに出る(`BACKLOG_UNV`)
- ホーム(「調査のようす」)と調査エージェント一覧の上に「確かめ係の進み具合」の欄が出る(残り○件・前の記録からの増減・直近7日の表)。部品は `backlog.js` の `backlogBox()`
- **`site/data/backlog.js` が変わったら共有リンクのアーティファクトにも公開する**(毎朝の自動更新は index.html しか公開しないため)。10:07のタスクは手順7のあとに公開まで行う

## 人名だけの題名の拾い方・協議段階の週1回の確かめ直し(2026/12/24追加)
- **人名だけの題名**: `media_backlog.py sync` は、会社名が題名になくても、相関図の人物(`site/data/personal.js` の姓名2語以上・9字以上)が題名にあり、かつ題名に人の動きの強い言葉(hired・resigns・steps down・appointed・named CEO・joins … as など。`PERSON_MOVE`)があれば手がかりに足す。ゲスト紹介の位置(`with 名前`・`ft.`・`— 名前`・`| 名前`)は除く(インタビュー回を動きとして入れない)。項目に `person_lead`(人名)が付く。**同姓同名のおそれがあるので、確かめるときは本人(会社・肩書き)が合うかを必ず確かめる。** 2026/12/24の初回は5件で、動きだったものは0件(すでにある2・動きではない2・未確認1)
- **協議段階の確かめ直し(木曜)**: 木曜の午後の回では、手順の最後に `python3 scripts/media_backlog.py recheck` を実行する(新しい定期作業は作らない)。確かめられなかったもののうち「協議・交渉・検討・成立未確認」の理由のものを、7日以上確かめ直していないものから5件まで出す。WebSearchで成立・公式発表が出ていないか確かめ、出ていれば通常どおり inbox/money に足して `done`、まだなら `mark ID unverified "日付 再確認: …"`(この日が `rechecked` に記録され、7日は出ない)。木曜以外は何も出ない(`--force` で強制)

## 解説・対談の題名を人名の手がかりから外した/再確認の印(2026/12/25追加)
- `person_hits` は、題名に podcast・interview・says・explains・引用符・解説・対談などがあれば人名+動きの手がかりに数えない。過去に確かめた done 89件はすべて会社名の経路で入ったもので、この条件の影響を受けない(試験済み)。拾わなくなった題名は `inbox/backlog/skipped_titles.json` に理由つきで足す(消さない)
- 確かめられなかったもののうち協議・交渉・成立未確認の理由のものに `recheck: true` の印を付けた(21件。`mark ... unverified` の理由に該当の言葉があれば自動で付く)。木曜の `recheck` はこの印か理由の言葉で拾う
- 共有リンクへ backlog.js を公開したら、公開後に read で中身を比べて合っているか確かめる(新しい定期作業は作らない)

## 新しい手がかりが0件の回の使い方(2026/12/28追加)
- 新しい手がかりが0件の回は、最後に確かめてから7日以上たった未確認(unverified)を、古い順に10件まで見直す。`python3 scripts/media_backlog.py recheck --force` で候補が出る。
- WebSearchで公式・複数の報道を確かめ、確認できたものだけ通常どおり inbox/money・moves に足して `done`。できないものは `mark ID unverified "日付 再確認: 理由"` で理由を更新して残す(消さない)。定期タスクの時刻・回数は変えない。

## 手がかりが少ない日の自動見直しと週まとめ回の除外(2027/1/1追加)
- 新しい手がかり(todo)が3件以下の回は、足りない分を `python3 scripts/media_backlog.py recheck --force` の未確認の見直しで補い、合計10件まで確かめる(足すだけ・消さない)
- `noise_reason` に、週・年のまとめ・予想の回(Biggest … of 2027・Which Tech CEO・predictions for など)の題名を除く条件を足した。人の動きを思わせる題名は今までどおり残す
