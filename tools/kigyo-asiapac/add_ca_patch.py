"""2026-12-25 変更: カナダ連邦法人(CA)を足す。D1 kigyo-lv の別の表(f_ca・ver_ca)に入れる。add_verfix_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "CA: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  CA: { name: "カナダ(連邦法人)", reg: "カナダ産業省 Corporations Canada 連邦法人データベース(稼働中の連邦法人のみ。州の登記は含まない)", lic: "Open Government Licence - Canada", licUrl: "https://open.canada.ca/en/open-government-licence-canada", url: /* @__PURE__ */ __name((id) => `https://ised-isde.canada.ca/cc/lgcy/fdrlCrpDsplyCrpPrflRprt.html?corpId=${encodeURIComponent(id)}&V_TOKEN=0&lang=eng`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getSkAsset || (async () => null), only: "SK" }];''', '''{ get: opts.getSkAsset || (async () => null), only: "SK" }, { get: opts.getCaAsset || (async () => null), only: "CA" }];''')
rep('''    const getSkAsset =''', '''    const getCaAsset = mk((path) => [env.LVDB, path], "CA", "f_ca", "ver_ca");
    const getSkAsset =''')
rep('''getSkAsset, saveReport })''', '''getSkAsset, getCaAsset, saveReport })''')
open(p, "w").write(js); print("ok")
