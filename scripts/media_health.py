#!/usr/bin/env python3
"""動画・音声の確認の健康記録(2026/12/23追加。足すだけ)。
- inbox/youtube/health.json に、その日の「確かめ待ち一覧の件数」と「2日以上続けて見られないチャンネル・番組」を足す(同じ日は置き換え)
- 見張り役(watchdog.py)がこの記録を読んで、続けて断られたものを表示に出す
"""
import datetime, glob, json, os, re, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "inbox", "youtube", "health.json")
JST = datetime.timezone(datetime.timedelta(hours=9))


def day_of(path):
    m = re.search(r"(\d{4}-\d{2}-\d{2})", os.path.basename(path))
    return m.group(1) if m else None


def results():
    """{(種類, 名前): {日付: 見られたか}}  その日に1回でも見られれば見られた扱い"""
    res = collections.defaultdict(dict)
    pats = [("YouTube", "inbox/youtube/2*.json"), ("YouTube過去動画", "inbox/youtube/backfill/2*.json"),
            ("ポッドキャスト", "inbox/podcasts/2*.json")]
    for kind, pat in pats:
        for f in sorted(glob.glob(os.path.join(ROOT, pat))):
            d = day_of(f)
            try:
                data = json.load(open(f, encoding="utf-8"))
            except Exception:
                continue
            for c in data.get("checked", []) if isinstance(data, dict) else []:
                n = c.get("name")
                if not n or "ok" not in c:
                    continue
                prev = res[(kind, n)].get(d, False)
                res[(kind, n)][d] = prev or bool(c["ok"])
    return res


def stuck(res, today):
    out = []
    for (kind, n), days in res.items():
        streak = 0
        for i in range(0, 14):
            d = (datetime.date.fromisoformat(today) - datetime.timedelta(days=i)).isoformat()
            if d not in days:
                if i == 0:
                    continue
                break
            if days[d]:
                break
            streak += 1
        if streak >= 2:
            out.append({"kind": kind, "name": n, "days": streak})
    return sorted(out, key=lambda x: (-x["days"], x["name"]))


def main():
    today = datetime.datetime.now(JST).date().isoformat()
    cnt = collections.Counter()
    qp = os.path.join(ROOT, "inbox", "backlog", "queue.json")
    if os.path.exists(qp):
        q = json.load(open(qp, encoding="utf-8"))
        for it in (q["items"].values() if isinstance(q["items"], dict) else q["items"]):
            cnt[it.get("status", "?")] += 1
    rec = {"d": today, "queue": dict(cnt), "queue_total": sum(cnt.values()), "stuck": stuck(results(), today)}
    hist = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else []
    hist = [h for h in hist if h.get("d") != today] + [rec]
    json.dump(hist, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    s = f"確かめ待ち一覧 {rec['queue_total']}件(" + "・".join(f"{k} {v}" for k, v in cnt.items()) + ")"
    if rec["stuck"]:
        s += "。2日以上続けて見られない: " + "、".join(f"{x['name']}({x['days']}日)" for x in rec["stuck"])
    return s


if __name__ == "__main__":
    print(main())
