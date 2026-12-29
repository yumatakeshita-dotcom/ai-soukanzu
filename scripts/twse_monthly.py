#!/usr/bin/env python3
"""台湾の会社の月次売上を、台湾証券取引所のオープンデータから決算欄に足す(2026/12/29追加)。
対象: 図のキー→会社コード(下の TARGETS)。TSMCは tsmc_monthly.py(SECの6-K)が別に足す。
- データ: https://openapi.twse.com.tw/v1/opendata/t187ap05_L(上場会社の最新月の月次売上。備考欄=会社が出す理由)
- 履歴: inbox/disclosures/twse_monthly.json(月ごとに1件・足すだけ)
- site/data/earnings.js の EARN に、会社ごとの「【月次】○年○月の売上」の行を足す(足すだけ・同じ月は足さない・新しい月が上)
理由は会社の備考欄の原文。「-」(空)なら「説明なし」。最新の月しか取れないので、毎週動かして履歴をためる。"""
import json, os, re, urllib.request
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HIST = os.path.join(ROOT, 'inbox/disclosures/twse_monthly.json')
EARN = os.path.join(ROOT, 'site/data/earnings.js')
URL = 'https://openapi.twse.com.tw/v1/opendata/t187ap05_L'
TARGETS = {'foxconn': ('2317', '鴻海'), 'quanta': ('2382', '廣達'), 'mediatek': ('2454', '聯發科'), 'wistron': ('3231', '緯創'),
           'wiwynn': ('6669', '緯穎'), 'ase': ('3711', '日月光投控'), 'deltaelec': ('2308', '台達電'), 'inventec': ('2356', '英業達')}
SRC = ['台湾証券取引所 上場会社の月次売上(オープンデータ。備考欄は会社が提出)', URL, 'f']


GLOSS = {  # 原文の備考の日本語訳(分かるものだけ。意訳しない)
    '產品組合變更': '製品構成の変更',
    '主要因資料中心AI加速器ASIC營收首度大幅放量。': '主にデータセンターのAIアクセラレーター(ASIC)の売上が初めて大きく立ち上がったため',
    '主係客戶需求增加，較去年同期成長。': '顧客の需要が増え、前年の同じ時期より伸びたため',
    '客戶需求增加，較去年同期成長': '顧客の需要が増え、前年の同じ時期より伸びたため',
    '營收持續提升，主要係因市場需求遠超供給，產能持續滿載。': '売上が伸び続けている。主に市場の需要が供給をはるかに上回り、生産能力がフル稼働を続けているため',
    '主要係客戶需求強勁': '主に顧客の需要が強いため',
}


def oku(n):  # 千台湾ドル -> 億台湾ドル
    return f'{round(n / 100000):,}億台湾ドル'


def sgn(x):
    return ('+' if x >= 0 else '-') + f'{abs(x):.1f}%'


def row(h):
    y, m = int(h['ym'][:4]), int(h['ym'][5:])
    note = h.get('note', '')
    why = f"会社の説明(台湾証券取引所の月次売上の備考欄、原文): 「{note}」" + (f"(日本語訳: {GLOSS[note]})" if note in GLOSS else '') if note else '説明なし(台湾証券取引所の月次売上の備考欄は空)'
    ytd = f"1月からの合計は{oku(h['ytd'])}で、前年同期比{sgn(h['ytd_yoy'])}。"
    return (f"  ['【月次】{y}年{m}月の売上','{oku(h['cur'])}','{oku(h['ly'])}','{sgn(h['yoy'])}',"
            f"'{why}。前月比は{sgn(h['mom'])}。{ytd}'],")


def main():
    d = json.loads(urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())
    hist = json.load(open(HIST, encoding='utf-8')) if os.path.exists(HIST) else {}
    by = {r['公司代號']: r for r in d}
    changed = False
    for key, (code, nm) in TARGETS.items():
        r = by.get(code)
        if not r:
            continue
        ym = r['資料年月']
        ym = f"{int(ym[:-2]) + 1911}-{ym[-2:]}"
        note = (r.get('備註') or '').strip()
        note = '' if note in ('-', '') else note
        f = lambda k: float(r[k])
        h = dict(ym=ym, cur=int(f('營業收入-當月營收')), prev=int(f('營業收入-上月營收')), ly=int(f('營業收入-去年當月營收')),
                 mom=f('營業收入-上月比較增減(%)'), yoy=f('營業收入-去年同月增減(%)'), ytd=int(f('累計營業收入-當月累計營收')),
                 ytd_yoy=f('累計營業收入-前期比較增減(%)'), note=note)
        L = hist.setdefault(key, [])
        if any(x['ym'] == ym for x in L):
            continue
        L.append(h); L.sort(key=lambda x: x['ym']); changed = True
        print('足した履歴:', key, ym)
    if changed:
        json.dump(hist, open(HIST, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    s = open(EARN, encoding='utf-8').read()
    for key, (code, nm) in TARGETS.items():
        L = hist.get(key)
        if not L:
            continue
        rows = [row(h) for h in sorted(L, key=lambda x: x['ym'], reverse=True)]
        a = s.find(f"\n {key}:{{p:")
        if a < 0:  # 会社の項目を新しく作る
            e = s.index('\n};', s.index('const EARN={'))
            ent = f"\n {key}:{{p:'月次の売上(台湾証券取引所のオープンデータ。前年の同じ月と比べる。台湾ドル)',rows:[\n" + '\n'.join(rows).rstrip(',') + f"\n ],src:[{json.dumps(SRC, ensure_ascii=False).replace(chr(34), chr(39))}]}},"
            # 直前の項目の末尾にカンマがあるか
            before = s[:e].rstrip()
            if not before.endswith(','):
                before += ','
            s = before + ent.rstrip(',') + s[e:]
            print('項目を作った:', key)
            continue
        b = s.index('\n ],src:[', a)
        seg = s[a:b]
        have = set(re.findall(r"【月次】(\d+年\d+月)の売上", seg))
        new = [r for r, h in zip(rows, sorted(L, key=lambda x: x['ym'], reverse=True)) if f"{int(h['ym'][:4])}年{int(h['ym'][5:])}月" not in have]
        if not new:
            continue
        # 新しい月を、既存の月次の行の先頭(=一番上)に足す
        lines = seg.split('\n')
        k = next((i for i, ln in enumerate(lines) if '【月次】' in ln), 1)  # 四半期の行があれば、その下(最初の月次の行の上)に足す
        out = lines[:k] + [r.rstrip(',') + ',' for r in new] + lines[k:]
        s = s[:a] + '\n'.join(out) + s[b:]
        print('行を足した:', key, len(new))
    open(EARN, 'w', encoding='utf-8').write(s)


if __name__ == '__main__':
    main()
