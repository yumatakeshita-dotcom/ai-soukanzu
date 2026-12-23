"""2026-12-23 変更: スロバキア(SK)を足す。D1 kigyo-ee の別の表(f_sk・ver_sk)に入れる。add_ccfilter_css_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "SK: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  SK: { name: "スロバキア", reg: "スロバキア内務省 法人・事業者・公的機関の登録簿(RPO)の一括出力(稼働中の法人。個人事業を除く)", lic: "CC BY 4.0(Register of Legal Persons, Entrepreneurs and Public Authorities, Ministry of Interior of the Slovak Republic)", licUrl: "https://rpo.minv.sk/rpo-api-doc.html", url: /* @__PURE__ */ __name((id) => `https://rpo.statistics.sk/rpo/`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getMdAsset || (async () => null), only: "MD" }];''', '''{ get: opts.getMdAsset || (async () => null), only: "MD" }, { get: opts.getSkAsset || (async () => null), only: "SK" }];''')
rep('''    const getMdAsset =''', '''    const getSkAsset = mk((path) => [env.EEDB, path], "SK", "f_sk", "ver_sk");
    const getMdAsset =''')
rep('''getMdAsset, saveReport })''', '''getMdAsset, getSkAsset, saveReport })''')
open(p, "w").write(js); print("ok")
