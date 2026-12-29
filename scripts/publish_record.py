#!/usr/bin/env python3
"""共有リンクに出したファイルの記録と、出し忘れの確認(2026/12/29追加)。足すだけ・消さない。
  python3 scripts/publish_record.py --check            index.html が読み込む data/*.js と index.html が、最後に出した記録と同じかを調べる(読むだけ)
  python3 scripts/publish_record.py --confirm list.json     公開のあとに list_files の結果(JSON)を保存して渡す。共有リンクに実際にあり、検証値がいまの手元と同じファイルだけ記録に足す
                                                             (公開に失敗した・共有リンクに無い・中身が違うものは記録しない。それらは「出し忘れ」のまま残る)
  python3 scripts/publish_record.py --record-from list.json  共有リンクにあるファイルの検証値を、そのまま記録する(手元と違っていてもよい。違いは次の確認で出る)
  python3 scripts/publish_record.py --seed 相対パス...        共有リンクと同じと別の方法で確かめたものを手で足す(通常は使わない)
記録は inbox/publish/published.json(パス→検証値と日付)。見張り役(watchdog.py)が毎朝 --check と同じ確認をして1行出す。
共有リンクに無いファイル(新しく足した data/*.js など)も、記録に無ければ「出し忘れ」として知らせる。"""
import hashlib, json, os, re, sys, datetime
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITE = os.path.join(ROOT, 'site')
REC = os.path.join(ROOT, 'inbox', 'publish', 'published.json')

def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()

def load():
    try:
        return json.load(open(REC, encoding='utf-8'))
    except Exception:
        return {}

def save(d):
    os.makedirs(os.path.dirname(REC), exist_ok=True)
    json.dump(d, open(REC, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)

def referenced():
    """index.html が読み込む data/*.js と、index.html そのもの(共有リンクに出すべきもの)"""
    h = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
    fs = sorted(set(re.findall(r'src="(data/[A-Za-z0-9_]+\.js)"', h)))
    return ['index.html'] + [f for f in fs if os.path.exists(os.path.join(SITE, f))]

def check():
    rec = load()
    miss, diff = [], []
    for f in referenced():
        r = rec.get(f)
        if not r:
            miss.append(f)
        elif r['sha'] != sha(os.path.join(SITE, f)):
            diff.append(f)
    return miss, diff

if __name__ == '__main__':
    a = sys.argv[1:]
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d')
    if a[:1] == ['--check'] or not a:
        miss, diff = check()
        print('記録なし(出し忘れの疑い): %s' % (miss or 'なし'))
        print('記録と中身が違う(出し直しが必要): %s' % (diff or 'なし'))
        sys.exit(0 if not (miss or diff) else 2)
    if a[0] in ('--record', '--seed'):
        d = load()
        for f in a[1:]:
            p = os.path.join(SITE, f)
            if os.path.exists(p):
                d[f] = {'sha': sha(p), 'date': today}
        save(d); print('記録しました: %d 件' % len(a[1:]))
    elif a[0] == '--confirm':
        lst = json.load(open(a[1]))
        art = {x['path']: x.get('sha256') for x in lst.get('files', []) if x.get('sha256')}
        d = load(); ok, ng = [], []
        for f in referenced():
            p = os.path.join(SITE, f)
            if art.get(f) and art[f] == sha(p):
                d[f] = {'sha': art[f], 'date': today}; ok.append(f)
            else:
                ng.append(f + ('(共有リンクに無い)' if f not in art else '(中身が違う)'))
        # 記録に無く、共有リンクにあって手元と同じファイルだけ足した。出ていないものは記録せず、出し忘れとして残す
        save(d)
        print('記録に足した(共有リンクと中身が同じ): %d 件' % len(ok))
        print('記録しなかった(出し忘れ・要出し直し): %s' % (ng if ng else 'なし'))
        sys.exit(0 if not ng else 2)
    elif a[0] == '--record-from':
        lst = json.load(open(a[1]))
        d = load(); n = 0
        for x in lst.get('files', []):
            if x.get('sha256') and x['path'] and os.path.exists(os.path.join(SITE, x['path'])):
                d[x['path']] = {'sha': x['sha256'], 'date': today}; n += 1
        save(d); print('共有リンクのファイルを記録しました: %d 件' % n)
