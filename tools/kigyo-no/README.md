# ノルウェーの会社(brreg Enhetsregisteret)

出典: Brønnøysundregistrene(brreg.no)Enhetsregisteret / Norwegian Licence for Open Government Data (NLOD) 2.0

## 状態(2026-12-21)
- D1「kigyo-no」(uuid `4363fcfd-2abd-4d65-8fa1-14278afb32b7`)は作成済みだが**中身は空**。
- D1 の「無料プランの1日の読み取り行数の上限」に当たって(エラー 7500)、入れる前に止まった。上限は日本時間の午前9時(UTC 0時)に戻る。その後に手順3をやり直す。
- ビルドの確認は済み: 稼働中 1,170,658 社(全件 1,181,367 から、破産・清算中・強制清算を外した)、圧縮後の見込み約 131MB(500MBの上限に収まる)。

## 作る手順
1. 一括CSVを取る(約155MB・gzip): `curl -o enheter.csv.gz https://data.brreg.no/enhetsregisteret/api/enheter/lastned/csv`
2. `python3 -I no_prepare.py enheter.csv.gz no_companies.csv` (破産・清算中・強制清算を外す)
3. `CC=NO SOURCE="Brønnøysundregistrene Enhetsregisteret (brreg.no) / NLOD 2.0" NB=1400 ND=1400 node --max-old-space-size=6000 ../kigyo-sg/build_sg.mjs no_companies.csv no`
4. `D1_DB=4363fcfd-2abd-4d65-8fa1-14278afb32b7 python3 load_d1.py no --ver 2026-12-21`
   - `load_d1.py` は kigyo-sg 版から Authorization ヘッダだけ外したもの。足すだけ(INSERT OR IGNORE)、途中で止まっても続きから入る。全部入ったら表 `ver` に版が入る。

## データの形(SGと同じ)
- D1 の表 `f`(path, data)。path は `/2026-12-21/c/{0..1399}.json`(会社の詳細)・`/2026-12-21/n/{0..1399}.json` と `/2026-12-21/n/hot.json`・`/2026-12-21/c/meta.json`。data は gzip+base64。表 `ver`(v, z=1, total, at)。
- 会社の行: [CC,id,name,kind,addr,post,since,industry,old]。CC は `NO`、id は組織番号(9桁)。

## worker 側で必要な変更(未実施)
- D1 バインディング `NODB` を追加し、SG と同じ読み方(`ver` の最新版 → `/版/c|n/...`)で `NO` を探して結果をまぜる。国コード `NO`、詳細リンクは `https://virksomhet.brreg.no/nb/oppslag/enheter/{組織番号}`、出典表示は上記。
- 注意: 個人事業(ENK)は個人名が会社名に入る。公開登記だが、表示に載せるかは持ち主が決める。
