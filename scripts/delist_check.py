#!/usr/bin/env python3
"""上場廃止の照合(2026/12/30追加)。読むだけ。見張り役(watchdog.py の delist_rows)が毎朝呼ぶ。
日本取引所グループの上場廃止銘柄一覧(公式)と、相関図の日本の会社(JPCOの証券コード・図の会社名)を、
会社名と証券コードの両方が合うものだけ拾う。印を付けるのは、公式の発表を開いて確かめてから(ask.js の DELISTED に足す)。
すでに印を付けた会社・再上場した会社は KNOWN に書いておけば知らせない。"""
import re, sys, os, unicodedata, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://www.jpx.co.jp/listing/stocks/delisted/'
KNOWN = {
    '4384': 'ラクスル 2026/5/29 印あり',
    '6502': '東芝 2023/12/20 印あり',
    '8303': 'SBI新生銀行 2025年12月に再上場のため印なし',
}
def n(x):
    return re.sub(r'(株式会社|ホールディングス|グループ|（株）|\s)', '', unicodedata.normalize('NFKC', x))
def fetch(name):
    r = urllib.request.Request(BASE + name, headers={'User-Agent': 'Mozilla/5.0'})
    return urllib.request.urlopen(r, timeout=30).read().decode('utf-8', 'ignore')
def listed(pages=('index.html', 'archives-01.html')):
    out = {}
    for p in pages:
        h = fetch(p)
        for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', h, re.S):
            c = [re.sub(r'<[^>]+>', '', x).strip() for x in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S)]
            if len(c) >= 5 and re.match(r'\d{4}/\d\d/\d\d', c[0]):
                out[c[2]] = c
    return out
def mine():
    s = open(os.path.join(ROOT, 'site/data/jpco.js'), encoding='utf-8').read()
    codes = set(re.findall(r'"key": "jp_(\w{4})"', s))
    t = open(os.path.join(ROOT, 'site/index.html'), encoding='utf-8').read()
    names = {n(x) for x in re.findall(r'"name": "([^"]{3,40})", "kind": "c"', t)}
    return codes, names
def check():
    """戻り値: 新しく見つかった [(日付,銘柄,コード,理由)]。会社名と証券コードの両方が合うものだけ"""
    L = listed(); codes, names = mine(); hit = []
    for code, c in L.items():
        if code in KNOWN or code not in codes: continue
        if n(c[1]) in names: hit.append((c[0], c[1], code, c[4]))
    return hit
if __name__ == '__main__':
    h = check()
    print('新しく見つかった上場廃止(会社名と証券コードの両方が合うもの): %d件' % len(h))
    for x in h: print(' ', x)
