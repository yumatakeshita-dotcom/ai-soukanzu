"""2026-12-23 変更: 国を絞らない検索結果を、国ごとにまとめて見せる(件数つき。「この国だけ見る」のリンク付き)。add_sk_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "groupRows" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
rep('function page({ title, desc = "", body, canonical = "", noindex = false, cc = "" }) {', '''var groupRows = /* @__PURE__ */ __name((rows, q, cc, li) => {
  if (cc) return `<ul class="list">${rows.map((r) => li(r)).join("")}</ul>`;
  const g = /* @__PURE__ */ new Map();
  for (const r of rows) (g.get(r.cc) || g.set(r.cc, []).get(r.cc)).push(r);
  if (g.size < 2) return `<ul class="list">${rows.map((r) => li(r)).join("")}</ul>`;
  return [...g.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, rs]) => `<h2 class="grp">${esc(CC[k]?.name || k)} <small>${rs.length}\\u4EF6</small> <a href="/search?q=${encodeURIComponent(q)}&cc=${k}">\\u3053\\u306E\\u56FD\\u3060\\u3051\\u898B\\u308B</a></h2><ul class="list">${rs.map((r) => li(r)).join("")}</ul>`).join("");
}, "groupRows");
function page({ title, desc = "", body, canonical = "", noindex = false, cc = "" }) {''')
rep('rows.length ? `<ul class="list">${rows.map((r) => `<li>', 'rows.length ? `${groupRows(rows, q, cc, (r) => `<li>')
rep('</li>`).join("")}</ul>` : "<p>\\u898B\\u3064', '</li>`)}` : "<p>\\u898B\\u3064')
rep('.top form{flex:1;display:flex;gap:8px;min-width:0}', '.grp{font-size:16px;margin:18px 0 4px}.grp small{color:var(--muted,#667);font-weight:400}.grp a{font-size:13px;font-weight:400;margin-left:8px}.top form{flex:1;display:flex;gap:8px;min-width:0}')
open(p, "w").write(js); print("ok")
