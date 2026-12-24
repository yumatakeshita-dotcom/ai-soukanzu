#!/usr/bin/env python3
"""出資の出典(site/data/investsrc.js)の件数を数えて、週ごとの記録に足す(2026/12/24追加)。
記録: inbox/quality/invest_src_history.json(同じ日は置き換え、前の日は消さない)。読むだけ+記録。
数えるもの: 行の数、公式・開示の出典が付いた行、報道・未確認に格下げした行。
使い方: python3 scripts/invest_src_stats.py"""
import json, os, re, jst
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
t = open(os.path.join(root, 'site', 'data', 'investsrc.js'), encoding='utf-8').read()
conf = {}
for k, c in re.findall(r"(im_[0-9a-f]{8}|[A-Za-z0-9_]+):\['[^']*','[^']*'(?:,'([ofsre])')?\]", t):
    conf[k] = c
rows = re.findall(r"^\s*\['[^']+','[^']+',\[((?:'[^']+',?)+)\]", t, re.M)
n = off = down = 0
for r in rows:
    keys = re.findall(r"'([^']+)'", r)
    n += 1
    cs = [conf.get(k) for k in keys]
    if any(c in ('o', 'f') for c in cs): off += 1
down = len(re.findall(r'公式の本文に出資者名が見つからず未確認', t))
today = jst.strftime('%Y-%m-%d')
p = os.path.join(root, 'inbox', 'quality', 'invest_src_history.json')
h = json.load(open(p)) if os.path.exists(p) else []
h = [x for x in h if x['date'] != today] + [{'date': today, 'rows': n, 'official': off, 'downgraded': down}]
os.makedirs(os.path.dirname(p), exist_ok=True)
json.dump(h, open(p, 'w'), ensure_ascii=False, indent=1)
print(today, '行', n, '公式・開示', off, '格下げ', down)
