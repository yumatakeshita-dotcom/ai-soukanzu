#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""重要度ランキング(inbox/ranking/latest.json)を、画面用の site/data/rankdata.js に書き出す(2026/12/23追加)。
何度動かしても同じ。importance_rank.py のあとに動かす。足す・上書きするのは rankdata.js だけ。"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(R, 'inbox/ranking/latest.json'), encoding='utf-8'))
# 週ごとの記録(足すだけ。同じ日は置き換え、前の日は消さない)と、7日以上前の一番新しい記録との順位の差(2026/12/23追加)
HP = os.path.join(R, 'inbox/ranking/history.json')
hist = json.load(open(HP, encoding='utf-8')) if os.path.exists(HP) else {}
hist[d['date']] = {r['name']: r['rank'] for r in d['top']}
json.dump(hist, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
import datetime
cut = (datetime.date.fromisoformat(d['date']) - datetime.timedelta(days=7)).isoformat()
olds = sorted(k for k in hist if k <= cut)
prev = hist[olds[-1]] if olds else None
for r in d['top']:
    if prev is not None:
        r['prev'] = prev.get(r['name'])  # None = 前回の上位200に無かった
out = {'prevdate': olds[-1] if olds else None, 'date': d['date'], 'method': d['method'], 'weights': d['weights'], 'total': d['total'], 'top': d['top']}
with open(os.path.join(R, 'site/data/rankdata.js'), 'w', encoding='utf-8') as f:
    f.write('// 重要度ランキングの画面用データ(scripts/rank_export.py が inbox/ranking/latest.json から作る。手で直さない)\nconst RANKDATA=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('書き出し', out['date'], len(out['top']), '件')
