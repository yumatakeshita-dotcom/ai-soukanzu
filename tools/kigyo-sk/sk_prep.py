"""スロバキア内務省 法人登録簿(RPO)の一括出力(CC BY 4.0、登録不要、毎月第1土曜に全件)から、
稼働中(終了日がない)の法人だけを kigyo-sg と同じ列のCSVにする。自然人の事業者(個人事業)は外す。代表者・出資者・住所以外の詳細は読まない。
使い方: python3 sk_prep.py 出力.csv 作業フォルダ   (最新の init_*.json.gz を全部ダウンロードして処理する。--files で手元のファイルを指定も可)"""
import csv, sys, json, gzip, re, os, collections, urllib.request, subprocess
U = "https://frkqbrydxwdp.compat.objectstorage.eu-frankfurt-1.oraclecloud.com/susr-rpo"
out, work = sys.argv[1], sys.argv[2]
os.makedirs(work, exist_ok=True)
files = [a for a in sys.argv[3:] if not a.startswith("--")]
if not files:
    t = urllib.request.urlopen(U + "/?list-type=2&prefix=batch-init/", timeout=60).read().decode()
    keys = re.findall(r"<Key>(batch-init/init_(\d{4}-\d\d-\d\d)_(\d+)\.json\.gz)</Key>", t)
    d = max(k[1] for k in keys)
    for k, dd, n in sorted(keys):
        if dd != d: continue
        f = os.path.join(work, os.path.basename(k))
        if not os.path.exists(f):
            subprocess.run(["curl", "-fsSL", "--retry", "10", "--retry-all-errors", "-o", f + ".part", f"{U}/{k}"], check=True); os.rename(f + ".part", f)
        files.append(f)
cur = lambda lst: next((x for x in sorted(lst or [], key=lambda x: x.get("validFrom", ""), reverse=True) if not x.get("validTo")), None)
cnt = collections.Counter(); forms = collections.Counter()
with open(out, "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for f in files:
        with gzip.open(f, "rt", encoding="utf-8") as fi:
            for line in fi:
                line = line.strip().lstrip(",").rstrip(",")
                if not line.startswith("{\"id\":"): continue
                try: d = json.loads(line)
                except Exception: cnt["bad"] += 1; continue
                cnt["all"] += 1
                if d.get("termination"): cnt["terminated"] += 1; continue
                idn = cur(d.get("identifiers")); nm = cur(d.get("fullNames")); lf = cur(d.get("legalForms"))
                if not idn or not nm: cnt["noname"] += 1; continue
                form = ((lf or {}).get("value") or {}).get("value", "")
                forms[form] += 1
                if re.search(r"fyzick|živnostn|roľník|podnikate[lľ]\s*-?\s*fyz", form, re.I): cnt["person"] += 1; continue
                a = cur(d.get("addresses")) or {}
                street = " ".join(x for x in (a.get("street"), a.get("buildingNumber")) if x)
                addr = ", ".join(x for x in (street, (a.get("municipality") or {}).get("value")) if x)
                w.writerow([idn["value"], nm["value"], form, addr, (a.get("postalCodes") or [""])[0], d.get("establishment", ""), "", "", ""])
                cnt["ok"] += 1
print(dict(cnt)); print(forms.most_common(14))
