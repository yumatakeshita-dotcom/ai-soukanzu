"""2026-12-23 変更: 検索結果の並び順。入力と(法人格を除いて)同じ名前を先に、次に名前の短いものを先に出す
(「Tesco」で TESCO PLC が上に来る)。add_cache_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "rankKey" in js:
    print("already"); raise SystemExit
a = '''return { rows: JSON.parse(t).filter((r) => core(r[2]).startsWith(cq)).slice(0, 80)'''
assert js.count(a) == 1
b = '''const rankKey = (r) => { const c = core(r[2]); return (c === cq ? 0 : 1) * 1e6 + c.length; };
    return { rows: JSON.parse(t).filter((r) => core(r[2]).startsWith(cq)).sort((x, y) => rankKey(x) - rankKey(y)).slice(0, 80)'''
js = js.replace(a, b)
open(p, "w").write(js); print("ok")
