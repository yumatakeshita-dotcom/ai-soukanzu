"""2026-12-25 変更: アルゼンチン(AR)を足す。D1 kigyo-ee の別の表(f_ar・ver_ar)に入れる。add_ca_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "AR: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  AR: { name: "アルゼンチン", reg: "アルゼンチン法務省 全国法人登録簿(情報元はARCA。解散の情報が公開元になく、登録のある法人をすべて載せる)", lic: "CC BY 4.0(Ministerio de Justicia, Registro Nacional de Sociedades)", licUrl: "https://datos.jus.gob.ar/dataset/registro-nacional-de-sociedades", url: /* @__PURE__ */ __name((id) => `https://www.argentina.gob.ar/justicia/registro-nacional-sociedades`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getCaAsset || (async () => null), only: "CA" }];''', '''{ get: opts.getCaAsset || (async () => null), only: "CA" }, { get: opts.getArAsset || (async () => null), only: "AR" }];''')
rep('''    const getCaAsset =''', '''    const getArAsset = mk((path) => [env.EEDB, path], "AR", "f_ar", "ver_ar");
    const getCaAsset =''')
rep('''getCaAsset, saveReport })''', '''getCaAsset, getArAsset, saveReport })''')
open(p, "w").write(js); print("ok")
