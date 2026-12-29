"""2026-12-29 台湾の「差分(重ね書き)」を worker.js に足す。D1 は既存の kigyo-fr2 に新しい表 f_tw を足して使う(表が無ければ何も起きない=今のまま動く)。
- 台湾の今のファイル(82万社)は消さず、その上に「増えた・変わった・見つからなくなった」だけを重ねる
- 重ねる中身は D1 の表 f_tw の path='/ov.json' 1行(JSON): {"v":"版","ids":{"統一編号":[名前,所在地,設立日,印]}}  印 n=増えた c=変わった x=最新の公式データに見つからない
- 検索: 変わった・見つからない会社の古い行は出さず、増えた・変わった会社を前に出す。詳細ページ: 変わった会社は新しい所在地、見つからない会社は消さずに注意書きつきで残す
- env.FRDB2(既存のD1の空き。新しいD1は10個の上限で作れない)の表 f_tw が無い・読めないときは、重ねずに今のまま(安全側)
add_cy_patch.py などのあとに当てる。何度当てても同じ(2回目は何もしない)。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "getTwOv" in js:
    print("すでに入っています"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
# 1) 重ね書きの読み出し(createApp の中)
rep('''  const getGbAsset = opts.getGbAsset || (async () => null);''',
'''  const getGbAsset = opts.getGbAsset || (async () => null);
  let twOvMemo;
  const twOv = /* @__PURE__ */ __name(async () => {
    if (twOvMemo !== void 0) return twOvMemo;
    try {
      const t = opts.getTwOv ? await opts.getTwOv() : null;
      const o = t ? JSON.parse(t) : null;
      twOvMemo = o && o.ids ? o : null;
    } catch (e) { twOvMemo = null; }
    return twOvMemo;
  }, "twOv");''')
# 2) 詳細ページ
rep('''    return r ? { cc: r[0], id: r[1], name: r[2], kind: r[3], city: r[4], post: r[5], since: r[6], sic: r[7], old: r[8] || "" } : null;
  }, "shardRow");''',
'''    const row = r ? { cc: r[0], id: r[1], name: r[2], kind: r[3], city: r[4], post: r[5], since: r[6], sic: r[7], old: r[8] || "" } : null;
    if (cc === "TW") {
      const o = await twOv(), v = o && o.ids[id];
      if (v) {
        if (v[3] === "x") { if (row) row.kind = "\\u6700\\u65B0\\u306E\\u516C\\u5F0F\\u30C7\\u30FC\\u30BF\\u306B\\u898B\\u3064\\u304B\\u308A\\u307E\\u305B\\u3093(\\u9589\\u9396\\u306E\\u53EF\\u80FD\\u6027\\u30FB" + (o.v || "") + "\\u6642\\u70B9)"; }
        else return { cc, id, name: v[0], kind: row ? row.kind : "", city: v[1], post: row ? row.post : "", since: v[2], sic: row ? row.sic : "", old: row && row.name !== v[0] ? row.name : "" };
      }
    }
    return row;
  }, "shardRow");''')
# 3) 検索
rep('''    return { rows: out };
  }, "search");''',
'''    const ov = !cc || cc === "TW" ? await twOv() : null;
    if (!ov) return { rows: out };
    const cq = core(q, "TW");
    const base = out.filter((r) => !(r.cc === "TW" && ov.ids[r.id]));
    const add = Object.entries(ov.ids).filter(([, v]) => v[3] !== "x" && core(v[0], "TW").startsWith(cq)).map(([id, v]) => ({ cc: "TW", id, name: v[0], city: v[1], old: "" }));
    add.sort((x, y) => (core(x.name, "TW") === cq ? 0 : 1) - (core(y.name, "TW") === cq ? 0 : 1) || x.name.length - y.name.length);
    return { rows: [...add.slice(0, 20), ...base].slice(0, 80) };
  }, "search");''')
# 4) D1 からの読み出し(fetch の中)
rep('''    return createApp({ getAsset, getSgAsset,''',
'''    const getTwOv = async () => !env.FRDB2 ? null : await cachedGet("ov:TW", 600, async () => await env.FRDB2.prepare("SELECT data FROM f_tw WHERE path = '/ov.json'").first("data").catch(() => void 0));
    return createApp({ getTwOv, getAsset, getSgAsset,''')

# 登記状態つき(v[4])の表示。ov の印x に5番目として公式の状態(解散・廃止など)を入れると、それを出す
rep(r'''        if (v[3] === "x") { if (row) row.kind = "\u6700\u65B0\u306E\u516C\u5F0F\u30C7\u30FC\u30BF\u306B\u898B\u3064\u304B\u308A\u307E\u305B\u3093(\u9589\u9396\u306E\u53EF\u80FD\u6027\u30FB" + (o.v || "") + "\u6642\u70B9)"; }''', r'''        if (v[3] === "x") { if (row) row.kind = (v[4] ? "\u516C\u5F0F\u306E\u767B\u8A18\u72B6\u614B: " + v[4] + "(\u73FE\u5728\u306F\u6D3B\u52D5\u4E2D\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u30FB" + (o.v || "") + "\u6642\u70B9)" : "\u6700\u65B0\u306E\u516C\u5F0F\u30C7\u30FC\u30BF\u306B\u898B\u3064\u304B\u308A\u307E\u305B\u3093(\u9589\u9396\u306E\u53EF\u80FD\u6027\u30FB" + (o.v || "") + "\u6642\u70B9)"); }''')
open(p, "w").write(js)
print("ok")
