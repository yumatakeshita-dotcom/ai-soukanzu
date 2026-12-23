"""2026-12-23 変更: 検索に「国で絞り込み」を付ける(cc=XX)。選んだ国の入れ物だけを読むので、読み取りも減る。
上の検索欄(全ページ)とトップの検索欄に国の選択を足す。add_legx_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "ccSelect" in js:
    print("already"); raise SystemExit
def rep(a, b, n=1):
    global js
    assert js.count(a) == n, (a[:80], js.count(a))
    js = js.replace(a, b)
rep('function page({ title, desc = "", body, canonical = "", noindex = false }) {', '''var ccSelect = /* @__PURE__ */ __name((cc) => `<select name="cc" aria-label="\\u56FD\\u3067\\u7D5E\\u308A\\u8FBC\\u307F"><option value="">\\u3059\\u3079\\u3066\\u306E\\u56FD</option>${Object.entries(CC).map(([k, v]) => `<option value="${k}"${k === cc ? " selected" : ""}>${v.name}</option>`).join("")}</select>`, "ccSelect");
function page({ title, desc = "", body, canonical = "", noindex = false, cc = "" }) {''')
rep('<form action="/search" method="get" role="search"><input type="search" name="q" placeholder="\\u4F1A\\u793E\\u540D(\\u4F8B: \\u53F0\\u7A4D\\u96FB / Telstra / \\u9D3B\\u6D77)" aria-label="\\u4F1A\\u793E\\u540D\\u3067\\u691C\\u7D22"><button>', '<form action="/search" method="get" role="search"><input type="search" name="q" placeholder="\\u4F1A\\u793E\\u540D(\\u4F8B: \\u53F0\\u7A4D\\u96FB / Telstra / \\u9D3B\\u6D77)" aria-label="\\u4F1A\\u793E\\u540D\\u3067\\u691C\\u7D22">${ccSelect(cc)}<button>')
rep('.top form{flex:1;display:flex;gap:8px;min-width:0}', '.top form{flex:1;display:flex;gap:8px;min-width:0}select{font:inherit;max-width:40%;padding:9px 8px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)}.hero select{border:0;padding:13px 10px;font-size:15px}')
rep('const search = /* @__PURE__ */ __name(async (q) => {\n    const rs = await Promise.all(SRC.map((s) =>', 'const search = /* @__PURE__ */ __name(async (q, cc = "") => {\n    const only = cc ? SRC.filter((s) => s.only === cc || !s.only && (cc === "TW" || cc === "AU")) : SRC;\n    const rs = await Promise.all(only.map((s) =>')
rep('if (i < l.length && out.length < 80 && !seen.has(', 'if (i < l.length && out.length < 80 && (!cc || l[i].cc === cc) && !seen.has(')
rep('const { rows, short } = q ? await search(q) : { rows: [], short: true };', 'const ccq = (c.req.query("cc") || "").toUpperCase(), cc = CC[ccq] ? ccq : "";\n    const { rows, short } = q ? await search(q, cc) : { rows: [], short: true };')
rep('body: body + more, noindex: true }));', 'body: body + more, noindex: true, cc }));')
rep('aria-label="\\u691C\\u7D22"><button>', 'aria-label="\\u691C\\u7D22">${ccSelect("")}<button>')
open(p, "w").write(js); print("ok")
