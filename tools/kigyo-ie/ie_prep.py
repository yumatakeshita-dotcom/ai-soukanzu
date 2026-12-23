"""アイルランド企業登録局(CRO)のオープンデータ companies.csv(opendata.cro.ie、CC BY 4.0、毎日更新)から、
稼働中(company_status が Normal)の会社だけを kigyo-sg と同じ列のCSVにする。清算中・解散・抹消予定などは外す。
使い方: python3 ie_prep.py companies.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
with open(sys.argv[1], newline="", encoding="utf-8-sig") as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    r = csv.DictReader(fi); w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in r:
        cnt["all"] += 1
        if row["company_status"].strip() != "Normal": cnt["not_normal"] += 1; continue
        name = row["company_name"].strip()
        if not name: cnt["noname"] += 1; continue
        addr = ", ".join(x.strip() for x in (row["company_address_1"], row["company_address_2"], row["company_address_3"], row["company_address_4"]) if x.strip())
        w.writerow([row["company_num"].strip(), name, row["company_type"].strip(), addr, row["eircode"].strip(), row["company_reg_date"].strip(), row["nace_v2_code"].strip(), "", ""])
        cnt["ok"] += 1
print(dict(cnt))
