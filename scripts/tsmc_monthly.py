#!/usr/bin/env python3
"""TSMCの月次売上を、SECの6-K(月次の売上報告)から拾って足す(2026/12/29追加)。
- 履歴: inbox/disclosures/tsmc_monthly.json(足すだけ。月ごとに1件。前の月は消さない)
- site/data/earnings.js の tsmc の rows に「【月次】YYYY年M月の売上」の行を足す(足すだけ・同じ月は足さない)
- 理由は6-Kに書かれていないので「説明なし」(会社が説明していれば手で直す)
毎週の開示ウォッチ(sec_watch.py)の最後に動く。単体でも動く: python3 scripts/tsmc_monthly.py"""
import json, os, re, sys, html, urllib.request
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HIST = os.path.join(ROOT, 'inbox/disclosures/tsmc_monthly.json')
EARN = os.path.join(ROOT, 'site/data/earnings.js')
CIK = '0001046179'
MON = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}


def get(url, ua):
    r = urllib.request.Request(url, headers={'User-Agent': ua})
    return urllib.request.urlopen(r, timeout=40).read().decode('utf-8', 'replace')


def text(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]*>', ' ', h)))


def parse(t):
    sg = lambda w: 1 if w == 'increase' else -1
    m = re.search(r'net revenue for (\w+) (\d{4}):.*?approximately N?T\$([\d.,]+) billion, an? (increase|decrease) of ([\d.]+) percent from \w+ \d{4}(?: and an? (increase|decrease) of ([\d.]+) percent from \w+ \d{4})?', t)
    prev = re.search(r'Net Revenue (\d[\d,]*) (\d[\d,]*) [\(\d.\-\)]+ (\d[\d,]*)', t)
    if not m or not prev or not m.group(7):
        return None
    y = re.search(r'January through \w+ \d{4} totaled N?T\$([\d.,]+) billion, an? (increase|decrease) of ([\d.]+) percent', t)
    mo, yr = MON[m.group(1)], int(m.group(2))
    d = dict(ym=f'{yr}-{mo:02d}', year=yr, month=mo, cur=int(prev.group(1).replace(',', '')),
             prev_month=int(prev.group(2).replace(',', '')), last_year=int(prev.group(3).replace(',', '')),
             yoy=sg(m.group(6)) * float(m.group(7)), mom=sg(m.group(4)) * float(m.group(5)))
    if y:
        d.update(ytd=float(y.group(1).replace(',', '')), ytd_yoy=sg(y.group(2)) * float(y.group(3)))
    return d


def oku(n):  # 百万台湾ドル -> 億
    return f'{round(n / 100):,}億台湾ドル'


TWSE = 'https://openapi.twse.com.tw/v1/opendata/t187ap05_L'


def twse_note(ua):
    """台湾証券取引所のオープンデータ(上場会社の月次売上)にある、TSMC自身の「備考」(理由)。最新の月だけ載る"""
    try:
        d = json.loads(get(TWSE, 'Mozilla/5.0'))
    except Exception:
        return None
    for r in d:
        if r.get('公司代號') == '2330':
            ym = r['資料年月']  # 例 11511 = 民国115年11月
            note = (r.get('備註') or '').strip()
            return dict(ym=f"{int(ym[:-2]) + 1911}-{ym[-2:]}", note='' if note in ('-', '') else note)
    return None


def row(d, url):
    sgn = lambda x: ('+' if x >= 0 else '-') + f'{abs(x):.1f}%'
    tail = ''
    if d.get('ytd'):
        tail = f"1月からの合計は{round(d['ytd'] * 10):,}億台湾ドルで、前年同期比{sgn(d['ytd_yoy'])}。"
    if d.get('twse_note'):
        why = f"会社の説明(台湾証券取引所の月次売上の備考欄、原文): 「{d['twse_note']}」" + (f"(先端の製造技術の製品の需要が増えたため、の意)" if d['twse_note'] == '因先進製程產品需求增加所致。' else '')
    else:
        why = f"説明なし({d['year']}年{d['month']}月の月次報告は数字のみで、理由の記載なし)"
    return (f"  ['【月次】{d['year']}年{d['month']}月の売上','{oku(d['cur'])}','{oku(d['last_year'])}','{sgn(d['yoy'])}',"
            f"'{why}。前月比は{sgn(d['mom'])}。{tail}'],\n", url)


def main(ua=None):
    ua = ua or os.environ.get('SEC_UA', '').strip()
    if not ua:
        print('SEC_UAなし。TSMC月次は見ません'); return
    hist = json.load(open(HIST, encoding='utf-8')) if os.path.exists(HIST) else []
    have = {x['ym'] for x in hist}
    sub = json.loads(get(f'https://data.sec.gov/submissions/CIK{CIK}.json', ua))['filings']['recent']
    added = []
    for i, f in enumerate(sub['form']):
        if f != '6-K' or sub['filingDate'][i] < '2026-01-01':
            continue
        acc = sub['accessionNumber'][i].replace('-', '')
        doc = sub['primaryDocument'][i]
        if 'revenue' not in doc.lower():
            continue
        url = f'https://www.sec.gov/Archives/edgar/data/1046179/{acc}/{doc}'
        d = parse(text(get(url, ua)))
        if not d or d['ym'] in have or not d['cur']:
            continue
        d.update(filed=sub['filingDate'][i], url=url)
        hist.append(d); have.add(d['ym']); added.append(d)
    tn = twse_note(ua)
    if tn and tn['note']:
        for d in hist:
            if d['ym'] == tn['ym'] and d.get('twse_note') != tn['note']:
                d['twse_note'] = tn['note']; added.append(d)
    if not added:
        print('TSMC月次: 新しい月なし'); return
    hist.sort(key=lambda x: x['ym'])
    json.dump(hist, open(HIST, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    s = open(EARN, encoding='utf-8').read()
    a = s.index(' tsmc:{p:')
    b = s.index(' ],src:[', a)
    seg = s[a:b].rstrip('\n')
    lines = seg.split('\n')
    head = lines[0]
    rows = lines[1:]
    for d in hist:  # 履歴の全月を、まだ無い分だけ足す
        label = f"【月次】{d['year']}年{d['month']}月の売上"
        have_r = [r for r in rows if label in r]
        if have_r:
            if d.get('twse_note') and '台湾証券取引所の月次売上の備考欄' not in have_r[0]:
                rows[rows.index(have_r[0])] = row(d, d['url'])[0].rstrip('\n')  # 理由が分かったので同じ月の行を書き直す
                print('理由を足した:', label)
            continue
        rows.append(row(d, d['url'])[0].rstrip('\n'))
        print('足した:', label)
    def key(r):
        m = re.search(r"【月次】(\d+)年(\d+)月", r)
        return (1, -int(m.group(1)) * 100 - int(m.group(2))) if m else (0, 0)
    rows = [r.rstrip(',') + ',' for r in rows]
    rows = sorted(rows, key=key)  # 四半期の行を先に、月次は新しい月から
    rows[-1] = rows[-1].rstrip(',')
    s = s[:a] + '\n'.join([head] + rows) + '\n' + s[b:]
    SRC = "['TSMC 月次の売上報告(SEC 6-K、各月の提出分)','https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=1046179&type=6-K','f']"
    a = s.index(' tsmc:{p:')
    e = s.index(']]},', a)
    if any(x.get('twse_note') for x in hist) and 'openapi.twse.com.tw' not in s[a:e + 4]:
        s = s[:e + 1] + ",['台湾証券取引所 上場会社の月次売上(オープンデータ。備考欄は会社が提出)','https://openapi.twse.com.tw/v1/opendata/t187ap05_L','f']" + s[e + 1:]
        e = s.index(']]},', a)
    if 'TSMC 月次の売上報告' not in s[a:e + 4]:
        s = s[:e + 1] + ',' + SRC + s[e + 1:]
    open(EARN, 'w', encoding='utf-8').write(s)


if __name__ == '__main__':
    main()
