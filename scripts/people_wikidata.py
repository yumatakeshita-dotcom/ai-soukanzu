# -*- coding: utf-8 -*-
"""人物が0〜1人しかいない会社に、Wikidataから創業者・現CEO・現会長を足す候補を作る(2026/12/25追加)。

使い方: python3 scripts/people_wikidata.py /tmp/names.json [--limit N] [--out inbox/deep/日付-wikidata.json]
  names.json = [{k, name, cn, ppl:[すでにいる人の英語名]}]  (node /tmp/names.js で相関図から作る。手順は docs/people_wikidata.md)
読むだけ+inbox/deep/ に書くだけ(足すだけ)。merge_inbox.py が相関図の「つながり」に取り込む。
同名の別会社を避けるため、(1) 英語ラベルが会社名と一致 (2) 説明文が会社・団体を示す の両方を満たすものだけ採用。
人物は「人間(Q5)」だけ。CEO・会長は終了日のない(いま現職の)ものだけ。すでにいる人は足さない。
"""
import json, re, sys, time, urllib.request, urllib.parse, datetime, os

PAUSE = 65  # Wikidataは「1分に1回」まで(2026/12/25に連続で叩いて制限に当たった)
UA = {'User-Agent': 'ai-soukanzu-research/1.0 (relationship map; non-commercial)'}
CO_RE = re.compile(r'compan|business|firm|startup|corporation|brand|enterprise|manufactur|retailer|bank|platform|service|developer|publisher|maker|provider|conglomerate|subsidiary|network|app\b|software|online|fund|capital|venture', re.I)


def get(url, params):
    for i in range(4):
        try:
            req = urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers=dict(UA, Accept='application/json'))
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:
            print('retry', str(e)[:80], flush=True)
            time.sleep(75)
    return None


def norm(s):
    s = re.sub(r'[,.]?\s*(inc|corp|corporation|ltd|llc|co|company|plc|holdings|group)\.?$', '', str(s).lower().strip())
    return re.sub(r'[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]', '', s)


def sparql(q):
    for i in range(4):
        r = get('https://query.wikidata.org/sparql', {'query': q, 'format': 'json'})
        if r:
            return r.get('results', {}).get('bindings', [])
        time.sleep(5)
    return None


def main():
    src = sys.argv[1]
    lim = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 10**9
    today = datetime.date.today().isoformat()
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else f'inbox/deep/{today}-wikidata.json'
    data = json.load(open(src, encoding='utf-8'))
    data = data['out'] if isinstance(data, dict) else data
    done = set()
    if os.path.isdir('inbox/deep'):
        for f in os.listdir('inbox/deep'):
            if f.endswith('-wikidata.json'):
                try:
                    done |= set(json.load(open('inbox/deep/' + f, encoding='utf-8')).get('checked', []))
                except Exception:
                    pass
    todo = [x for x in data if x['k'] not in done][:lim]
    items, checked = [], []

    def save():
        json.dump({'date': today, 'kind': 'deep', 'note': 'Wikidataの創業者・現CEO・現会長(scripts/people_wikidata.py)', 'items': items, 'checked': checked}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    B = 100
    for i in range(0, len(todo), B):
        chunk = todo[i:i + B]
        labs = {}
        for x in chunk:
            nm = (x.get('cn') or x['name']).replace('"', '')
            labs.setdefault(nm, []).append(x)
        vals = ' '.join('"%s"@en' % n for n in labs)
        # 会社(Q4830453=business の下位)で、ラベルが会社名と完全に一致するもの。人は人間だけ。CEO・会長はいま現職(終了日なし)だけ。
        H = ('SELECT ?c ?cl ?p ?pl ?en ?st ?inc WHERE{VALUES ?cl{%s} ?c rdfs:label ?cl. FILTER NOT EXISTS{?c wdt:P31 wd:Q5} %%s OPTIONAL{?c wdt:P571 ?inc} '
             '?p wdt:P31 wd:Q5. ?p rdfs:label ?pl FILTER(lang(?pl)="en")}') % vals
        parts = [('共同創業者・創業者', '?c wdt:P112 ?p.'),
                 ('CEO', '?c p:P169 ?s. ?s ps:P169 ?p. OPTIONAL{?s pq:P582 ?en} OPTIONAL{?s pq:P580 ?st}'),
                 ('会長', '?c p:P488 ?s. ?s ps:P488 ?p. OPTIONAL{?s pq:P582 ?en} OPTIONAL{?s pq:P580 ?st}')]
        rows = []
        failed = False
        for role, pt in parts:
            res = sparql(H % pt)
            if res is None:
                failed = True
                break
            for b in res:
                if b.get('en'):
                    continue  # 終了日あり=元CEO・元会長は足さない
                b['role'] = {'value': role}
                rows.append(b)
            time.sleep(PAUSE)
        if failed:
            print('制限で失敗。この100社は調べ済みにしない', flush=True)
            continue
        pids = sorted({b['p']['value'].rsplit('/', 1)[-1] for b in rows})
        ja = {}
        for j in range(0, len(pids), 150):
            for b in (sparql('SELECT ?p ?pj WHERE{VALUES ?p{%s} ?p rdfs:label ?pj FILTER(lang(?pj)="ja")}' % ' '.join('wd:' + q for q in pids[j:j + 150])) or []):
                ja[b['p']['value'].rsplit('/', 1)[-1]] = b['pj']['value']
        for b in rows:
            b['pj'] = {'value': ja.get(b['p']['value'].rsplit('/', 1)[-1], '')}
        meta = {b['c']['value'].rsplit('/', 1)[-1]: ('', b.get('inc', {}).get('value', '')[:4]) for b in rows}
        by = {}
        for b in rows:
            cq = b['c']['value'].rsplit('/', 1)[-1]
            by.setdefault(b['cl']['value'], {}).setdefault(cq, {'d': meta.get(cq, ('', ''))[0], 'inc': meta.get(cq, ('', ''))[1], 'p': {}})
            e = by[b['cl']['value']][cq]['p'].setdefault(b['p']['value'].rsplit('/', 1)[-1], {'en': b['pl']['value'], 'ja': b['pj']['value'], 'roles': [], 'st': ''})
            if b['role']['value'] not in e['roles']:
                e['roles'].append(b['role']['value'])
            if b.get('st') and not e['st']:
                e['st'] = b['st']['value'][:4]
        for nm, xs in labs.items():
            cands = by.get(nm, {})
            for x in xs:
                checked.append(x['k'])
            if len(cands) != 1:
                continue  # 同じ名前の会社が複数ある・見つからない → 取り違えを避けて足さない
            cq, c = next(iter(cands.items()))
            for x in xs:
                have = {norm(n) for n in x.get('ppl', [])}
                people = []
                for pid, e in c['p'].items():
                    if norm(e['en']) in have or re.match(r'^Q\d+$', e['en']):
                        continue
                    yr = e['st'] or c['inc']
                    if not re.match(r'^\d{4}$', yr or '') or not 1800 <= int(yr) <= int(today[:4]):
                        yr = ''
                    people.append({'name': f"{e['en']}({e['ja']})" if e['ja'] else e['en'], 'role': '・'.join(e['roles']), 'prev': '', 'wd': pid, 'yr': yr,
                                   'src': [['Wikidata(' + e['en'] + ')', 'https://www.wikidata.org/wiki/' + pid]]})
                if people:
                    yrs = [p['yr'] for p in people if p['yr']]
                    items.append({'company_en': nm, 'company_key': x['k'], 'wd': cq, 'what': c['d'] or '会社', 'date': (min(yrs) + '-01-01') if yrs else today,
                                  'people': [{k: v for k, v in p.items() if k != 'yr'} for p in people[:6]],
                                  'src': [['Wikidata(' + nm + ')', 'https://www.wikidata.org/wiki/' + cq]], 'confidence': '報道'})
        save()
        print('done', len(checked), 'items', len(items), flush=True)
    save()
    print('checked', len(checked), 'companies with new people', len(items), 'people', sum(len(i['people']) for i in items))


if __name__ == '__main__':
    main()
