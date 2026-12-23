"""2026-12-23 変更: フランス(FR、D1 kigyo-fr=詳細 /c/・kigyo-fr2=検索用 /n/)を足す。検索の先頭文字の細分けを14文字まで読む。add_lv_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "FR: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  FR: { name: "フランス", reg: "フランス INSEE SIRENE(data.gouv.fr、稼働中の法人。個人事業主・非公開を除く。住所は未収録)", lic: "Licence Ouverte 2.0", licUrl: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/", url: /* @__PURE__ */ __name((id) => `https://annuaire-entreprises.data.gouv.fr/entreprise/${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー",''')
rep('''only: "LV" }];''', '''only: "LV" }, { get: opts.getFrAsset || (async () => null), only: "FR" }];''')
rep('''    const getLvAsset = mk((path) => [env.LVDB, path], "LV");''', '''    const getLvAsset = mk((path) => [env.LVDB, path], "LV");
    const getFrAsset = mk((path) => [path.startsWith("/n/") ? env.FRDB2 : env.FRDB, path], "FR");''')
rep('''getFiAsset, getLvAsset })''', '''getFiAsset, getLvAsset, getFrAsset })''')
rep('''while (L < 10 && hot[L]?.has(''', '''while (L < 14 && hot[L]?.has(''')
open(p, "w").write(js); print("ok")
