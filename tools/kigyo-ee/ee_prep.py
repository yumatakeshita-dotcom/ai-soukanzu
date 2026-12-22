"""エストニア商業登記(Äriregister)の「基本データ」CSVから、登録中(R)の会社だけを kigyo-sg と同じ列のCSVにする。
使い方: python3 ee_prep.py ettevotja_rekvisiidid__lihtandmed.csv 出力.csv"""
import csv, sys, collections
csv.field_size_limit(1 << 24)
cnt = collections.Counter()
def d(s):
    p = s.split(".")
    return f"{p[2]}-{p[1]}-{p[0]}" if len(p) == 3 else ""
with open(sys.argv[1], newline="", encoding="utf-8-sig") as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    r = csv.DictReader(fi, delimiter=";"); w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for row in r:
        st = (row.get("ettevotja_staatus") or "").strip(); cnt[st] += 1
        if st != "R": continue
        addr = ", ".join(x.strip() for x in (row.get("asukoht_ettevotja_aadressis"), row.get("asukoha_ehak_tekstina")) if x and x.strip())
        w.writerow([row["ariregistri_kood"].strip(), row["nimi"].strip(), row["ettevotja_oiguslik_vorm"].strip(), addr, (row.get("indeks_ettevotja_aadressis") or "").strip(), d(row["ettevotja_esmakande_kpv"].strip()), "", "", ""])
print(dict(cnt))
