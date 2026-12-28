#!/usr/bin/env python3
"""米国上場会社の委任状(DEF 14A)の「主要株主」の表から、Vanguard・BlackRock・State Street の持株比率を読んで、
相関図にすでにある出資の線(株主→会社)に出典を足す道具(2026/12/28追加)。新しい線は足さない。数字は書き換えない。
流れ: SEC(data.sec.gov)から最新のDEF 14Aを探す → 本文を開く → 表の株主名のすぐあとの比率と基準日を読む → 見つかったものだけ
site/data/investsrc.js の MONEY_SRC/MONEY_DS の間に足す(確かさ「開示」)。表に名前が無い(5%未満)ものは足さない。
SECの決まりで User-Agent に名前とメールが要る(環境変数 SEC_UA。コードやログには書かない)。
使い方: python3 scripts/us_holders.py [--only Nvidia] [--apply]"""
import argparse, html, json, os, re, sys, time, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = os.environ.get('SEC_UA', '').strip()
if not UA: sys.exit('SEC_UA がありません(scripts/sec_watch.py の説明を見てください)')
# 図の名前 → CIK
CO = {'Nvidia': 1045810, 'Microsoft': 789019, 'Apple': 320193, 'Alphabet': 1652044, 'Amazon': 1018724, 'Meta': 1326801,
      'Broadcom': 1730168, 'AMD': 2488, 'Micron Technology': 723125, 'Intel': 50863, 'Oracle': 1341439, 'Applied Materials': 6951,
      'Lam Research': 707549, 'Texas Instruments': 97476, 'Palantir': 1321655, 'Cisco': 858877, 'IBM': 51143, 'Arista Networks': 1596532,
      'Tesla': 1318605, 'Netflix': 1065280, 'Qualcomm': 804328}
HOLD = {'Vanguard': r'Vanguard', 'BlackRock': r'BlackRock', 'State Street Corporation': r'State Street'}

def get(url):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err

def latest_proxy(cik):
    d = json.loads(get('https://data.sec.gov/submissions/CIK%010d.json' % cik))
    r = d['filings']['recent']
    for f, a, doc, dt in zip(r['form'], r['accessionNumber'], r['primaryDocument'], r['filingDate']):
        if f == 'DEF 14A':
            return dt, 'https://www.sec.gov/Archives/edgar/data/%d/%s/%s' % (cik, a.replace('-', ''), doc)
    return None, None

def text(url):
    h = get(url).decode('utf-8', 'ignore')
    h = re.sub(r'(?is)<(script|style).*?</\1>', ' ', h); h = re.sub(r'(?s)<[^>]+>', ' ', h)
    return re.sub(r'\s+', ' ', html.unescape(h))

def holders(t, filed):
    """株主名のあとに「株数(カンマ区切り)→比率%」が続く表の行だけを読む。比率が4.9%未満・日付が合わないものは足さない。"""
    out = {}
    for k, pat in HOLD.items():
        for m in re.finditer(r'(?:The )?(' + pat + r'[A-Za-z ,\.]{0,40})[^%]{0,420}?\b\d{1,3}(?:,\d{3}){2,}(?:\(\d{1,2}\)|[^\d%]){0,40}?(\d{1,2}(?:\.\d+)?)[\s\u200b\u00a0]*%', t):
            p = float(m.group(2))
            if p < 4.9: continue
            back = t[max(0, m.start() - 900): m.start()]
            d = re.findall(r'(?i)as of (\d{1,2}/\d{1,2}/\d{4}|[A-Z][a-z]+ \d{1,2}, \d{4})', back)
            asof = d[-1] if d else ''
            if asof:
                from datetime import datetime
                try:
                    dd = datetime.strptime(asof, '%m/%d/%Y') if '/' in asof else datetime.strptime(asof, '%B %d, %Y')
                    f = datetime.strptime(filed, '%Y-%m-%d')
                    if dd > f or (f - dd).days > 400: asof = ''
                except Exception: asof = ''
            out[k] = (p, asof, m.group(1).strip()); break
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only'); ap.add_argument('--ciks', help='図の会社名→CIKのJSON(足す対象を広げる)'); ap.add_argument('--skip', type=int, default=0); ap.add_argument('--max', type=int, default=999); ap.add_argument('--apply', action='store_true'); a = ap.parse_args()
    rows = []; ds = {}
    if a.ciks: CO.update({k: int(v) for k, v in json.load(open(a.ciks, encoding='utf-8')).items()})
    for name, cik in list(CO.items())[a.skip:a.skip + a.max]:
        if a.only and name != a.only: continue
        try:
            dt, url = latest_proxy(cik)
            if not url: print(name, '委任状なし'); continue
            h = holders(text(url), dt)
            print(name, dt, {k: v for k, v in h.items()}, flush=True)
            key = 'us_%d_%s' % (cik, dt.replace('-', ''))
            for k, (p, asof, nm) in h.items():
                ds[key] = ['%s 委任状(DEF 14A、%s提出、「主要株主」の表で確認)' % (name, dt.replace('-', '/')), url, 'f']
                rows.append([k, name, [key], '%s%%(委任状の表の名義: %s%s)' % (('%g' % p), nm, '、' + asof + '現在' if asof else ''), '2026/12/28'])
        except Exception as e:
            print(name, 'ERR', e)
    json.dump({'rows': rows, 'ds': ds}, open('/tmp/us_holders.json', 'w'), ensure_ascii=False, indent=1)
    if a.apply and rows:
        p = os.path.join(ROOT, 'site/data/investsrc.js'); s = open(p, encoding='utf-8').read()
        have = set(re.findall(r"^\s*\[[\"']([^\"']+)[\"'], ?[\"']([^\"']+)[\"']", s, re.M))
        add_ds = ''.join(" %s:%s,\n" % (k, json.dumps(v, ensure_ascii=False)) for k, v in ds.items() if (k + ':') not in s)
        add_rows = ''.join(" %s,\n" % json.dumps(r, ensure_ascii=False) for r in rows if (r[0], r[1]) not in have)
        s = s.replace(' /*MONEY_DS_END*/', add_ds + ' /*MONEY_DS_END*/').replace(' /*MONEY_SRC_END*/', add_rows + ' /*MONEY_SRC_END*/')
        open(p, 'w', encoding='utf-8').write(s); print('足した 行', add_rows.count('\n'), '出典', add_ds.count('\n'))
if __name__ == '__main__': main()
