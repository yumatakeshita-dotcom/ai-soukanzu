"""Wikidata が混んでいる日の代わりに、ja/en の Wikipedia で本人を確かめる道具(読むだけ。D1 には書かない)。

使い方:
  python3 tools/cloudflare/wp_identify.py "名前" --company MIXI --role CAIO [--en "English Name"]
  → 本人と決められたときだけ q(Wikidata の数字ID)・題名・冒頭を JSON で出す。決められなければ q は空。

決まり: 名前が合うだけでは結び付けない。記事の冒頭に、会社名か役職のどちらかが書いてあるときだけ採用する
(同名の別人を取り違えないため)。候補が2件以上あてはまるときも結び付けない。
429 のときは retry-after の秒数(なければ 30 秒)だけ待ち、1回ごとに4秒以上空ける。
"""
import argparse, json, sys, time, urllib.parse, urllib.request, urllib.error

UA = 'relmap-bot/1.0 (people link check)'


def get(url, tries=4):
    for i in range(tries):
        time.sleep(4)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code != 429:
                return None
            time.sleep(min(int(e.headers.get('retry-after') or 30), 120))
        except Exception:
            return None
    return None


def api(lang, **p):
    p['format'] = 'json'
    return get('https://%s.wikipedia.org/w/api.php?%s' % (lang, urllib.parse.urlencode(p)))


def identify(names, company='', role=''):
    keys = [k for k in (company, role) if k]
    found = {}
    for lang, nm in names:
        r = api(lang, action='query', list='search', srsearch=nm, srlimit=5)
        if not r or 'query' not in r:
            return {'q': '', 'why': 'wikipedia に届かない(429など)'}
        for h in r['query']['search']:
            d = api(lang, action='query', prop='extracts|pageprops', exintro=1, explaintext=1,
                    titles=h['title'], ppprop='wikibase_item')
            if not d or 'query' not in d:
                continue
            pg = list(d['query']['pages'].values())[0]
            text = (pg.get('extract') or '')[:600]
            qid = (pg.get('pageprops') or {}).get('wikibase_item', '')
            if qid and any(n in text or n.replace(' ', '') in text.replace(' ', '') for _, n in names) \
                    and any(k.lower() in text.lower() for k in keys):
                found[qid] = {'q': qid.lstrip('Q'), 'w': lang, 't': pg['title'], 'intro': text.split('\n')[0]}
    if len(found) == 1:
        return list(found.values())[0]
    return {'q': '', 'why': ('候補が複数' if found else '会社名・役職が一致する記事なし')}


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('ja'); a.add_argument('--en', default=''); a.add_argument('--company', default=''); a.add_argument('--role', default='')
    x = a.parse_args()
    nm = [('ja', x.ja)] + ([('en', x.en)] if x.en else [])
    print(json.dumps(identify(nm, x.company, x.role), ensure_ascii=False))
