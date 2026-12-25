# -*- coding: utf-8 -*-
"""人物が0〜1人の会社に、英語版Wikipediaの会社の枠(infobox)から創業者・CEO・会長を足す候補を作る(2026/12/25追加)。

使い方: python3 scripts/people_wikipedia.py /tmp/names_out.json [--limit N] [--out inbox/deep/日付-wikipedia.json]
  names.json は scripts/people_wikidata.py と同じ形(手順は docs/people_wikidata.md)。
Wikidataが「1分に1回」の制限で使えない日のための道具。ページの生のテキスト(index.php?action=raw)を1秒おきに読む。
会社の枠(Infobox company / startup / venture capital など)があるページだけ使う。枠のない曖昧さ回避ページ・別物は足さない。
人物の名前は「2〜4語・大文字始まり・会社らしい語を含まない」ものだけ。すでにいる人は足さない。inbox/deep/ に足すだけ。
"""
import json, re, sys, time, urllib.request, urllib.parse, datetime, os

UA = {'User-Agent': 'ai-soukanzu-research/1.0 (relationship map; non-commercial)'}
BAD = re.compile(r'\b(inc|corp|ltd|llc|capital|ventures?|group|fund|partners|holdings|company|university|institute|labs?|foundation|bank|technologies|systems|network|media|studios?|research|bros|brothers)\b', re.I)
ROLE = [(re.compile(r'\bCEO\b|chief executive', re.I), 'CEO'), (re.compile(r'chair|会長', re.I), '会長')]


def fetch(title):
    url = 'https://en.wikipedia.org/w/index.php?' + urllib.parse.urlencode({'title': title, 'action': 'raw'})
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return ''
            time.sleep(20 * (i + 1))
        except Exception:
            time.sleep(5)
    return ''


def norm(s):
    return re.sub(r'[^a-z0-9]', '', re.sub(r'[,.]?\s*(inc|corp|corporation|ltd|llc|co|company|plc)\.?$', '', str(s).lower().strip()))


def infobox(txt):
    m = re.search(r'\{\{\s*Infobox\s+(company|startup|venture capital|financial|organization|bank)[^|\n]*', txt, re.I)
    if not m:
        return None
    i = m.start(); d = 0; j = i
    while j < len(txt) - 1:
        if txt[j:j + 2] == '{{':
            d += 1; j += 2
        elif txt[j:j + 2] == '}}':
            d -= 1; j += 2
            if d == 0:
                break
        else:
            j += 1
    return txt[i:j]


def param(box, names):
    for n in names:
        m = re.search(r'\n\s*\|\s*' + n + r'\s*=\s*(.*?)(?=\n\s*\|\s*[a-z_0-9 ]+=|\n\}\}|\Z)', box, re.S | re.I)
        if m:
            return m.group(1)
    return ''


def names_in(v):
    v = re.sub(r'<ref[^>]*?/>|<ref.*?</ref>|<!--.*?-->', '', v, flags=re.S)
    out = []
    for item in re.split(r'\n|<br\s*/?>|\*', v):
        links = re.findall(r'\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', item)
        cands = [(b or a).strip() for a, b in links] or [re.sub(r"[{}\[\]']|\(.*?\)", '', x).strip() for x in re.split(r',| and |&amp;|&', item)]
        for k, c in enumerate(cands):
            c = re.sub(r'\s+', ' ', c)
            w = c.split()
            if 2 <= len(w) <= 4 and all(re.match(r"^[A-Z][A-Za-z'.\-]+$", t) for t in w) and not BAD.search(c) and not re.search(r'\b(CEO|CTO|COO|CFO|Chairman|President|Officer|Founder)\b', c):
                role = ''
                for rx, nm in ROLE:
                    if rx.search(item):
                        role = nm
                out.append((c, role))
    return out


def main():
    src = sys.argv[1]
    lim = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 10**9
    today = datetime.date.today().isoformat()
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else f'inbox/deep/{today}-wikipedia.json'
    data = json.load(open(src, encoding='utf-8'))
    data = data['out'] if isinstance(data, dict) else data
    done = set()
    if os.path.isdir('inbox/deep'):
        for f in os.listdir('inbox/deep'):
            if f.endswith('-wikipedia.json'):
                try:
                    done |= set(json.load(open('inbox/deep/' + f, encoding='utf-8')).get('checked', []))
                except Exception:
                    pass
    items, checked = [], []

    def save():
        json.dump({'date': today, 'kind': 'deep', 'note': '英語版Wikipediaの会社の枠にある創業者・CEO・会長(scripts/people_wikipedia.py)', 'items': items, 'checked': checked}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

    for n, x in enumerate([x for x in data if x['k'] not in done][:lim]):
        nm = (x.get('cn') or x['name']).strip()
        txt = fetch(nm.replace(' ', '_'))
        m = re.match(r'\s*#REDIRECT\s*\[\[([^\]|#]+)', txt, re.I)
        if m:
            nm2 = m.group(1).strip(); time.sleep(0.5); txt = fetch(nm2.replace(' ', '_'))
        else:
            nm2 = nm
        checked.append(x['k'])
        box = infobox(txt) if txt else None
        if box:
            pn = re.sub(r'\[\[|\]\]|<.*?>|\{\{.*?\}\}', '', param(box, ['name', 'company_name']) or '')
            if norm(pn or nm2) in (norm(nm), norm(nm2)) or norm(nm) in norm(pn) or norm(nm2) == norm(nm):
                have = {norm(p) for p in x.get('ppl', [])}
                ppl, seen = [], set()
                for v in param(box, ['founders?', 'founded_by']).split('\n') and [param(box, ['founders?', 'founded_by'])]:
                    for c, _ in names_in(v):
                        if norm(c) not in have and norm(c) not in seen:
                            seen.add(norm(c)); ppl.append({'name': c, 'role': '共同創業者・創業者'})
                for c, role in names_in(param(box, ['key_people', 'people'])):
                    if role and norm(c) not in have:
                        e = next((p for p in ppl if norm(p['name']) == norm(c)), None)
                        if e:
                            e['role'] += '・' + role
                        elif norm(c) not in seen:
                            seen.add(norm(c)); ppl.append({'name': c, 'role': role})
                if ppl:
                    fy = re.search(r'\b(1[89]\d\d|20[0-2]\d)\b', param(box, ['foundation', 'founded']) or '')
                    yr = fy.group(1) if fy and int(fy.group(1)) <= int(today[:4]) else None
                    url = 'https://en.wikipedia.org/wiki/' + urllib.parse.quote(nm2.replace(' ', '_'))
                    for p in ppl:
                        p['prev'] = ''; p['src'] = [['英語版Wikipedia: ' + nm2[:50], url]]
                    items.append({'company_en': nm, 'company_key': x['k'], 'what': '会社', 'date': (yr + '-01-01') if yr else today, 'people': ppl[:6],
                                  'src': [['英語版Wikipedia: ' + nm2[:50], url]], 'confidence': '報道'})
        time.sleep(1)
        if n % 50 == 49:
            save(); print('done', len(checked), 'items', len(items), flush=True)
    save()
    print('checked', len(checked), 'companies with new people', len(items), 'people', sum(len(i['people']) for i in items))


if __name__ == '__main__':
    main()
