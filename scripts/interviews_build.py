#!/usr/bin/env python3
"""インタビュー集(メニュー「インタビュー集」)のデータを作る。足すだけ・何度動かしても同じ結果。

読むもの:
  inbox/youtube/**/*.json   毎日のYouTube確認の記録(題名・投稿元・URL・日付)
  inbox/podcasts/*.json     ポッドキャストの記録(URLがあるものだけ)
  inbox/interviews/musk_archive.json   elonmuskarchive.org の一覧(題名・日付・リンクだけ。本文は写さない)
  inbox/interviews/curated.json        手で確かめたもの(あれば。{p,date,title,show,kind,url,note})
  scripts/interviews_roster.json       載せる人の名簿(aliases = 題名に出る名前)
書くもの:  site/data/interviews.js   (IVW_PEOPLE と IVW)

判定(題名と投稿元だけ。動画の中身は見ていない):
  a = 題名から「本人が話している」と読める(先頭が本人名、「CEO 本人名」、投稿元がインタビュー番組)
  m = 名前は出るが、他の人が本人について話している可能性がある(参考として分けて出す)
"""
import json, glob, re, os, sys, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

INTERVIEW_SHOWS = {  # 1人のゲストを招く形の番組・公式チャンネル(題名に名前が出れば、本人が話す可能性が高い)
 'Lex Fridman','Cheeky Pint','Y Combinator','No Priors','Latent Space','Dwarkesh Patel','a16z','AI + a16z','The a16z Show',
 'Sequoia Capital',"Lenny's Podcast",'Stripe','Reid Hoffman','Garry Tan','Google DeepMind','Anthropic','OpenAI','NVIDIA',
 'Microsoft Research','AI at Meta','ソフトバンクグループ'}
# TBPN・All-In・20VC・PIVOT・NewsPicksなどの討論・解説の番組は、題名の先頭が本人名の形だけ「本人が話す」と数える
NEWS_SHOWS = {'CNBC Television','テレ東BIZ','日本経済新聞','NewsPicks'}
SPEAK_POST = r"^\s*(?::|on\b|says\b|tells\b|talks\b|explains\b|speaks\b|warns\b|discusses\b|in conversation|interview|at\b|sits\b|joins\b)"
NEWSY_POST = r"^\s*(?:'s|’s|returns?|resign|has resigned|admits|to (?:testify|face)|begins|arrives|set to|absent|reinstat|dismisses|hosts)"
TITLE_ROLE = r"(?:[A-Za-z&.' -]{0,25}?\b(?:CEO|President|Founder|Co-?founder|CTO|Chair(?:man)?|Chief [A-Za-z ]+)\b[ ,]+(?:of [A-Za-z ]+? )?)"

def mk_pat(a):
    return re.escape(a)

def classify(title, show, aliases):
    """戻り値 'a' / 'm' / None"""
    t = title
    best = None
    for al in aliases:
        m = re.search(r'(?<![A-Za-z])'+re.escape(al)+r'(?![A-Za-z])', t, flags=re.I) if re.match(r'^[\x00-\x7f]+$', al) else (re.search(re.escape(al), t))
        if not m: continue
        pre = t[:m.start()].strip(); post = t[m.end():]
        # 他の人が本人について話す形は参考へ
        if re.search(r'(?:\bon|about|reacts? to|for|against|vs\.?|of|to|by|after|returns?|says|tells|calls? out)\s*$', pre, flags=re.I) and not re.search(r'\bCEO\s*$', pre, flags=re.I):
            best = best or 'm'; continue
        if re.search(r"(?:'s|’s)\s*$", pre) and not re.search(r"^[A-Za-z]+(?:'s|’s)$", pre):
            best = best or 'm'; continue
        if show in NEWS_SHOWS and not re.match(SPEAK_POST, post, flags=re.I):
            best = best or 'm'; continue
        if re.match(NEWSY_POST, post, flags=re.I) and not re.match(r"^\s*:", post):
            best = best or 'm'; continue
        if pre == '' or re.fullmatch(TITLE_ROLE, pre+' ', flags=re.I) or re.fullmatch(r"[A-Za-z0-9.&' -]{1,20}'s", pre) or re.search(r'(?:\bw/|\bwith|\bft\.?|\bfeat\.?|\()\s*$', pre, flags=re.I):
            return 'a'
        if show in INTERVIEW_SHOWS and not re.search(r'(?:\bon|about|reacts? to)\s*$', pre, flags=re.I) and not re.search(r"(?:'s|’s)\s", t[m.start():m.end()+3]):
            return 'a'
        best = best or 'm'
    return best

def parse_age(age, base):
    m = re.match(r'(?:(?:Streamed|Premiered)\s+)?(\d+)\s*(day|week|mo|month|year|yr|y)', age or '', flags=re.I)
    if not m: return ''
    n = int(m.group(1)); u = m.group(2).lower()
    days = n if u.startswith('day') else n*7 if u.startswith('week') else n*30 if u in ('mo','month') else n*365
    return (base - datetime.timedelta(days=days)).strftime('%Y-%m')

DESC = {}   # URL → 説明文(毎日の確認の記録に入っているものだけ)
CUE = r'(?:guests?|joins?|joined|sits? down|conversation|interview(?:s|ed)?|talks?|fireside|keynote|speaks?|chat(?:s)? with|appearance)'

def desc_says_speaker(desc, aliases):
    """説明文の中で、本人の名前の近く(前後80字)に出演を示す言葉があるか"""
    d = desc or ''
    for al in aliases:
        for m in re.finditer(re.escape(al), d, flags=re.I):
            near = d[max(0, m.start()-80):m.end()+80]
            if re.search(CUE, near, flags=re.I): return True
    return False

def load_videos():
    vids = {}
    for f in sorted(glob.glob('inbox/youtube/**/*.json', recursive=True)):
        try: j = json.load(open(f, encoding='utf-8'))
        except Exception: continue
        vs = j.get('videos') if isinstance(j, dict) else None
        if not vs: continue
        base = datetime.date.fromisoformat(re.search(r'(\d{4}-\d{2}-\d{2})', os.path.basename(f)).group(1)) if re.search(r'\d{4}-\d{2}-\d{2}', os.path.basename(f)) else datetime.date.today()
        for v in vs:
            if not isinstance(v, dict) or 'id' not in v or 'title' not in v: continue
            d = v.get('published') or parse_age(v.get('age'), base)
            old = vids.get(v['id'])
            if old and old[0] and not d: continue
            DESC[v.get('url') or 'https://www.youtube.com/watch?v='+v['id']] = v.get('description') or DESC.get(v.get('url') or '', '')
            vids[v['id']] = (d, v['title'], v.get('channel', ''), 'v', v.get('url') or 'https://www.youtube.com/watch?v='+v['id'])
    return list(vids.values())

def load_podcasts():
    out = {}
    for f in sorted(glob.glob('inbox/podcasts/*.json')):
        try: j = json.load(open(f, encoding='utf-8'))
        except Exception: continue
        for e in j.get('episodes', []) or []:
            if e.get('url') and e.get('title'):
                out[e['url']] = (e.get('published', ''), e['title'], e.get('show', ''), 'p', e['url'])
    return list(out.values())

def oembed_check(urls):
    """YouTubeの公式 oEmbed で、動画が実在し題名・投稿元が一致するか確かめる(結果は inbox/interviews/oembed_cache.json に足す)"""
    import urllib.request, urllib.parse, concurrent.futures
    cp = 'inbox/interviews/oembed_cache.json'
    cache = json.load(open(cp, encoding='utf-8')) if os.path.exists(cp) else {}
    todo = [u for u in urls if 'youtube.com/watch' in u and u not in cache]
    def one(u):
        try:
            r = urllib.request.urlopen('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote(u, safe=''), timeout=20)
            j = json.load(r); return u, {'s': 200, 't': j.get('title', ''), 'a': j.get('author_name', '')}
        except urllib.error.HTTPError as e: return u, {'s': e.code}
        except Exception as e: return u, {'s': 0}
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        for u, v in ex.map(one, todo): cache[u] = v
    if todo: json.dump(cache, open(cp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return cache

NOT_PERSON = {'Eli Lilly', 'An Wang', 'Paris Hilton'}   # 会社名・たまたま一致する名前(足すだけ)

def slug(en):
    return re.sub(r'[^a-z0-9]+', '-', en.lower()).strip('-')

def auto_roster(media, manual, limit=100):
    """相関図の人物(site/people.json の英語名)のうち、題名に名前が出る人を多い順に最大 limit 人まで名簿に足す。
    結果は inbox/interviews/roster_auto.json(足すだけ・消さない)。手書きの名簿が先"""
    path = 'inbox/interviews/roster_auto.json'
    auto = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else []
    have = {p['en'] for p in manual} | {p['en'] for p in auto}
    rows = json.load(open('site/people.json', encoding='utf-8'))['rows']
    cand = {}
    for r in rows:
        en = r[1]
        if en in have or en in NOT_PERSON or len(en.split()) < 2 or not re.match(r"^[A-Za-z .'-]+$", en): continue
        cand.setdefault(en, r)
    cnt = {}
    lows = [(t.lower(), t, sh) for d, t, sh, k, u in media]
    for en in cand:
        e = en.lower()
        for lt, title, show in lows:
            if e in lt and classify(title, show, [en]) == 'a': cnt[en] = cnt.get(en, 0) + 1
    room = max(0, limit - len(auto))
    for en, n in sorted(cnt.items(), key=lambda x: -x[1])[:room]:
        r = cand[en]
        auto.append({'k': slug(en), 'ja': r[2] or en, 'en': en, 'role': (r[4] or '')[:40], 'aliases': [en] + ([r[2]] if r[2] and r[2] != en else [])})
    json.dump(auto, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return auto

def main():
    roster = json.load(open('scripts/interviews_roster.json', encoding='utf-8'))['people']
    media = load_videos() + load_podcasts()
    roster = roster + auto_roster(media, roster)
    rows = []
    for p in roster:
        seen = set()
        for d, title, show, kind, url in media:
            c = classify(title, show, p['aliases'])
            note = ''
            if c == 'm' and desc_says_speaker(DESC.get(url, ''), p['aliases']) and show not in NEWS_SHOWS:
                c, note = 'a', 'd'      # 題名では分からないが、説明文に本人名と出演の言葉がある
            if c and url not in seen:
                seen.add(url); rows.append([p['k'], d or '', title, show, kind, url, c, note])
    # Musk archive
    ma = 'inbox/interviews/musk_archive.json'
    if os.path.exists(ma):
        for it in json.load(open(ma, encoding='utf-8'))['items']:
            t = re.sub(r'\(written\)$', '', it['title']).strip()
            rows.append(['musk', it['date'], t, 'Elon Musk Archive', 'w' if it['written'] else 'v', it['url'], 'a', 'archive'])
    # 手で確かめたもの
    cu = 'inbox/interviews/curated.json'
    if os.path.exists(cu):
        for it in json.load(open(cu, encoding='utf-8')):
            rows.append([it['p'], it.get('date', ''), it['title'], it.get('show', ''), it.get('kind', 'v'), it['url'], 'a', it.get('note', '')])
    seen = set(); out = []
    for r in rows:
        key = (r[0], r[5]); key2 = (r[0], r[2], r[3], r[1])
        if key2 in seen: continue
        seen.add(key2)
        if key in seen: continue
        seen.add(key); out.append(r)
    if '--verify' in sys.argv:
        cache = oembed_check([r[5] for r in out if r[6] == 'a' and r[3] != 'Elon Musk Archive'])
        keep = []
        for r in out:
            c = cache.get(r[5])
            if c and c['s'] == 404: continue          # 消えた動画は外す
            if c and c['s'] == 200 and r[7] != 'd': r[7] = 'o'          # 動画の実在と題名を公式 oEmbed で確認
            keep.append(r)
        out[:] = keep
    out.sort(key=lambda r: (r[0], r[6] != 'a', ''.join(reversed(''))), reverse=False)
    out.sort(key=lambda r: r[1] or '0000', reverse=True)
    people = [{k: p[k] for k in ('k', 'ja', 'en', 'role') } | ({'co': p['co']} if p.get('co') else {}) for p in roster]
    js = open('scripts/interviews_head.js', encoding='utf-8').read() if os.path.exists('scripts/interviews_head.js') else ''
    body = 'const IVW_BUILT=%s;\nconst IVW_PEOPLE=%s;\nconst IVW=%s;\n' % (json.dumps(datetime.date.today().isoformat()), json.dumps(people, ensure_ascii=False), json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n['))
    open('site/data/interviews_data.js', 'w', encoding='utf-8').write(body)
    cnt = {}
    for r in out: cnt.setdefault(r[0], [0, 0]); cnt[r[0]][0 if r[6] == 'a' else 1] += 1
    print(cnt)

if __name__ == '__main__':
    main()
