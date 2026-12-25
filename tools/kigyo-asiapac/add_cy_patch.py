"""2026-12-25 変更: キプロス(CY)を足す。D1 kigyo-ee の別の表(f_cy・ver_cy)に入れる。add_ar_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "CY: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  CY: { name: "キプロス", reg: "キプロス会社登録局 登録簿のオープンデータ(稼働中の会社・外国会社・協同組合。商号・抹消・清算中は除く)", lic: "CC BY 4.0(Department of Registrar of Companies and Intellectual Property)", licUrl: "https://data.gov.cy/en/dataset/1026", url: /* @__PURE__ */ __name((id) => `https://efiling.drcor.mcit.gov.cy/DrcorPublic/SearchForm.aspx?sc=0`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getArAsset || (async () => null), only: "AR" }];''', '''{ get: opts.getArAsset || (async () => null), only: "AR" }, { get: opts.getCyAsset || (async () => null), only: "CY" }];''')
rep('''    const getArAsset =''', '''    const getCyAsset = mk((path) => [env.EEDB, path], "CY", "f_cy", "ver_cy");
    const getArAsset =''')
rep('''getArAsset, saveReport })''', '''getArAsset, getCyAsset, saveReport })''')
open(p, "w").write(js); print("ok")
