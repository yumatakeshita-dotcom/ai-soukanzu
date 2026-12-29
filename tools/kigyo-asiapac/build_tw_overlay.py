"""台湾の「新しい公式データ」と「今のサイトの台湾」を統一編号で突き合わせて、差(重ね書き)を作る。読むだけ・D1には書かない。
入力: --cur  今のサイトの台湾の行(1行1つのJSON: ["TW",統一編号,名前,種類,所在地,郵便,設立日,業種])
      --new  新しい取り込み(sqlite の表 wcorp。crawl_tw.py の出力)
出力: --out  ov.json({"v":日付,"ids":{統一編号:[名前,所在地,設立日,印]}})と、件数の報告(report.json)
印: n=増えた c=名前か所在地が変わった x=新しいデータに見つからない
--complete を付けない(取得が途中)ときは「見つからない(x)」を作らない(途中で取れていないだけの会社を消えたことにしないため)。
--chars を付けると、その文字を含む会社だけで比べる(見本の差の見積もり用)。
D1への書き込みは load_tw_overlay.py(別。1行だけ書く)。"""
import argparse, json, sqlite3, datetime, collections
ap = argparse.ArgumentParser()
ap.add_argument("--cur", required=True); ap.add_argument("--new", required=True)
ap.add_argument("--out", default="ov.json"); ap.add_argument("--complete", action="store_true")
ap.add_argument("--chars", default="")
a = ap.parse_args()
cur = {}
for l in open(a.cur, encoding="utf-8"):
    r = json.loads(l); cur[r[1]] = (r[2], r[4], r[6])
db = sqlite3.connect(a.new)
new = {i: (n, c, s) for i, n, c, s in db.execute("SELECT id,name,city,since FROM wcorp")}
if a.chars:
    keep = lambda v: any(c in v[0] for c in a.chars)
    new = {k: v for k, v in new.items() if keep(v)}; cur = {k: v for k, v in cur.items() if keep(v)}
ids, cnt = {}, collections.Counter()
for k, v in new.items():
    if k not in cur: ids[k] = [v[0], v[1], v[2], "n"]; cnt["n"] += 1
    elif v[0] != cur[k][0] or v[1] != cur[k][1]: ids[k] = [v[0], v[1], v[2], "c"]; cnt["c"] += 1
if a.complete:
    for k, v in cur.items():
        if k not in new: ids[k] = ["", "", "", "x"]; cnt["x"] += 1
today = datetime.date.today().isoformat()
json.dump({"v": today, "ids": ids}, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
rep = {"日付": today, "今": len(cur), "新": len(new), "増えた": cnt["n"], "変わった": cnt["c"], "見つからない": cnt["x"], "完全な取得": a.complete, "ovのバイト数": len(json.dumps(ids, ensure_ascii=False).encode())}
json.dump(rep, open(a.out + ".report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(rep, ensure_ascii=False))
