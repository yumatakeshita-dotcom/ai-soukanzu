"""Companies House の BasicCompanyData(CSV)から、稼働中の会社だけを kigyo-sg と同じ列のCSVにする。
使い方: python3 uk_prep.py 入力CSVのあるフォルダ 出力.csv
列: id,name,type,address,postal_code,established,industry_code,industry,former_names
"""
import csv, sys, glob, os, collections
src, out = sys.argv[1], sys.argv[2]
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
def d(s):  # dd/mm/yyyy -> yyyy-mm-dd
    p = s.split("/")
    return f"{p[2]}-{p[1]}-{p[0]}" if len(p) == 3 else ""
with open(out, "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for f in sorted(glob.glob(os.path.join(src, "BasicCompanyData-*.csv"))):
        with open(f, newline="", encoding="utf-8-sig") as fi:
            r = csv.reader(fi); H = [h.strip() for h in next(r)]; ix = {h: i for i, h in enumerate(H)}
            for row in r:
                if len(row) != len(H): cnt["bad"] += 1; continue
                g = lambda k: row[ix[k]].strip()
                st = g("CompanyStatus"); cnt[st] += 1
                if st != "Active": continue
                addr = ", ".join(x for x in (g("RegAddress.CareOf"), g("RegAddress.POBox"), g("RegAddress.AddressLine1"), g("RegAddress.AddressLine2"), g("RegAddress.PostTown"), g("RegAddress.County"), g("RegAddress.Country")) if x)
                sic = g("SICCode.SicText_1"); code, _, desc = sic.partition(" - ")
                olds = [g(f"PreviousName_{i}.CompanyName") for i in range(1, 11)]
                w.writerow([g("CompanyNumber"), g("CompanyName"), g("CompanyCategory"), addr, g("RegAddress.PostCode"), d(g("IncorporationDate")), code.strip(), desc.strip(), " / ".join(o for o in olds if o)])
print(dict(cnt))
