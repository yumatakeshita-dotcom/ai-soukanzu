"""キプロス 会社登録局(DRCOR)のオープンデータ(data.gov.cy、CC BY 4.0、登録不要、毎月更新)の organisations CSV から、
稼働中の会社(Εταιρεία)・外国会社(Αλλοδαπή Εταιρεία)・協同組合(Συνεταιρισμός)だけを kigyo-sg と同じ列のCSVにする。
商号(Εμπορική Επωνυμία=個人事業が多い)、抹消・解散・清算中は外す。住所・役員のファイルは読まない。
使い方: python3 cy_prep.py organisations.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
OK = {"Εγγεγραμμένη", "Στάληκε επιστολή Υπενθύμισης", "Δημοσιεύτηκε η Τρίμηνη", "Υπο Διαχείριση"}
TY = {"C", "O", "P"}
cnt = collections.Counter(); seen = set()
with open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for r in csv.DictReader(open(sys.argv[1], newline="", encoding="utf-8-sig")):
        cnt["all"] += 1
        t = r["ORGANISATION_TYPE_CODE"].strip()
        if t not in TY: cnt["type"] += 1; continue
        if r["ORGANISATION_STATUS"].strip() not in OK: cnt["status"] += 1; continue
        name = r["ORGANISATION_NAME"].strip(); n = t + r["REGISTRATION_NO"].strip()
        if not name or not r["REGISTRATION_NO"].strip() or n in seen: cnt["skip"] += 1; continue
        seen.add(n)
        d = r["REGISTRATION_DATE"].strip().split("/")
        est = f"{d[2]}-{d[1]}-{d[0]}" if len(d) == 3 else ""
        w.writerow([n, name, (r["ORGANISATION_TYPE"] + " " + r["ORGANISATION_SUB_TYPE"]).strip(), "", "", est, "", "", ""])
        cnt["ok"] += 1
print(dict(cnt))
