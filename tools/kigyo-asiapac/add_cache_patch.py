"""2026-12-22 変更: D1の読み取りを減らすため、D1から読んだ検索用ファイル・版の番号を Cache API に入れる
(同じ検索・同じ会社ページの2回目以降はD1を読まない。ファイルは1日、版の番号は10分)。
add_fi_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "cachedGet" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
# 共通の関数: Cache API 経由で文字列を返す
rep('''    let sgVer;
    const getSgAsset''', '''    const cachedGet = /* @__PURE__ */ __name(async (key, ttl, load) => {
      const ck = new Request("https://kigyo-cache.invalid/" + encodeURIComponent(key));
      try {
        const hit = await caches.default.match(ck);
        if (hit) { const t = await hit.text(); return t === "\\u0000null" ? null : t; }
      } catch (e) {}
      const v = await load();
      if (v !== void 0) {
        const body = v == null ? "\\u0000null" : v;
        ctx.waitUntil(caches.default.put(ck, new Response(body, { headers: { "Cache-Control": "public, max-age=" + ttl } })).catch(() => {}));
      }
      return v;
    }, "cachedGet");
    let sgVer;
    const getSgAsset''')
# SG
rep('''      if (!env.SGDB) return null;
      if (sgVer === void 0) sgVer = await env.SGDB.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null);
      const d = await env.SGDB.prepare("SELECT data FROM f WHERE path = ?").bind(sgVer ? `/${sgVer.v}${path}` : path).first("data");
      if (d == null || !sgVer?.z) return d;
      const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
      return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();''',
'''      if (!env.SGDB) return null;
      if (sgVer === void 0) sgVer = JSON.parse(await cachedGet("ver:SG", 600, async () => JSON.stringify(await env.SGDB.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null))));
      return await cachedGet("f:SG:" + (sgVer ? sgVer.v : "") + path, 86400, async () => {
        const d = await env.SGDB.prepare("SELECT data FROM f WHERE path = ?").bind(sgVer ? `/${sgVer.v}${path}` : path).first("data").catch(() => void 0);
        if (d == null || !sgVer?.z) return d;
        const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
        return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      });''')
# 他の国
rep('''    const mk = (getDb) => {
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
    };''', '''    const mk = (getDb, tag) => {
      let ver;
      return async (path) => {
        const [db, key] = getDb(path);
        if (!db) return null;
        if (ver === void 0) ver = JSON.parse(await cachedGet("ver:" + tag + (key.startsWith("/n/") ? "n" : "c"), 600, async () => JSON.stringify(await db.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null))));
        if (!ver) return null;
        return await cachedGet("f:" + tag + ":" + ver.v + key, 86400, async () => {
          const d = await db.prepare("SELECT data FROM f WHERE path = ?").bind(`/${ver.v}${key}`).first("data").catch(() => void 0);
          if (d == null) return d;
          const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
          return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
        });
      };
    };''')
for t,db in (("GB",'path.startsWith("/n/") ? env.DB_UK2 : env.DB_UK'),("NO","env.NODB"),("EE","env.EEDB"),("FI","env.FIDB")):
    pass
js = js.replace('''[path.startsWith("/n/") ? env.DB_UK2 : env.DB_UK, path]);''','''[path.startsWith("/n/") ? env.DB_UK2 : env.DB_UK, path], "GB");''')
js = js.replace('''mk((path) => [env.NODB, path]);''','''mk((path) => [env.NODB, path], "NO");''')
js = js.replace('''mk((path) => [env.EEDB, path]);''','''mk((path) => [env.EEDB, path], "EE");''')
js = js.replace('''mk((path) => [env.FIDB, path]);''','''mk((path) => [env.FIDB, path], "FI");''')
open(p, "w").write(js); print("ok")
