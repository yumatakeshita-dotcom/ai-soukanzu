"""カナダ連邦法人(Corporations Canada、Open Government Licence - Canada、登録不要)のオープンデータ CSV から、
稼働中(Active)の連邦法人だけを kigyo-sg と同じ列のCSVにする。州ごとの登記(オンタリオ州・ケベック州など)は含まれない(連邦法人のみ)。
取り元: 英語の「Active business corporations」と「Other active corporations」の2ファイル。取締役・代表者の欄は読まない。
使い方: python3 ca_prep.py a.csv b.csv ... 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter(); seen = set()
with open(sys.argv[-1], "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for f in sys.argv[1:-1]:
        for row in csv.DictReader(open(f, newline="", encoding="utf-8-sig")):
            cnt["all"] += 1
            cid = row["Corporation number"].strip()
            if row.get("Status", "Active").strip() != "Active": cnt["not_active"] += 1; continue
            if cid in seen: cnt["dup"] += 1; continue
            name = row["Corporate name - form 1"].strip()
            if not cid or not name: cnt["noname"] += 1; continue
            seen.add(cid)
            addr = ", ".join(x.strip() for x in (row["Street"], row["Street 2"], row["City/town"], row["Province/territory"]) if x.strip())
            w.writerow([cid, name, row["Governing legislation"].strip(), addr, row["Postal code"].strip(), "", "", "", row["Corporate name - form 2"].strip()])
            cnt["ok"] += 1
print(dict(cnt))
