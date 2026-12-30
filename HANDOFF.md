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
- 11月下旬〜12月: 時価総額上位企業の取締役を委任状(SEC DEF 14A)で大量追加(1〜20位は完了、21位以降も進行中)。兼任線の両側確認も進行中。SMIC・Brookfield・Zhipuなど個別の図も追加
- 12月: 画面改善(ux_url.js / ux_search.js / ux_home.js / compare.js / export.js)、兼任線の出し入れチェックと確かめ直し道具(board_recheck.py)、AI安全団体への移籍メニュー(safetyorg.js、12/29)
- 12/30現在: 「大株主の推移」が主戦場。米国(Form 4・13G/A・委任状)、日本(有価証券報告書・大量保有報告書)、韓国(DART)、欧州・アジア(20-F)まで拡大し、個人の持ち分ランキング・人ごと画面・会社ごとの「確かめた割合」画面・Form 4週次更新の自動化まで実装。質問欄(決算・移籍・大株主などに答える)も拡充中。国・業種の印(東証公式一覧で168社+63社)も追加
- (完了 12/30) 引き抜きのさかのぼり: 2023-01〜2026-12 は backfill.txt で全月「済み」。2023-01より前は人名指定で第4弾まで(LeCun・Sutskever・Hinton・Karpathy・Brockman・Amodei・Olah・Leike・Taylor・Suleyman)。次の候補は Christiano・Goodfellow・Murati・Radford(backfill.txt末尾)
- (完了 12/30) AI安全団体: McCoy・Chughtaiの2媒体目、Barnes(METR)・Revanur(Encode)は finds.js に入った(inbox/moves/2026-12-30-safetyorg.json)。METR・Encodeの独立した図は未作成(下の次にやること)
- (完了 12/30) コリソン氏はMicrosoft 8-K(2026/12/9、項目5.07)で選任(賛成99.70%)と確認。Microsoft取締役の入れ替わりも委任状・8-Kで確認(#781)
- (完了 12/30) `board_links.js --apply` が index.html の約990行(HOLDNEWなど)を消す問題を直した(その部分を残して書く)
- Muse側のリサーチ部屋(6部屋): ①お金の流れ ②深掘り ③引き抜き ④世界の企業抽出 ⑤LP・VC資金(1部屋) ⑥人物言葉。成果物は受け渡し置き場からこのリポジトリの inbox/ へ入る。ポッドキャストとXは手がかりとして分離保存(確定は公式・開示・報道の裏付けがあるものだけ)

## 次にやること（優先順）
実作業
1. 共有リンクへの公開: いま手元と違うのは `data/finds.js` だけ(毎朝の更新で出る分)。出すときは `data/relnews.js` も(下の注意点)。手順は「公開の手順」参照。（Claude Code側）
2. 「大株主の推移」の続き（主戦場）。（Claude Code／Muse）
   - 確かめた日が90日より古い行は毎週の開示ウォッチが自動で開き直す仕組み(2949486f)。動いたか週明けに確認
   - 「確かめた割合」画面で弱い会社から順に出典を確かめる。見送った会社・国(欧州・アジアの20-F未対応分など)を足す
   - 割合が「公表なし」の一覧(480fd9da)の確認、Form 4の対象を表が読めなかった会社へ広げる
3. 取締役の入力を広げる（Muse向き）。「人物0〜1人の米国上場会社は0社」(12/30確認)だが、これは「取締役が全員入っている」ではない別の指標。「取締役が未入力 約107社」は12/12時点の数で、今は再計測できていない(people_gap_dump.js は playwright が必要で、この PC には未導入)。まず数え直してから、21位以降(MRK・UNH・HD・BAC・GE・PM・INTC・MS…)を委任状で足す。委任状は data.sec.gov の submissions から取り直す(/tmpは消える)。残りの人物0〜1人は vc 656・買収済み 122・未上場など約125社で、別スレッド「人物0人の会社に公式ページから」の担当
4. METR・Encodeの独立した図を作る。材料は Barnes・Revanur・既収録の4人+3人。Encodeの共同事務局長3人・METR指導部の前職は出典が未取得（Muse向き）
5. 引き抜きのさかのぼり(2023-01より前)を続けるなら人名指定で。Christiano・Goodfellow・Murati・Radford（Muse向き）
整理
6. 未マージの下書きPRの扱いを決める（Muse向き: 各PRの中身レビューと要約。この環境では gh が無く、いまも開いているかは未確認）
   - 最近: #765 Xのいいね・保存(12/30)、#220 シンガポール月次、#219 薄さ係週次深掘り、#187 OpenAI資金調達、#170 スマホ表示、#169 動画・音声の手がかり優先
   - 古い(11月): #57 Stripe課金、#42 お金の流れv5、#37 Gemini Notebook連携、#10 有料サービス案

## 公開の手順
- 正本はこのリポジトリ(main)。共有リンクのアーティファクトは公開用の写しで、直接直さない。Cloudflare Workers(workers.dev)が公開サイト本体で、共有リンクは claude.ai 上の共有用の写し
- 手順: ①共有リンクの list_files を保存 → `python scripts/artifact_publish_plan.py 保存.json` で違うファイルだけ選ぶ → publish_files で出す ②出したあと `python scripts/publish_record.py --confirm その.json` で inbox/publish/published.json に記録 ③`python scripts/publish_record.py --check` で出し忘れを見る
- Windows の手元は改行が CRLF のため、--check は全ファイルが「違う」と出る。検証値は LF にそろえて比べること(12/30確認: LFにそろえると違うのは finds.js だけ)

## 決めたこと・約束ごと
- データは足すだけで消さない。ファイルの削除・上書きは確認する
- 作業を始めるとき: `sh scripts/git_sync.sh`(または `git fetch origin main` して origin/main の最新から始める)。詳しくは CLAUDE.md の「作業の始め方」。アーティファクトは直接直さない(正本はこのリポジトリ)
- PRは下書きで出す。マージはユーザーが「マージして」と言ったときだけ
- 返事は平易な日本語。終わったら次の候補を2〜3個
- Museとの分担: リサーチ・下調べ・大量の読み込み・下書き作成はMuse、PCでしかできない実行(取り込み・公開)はClaude Code。区切りごとにこのファイルで引き継ぐ

## 注意点・ハマりどころ
- index.html は約7.6MB。全体を読まず目印で探す
- site/data/ のファイルを足す・変えたら共有リンクのアーティファクトにも公開
- `data/relnews.js`(約13MB)は published.json に載っていない。除外ではなく、index.html が実行時に読み込む(script を動的に足す)ため publish_record.py の確認が拾えない仕組みの穴。共有リンクには出ているが、12/30の確認では手元より約17KB古い(新しいニュースの分)。毎朝の取り込みの公開で出る。記録にも足すなら publish_record.py の referenced() に足す
- 毎朝の更新でSEO・法的ページの印が消えたら `python3 scripts/seo.py` / `scripts/legal.py`
- inbox/watchdog/ の記録で、毎朝の係が動いたか分かる
- 外部の障害(継続中): オーストラリア公式データ data.gov.au が全ページ 503 のまま(12/30の見張りで確認)。配布が再開するまで企業検索のオーストラリア分(4,760,277社)は更新できない。次の回でもう一度確かめる
- __pycache__ は .gitignore 済みで、管理中の .pyc は0件(12/30確認)

## 取り込み待ち・未照合のinbox
- なし(12/30確認: inbox/moves の 2026-12-30*.json の人物は、すべて site/data/finds.js に入っている)
- 一部だけ未完: safetyorg.json の「足りないもの」= Encode共同事務局長3人・METR指導部の移籍元と時期(出典が未取得。次にやること4)

## 変更したファイル（直近）
- HANDOFF.md、CLAUDE.md(index.html のサイズと作業開始手順の表記だけ)

## 未コミットの変更
- なし(コミットとpushのあと。作業ツリーはクリーン)

## 大株主まわり(12/30追記)
- 「大株主の推移」の画面・データ・確かめ方(特に株式分割の見分け方)は `docs/holders_howto.md` にまとめた。経緯は `docs/invest_holders.md` の続き105〜113
- 次にやること: 理由未確認の自己株式(5行: 6178・1925・8601・6971・5108)を決算短信で確かめる / 有報が取れず換算できていない分割(三菱商事・三菱重工)を確かめる / EDINETのキー待ち(キーが入ったら大量保有の売却の取り込み)

## 最終更新
- 日時：2026-12-30
- 更新した側：Claude Code
- 時点のコミット：779ee5ff(origin/main。公開記録 index.html Microsoft取締役 #782)
