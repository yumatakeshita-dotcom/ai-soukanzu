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
US_FORMS = {'25', '25-NSE', '15-12B', '15-12G', '15F-12B', '15F-12G'}
def us_check(days=400):
    """米国(SECの公式の届け出)。sec_watch.py の見る会社(COMPANIES)の最近の提出書類に、上場廃止の届け出(Form 25・25-NSE)や登録の廃止(Form 15)が出ていないか。
    SEC_UA(名前とメール)が無いときは見ない。新しい該当を [(日付, 会社, 書類)] で返す"""
    import json, datetime
    ua = os.environ.get('SEC_UA', '').strip()
    p = os.path.join(ROOT, 'inbox', 'disclosures', 'ua.txt')
    if not ua and os.path.exists(p): ua = open(p, encoding='utf-8').read().strip()
    if not ua or '@' not in ua: return None
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    import sec_watch
    since = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    out = []
    for cik, key, name in sec_watch.COMPANIES:
        try:
            r = json.loads(sec_watch.get('https://data.sec.gov/submissions/CIK%010d.json' % int(cik), ua))['filings']['recent']
        except Exception:
            continue
        for i in range(len(r['form'])):
            if r['form'][i] in US_FORMS and r['filingDate'][i] >= since and (cik, r['accessionNumber'][i]) not in KNOWN_US:
                out.append((r['filingDate'][i], name, r['form'][i]))
    return out
KNOWN_US = set()  # 確かめて印を付けた・問題ないと分かった (CIK, 受付番号)
if __name__ == '__main__':
    h = check()
    print('新しく見つかった上場廃止(会社名と証券コードの両方が合うもの): %d件' % len(h))
    for x in h: print(' ', x)
