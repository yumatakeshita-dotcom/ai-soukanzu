"""ノルウェーの登記会社(brreg Enhetsregisteret の一括CSV)から、稼働中だけの一覧を作る。
使い方: python3 -I no_prepare.py enheter.csv.gz no_companies.csv
出力の列はシンガポールと同じ(tools/kigyo-sg/build_sg.mjs でそのまま使える)。
外すもの: 破産(konkurs)・清算中(underAvvikling)・強制清算/強制解散中。
"""
import csv, gzip, sys, collections
src, out = sys.argv[1], sys.argv[2]
csv.field_size_limit(10**8)
st = collections.Counter(); n = 0
with gzip.open(src, "rt", encoding="utf-8", newline="") as f, open(out, "w", newline="", encoding="utf-8") as g:
    w = csv.writer(g)
    w.writerow(["id","name","type","address","postal_code","established","industry_code","industry","former_names"])
    for r in csv.DictReader(f):
        st["全件"] += 1
        if r["konkurs"] == "true": st["破産"] += 1; continue
        if r["underAvvikling"] == "true": st["清算中"] += 1; continue
        if r["underTvangsavviklingEllerTvangsopplosning"] == "true": st["強制清算・解散中"] += 1; continue
        name = r["navn"].strip()
        if not name: st["名前なし"] += 1; continue
        a = "forretningsadresse"
        if not r[a + ".adresse"] and not r[a + ".poststed"]: a = "postadresse"
        addr = ", ".join(x for x in [r[a + ".adresse"].strip(), (r[a + ".postnummer"] + " " + r[a + ".poststed"]).strip(), r[a + ".land"].strip() if r[a + ".landkode"] not in ("NO", "") else ""] if x)
        est = (r["stiftelsesdato"] or r["registreringsdatoenhetsregisteret"])[:10]
        w.writerow([r["organisasjonsnummer"], name, r["organisasjonsform.kode"] + (" " + r["organisasjonsform.beskrivelse"] if r["organisasjonsform.beskrivelse"] else ""),
                    addr, r[a + ".postnummer"], est, r["naeringskode1.kode"], r["naeringskode1.beskrivelse"], ""])
        n += 1
st["稼働中として残した"] = n
for k, v in st.items(): print(k, v)
