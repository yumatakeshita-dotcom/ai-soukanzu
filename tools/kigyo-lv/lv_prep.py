"""ラトビア企業登記所(Uzņēmumu reģistrs)のオープンデータ register.csv から、稼働中(terminated が空)だけを
kigyo-sg と同じ列のCSVにする。取り元: data.gov.lv の「Uzņēmumu reģistrs」(register.csv、月次)。
使い方: python3 lv_prep.py register.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
with open(sys.argv[1], newline="", encoding="utf-8-sig") as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    r = csv.DictReader(fi, delimiter=";"); w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in r:
        t = (row.get("terminated") or "").strip(); cnt["all"] += 1
        if t: cnt["terminated"] += 1; continue
        w.writerow([row["regcode"].strip(), row["name"].replace(chr(34), "").replace(chr(8220), "").replace(chr(8221), "").strip(), (row.get("type_text") or "").strip(), (row.get("address") or "").strip(), (row.get("index") or "").strip(), (row.get("registered") or "").strip(), "", "", ""])
        cnt["ok"] += 1
print(dict(cnt))
