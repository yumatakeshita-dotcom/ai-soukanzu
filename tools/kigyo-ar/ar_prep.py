"""アルゼンチン 法務省 全国法人登録簿(Registro Nacional de Sociedades、ARCAの情報、CC BY 4.0、登録不要)の全件CSVから、
法人1件1行にして kigyo-sg と同じ列のCSVにする。元は活動(業種)ごとに複数行。住所は州と市区町村だけ(番地・代表者は読まない)。
公開元に「解散」の情報がないため、登録されている法人をすべて載せる(ページ上で明記)。
使い方: python3 ar_prep.py zipファイル 出力.csv"""
import csv, sys, io, zipfile, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter(); seen = set()
z = zipfile.ZipFile(sys.argv[1])
with z.open(z.namelist()[0]) as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in csv.DictReader(io.TextIOWrapper(fi, encoding="utf-8-sig", newline="")):
        cnt["rows"] += 1
        cid = row["cuit"].strip()
        if not cid or cid in seen: continue
        name = row["razon_social"].strip()
        if not name: cnt["noname"] += 1; continue
        seen.add(cid)
        addr = ", ".join(x.strip() for x in (row["dom_legal_localidad"] or row["dom_fiscal_localidad"], row["dom_legal_provincia"] or row["dom_fiscal_provincia"]) if x.strip())
        w.writerow([cid, name, row["tipo_societario"].strip(), addr, "", row["fecha_hora_contrato_social"][:10], "", "", ""])
        cnt["ok"] += 1
print(dict(cnt))
