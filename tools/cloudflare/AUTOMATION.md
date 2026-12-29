# クラウドで毎日動く Cloudflare の作業(2026-11-18 から)

PCなしで回すための定期タスクと、その決まりごと。

| 時刻(日本) | 定期タスク | やること |
|---|---|---|
| 毎日 9:41 | 相関図サイトの公開(Cloudflare) | `kigyo-relmap` が main の `site/` と同じかを確かめ、違えば Worker を置き直す(`tools/cloudflare/relmap/publish.sh`) |
| 毎日 9:57 | 人物を企業検索に足す(Cloudflare) | `inbox/moves/` の新しい移籍を、D1 `houjin` の `person` `person_role` `person_feed` に足す(`tools/cloudflare/d1_add.py`) |

## 決まりごと
- D1 には足すだけ。`d1_add.py` しか使わない(SELECT / PRAGMA / INSERT OR IGNORE だけ。行数が減ったら止まる)
- `wrangler d1 execute` で書き込み、`INSERT OR REPLACE`、PCの `sync_people.py` などの入れ替え型の道具は使わない
- **`kigyo-asiapac` `kigyo-europe` `kigyo-hito-tsunagari` は公開しない。** 公開は手元にないファイルを消すため。
  特に `kigyo-asiapac` はシンガポール(D1 `kigyo-sg`)を後から足してあり、PCの元ファイルから公開すると消える
  (足すときは `tools/kigyo-asiapac/add_sg_patch.py` を先に当てる)
- 鍵はクラウド環境「Default (MbTmFM)」の Network secret(api.cloudflare.com の Authorization)。
  wrangler には `CLOUDFLARE_API_TOKEN=placeholder` を渡せば、本物の鍵が付く。
  鍵を入れ直したあとは、新しく始まったセッションでだけ効く

## kigyo-relmap の作り(2026-11-18 変更)
- `tools/cloudflare/relmap/worker.mjs` が、GitHub(公開リポジトリ)の main の `site/` をそのまま配る。main が更新されると数分で公開側にも出る
- 以前の「ファイルを Cloudflare に上げる」形(wrangler deploy)は、クラウドの鍵の付け方だとファイル上げの許可証が上書きされて 401 になるので使わない
- Worker を置き直すのは `python3 tools/cloudflare/relmap/deploy_worker.py`(Workers スクリプトの API だけを使う)

## 人物の足し方(houjin)
- `person`: `q`(Wikidata の数字ID。Q を付けない文字列), `en`, `ja`, `intro`(英語版 Wikipedia の冒頭), `w`(言語 en/ja), `t`(Wikipedia の題名)
- `person_role`: `q`, `company`, `role`(日本語)。主キーがないので、同じ行があれば足さない
- `person_feed`: `q`, `ts`(YYYY-MM-DD), `src`(媒体名), `title`, `url`, `kind`(`move`)
- `person_src`: `q`, `label`, `url`(仮の番号の人の出典)
- **日が分からない候補に仮の日を入れない(2026-12-29)**: 出典に月までしか書かれていないとき、`date` に日を作って入れない。`person_feed` の `ts` は出典の日付の通りに入れる(月だけなら `2026-09` のように月まで。日が必須で入れられない候補は飛ばして報告する)。退社の表明の日を移籍の日として書かない。解雇など争いのある出来事は、報道の言葉をそのまま引用せず「退社」と書き、断定しない
- 処理済みの日付ファイルは `inbox/moves/d1_done.txt` に1行ずつ足す(消さない)
- CSV は `tools/cloudflare/moves_csv.py` で作る(D1 には書かない。読むだけ)

### Wikidata に項目がない人(仮の番号、2026-11-18 から)
- `q` を 900000001 から始まる9桁の番号にする(サイトは 900000000 以上を「Wikidataに項目がない人」として扱い、Wikidata へのリンクの代わりに `person_src` の出典を出す)。今ある一番大きい番号の次から順に付ける
- 同名が多くて本人と決められない人も仮の番号にする(別人の項目に結び付けない)
- `intro` `w` `t` は空(サイトが「Wikipediaの冒頭」と表示してしまうため)。説明は `d` に日本語で、出典は `person_src` に入れる
- 後で Wikidata に項目ができても番号は書き換えない(足すだけ)
- 2026-11-18 時点: 900000001〜002 はPCで入れた人、003〜020 は移籍の18人

## PC から移した道具
`pc/` 以下。表の形と各サイトの作りは `pc/D1_SCHEMA.md`。

## D1 の読み取りを減らす(2026-12-20)
無料枠の1日の読み取り(エラー7500)を超えたため、`d1_add.py` を足すだけの形で見直した。
- 主キーのない表(`person_role` `person_feed` など)は、1行ごとに全件を読んでいた → 先頭の列(`q`)の値80個ずつをまとめて1回で調べる形に(読む量が数十分の1)
- 途中の行数数え(50バッチごと)をやめ、入れる前と後の2回だけにした(数えるたびに全件を読むため)
- 行数が減ったら止まる確認は最後に残してある
- `tables` は全表を数えるので、毎日のタスクでは使わない(必要なときだけ)
- 同じ日に何度も動かさない。処理済みの `inbox/moves/d1_done.txt` を先に見る
- `moves_csv.py` の仮番号の名前さがしも、人ごと→全員分まとめて1回に(2026/12/20)。新しい移籍が0件の日は、CSV作りも `d1_add.py` も動かさず、`d1_done.txt` だけ見て終わる

## 全件読みをなくす(2026-12-21)
- 12/21も読み取り上限(7500)で止まった。原因は `moves_csv.py` の「一番大きい仮番号」の検索が person を毎回全件読むこと
- 一番大きい仮番号と仮の人の名前を `tools/cloudflare/prov_numbers.json` に持つ(足すだけ)。D1 を読むのはメモが無い最初の1回だけ。以後 `moves_csv.py` は D1 を読まない
- メモは CSV を作るたびに更新される。**メモを commit して push する**(消えると次の1回だけ D1 を読み直す)
- タスクの最初の確認: 新しい移籍候補(`d1_done.txt` に無い日付のファイル)が0件なら、`moves_csv.py` も `d1_add.py` も動かさず、そこで終わる(D1 に触らない)

## 読み取り上限の本当の原因と対策(2026-12-23)
- 毎日、日本時間の朝9時(UTC 0時)に上限が戻った直後から、Worker `kigyo-hito-tsunagari`(houjin)が約1時間半で1日分(500万行)を使い切っていた(12/22は1,746万行)。
- 原因の問い合わせ: `SELECT num, name FROM corp WHERE pref=? AND city=? AND num<>? ORDER BY since DESC LIMIT ?`(会社ページの「同じ市の会社」)。1回に約8,400行を読み、1日1,900回ほど呼ばれていた(16M行)。ほかの国のD1(kigyo-sg など)は1日数千行で、原因ではない。
- 対策: 索引 `i_corp_pref_city_since ON corp(pref, city, since DESC, num, name)` を足した(足すだけ。1回の読み取りは約8,400行→12行)。
- 調べ方: Cloudflare の GraphQL(`d1AnalyticsAdaptiveGroups`=日・分ごとの読み取り行数、`d1QueriesAdaptiveGroups`=問い合わせごとの読み取り行数)。Authorization は環境が付ける。

## Wikidata が使えない日の代わり・仮番号の見直し(2026-12-24)
- Wikidata が 429 のままのときは `python3 tools/cloudflare/wp_identify.py "日本語名" --en "English" --company 会社 --role 役職` で ja/en の Wikipedia から本人を確かめる。**会社名か役職が記事の冒頭と一致し、候補が1件のときだけ**結び付ける。決められなければ仮番号のまま
- 毎日の回の最後に `python3 tools/cloudflare/prov_watch.py` を動かす(新しい定期タスクは作らない)。仮番号の人を1回15人ずつ順に調べ、Wikidata に項目がありそうな人を `inbox/moves/prov_watch/日付.md` に書く。**知らせるだけ。番号は書き換えない**(足すだけ)。`state.json` も commit する
