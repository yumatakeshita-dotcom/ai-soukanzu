"""2026-12-22 変更: エストニア(EE、D1 kigyo-ee)を足す。add_uk_no_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "EE: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  EE: { name: "エストニア", reg: "エストニア 商業登記(Äriregister、RIK、登録中のみ)", lic: "CC BY 4.0", licUrl: "https://creativecommons.org/licenses/by/4.0/", url: /* @__PURE__ */ __name((id) => `https://ariregister.rik.ee/est/company/${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: getNoAsset, only: "NO" }];''', '''{ get: getNoAsset, only: "NO" }, { get: opts.getEeAsset || (async () => null), only: "EE" }];''')
rep('''    const getNoAsset = mk((path) => [env.NODB, path]);''', '''    const getNoAsset = mk((path) => [env.NODB, path]);
    const getEeAsset = mk((path) => [env.EEDB, path]);''')
rep('''createApp({ getAsset, getSgAsset, getGbAsset, getNoAsset })''', '''createApp({ getAsset, getSgAsset, getGbAsset, getNoAsset, getEeAsset })''')
open(p, "w").write(js); print("ok")
