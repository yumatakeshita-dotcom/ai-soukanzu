#!/usr/bin/env python3
"""毎日更新の補助(読むだけ。サイトは書き換えない)。
  python3 scripts/pending_list.py            署名待ちの行を、検索語つきで出す
  python3 scripts/pending_list.py --terms    会社ごとの固定の検索語(docs/daily_search_terms.txt)
  python3 scripts/pending_list.py --stale    最後の動きが7日以上前・最終確認が3日以上前の行を出す(watchdog.py が使う)
  python3 scripts/pending_list.py --touch 名前の一部 [--moved 日付] [--all]   その行だけ(--all で同じ名前の行をすべて)確認日(と動き日)を書き換える
  python3 scripts/pending_list.py --log 会社キー --hit|--miss --note 一言 / --stats   検索語の当たり外れの記録(足すだけ)
  python3 scripts/pending_list.py --draft --co キー,キー --date YYYY-MM-DD --text 一文 --src '媒体名(日付)|URL' [--src ...]
      確定の UPDATES 1件分を出す。出典が公式1つ、または別の媒体2つ以上のときだけ"""
import os, re, sys, argparse, datetime
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOC = os.path.join(ROOT, 'docs', 'daily_update_followups.md')
OFFICIAL = ('sec.gov', 'whitehouse.gov', 'congress.gov', 'federalregister.gov', 'nvidia.com', 'anthropic.com', 'openai.com',
            'tsmc.com', 'asml.com', 'softbank.jp', 'group.softbank', 'microsoft.com', 'blog.google', 'about.fb.com', 'x.ai',
            'mistral.ai', 'samsung.com', 'skhynix.com', 'amd.com', 'broadcom.com', 'oracle.com', 'coreweave.com', 'release.tdnet.info', 'hkexnews.hk')


def pending():
    txt = open(DOC, encoding='utf-8').read()
    sec = txt.split('## 署名待ち', 1)[-1].split('\n## ', 1)[0]
    out = []
    for line in sec.splitlines():
        if not line.startswith('- ') or line.startswith('- 確定したら') or re.search(r'確定 \d{4}', line):
            continue
        name = re.split(r'[【(:(]', line[2:], maxsplit=1)[0].strip()
        m = re.search(r'最終確認 (\d{4}-\d{2}-\d{2})', line)
        m2 = re.search(r'最後の動き (\d{4}-\d{2}-\d{2})', line)
        out.append((name, m.group(1) if m else None, m2.group(1) if m2 else None))
    return out


def deadlines():
    """行に【期限 日付】があれば {名前: 日付}(並べ替えと表示だけに使う)"""
    txt = open(DOC, encoding='utf-8').read()
    sec = txt.split('## 署名待ち', 1)[-1].split('\n## ', 1)[0]
    out = {}
    for line in sec.splitlines():
        m = re.search(r'期限 (\d{4}-\d{2}-\d{2})', line)
        if line.startswith('- ') and m:
            out[re.split(r'[【(:(]', line[2:], maxsplit=1)[0].strip()] = m.group(1)
    return out


def _age(d, today):
    return (today - datetime.date.fromisoformat(d)).days if d else 999


def stale(today=None, days=7):
    """最後の動きが days 日以上前の件(長く動いていない)。戻り: (名前, 最後の動き, 日数)"""
    today = today or datetime.date.today()
    return [(n, m, _age(m, today)) for n, c, m in pending() if _age(m, today) >= days]


def unchecked(today=None, days=3):
    """最終確認が days 日以上前の件(確認が止まっている)"""
    today = today or datetime.date.today()
    return [(n, c, _age(c, today)) for n, c, m in pending() if _age(c, today) >= days]


def touch(part, moved=None, allow_many=False):
    """名前に part を含む行だけ、最終確認を今日に(moved があれば最後の動きも)。ほかの行は触らない"""
    today = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).date().isoformat()
    txt = open(DOC, encoding='utf-8').read()
    head, sep, rest = txt.partition('## 署名待ち')
    body, sep2, tail = rest.partition('\n## ')
    lines, hit = body.split('\n'), 0
    for i, l in enumerate(lines):
        if l.startswith('- ') and part in l and '最終確認' in l:
            l = re.sub(r'最終確認 \d{4}-\d{2}-\d{2}', '最終確認 ' + today, l)
            if moved:
                l = re.sub(r'最後の動き \d{4}-\d{2}-\d{2}', '最後の動き ' + moved, l)
            lines[i], hit = l, hit + 1
    if hit < 1 or (hit > 1 and not allow_many):
        sys.exit('断り: 「%s」に合う行が %d 件です(1件だけに合う言葉か --all を指定してください)' % (part, hit))
    open(DOC, 'w', encoding='utf-8').write(head + sep + '\n'.join(lines) + sep2 + tail)
    print('更新:', part, '確認', today, ('動き ' + moved) if moved else '')


LOG = os.path.join(ROOT, 'inbox', 'search_terms_log.jsonl')


def log(key, hit, note):
    import json
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'date': (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).date().isoformat(), 'key': key, 'hit': hit, 'note': note}, ensure_ascii=False) + '\n')


def stats():
    import json, collections
    c = collections.defaultdict(lambda: [0, 0])
    if os.path.exists(LOG):
        for l in open(LOG, encoding='utf-8'):
            r = json.loads(l); c[r['key']][0 if r['hit'] else 1] += 1
    for k, (h, m) in sorted(c.items()):
        print('%s 当たり %d・外れ %d' % (k, h, m))


def host(u):
    return re.sub(r'^https?://(www\.)?', '', u).split('/')[0].lower()


def draft(a):
    srcs = [s.split('|', 1) for s in a.src if '|' in s]
    hosts = {host(u) for _, u in srcs}
    official = any(h.endswith(o) for h in hosts for o in OFFICIAL)
    if not (official or len(hosts) >= 2):
        sys.exit('断り: 出典が足りません(公式1つ、または別の媒体2つ以上が要ります)。確定とは書きません')
    if len(a.text) > 60:
        sys.exit('断り: 一文が60字を超えています(%d字)' % len(a.text))
    co = ','.join("'%s'" % c for c in a.co.split(','))
    srcjs = ','.join("['%s','%s']" % (n.replace("'", ''), u) for n, u in srcs[:2])
    print("{d:'%s',co:[%s],t:'%s',src:%s}," % (a.date, co, a.text.replace("'", ''), srcjs if len(srcs) == 1 and False else srcjs.split('],[')[0].rstrip(']') + ']'))
    if a.confirm:
        print('// 次に: python3 scripts/pending_list.py --touch \'%s\' --moved %s を実行し、そのあと docs/daily_update_followups.md の該当行の末尾に「確定 %s」を書き足す(消さない)' % (a.confirm, a.date, a.date))
    if len(srcs) > 1:
        print('// 2つ目の出典(UPDATES は src が1組なので、必要なら別の件として足す):', srcs[1][0], srcs[1][1])


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--terms', action='store_true'); ap.add_argument('--stale', action='store_true')
    ap.add_argument('--draft', action='store_true'); ap.add_argument('--co', default=''); ap.add_argument('--date', default='')
    ap.add_argument('--text', default=''); ap.add_argument('--src', action='append', default=[])
    ap.add_argument('--confirm', default=''); ap.add_argument('--touch', default=''); ap.add_argument('--all', action='store_true'); ap.add_argument('--moved', default=''); ap.add_argument('--log', default='')
    ap.add_argument('--hit', action='store_true'); ap.add_argument('--miss', action='store_true'); ap.add_argument('--note', default=''); ap.add_argument('--stats', action='store_true')
    a = ap.parse_args()
    if a.terms:
        for l in open(os.path.join(ROOT, 'docs', 'daily_search_terms.txt'), encoding='utf-8'):
            if l.strip() and not l.startswith('#'):
                print(l.strip())
    elif a.touch:
        touch(a.touch, a.moved or None, a.all)
    elif a.log:
        log(a.log, a.hit and not a.miss, a.note)
    elif a.stats:
        stats()
    elif a.stale:
        for n, d, age in stale():
            print('%s(最後の動き %s・%s日)' % (n, d or 'なし', age))
        for n, d, age in unchecked():
            print('%s(確認が止まっている: 最終確認 %s・%s日)' % (n, d or 'なし', age))
    elif a.draft:
        draft(a)
    else:
        dl = deadlines()
        today = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).date()
        rows = sorted(pending(), key=lambda r: (dl.get(r[0]) or '9999-99-99'))
        for n, c, m in rows:
            d = dl.get(n)
            tag = ('【期限 %s・あと%s日】' % (d, (datetime.date.fromisoformat(d) - today).days)) if d else ''
            print('・', n, tag + '(最終確認 %s・最後の動き %s)' % (c or 'なし', m or 'なし'))
            print('   検索語:', n, 'signed OR 署名 OR announced')
