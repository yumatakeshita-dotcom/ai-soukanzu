"""チェコ統計局(ČSÚ)の事業者登録(RES)オープンデータ res_data.csv(opendata.csu.gov.cz、月2回更新)から、
稼働中(DDATZAN が空)の法人・団体だけを kigyo-sg と同じ列のCSVにする。外すもの: 解散済み、個人事業主(FORMA 100〜109、個人名のため)。
利用条件: 著作物・データベース権・個人データを含まない旨が data.gov.cz に記載。
使い方: python3 cz_prep.py res_data.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
with open(sys.argv[1], newline="", encoding="utf-8-sig") as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    r = csv.DictReader(fi); w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in r:
        cnt["all"] += 1
        if row["DDATZAN"]: cnt["closed"] += 1; continue
        f = row["FORMA"].strip()
        if f.isdigit() and 100 <= int(f) <= 109: cnt["person"] += 1; continue
        name = row["FIRMA"].strip()
        if not name: cnt["noname"] += 1; continue
        street = " ".join(x for x in (row["ULICE_TEXT"] or row["COBCE_TEXT"], (row["CDOM"] + ("/" + row["COR"] if row["COR"] else "")) if row["CDOM"] else "") if x)
        addr = ", ".join(x for x in (street, row["OBEC_TEXT"] or row["TEXTADR"]) if x)
        w.writerow([row["ICO"], name, f, addr, row["PSC"], row["DDATVZN"], row["NACE2025"] or row["NACE"], "", ""])
        cnt["ok"] += 1
print(dict(cnt))
