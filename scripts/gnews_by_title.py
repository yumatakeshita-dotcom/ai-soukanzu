#!/usr/bin/env python3
"""転送リンクの行き先がわからなかったものを、見出しで探して元記事に直す補助(2027/1/1追加)。
  python3 scripts/gnews_by_title.py --list            # 直せていない転送リンクと見出しを出す(読むだけ)
  python3 scripts/gnews_by_title.py --apply 対応.json  # {"見出しの一部": "元記事URL"} を読み、
      見出しが合い、URLが実際に開けて、ページの題に見出しの先頭が入るものだけ置き換える。対応表(gnews_map.json)にも足す
足すだけ・消さない。見出しの検索は人(または検索ツール)が行い、ここでは確かめて置き換えるだけ。"""
import json, os, re, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "scripts", "gnews_map.json")
GN = re.compile(r'https://news\.google\.com/rss/articles/[A-Za-z0-9_-]+(?:\?oc=5)?')
FILES = ["site/gnews.json", "site/index.html"] + ["site/data/" + f for f in sorted(os.listdir(os.path.join(ROOT, "site/data"))) if f.endswith(".js")]
def rows():
    out = []
    for rel in FILES:
        t = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        for m in GN.finditer(t):
            a = t[max(0, m.start() - 250):m.end() + 250]
            tt = re.search(r'"t":"([^"]+)"', t[m.start():m.end() + 250]) or re.search(r',"((?:[^"\\]|\\.)+)","' + re.escape(m.group(0)), t[max(0, m.start() - 400):m.end()])
            out.append((rel, m.group(0), tt.group(1) if tt else ""))
    return out
def main():
    if "--list" in sys.argv or len(sys.argv) < 2:
        for rel, u, t in rows(): print(rel, "|", t, "|", u[:60])
        return
    pairs = json.load(open(sys.argv[sys.argv.index("--apply") + 1], encoding="utf-8"))
    mp = json.load(open(MAP, encoding="utf-8")); n = 0
    for rel, u, t in rows():
        for key, url in pairs.items():
            if key not in t: continue
            try:
                body = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=15).read(400000).decode("utf-8", "ignore")
            except Exception as e:
                print("開けない", url, e); continue
            ttl = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
            head = key[:20]
            if not ttl or head[:12] not in re.sub(r"\s+", " ", ttl.group(1)).replace("“", '"').replace("”", '"'):
                print("題が合わない", url, ttl.group(1)[:60] if ttl else None); continue
            p = os.path.join(ROOT, rel); s = open(p, encoding="utf-8").read()
            s2 = s.replace(u, url); open(p, "w", encoding="utf-8").write(s2)
            mp[u] = url; n += 1; print("置き換え", rel, url)
    json.dump(mp, open(MAP, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True); print("合計", n)
main()
