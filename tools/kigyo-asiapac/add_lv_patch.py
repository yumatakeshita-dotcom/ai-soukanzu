"""2026-12-23 変更: ラトビア(LV、D1 kigyo-lv)を足す。add_rank_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "LV: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  LV: { name: "ラトビア", reg: "ラトビア 企業登記所(Uzņēmumu reģistrs、data.gov.lv、稼働中のみ)", lic: "CC0 1.0", licUrl: "https://creativecommons.org/publicdomain/zero/1.0/", url: /* @__PURE__ */ __name((id) => `https://www.ur.gov.lv/`, "url") },
  NO: { name: "ノルウェー",''')
rep('''only: "FI" }];''', '''only: "FI" }, { get: opts.getLvAsset || (async () => null), only: "LV" }];''')
rep('''    const getFiAsset = mk((path) => [env.FIDB, path], "FI");''', '''    const getFiAsset = mk((path) => [env.FIDB, path], "FI");
    const getLvAsset = mk((path) => [env.LVDB, path], "LV");''')
rep('''getEeAsset, getFiAsset })''', '''getEeAsset, getFiAsset, getLvAsset })''')
open(p, "w").write(js); print("ok")
