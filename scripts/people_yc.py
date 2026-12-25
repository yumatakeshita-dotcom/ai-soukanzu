# -*- coding: utf-8 -*-
"""人物0〜1人の会社のうち、Y Combinatorの会社ページ(公式)に創業者が載っているものを候補にする(2026/12/25追加)。
使い方: python3 scripts/people_yc.py /tmp/names_out.json [--out inbox/deep/日付-yc.json] [--limit N]
  YCの一覧(site/data/ycs.js)に同じ名前の会社があり、会社ページの名前も一致し、ウェブサイトのドメインが
  ycs.js と会社ページで一致するものだけ。創業者の肩書きは会社ページの表記どおり。すでにいる人は足さない。
  1秒おきに読む。inbox/deep/ に足すだけ。確かさは「公式」(YCの会社ページ)。
"""
import json, re, sys, time, html, urllib.request, urllib.parse, datetime, os
UA = {'User-Agent': 'Mozilla/5.0 (compatible; ai-soukanzu-research/1.0)'}


def norm(s):
    return re.sub(r'[^a-z0-9]', '', re.sub(r'[,.]?\s*(inc|corp|llc|ltd|co)\.?$', '', str(s).lower().strip()))


def dom(u):
    u = re.sub(r'^https?://(www\.)?', '', str(u or '').lower()); return u.split('/')[0]


def page(slug):
    try:
        t = urllib.request.urlopen(urllib.request.Request('https://www.ycombinator.com/companies/' + slug, headers=UA), timeout=40).read().decode('utf-8', 'replace')
    except Exception:
        return None
    m = re.search(r'data-page="([^"]+)"', t)
    if not m:
        return None
    try:
        return json.loads(html.unescape(m.group(1)))['props']['company']
    except Exception:
        return None


def main():
    src = sys.argv[1]
    today = datetime.date.today().isoformat()
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else f'inbox/deep/{today}-yc.json'
    lim = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 10**9
    data = json.load(open(src, encoding='utf-8'))
    data = data['out'] if isinstance(data, dict) else data
    ycs = open('site/data/ycs.js', encoding='utf-8').read()
    rows = re.findall(r'\["([^"]+)","([^"]*)","[^"]*","([^"]*)"', ycs)
    yc = {}
    for n, w, b in rows:
        yc.setdefault(norm(n), []).append((n, w, b))
    items, checked = [], []
    n_done = 0
    for x in data:
        nm = x.get('cn') or x['name']
        c = yc.get(norm(nm))
        if not c or len(c) != 1:
            continue
        if n_done >= lim:
            break
        n_done += 1
        n0, w0, batch = c[0]
        slug = re.sub(r'[^a-z0-9]+', '-', n0.lower()).strip('-')
        p = page(slug)
        time.sleep(1)
        if not p or norm(p.get('name')) != norm(n0) or (dom(p.get('website')) != dom(w0)):
            checked.append([x['k'], 'skip'])
            continue
        have = {norm(n) for n in x.get('ppl', [])}
        ppl = []
        for f in p.get('founders') or []:
            fn = (f.get('full_name') or '').strip()
            if not fn or norm(fn) in have:
                continue
            t = (f.get('title') or '').strip()
            ppl.append({'name': fn, 'role': '創業者' + (f'({t})' if t else '') + f' ・YC {p.get("batch_name") or batch}', 'prev': '',
                        'src': [['Y Combinator 会社ページ: ' + n0, 'https://www.ycombinator.com/companies/' + slug]]})
        checked.append([x['k'], len(ppl)])
        if ppl:
            yr = p.get('year_founded')
            items.append({'company_en': x['name'], 'company_key': x['k'], 'what': (p.get('one_liner') or '会社')[:80],
                          'date': f'{yr}-01-01' if yr and 1990 <= int(yr) <= int(today[:4]) else today, 'people': ppl[:6],
                          'src': [['Y Combinator 会社ページ: ' + n0, 'https://www.ycombinator.com/companies/' + slug]], 'confidence': '公式',
                          '_check': [p.get('website'), p.get('one_liner')]})
    json.dump({'date': today, 'kind': 'deep', 'note': 'Y Combinator会社ページの創業者(scripts/people_yc.py)', 'items': items, 'checked': checked}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('companies', len(items), 'people', sum(len(i['people']) for i in items), 'skipped', sum(1 for c in checked if c[1] == 'skip'))


if __name__ == '__main__':
    main()
