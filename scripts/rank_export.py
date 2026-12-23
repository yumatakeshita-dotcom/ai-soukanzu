#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""重要度ランキング(inbox/ranking/latest.json)を、画面用の site/data/rankdata.js に書き出す(2026/12/23追加)。
何度動かしても同じ。importance_rank.py のあとに動かす。足す・上書きするのは rankdata.js だけ。"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(R, 'inbox/ranking/latest.json'), encoding='utf-8'))
out = {'date': d['date'], 'method': d['method'], 'weights': d['weights'], 'total': d['total'], 'top': d['top']}
with open(os.path.join(R, 'site/data/rankdata.js'), 'w', encoding='utf-8') as f:
    f.write('// 重要度ランキングの画面用データ(scripts/rank_export.py が inbox/ranking/latest.json から作る。手で直さない)\nconst RANKDATA=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('書き出し', out['date'], len(out['top']), '件')
