#!/usr/bin/env python3
"""企業検索サイト(kigyo-asiapac)と相関図サイト(kigyo-relmap)の見張り。読むだけ・足すだけ。
応答・国ごとの社数(減っていないか)・検索の見本を確かめ、inbox/watchdog/kigyo-日付.md に記録する。
問題があると終了コード1。"""
import re, sys, json, urllib.request, urllib.parse, datetime, os
B = "https://kigyo-asiapac.yuma-takeshita.workers.dev"
R = "https://kigyo-relmap.yuma-takeshita.workers.dev/"
# 国ごとの社数は、トップページに出ている数を読む(データベースは数えない=読み取りの無料枠を使わない)。
# 前回の記録(inbox/watchdog/kigyo_counts.json)より DROP_PCT % 以上減ったら異常。更新で少し減るのは普通。
# 判定: 国が丸ごと消えた(載っていない・0社・半分以下)=赤。DROP_PCT〜50%の減りは「注意」(登記の更新で減ることがある)。
# 比べる相手は前回と、直近の記録の最大値の両方(一度減ったまま「普通」になるのを防ぐ)
DROP_PCT = 1.0
GONE_PCT = 50.0
# 必ず載っているはずの国(国名がトップに無ければ異常)。国を足したらここに足す
COUNTRIES = ["台湾", "オーストラリア", "シンガポール", "英国", "フランス", "ノルウェー", "エストニア",
             "フィンランド", "ラトビア", "チェコ", "アイルランド", "ウクライナ", "モルドバ", "スロバキア", "カナダ(連邦法人)", "アルゼンチン", "キプロス"]
SAMPLES = [("Telstra", "オーストラリア"), ("DBS Bank", "シンガポール"), ("台灣積體電路製造", "台湾"),
           ("Tesco PLC", "英国"), ("TotalEnergies", "フランス")]
# D1の読み取り行数(全DB合計)。無料枠は1日500万行。その7割を超えたら「注意」。Cloudflareの集計を読むだけ
D1_LIMIT, D1_WARN = 5_000_000, 3_500_000
ACC = "b7b515e722cbecf8000c746711d00a41"
STALE_DAYS = 45  # 台湾・オーストラリアのデータがこの日数より古いと「注意」
HIST = "inbox/watchdog/kigyo_counts.json"

def get(url, t=30):
    req = urllib.request.Request(url, headers={"User-Agent": "kigyo-health/1.0"})
    with urllib.request.urlopen(req, timeout=t) as r:
        return r.status, r.read().decode("utf-8", "replace")

jst = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=9)
today = jst.strftime("%Y-%m-%d")
lines, problems, notices = [], [], []
try:
    st, html = get(B + "/")
    lines.append(f"- 企業検索トップ: {st}")
    plain = re.sub(r"<[^>]+>", " ", html)
    try: hist = json.load(open(HIST, encoding="utf-8"))
    except Exception: hist = {}
    prev = hist[sorted(hist)[-1]] if hist else {}
    cur = {}
    peak = {}
    # トップに載っているのに COUNTRIES に無い国(足し忘れ)を知らせる
    seen = {a for a, _ in re.findall(r"([^\s\d,]+)\s*([\d,]{4,})\s*社", plain)} - {"掲載"}
    for k in sorted(seen - set(COUNTRIES)):
        notices.append(f"トップに載っている「{k}」が見張りの国の一覧に無い(COUNTRIES に足す)")
    for d in sorted(hist)[-14:]:
        for k, v in hist[d].items(): peak[k] = max(peak.get(k, 0), v)
    for k in COUNTRIES:
        m = re.search(re.escape(k) + r"\s*([\d,]{4,})\s*社", plain)
        n = int(m.group(1).replace(",", "")) if m else None
        if n is None:
            lines.append(f"- {k}: 社数が読めず(国が消えた可能性) ★異常"); problems.append(f"{k}がトップに載っていない/社数が読めない(国が丸ごと消えた可能性)"); continue
        if n == 0:
            lines.append(f"- {k}: 0社 ★異常"); problems.append(f"{k}が0社"); continue
        cur[k] = n
        pv, pk = prev.get(k), peak.get(k)
        note, bad, warn = "", False, False
        base = max(pv or 0, pk or 0)
        if base:
            pct = (base - n) * 100.0 / base
            if pct >= GONE_PCT: bad = True; note = f"(これまでの最大 {base:,} から {pct:.0f}%減)"
            elif pct >= DROP_PCT: warn = True; note = f"(これまでの最大 {base:,} から {pct:.1f}%減)"
            elif pv and n != pv: note = f"(前回 {pv:,})"
        lines.append(f"- {k}: {n:,}社{note}" + (" ★異常" if bad else " 注意" if warn else ""))
        if bad: problems.append(f"{k}の社数が半分以下に減った({base:,}→{n:,})。国が丸ごと消えた可能性")
        elif warn: notices.append(f"{k}の社数が{pct:.1f}%減った({base:,}→{n:,})。登記の更新なら問題なし")
    if cur:
        tot, ptot = sum(cur.values()), sum(prev.values()) if prev else 0
        pk_tot = max([sum(v.values()) for v in list(hist.values())[-14:]] or [0])
        lines.append(f"- 合計: {tot:,}社" + (f"(直近の最大 {pk_tot:,})" if pk_tot and tot != pk_tot else ""))
        if pk_tot and (pk_tot - tot) * 100.0 / pk_tot >= DROP_PCT:
            (problems if (pk_tot - tot) * 100.0 / pk_tot >= GONE_PCT else notices).append(f"合計が直近の最大 {pk_tot:,} から {tot:,} に減った")
    if cur:
        hist[today] = cur
        os.makedirs("inbox/watchdog", exist_ok=True)
        json.dump(hist, open(HIST, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
except Exception as e:
    problems.append(f"企業検索トップに接続できない: {e}"); lines.append(f"- 企業検索トップ: 失敗 {e}")
# 更新日: 取り込み側の記録(tools/ 以下のREADME・meta.json)で日付が確かめられる国だけ。分からない国は「不明」。
# 週次で足している国(チェコ・エストニアなど)の最新の版の日付は、このリポジトリに記録がないので不明のまま。
KNOWN_DATES = {"英国": ("2026-12-21", "tools/kigyo-uk/README.md"), "ノルウェー": ("2026-12-21", "tools/kigyo-no/README.md")}
try:
    st, mj = get(B + "/c/meta.json"); mj = json.loads(mj)
    for k in ("台湾", "オーストラリア"): KNOWN_DATES[k] = (mj.get("built", "?"), "サイトの meta.json")
    try:
        age = (jst.date() - datetime.date.fromisoformat(mj.get("built", "")[:10])).days
        if age > STALE_DAYS: notices.append(f"台湾・オーストラリアのデータが{age}日前のまま({mj.get('built')[:10]})。更新の要否を確かめる")
    except Exception: pass
except Exception as e:
    lines.append(f"- 台湾・オーストラリアの更新日: 読めず({e})")
# シンガポール: D1 kigyo-sg の ver 表(数行だけ読む。読み取りはほぼ0)から、取り込んだ日を読む
try:
    rq = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{ACC}/d1/database/b1b4af48-9eac-402d-be0e-2b91cc6d01f2/query",
         json.dumps({"sql": "SELECT v,at FROM ver ORDER BY at DESC LIMIT 1"}).encode(),
         {"Content-Type": "application/json", "Authorization": "Bearer x", "User-Agent": "kigyo-health/1.0"})
    r = json.load(urllib.request.urlopen(rq, timeout=30))["result"][0]["results"][0]
    KNOWN_DATES["シンガポール"] = (r["at"][:10], "D1 kigyo-sg の ver 表")
    try:
        sa = (jst.date() - datetime.date.fromisoformat(r["at"][:10])).days
        if sa > 45: notices.append(f"シンガポールのデータが{sa}日前のまま({r['at'][:10]})。毎月20日の更新が動いたか確かめる")
    except Exception: pass
except Exception as e:
    lines.append(f"- シンガポールの更新日: 読めず({e})")
# そのほかの国: 公式の更新日が取れないので、「社数が変わったのを初めて見た日」を自動で記録する(推測ではなく観測)。
# 記録 inbox/watchdog/kigyo_changed.json(足すだけ)。まだ変化を見ていない国は「不明」のまま。
CH = "inbox/watchdog/kigyo_changed.json"
try:
    ch = json.load(open(CH, encoding="utf-8")) if os.path.exists(CH) else {}
    if not ch:  # 初回だけ、これまでの日ごとの記録から変化した日を拾う
        ds = sorted(hist)
        for k in COUNTRIES:
            for a, b in zip(ds, ds[1:]):
                if k in hist[a] and k in hist[b] and hist[a][k] != hist[b][k]: ch[k] = {"on": b, "n": hist[b][k]}
    for k, n in cur.items():
        if k in ch and ch[k]["n"] != n: ch[k] = {"on": today, "n": n}
        elif k not in ch and prev.get(k) not in (None, n): ch[k] = {"on": today, "n": n}
    json.dump(ch, open(CH, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    for k, v in ch.items():
        if k not in KNOWN_DATES: KNOWN_DATES[k] = (v["on"] + "(社数の変化を初めて見た日)", CH)
except Exception as e:
    lines.append(f"- 社数の変化日の記録: 失敗({e})")
lines.append("- データの更新日(確かめられたものだけ): " + " / ".join(
    f"{k} {KNOWN_DATES[k][0]}" if k in KNOWN_DATES else f"{k} 不明" for k in COUNTRIES))
for q, k in SAMPLES:
    try:
        st, h = get(B + "/search?q=" + urllib.parse.quote(q))
        hit = ("/c/" in h) or ("company" in h.lower()) or (q.split()[0].lower() in h.lower())
        lines.append(f"- 検索「{q}」: {st}")
        if st != 200: problems.append(f"検索「{q}」が{st}")
        elif h.count('href="/e/') < 1: problems.append(f"検索「{q}」({k})が見つからない(その国が検索から消えた可能性)")
    except Exception as e:
        problems.append(f"検索「{q}」に失敗: {e}"); lines.append(f"- 検索「{q}」: 失敗")
try:
    st, h = get(R)
    m = re.search(r"LAST_CHECK='([^']*)'", h)
    lc = m.group(1) if m else "?"
    lines.append(f"- 相関図サイト: {st} / 最終確認日 {lc}")
    if st != 200: problems.append(f"相関図サイトが{st}")
    elif lc != "?":
        dd = (jst.date() - datetime.date.fromisoformat(lc)).days
        if dd > 2: problems.append(f"相関図サイトの最終確認日が古い({lc})")
        elif dd == 2: notices.append(f"相関図サイトの最終確認日が2日前({lc})。明日も動かなければ赤になる")
except Exception as e:
    problems.append(f"相関図サイトに接続できない: {e}"); lines.append("- 相関図サイト: 失敗")
try:
    utc = datetime.datetime.now(datetime.timezone.utc).date()
    q = ('query{viewer{accounts(filter:{accountTag:"%s"}){d1AnalyticsAdaptiveGroups(limit:500,filter:{date_geq:"%s",date_leq:"%s"})'
         '{dimensions{date} sum{rowsRead}}}}}') % (ACC, utc - datetime.timedelta(days=1), utc)
    rq = urllib.request.Request("https://api.cloudflare.com/client/v4/graphql", json.dumps({"query": q}).encode(),
         {"Content-Type": "application/json", "Authorization": "Bearer x", "User-Agent": "kigyo-health/1.0"})
    g = json.load(urllib.request.urlopen(rq, timeout=30))["data"]["viewer"]["accounts"][0]["d1AnalyticsAdaptiveGroups"]
    tot = {}
    for x in g: tot[x["dimensions"]["date"]] = tot.get(x["dimensions"]["date"], 0) + x["sum"]["rowsRead"]
    lines.append("- D1の読み取り行数(全DB合計・UTC日、上限500万/日): " + " / ".join(
        f"{d[5:]} {v:,}行({v*100//D1_LIMIT}%)" for d, v in sorted(tot.items())))
    for d, v in sorted(tot.items()):
        if v > D1_WARN: notices.append(f"D1の読み取りが{d}に{v:,}行(無料枠の{v*100//D1_LIMIT}%)。350万を超えた")
except Exception as e:
    lines.append(f"- D1の読み取り行数: 読めず({e})")
if notices: lines += ["- 注意: " + n for n in notices]
status = "問題あり" if problems else ("すべて順調(注意あり)" if notices else "すべて順調")
head = ("**【赤】" + "／".join(problems) + "**\n\n") if problems else ""
out = f"# 企業検索の見張り {today}\n\n{head}**{status}**\n\n" + "\n".join(lines) + "\n"
if problems: out += "\n## 問題\n" + "\n".join("- " + p for p in problems) + "\n"
os.makedirs("inbox/watchdog", exist_ok=True)
open(f"inbox/watchdog/kigyo-{today}.md", "w", encoding="utf-8").write(out)
print(out); sys.exit(1 if problems else 0)
