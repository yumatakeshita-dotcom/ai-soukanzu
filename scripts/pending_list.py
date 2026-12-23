#!/usr/bin/env python3
"""docs/daily_update_followups.md の「署名待ち」の行を、検索する言葉つきで出す。読むだけ。
毎日更新のニュース検索のとき、出た言葉でも検索する。確定したらファイルの該当行に『確定 日付』を書き足す(消さない)。"""
import os, re
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'daily_update_followups.md')
txt = open(p, encoding='utf-8').read()
sec = txt.split('## 署名待ち', 1)[-1].split('\n## ', 1)[0]
for line in sec.splitlines():
    if not line.startswith('- ') or '確定 ' in line and re.search(r'確定 \d{4}', line):
        continue
    if line.startswith('- 確定したら'):
        continue
    name = re.split(r'[(:(]', line[2:], 1)[0].strip()
    print('・', name)
    print('   検索語:', name, 'signed OR 署名 OR announced')
