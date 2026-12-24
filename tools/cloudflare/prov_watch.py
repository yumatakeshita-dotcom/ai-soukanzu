"""仮の番号(900000001〜)の人で、Wikidata に項目ができた人の一覧を作る(知らせるだけ。番号は書き換えない・D1 には書かない)。

使い方: python3 tools/cloudflare/prov_watch.py [--max 15]
  毎日の人物の回で動かす。1回に最大15人を、前回の続きから順に調べる(進み具合は inbox/moves/prov_watch/state.json)。
  会社名か役職が記事の冒頭と一致した人だけを inbox/moves/prov_watch/日付.md に「候補」として書く。
"""
import json, os, subprocess, sys, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from wp_identify import identify

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'inbox', 'moves', 'prov_watch')


def sel(sql):
    out = subprocess.run([sys.executable, os.path.join(HERE, 'd1_add.py'), 'select', 'houjin', sql],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out[out.index('['):])


def main(mx):
    os.makedirs(OUT, exist_ok=True)
    sp = os.path.join(OUT, 'state.json')
    st = json.load(open(sp)) if os.path.exists(sp) else {'last': 900000000}
    ppl = sel("SELECT q,en,ja FROM person WHERE q > '%d' AND q <= '999999999' AND length(q)=9 ORDER BY q LIMIT %d" % (st['last'], mx))
    if not ppl:
        st['last'] = 900000000   # 一周したので最初から
    lines = []
    for p in ppl:
        qs = "'" + p['q'] + "'"
        roles = sel("SELECT company,role FROM person_role WHERE q=%s LIMIT 3" % qs)
        nm = [('ja', p['ja'])] if p.get('ja') else []
        if p.get('en'):
            nm.append(('en', p['en']))
        res = {'q': ''}
        for r in roles or [{'company': '', 'role': ''}]:
            res = identify(nm, r['company'], r['role'])
            if res.get('q'):
                break
        st['last'] = int(p['q'])
        if res.get('q'):
            lines.append('- 仮番号 %s %s → Wikidata Q%s(%s版「%s」)。会社名か役職が冒頭と一致。要目視' % (
                p['q'], p.get('ja') or p.get('en'), res['q'], res['w'], res['t']))
    day = datetime.date.today().isoformat()
    with open(os.path.join(OUT, day + '.md'), 'a', encoding='utf-8') as f:
        f.write('# %s 仮番号の人で Wikidata に項目がありそうな人(%d人調べた)\n' % (day, len(ppl)))
        f.write('\n'.join(lines) or '- 該当なし')
        f.write('\n(番号は書き換えない。知らせるだけ)\n')
    json.dump(st, open(sp, 'w'))
    print(len(ppl), '人調べた /', len(lines), '件の候補')


if __name__ == '__main__':
    main(int(sys.argv[sys.argv.index('--max') + 1]) if '--max' in sys.argv else 15)
