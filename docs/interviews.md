# インタビュー集(メニュー「インタビュー集」、2026/12/02 試作版)

参考にしたサイト: elonmuskarchive.org/all-interviews(マスク1人の長尺インタビューを、年ごとに日付・題名・リンクで並べた一覧。文章だけのものには「(written)」の印)。
これを相関図の人物すべてに広げる試み。いまは主要10人。

## しくみ
- 名簿: `scripts/interviews_roster.json`(人のキー・日本語名・英語名・肩書・題名に出る名前 aliases)。足すだけ
- 材料: すでに毎日集めている `inbox/youtube/`(約3,800本)と `inbox/podcasts/`。マスクだけは `inbox/interviews/musk_archive.json`(elonmuskarchive.org の一覧から題名・日付・リンクだけ取ったもの)
- 作る: `python3 scripts/interviews_build.py --verify` → `site/data/interviews_data.js`(手で直さない)。`--verify` は YouTube公式の oEmbed で動画の実在と題名を確かめ、消えた動画は外す(結果は `inbox/interviews/oembed_cache.json`)
- 画面: `site/data/interviews.js`(`showInterviews`)。人物ボタン・種類(動画/音声/文章)・語で絞る・年ごとの一覧
- 手で確かめた項目は `inbox/interviews/curated.json`(形 `{p,date,title,show,kind,url,note}`)に足すと入る

## 判定の正直な限界
「本人が話す」は **題名と投稿元だけ**から読んだ判定(動画の中身は見ていない)。討論・解説の番組(TBPN・All-In・20VC)や報道チャンネルは、題名の先頭が本人名で「: / on / says」の形のものだけ数え、他は「名前が出る関連」として折りたたむ。

## 全員に広げる方法(案)
1. 名簿を自動で作る: `inbox/ranking/latest.json`(重要度)の上位の人物と `site/people.json` の英語名から。まず上位100人
2. 材料を増やす: `scripts/yt_daily.py` に「人物名で番組を探す」を足す(各人の英語名+interview/podcast)。公式RSSだけで足りない分は、番組チャンネル(Lex・Dwarkesh・20VC など)の過去回の一覧を `yt_backfill.py` で取る
3. 本人の確認: 候補の動画ページの説明文に本人名があるか、oEmbed の題名と合うかを機械で確かめ、確認の印を付ける
4. 同姓同名と略称: 名簿に「会社名」を持たせ、題名・説明に会社名が出るかで絞る
5. 日本語: 孫正義などは PIVOT・NewsPicks・日経・ソフトバンク公式を材料に(題名が日本語のものは名前の揺れを aliases に足す)

## 毎日の自動更新(案)
毎朝の動画・音声の確認の最後に `interviews_build.py --verify` を動かし、`data/interviews_data.js` を共有リンクにも公開する(finds.js と同じ扱い)。

## 2026/12/02 の拡大(PR #161のあと)
- 名簿: 手書き10人+自動100人(`inbox/interviews/roster_auto.json`。相関図の人物の英語名が、毎日のYouTube・ポッドキャストの題名に出る人を多い順に。足すだけ・消さない。会社名などの誤りは `interviews_build.py` の `NOT_PERSON` に足す)。同姓同名は題名だけでは見分けられない
- 説明文での確認(印「説明文で確認」): 題名に名前がなくても、毎日の記録の説明文に本人名と出演の言葉(guest・joins・interview など)が近くにあれば「本人が話す」に昇格。なお、YouTubeの各動画ページは取得を断られやすいため、説明文は記録済みのものだけ使う
- 人物カード(`showProfile`)に「本人のインタビュー・講演 N件を見る」の導線
- 自動更新: `scripts/media_digest.py` の最後(毎朝の動画・音声の回)で `interviews_build.py --verify` を動かす。`site/data/interviews_data.js` は共有リンクにも公開が必要
