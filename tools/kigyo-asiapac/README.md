# アジア・オセアニアの会社を調べる(kigyo-asiapac)

サイト: https://kigyo-asiapac.yuma-takeshita.workers.dev

## しくみ(2026年11月18日に調べた)
- 台湾・オーストラリア(約558万社)は、Worker に置いた**ファイル**(約5,600個)に入っている。データベースではない
  - `/c/meta.json` 件数、`/c/{番号}.json` 会社ごとの情報、`/n/hot.json` と `/n/{番号}.json` 検索用
- シンガポール(624,977社、2026年11月18日追加)は、D1 のデータベース「kigyo-sg」の表 `f` に、**同じ形のファイルの中身を1行ずつ**入れてある(1,405行)
  - こうしたのは、この作業環境からは Cloudflare にファイルを送れなかったため(送るときの合言葉が上書きされる)
  - 1行に多くの会社をまとめているので、無料プランの1日の書き込み上限(10万行)にかからない
- `worker.js` が、今のファイルとシンガポールのデータベースの両方を探して、結果をまぜて出す

## ファイル
- `worker.js` 今動いているプログラム(シンガポール入り)
- `worker_before_sg.js` シンガポールを足す前のプログラム(2026/11/17 版、PCから wrangler で出したもの)
- `add_sg_patch.py` 前のプログラムにシンガポールを足した変更
- `deploy_worker.py` プログラムだけを入れ替える(ファイルのデータは残す)。`--rollback <版の番号>` で前の版に戻せる
  - シンガポールを足す前の版: `fb388a9a-b4db-4eee-b3a4-187a0d39476c`

## 注意
- PC の古い元ファイルから `wrangler deploy` すると、シンガポールの部分が消える。PC から出すときは、先に `add_sg_patch.py` と同じ変更を元ファイルに入れる
- シンガポールのデータを作り直す手順は `tools/kigyo-sg/README.md`

## 2026-12-22 英国・ノルウェーを追加
- 英国 GB 5,197,245社: D1 `kigyo-uk`(詳細 /c/)と `kigyo-uk2`(検索用 /n/)。ノルウェー NO 1,170,658社: D1 `kigyo-no`。
- 変更は `add_uk_no_patch.py`(worker.js)と `deploy_worker.py` のバインディング(DB_UK / DB_UK2 / NODB)。ひとつ前の版(SGのみ)は `fe14864e-2cb2-4189-93ce-f978a8d3a87e` に戻せる。
- 更新: ノルウェーは週1回 `tools/kigyo-no/weekly.sh`。英国は kigyo-uk が約400MBで、新しい版を足す余裕がない(古い版を消すか有料プランが要る)ので、自動更新はまだしない。

## 2026-12-22 エストニア・フィンランドを追加
- エストニア EE 373,237社(D1 `kigyo-ee`、`add_ee_patch.py`)。フィンランド FI 462,450社(D1 `kigyo-fi`、`add_fi_patch.py`)。掲載は合計 13,408,055社。
- フィンランドは API を8並列で約30分かけて集める(`tools/kigyo-fi/fi_fetch.py`)。検索の先頭文字の細かい分けを長くするため、`build_sg.mjs` に環境変数 MAXL(既定6、フィンランドは10)を足した。
- ひとつ前の版(英国・ノルウェーまで)に戻すには `deploy_worker.py --rollback e7e813bf-...` ではなく、`/workers/scripts/kigyo-asiapac/deployments` で版の番号を確かめてから戻す。
