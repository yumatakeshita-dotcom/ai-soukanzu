"""2026-12-23 変更: アイルランド(IE)を足す。D1 kigyo-fi の別の表(f_ie・ver_ie)に入れる。add_cz_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "IE: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  IE: { name: "アイルランド", reg: "アイルランド企業登録局(CRO)Company Records(opendata.cro.ie、稼働中の会社=Normal のみ)", lic: "CC BY 4.0(Contains Irish Public Sector Data licensed under a Creative Commons Attribution 4.0 International licence)", licUrl: "https://opendata.cro.ie/dataset/companies", url: /* @__PURE__ */ __name((id) => `https://core.cro.ie/company/${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getCzAsset || (async () => null), only: "CZ" }];''', '''{ get: opts.getCzAsset || (async () => null), only: "CZ" }, { get: opts.getIeAsset || (async () => null), only: "IE" }];''')
rep('''    const getCzAsset =''', '''    const getIeAsset = mk((path) => [env.FIDB, path], "IE", "f_ie", "ver_ie");
    const getCzAsset =''')
rep('''getCzAsset, saveReport })''', '''getCzAsset, getIeAsset, saveReport })''')
open(p, "w").write(js); print("ok")
