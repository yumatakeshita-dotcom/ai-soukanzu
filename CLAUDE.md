# AI企業の相関図 プロジェクト

AI企業・半導体企業の人・出資・取引・移籍のつながりを見せるWebサイト。
本体の相関図(`site/index.html`)と、そのデータを使った実験ページ6つ(`site/lab/`)でできている。
2026年11月13日に claude.ai のアーティファクトからこのプロジェクトに移した。経緯は `docs/migration_memo.md`。

## 持ち主について
- 熊本ヴォルターズで事業開発をしている。エンジニアではない
- 返事は日本語。変更の説明は専門用語を使わずに短く
- 選択肢があるときは、おすすめを1つ示す
- 大きな変更の前は、やることを示してOKをもらう
- ファイルの削除・上書きの前は必ず確認する
- わからないことは推測せずに聞く

## 大事な前提
- **このリポジトリ(main)が正本。** 毎朝6:43(日本時間)にこのプロジェクトの定期タスク「AI企業の相関図 毎日更新(プロジェクト版)」がニュースを調べて `site/index.html` を更新し、main に push して、共有リンクのアーティファクトにも公開する
- そのため、**作業を始める前に必ず `git pull`** で最新を取り込む。終わったら commit して push する
- **作業の始め方(2026/12/23追加)**: 最初に `git fetch origin main` をして、**origin/main の最新から作業を始める**(手元の main が古い・浅いクローンで食い違うことがある。`git pull` が「unrelated histories」「divergent」で止まったら、手元の main を直そうとせず `git checkout -B work origin/main` で最新から作り直す。古い分は `git branch backup-… main` で残すだけで、消さない)。今日の分だけを足して `git push origin work:main`。既読リスト・記録ファイル(`inbox/` のログ、`*_seen*`、`metrics_history.json` など)は、最新の版を読んでから足す形にし、古い版で上書きしない。履歴の書き換え・force push・ブランチの削除はしない
- 作業の始めの共通の道具(2026/12/29追加): `sh scripts/git_sync.sh`。手元だけの変更をバックアップのブランチ・stash に残して、origin/main の最新から `work` を作り直す。どの定期作業でも最初に使える
- アーティファクトを直接直してはいけない(翌朝に上書きされる)。直すのはこのリポジトリ
- ビジネス化の検討、隙間のビジネス案、足りないものの一覧は `docs/business_notes.md` にある

## フォルダの中身
```
site/                 公開するもの(このフォルダをそのまま置けばサイトになる)
  index.html          本体の相関図(約5.4MB。会社ごとの相関図のデータと、毎日更新する部分が入っている)
  data/               本体のデータのうち、大きな一覧21個(AIスタートアップ、人物、ニュースなど)。本体が開くときに読み込む
  bulk.json ほか      本体が後から読み込むデータ(顔写真、人物、Googleニュースの見出し、pb/ 以下の追加データ)
  aw/                 AIスタートアップの小さな相関図のデータ(0〜73.json、必要なときに読み込む。2026/11/17追加)
  lab/                実験ページ6つ + index.html(一覧)
src/lab/              実験ページの元ファイル。ここを直して build する
scripts/              表示・確認・データ書き出しの道具
inbox/                調査タスク(引き抜き・お金の流れ・LP/VC・世界企業・深堀り)が毎朝保存する候補と、見るXアカウントの一覧(x_accounts.txt)
docs/                 移行メモなど
```

## よく使う操作
- 手元で見る: `npm run serve` → ブラウザで http://localhost:8000
- 変更のあとの確認(必ずやる): `npm run check`  ※初回だけ `npm install` と `npx playwright install chromium`
- 実験ページを作り直す: `npm run build-lab`(`src/lab/*.html` を直したあと)
- NotebookLM用に全部の情報をMarkdownで書き出す(2026/11/19追加): `node scripts/nblm_dump.js /tmp/nblm.json && python3 scripts/nblm_md.py /tmp/nblm.json 出力フォルダ`。取り元の一覧の文は `docs/notebooklm_sources.md`。読むだけでサイトは変えない
- 本体のデータから実験ページ用データを作り直す:
  `node scripts/export_graph.js && node scripts/export_flows.js && python scripts/make_lab_data.py && npm run build-lab`

## 本体(site/index.html)の直し方
大きな一覧(`AIWD` `PERSONAL` `JPCO` `NEWS` `YCS` など21個)は 2026年11月18日に `site/data/` のファイルに分けた。これらを直すときは `site/data/` のファイルを直す。毎日更新する部分は今までどおり index.html にある。
**`site/data/` に新しいファイルを足したり中身を変えたりしたときは、共有リンクのアーティファクトにもそのファイルを公開する。**(毎日の自動更新は index.html しか公開しないため)
ファイルが大きいので、全体を読まずに目印で探して、その部分だけを直す。
- 毎日の更新記録: `/* UPDATES_START */` 〜 `/* UPDATES_END */` の間
  - `LAST_CHECK` = 最終確認日、`UPDATES` = 最近の変化(新しいものを先頭に足す)
- 計算資源の取引(金色の線): `const DEALS={` と、出典の `const DS={`
- 半導体の会社(TSMC・JASM・ASML・Samsung・SK hynix): `// ===== 半導体の相関図` の部分
- 一次情報のリンク: `const PRIMARY={`
- 使わない写真の一覧: `const PHBLOCK=`
- 週のまとめ(ニュースレター): `scripts/weekly.py` が inbox/ と UPDATES から作る。`newsletter/` と `site/weekly/index.html`。共有リンクは相関図と別(https://claude.ai/artifact/WnWyUzjmrSVHcxVgzKWPCM)。毎週月曜9:37の定期タスクが作って公開する。くわしくは `newsletter/README.md`
- 2社の共通のつながり(メニュー「共通のつながり」): `site/data/common.js`。データは持たず、開いたときに本体の相関図(DATA)からまとめる。2026/11/18追加
  - 営業先ごとの1枚資料: 同じ `site/data/common.js` の後半(`cmShowBrief`)。共通のつながりの結果画面の「営業資料(1枚)を作る」から開く。だれに会うか・紹介を頼める人・最近のニュース・最初のひとこと(案)・出典をまとめ、印刷(PDF保存)・テキストのコピー・.txt保存ができる。2026/11/18追加
- おもしろ情報(メニュー「おもしろ」、2026/11/21追加): `site/data/fun.js`。愛用品・本と映画・社名の由来・朝の習慣・失敗談と名言の5欄。データ(`FUN`)と画面(`showFun`)が同じファイル。毎朝の調査が `inbox/fun/日付.json` に足したものは `scripts/fun_merge.py` が `site/data/finds.js` の4行目(`FUN_AUTO`)に入れる(`merge_inbox.py` が一緒に書く。手で直さない)。出典のページを開いて確かめたもの(chk=o)と、報道を検索で確かめただけのもの(chk=s)を画面で分けて出す。名言の原文はページで一字一句確かめたものだけ。くわしくは `docs/fun_research.md`。**`site/data/fun.js` を足した・変えたときは共有リンクのアーティファクトにも公開する**(finds.js は毎朝公開される)
- 出資の一覧(メニュー「出資の一覧」、2026/11/20追加): `site/data/invest.js`。「どの企業が、どの企業に出資しているか」を、会社(人でも)を選ぶと「出資している企業・人」と「出資している先」に分けて並べる。データは持たず、開いたときに `cmBuild()`(common.js)で全社の図の出資の線(invest・invest2)からまとめる。出典のある線には確かさの印が付く。出典のない線は「出典の記録なし」と出す(2026/11/20時点で出資の線6,193本のうち出典付きは62本)。
  - 出典の足し方(2026/11/21): `site/data/investsrc.js` に `INVSRC`(出資する側・される側・出典キー・ひとこと・確かめた日)と `INVSRC_DS`(出典)を足すだけ。出典のページを実際に開いて確かめたものだけ。名前が相関図の点と合えば、出資の一覧で出典と印が付く(合わない行は何も起きない)。お金の流れの調査(inbox/money/)の公式・開示の出資は `python3 scripts/invest_src_from_money.py --apply` で足せる(`MONEY_SRC` `MONEY_DS` の目印の間に足すだけ)。このファイルを変えたときは共有リンクのアーティファクトにも公開する。2026/11/21から、index.html の `applyInvSrc` が同じ出典を各社の相関図の出資の線にも足す(確かさの割合にも数えられる)。公式で確かめられず報道だけのものは `'r'`(報道)で足し、ひとことに「報道ベース」と書く**
- ニュースのリンク: Googleニュースの転送リンク(news.google.com/rss/articles/…)は元の記事のURLに直す。`python3 scripts/fix_gnews_links.py --auto` で、まだ直していないものを調べて置き換える(わからないものは残す)。毎朝9:47の定期タスク「ニュースのリンクを元記事に直す 毎日」が実行する。2026/12/27から、取り込み(`fetch_relnews.py`)の時点でも新しい転送リンクを調べて元記事に直す(わからないものは転送リンクのまま入れる)。対応表は `scripts/gnews_map.json`
- 幹部の年表(メニュー「幹部の年表」、2026/11/19追加): `site/data/exectl.js`。OpenAIとAnthropicの経営陣の入社・退社・役割の変更を、上場の準備書類の前後で並べる。データ(`EXECTL`)と画面(`showExecTl`)が同じファイル。1件ごとに出典URLと確かさ(`cf`)を書く。新しい幹部の動きは `ev` に足す(足すだけ)。ほかの会社を足すときは `EXECTL` に同じ形で足す
  - 2026/11/20: NVIDIAを追加(CEO交代の3件だけ。公式発表で確かめたもの)。足し方は同じ(`EXECTL` に `nvidia:` を足す)
  - 2026/11/20: xAI(SpaceX傘下)とGoogle DeepMindを追加(`EXECTL` の `xai` `gdm`。この2社には上場の線がない)。`exectl_auto.py` の `COMPANIES` にも足した
  - 2026/11/19: Anthropicを追加(画面の「会社」で切り替え)。毎朝の移籍の調査(inbox/moves/)から、OpenAI・Anthropicの幹部の動きを `scripts/exectl_auto.py` が `site/data/finds.js` の3行目(`EXECTL_AUTO`)に自動で足す(画面では「自動で追加」の印)。`scripts/merge_inbox.py` の最後に動くので、毎朝9:13の「調査の新着」の定期タスクで更新される。手で書いた年表に同じ人の前後1か月の行があれば足さない。この3行目は手で直さない(直したいものは exectl.js に手で書く)
- 報道サイトの読める・読めない一覧(2026/11/21): `docs/news_sources.md`。許可リストにドメインを足したら、本文が読めるか試してここに足す。読める英語の報道4サイトは `scripts/fetch_relnews.py` の毎朝のニュース集めにも入れた
- 共有カード・検索用の meta(2026/11/20追加): `scripts/seo.py` が各ページの `<head>` に description・OGP(`<!--SEO:START-->〜`<!--SEO:END-->` の間)を入れ、`site/sitemap.xml` と `site/robots.txt` を作る。公開URLは `scripts/seo_config.json` の `base_url` 1か所(独自ドメインにしたら書き換えて `python3 scripts/seo.py`)。何度動かしても同じ。`npm run check` が印の有無を確かめ、`build-lab` と `weekly.py` の最後にも自動で動く。毎朝の更新で印が消えたら `python3 scripts/seo.py` で戻る。共有画像は `site/og.png`(`python3 scripts/make_og.py` で作り直す)。ページを足したら seo_config.json の `pages` にも足す
- 投稿(note・X)の深掘りリサーチ(2026/11/24追加): `scripts/deep_post.py` で、1テーマごとに 資料を読む→事実カード(`posts/research/<日付>_<テーマ>/facts.jsonl`)→年表と共通の相手→穴の一覧→カードだけで執筆→照合(カードに無い数字・名前を出す)の6段で作る。手順は `docs/deep_research.md`。論文の著者は Hugging Face の論文目録(huggingface.co/api/papers)で確かめられる。毎晩20:30の「投稿の下書き係」がこの手順を3日に分けて進める。**2026/11/24から投稿はnoteだけ(Xには出さない。X用の下書きは作らない。本人のXを読む調査は続ける)**
- 調査の新着(メニュー「調査の新着」): `site/data/finds.js`。毎朝9:13の定期タスクが `python3 scripts/merge_inbox.py` で inbox/ から足す(足すだけ・重複なし)。手で消さない
  - 同じファイルの2行目 `FINDLINKS` は、候補を相関図の人物・会社・線として出すためのもの(`scripts/finds_map.py` が inbox/ から作る)。どの会社の図に付けるかは index.html の `applyFinds` が名前で照らして決める。既存の人物・線は書き換えない
- 確かさの印(公式・開示・本人・報道・推定。2026/11/18追加): index.html の `// ===== 確かさの印` の部分。線や数字の出典から自動で決まり、画面の「確かさ」で絞り込める
  - 自動の決め方: 出典の名前やURLに「公式」「プレスリリース」などがあれば公式、SEC・EDINET・投資家向け資料なら開示、YouTube・Xなら本人、それ以外は報道
  - 自動で合わないときは、`DS` の出典に3番目の値を書く(例: `x:['媒体名(日付)','URL','o']` o=公式 f=開示 s=本人 r=報道 e=推定)。線や人物には `cf:'公式'` のように書ける。`UPDATES` の1件にも `cf:'報道'` を書ける
  - 毎週日曜10:23の定期タスク「報道だけの数字を確かめ直す 毎週」が、報道だけの数字を5件ずつ公式発表・開示書類で確かめ、`// 2026/11/18 確かめ直し:` の DS に出典を足す(足すだけ)。記録は `inbox/verify/`
    - 日曜の回は確かめ直しのあと、`python3 scripts/invest_src_stats.py` も実行する(出資の出典の件数の週次記録。`inbox/quality/invest_src_history.json`。2026/12/24追加)。出資の出典を足す前の本文の名前照合は `scripts/invest_src_from_money.py`(2026/12/24から自動)
    - 日曜の回は、あわせて `node scripts/ask_test.js` の「時点の記載なしの行」から5件を選び、公式の資料(決算資料・SEC・各社の発表)で最初の出資の年を確かめて `investsrc.js` の `INVSRC` の7番目に足す(確かめられないものは空欄のまま・飛ばす。新しい定期タスクは作らない。2026/12/29追加)
    - **選び方(2026/11/18から): まず `npm run cf-rank` を実行し、`inbox/verify/rank.txt` の上位(報道だけの線が多い会社)から順に確かめる。** 前の週に確かめられなかったもの(`inbox/verify/` の記録の「確かめられなかったもの」)は飛ばす。公式の出典は `DS` に `'o'` か `'f'` を付けて足し、線の説明に「(日付、○○で確認)」と書き添える。一部しか確かめられないときは「○○は報道ベース」と書き添える
  - 週ごとの記録(2026/11/19追加): `npm run cf-rank` を実行するたびに、確かさの一覧と同じ数え方の割合(全体と会社ごと)を `site/data/cfhist.js` に1件足す(同じ日なら置き換え、前の記録は消さない)。確かさの一覧に「○/○の記録から +N pt」を出す(7日以上前の一番新しい記録と比べる)。**日曜の確かめ直しタスクは、確かめ終わったあとにもう一度 `npm run cf-rank` を実行し、`data/cfhist.js` も共有リンクのアーティファクトに公開する**
  - 共有リンクでの保存(.txt): index.html の `saveTextFile` が `claude.use('downloads')` を使う。共有リンクのアーティファクトは `downloads` の権限を宣言済み(公開のときに capabilities を省けば引き継がれる)
  - 確かな版(2026/11/18追加): 会社の図の概要にある「確かな版を作る」から開く。公式・開示の線だけを本文、報道などは「参考」に分けた資料を、開いている図から自動で作る(データは持たない)。印刷(PDF)・コピー・.txt保存ができる。コードは index.html の `// ===== 確かな版` の部分
  - 人の動き(採用・退任)は、本人の投稿(本人)で確かめたものも確かな版の本文と割合に数える(2026/11/18から)。調査タスクが足した人の線(finds.js)は書き換えず、index.html の `VERIFY_PPL` に [人の名前, 相手の会社名, 出典キー, ひとこと] を足すと、図を作るときに出典が付く。5番目からは続きを順番自由で書ける(2026/11/19にまとめた): 確かめた日 `'2026/11/19'`(省くと2026/11/18)、会社のキーの一覧 `['openai']`(その会社の図の線にだけ付く。同じ人の別の移籍に出典が付かないように)、線の種類 `'from'`(出身)か `'moved'`(移籍先)(同じ2社を行き来した人、例: ゾフはOpenAI→TML→OpenAI のどちらの移籍かを分ける)
  - 確かさの一覧(メニュー「確かさの一覧」、2026/11/18追加): 全社の「公式・開示で確かめた割合」を並べる画面。index.html の `// ===== 確かさの一覧` の部分。データは持たず、開いたときに各社の図から確かな版と同じ数え方で数える
  - Xの確かめ方(2026/11/19から): クラウド環境から x.com と YouTube に直接つながる。`python3 scripts/x_check.py @名前` でプロフィールの自己紹介、`python3 scripts/x_check.py https://x.com/名前/status/番号` で投稿の本文と日付が見られる(X公式の埋め込みサービスを使う)。ログインが要る検索やタイムラインの一覧は見られないので、投稿のURLは報道などで探す。確かめたら `DS` に `'s'`(本人)で出典を足し、`VERIFY_PPL` に5番目の値で確かめた日を書く
  - 報道からXの投稿をたどる(2026/11/19から): `python3 scripts/x_from_news.py --kind money 記事URL` で、記事に載っているXの投稿を拾い、埋め込みサービスで投稿者・日付・本文を確かめる。`inbox/x_accounts.txt` の見るアカウントの投稿には `watched:true` が付く
  - YouTubeの字幕(2026/11/19から): `python3 scripts/yt_fetch.py 動画ID` が、断られたら60秒・3分・10分待ってやり直す。だめなら説明文はチャンネルのRSSから取り、動画を `inbox/money/yt_retry.txt` に足す(次の回に `--retry-queue` でやり直し、取れたら `yt_retry_done.txt` に足す。引き抜きの調査は `--kind moves` で `inbox/moves/` に記録)。クラウドからは字幕がロボット確認で断られやすい
  - YouTubeの字幕はPC側で取る(2026/11/23): `python3 scripts/yt_pc_queue.py` が読む動画を決め、PCのブラウザで文字起こしを読んで `python3 scripts/yt_pc_save.py` が抜粋を `inbox/youtube/transcripts/` に保存する。確かめてから inbox/moves・money に足す。手順とPCの定期タスクの本文は `docs/yt_pc.md`
  - techcrunch.com はクラウド環境から記事の本文を読める(2026/11/19に許可)
  - **引き抜き調査(inbox/moves/)で本人の投稿も集める(2026/11/19から)**: 人の動きを見つけたら、本人のX・LinkedIn(個人ページや投稿)・YouTubeでの発表を探し、見つかったら `src` の先頭に `["本人のX(2026/11/19)","https://x.com/名前/status/番号"]` のように入れる。`python3 scripts/x_check.py 投稿のURL` で本文と日付を確かめてから入れる(見つからなければ報道だけでよい。作らない・推測しない)。本人の投稿がある人の動きは、`confidence` が「報道」でも図では最初から「本人」の印になる(index.html の `selfPost`。会社のLinkedInページは含めない)。会社の公式発表があれば `confidence` は「公式」にする
  - 本人のXで確かめた移籍に「本人」の印を足す(2026/11/20から): `python3 scripts/moves_x_apply.py` が inbox/moves/ の候補(confidence が「本人の発言」「公式」)の出典にある本人のXの投稿・プロフィールを、X公式の埋め込みで実際に開いて確かめる(投稿者の名前が出典と同じ・表示名が英語名と合う・プロフィールなら自己紹介に移籍先がある)。`--apply` を付けると、確かめられたものだけ index.html の `/*XV_DS_START*/〜/*XV_DS_END*/`(出典)と `/*XV_PPL_START*/〜/*XV_PPL_END*/`(`VERIFY_PPL`)の間に足す(足すだけ。すでにある人は飛ばす)。確かめられなかったものは理由つきで表示するだけで、足さない。`selfPost` は出典が x.com なら確かめずに「本人」にするので、確かめられなかった表示が出たら、その出典が本人のものか見直す
  - 調査タスクの `confidence` は「公式」「開示」「報道」「本人の発言」「推定」のどれか。開示=法定の書類(SEC・EDINET・決算資料)、推定=自分や他社の推定・試算の数字
- 取締役の兼任(会社どうしの線、2026/11/29追加): index.html の `/*BOARD_START*/〜/*BOARD_END*/`(`BOARDLINKS` `applyBoard`)。`node scripts/board_links.js` で一覧、`--apply` で書く(何度動かしても同じ。手で直さない)。日本は各社の有価証券報告書「役員の状況」の人物から、2社以上で取締役の人を自動で拾う(元・前・監査役のみ・2025年以前の表・名前2文字は外す。退任が分かったものは `EXCLUDE`)。海外は `MANUAL` に、出典のページで確かめたものだけ手で足す。線は「取締役が共通(氏名)」の `link`。図に相手の会社の点がなければ足す。線は専用の破線で、凡例の「表示」のチェックで出し入れできる(2026/12/9)。`python3 scripts/board_recheck.py` が、各社の最近の役員人事の開示(inbox/ir/)とSEC 8-Kの項目5.02・5.07に兼任線の会社が出ていないか調べて `inbox/board_check/日付.md` に足す(読むだけ。直すのは出典を開いて確かめてから)
- AI安全の団体へ移った人(メニュー、2026/12/29追加): `site/data/safetyorg.js`。データは持たず、開いたときに FINDLINKS の移籍のうち、移った先が METR・Encode・Coefficient Giving・Coevolution の行を団体ごとにまとめる(団体は `SAFEORGS` に足すだけ)。**毎朝の公開は `python3 scripts/artifact_publish_plan.py` で、共有リンクと中身が違うファイル全部(`data/safetyorg.js` も含む)を index.html と一緒に出す。本体だけ先に出して一覧が空にならないように、同じ回で出す**
- 人材の流れランキング(メニュー「人材の流れ」、2026/11/18追加): `site/data/flowrank.js`。データは持たず、開いたときに各社の図の「出身」「移籍先」の線と調査タスクの人の動き(FINDLINKS)から、会社ごとの流入・流出・純増と主な移籍先・出身元を数える。同じ移籍は1件にまとめ、大学などの出身校は数えない
  - 2社のあいだの流れ(同じ画面の「見かた」で切り替え、2026/11/18追加): 2社を選ぶと両方向の移籍と人の一覧、営業の話題の例(コピー可)、よくある移籍ルート上位30を出す。同じ `flowrank.js` の後半(`frRenderPair`)
  - 営業資料(1枚)にも「2社のあいだの移籍」の欄と、ひとこと(案)の1文が自動で入る。移った人は「紹介を頼める人」の候補にも足す(4人まで)。`common.js` の `cmBriefData` が `flowrank.js` の `frBetween` を呼ぶ(2026/11/18追加)

- 装いとブランド(メニュー「装いとブランド」、2026/11/21追加・見本版): `site/data/outfit.js`(手で確かめた分と採点)と `site/data/outfit_auto.js`(自動分)。Geminiで探し(`scripts/outfit_research.py`)、出典ページを開いて確かめた合格分だけ `scripts/outfit_merge.py` で足す。画像は転載しない・ブランドは出典に書いてあるものだけ。**変えたときは共有リンクにも公開する**。くわしくは `docs/outfit.md`
- 毎日のYouTube確認(2026/11/21追加): `inbox/youtube_channels.txt` の21チャンネルを `scripts/yt_daily.py` が公式RSSで必ず見て、新着を `inbox/youtube/日付.json` に足す。`yt_fetch.py --retry-queue` を呼ぶと一緒に動く。見られなかった理由も記録して翌日また見る。ポッドキャスト(`inbox/podcast_feeds.txt`、`scripts/pod_daily.py`)と、動画・番組の手がかりのまとめ(`scripts/media_digest.py` → `inbox/media/`)も同じ回で動く。Geminiの調査には手がかりのタイトルを渡す。くわしくは `docs/youtube_daily.md`
- Gemini API で新しいつながりを調べる試作(2026/11/19追加): `scripts/gemini_research.py` と MCP サーバー `scripts/gemini_mcp.py`(`.mcp.json`)。結果は `inbox/gemini/` に足すだけ(サイトには自動で出ない)。キーは環境変数 `GEMINI_API_KEY`。くわしくは `docs/gemini_research.md`
  - 毎朝8:23の定期タスク「Gemini調査(確かめつき) 毎日」が `python3 scripts/gemini_research.py daily` を動かし、`scripts/gemini_verify.py` で出典URL(実際に開く)・重なり・日付・確かさを確かめる(2026/11/19追加)。合格したものだけ `inbox/money/日付-gemini.json`・`inbox/moves/日付-gemini.json` に足し、9:13の「調査の新着」がサイトに出す。Geminiが書いたURLは作り話が多いので、確かめを通らないものは相関図に入れない
  - 調べ方の履歴(2026/11/20追加): Geminiが打った検索の言葉・見たページ・候補を日付ごとに `inbox/gemini/README.md` と `inbox/gemini/history.html` にまとめる(`scripts/gemini_history.py`。調査のたびに自動)。共有リンクにも公開。くわしくは `docs/gemini_research.md`
- 宿題リストと見張り役(2026/11/20追加): `inbox/queue.json`(調べる順番。`scripts/research_queue.py`)を毎朝のGemini調査が先頭から1件ずつ調べる。`scripts/watchdog.py` が毎朝の作業の止まりを検知して `inbox/watchdog/` に記録する。くわしくは `docs/gemini_research.md`
  - ホームの見張り表示は、記録が2日以上古いと赤で「更新が止まっています」と出る。`npm run check` は watchstatus.js が最新の記録と合っているかも確かめる(ずれたら `python3 scripts/watchdog.py --status-from-md inbox/watchdog/日付.md`)(2026/12/7追加)
  - 見張り役の push には、記録の .md だけでなく `site/data/watchstatus.js`(ホームの色表示)と `site/agents/status.json` も必ず入れる(2026/12/7追加)。`python3 scripts/watchdog.py --git-add` で3つとも git add される
- 重要度ランキング(2026/11/21追加): `python3 scripts/importance_rank.py` が、人物は日本語名と英語名(本体の図・人物カード・移籍調査から集める)の両方で数え、つながりの数・直近90日の動き・ニュース見出しの数から会社・人物の重要度を計算し、`inbox/ranking/`(latest.json・latest.md・日付.json)に足す。閲覧数の計測はサイトに無いため。`scripts/research_queue.py build` が上位25社を宿題リストに足す(種類「重要」、優先度10、順位の順)。株主名簿の名義(信託口など)と運用会社は外している。画面はメニュー「重要度ランキング」(2026/12/23追加。`site/data/rankpage.js`+`rankdata.js`。importance_rank.py のあとに `python3 scripts/rank_export.py` で rankdata.js を作り直す。rankdata.js・rankpage.js を変えたら共有リンクにも公開)。別に、メニュー「人材の流れ」(`site/data/flowrank.js`)は人の移籍の流入・流出のランキングで、こちらは別物
- 係ごとの件数(週次、2026/11/24追加): `python3 scripts/agent_weekly.py` が inbox/ を数えて `site/agents/weekly.html`(調査エージェント一覧から開く)・`inbox/agents/weekly/日付.md` を作る。増やす・減らすの目安つき。毎週月曜10:57の定期タスクが実行。頻度を見直した記録は `docs/agent_tuning_2026-11-24.md`
- 調査エージェント一覧(メニュー「調査エージェント」、2026/11/21追加): 毎日の調べ物を、調べる係(人材・お金・ファンド・開示・動画音声・X・新モデル解説・世界アジア・深堀り・おもしろ情報・Gemini)と運営係(取り込み・本体更新・公開・確かさ・週刊編集・企業検索・見張り番)に分けた一覧。元データは `docs/agents.json`、`python3 scripts/agents_build.py` で `docs/agents.md` と `site/agents/index.html` を作り直す(何度動かしても同じ)。定期タスクを足す・時間を変えたら、ここも直す。変更案(タスク名に係の名前を付ける、7:29の1本を3本に分ける、Geminiの割り当て)はまだ実施していない。共有リンクのアーティファクトに出すときは `agents/index.html` を files に足して公開する
  - 品質チェック係(2026/11/21追加): `python3 scripts/quality_check.py [--urls 20]` が、まだ finds.js に入っていない inbox の候補を、出典切れ・日付のずれ・確かさ・重複で確かめて `inbox/quality/` に足す(知らせるだけ・取り込みは止めない)。毎朝9:05。見張り番(`watchdog.py`)は新しい6係も見る。新しい6係の初回は `scripts/agent_seed.py ID` で過去の inbox から当たるものを拾う
    - 2026/12/24から、毎朝は `python3 scripts/quality_check.py --urls 40 --budget 120` で動かす(120秒を超えたら残りのURLは開かない)。月曜の回は `inbox/quality/weekly-日付.md`(週のまとめ)も自動で作る
- 幹部の年表に Nvidia を追加(2026/11/19)。SECの臨時報告書(8-K)から取締役・経営陣の入れ替わり12件。`scripts/exectl_auto.py` も Nvidia を対象にした
- xAI(SpaceXSI)の「モデル・製品の年表」と「Colossusの貸し借り」(2026/11/18追加): index.html の `// ===== 製品とモデルの年表` と `// ===== Colossusの貸し借り` の部分(`PRODTL` `COLOSSUS`)。会社の図の概要に出る。公式発表・開示で確かめたものを足すだけ
- 開示ウォッチ(2026/11/18追加): `python3 scripts/sec_watch.py` が米国の開示書類(SEC EDGAR)から、SpaceX・Anthropic・Perplexity・Nvidia・Microsoftなどの新しい提出書類(未上場の会社は資金調達の届け出 Form D も)を `inbox/disclosures/日付.json` に足す。SpaceXの決算からはAI(SI)部門の売上なども拾う。SECの決まりで User-Agent に名前とメールが要る(環境変数 `SEC_UA` か、gitに入れない `inbox/disclosures/ua.txt`)。クラウドの環境で www.sec.gov・data.sec.gov・efts.sec.gov を許可済み
- 売上・利益の増減と理由(2026/12/22追加): `site/data/earnings.js` の `EARN`。会社の概要に「売上・利益の増減と理由」が出る(`earnHtml()`)。1行=[項目,今,前年,増減,理由]。理由は会社の決算資料に書いてあるものだけ。書いていなければ「説明なし」と書き、推測しない。会社を調べたら必ずここに足す(足すだけ)。足した・変えたときは共有リンクのアーティファクトにも公開する
  - 決算が出た会社だけを知らせる(2026/12/27追加): `python3 scripts/earnings_due.py`(読むだけ)。TDnetの直近3日の決算短信のうち earnings.js に行がある会社を、まだ更新していないものだけ `inbox/earnings_due/日付.md` に書く(1回10件まで)。出典URLに開示日以降の日付が入っている会社は更新済みとして飛ばす(2月15日の日本全社の一括更新と二重にならない)。出た会社を `earnings.js` に足す・直すのは、短信と説明資料を読んで理由を確かめてから
- 売上ペース(年換算)の公式発表(2026/12/24追加): `site/data/runrate.js` の `RUNRATE`。決算の売上とは別物として、会社の概要(`runrateHtml()`)と「確かな版」に出る。公式発表のページを開いて本文で確かめた数字だけ、日付・出典つきで足す(報道だけのものは載せない)。古い数字は消さず過去の行として残す。足した・変えたときは共有リンクにも公開する。会社ごとに並べる一覧は `showRunrateList()`(同じファイル。数字の意味・発表日・注記つき)。毎週の開示ウォッチ(`sec_watch.py`)の最後に `scripts/runrate_watch.py` が動き、各社の公式ブログの新しい記事で売上ペースが出ていれば `inbox/runrate/日付.md` に候補を書く(知らせるだけ。自動では足さない)
  - 毎週火曜の開示ウォッチの回の最後に、売上ペースの候補を確かめて足し、`inbox/runrate/handoff.md` に引き継ぎを足す(新しい定期タスクは作らない。2026/12/27追加。手順は `docs/runrate_weekly.md`)
- TSMCの月次売上(2026/12/29追加): 毎週の開示ウォッチ(`sec_watch.py`)の最後に `scripts/tsmc_monthly.py` が動き、TSMCがSECに出す月次の売上報告(6-K)から `site/data/earnings.js` の tsmc に「【月次】○年○月の売上」の行を足す(足すだけ。前の月は残す。履歴は `inbox/disclosures/tsmc_monthly.json`)。理由は6-Kに無いので「説明なし」だが、台湾証券取引所のオープンデータ(openapi.twse.com.tw/v1/opendata/t187ap05_L。最新月だけ・会社が出す備考欄)に理由があればそれを原文つきで足す。鴻海・Quanta・MediaTek なども同じデータで読めるが、相関図に会社の図がないので足していない(図ができたら同じ形で足せる)。足したら `data/earnings.js` を共有リンクにも公開する。見張りの対象に ASML・Arm・Alibaba・Baidu も足した(2026/12/29。外国の会社の20-F・6-K)。**開示ウォッチの回では、この4社の新着の6-Kも読み、決算・役員の動き・大きな契約があれば要約に入れる**(契約残・設備投資の差分は単位が混ざるのでこの4社は対象外)
- 台湾の会社の相関図と月次売上(2026/12/29追加): 鴻海(foxconn)・Quanta(quanta)・MediaTek(mediatek)・Wistron(wistron)の図は index.html の `DATA.foxconn` など(半導体の図のグループ)。経営陣は会社の公式資料、AI企業との関係は両社の公式の発表で確かめた分だけ(報道だけのものは載せない)。月次売上は `scripts/twse_monthly.py` が台湾証券取引所のオープンデータ(最新月だけ・備考欄=会社の理由の原文)から `earnings.js` に足す(履歴は `inbox/disclosures/twse_monthly.json`。毎週の開示ウォッチの最後に動く)。Xiaomi・Lenovo・NAVER・Kakao・Hanmi・UMC は別スレッドで確認待ち
- 台湾の月次売上の一覧(メニュー「台湾の月次売上」、2026/12/29追加): `site/data/twmonthly.js`。データは持たず、開いたときに `EARN` の各社の「【月次】」の最新の行を前年比の順に並べる(会社は `TWM` に足すだけ)。台湾の会社は鴻海・Quanta・MediaTek・Wistron・Wiwynn・ASE(日月光投控)・Delta Electronics(キーは deltaelec)・Inventec とTSMC。各社の下の過去13か月の棒は `site/data/twmhist.js`(`scripts/twm_hist.py` が TSMCの6-Kと台湾証券取引所の月次の「当月・上月・去年当月」から作る。取れない月は空欄で、毎週の開示ウォッチの最後に増える。手で直さない)。`twmonthly.js` `twmhist.js` を変えたら共有リンクにも公開する。2026/12/29: ASEの20-Fで SPIL が持ち株100%と確認、Inventec–Quanta は取締役が共通(リン・ワンワン、Inventec議事録で確認)。TSMC・ASEの20-Fは顧客の名前を伏せているので、取引の線は足していない(推測で結ばない)。2026/12/29: 台湾8社に2026年7〜9月の四半期決算(売上・営業利益・純利益の増減と理由)を `earnings.js` に足した(TSMCは前から入っている)。会社の決算資料に理由が無いものは「説明なし」、前年の数字が公式に取れないものは報道ベースと書いた。大株主・子会社の持ち株比率は各社の年次報告書・20-F・公式サイトで確かめた分だけ図に足した(TSMC=VIS/GUC/SSMC・国家発展基金、鴻海=シャープ/Foxtron/Ennoconn、Quanta=Cianyu/バリー・ラム、Wistron→Wiwynn 35.46%、ASE=ジェイソン・チャン21.35%)。MediaTek・Delta・Inventecは公式資料の大株主が未確認。`scripts/twse_monthly.py` は新しい月を四半期の行の下に足す。2026/12/29続き: Wistron・Delta は前年の決算発表で前年の金額も公式に確認(Quantaだけ報道ベースのまま)。大株主は MediaTek(上位は2〜3%の小口ばかり)・Delta(DEICO 10.30%、Deltron 8.40%、タイ子会社63.08%)・Inventec(イェー・クオイー4.92%)を各社の2025年の年次報告書で確認して足した。「台湾の月次売上」に四半期(7〜9月)の売上と前年比の行と並べ替えを足した(`twmonthly.js` が EARN の四半期の行から作る)
- 1枚資料の台湾9社の月次売上の欄(2026/12/29追加): `docs/compute_deals_2026-11.html` の `<!-- TWM_START -->〜<!-- TWM_END -->` を、`scripts/compute_brief.py` が earnings.js の最新の【月次】の行から月が変わったときだけ書き直す(毎週火曜の1枚資料の回で動く。変わったら共有リンクに公開し直す)
- 契約残・設備投資の差分(2026/12/22追加): `scripts/metrics_watch.py` が、毎週の開示ウォッチ(`sec_watch.py`)の最後に自動で動き、SECのXBRLから米国の会社の契約残(RPO)と設備投資(有形固定資産の購入)を読んで、前の記録との差(新しく出た数字・あとから変わった数字)を `inbox/disclosures/metrics_diff/日付.md` に足す。記録は `inbox/disclosures/metrics_history.json`(足すだけ)。差分が出たら、1枚資料(`docs/compute_deals_2026-11.html`)の「会社別の一覧」を直す。日本の会社は対象外(決算短信を読んで手で足す)
- 決算資料・適時開示(IR)ウォッチ(2026/11/21追加): `python3 scripts/ir_watch.py` が日本(TDnet)・香港(HKEX)・シンガポール(SGX)の新着開示から、相関図にある会社の出資・買収・役員人事を拾い、PDFを開いて確かめたものだけ `inbox/ir/` に足す(買収・出資で相手が確実にとれたものは `inbox/money/日付-ir.json` にも)。SGXは取引所側が自動の取得を断るため今は読めない。くわしくは `docs/ir_watch.md`
- AI計算資源の契約まとめ(1枚資料、2026/11/18作成・11/19第2版): `docs/compute_deals_2026-11.html`。共有リンク https://claude.ai/artifact/Cs3yFwHEieKF4AhvAn18bu 。「上場の条件」(Anthropicの上場。1株83ドルは2026/11/18の S-1MEF で開示を確認。424B4 が出たら株数・金額を確かめ直す)と「開示ウォッチの新着」(`<!-- WATCH_START -->`〜`<!-- WATCH_END -->`)がある。新着は `python3 scripts/compute_brief.py` が inbox/disclosures/ から足す(足すだけ)。毎週火曜10:53の定期タスク「計算資源の1枚資料を更新 毎週」が実行して公開し直す

- 法的ページのひな形(2026/11/20追加): `site/legal/`(利用規約・プライバシーポリシー・特商法表記・お問い合わせ/訂正・削除)。`python3 scripts/legal.py` が `scripts/legal_config.json` から作る(何度動かしても同じ結果)。**ひな形・未確認**で、専門家の確認が済むまで `show_footer_links` は false のまま(各ページのフッターにリンクが出ない・noindex)。確認後に true にして `python3 scripts/legal.py`。フッターは各ページ末尾の `<!--LEGAL:START-->〜<!--LEGAL:END-->` の間だけ(毎朝の更新で消えたら legal.py を再実行)。空欄の項目はページ上で【要記入】の印のまま出る。`weekly.py` と `build-lab` の最後にも自動で動く

- 人物の写真(自由ライセンス、2026/12/19追加): `python3 scripts/portraits.py` が Wikimedia Commons から、CC0・CC BY・CC BY-SA・パブリックドメインの写真だけを `site/portraits/` に保存し、ライセンス・撮影者・ページURLを `site/data/portraits.js`(`PORTRAITS`)に書く(何度動かしても同じ・手で直さない)。ホームの「注目ニュース」のスライドが、見出しに人物名がある記事にこの写真と出典を出す。利用制限つき・ライセンス不明・撮影者不明は使わない。**`site/data/portraits.js` と `site/portraits/` を足した・変えたときは共有リンクのアーティファクトにも公開する**
- 人物の経歴の薄さ(2026/11/24追加): `python3 scripts/person_thin.py` が、説明文・経歴が薄い人物を知名度の高い順に `inbox/people_thin/` に書く(読むだけ)。確かめた経歴は `inbox/people_thin/fills/日付-x.json` に書き、`python3 scripts/person_fill.py` で各図に足す(足すだけ・何度動かしても同じ。`site/index.html` の `/*PF_DS_START*/` の間に出典が入る)。宿題リスト(`research_queue.py build`)にも上位10人が入る。くわしくは `docs/people_thin.md`

- 質問欄(右下「質問する」、2026/12/29追加): `site/data/ask.js`。答えの事実は相関図のデータ(`cmBuild()`の線+大株主の表 `htCollect()`)だけから(AIの記憶では答えない)。データに無いことは「載っていません」。出資は本人と会社を分け、出典・確かさの印・「過去」の印つき。AIの部分は `tools/cloudflare/ask/worker.mjs`(Workers: kigyo-ask、無料枠のみ・質問の読み取りだけ・1人1時間12回/全体1日300回・上限や失敗のときは検索だけに戻る・質問の文は保存しない)。置き直し: `python3 tools/cloudflare/ask/deploy_worker.py`。くわしくは `docs/ask_ai.md`。index.html の `<script src="data/ask.js">`(muskcommon.js の次の行)が毎朝の更新で消えたら戻す。足した・変えたときは共有リンクにも公開する
  - 2026/12/29追加: 国・業種の印は `site/data/hq.js`(足すだけ。米国=SECの提出会社情報と業種分類SIC、日本の上場=東証の33業種区分、そのほか各社の公式ページ。形は [名前, 国, 出典URL, ひとこと, [タグ]])。人物の「最近の動き」は更新記録+ニュース見出し(氏名が入るものだけ。姓だけは同じ姓の別人が図にいないときだけ)。
  - **自動試験 `npm run ask-test`(96問。今と過去の分け方・出典の決まりごと・自己確認つき)。`npm run check` の最後にも動く。質問欄を直したら必ず通す。データを足して答えが変わったら `scripts/ask_test.js` の cases に足す(消さない)。毎朝は見張り役(`watchdog.py`)の中で自動で動く(新しい定期タスクは作らない)。終了コード 2=期待した言葉のずれだけ(データが増えて変わっただけのことがある。「注意」)、1=今と過去・出典の決まりごと違反や別人の取り違え(「問題」)。公開サイトに対して動かすなら `ASK_URL=公開URL node scripts/ask_test.js`(規則だけの答えなので、AIの1日300回の枠は使わない)**

## 守ること
- 事実を足すときは、公式発表か信頼できる報道で確かめ、出典のURLを必ず付ける。うわさは入れない
- 数字が報道ベースや契約の上限のときは、そう書く
- 顔写真は、利用の権利(ライセンス)を確かめられたものだけ使う。Getty Images など権利表記のある写真は使わない
- 既存のデータは消さない。直すときは「いつ、何を直したか」が説明文でわかるようにする
- 色は必ずCSSの変数(`--active` `--invest` `--deal` など)を使い、ライト・ダークの両方で読めるようにする
- スマホの幅(390px)で横にはみ出さないこと。`npm run check` が確かめる
- 品質チェックの自動保留(2026/11/21追加): `scripts/quality_hold.py` の判定で「問題」(出典なし・日付が読めない・日付が未来)の候補は、`merge_inbox.py`(と `finds_map.py`・`exectl_auto.py`)が取り込まずに保留にし、理由を `inbox/quality/hold-日付.md` に足す。inbox/ の元ファイルは消さない・書き換えない。直す(出典・日付)か日付が来れば、次の回で自動で入る。月だけ・年だけの日付(2025-07 など)は問題にしない
- 調査エージェント一覧の「今朝動いたか」(2026/11/21追加): `scripts/agents_status.py` が inbox/ の当日ファイルなどから係ごとに判定して `site/agents/status.json` に書き、一覧ページが緑(動いた)・赤(記録なし)・灰(予定なし・時刻前・見られない)で出す。見張り役(watchdog.py)の最後に自動で動く。共有リンクに出すときは `agents/status.json` も files に足す

## Muse への引き継ぎルール（トークン節約）

- 作業を始めるときは、まずプロジェクト直下の `HANDOFF.md` を読んでください。ファイル全体を探索する前に、このメモで現状を把握することでトークンを節約できます。
- 作業を終えるとき、またはユーザーから「引き継ぎして」と言われたときは、`HANDOFF.md` を最新に更新してから GitHub に送ってください。
  - 書き方は短く。全体で100行以内が目安です。
  - コードそのものは貼らず、変更したファイル名を書いてください。
  - 「どこまで終わったか」「次にやること」「決めたこと」「注意点」は必ず埋めてください。
  - 分からない項目は推測で埋めず、空欄のままにしてください。
- 調査や下調べが重い作業（大きなファイルの読み込み、比較検討など）は、ユーザー経由で Muse に任せられる場合があります。その場合は無理に自分でやらず、「これは Muse に任せた方が節約になる」とユーザーに一言伝えてください。

## Obsidian との連携(2026/11/27追加)
- このリポジトリのフォルダは、そのまま Obsidian の保管庫(Vault)「ai-soukanzu」として開ける。Obsidian で書いたメモはここのファイルそのものなので、Claude Code もそのまま読み書きできる。くわしくは `docs/obsidian.md`
- 持ち主が Obsidian で書いた手書きのメモは `notes/` に置く。「メモを見て」と言われたら `notes/` を見る
- Claude Code が Obsidian 向けにメモを書くときは `notes/` に、1テーマ1ファイル・短く。関連するファイルは `[[ファイル名]]` でつなぐ(Obsidian でリンクになる)
- `notes/` 以外(site/ inbox/ など自動で作るもの)は Obsidian からは読むだけにする。手で直すと毎朝の更新とぶつかる
- `.obsidian/`(Obsidian の設定)は git に入れない

- 引き抜き調査(inbox/moves/)のさかのぼりをするときは、先に `inbox/moves/backfill_notes.md` を読む(検索の仕方の手順。2026/12/23追加)

- **毎朝の更新では、ニュース検索の最初に必ず `python3 scripts/pending_list.py` を実行し、署名待ちの各行を検索して `--touch` する(2026/12/28追加。抜けると見張り役が注意を出す)**
- 毎日更新の追加確認(2026/12/23追加): 共有リンクとの照合は `scripts/artifact_sha_check.py`(検証値で比べる)、署名待ちの続報の一覧は `docs/daily_update_followups.md`。毎朝の更新で、この2つを確認する
  - 署名待ちの運用(2026/12/24追加): ニュース検索のとき `python3 scripts/pending_list.py` と `--terms` の言葉でも検索する。調べた件は `--touch 名前の一部`(状況が変わったら `--moved 日付` も)、検索語の当たり外れは `--log 会社キー --hit|--miss --note 一言` で記録する。確定が公式か複数報道で確かめられたら `--draft` で UPDATES の1件分を出す。くわしくは `docs/daily_update_followups.md`

- 日本の資金調達係の検索のコツ(2026/12/23追加): `docs/jp_funding_search_tips.md`(extended検索・PR TIMESは prtimes.com で開く)

- まだ薄いところ調査(中国・韓国・欧州、毎週)の定点確認(2026/12/27追加): 作業の最初に `inbox/thin/followups.md` を読む。呉永輝氏の次の所属、Nscaleの資金・契約解除、Helsingの注意点が書いてある。新しい確認が取れたら、その行に日付を足す(足すだけ)

- 薄さ一覧の「非公開」の印(2026/12/28追加): `scripts/depth_rank.py` が上場していない会社に「非公開」の印を付け、深掘りの順番を決める「順番点」(薄さ−8点)を足した。薄さの数字と数え方は変えていない。上場の会社は `LISTED` に足す(足すだけ)。`inbox/depth/latest.json` に `private` と `order` が入る

- ニュースの元記事リンクの週1確認(2026/12/28追加): 毎日のリンク直し(9:47)の手順に、月曜だけ `python3 scripts/link_check_weekly.py` を足す(新しい定期タスクは作らない)。無作為に150件を開き、404・410の元記事を `inbox/linkcheck/日付.md` に印として書く。見出しは消さない・データは書き換えない

- 止まった日の取り戻し(2026/12/28追加): 毎日更新の最後に `python3 scripts/catchup_days.py --next` を動かし、出た日を1日・最大5件だけ、出典を開いて確かめたものに限って足す。終えたら `--done 日付 --note 件数`。新しい定期タスクは作らない。`docs/catchup_days.md`
- 韓国2社の仕上げ(2026/12/29追加): Samsung・SK hynix の2026年7〜9月の決算(増減と理由)は earnings.js に入っていた(公式発表で確認済み)。大株主を足した: Samsung=Samsung Life 8.6%・国民年金公団7.8%・Samsung C&T 5.0%(2025年末、株主総会資料)、SK hynix=SK Square 20.00%(2026/9/30、SECの6-K)。出典キーは sec_agm26・hy_6k26
- 大株主の推移(メニュー「大株主の推移」、2026/12/29追加): `site/data/holdtl.js`。データは持たず、開いたときに各社の図の出資の線のうち説明に【過去の持ち分】【時点】の記載があるものを会社ごとに表にする(株主・今/過去/時点・割合・出典)。推移を足すには図の線の説明に足す(`EDGE_NOTES`、`HOLDNEW` の拡張、またはDATAの線)だけ。ルートは `#hold` と `#hold/会社キー`。変えたときは共有リンクにも公開する
- 質問欄の補足(2026/12/29): 画面を英語などにすると固定の文言は英語(`ask.js` の AEN/trAsk。データの説明・出典は原文のまま)。英語の質問も種類を読み取る。見張り役の記録は試験の「新しく/前回から続く」の差分つき(`inbox/ask_test/latest.json`)で、ホームの見張り表示に「質問欄の試験」の専用の1行(緑=合格・黄=注意=言葉のずれ・赤=問題=決まりごと違反)が出る(`watchstatus.js` の `ask`)
- 質問欄の補足2(2026/12/29): 中国語・韓国語の固定の文言は `ask.js` の ATR(足りない文言は英語)。答えの終わりに「データの時点」(サイトの最終確認日=LAST_CHECK。各行の「時点」はその出資・数字を確かめた日で別のもの)を出す(`asofNote`)。試験に中国語・韓国語・日本語の表示の確認を足した
- 質問欄の補足3(2026/12/29): 固定の文言はスペイン語・フランス語・ドイツ語も(`ATR` の es/fr/de)。中国語(簡体字)・韓国語の質問も種類を読み取り、主な会社・人の別名(马斯克・英伟达・엔비디아など)は `ALIAS`。出資の線の「時点」(年)は `investsrc.js` の `INVSRC` の7番目に年を書くと、出典で確かめた年として入る(すでに年がある線は変えない。index.html の `applyInvSrc`)。時点のない行の数え方は、質問欄で「時点の記載なし」の出る行
- 時点の記載なしの行を減らす作業(2026/12/29): `investsrc.js` の `INVSRC` の7番目(年)に、出典のページで確かめた年を足す(足すだけ。すでに年がある線は変えない。出典キーは `y_` で始まる)。売却などで終わったと出典で分かるものは、ひとこと(4番目)を `【過去の持ち分】` で始める(「過去」に分かれる)。進み具合は `node scripts/ask_test.js` の「時点の記載なしの行」(見張りの記録にも出る)。残りはソフトバンク(Oyo・Kavak・Fanatics・Opendoor・Grabなど)・Microsoft(Databricks・Adept・Figure AIなど)・NVIDIAの出資先
- 時点の記載なしの行の補足(2026/12/29): 質問欄で「時点の記載なし」の出資・数字には薄い点線の印が付く(文字は変えない。`ask.js` の `ask-nodate`)。Anthropicの株主は出典のページに「最初の出資」や「新規の投資家」と書いてあるものだけ年を足した(Spark・Menlo・Lightspeed・GIC・Coatue)。取り込み(`merge_inbox.py`)は、出典(src)がない行に加え、項目にもファイルにも日付(時点)が無い行も `quality_hold.hold_reason(need_date=True)` で確認待ちに置く(`inbox/quality/hold-日付.md` に理由。元ファイルは消さない。日付か出典を足せば次の回で自動で入る。2026/12/29時点で該当は0件=毎朝の取り込みは止まらない)
- マスク・NVIDIAの出資先の年(2026/12/29): X(Twitter)は2022年10月にマスク氏が買収(SEC 8-K)→2025/3/28にxAIがXを買収→2026/2/2にSpaceXがxAIを買収(SpaceXの10-Q、2026/10/22)。マスク氏本人の直接の保有は【過去の持ち分】にし、SpaceX・SpaceX AI→X Corp.の線に年を足した。Swarm TechnologiesはSpaceXが2021年に買収(FCC提出書類。マスク氏本人の出資ではない)。NVIDIAの出資先は、出典に「新規」「最初」と読めるものだけ年を足し、既存の出資者としての参加(VAST・Runway・OpenEvidence・Skild・Adept・Applied Compute)は出典だけ足して年は空欄。Lepton AI・Kumo AIの買収は報道ベース(NVIDIAの公式発表は未確認)。見張り役(`watchdog.py`)に「取り込みの確認待ち」の1行(`hold_rows()`。0件ならOK、あれば注意)を足した
- ソフトバンク・Microsoftの出資先の年(2026/12/29続き): Ola Cabs 2014(SoftBank公式)・GungHo 1999(年次報告書。2013年に子会社化、2015年に持分法適用会社)・Boston Dynamics 2017(2021年にHyundaiへ約80%を売却し約20%を保有)・Vision Fund 2017・Perplexity 2024(報道ベース)・PaytmはVision Fund公式ページで「売却済み」(過去)。Microsoftは FASA 1999・Databricks 2019(報道ベース)・Figure AI 2024を足し、Adeptは出典だけ。確かめられなかった(Animoca・ByteDance・Alphabet・Oracle・Sequoia・Tencent・betfair・SoftBank Telecom・Meta・NTT DoCoMo・MS NOW・Xbox Game Studios・Yupi・3DO・IDT)は空欄のまま。画面の「時点の記載なし」には理由の注釈が付く(出典あり=「出典に年の記載なし」、出典なし=「出典を確かめ中」。`ask.js` の `row()`)
- 株主と出資先の向き(2026/12/29): 質問欄(`ask.js` の `markRev`)は、出典のない出資の線のうち、(N)相手が株主名簿の名義(信託口・カストディ・Master Trust・Nomura Securities Co Ltdなど)、(R2)逆の向きに出典つきの線がある、(R3)逆の向きの線もあり相手がVC、(R4)相手がVCで自分は出資者でない、のものを「向きが逆の疑い」として出資先・出資者の一覧から除き、答えの終わりに理由つきで出す。元のデータ(線)は書き換えない・消さない。2026/12/29時点で19本(Master Trust Bank・Custody Bank・Nomura Securities・Founders Fund・Accel・Lux・Thrive・Baseline・Sequoiaなど)。試験(`ask_test.js`)に「株主と出資先の向き」を足した(名義が出資先に残っていたら問題)。判定の言葉は `REV_NOM` `REV_VC`。出典を足した線は除かれない
- 向きが逆の疑いの線を全画面で注記(2026/12/29続き): 決まりは `site/data/common.js` の `cmMarkRev`(質問欄・出資の一覧・本体で共通)。質問欄は答えから除いて理由つきで別に出す。出資の一覧は行を残して「⚠ 向きが逆の可能性」を付ける。本体の相関図は、該当の線の説明の終わりに「(向きの確認: …)」を足す(`index.html` の `applyRevNote`。線は消さない・向きも変えない)。対象の一覧は `site/data/revlines.js`(`node scripts/rev_export.js` で作る。手で直さない)。**データを足して判定が変わったら `node scripts/rev_export.js` を実行し、`data/revlines.js` と `data/common.js` `data/invest.js` `data/ask.js` を共有リンクにも公開する**(試験が「注意」で知らせる)。公式資料で正しい向きが分かったものは `investsrc.js` に正しい向きの線を足した(Founders Fund→Credit Karma・Flock Safety、Baseline→Xobni、Lux→Benchling、Accel→Scale AI)。ソフトバンクの大株主の表に、日本マスタートラスト信託銀行(信託口)16.29%・日本カストディ銀行(信託口)6.31%(2026/9/30、半期報告書)を足した(`HOLDNEW`、出典 `sbg_h26` `sbg_ir_own`)。ソフトバンク→Sequoia Capital・LINEヤフー→ブーストキャピタル・Scale AI→Thrive Capital などは公式資料で向きを確かめられず、除いたまま
- 向きの確認の仕上げ(2026/12/29): 試験(`ask_test.js`)に、国別・業種別の「出資している企業」と2社の答えで、株主名義(Master Trust・Custody Bank・Nomura Securities Co など)や向きが逆の疑いの相手が本体の一覧に残っていないかの確認を足した(6問)。Scale AI は公式ブログ(2024/5/21 シリーズF)でAccel・Founders Fund・Thrive Capital が出資者と確認できたので、正しい向きの線を `investsrc.js` に足した(最初の出資年は未確認)。ソフトバンク→Sequoia Capital・LINEヤフー→ブーストキャピタル・Heroku/Xobni→Baseline の一部は公式の一覧で向きを確かめられず、除いたまま。見張り役(`watchdog.py` の `revlines_rows()`)が毎朝 `node scripts/rev_export.js` で `site/data/revlines.js` を作り直し、変わったら「注意」で知らせる(変わったら `data/revlines.js` を共有リンクにも公開)。新しい定期タスクは作らない
- 質問欄の「本人か会社か」の絞り込み(2026/12/29): 人への出資の質問で「個人として」「本人だけ」と聞くと本人の出資だけ、「会社の出資だけ」と聞くと経営する会社の出資だけを出す(省いた側は注記で知らせる。`ask.js` の `ownOnly`/`coOnly`)。試験に2問足した。年の足し方の続き: OpenAI→Astral・Promptfoo・Ona(2026、公式発表)、SoftBank Vision Fund 2→Klarna(2021、Klarna公式)、Vision Fund→Nuro(2019、Nuro発表)・Opendoor(2018、報道ベース)を `investsrc.js` に足した。Tencent・Alphabet・Oracle・Meta・Fujitsu・Toshiba・Chime・Grab など公式で確かめていない行は空欄のまま
- 「本人だけ/会社の出資だけ」の注記は英語・中国語・韓国語の表示にも対応(2026/12/29。`ask.js` の AEN/ATR に足した)
- 「本人だけ/会社の出資だけ」の注記はスペイン語・フランス語・ドイツ語にも対応(2026/12/29)
- 出資の一覧の「出資者: すべて/個人だけ/会社・ファンドだけ」(2026/12/29): `invest.js` の `invWho`。合成した図の点には個人の区別がないので、名前の形(カタカナ名・漢字2〜4字・英字2〜3語で、会社の言葉を含まないもの)から目安で分ける(`invIsPerson`)。「出資している」の欄だけに効く。質問欄の答えの終わりに、その答えの行のうち公式・開示で確かめた割合を1行で出す(`ask.js` の `cfRatio`。出た行の確かさの印を数えるだけ)。**`data/invest.js` `data/ask.js` を共有リンクにも公開する**。画面の見本は /mnt/project-files/screens/
- 出資の一覧の仕上げ(2026/12/29): 個人の判定は、人物カード(PERSONAL)・人の点の名前に一致すれば確実に個人、それ以外は名前の形の目安(`invPersonSet`/`invIsPerson`)。人を選ぶと「出資している先」に「本人の出資だけ/経営する会社の出資も見る」の切り替えが出る(`invCo`・`invCoHtml`。会社の出資は本人の出資と分けて出す)。名前がぴったり同じ点が2つあるときは線の多い方を選ぶ(`common.js` の `cmFind`)。2026/12/29に共有リンクへ `data/ask.js` `data/hq.js` `data/revlines.js` `data/common.js` `data/invest.js` `data/investsrc.js` を公開(ask.js・hq.js・revlines.js は共有リンクに無かった。以後は artifact_publish_plan.py で差分を出す)。画面の見本は /mnt/project-files/screens/
- 共有リンクへの出し忘れの確認(2026/12/29): `scripts/publish_record.py` と記録 `inbox/publish/published.json`(パス→検証値)。見張り役(`watchdog.py` の `publish_rows()`)が毎朝、index.html が読み込む `data/*.js` と index.html を記録と比べ、記録に無い(新しいファイル)・中身が違うものを「注意」で知らせる(新しい定期タスクは作らない・読むだけ)。**共有リンクに出したあとは、`list_files` の結果(JSON)を保存して `python3 scripts/publish_record.py --confirm その.json` を実行する。共有リンクに実際にあって中身が手元と同じファイルだけ記録に足され、出せなかった・共有リンクに無い・中身が違うものは記録されず「出し忘れ」のまま残る(2026/12/29。公開が失敗したファイルに記録が付かない)。毎朝の公開の手順(`artifact_publish_plan.py`。終わりに案内が出る)のあとに必ず行う。手で足すときだけ `--seed`**。共有リンク側のファイルは消さない・足りないものを足すだけ。記録は2026/12/29に、共有リンクと同じと確かめた状態で作った
- 個人の判定の見直し(2026/12/29): 名前の形の目安は、漢字だけの名前は使わず(会社名が多いため)、カタカナ名(・つき・6字以上)と英字2〜3語に絞り、会社の言葉(`INV_CORP`。Global・Catalyst・テクノロジ・ファンドなど)を含むものは会社とした。確実な個人は人物カードと人の点の名前の一致。誤りを見つけたら `INV_CORP` に言葉を足すだけ
- 「日本のAI企業」の答え(2026/12/29): 国・AIの印がある会社は4社(Sakana AI・PKSHA・Preferred Networks・TURING。後の2社は公式の会社概要で所在地とAI事業を確かめて `hq.js` に足した)。少ない主な理由は、相関図に「出資者の線がある日本のAI企業」がまだ少ないこと(印がないAI企業は海外の会社ばかり)。日本のAI企業(ABEJA・Stockmark・Rinnaなど)は、相関図に点と出資の線を足すところから進める。見張り役(`watchdog.py` の `publish_rows()`)は出し忘れの一覧を `inbox/publish/pending.txt` にも書く(出し終えて記録が付けば消える)
- 日本のAI企業の出資(2026/12/29): 会社自身の公式発表で確かめた4件を `inbox/money/2026-12-29-jpai.json` に足した(KDDI→ELYZA 2024/3 43.4%、ポラリス→ストックマーク 2024/10 45億円、ジャフコ・SBIインベストメント・ALL STAR SAAS FUND→カラクリ 2023/2 10億円。SB Intuitionsはソフトバンク株式会社100%だが、相関図ではソフトバンク株式会社とソフトバンクグループが同じ点にまとまるため取り違えを避けて足していない)。相関図の点になるのは出資者側に図がある線だけ(KDDI→ELYZAは出る。ストックマーク・カラクリは「調査の新着」に出る)。`merge_inbox.py` を動かすと relnews.js・gnews_map.json・index.html・inbox/gemini/usage.jsonl も書き換わるので、手作業で動かしたときは finds.js 以外を `git checkout` で戻す
- ソフトバンク株式会社(通信)の点を分けた(2026/12/29): 以前は `common.js` の別名 `o:ソフトバンク`→ソフトバンクグループ のせいで、通信のソフトバンク株式会社の図(sbcorp)の中心がソフトバンクグループと同じ点にまとまり、sbcorp の取締役・LINEヤフー・PayPay の線がグループのものに見えていた(約13本)。`cmBuild` で sbcorp の中心だけ別の点 `o:softbankcorp`(表示名「ソフトバンク株式会社(通信)」)にした。ほかの図の「ソフトバンク」「ソフトバンク株式会社」の書き方は今までどおりソフトバンクグループ(別名は消していない)。各図の元データは変えていない。SB Intuitions(100%、公式)は通信のソフトバンク株式会社の線として出る
- 日本のAI企業の図(2026/12/29): ストックマーク・カラクリの小さな図(`stockmark` `karakuri`)を index.html に足した(中心だけ。経営陣は未確認なので載せていない)。出資者(ポラリス・ジャフコ・SBIインベストメント・ALL STAR SAAS FUND)は `inbox/money/2026-12-29-jpai.json` から調査タスクの仕組み(applyFinds)が点と線にする。`hq.js` に日本・AIの印も足した
- 質問欄の「日本のAI企業の一覧」(2026/12/29): 国・業種・AIの印の言葉と「一覧・教えて・どんな」などがあり、会社の名前も出資の言葉もない質問は、`ask.js` の `listAnswer` が印のある会社を出資者の数(公式・開示で確かめた数つき)の多い順に出す。印がない会社は含めない(推測しない)。試験に1問足した(99問)
- 日本のAI企業の図の続き(2026/12/29): 公式サイトの会社概要・役員一覧で確かめて、ABEJA(`abeja`)・エクサウィザーズ(`exawizards`)・SB Intuitions(`sbintuitions`)の図を足し、ストックマーク・カラクリの設立年(2016年)と役員(林達・有馬幸介/小田志門・中山智文・井上彰)も足した。国・AIの印は `hq.js` に足した。上場会社(ABEJA・エクサウィザーズ)の大株主は別の作業なので触っていない。rinna は公式ページで所在地・役員が確かめられず見送り(確かめられたら同じ形で足す)。質問欄の「日本のAI企業の一覧」は10社になった
- 日本のAI企業の図の続き2(2026/12/29): ELYZA(`elyza`。2018年9月設立、取締役5人。公式の会社概要)とLightblue(`lightblue`。2018年1月創業、園田亜斗夢。公式の会社概要)の図を足した。Lightblueの出資は、2022/4/21の公式お知らせ(うるる・清水建設を引受先とする約1.5億円)を `inbox/money/2026-12-29-jpai.json` に足した。rinna は検索で設立年や会社の状況が食い違い(2020年設立の登記と2023年設立の情報が混在)、公式ページが読めないため見送り
- 日本のAI企業の図の続き3(2026/12/29): LayerX(`layerx`。2018年8月設立、CEO福島良典・CTO松本勇気)の図と、2025/9/2のシリーズB(総額150億円。TCV主導、三菱UFJ銀行、三菱UFJイノベーション・パートナーズ、Coreline Ventures、ジャフコ グループ、Keyrock Capital Management、JPインベストメント)を、LayerX公式発表で確かめて `inbox/money/2026-12-29-jpai.json` に足した。rinna: 国税庁の法人番号公表サイトでは法人番号2010701039417・2020年6月18日指定・本店は渋谷区まで確認できたが、別の登記情報には2026年6月の解散の記載があり、公式の発表では確かめられないため見送りのまま
- 日本のAI企業の図の続き4(2026/12/29): 各社の公式発表(PR TIMESの会社自身のリリース)で確かめて、SparkPlus(2024/2設立。Deep30)・NeurestX(2026/4設立。日本ディープラーニング協会)・カサナレ(2022/8設立。グローバル・ブレイン7号8号F投資事業有限責任組合・KDDI Open Innovation Fund V)・Upstage(Amazon・AMDのシリーズBブリッジ。発表では本社の国が確かめられず国の印なし)の図と出資を足した。会社自身の発表の出資も足した: ダイキン工業・トプコン→ABEJA(2018/6/29)、三井住友フィナンシャルグループ→エクサウィザーズ(2026/3/31、53億9,575万円、議決権比率10.00%)。ABEJA・エクサウィザーズの大株主の表(別の作業)には触っていない
- 日本のAI企業の図の続き5(2026/12/29): 各社自身の公式発表で確かめて、GenerativeX(シリーズA約6.5億円、2026/6/1)・nocall(シリーズA約8億円、2026/9/11)・Atsumell(プレシリーズA1.83億円、2026/11/17)・CFOne(プレシリーズA1.7億円、2026/6/19。みずほ銀行は融資なので出資者に入れていない)の図と出資者を足した。Upstageは2024/4/16のシリーズB(SK Networks・KT・Korea Development Bank・Shinhan Venture Investment・Hana Ventures・Mirae Asset Venture Investment・Industrial Bank of Korea・SBVA・Primer Sazze・Company K・Premier Partners)とKDB(2025/8のブリッジ)を公式発表で足した。エクサウィザーズ←NTTコミュニケーションズ(現NTTドコモビジネス、2025/5/28、金額は発表の本文に記載なし)も足した。すべて `inbox/money/2026-12-29-jpai.json`
- 日本のAI企業の図の続き6(2026/12/29): 各社自身の公式発表で確かめて、RevComm(シリーズB 33.5億円の出資と融資の合計。出資者はSMBC－GBグロース1号・WiL・KDDI Open Innovation Fund 3号・新生ベンチャーパートナーズ1号・Salesforce Ventures。融資の福岡銀行・スタートアップ・デットファンド2号は入れていない)・燈(三菱電機50億円)・ディグロス(シリーズA 3億円)・FLUX(シリーズC 60億円)の図と出資者を足した。図の名前は「燈」だけにした(括弧つきだと、すでにある「燈」の点と別の点になるため)。SparkPlusは公式サイトで取締役 黒田愛・事業戦略顧問 橋口剛を足し、所在地は公式サイトの本郷6丁目17-9にした。NeurestXは公式サイトに創業メンバーの記載がなく、追加なし
- RevCommの出資者の年(2026/12/29): 公式発表で確かめて足した。2020/5 WiL(シリーズA1st)、2020/10 セカンドクローズ10社(NTTドコモ・ベンチャーズ、KDDI OIF 3号、新生企業投資、Sony Innovation Fund by IGV、ALL STAR SAAS FUND、ディープコア、DNX Ventures、博報堂DYベンチャーズ、三菱UFJキャピタル、ミロク情報サービス)、2024/7 プレシリーズB(Sony・WiL・ALL STAR・Salesforce Ventures・tb Innovations。融資の金融機関は入れない)。年なしだった ソニー・イノベーションファンド・dnxcapital・グローバル・ブレインは `investsrc.js` で年と出典を足した(出典キー y_rc_a2・y_rc_gb)。RevCommの図に CAIO 橋本泰一(2026/7/23公式発表)を足した。GenerativeX・FLUXの公式会社概要は新しい役員の記載なし
- ABEJA・エクサウィザーズの大株主(2026/12/30): `HOLDNEW` に足した。ABEJA=有報(2026/8/31現在。SOMPO Light Vortex 16.87%・岡田陽介13.74%・ヒューリック4.31%・インスパイア・インベストメント2.79%、出典 abeja_yuho26)、エクサウィザーズ=半期報告書(2026/9/30現在。SMFG 9.96%・ベータカタリスト8.53%・坂根裕3.94%ほか、出典 exa_h26)。信託口の名義は入れていない。RevCommのCXO重城聡美(前CPO)・CPAO乾将豪を公式発表(2026/7/23)で足した
- PKSHA Technologyの大株主(2026/12/30): 有報(2026/9/30現在)の上野山勝也30.76%・山田尚史6.96%・JPモルガン証券2.48%・日本証券金融1.64%・SBI証券1.46%・松尾豊1.27%を HOLDNEW に足した(出典 pksha_yuho26。信託口・トヨタ・LUCE Capital は図に既にあるか名義のため足さず)。試験にABEJA・PKSHAの大株主の問いを足した(101問)
- LINEヤフーの筆頭株主(2026/12/30): A Holdings 62.3%(半期報告書 2026/9/30現在、出典 ly_h26)を HOLDNEW に足した。信託口は入れていない。ラクスルは最新の有報が見つからず(検索で出たのは別会社のラクス)見送り。A Holdingsの出資元(SoftBank・NAVER)の比率は公式資料で未確認のため注記していない。試験は103問(トヨタ・PKSHAの株主側の問いを足した)
- 「〇〇が出資している企業は?」の向き(2026/12/30): `ask.js` の `intentOf` で、「が出資している企業」(「に」「誰が」でないもの)は出資先(out)にした。それまでは「出資している企業は」が株主(in)の規則に先に当たり、トヨタの株主が答えに出ていた。大株主の表にある株主(信託口などの名義を除く245名)で「〇〇が出資している企業は?」を試し、243名は表の会社が答えに出た(BlackRock・State Streetは件数が多く25件で切れる=「ほか○件」)。トヨタ→PKSHA(有報の大株主2.49%)は `investsrc.js` に出典を足した(年は未確認)。試験は104問
- A Holdingsの株主(2026/12/30): 親会社等状況報告書(2026/3/31現在、出典 ahd_h26)で、ソフトバンク株式会社50.00%・NAVER Corporation 42.25%・NAVER J. Hub 7.75%(NAVER側合計50.00%)。LINEヤフー←A Holdings の行の説明に足した。ラクスルは2026/5/29に上場廃止(R1株式会社の公開買付け)のため、有報の大株主は足さない
- A Holdingsの株主の線(2026/12/30): LINEヤフーの図に、ソフトバンク株式会社(通信)→A Holdings 50.00%・NAVER→A Holdings 42.25%+7.75% の出資の線を足した(親会社等状況報告書、出典 ahd_h26)。`common.js` の別名に `o:ソフトバンク株式会社通信`→`o:softbankcorp` を足し、ソフトバンク株式会社の点に集まる(SBG本体とは別)。ラクスルの図の説明に【上場廃止】(2026/5/29、公式IR)を足した(点や線は消していない)。試験は106問。BlackRockなど件数が多い株主は「半導体企業」「国=日本」などの条件を付けると絞れる
- 「ソフトバンク」への答えと上場廃止の印(2026/12/30): 質問欄で「ソフトバンク」「ソフトバンク株式会社」と聞くとソフトバンクグループとして探すので、答えの先頭に「これは親会社のソフトバンクグループの答え。通信会社は『ソフトバンク株式会社(通信)』と聞く」と一言出す(`ask.js`)。上場廃止の印は公式の開示で確かめた会社だけ、点と線は消さずに説明に【上場廃止】と日付を足す: ラクスル(2026/5/29)・東芝(vc_toshibaの図、2023/12/20、JPXの発表と東芝IR)。試験は109問
- 上場廃止の印の拡張(2026/12/30): 日本取引所グループの上場廃止銘柄一覧(公式。jpx.co.jp/listing/stocks/delisted/)の2020年以降と、相関図の日本の会社(JPCOの証券コード173社・図の会社名)を、会社名と証券コードの両方で照合した。合ったのはＳＢＩ新生銀行(8303、2023/9/28に上場廃止)だけで、2025年12月にプライム市場へ再上場しているため印は付けていない。ラクスル(4384、2026/5/29、MBO)は一覧とも一致。質問欄は、ラクスル・東芝を聞かれたら答えの先頭に【上場廃止】の一言を出す(`ask.js` の `DELISTED` に足すだけ。会社名とコードが公式の一覧と合うものだけ)。試験は112問
- 答えの「データの時点」の一言(2026/12/30): 答えの行に「(日付、出典で確認」と書いてあるものの中で一番新しい日と行数を出す(`ask.js` の `latestChk`)。上場廃止の一言と合わせて試験は112問
- 上場廃止の見張りと7言語(2026/12/30): 見張り役(`watchdog.py` の `delist_rows()`、新しい定期タスクは作らない)が毎朝 `scripts/delist_check.py` で日本取引所グループの上場廃止銘柄一覧(公式)と相関図の日本の会社を、会社名と証券コードの両方で照合し、新しい該当があれば「注意」で知らせる(読むだけ。印は公式の発表を開いて確かめてから `ask.js` の `DELISTED` と `delist_check.py` の `KNOWN` に足す)。【上場廃止】・ソフトバンクの一言・確認日の一言は、日本語・英語・中国語・韓国語・スペイン語・フランス語・ドイツ語で出る(答えは日本語のまま作り、表示の翻訳で言語を直す。試験は日本語)。合併・社名変更で今は別の名前の会社は、JPXの一覧との照合では新しい該当なし(2026/12/30)
- 米国の上場廃止の照合と未上場の日本のAI企業(2026/12/30): `scripts/delist_check.py` の `us_check()` が、`sec_watch.py` の見る会社のSEC提出書類に Form 25・25-NSE・15 が出ていないかを見て、見張り役(`watchdog.py` の `delist_rows()`)が毎朝知らせる(SEC_UAが無いときは見ない)。Slack(CIK 1764925)は2021/7/21の Form 25-NSE・8-K(項目2.01)・2021/8/2の Form 15-12B をSECの提出書類で確かめ、質問欄に【上場廃止】の一言を出す(7言語、`ask.js` の `DELISTED`)。上場廃止の一言には「株主・出資の表は上場していた時点のものを含みます」を付ける。Cymer(ASMLが2013年に買収)はSECの検索が使えず未確認で見送り。日本の未上場AI・ロボット企業を公式発表で足した: Mujin(2011/7設立。シリーズC 2023/9/5・D 2025/12/2・D追加 2026/12/22)・Telexistence(2017/1設立。シリーズA 2018/11/28・A2 2021/6/15)・TURING(2021/8創業。シリーズA 2025/11/17・追加 2026/7/6)・Rapyuta Robotics(2014/7設立。シリーズC 2022/4/20・東銀リース 2024/3/29・ひろぎんキャピタル 2025/6/4)。出資は `inbox/money/2026-12-30-jpai.json`、図は index.html の mujin・telexistence・turing・rapyuta、国・AIの印は hq.js。融資(銀行・デットファンド・日本公庫)は出資者に入れていない。Ridge-iは東証グロース上場(5572)で未上場ではないため対象外。ZENKIGENは公式の資金調達の発表が見つからず見送り。試験は116問
- 日本のAI・ロボット企業の続き(2026/12/30): 役員を公式ページで足した(TURING=田中大介COO・盛島正人CFO・山本良蔵社外取締役・雨越仁監査役・山口祐CTO・徳地佑悟CSO、Telexistence=舘暲会長、Rapyuta Robotics=廣川裕司社外取締役。Mujinは役員ページが読めず創業者2人のまま)。出資は `inbox/money/2026-12-30-jpai2.json`: Kotoba(2025/6/30シード2・2026/6/24追加)、Solafune(2026/3/10シリーズA)、Preferred Robotics(アマノ2021/11/26・旭化成ホームズと三井住友銀行2022/3/22)、Preferred Networks(2024/12/23 ファーストクローズ)。融資は入れていない。見張りの米国照合(`us_check`)は外国の会社(TSMC・ASML・Arm・Alibaba・Baidu)も対象(Form 25・15F)。試験は118問
- 日本のAI企業の続き2(2026/12/30): Flyle(2020/2設立。シリーズA 2026/10/7)・JAPAN AI(2023/4設立、ジーニーの子会社。シリーズC 2026/5/29・ジーニー株主)・Black AI(2026/2設立。インキュベイトファンド 2026/11/25)を公式発表・公式サイトで足した(`inbox/money/2026-12-30-jpai3.json`、図 flyle・japanai・blackai、hq.js)。Channel Corporation(2026/12/3 約35億円。Atinum・KRAFTON・Kiwoom)は設立年が公式で確かめられず見送り。OpenAI Foundation→OpenAI に年2025と出典(OpenAI公式「Our Structure」、再編完了時点で26%)を足した(`investsrc.js` の `y_oa_struct`)。試験は120問
- 日本のAI企業の役員の続きと年(2026/12/30): JAPAN AIに執行役員3人(Yuyang Lan CTO・池田賢司・飯田海道。公式の役員紹介と2025/4/9の発表)、Kotobaに笠井淳吾CTO(2025/6/30の公式発表)、Solafuneに上地練CEO(2026/3/10の公式発表)を足した。NVIDIA→Cohere に年2023(Cohere公式ブログ、2023/6/8 シリーズC)を足した(`y_nv_cohere`)。Mistral・Anthropicの投資家は、公式の発表に最初の出資と書いてあるものが確かめられず空欄のまま。Mujinの役員ページとChannel Corporationの設立年は公式で確かめられず見送り
- 質問欄の一覧と直近の一言(2026/12/30): 「日本のAI企業を直近の調達が新しい順に教えて」のように「直近・最近・新しい順・新着・いつ」を入れると、国・業種の一覧が直近の出資の日付順になる(日付は出資の線の説明に `2026-12-22` の形で入っているものだけ。「確かめた日」の `2026/12/30` の形は数えない。日付のない会社は後ろ。各行に「直近の出資の記録: 日付」)。答えの終わりの「データの時点」の下に「最近足した内容」を7言語で出す(`ask.js` の `RECENT` の先頭に足すだけ)。Anthropic←ICONIQ・Altimeter に年2025(Anthropic公式のシリーズF、2025/9/2。それ以前の参加は未確認と明記)。Mistral・Anthropicの残りは公式で最初の出資が確かめられず空欄。試験は121問
- 質問欄の絞り込みと履歴(2026/12/30): 一覧の質問に「公式で確かめた/公式だけ/確かめた出資だけ」を入れると、公式・開示で確かめた出資者がいる会社だけに絞り、その数の多い順に並べる(外した数は注記)。「最近足した内容」「足した履歴」と聞くと、足した内容の記録(`ask.js` の `RECENT`、足すだけ)を新しい順に出す。Mistralの最初の出資者の年は、出資者側の公式発表が見つからず(見つかったのは報道のみ)空欄のまま。試験は123問
- 質問欄の続き(2026/12/30): 「直近の調達が新しい順で、公式で確かめたものだけ」のように両方を言うと、日付順を先にして公式で確かめた会社だけに絞る。「最近足した内容」には足した会社の数(`RECENT` の `n`)も7言語で出す。Mistralの最初の出資者の年: 公式のシリーズAのページは見つからず(mistral.ai の公式ページはシリーズC・Dのみ。Dは Samsung が主導、NVIDIA・Lightspeed・Salesforce Venturesが参加と書いてあるが最初の出資ではない)、空欄のまま。試験は124問
- 質問欄の続き2(2026/12/30): 一覧の質問に「大株主の表で確かめた」を入れると、開示書類の大株主の表(`htCollect`)に載っている会社だけに絞る(外した数は注記)。「最近足した内容」には出典の件数(`RECENT` の `s`。2026/12/30分は取り込んだ出資の出典ページ21件)も7言語で出す。Microsoftの時点の記載なし6行(MS NOW・Xbox Game Studios・Yupi・The 3DO Company・IDT Corporation。Adeptは出典あり)は、公式の開示・発表で年を確かめられず空欄のまま(見つかったのは報道のみ。IDTはTelewest株をMicrosoftから買った側の報道で、向きが逆の可能性がある。MSNBC.comの50%持分は2012年にNBCへ売却と報道されたが公式は未確認)。試験は125問
- 日本のAI企業の大株主の表(2026/12/30): ABEJA・PKSHA・エクサウィザーズの `HOLDNEW` の行の説明の終わりに `【時点】割合(日付)(開示書類の大株主の表)` を足した(大株主の表 `htCollect` は説明に【時点】のある行だけ拾うため。事実は元の行と同じ)。質問欄の「大株主の表で確かめた」の絞り込みで3社が出る。Microsoft→IDT Corporation・MS NOW の線(Wikidata由来)の説明に、向き・時点が未確認と分かる注記を `EDGE_NOTES` で足した(線は消していない)。試験は127問
- 共通の大株主・履歴・年(2026/12/30): 質問欄で2社を聞くと、開示書類の大株主の表(`htCollect`)に2社とも同じ名前で載っている株主を「共通の大株主」で出す(信託口などの名義は除く。表に会社が増えれば自動で対象になる。日本のAI企業の大株主の表は ABEJA・PKSHA・エクサウィザーズの3社)。「最近足した内容」の履歴に2026/12/29分(会社20社)を足した(`RECENT`)。ソフトバンクグループ→SoftBank Telecom に年2004(ソフトバンク公式の2004/5/27の発表。日本テレコムの100%取得)を足した。ソフトバンク株式会社(通信)・Animoca・ByteDance・Alphabet・Oracle・Tencent・betfair・Meta・Softbank Capital・NTT DoCoMo・Fujitsu は公式で最初の出資年を確かめられず空欄のまま。試験は128問
- 質問欄の続き3(2026/12/30): 「〇〇が大株主の会社は?」「〇〇が大株主として載っている会社」は、その株主が大株主の表に載っている会社の一覧(出資先 out)として答える(`ask.js` の `intentOf`)。質問欄を開いたときの案内の終わりに「最近足した内容」を1行出す。大株主の表に、公式の資料で割合を確かめた未上場の2社を足した(`EDGE_NOTES` に【時点】: KDDI→ELYZA 43.4%・KDDI Digital Divergence 10.0%=KDDI公式2024/3/18、ソフトバンク→SB Intuitions 100%=公式の会社概要)。Preferred Networks・Sakana AIなどは図に出資の線が無く、公式で割合を確かめられていないため足していない。上場の日本のAI企業はABEJA・PKSHA・エクサウィザーズの3社(表に載せ済み)。試験は130問
- 質問欄の続き4(2026/12/30): 名前が見つからないとき、質問と3文字以上同じ並びがある点の名前を、つながりの多い順に3つまで「近い名前の候補」として出す(`ask.js` の `nearNames`。答えは出さず候補だけ)。一覧の質問に「大株主の割合が大きい順」を入れると、大株主の表にある一番大きい割合で並べる(表にない会社は後ろ。各行に割合と株主名)。Sakana AIの出資者20社(2025/11/17のシリーズB、Sakana AI公式。割合は記載なし)とPreferred Networksの出資者8社(2025/4/30・6/30のエクステンション、2026/9/16の三菱重工100億円、PFN公式)を `inbox/money/2026-12-30-jpai4.json` に足した(割合は空欄)。試験は134問
- 近い名前の候補の表記ゆれ(2026/12/30): ィ/イ・ェ/エ・ヴ/ブ・長音・ハイフン・全角半角をそろえて比べる(`ask.js` の `nzv`)。Sakana AIシリーズBの公式発表(2025/11/17)には、主導した投資家と各社の割合の記載がなく、追加なし(空欄のまま)。作業の稼働状況・毎朝の試験結果は公開サイトに出さない(リポジトリの記録だけ。落ちたときだけ報告)。試験は136問
- 英字の名前の順(2026/12/30): 「Altman Sam」のように姓名の順が逆の英字の名前は、図に「Sam Altman」の人がいれば入れ替えて探す(`ask.js` の `swapEnOrder`。人の名前だけ)。それまでは「sam」が Samsung に当たっていた。ホームの見張り表示(質問欄の試験の1行を含む)は `SHOW_RESEARCH=false` で公開サイトには出ていない(記録は消していない)。答えの行数は、答えの終わりの「この答えのN行のうち、公式・開示で確かめたものはM行」(`cfRatio`)で出る。試験は137問
- 質問欄の30問の試し(2026/12/30): 売上・利益・決算の質問は `EARN`(earnings.js)の増減と理由をそのまま出す(会社の点の code が EARN のキーと同じものだけ。理由は会社資料の通り、説明なしはそのまま)。決算の無い会社で公式の売上ペースがあれば `RUNRATE` を「決算ではありません」と断って出す。どちらも無ければ「まだ載っていません」と一言。「Googleの利益」はAlphabetとして探す。名前なしの「最近の資金調達」は直近の出資が新しい順の一覧、「最近の移籍」は調査の新着(FINDLINKS)の人の動きを日付が新しい順に出す。「孫さん・孫氏」は孫正義、「鴻海・ホンハイ」は Foxconn(鴻海)。条件だけの短い質問(日本の半導体企業)も一覧にする。試験は146問
- 質問欄の続き(2026/12/30): 「OpenAIから/Anthropicへ最近移籍した人」は、会社が出身側・移籍先側に書いてある動きだけを日付の新しい順に出す。決算の質問は「減った項目だけ」「増えた項目だけ」「利益だけ」「売上だけ」で絞る(元の行は変えない・絞った件数を注記)。人の経歴の出典を公式ページで確かめて足した(index.html の VERIFY_PPL と DS の pf_ で始まる出典): スレイマン(Microsoft公式ブログ2024/3/19)・クリーガー(Anthropic公式2024/5/15)・Fei-Fei Li(World Labs公式)・ザッカーバーグ(Meta投資家向け)・ベニオフ(Salesforce公式)・カルパシー(本人のX 2024/7/16)。ノーム・シェイザーはCharacter.AIの公式ブログに日付がなく、図の線の時期と合わないため足していない。アルトマンのOpenAI在籍は公式ページで現職を確かめられず見送り。試験は149問
