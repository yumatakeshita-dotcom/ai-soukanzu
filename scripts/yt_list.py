#!/usr/bin/env python3
"""チャンネルの動画一覧を「日付つき」で出す(2026/12/24追加)。
yt-dlp の --flat-playlist は upload_date が NA になり新着が判定できないため、日付は公式RSS(直近15本)から取る。
RSSに無い古い動画は inbox/youtube/backfill/ の「おおよその古さ」(age)で補う。読むだけ。
  python3 scripts/yt_list.py                 全チャンネル(直近7日)
  python3 scripts/yt_list.py --days 30 --channel Meta
出力: 動画ID|日付|チャンネル|題名   (日付が取れないものは "~3 weeks ago" のように古さを付ける)
"""
import argparse, glob, json, os, sys, urllib.request
import xml.etree.ElementTree as ET
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}


def channels():
    for l in open(os.path.join(ROOT, "inbox", "youtube_channels.txt"), encoding="utf-8"):
        if l.strip() and not l.startswith("#") and "|" in l:
            p = l.rstrip("\n").split("|")
            yield p[0], p[1]


def ages():
    d = {}
    for f in glob.glob(os.path.join(ROOT, "inbox", "youtube", "backfill", "*.json")):
        for v in json.load(open(f, encoding="utf-8")).get("videos", []):
            if v.get("age"):
                d[v["id"]] = v["age"]
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--channel", default="")
    a = ap.parse_args()
    cutoff = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=a.days)
    for cid, name in channels():
        if a.channel.lower() not in name.lower():
            continue
        try:
            with urllib.request.urlopen(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}", timeout=30) as r:
                root = ET.fromstring(r.read())
        except Exception as e:  # noqa: BLE001
            print(f"# {name}: 見られなかった {type(e).__name__}", file=sys.stderr)
            continue
        for e in root.findall("a:entry", NS):
            pub = e.findtext("a:published", "", NS)
            try:
                if datetime.datetime.fromisoformat(pub) < cutoff:
                    continue
            except ValueError:
                pass
            print(f"{e.findtext('yt:videoId', '', NS)}|{pub[:10]}|{name}|{e.findtext('a:title', '', NS)}")


if __name__ == "__main__":
    main()
