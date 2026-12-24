"""2026-12-24 変更: 版の読み込みに一度失敗(null)すると、そのワーカーが入れ替わるまで国が消える不具合を直す。
失敗(null)は覚えず(キャッシュにも入れず)、次の検索でやり直す。2026-12-24 朝に英国が検索から消えた原因。add_group_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "verfix" in js:
    print("already"); raise SystemExit
a = '''        if (ver === void 0) ver = JSON.parse(await cachedGet("ver:" + tag + (key.startsWith("/n/") ? "n" : "c"), 600, async () => JSON.stringify(await db.prepare(`SELECT v, z FROM ${tv} ORDER BY v DESC LIMIT 1`).first().catch(() => null))));
        if (!ver) return null;'''
b = '''        if (!ver) { /* verfix */
          const t = await cachedGet("ver:" + tag + (key.startsWith("/n/") ? "n" : "c"), 600, async () => { const x = await db.prepare(`SELECT v, z FROM ${tv} ORDER BY v DESC LIMIT 1`).first().catch(() => null); return x ? JSON.stringify(x) : void 0; });
          ver = t ? JSON.parse(t) : void 0;
        }
        if (!ver) return null;'''
assert js.count(a) == 1
js = js.replace(a, b)
open(p, "w").write(js); print("ok")
