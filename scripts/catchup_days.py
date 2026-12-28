#!/usr/bin/env python3
"""止まった日の分を取り戻す係(2026-12-28追加)。足すだけ。新しい定期タスクは作らない。
毎日更新(6:43)の最後に `python3 scripts/catchup_days.py --next` を動かす。

  --scan   過去7日で見張り役の記録(inbox/watchdog/日付*.md)が無い日を、inbox/catchup/days.json に open で足す
  --next   まだ open の一番古い日を1つだけ表示する(1回の更新で取り戻すのは1日・最大5件まで)
  --done 日付 [--note 一言]   その日を done にする(取り戻せた件数・見つからなかった旨を note に)
取り戻し方: その日の日付のニュース・調査を検索し、出典のページを開いて確かめたものだけを
UPDATES / inbox/ に足す(確かめられないものは足さない)。1日あたり最大5件。くわしくは docs/catchup_days.md
"""
import argparse, datetime, glob, json, os
import jst

P = "inbox/catchup/days.json"
LIMIT_PER_DAY = 5
ap = argparse.ArgumentParser()
ap.add_argument("--scan", action="store_true"); ap.add_argument("--next", action="store_true")
ap.add_argument("--done"); ap.add_argument("--note", default="")
a = ap.parse_args()
os.makedirs("inbox/catchup", exist_ok=True)
data = json.load(open(P, encoding="utf-8")) if os.path.exists(P) else {}
today = jst.today()
if a.scan or a.next:
    for i in range(1, 8):
        d = (today - datetime.timedelta(days=i)).isoformat()
        if d not in data and not glob.glob(f"inbox/watchdog/{d}*.md"):
            data[d] = {"status": "open", "found": d}
    json.dump(data, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
if a.done:
    data.setdefault(a.done, {})["status"] = "done"; data[a.done]["note"] = a.note
    data[a.done]["done_on"] = today.isoformat()
    json.dump(data, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
if a.next:
    op = sorted(d for d, v in data.items() if v.get("status") == "open")
    print(f"取り戻す日: {op[0]}(1回1日・最大{LIMIT_PER_DAY}件。残り{len(op)}日)" if op else "取り戻す日なし")
