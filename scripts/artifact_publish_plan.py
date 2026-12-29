#!/usr/bin/env python3
"""共有リンクに出すべきファイルだけを選ぶ(読むだけ)。2026/12/24追加。
使い方: list_files の結果(JSON)を保存して
  python3 scripts/artifact_publish_plan.py 保存した.json [site/の下のパスの一部 ...]
出力: publish_files の files にそのまま渡せるJSON(共有リンクと中身が違う・共有リンクに無いファイルだけ)。
パスの一部(例: data/ index.html)を付けると、そのパスを含むものだけに絞る。
ほかのスレッドが先に公開していても、検証値で比べるので古い版で上書きしない(同じ中身は出さない)。
公開の直前に list_files を取り直すこと。"""
import hashlib, json, os, sys
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site'))
d = json.load(open(sys.argv[1]))
only = sys.argv[2:]
art = {f['path']: f.get('sha256') for f in d['files'] if f.get('sha256')}
out = []
for dp, _, fs in os.walk(root):
    for n in sorted(fs):
        p = os.path.join(dp, n)
        rel = os.path.relpath(p, root)
        if only and not any(o in rel for o in only):
            continue
        if art.get(rel) != hashlib.sha256(open(p, 'rb').read()).hexdigest():
            out.append({'as': rel, 'path': p})
out.sort(key=lambda x: x['as'])
print(json.dumps(out, ensure_ascii=False, indent=1))
print(f'# {len(out)} 件', file=sys.stderr)
print('# 公開のあとに list_files の結果を保存して: python3 scripts/publish_record.py --confirm その.json (実際に出せたファイルだけ記録に足されます)', file=sys.stderr)
