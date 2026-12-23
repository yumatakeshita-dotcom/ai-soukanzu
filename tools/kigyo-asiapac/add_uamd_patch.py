"""2026-12-23 変更: ウクライナ(UA、D1 kigyo-lv の f_ua)とモルドバ(MD、D1 kigyo-fi の f_md)を足す。add_ie_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "UA: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  UA: { name: "ウクライナ", reg: "ウクライナ法務省 統一国家登録簿(EDR)(data.gov.ua、登録中の法人のみ。個人事業主・住所は未収録)", lic: "CC BY(Creative Commons Attribution)", licUrl: "https://data.gov.ua/dataset/a1799820-195b-4982-8141-6e84f58103e7", url: /* @__PURE__ */ __name((id) => `https://usr.minjust.gov.ua/content/free-search`, "url") },
  MD: { name: "モルドバ", reg: "モルドバ公共サービス庁(ASP)国家法人登録簿(RSUD)(asp.gov.md、稼働中の法人・団体。個人事業・農家を除く)", lic: "標準ライセンス(オープンデータ法 109/2025。商用を含む再利用可)", licUrl: "https://dataset.gov.md/", url: /* @__PURE__ */ __name((id) => `https://date.gov.md/`, "url") },
  NO: { name: "ノルウェー",''')
rep('''{ get: opts.getIeAsset || (async () => null), only: "IE" }];''', '''{ get: opts.getIeAsset || (async () => null), only: "IE" }, { get: opts.getUaAsset || (async () => null), only: "UA" }, { get: opts.getMdAsset || (async () => null), only: "MD" }];''')
rep('''    const getIeAsset =''', '''    const getUaAsset = mk((path) => [env.LVDB, path], "UA", "f_ua", "ver_ua");
    const getMdAsset = mk((path) => [env.FIDB, path], "MD", "f_md", "ver_md");
    const getIeAsset =''')
rep('''getIeAsset, saveReport })''', '''getIeAsset, getUaAsset, getMdAsset, saveReport })''')
open(p, "w").write(js); print("ok")
