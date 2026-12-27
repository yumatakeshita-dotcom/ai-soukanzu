#!/usr/bin/env python3
"""共有リンクのアーティファクトとリポジトリ site/ の違いを検証値(sha256)で比べる。読むだけ。
使い方: list_files の結果(JSON)を保存して  python3 scripts/artifact_sha_check.py 保存した.json
出力: 内容が違うファイル / 共有リンクに無いファイル / リポジトリに無いファイル(足すだけの運用なので知らせるだけ)"""
import json, hashlib, sys, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
d = json.load(open(sys.argv[1]))
art = {f['path']: f.get('sha256') for f in d['files'] if f.get('sha256')}
loc = {}
for dp, _, fs in os.walk(root):
    for n in fs:
        p = os.path.join(dp, n)
        loc[os.path.relpath(p, root)] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
diff = sorted(k for k in art if k in loc and art[k] != loc[k])
only_art = sorted(k for k in art if k not in loc)
only_loc = sorted(k for k in loc if k not in art)
print('内容が違う:', len(diff)); [print('  ', k) for k in diff]
print('共有リンクにだけある(取り込む):', len(only_art)); [print('  ', k) for k in only_art]
print('リポジトリにだけある(公開する候補):', len(only_loc)); [print('  ', k) for k in only_loc[:50]]

# ---- 公開前の門番(2026/12/27追加) ----
# 使い方: python3 scripts/artifact_sha_check.py list.json --gate [--art-index 共有リンクから保存したindex.html]
# 共有リンクにだけある内容(ファイル・UPDATESの1件)があれば、終了コード2で「公開を止めて知らせる」。なければ0。
if '--gate' in sys.argv:
    import re
    stop = []
    if only_art:
        stop.append('共有リンクにだけあるファイル %d件(先に取り込む)' % len(only_art))
    if '--art-index' in sys.argv:
        ap = sys.argv[sys.argv.index('--art-index') + 1]
        def ups(t):
            return set(re.findall(r"\{d:'(\d{4}-\d\d-\d\d)',co:\[[^\]]*\](?:,cf:'[^']*')?,t:'([^']*)'", t))
        a = ups(open(ap, encoding='utf-8', errors='replace').read())
        l = ups(open(os.path.join(root, 'index.html'), encoding='utf-8').read())
        miss = sorted(a - l)
        if miss:
            stop.append('共有リンクにだけあるUPDATES %d件(消える):' % len(miss))
            stop += ['   %s %s' % m for m in miss[:10]]
    elif 'index.html' in diff:
        stop.append('index.html が違う。--art-index で共有リンクのindex.htmlを渡して中身を比べる')
    if stop:
        print('【公開を止める】'); [print(s) for s in stop]; sys.exit(2)
    print('【公開してよい】共有リンクにだけある内容はありません')
