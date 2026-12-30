# 引き継ぎメモ（HANDOFF）

このファイルは、Claude Code と Muse の間で作業を引き継ぐためのメモです。
作業の終わりに更新し、始めに最初に読みます。詳しい仕組みは CLAUDE.md、移行の経緯は docs/migration_memo.md。
Claude Code側のコマンド: 終了時 `/handoff`、開始時 `/resume`（2026-12-30追加）。

## いま何を作っているか
- 目的：AI企業・半導体企業の人・出資・取引・移籍のつながりを見せるWebサイト(site/index.html + 実験ページ site/lab/)
- 公開サイト: 相関図 https://kigyo-relmap.yuma-takeshita.workers.dev/ ／ 世界の会社検索 https://kigyo-asiapac.yuma-takeshita.workers.dev/
- 完成のイメージ：毎朝の調査が自動でデータを足し、確かさ(公式・開示・本人・報道)の印つきで見られる。ビジネス化の案は docs/business_notes.md

## どこまで終わったか(2026/12/30時点)
- 本体の相関図、確かさの一覧、人材の流れ、出資の一覧、幹部の年表、おもしろ情報、装いとブランド、調査エージェント一覧が稼働。毎朝の定期タスク(引き抜き・お金・Gemini・日本の3係・採用・品質チェック・見張り役・企業検索の見張りなど)が inbox/ に足し、main に push している
- 11月下旬: 日付ずれ修正(PR #122)、係ごとの量・頻度見直しと週次件数ページ、TDnet提携・出資の本文読み、HKEX自動収集(scripts/hkex_scan.py)、経歴が薄い人物の一覧と補完(person_thin.py / person_fill.py)、投稿の深掘りリサーチ段階式(deep_post.py)、取締役の兼任線(board_links.js、日本89組・海外4組から拡大中)
- 11月下旬〜12月: 時価総額上位企業の取締役を委任状(SEC DEF 14A)で大量追加(1〜20位は完了、21位以降も進行中。12/12時点で取締役未入力は残り約107社)。兼任線の両側確認も進行中。SMIC・Brookfield・Zhipuなど個別の図も追加
- 12月: 画面改善(ux_url.js / ux_search.js / ux_home.js / compare.js / export.js)、兼任線の出し入れチェックと確かめ直し道具(board_recheck.py)、AI安全団体への移籍メニュー(safetyorg.js、12/29)
- 12/30現在: 「大株主の推移」が主戦場。米国(Form 4・13G/A・委任状)、日本(有価証券報告書・大量保有報告書)、韓国(DART)、欧州・アジア(20-F)まで拡大し、個人の持ち分ランキング・人ごと画面・会社ごとの「確かめた割合」画面・Form 4週次更新の自動化まで実装。質問欄(決算・移籍・大株主などに答える)も拡充中。国・業種の印(東証公式一覧で168社+63社)も追加
- Muse側: リサーチ6部屋(お金の流れ・深掘り・引き抜き・世界の企業抽出・LP・VC資金・人物言葉)が稼働。成果物は受け渡し置き場からこのリポジトリの inbox/ へ入る。ポッドキャストとXは手がかりとして分離保存(確定は公式・開示・報道の裏付けがあるものだけ)

## 次にやること（優先順）
1. 未マージの下書きPRの扱いを決める: 古いもの #57 Stripe課金、#42 お金の流れv5、#37 Gemini Notebook連携、#10 有料サービス案(いずれも11月)。新しいもの #765 Xのいいね・保存(12/30)、#220 シンガポール月次、#219 薄さ係週次深掘り、#187 OpenAI資金調達、#170 スマホ表示、#169 動画・音声の手がかり優先。（Muse向き: 各PRの中身レビューと要約）
2. (2026/12/30確認: 米国上場の会社(us_)で人物0〜1人の会社は0社。残りの0〜1人は vc 656・買収済み 122・未上場など 125社で、別スレッド「人物0人の会社に公式ページから」の担当。`node scripts/people_gap_dump.js` で一覧) 取締役が未入力の会社の委任状リサーチ続き(21位以降、残り約107社・12/12時点)。委任状は data.sec.gov の submissions から取り直す(/tmpは消える)。（Muse向き）
3. (完了 2026-12-30) 引き抜きのさかのぼりは2023-01まで済み(backfill.txt)。McCoy・Chughtai・Barnes(METR)・Revanur(Encode)は inbox/moves/2026-12-30-safetyorg.json で2媒体目・本人ページまで確認済み。2023-01より前は必要になったら人名指定で
4. (完了 2026-12-30) コリソン氏はMicrosoft 8-K(2026/12/9、項目5.07)で選任(賛成99.70%)と確認、board_links.js と index.html に出典を足した。テリ・リストも再選。
5. (確認済み 2026-12-30: 記録と違うのは毎朝更新の index.html・backlog.js・finds.js だけ)共有リンクのアーティファクトへの公開漏れ確認: safetyorg.js、ux_url.js、ux_search.js、ux_home.js、compare.js、export.js、investsrc.js など、site/data/ に足したファイルが公開側の files に入っているか。(Claude Code側の作業)

## 決めたこと・約束ごと
- データは足すだけで消さない。ファイルの削除・上書きは確認する
- 作業前に git pull。アーティファクトは直接直さない(正本はこのリポジトリ)
- PRは下書きで出す。マージはユーザーが「マージして」と言ったときだけ
- 返事は平易な日本語。終わったら次の候補を2〜3個
- Museとの分担: リサーチ・下調べ・大量の読み込み・下書き作成はMuse、PCでしかできない実行(取り込み・公開)はClaude Code。区切りごとにこのファイルで引き継ぐ

## 注意点・ハマりどころ
- `board_links.js --apply` が index.html の約990行(HOLDNEWなど、BOARDLINKSとapplyBoardのあいだに他の作業が足した部分)を消す問題は2026/12/30に直した(その部分を残して書く)
- index.html は約7.5MB。全体を読まず目印で探す
- site/data/ のファイルを足す・変えたら共有リンクのアーティファクトにも公開
- 毎朝の更新でSEO・法的ページの印が消えたら `python3 scripts/seo.py` / `scripts/legal.py`
- inbox/watchdog/ の記録で、毎朝の係が動いたか分かる
- scripts/__pycache__ の .pyc がコミットに混ざることがある(実害なし、.gitignore検討)

## 変更したファイル（直近）
- HANDOFF.md、.claude/commands/handoff.md、.claude/commands/resume.md(Muse、2026-12-30)

## 最終更新
- 日時：2026-12-30
- 更新した側：Muse
