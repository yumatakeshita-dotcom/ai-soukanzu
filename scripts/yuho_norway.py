#!/usr/bin/env python3
"""日本の会社の大株主の表(有価証券報告書と最新の半期報告書)から、ノルウェー政府(GOVERNMENT OF NORWAY)の行を拾う(2026/12/30)。読むだけ。
使い方: python3 scripts/yuho_norway.py 証券コード,... 出力.json
出力: {コード: {'yuho':[株数,割合,基準日,書類番号], 'han':[…], 'split':分割の記載}}"""
import io, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import holders_check as H, holders_check2 as C2
from pypdf import PdfReader

def nz(t): return unicodedata.normalize('NFKC', t or '')

def grab(doc):
    r = PdfReader(io.BytesIO(H.get('https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % doc, raw=True)))
    split = ''
    for i, pg in enumerate(r.pages):
        t = nz(pg.extract_text() or '').replace('\n', ' ')
        m = re.search(r'株式分割|株式併合', t)
        if m and not split: split = t[max(0, m.start() - 40):m.start() + 100]
        if '大株主の状況' in t and '所有株式数' in t:
            i0 = t.find('大株主の状況'); tab = t[i0:]
            asof = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日現在', tab); asof = '%s/%s/%s' % asof.groups() if asof else ''
            unit = 1000 if '千株' in tab[:300] else 1
            m = re.search(r'(GOVERNMENT\s+OF\s+NORWAY|ノルウェー政府)', tab, re.I)
            if not m: return None, split
            n = re.search(r'(\d{1,3}(?:,\d{3})+|\d+)\s+(\d{1,2}\.\d{2})(?!\d)', tab[m.end():])
            if not n: return None, split
            return [int(n.group(1).replace(',', '')) * unit, float(n.group(2)), asof, doc], split
    return None, split

if __name__ == '__main__':
    out = {}
    for c in sys.argv[1].split(','):
        try:
            docs = C2.docs(c)
            han = next((d for d in docs if d[1].startswith('半期')), None)
            yuho = next((d for d in docs if d[1].startswith('有価証券') and (not han or d[0] < han[0])), None)
            if not han or not yuho or docs[0][0] != han[0]:
                out[c] = {'nodoc': 1}
            else:
                y, s1 = grab(yuho[0]); h, s2 = grab(han[0])
                out[c] = {'yuho': y, 'han': h, 'split': s1 or s2}
        except Exception as e:
            out[c] = {'err': str(e)[:80]}
        print(c, 'Norway' if out[c].get('han') or out[c].get('yuho') else '-', flush=True)
        json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
