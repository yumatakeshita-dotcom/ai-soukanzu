# -*- coding: utf-8 -*-
"""SECのForm D(未上場企業の資金調達の届け出)から、人物0〜1人の会社の役員・取締役の候補を作る(2026/12/25追加)。
使い方: python3 scripts/people_formd.py /tmp/names_out.json /tmp/fd/x [--out 候補.json]
  /tmp/fd/x = SECの四半期データ(https://www.sec.gov/files/structureddata/data/form-d-data-sets/2025q4_d.zip など)を展開した場所。
  取得は User-Agent に連絡先が要る(環境変数 SEC_UA)。回数は四半期ごとに1回だけ。
会社名が完全一致し、同じ名前の発行体が1つ(CIKが1つ)だけのものを候補にする。住所は読まない・書かない。
役職は届け出の区分どおり(Executive Officer=役員 / Director=取締役 / Promoter)。届け出の日付つき。「いまの役職」とは書かない。
このファイルは候補を作るだけ。サイトに足す前に、会社の所在地・設立年・業種を目で確かめる(--show)。
"""
import csv, glob, json, os, re, sys, collections
csv.field_size_limit(10**8)


def norm(s):
    s = re.sub(r'[,.]', ' ', str(s).lower())
    s = re.sub(r'\b(inc|corp|corporation|llc|ltd|limited|co|company|plc|lp|holdings)\b', ' ', s)
    return re.sub(r'[^a-z0-9]', '', s)


def rd(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return list(csv.DictReader(f, delimiter='\t'))


def main():
    names = json.load(open(sys.argv[1], encoding='utf-8'))
    names = names['out'] if isinstance(names, dict) else names
    root = sys.argv[2]
    tg = collections.defaultdict(list)
    for x in names:
        tg[norm(x.get('cn') or x['name'])].append(x)
    iss = collections.defaultdict(dict)  # name -> cik -> list of accession
    for d in sorted(glob.glob(os.path.join(root, '*_d'))):
        sub = {r['ACCESSIONNUMBER']: r for r in rd(os.path.join(d, 'FORMDSUBMISSION.tsv'))}
        off = {r['ACCESSIONNUMBER']: r for r in rd(os.path.join(d, 'OFFERING.tsv'))}
        for r in rd(os.path.join(d, 'ISSUERS.tsv')):
            if r['IS_PRIMARYISSUER_FLAG'] != 'YES':
                continue
            k = norm(r['ENTITYNAME'])
            if k in tg and not re.search(r'\b(fund|trust|partners|l\.?p\.?|series)\b', r['ENTITYNAME'], re.I):
                a = r['ACCESSIONNUMBER']
                iss[k].setdefault(r['CIK'], []).append({'acc': a, 'dir': d, 'name': r['ENTITYNAME'], 'state': r['STATEORCOUNTRY'], 'inc': r['YEAROFINC_VALUE_ENTERED'], 'jur': r['JURISDICTIONOFINC'],
                                                         'date': sub.get(a, {}).get('FILING_DATE', ''), 'ind': off.get(a, {}).get('INDUSTRYGROUPTYPE', '')})
    rp = {}
    for d in sorted(glob.glob(os.path.join(root, '*_d'))):
        for r in rd(os.path.join(d, 'RELATEDPERSONS.tsv')):
            rp.setdefault(r['ACCESSIONNUMBER'], []).append(r)
    out = []
    for k, ciks in iss.items():
        if len(ciks) != 1 or len(tg[k]) != 1:
            continue
        cik, fl = next(iter(ciks.items()))
        fl.sort(key=lambda z: z['date'])
        last = fl[-1]
        x = tg[k][0]
        have = {norm(n) for n in x.get('ppl', [])}
        ppl = {}
        for a in fl:
            for p in rp.get(a['acc'], []):
                fn = ' '.join(t for t in [p['FIRSTNAME'], p['MIDDLENAME'], p['LASTNAME']] if t).strip()
                rels = [p[f'RELATIONSHIP_{i}'] for i in (1, 2, 3) if p.get(f'RELATIONSHIP_{i}')]
                rels = [r for r in rels if r in ('Executive Officer', 'Director', 'Promoter')]
                if not fn or not rels or norm(fn) in have or re.search(r'\b(llc|inc|lp|capital|fund|ventures|partners)\b', fn, re.I):
                    continue
                e = ppl.setdefault(norm(fn), {'name': fn, 'rels': set(), 'date': a['date'], 'acc': a['acc']})
                e['rels'] |= set(rels)
                if a['date'] > e['date']:
                    e['date'], e['acc'] = a['date'], a['acc']
        if ppl:
            out.append({'k': x['k'], 'name': x['name'], 'cn': x.get('cn'), 'cik': cik, 'issuer': last['name'], 'state': last['state'], 'inc': last['inc'], 'jur': last['jur'], 'ind': last['ind'], 'desc': x.get('desc', ''),
                        'people': [{'name': v['name'], 'rels': sorted(v['rels']), 'date': v['date'], 'acc': v['acc']} for v in ppl.values()]})
    json.dump(out, open(sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/formd_cand.json', 'w'), ensure_ascii=False, indent=1)
    print('candidates', len(out), 'people', sum(len(o['people']) for o in out))


if __name__ == '__main__':
    main()
