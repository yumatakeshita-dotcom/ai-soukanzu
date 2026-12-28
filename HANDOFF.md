# 引き継ぎメモ（HANDOFF）

このファイルは、Claude Code と Muse の間で作業を引き継ぐためのメモです。
作業の終わりに更新し、始めに最初に読みます。詳しい仕組みは CLAUDE.md、移行の経緯は docs/migration_memo.md。

## いま何を作っているか
- 目的：AI企業・半導体企業の人・出資・取引・移籍のつながりを見せるWebサイト(site/index.html + 実験ページ site/lab/)
- 完成のイメージ：毎朝の調査が自動でデータを足し、確かさ(公式・開示・本人・報道)の印つきで見られる。ビジネス化の案は docs/business_notes.md

## どこまで終わったか(2026/11/24時点)
- 本体の相関図、確かさの一覧、人材の流れ、出資の一覧、幹部の年表、おもしろ情報、装いとブランド、調査エージェント一覧が稼働
- 毎朝の定期タスク(引き抜き・お金・Gemini・日本の3係・採用・品質チェック・見張り役など)が inbox/ に足し、main に push
- 11/24: 動画・音声の記録が「なし」と出た原因は日付のずれ(7:29はUTCだと前日→ファイル名が11/23になる)。日本時間にそろえる修正はPR #122でマージ済み
- 11/24: Muse側のリサーチを再開・拡張(お金の流れ・深掘り・引き抜き・世界の企業抽出・LP・VC資金・人物言葉の6部屋)。成果物は受け渡し置き場(Claude側 inbox)に順次入る。VC資金は再開後に裏付け2巡目と新規ファンドのバッチ18まで進み、候補は約245件。検索の手がかりにポッドキャストとXも追加(未確認の手がかりとして分離して保存、確定は公式・開示・報道の裏付けがあるものだけ)

- 11/24: 係ごとの量と頻度を見直し(PR)。週次の件数ページ(site/agents/weekly.html、scripts/agent_weekly.py)を追加。0件が続く5係は頻度を下げ・探し方をゆるめた(旧版は止めただけ)。詳細 docs/agent_tuning_2026-11-24.md
- 11/24(PR #125〜127の上に積んだ分): TDnetの提携は、表題が長くても本文の「提携先の概要」から相手を読めるようにした(試験 scripts/test_tdnet_body.py、34件で誤り0)。HKEXは scripts/hkex_scan.py を新設し、全社ぶんの出資・買収・提携を本文で確かめたものだけ inbox/money/日付-hkex.json に自動で足す(ir_watch.py の最後に自動で動く。試験 scripts/test_hkex_scan.py)。詳しくは docs/ir_watch.md

- 11/24: 経歴が薄い有名人物の一覧(scripts/person_thin.py)と、確かめた経歴を各図に足す道具(scripts/person_fill.py)を追加。28人を足した。宿題リストに「薄い人物」を足した。詳しくは docs/people_thin.md。PRはマージ待ち
- 11/24: 投稿の深掘りリサーチを段階式にした(scripts/deep_post.py、docs/deep_research.md)。12/1 xAI創業メンバーの回を作り直し: posts/research/2026-12-01_xai-founders/(事実カード69枚・出典35本)、X用 posts/drafts/2026-12-01_deep.md。v3(2026-12-01.md)は消していない。毎晩20:30の下書き係の手順を3日分けに書き換えた

## 次にやること（優先順）
1. 【マージ済み 2026-11-24】日付ずれ修正PR #122(Museレビュー済み→ユーザーの指示でマージ、merge commit c50082a)。残る確認: 翌朝、見張り役の「動画・音声係」が緑になるか。注意点: scripts/__pycache__ の .pyc が混ざっている(実害なし、.gitignore検討)
2. 未マージの古い下書きPR(#57 Stripe課金、#42 お金の流れv5、#10 有料サービス案)の扱いを決める
3. 【対応済み】日付ずれの他スクリプト点検: yt_deep.py, yt_fetch.py, media_money_candidates.py, yt_backfill.py は全てPR #122に含まれて切り替え済みだった

4. 【PR出し済み 2026-11-24】日本の提携係にTDnet(`tdnet_scan.py --kind alliance`)と、調査エージェント一覧に再確認待ち件数。PR #125(TDnet人事)の上に積んでいる

- 11/24(PR #127、#126の上に積んだ): `tdnet_scan.py` に `--kind invest`(相関図にない会社の出資・買収)を追加。alliance と invest は、条件がそろったものを `inbox/money/日付-tdnet.json` に自動で足す(条件は docs/ir_watch.md)

4. 【11/24 PR #125〜#129の上に積んだ分】TDnet提携を本文の定義(「以下「○○」といいます」)からも読む(tdnet_scan.py)/香港の覚書(MOU)が後日の発表で実行・完了・失効したかを確かめる(scripts/mou_followup.py、目録 inbox/ir/mou_followup.json)。#125→#129は未マージ。順にマージが必要

- 11/29: 取締役の兼任を会社間の線に(scripts/board_links.js、index.html の BOARD ブロック)。日本89組・海外4組。PR #145〜151とは独立(mainから作成)。index.html の同じ付近を触るPRとは衝突の可能性あり

## 決めたこと・約束ごと
- データは足すだけで消さない。ファイルの削除・上書きは確認する
- 作業前に git pull。アーティファクトは直接直さない(正本はこのリポジトリ)
- PRは下書きで出す。マージはユーザーが「マージして」と言ったときだけ
- 返事は平易な日本語。終わったら次の候補を2〜3個

## 注意点・ハマりどころ
- index.html は約5.4MB。全体を読まず目印で探す
- site/data/ のファイルを足す・変えたら共有リンクのアーティファクトにも公開
- 毎朝の更新でSEO・法的ページの印が消えたら `python3 scripts/seo.py` / `scripts/legal.py`
- inbox/watchdog/ の記録で、毎朝の係が動いたか分かる

## 変更したファイル（直近）
- scripts/person_thin.py, scripts/person_fill.py, scripts/research_queue.py, docs/people_thin.md, inbox/people_thin/, scripts/tdnet_scan.py, docs/ir_watch.md, docs/agents.json(+作り直した agents.md・site/agents/index.html), HANDOFF.md
- scripts/deep_post.py, docs/deep_research.md, posts/research/, posts/drafts/2026-12-01_deep.md, CLAUDE.md, HANDOFF.md
- 2026-11-26: 本体の見た目を台帳・紙の資料風に作り直し(site/index.html のCSSとフォントだけ)。ブランチ design/ledger-redesign、下書きPR #142。マージは未実施(ユーザーの「マージして」待ち)。確認: npm run check OK
- scripts/tdnet_scan.py, docs/ir_watch.md, docs/agents.json(+作り直した agents.md・site/agents/index.html), HANDOFF.md

- 2026-11-29: Anthropic上場前後の株主を目論見書(424B4)で確認。私募7社の金額・Amazon/Googleの持ち分を `site/data/investsrc.js`(出典キー v_ant424・開示)に足した。事実カードと整理メモは `posts/research/2026-12-02_anthropic-holders/`。共有リンクのアーティファクトに investsrc.js の公開が必要
- 2026-11-29: 時価総額1〜9位(Apple・NVIDIA・Microsoft・Amazon・Alphabet・Tesla・Broadcom・Meta)の取締役の他社での役職を、各社の委任状説明書(SEC DEF 14A)で確認して site/index.html の経歴(CAREER)に足した。足りなかった取締役は新しい人物として追加(NVIDIA5人・Microsoft1人・Tesla4人・Broadcom6人・Meta12人)。出典は `*_proxy`(開示)。PR #145・#147(Lilly・SpaceX)の上に積んだ。残り: 12位以降(Walmart・JPMorganなど)。MicrosoftのホフマンとジョンストンはMicrosoftの2026年の委任状の候補者一覧になく、NVIDIAのノラ・ジョンソンも5/12の委任状にない(現職かは未確認、手を付けていない)
- 2026-11-29: 時価総額1〜9位(Apple・NVIDIA・Microsoft・Amazon・Alphabet・Tesla・Broadcom・Meta)の取締役の他社での役職を、各社の委任状説明書(SEC DEF 14A)で確認して site/index.html の経歴(CAREER)に足した。足りなかった取締役は新しい人物として追加(NVIDIA5人・Microsoft1人・Tesla4人・Broadcom6人・Meta12人)。出典は `*_proxy`(開示)。PR #145・#147(Lilly・SpaceX)の上に積んだ。残り: 12位以降(Walmart・JPMorganなど)。MicrosoftのホフマンとジョンストンはMicrosoftの2026年の委任状の候補者一覧になく、NVIDIAのノラ・ジョンソンも5/12の委任状にない(現職かは未確認、手を付けていない)
- 2026-11-29: 時価総額12〜20位(Walmart・JPMorgan・Berkshire・Micron・AMD・Visa・ExxonMobil・J&J・Mastercard)の取締役の他社での役職を、各社の委任状説明書(SEC DEF 14A)で確認して site/index.html の経歴(CAREER)・人物に足した(新しい人物は約85人、既存の人物には経歴だけ追加)。出典は `*_proxy`(開示)。PR #151 の上に積んだ。Visaの委任状は2025/12/8版(次の版はまだ)。マージ後はサイトの確認のみ。残り: 21位以降(AbbVie・Costco・Chevronなど)、会社をまたぐ兼任(Weinbergerは JPM と J&J、Gorskyは Apple・IBM・JPM など)を線にする作業

- 2026-12-03: 12/4 Brookfield回のnote本文(posts/drafts/2026-12-04_note-brookfield.md、約3,600字)を作成。材料カード40枚を出典と1枚ずつ照合し(posts/research/2026-12-04_brookfield-ai-partners/card_check.md)、訂正カードF041〜F044を足した。Bloom枠250億ドルは公式(2026-06-30)で確認済み。verify 0件

- 2026-12-03: Brookfield Asset Managementの図(us_BAM)に提携先7社(Nvidia・KIA・Bloom・NAVER・Qai・Figure AI・Google)とラシッド氏を、公式発表の出典つきで追加(site/index.html。DSキー bk_*)。KIAの公式発表は未発見(Brookfield側の記述と注記)。npm run check OK

- 2026-12-04: 取締役の兼任線の表示チェック。線を専用の見た目(破線)にして凡例を追加、クリック時に出典を表示(site/index.html)。MicrosoftとStripeの線はコリソン氏がまだ候補(12/8就任予定)だったので記述を直した(scripts/board_links.js)。
- 2026-12-07: 足りないもの洗い出しの1〜7番を、小さなPRに分けて実装(すべて新しい data/ux_*.js などを足すだけ。index.html は script 1行ずつ)。#173 画面ごとのURL・リンクのコピー・検索改善(ux_url.js, ux_search.js)、#174 見張り表示の更新(watchstatus.js。毎朝の見張りの作業が watchstatus.js を add していないのが原因)、#175 ホームの使い方ガイドとお気に入り(ux_home.js。#173 の上に積んである)、#176 2社の比較(compare.js)、表・一覧のCSV保存と印刷(export.js)。共有リンクのアーティファクトに出すときは data/ux_url.js ux_search.js ux_home.js compare.js export.js も files に足す。8番(データの穴)は別スレッド。未マージ

- 2026-12-09: 兼任線に出し入れのチェック(site/index.html)と、確かめ直しの道具 scripts/board_recheck.py を追加(CLAUDE.md に説明)。コリソン氏は12/8総会の結果の8-K(項目5.07)がまだ出ておらず、「候補」はそのまま。出たら scripts/board_links.js の MANUAL の役職と label を直して `node scripts/board_links.js --apply`。サントリーBF・神田秀樹氏は2027年3月の総会で退任予定(今は取締役)。

## 最終更新
- 日時：2026-11-26
- 更新した側：Claude(スレッド)

- 2026-12-07(PR #178とは別): ①Netflixの図のヘイスティングスを「元会長(2026年6月退任)」に直した。②SMICの図(DATA.smic、PWブロック内)を新設。2025年の年次報告書(HKEX 2026/4/8)で、株主(CICT約14.97%・ビッグファンド約9.25%)・経営陣・子会社(SMSC・SMNC)を確認。HuaweiとのAscend製造は会社の書類になく報道ベースのまま。③21位以降のうち Chevron・Costco・AbbVie の取締役を委任状(SEC)で足した(新しい人物30人、経歴つき)。Chevron・CostcoはBOARD2ブロックで他社との兼任の線も足した。AbbVieの取締役のうちAlpern氏は名前が一部しか読めず未追加。残り: 21位以降のその他(Coca-Cola・P&G・Cisco・Merckなど)。委任状の取り方は /tmp の手順(data.sec.gov の submissions で最新のDEF 14Aを探し、SEC_UAで取得)

## 2026/12/7 追加(PR #179 続き)
- SMIC: 子会社7社(上海・北京・天津・深圳・SMBC・SMOC・SMTC)とNSI出資14.832%、SMNC買収は2026/2/12の臨時株主総会で承認・2/25に上交所が受理(年次報告書で確認)。
- Coca-Cola 10人・Cisco 9人の取締役を委任状(DEF 14A)で追加。兼任の線: Cisco–BlackRock/Snowflake/Synopsys、Coca-Cola–Disney/Netflix(BOARD2ブロック)。
- Chevronの兼任6本は相手側の委任状でも確認済みに更新(Apple・Microsoftは未確認のまま)。
- 未着手: 21位以降のほかの約120社(委任状のテキストは /tmp にしか無い。書式が会社ごとに違い、日本語名・略歴を1人ずつ書く必要がある)。PR #178側の兼任線の両側確認も未。外国の会社(TD, RY, UBS等)はDEF 14Aなし。
- 2026-12-07: 取締役の兼任の線を米国に42組追加(scripts/board_links.js の MANUAL。委任状・公式ページで確認、片方の書類だけのものは線の説明に「未確認」と明記)。中国: Zhipuの上場目論見書(HKEX 2025/12/30)でTencent・Meituan・Antの出資に出典(site/data/investsrc.js、AlibabaとXiaomiは目論見書に見当たらず出典なし)。電力: Entergy×Meta/Google/Amazon、Southern(Georgia Power)×Google、Duke×Amazon/Google/Microsoft(index.html の POWER ブロック)。注意: Netflixのリード・ヘイスティングスは2026年6月で取締役を退任(Netflixの図の「会長(執行)」は古い)。investsrc.js を変えたので共有リンクにも公開が必要

## 2026/12/9 追加(PR #180)
- 兼任の線の「相手側は未確認」を、相手側の委任状でも確認して更新(PR178分21本・PR180分12本)。Meta–AccentureのTravis氏は2026年総会で退任と判明し「過去の兼任」と明記。Visa–SalesforceのWebb氏は再選に立たず退任と明記。
- P&Gの取締役11人(pg_dir)と兼任4本(McDonald's・FedEx・KKR・Medtronic)を追加。
- 残り: 21位以降のうち取締役が未入力の約110社(委任状の本文は/tmpのみ。再取得は data.sec.gov の submissions から)。外国の会社は未着手。未確認のまま: Sony・Brookfield・Spotify・Neuralink・Boring・DoorDash。

## 2026/12/12 追加(PR #180)
- OracleとPalantirの取締役13人を委任状で追加(orcl_dir・pltr_dir)。Synopsys–Oracleの線のChizen氏の肩書きを訂正(筆頭ではなくガバナンス委員長)。
- 取締役が未入力の会社は残り約107社(MRK・UNH・HD・BAC・GE・PM・INTC・MS…の順)。委任状は data.sec.gov の submissions から取り直す(/tmpは消える)。

## 2026-12-29 引き抜き調査(moves)
- 終わったこと: inbox/moves/2026-12-29.json・-2.json(AI安全の団体への移籍6件+裏取り4件)、backfill.txt は2023-04まで。メニュー「AI安全の団体へ移った人」を追加(site/data/safetyorg.js、index.html に配線)。
- 次: さかのぼり2023-03、McCoy・Chughtai の2媒体目、METR・Encode の独立した図。
- 注意: safetyorg.js は共有リンクのアーティファクトにも公開が必要(毎朝の公開は index.html だけ)。
