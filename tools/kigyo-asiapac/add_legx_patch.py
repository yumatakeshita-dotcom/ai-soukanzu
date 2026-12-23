"""2026-12-23 変更: 国ごとの「会社の種類の語」(legx.json: ウクライナ・モルドバ)を検索の照合にも使う。
作り方(build_sg.mjs の LEGX)と同じ語を使わないと、名前の先頭の「有限責任会社」などで検索にかからない。add_uamd_patch.py のあとに当てる。"""
import os, json
d = os.path.dirname(__file__)
p = os.path.join(d, "worker.js")
js = open(p).read()
if "LEGX_BY" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
lx = json.load(open(os.path.join(d, "legx.json")))
rep('var core = /* @__PURE__ */ __name((name) => {', 'var LEGX_BY = ' + json.dumps({k: sorted(v) for k, v in lx.items()}, ensure_ascii=False) + ';\nvar core = /* @__PURE__ */ __name((name, cc) => {\n  const X = LEGX_BY[cc], has = (w) => LEG.has(w) || (X && X.includes(w));')
rep('if (toks.length > 1 && LEG.has(toks[toks.length - 1])) toks.pop();\n    else if (toks.length > 1 && LEG.has(toks[0])) toks.shift();', 'if (toks.length > 1 && has(toks[toks.length - 1])) toks.pop();\n    else if (toks.length > 1 && has(toks[0])) toks.shift();')
rep('const cq = core(q), cp = Array.from(cq);', 'const cq = core(q, s.only), cp = Array.from(cq);')
rep('const c = core(r[2]); return', 'const c = core(r[2], s.only); return')
rep('.filter((r) => core(r[2]).startsWith(cq))', '.filter((r) => core(r[2], s.only).startsWith(cq))')
open(p, "w").write(js); print("ok")
