"""2026-12-22 変更: 英国(GB、D1 kigyo-uk=詳細・kigyo-uk2=検索用)とノルウェー(NO、D1 kigyo-no)を足す。
add_sg_v2_patch.py のあとに当てる。worker.js を書きかえる(何度当てても1回分だけ)。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "GB: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''url: /* @__PURE__ */ __name((id) => `https://www.bizfile.gov.sg/`, "url") }
};''', '''url: /* @__PURE__ */ __name((id) => `https://www.bizfile.gov.sg/`, "url") },
  // 2026-12-22 追加: 英国・ノルウェー
  GB: { name: "英国", reg: "英国 Companies House(BasicCompanyData、稼働中の会社のみ)", lic: "Open Government Licence v3.0", licUrl: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", url: /* @__PURE__ */ __name((id) => `https://find-and-update.company-information.service.gov.uk/company/${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー", reg: "ノルウェー Brønnøysundregistrene(Enhetsregisteret、稼働中のみ)", lic: "NLOD 2.0", licUrl: "https://data.norge.no/nlod/en/2.0", url: /* @__PURE__ */ __name((id) => `https://virksomhet.brreg.no/nb/oppslag/enheter/${encodeURIComponent(id)}`, "url") }
};''')
rep('''  const SRC = [{ get: getAsset }, { get: getSgAsset, only: "SG" }];''',
'''  const getGbAsset = opts.getGbAsset || (async () => null);
  const getNoAsset = opts.getNoAsset || (async () => null);
  const SRC = [{ get: getAsset }, { get: getSgAsset, only: "SG" }, { get: getGbAsset, only: "GB" }, { get: getNoAsset, only: "NO" }];''')
rep('''    return createApp({ getAsset, getSgAsset }).fetch(request, env, ctx);''',
'''    const mk = (getDb) => {
      let ver;
      return async (path) => {
        const [db, key] = getDb(path);
        if (!db) return null;
        if (ver === void 0) ver = await db.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null);
        if (!ver) return null;
        const d = await db.prepare("SELECT data FROM f WHERE path = ?").bind(`/${ver.v}${key}`).first("data");
        if (d == null) return null;
        const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
        return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      };
    };
    const getGbAsset = mk((path) => [path.startsWith("/n/") ? env.DB_UK2 : env.DB_UK, path]);
    const getNoAsset = mk((path) => [env.NODB, path]);
    return createApp({ getAsset, getSgAsset, getGbAsset, getNoAsset }).fetch(request, env, ctx);''')
open(p, "w").write(js); print("ok")
