"""2026-12-23 変更: 「見つからない会社を知らせる」入力欄(/report)。集めるのは会社名と国だけ(名前・メール・IPは保存しない)。
保存先は D1 kigyo-ee の表 reports(day, cc, name, at)。書き込みを使い切らないよう、1日の合計100件・同じ接続元は1時間に3件まで
(接続元はハッシュにしてキャッシュにだけ置き、D1には入れない)。ダミー欄(website)に値があれば保存しない。
メールアドレス・電話番号に見える入力は断る。add_cz_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "/report" in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    assert js.count(a) == 1, a[:80]
    js = js.replace(a, b)
# 検索結果ページに案内を足す
rep('''    return c.html(page({ title: `\\u300C${q}\\u300D\\u306E\\u691C\\u7D22\\u7D50\\u679C | ${SITE.name}`, body, noindex: true }));''',
'''    const more = q && !short ? `<div class="card"><p>探している会社が出ませんか? <a href="/report?name=${encodeURIComponent(q)}">会社名と国を知らせる</a>(次の更新の参考にします)</p></div>` : "";
    return c.html(page({ title: `\\u300C${q}\\u300D\\u306E\\u691C\\u7D22\\u7D50\\u679C | ${SITE.name}`, body: body + more, noindex: true }));''')
# 画面とPOST
rep('''  app.get("/robots.txt",''', '''  const reportForm = /* @__PURE__ */ __name((name, msg, ok) => page({ title: "見つからない会社を知らせる | " + SITE.name, noindex: true, body: `<h1 class="page">見つからない会社を知らせる</h1><div class="card">${msg ? `<p><b>${esc(msg)}</b></p>` : ""}${ok ? '<p><a href="/">トップへ戻る</a></p>' : `<p>探している会社が出なかったときに、<b>会社名と国だけ</b>を送れます。お名前・メールアドレス・電話番号などは入力しないでください(保存しません)。次にデータを足す国を決める参考にします。個別の返事はしません。</p>
<form method="post" action="/report"><p><label>会社名(2〜80文字)<br><input type="text" name="name" value="${esc(name || "")}" maxlength="80" required style="width:100%;font:inherit;padding:9px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)"></label></p>
<p><label>国<br><select name="cc" required style="font:inherit;padding:9px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)">${Object.entries(CC).map(([k, v]) => `<option value="${k}">${esc(v.name)}(収録済み)</option>`).join("")}<option value="OTHER" selected>まだ収録していない国</option></select></label></p>
<p style="display:none"><label>website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
<p><button type="submit">送る</button></p></form>`}</div>` }), "reportForm");
  app.get("/report", (c) => c.html(reportForm((c.req.query("name") || "").slice(0, 80))));
  app.post("/report", async (c) => {
    const f = await c.req.parseBody().catch(() => ({}));
    if (f.website) return c.html(reportForm("", "ありがとうございました。", true));
    const name = String(f.name || "").trim().replace(/\\s+/g, " ").slice(0, 80), cc = String(f.cc || "");
    if (name.length < 2) return c.html(reportForm(name, "会社名を2文字以上で入力してください。"), 400);
    if (!(cc === "OTHER" || CC[cc])) return c.html(reportForm(name, "国を選んでください。"), 400);
    if (/@|https?:|www\\./i.test(name) || (name.replace(/\\D/g, "").length >= 7 && name.replace(/[\\d\\s\\-+()]/g, "").length < 2)) return c.html(reportForm("", "メールアドレス・電話番号・URLは入力しないでください。"), 400);
    const res = opts.saveReport ? await opts.saveReport(c.req.header("cf-connecting-ip") || "", cc, name) : "off";
    if (res === "limit") return c.html(reportForm(name, "たくさん届いているため、しばらくしてからもう一度お試しください。"), 429);
    if (res !== "ok") return c.html(reportForm(name, "いまは受け付けられません。"), 503);
    return c.html(reportForm("", "ありがとうございました。次にデータを足す国の参考にします。", true));
  });
  app.get("/robots.txt",''')
rep('''"User-agent: *\\nAllow: /\\nDisallow: /search\\n"''', '''"User-agent: *\\nAllow: /\\nDisallow: /search\\nDisallow: /report\\n"''')
# worker側: 保存と制限
rep('''createApp({ getAsset, getSgAsset, getGbAsset, getNoAsset, getEeAsset, getFiAsset, getLvAsset, getFrAsset, getCzAsset })''',
'''createApp({ getAsset, getSgAsset, getGbAsset, getNoAsset, getEeAsset, getFiAsset, getLvAsset, getFrAsset, getCzAsset, saveReport })''')
rep('''    const mk = (getDb, tag, tf = "f", tv = "ver") => {''', '''    const saveReport = /* @__PURE__ */ __name(async (ip, cc, name) => {
      if (!env.EEDB) return "off";
      const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
      const now = new Date(), day = now.toISOString().slice(0, 10), hour = now.toISOString().slice(0, 13);
      const rk = new Request("https://kigyo-cache.invalid/rl/" + await sha("kigyo-report:" + ip) + "/" + hour);
      const hit = await caches.default.match(rk).catch(() => null);
      const n = hit ? Number(await hit.text()) || 0 : 0;
      if (n >= 3) return "limit";
      const dk = new Request("https://kigyo-cache.invalid/rd/" + day);
      const dh = await caches.default.match(dk).catch(() => null);
      let dn = dh ? Number(await dh.text()) || 0 : null;
      if (dn === null) dn = Number(await env.EEDB.prepare("SELECT COUNT(*) AS n FROM reports WHERE day = ?").bind(day).first("n").catch(() => 0)) || 0;
      if (dn >= 100) return "limit";
      try {
        await env.EEDB.prepare("INSERT INTO reports (day, cc, name, at) VALUES (?, ?, ?, ?)").bind(day, cc, name, now.toISOString()).run();
      } catch (e) { return "err"; }
      ctx.waitUntil(Promise.all([caches.default.put(rk, new Response(String(n + 1), { headers: { "Cache-Control": "max-age=3600" } })), caches.default.put(dk, new Response(String(dn + 1), { headers: { "Cache-Control": "max-age=3600" } }))]).catch(() => {}));
      return "ok";
    }, "saveReport");
    const mk = (getDb, tag, tf = "f", tv = "ver") => {''')
open(p, "w").write(js); print("ok")
