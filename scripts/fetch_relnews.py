#!/usr/bin/env python3
"""ニュースの見出しを集めて site/data/relnews.js の先頭に足す(足すだけ・URLが同じものは足さない)。
あわせて index.html の BUILT(データの時点)を今の日本時間に更新する。
使い方: python3 scripts/fetch_relnews.py [--dry]
"""
import os, json, re, sys, urllib.request, urllib.parse, html
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

JST = timezone(timedelta(hours=9))
GN = "https://news.google.com/rss/search?q=%s&hl=%s&gl=%s&ceid=%s"
FEEDS = [  # (url, 媒体名, r: j=日本 w=世界)
    ("https://prtimes.jp/index.rdf", "PR TIMES", "j"),
    ("https://thebridge.jp/feed", "THE BRIDGE", "j"),
    ("https://techcrunch.com/feed/", "TechCrunch", "w"),
    # 2026/11/21 追加: 許可リストに足して本文が読めると確かめた報道サイト
    ("https://news.crunchbase.com/feed/", "Crunchbase News", "w"),
    ("https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "The Verge", "w"),
    ("https://arstechnica.com/ai/feed/", "Ars Technica", "w"),
    ("https://siliconangle.com/feed/", "SiliconANGLE", "w"),
    # 2026/11/22 GIGAZINE・東洋経済オンラインは、AIと関係ない見出しが9割以上だったので外した(すでに入った見出しは残す)
]
for q in ["AI 資金調達 スタートアップ", "生成AI 買収 提携", "OpenAI OR Anthropic", "NVIDIA OR 半導体 投資",
          "AI 幹部 就任 退任 移籍", "データセンター 投資 AI"]:
    FEEDS.append((GN % (urllib.parse.quote(q + " when:2d"), "ja", "JP", "JP:ja"), "Google News", "j"))
for q in ["AI startup funding round", "OpenAI Anthropic xAI", "Nvidia AMD chips deal", "AI executive joins leaves"]:
    FEEDS.append((GN % (urllib.parse.quote(q + " when:2d"), "en-US", "US", "US:en"), "Google News", "w"))

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (relmap news fetch)"})
    return urllib.request.urlopen(req, timeout=30).read()

def parse(data, src, r):
    root = ET.fromstring(data)
    out = []
    for it in root.iter():
        tag = it.tag.split('}')[-1]
        if tag not in ("item", "entry"):
            continue
        def f(n):
            for c in it:
                if c.tag.split('}')[-1] == n:
                    return (c.text or "").strip() if n != "link" or c.text else (c.get("href") or "")
            return ""
        link, title = f("link"), html.unescape(f("title"))
        ds = f("pubDate") or f("date") or f("published") or f("updated")
        try:
            d = parsedate_to_datetime(ds)
        except Exception:
            try:
                d = datetime.fromisoformat(ds.replace("Z", "+00:00"))
            except Exception:
                continue
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        desc = re.sub(r"<[^>]+>", "", html.unescape(f("description") or f("summary")))
        desc = re.sub(r"\s+", " ", desc).strip()
        if src == "Google News":
            desc = ""
        if link and title:
            out.append({"u": link, "t": title, "d": d.astimezone(JST).strftime("%Y-%m-%d"), "s": src, "r": r,
                        "x": desc[:120] + ("..." if len(desc) > 120 else "")})
    return out

KW = re.compile(r"AI|人工知能|生成|OpenAI|Anthropic|Claude|ChatGPT|Gemini|NVIDIA|エヌビディア|半導体|GPU|チップ|データセンター|TSMC|ソフトバンク|xAI|Meta|Microsoft|Google|スタートアップ|資金調達|買収|出資|LLM|robot|ロボット|chip|startup|funding|acquir|raises", re.I)


def gemini_pick(items):
    """新しい見出しのうち、AI・半導体・資金調達・企業の人事や買収に関係するものをGeminiに選んでもらう。
    失敗したら None(キーワードの判定にもどる)。2026/11/20追加"""
    try:
        sys.path.insert(0, __import__("os").path.dirname(__file__))
        import gemini_research as g
        if not g.key():
            return None
        keep = set()
        for b in range(0, len(items), 80):
            chunk = items[b:b + 80]
            lines = "\n".join(f"{i}: {x['t']}" for i, x in enumerate(chunk))
            prompt = ("次の見出しのうち、AI企業・半導体・AI向けの計算資源やデータセンター・スタートアップの資金調達や買収・"
                      "AI関連企業の幹部の人事に関係するものの番号だけを選び、JSONの数字の配列だけを返してください(例: [0,3,5])。\n" + lines)
            # 1回の失敗で全体を諦めず、2回までやり直す。だめなら全体をキーワード判定にもどす
            m = None
            for _try in range(2):
                try:
                    r = g.gen({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0}})
                    m = re.search(r"\[[\d,\s]*\]", g.resp_text(r))
                    if m:
                        break
                except Exception as e:
                    print("Gemini選別の再試行:", str(e)[:80])
            if not m:
                return None
            keep |= {b + i for i in json.loads(m.group(0)) if 0 <= i < len(chunk)}
        return keep
    except Exception as e:
        print("Geminiの選別は使えなかった(キーワードで代わりに選ぶ):", str(e)[:120])
        return None


def resolve_now(urls):
    """転送リンクの行き先を resolve_gnews.js で調べる。わかったものだけ {転送リンク: 元URL} で返す"""
    import subprocess, tempfile, re as _re
    d = tempfile.mkdtemp()
    lst, out = d + "/urls.txt", d + "/out.jsonl"
    open(lst, "w").write("\n".join(urls) + "\n")
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = dict(os.environ)
    if "NODE_PATH" not in env:
        try:
            env["NODE_PATH"] = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True, timeout=30).stdout.strip()
        except Exception:
            pass
    try:
        subprocess.run(["node", os.path.join(root, "scripts", "resolve_gnews.js"), lst, out, "6"], cwd=d, env=env, timeout=300, check=False)
    except subprocess.TimeoutExpired:
        pass
    got = {}
    if os.path.exists(out):
        for line in open(out, encoding="utf-8"):
            try:
                o = json.loads(line)
            except Exception:
                continue
            t = o.get("to") or ""
            if t.startswith(("https://", "http://")) and not _re.search(r'["\\<>\s]', t) and "google.com" not in t.split("/")[2] and len(t) < 2000:
                got[o["from"]] = t
    return got

def main():
    dry = "--dry" in sys.argv
    p = "site/data/relnews.js"
    s = open(p, encoding="utf-8").read()
    i, j = s.index("["), s.rindex("]") + 1
    cur = json.loads(s[i:j])
    have = {x["u"] for x in cur}
    # 直したリンクの対応表: Googleの転送リンクが、直した元記事のURLとして記録済みなら「既にある」と数える
    try:
        gmap = json.load(open("scripts/gnews_map.json", encoding="utf-8"))
    except Exception:
        gmap = {}
    have |= {k for k, v in gmap.items() if v in have}
    cutoff = (datetime.now(JST) - timedelta(days=4)).strftime("%Y-%m-%d")
    new = []
    # 見出しの重複を防ぐ(2026/12/28追加): 題名の記号・空白をそろえた形が、すでにある見出しや今回の別の見出しと同じなら足さない
    # (すでに載っている見出しは消さない・これから足す分だけ防ぐ)
    def norm(t):
        return re.sub(r"[\s\W_]+", "", (t or "").lower())[:60]
    seen_t = {norm(x.get("t")) for x in cur[:3000]}
    seen_t.discard("")
    skipped = 0
    failed = []
    def run(feeds):
        nonlocal skipped
        bad = []
        for url, src, r in feeds:
            try:
                for x in parse(get(url), src, r):
                    if x["u"] not in have and x["d"] >= cutoff:
                        nt = norm(x["t"])
                        have.add(x["u"])
                        if nt and nt in seen_t:
                            skipped += 1
                            continue
                        seen_t.add(nt); new.append(x)
            except Exception as e:
                print("取れなかった:", src, url[:70], e)
                bad.append((url, src, r, str(e)[:60]))
        return bad
    failed = run(FEEDS)
    if failed:  # 取れなかったものは少し待って1回だけやり直す(2026/12/28追加)
        import time
        time.sleep(8)
        again = run([(u, s_, r_) for u, s_, r_, _ in failed])
        failed = [f for f in failed if f[0] in {a[0] for a in again}]
        print(f"取れなかった{len(failed) + 0}本(やり直し後)。重複の見出しを飛ばした: {skipped}件")
        if failed and not dry:
            try:
                os.makedirs("inbox/quality", exist_ok=True)
                with open("inbox/quality/news_fetch_fail.log", "a", encoding="utf-8") as w:
                    for u, s_, r_, e in failed:
                        w.write(f"{datetime.now(JST):%Y-%m-%d %H:%M}\t{s_}\t{u[:90]}\t{e}\n")
            except Exception:
                pass
    elif skipped:
        print(f"重複の見出しを飛ばした: {skipped}件")
    # 対応表にある転送リンクは、保存の時点で元記事のURLにする(わからないものはそのまま残す)
    for x in new:
        if x["u"] in gmap:
            x["u"] = gmap[x["u"]]
    # 対応表にないものは、取り込む時点でブラウザで行き先を調べる(2026/12/27追加)。
    # わからない・調べられないときは転送リンクのまま入れる(取り込みは止めない)
    todo = sorted({x["u"] for x in new if x["u"].startswith("https://news.google.com/rss/articles/")})
    if todo and not dry:
        try:
            got = resolve_now(todo)
            if got:
                gmap.update(got)
                json.dump(gmap, open("scripts/gnews_map.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
                for x in new:
                    if x["u"] in got:
                        x["u"] = got[x["u"]]
            print(f"転送リンクを元記事に直した: {len(got)}/{len(todo)}件")
        except Exception as e:
            print("転送リンクの解決に失敗(転送リンクのまま入れる):", e)
    picked = gemini_pick(new) if new else None
    for k, x in enumerate(new):
        x["a"] = 1 if (k in picked if picked is not None else bool(KW.search(x["t"]))) else 0
    new.sort(key=lambda x: x["d"], reverse=True)
    print(f"新しい見出し {len(new)}件(いまの記録 {len(cur)}件)")
    if dry:
        return
    if new:
        merged = new + cur
        open(p, "w", encoding="utf-8").write(s[:i] + json.dumps(merged, ensure_ascii=False, separators=(",", ":")) + s[j:])
    now = datetime.now(JST).strftime("%Y-%m-%d %H:%M")
    ix = open("site/index.html", encoding="utf-8").read()
    ix2 = re.sub(r"const BUILT='[^']*';", f"const BUILT='{now}';", ix, count=1)
    open("site/index.html", "w", encoding="utf-8").write(ix2)
    print("データの時点:", now)

if __name__ == "__main__":
    main()
