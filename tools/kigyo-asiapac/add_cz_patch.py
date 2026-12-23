"""2026-12-23 変更: チェコ(CZ)を足す。データベースの数の上限(無料は10個)のため、D1 kigyo-ee の中の別の表(f_cz・ver_cz)に入れる。
検索の先頭文字の細分けを26文字まで読む。add_fr_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "CZ: {" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('''  NO: { name: "ノルウェー",''', '''  CZ: { name: "チェコ", reg: "チェコ統計局(ČSÚ)事業者登録 RES(opendata.csu.gov.cz、稼働中の法人・団体。個人事業主を除く)", lic: "オープンデータ(著作物・データベース権・個人データを含まない旨が data.gov.cz に記載)", licUrl: "https://csu.gov.cz/produkty/registr-ekonomickych-subjektu-otevrena-data", url: /* @__PURE__ */ __name((id) => `https://ares.gov.cz/ekonomicke-subjekty?ico=${encodeURIComponent(id)}`, "url") },
  NO: { name: "ノルウェー",''')
rep('''only: "FR" }];''', '''only: "FR" }, { get: opts.getCzAsset || (async () => null), only: "CZ" }];''')
rep('''    const mk = (getDb, tag) => {''', '''    const mk = (getDb, tag, tf = "f", tv = "ver") => {''')
rep('''await db.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null))));
        if (!ver) return null;
        return await cachedGet("f:" + tag''', '''await db.prepare(`SELECT v, z FROM ${tv} ORDER BY v DESC LIMIT 1`).first().catch(() => null))));
        if (!ver) return null;
        return await cachedGet("f:" + tag''')
rep('''const d = await db.prepare("SELECT data FROM f WHERE path = ?").bind(`/${ver.v}${key}`).first("data").catch(() => void 0);
          if (d == null) return d;''', '''const d = await db.prepare(`SELECT data FROM ${tf} WHERE path = ?`).bind(`/${ver.v}${key}`).first("data").catch(() => void 0);
          if (d == null) return d;''')
rep('''    const getFrAsset =''', '''    const getCzAsset = mk((path) => [env.EEDB, path], "CZ", "f_cz", "ver_cz");
    const getFrAsset =''')
rep('''getLvAsset, getFrAsset })''', '''getLvAsset, getFrAsset, getCzAsset })''')
rep('''while (L < 14 && hot[L]?.has(''', '''while (L < 26 && hot[L]?.has(''')
open(p, "w").write(js); print("ok")
