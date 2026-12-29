#!/usr/bin/env python3
"""inbox/x_accounts.txt に足す前に、一覧と自動で照合して足すだけの道具。
使い方: python3 scripts/x_accounts_add.py 日付 "@名前 | moves,money | 理由" ...
  --check @名前 ...  既にあるかだけ調べる(書かない)
大文字小文字は同じとみなす。既にあるものは足さず表示する。既存の行は消さない。"""
import sys, re
P = 'inbox/x_accounts.txt'
def have():
    s = set()
    for l in open(P, encoding='utf-8'):
        m = re.match(r'\s*#?\s*(@[A-Za-z0-9_]+)', l)
        if m: s.add(m.group(1).lower())
    return s
a = sys.argv[1:]
if a and a[0] == '--check':
    h = have()
    for x in a[1:]: print(('既にある ' if x.lower() in h else '新規 ') + x)
    sys.exit()
date, rows = a[0], a[1:]
h = have(); new = []
for r in rows:
    k = r.split('|')[0].strip().lower()
    if k in h: print('飛ばした(既にある):', k)
    else: new.append(r); h.add(k)
if new:
    with open(P, 'a', encoding='utf-8') as f:
        f.write(f'\n# --- 自動で追加 ({date} その2) --- WebSearchでXの公式・本人のプロフィールと投稿を確認\n' + '\n'.join(new) + '\n')
print('足した:', len(new))
