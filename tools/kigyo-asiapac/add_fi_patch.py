"""2026-12-22 変更: フィンランド(FI、D1 kigyo-fi)を足す。検索の先頭文字の細かい分けを6→10文字まで読めるようにする。add_ee_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "FI: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  FI: { name: "フィンランド", reg: "フィンランド 特許登録庁(PRH)YTJオープンデータ(稼働中のみ)", lic: "CC BY 4.0", licUrl: "https://creativecommons.org/licenses/by/4.0/", url: /* @__PURE__ */ __name((id) => `https://tietopalvelu.ytj.fi/yritys/${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー",''')
rep('''only: "EE" }];''', '''only: "EE" }, { get: opts.getFiAsset || (async () => null), only: "FI" }];''')
rep('''    const getEeAsset = mk((path) => [env.EEDB, path]);''', '''    const getEeAsset = mk((path) => [env.EEDB, path]);
    const getFiAsset = mk((path) => [env.FIDB, path]);''')
rep('''getNoAsset, getEeAsset })''', '''getNoAsset, getEeAsset, getFiAsset })''')
rep('''while (L < 6 && hot[L]?.has(''', '''while (L < 10 && hot[L]?.has(''')
open(p, "w").write(js); print("ok")
