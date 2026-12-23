"""モルドバ公共サービス庁(ASP)の国家法人登録簿(RSUD)オープンデータ company.xlsx(asp.gov.md、登録不要、標準ライセンス=商用を含む再利用可)から、
稼働中(解散日が空)の法人・団体だけを kigyo-sg と同じ列のCSVにする。外すもの: 個人事業(Întreprindere individuală)・農家(gospodăria ţărănească)=個人名のため、法人番号が空のもの。
代表者・創業者の欄は読まない(取り込まない)。使い方: python3 md_prep.py company.xlsx 出力.csv"""
import csv, sys, collections, openpyxl
cnt = collections.Counter()
ws = openpyxl.load_workbook(sys.argv[1], read_only=True)["Company"]
with open(sys.argv[2], "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for i, r in enumerate(ws.iter_rows(values_only=True)):
        if i < 2: continue
        cnt["all"] += 1
        if r[10] is not None: cnt["closed"] += 1; continue
        idno = str(r[0] or "").strip()
        if not idno: cnt["noid"] += 1; continue
        form = (r[3] or "").strip()
        if "individual" in form.lower() or "ţărănească" in form or "țărănească" in form: cnt["person"] += 1; continue
        name = (r[2] or "").strip()
        if not name: cnt["noname"] += 1; continue
        addr = (r[4] or "").strip(); pc = addr[3:7] if addr.startswith("MD-") else ""
        act = str(r[8] or "").split(",")[0].strip()
        w.writerow([idno, name, form, addr, pc, r[1].strftime("%Y-%m-%d") if hasattr(r[1], "strftime") else "", act, "", ""])
        cnt["ok"] += 1
print(dict(cnt))
