"""フィンランド特許登録庁(PRH)YTJ オープンデータAPI v3 の取得ファイル(ページごとのJSON)から、
稼働中の会社だけを kigyo-sg と同じ列のCSVにする。取得は fi_fetch.py(8並列、約30分)。
使い方: python3 fi_prep.py 取得フォルダ 出力.csv
外すもの: status が 2(稼働)以外、清算(SELTILA)・破産(KONK)の記録がある会社。"""
import csv, glob, json, os, sys, collections
src, out = sys.argv[1], sys.argv[2]
cnt = collections.Counter()
def desc(ds, lang="3"):
    for l in (lang, "1", "2"):
        for x in ds or []:
            if x.get("languageCode") == l and x.get("description"): return x["description"]
    return ""
with open(out, "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for f in sorted(glob.glob(os.path.join(src, "*.json")), key=lambda p: int(os.path.basename(p)[:-5])):
        for c in json.load(open(f))["companies"]:
            cnt["all"] += 1
            if c.get("status") != "2": cnt["status" + str(c.get("status"))] += 1; continue
            if any(s.get("type") in ("SELTILA", "KONK") for s in c.get("companySituations") or []): cnt["liq"] += 1; continue
            names = c.get("names") or []
            cur = [n for n in names if not n.get("endDate")]
            cur = sorted(cur, key=lambda n: (n.get("type") != "1", n.get("version", 0) * -1))
            if not cur: cnt["noname"] += 1; continue
            old = [n["name"] for n in names if n.get("endDate") and n["name"] != cur[0]["name"]]
            ad = next((a for a in c.get("addresses") or [] if a.get("type") == 1), None) or (c.get("addresses") or [None])[0]
            addr = pc = ""
            if ad:
                city = next((p["city"] for p in ad.get("postOffices") or [] if p.get("languageCode") == "1"), "") or next((p["city"] for p in ad.get("postOffices") or []), "")
                st = " ".join(x for x in (ad.get("street"), ad.get("buildingNumber"), ad.get("entrance")) if x)
                addr = ", ".join(x for x in (ad.get("co"), st, city) if x); pc = ad.get("postCode") or ""
            form = desc((c.get("companyForms") or [{}])[0].get("descriptions"))
            mb = c.get("mainBusinessLine") or {}
            w.writerow([c["businessId"]["value"], cur[0]["name"], form, addr, pc, c["businessId"].get("registrationDate", ""), mb.get("type", ""), desc(mb.get("descriptions")), " / ".join(dict.fromkeys(old))])
            cnt["ok"] += 1
print(dict(cnt))
