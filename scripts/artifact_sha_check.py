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
