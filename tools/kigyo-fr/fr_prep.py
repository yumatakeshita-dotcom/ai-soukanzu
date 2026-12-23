"""フランス INSEE SIRENE「StockUniteLegale」(data.gouv.fr、Licence Ouverte 2.0)から、稼働中(A)の法人だけを
kigyo-sg と同じ列のCSVにする。外すもの: 閉鎖(C)、非公開(statutDiffusion≠O)、個人事業主(categorieJuridique=1000、個人名のため)。
住所は StockUniteLegale にない(別ファイル StockEtablissement 2.9GB)ので空。業種は NAF コード。
使い方: python3 fr_prep.py StockUniteLegale_utf8.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
with open(sys.argv[1], newline="", encoding="utf-8") as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    r = csv.DictReader(fi); w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in r:
        cnt["all"] += 1
        if row["etatAdministratifUniteLegale"] != "A": cnt["closed"] += 1; continue
        if row["statutDiffusionUniteLegale"] != "O": cnt["nd"] += 1; continue
        cj = row["categorieJuridiqueUniteLegale"]
        if cj == "1000": cnt["ei"] += 1; continue
        name = row["denominationUniteLegale"].strip() or row["denominationUsuelle1UniteLegale"].strip()
        if not name: cnt["noname"] += 1; continue
        w.writerow([row["siren"], name, cj, "", "", row["dateCreationUniteLegale"], row["activitePrincipaleUniteLegale"], "", row["sigleUniteLegale"].strip()])
        cnt["ok"] += 1
print(dict(cnt))
