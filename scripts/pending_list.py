#!/usr/bin/env python3
"""毎日更新の補助(読むだけ。サイトは書き換えない)。
  python3 scripts/pending_list.py            署名待ちの行を、検索語つきで出す
  python3 scripts/pending_list.py --terms    会社ごとの固定の検索語(docs/daily_search_terms.txt)
  python3 scripts/pending_list.py --stale    【最終確認】が7日以上前の行を出す(watchdog.py が使う)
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
        out.append((name, m.group(1) if m else None))
    return out


def stale(today=None, days=7):
    today = today or datetime.date.today()
    res = []
    for name, d in pending():
        age = (today - datetime.date.fromisoformat(d)).days if d else 999
        if age >= days:
            res.append((name, d, age))
    return res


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
    if len(srcs) > 1:
        print('// 2つ目の出典(UPDATES は src が1組なので、必要なら別の件として足す):', srcs[1][0], srcs[1][1])


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--terms', action='store_true'); ap.add_argument('--stale', action='store_true')
    ap.add_argument('--draft', action='store_true'); ap.add_argument('--co', default=''); ap.add_argument('--date', default='')
    ap.add_argument('--text', default=''); ap.add_argument('--src', action='append', default=[])
    a = ap.parse_args()
    if a.terms:
        for l in open(os.path.join(ROOT, 'docs', 'daily_search_terms.txt'), encoding='utf-8'):
            if l.strip() and not l.startswith('#'):
                print(l.strip())
    elif a.stale:
        for n, d, age in stale():
            print('%s(最終確認 %s・%s日)' % (n, d or 'なし', age))
    elif a.draft:
        draft(a)
    else:
        for n, d in pending():
            print('・', n, '(最終確認 %s)' % (d or 'なし'))
            print('   検索語:', n, 'signed OR 署名 OR announced')
