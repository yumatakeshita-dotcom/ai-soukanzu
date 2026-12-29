#!/usr/bin/env python3
"""前の期と今の期の「大株主の状況」を並べる前に、株式分割・併合・単位の違いを先に確かめる道具(2026/12/29追加)

使い方: python3 scripts/yuho_compare.py 前の書類番号 今の書類番号 [会社名]
  例: python3 scripts/yuho_compare.py S100YK9N S100ZGZQ SCREEN
流れ: EDINET の PDF(pypdf で読む)から大株主の表の「株数 割合」の組を取り、割合が近い組どうしで株数の比を出す。
  比が1でなければ、株式分割・併合か、単位(千株/株)の違いの疑いとして、書類本文の「株式分割」「株式併合」の文を出す。
  比が1なら、そのまま並べてよい。結果は inbox/holders/compare-日付.md に足す(足すだけ)。読むだけでサイトは変えない。
"""
import io, os, re, sys, unicodedata, statistics
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jst, holders_check as H
from pypdf import PdfReader
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(doc):
    r = PdfReader(io.BytesIO(H.get('https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % doc, raw=True)))
    pages = [unicodedata.normalize('NFKC', pg.extract_text() or '').replace('\n', ' ') for pg in r.pages]
    head = pages[0][:200]
    tab = next((p for p in pages if '大株主の状況' in p and '所有株式数' in p), '')
    return head, tab, pages

def pairs(tab):
    return [(int(a.replace(',', '')), float(b)) for a, b in re.findall(r'(\d{1,3}(?:,\d{3})*|\d+)\s+(\d{1,2}\.\d{2})(?!\d)', tab)]

def main():
    if len(sys.argv) < 3:
        print(__doc__); return
    a, b = sys.argv[1], sys.argv[2]; name = sys.argv[3] if len(sys.argv) > 3 else ''
    ha, ta, pa = load(a); hb, tb, pb = load(b)
    A, B = pairs(ta)[:10], pairs(tb)[:10]  # 大株主の表は上位10行
    ratios = []
    for sa, pca in A:
        c = [sb for sb, pcb in B if abs(pcb - pca) <= 0.06]
        if len(c) == 1 and sa:
            ratios.append(c[0] / sa)
    out = [f'## {name} {a} → {b}({jst.today().isoformat()})', f'- 前: {ha[:90]}', f'- 今: {hb[:90]}', f'- 割合が近い組: {len(ratios)}組']
    if not ratios:
        out.append('- 判定できません(表が読めない)。手で確かめる'); verdict = 'unknown'
    else:
        med = statistics.median(ratios)
        out.append(f'- 株数の比(今÷前)の中央値: {med:.3f}')
        if 0.97 <= med <= 1.03:
            verdict = 'same'; out.append('- 判定: 株数はほぼ同じ。そのまま並べてよい(割合の小さな差は発行済み株数の数え方による)')
        else:
            verdict = 'split?'
            out.append('- 判定: 株数の比が1ではありません。**株式分割・併合か、単位(千株/株)の違いの疑い。並べる前に、下の文で確かめる**')
            for lab, pages in (('前', pa), ('今', pb)):
                for p in pages:
                    m = re.search(r'株式分割|株式併合|単元株式数の変更', p)
                    if m:
                        out.append(f'  - {lab}の書類の記載: ' + p[max(0, m.start() - 80):m.start() + 220]); break
    os.makedirs(os.path.join(ROOT, 'inbox', 'holders'), exist_ok=True)
    f = os.path.join(ROOT, 'inbox', 'holders', f'compare-{jst.today().isoformat()}.md')
    with open(f, 'a', encoding='utf-8') as fh:
        fh.write('\n'.join(out) + '\n\n')
    print('\n'.join(out)); print('判定:', verdict)

if __name__ == '__main__':
    main()
