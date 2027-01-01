#!/usr/bin/env python3
"""ニュースの元記事URLが開けるかを調べる(週1回だけ。月曜以外は --force なしでは動かない)。
読むだけ。データは消さない・書き換えない。結果は inbox/linkcheck/日付.md に足す(切れたリンクの印の一覧)。"""
import re, sys, json, datetime, urllib.request, concurrent.futures as cf, os, random
JST = datetime.timezone(datetime.timedelta(hours=9))
today = datetime.datetime.now(JST).date()
if today.weekday() != 0 and "--force" not in sys.argv:
    print("月曜ではないので今日は確認しない"); sys.exit(0)
N = 150
urls = sorted(set(re.findall(r'https?://[^"\'\s\\)]+', open("site/data/relnews.js", encoding="utf-8").read())))
urls = [u for u in urls if "news.google.com" not in u]
random.seed(today.toordinal()); sample = random.sample(urls, min(N, len(urls)))
def chk(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=10)
        return u, r.status
    except urllib.error.HTTPError as e:
        return u, e.code
    except Exception as e:
        return u, "err"
with cf.ThreadPoolExecutor(8) as ex: res = list(ex.map(chk, sample))
dead = [(u, s) for u, s in res if s in (404, 410)]
os.makedirs("inbox/linkcheck", exist_ok=True)
with open(f"inbox/linkcheck/{today}.md", "w", encoding="utf-8") as f:
    f.write(f"# リンク確認 {today}\n調べた {len(res)} 件 / 404・410 {len(dead)} 件(見出しは消さない。印だけ)\n\n")
    for u, s in dead: f.write(f"- [切れ {s}] {u}\n")
print(len(res), "件中 切れ", len(dead))

# 週ごとの記録(2027/1/1追加。足すだけ・同じ日は置き換え)。見張り役(watchdog.py)が読む
hp = "inbox/linkcheck/history.json"
h = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else []
h = [x for x in h if x["date"] != str(today)] + [{"date": str(today), "checked": len(res), "dead": len(dead)}]
json.dump(sorted(h, key=lambda x: x["date"]), open(hp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# 媒体(ドメイン)ごとの切れやすさの累計(2027/1/1追加。足すだけ)。inbox/linkcheck/domains.json
from urllib.parse import urlparse
dp = "inbox/linkcheck/domains.json"
dm = json.load(open(dp, encoding="utf-8")) if os.path.exists(dp) else {}
seen = dm.setdefault("_weeks", [])
if str(today) not in seen:
    seen.append(str(today))
    for u, st in res:
        d = urlparse(u).netloc.lower().removeprefix("www.")
        e = dm.setdefault(d, {"checked": 0, "dead": 0, "err": 0})
        e["checked"] += 1
        if st in (404, 410): e["dead"] += 1
        elif st == "err": e["err"] += 1
    json.dump(dm, open(dp, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
