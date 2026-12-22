# 英国の会社(Companies House)

出典: Companies House BasicCompanyData(https://download.companieshouse.gov.uk/en_output.html)/ UK Open Government Licence v3.0
国コードは `GB`。方式は kigyo-sg と同じ(D1 の表 `f` にファイルの中身を1行ずつ、表 `ver` に版、gzip+base64)。

## 2026-12-21 時点の結果
- 稼働中(CompanyStatus = Active)のみ: **5,197,245 社**(解散手続き中・清算中・管財人つきなどは入れていない。「Active - Proposal to Strike off」383,619社も入れていない)
- 旧社名も検索に入る(検索の行 5,757,167 本)
- 作ったファイル: `c/` 6,000個(会社の詳細)・`n/` 6,000個(検索用)・`n/hot.json`・`c/meta.json`(`nd=6000, nb=6000`)
- 容量(gzip+base64 後の見込み): `c/` 約402MB、`n/` 約225MB(合計 約627MB)。1つ500MBを超えるので2つに分けた
  - **kigyo-uk**(uuid `1c465b29-8dca-4a63-a315-eb3a31f2fe9f`)… `/c/` の会社の詳細
  - **kigyo-uk2**(uuid `302453f4-72ad-42a5-ad46-b219b2631cc9`)… `/n/` の検索用
  - どちらも表 `f`(path, data)と表 `ver`(v, z, total, at)を作る予定
- シャードのキー形式: 表 `f` の path = `/{版}/c/{0..5999}.json`・`/{版}/n/{0..5999}.json`・`/{版}/n/hot.json`・`/{版}/c/meta.json`(版は `2026-12-21`)。データは gzip して base64。中身の形は kigyo-sg と同じ(会社の行の1列目が `GB`)
  - 会社の箱番号 = `fnv("GB:" + 会社番号) % 6000`、検索の箱番号 = `fnv(正規化した社名の先頭2〜5文字) % 6000`(hot の決め方・fnv は `build_uk.mjs` を参照。SG の `build_sg.mjs` と同じ関数)

## 状態: **D1への投入は未完了**
- 2回目の確認(2026-12-21 17:2x UTC)で、Cloudflare のアカウントが「D1 無料枠の1日の読み取り上限」を超えていて、表を作る命令も断られた(エラー 7500「exceeded D1's free tier daily row read limit。UTC の0時まで待つか有料プランへ」)。再試行はしていない
- UTC 0時(日本時間 9時)以降に、下の手順3を実行すれば続きから入る(足すだけ・何度でも可)。または Workers の有料プランにする
- ファイル(`/tmp/uk`)は作業環境の一時置き場なので消えている可能性がある。その場合は手順1〜2から作り直す(約5分)

## 手順
1. `curl -O` で BasicCompanyData の part1〜7 の zip を取って展開(`/tmp/ukdl/` など別フォルダに)
2. `python3 uk_prep.py /tmp/ukdl /tmp/uk_companies.csv`(稼働中だけ、kigyo-sg と同じ列のCSVにする)
   `CC=GB SOURCE="Companies House BasicCompanyData / UK Open Government Licence v3.0" NB=6000 ND=6000 node --max-old-space-size=8000 build_uk.mjs /tmp/uk_companies.csv /tmp/uk`
   - `build_uk.mjs` は build_sg.mjs を、1GBのCSVとメモリ不足に対応して2回読みにしたもの(出力の形は同じ)
3. D1 に入れる(`/tmp/uk` があるフォルダで。Authorization は付けない):
   - `D1_DB=1c465b29-8dca-4a63-a315-eb3a31f2fe9f python3 load_d1_uk.py uk --ver 2026-12-21 --dirs c`
   - `D1_DB=302453f4-72ad-42a5-ad46-b219b2631cc9 python3 load_d1_uk.py uk --ver 2026-12-21 --dirs n`

## Worker 側で必要な変更(別担当)
- バインディングを2つ足す(例 `DB_UK`=kigyo-uk、`DB_UK2`=kigyo-uk2)
- `/c/...` を探すときは DB_UK、`/n/...` を探すときは DB_UK2 の表 `f` を、まず各DBの `ver` のいちばん新しい版 `v`(2026-12-21)で引く(`SELECT data FROM f WHERE path=?` に `/{版}/c/{番号}.json`)。取り出したら base64 → gunzip → JSON
- 件数の `meta` は kigyo-uk の `/{版}/c/meta.json`(`nd=6000`, `nb=6000`)。ほかの国と同様、`by.GB` を合算に足す
- 検索側は `/{版}/n/hot.json` と `n/{箱番号}.json`(箱数 6000)。SGは700だったので、国ごとの nb を使うようにする
- 英国の `ver` は2つのDBの両方にあるので、片方だけ見ればよい
- 毎月の更新は SG の monthly.sh と同様にできるが、kigyo-uk は約400MBで余裕が少ない(古い版を足したままにはできない。新しい版を入れる前に古い版を消す相談が要る)
