#!/usr/bin/env python3
"""媒体ごとの切れやすさ・開けなさの一覧(2027/1/1追加。読むだけ)。inbox/linkcheck/domains.json(週1確認の累計)から、
調べた数が5件以上で、切れ(404・410)か開けない(err)の割合が3割以上の媒体を出す。docs/news_sources.md に足す材料。"""
import json
d = json.load(open("inbox/linkcheck/domains.json", encoding="utf-8")); d.pop("_weeks", None)
rows = [(k, v) for k, v in d.items() if v["checked"] >= 5 and (v["dead"] + v["err"]) / v["checked"] >= 0.3]
for k, v in sorted(rows, key=lambda x: -(x[1]["dead"] + x[1]["err"]) / x[1]["checked"]):
    print("%s 調べた%d 切れ%d 開けない%d" % (k, v["checked"], v["dead"], v["err"]))
print("(該当なし)" if not rows else "")
