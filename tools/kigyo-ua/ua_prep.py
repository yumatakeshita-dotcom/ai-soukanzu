"""ウクライナ法務省の統一国家登録簿(EDR)のオープンデータ UO.zip(data.gov.ua、CC BY、毎週更新、法人のみ=個人事業主 FOP は別ファイルで使わない)から、
状態が「зареєстровано」(登録中)の法人だけを kigyo-sg と同じ列のCSVにする。住所・創業者・代表者は読まない(取り込まない)。
使い方: python3 ua_prep.py UO.zip 出力.csv"""
import csv, sys, re, zipfile, collections
cnt = collections.Counter()
g = lambda t, s: (re.search(r"<%s>(.*?)</%s>" % (t, t), s) or [None, ""])[1]
un = lambda s: s.replace("&quot;", '"').replace("&amp;", "&").replace("&apos;", "'").replace("&lt;", "<").replace("&gt;", ">")
with zipfile.ZipFile(sys.argv[1]) as z, z.open(z.namelist()[0]) as fi, open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for line in fi:
        s = line.decode("cp1251", "replace")
        if not s.startswith("<SUBJECT>"): continue
        cnt["all"] += 1
        if un(g("STAN", s)).strip().lower() != "зареєстровано": cnt["not_active"] += 1; continue
        eid = g("EDRPOU", s).strip(); name = un(g("NAME", s)).strip() or un(g("SHORT_NAME", s)).strip()
        if not eid or not name: cnt["noname"] += 1; continue
        d = g("REGISTRATION", s).split(";")[0].strip(); m = re.match(r"(\d\d)\.(\d\d)\.(\d{4})", d)
        w.writerow([eid, name, un(g("OPF", s)).strip(), "", "", f"{m[3]}-{m[2]}-{m[1]}" if m else "", "", "", un(g("SHORT_NAME", s)).strip() if name != un(g("SHORT_NAME", s)).strip() else ""])
        cnt["ok"] += 1
print(dict(cnt))
