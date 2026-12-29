#!/usr/bin/env python3
"""台湾の月次売上の履歴を site/data/twmhist.js にまとめる(2026/12/29追加。何度動かしても同じ)。
数字は公式のものだけ。TSMC=SECの6-K(inbox/disclosures/tsmc_monthly.json)、
ほか=台湾証券取引所のオープンデータ(inbox/disclosures/twse_monthly.json)の
「当月」「上月」「去年当月」の3つ。取れない月は書かない(画面では空欄)。単位は億台湾ドル。"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ym_add(ym, n):
    y, m = int(ym[:4]), int(ym[5:])
    t = y*12 + m-1 + n
    return f"{t//12}-{t%12+1:02d}"
H = {}
def put(k, ym, v, kind):
    H.setdefault(k, {})
    old = H[k].get(ym)
    if old is None or kind == 'cur':          # 当月の報告を優先
        H[k][ym] = [round(v, 2), kind]
for h in json.load(open(f'{R}/inbox/disclosures/tsmc_monthly.json')):
    put('tsmc', h['ym'], h['cur']/100, 'cur')
    put('tsmc', ym_add(h['ym'], -1), h['prev_month']/100, 'prev')
    put('tsmc', ym_add(h['ym'], -12), h['last_year']/100, 'ly')
for k, L in json.load(open(f'{R}/inbox/disclosures/twse_monthly.json')).items():
    for h in L:
        put(k, h['ym'], h['cur']/1e5, 'cur')
        put(k, ym_add(h['ym'], -1), h['prev']/1e5, 'prev')
        put(k, ym_add(h['ym'], -12), h['ly']/1e5, 'ly')
out = {k: dict(sorted(v.items())) for k, v in sorted(H.items())}
s = ("// 台湾の月次売上の履歴(scripts/twm_hist.py が作る。手で直さない)。単位=億台湾ドル。[金額,種類] 種類: cur=その月の月次報告、prev=翌月の報告の「上月」欄、ly=翌年の報告の「去年同月」欄。取れない月は無い=空欄\n"
     "const TWMHIST=" + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ";\n")
p = f'{R}/site/data/twmhist.js'
if not os.path.exists(p) or open(p).read() != s:
    open(p, 'w').write(s); print('更新:', p)
else:
    print('変更なし')
