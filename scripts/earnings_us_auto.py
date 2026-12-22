#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""米国の上場会社の「売上・利益の増減と理由」を、SECの開示から自動で集める(2026/12/22追加)

数字は XBRL(company facts)の最新の期と、前年の同じ期から。理由は、同じ提出書類(10-Q/10-K)の
経営者による説明(MD&A)から「増えた/減った ... 主に ... による」の文を原文(英語)のまま拾う。
文章が見つからない項目は、理由を「説明なし」にする。推測しない。
使い方: python3 scripts/earnings_us_auto.py TICKER [TICKER ...]  → /tmp/us/TICKER.json に書く
"""
import sys, os, re, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec_watch as sw
U = sw.ua()
CONC = {
 'rev': ['Revenues','RevenueFromContractWithCustomerExcludingAssessedTax','RevenueFromContractWithCustomerIncludingAssessedTax','SalesRevenueNet','RevenuesNetOfInterestExpense'],
 'op':  ['OperatingIncomeLoss'],
 'ni':  ['NetIncomeLoss','ProfitLoss'],
}
def tickers():
    d = json.loads(sw.get('https://www.sec.gov/files/company_tickers.json', U))
    return {v['ticker'].upper(): (v['cik_str'], v['title']) for v in d.values()}
def dd(s): return datetime.date.fromisoformat(s)
def pick(facts, names, rep, annual):
    # 提出書類の報告期間(rep)と同じ終わりの数字だけ使う(古い期・別の期を混ぜない)。10-Kは1年、10-Qは3か月
    lo, hi = (350, 380) if annual else (80, 100)
    for n in names:
        us = facts.get('us-gaap', {}).get(n, {}).get('units', {}).get('USD', [])
        cur = None
        for u in us:
            if 'start' not in u or u['end'] != rep: continue
            days = (dd(u['end']) - dd(u['start'])).days
            if lo <= days <= hi: cur = u
        if not cur: continue
        pe = dd(rep).replace(year=dd(rep).year - 1)
        prev = None
        for u in us:
            if 'start' not in u: continue
            days = (dd(u['end']) - dd(u['start'])).days
            if lo <= days <= hi and abs((dd(u['end']) - pe).days) <= 7: prev = u
        return cur, prev
    return None
def latest(cik):
    d = json.loads(sw.get(f'https://data.sec.gov/submissions/CIK{int(cik):010d}.json', U)); r = d['filings']['recent']
    for i, f in enumerate(r['form']):
        if f in ('10-Q', '10-K'):
            return r['filingDate'][i], f, f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{r['accessionNumber'][i].replace('-','')}/{r['primaryDocument'][i]}", r['reportDate'][i]
KEY = {'rev': r'revenue|sales', 'op': r'operating income|income from operations|operating profit|operating loss', 'ni': r'net income|net loss|net earnings|profit'}
def reasons(t):
    out = {'rev': [], 'op': [], 'ni': []}
    for m in re.finditer(r'[^.]{0,200}\b(increase[sd]?|decrease[sd]?|higher|lower|declin\w+|growth|grew)\b[^.]{0,240}\b(primarily|mainly|due to|driven by|attributable to|as a result of|resulted from)\b[^.]{0,260}\.', t):
        s = re.sub(r'\s+', ' ', m.group(0)).strip()
        if len(s) > 560 or len(s) < 60: continue
        for k, p in KEY.items():
            if re.search(p, s, re.I) and s not in out[k]: out[k].append(s)
    return out
def run(tk, tmap):
    cik, name = tmap[tk]
    facts = json.loads(sw.get(f'https://data.sec.gov/api/xbrl/companyfacts/CIK{int(cik):010d}.json', U))['facts']
    res = {'ticker': tk, 'name': name, 'rows': []}
    dt, form, url, rep = latest(cik)
    t = sw.text_of(sw.get(url, U)); rs = reasons(t)
    res['src'] = [f'{name} {form}({dt})', url]; res['annual'] = form == '10-K'
    for k, lab in (('rev', '売上'), ('op', '営業利益'), ('ni', '純利益')):
        p = pick(facts, CONC[k], rep, form == '10-K')
        if not p: continue
        cur, prev = p
        pv = prev['val'] if prev else None
        res['rows'].append({'k': k, 'lab': lab, 'cur': cur['val'], 'prev': pv, 'end': cur['end'], 'why': rs[k][:2]})
    return res
if __name__ == '__main__':
    tm = tickers()
    os.makedirs('/tmp/us', exist_ok=True)
    for tk in sys.argv[1:]:
        try:
            r = run(tk.upper(), tm); json.dump(r, open(f'/tmp/us/{tk.upper()}.json', 'w'), ensure_ascii=False, indent=1)
            print(tk, 'ok', [(x['lab'], x['cur'], x['prev'], len(x['why'])) for x in r['rows']])
        except Exception as e:
            print(tk, 'NG', repr(e)[:120])
