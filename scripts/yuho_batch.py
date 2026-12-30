#!/usr/bin/env python3
"""日本の上場会社の大株主の表を、有価証券報告書と最新の半期報告書で並べ、既にある線に半期の数字を足す材料を作る(2026/12/30)。読むだけ。
使い方: python3 scripts/yuho_batch.py 証券コード,証券コード... 出力.json
出力: 会社ごとに verdict(same=株数がほぼ同じ / split?=分割の疑い / unknown)と、same の会社の entries(RECHECK に足す行)。
entries の形: [会社キー, 株主名, DSキー, 日付, 説明]。DS: {キー: [題名, URL, 'f']}。index.html の RECHECK と DS に足す(足すだけ)。"""
import io, json, os, re, sys, unicodedata, statistics, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import holders_check as H
import holders_check2 as C2
from pypdf import PdfReader

def nz(t): return unicodedata.normalize('NFKC', t or '')

def table(doc):
    r = PdfReader(io.BytesIO(H.get('https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % doc, raw=True)))
    head = ''; tab = ''; split = ''
    for i, pg in enumerate(r.pages):
        t = nz(pg.extract_text() or '').replace('\n', ' ')
        if i == 0: head = t[:400]
        if not tab and '大株主の状況' in t and '所有株式数' in t:
            tab = t
        m = re.search(r'株式分割|株式併合', t)
        if m and not split: split = t[max(0, m.start() - 60):m.start() + 160]
        if tab and i > 25 and split: break
    return head, tab, split

def pairs(tab):
    i = tab.find('大株主の状況'); tab = tab[i:]
    unit = 1000 if '千株' in tab[:300] else 1
    return unit, [(m.start(), int(a.replace(',', '')) * unit, float(b)) for m in re.finditer(r'(\d{1,3}(?:,\d{3})+|\d+)\s+(\d{1,2}\.\d{2})(?!\d)', tab) for a, b in [m.groups()]], tab

def clean(n):
    n = nz(n); n = re.sub(r'\(株\)|株式会社|有限会社|\s|　|・', '', n); return n.lower()

def run(code, rows):
    docs = C2.docs(code)
    han = next((d for d in docs if d[1].startswith('半期')), None)
    yuho = next((d for d in docs if d[1].startswith('有価証券') and (not han or d[0] < han[0])), None)
    if not han or not yuho or docs[0][0] != han[0]:
        return {'verdict': 'nodoc', 'docs': docs}
    h1, t1, s1 = table(yuho[0]); h2, t2, s2 = table(han[0])
    if not t1 or not t2: return {'verdict': 'unknown'}
    u1, p1, a1 = pairs(t1); u2, p2, a2 = pairs(t2)
    ratios = []
    for _, s_, pc in p1[:10]:
        c = [s2_ for _, s2_, pc2 in p2[:10] if abs(pc2 - pc) <= 0.06]
        if len(c) == 1 and s_: ratios.append(c[0] / s_)
    if not ratios: return {'verdict': 'unknown'}
    med = statistics.median(ratios)
    fac = 1; splitnote = ''
    if not (0.93 <= med <= 1.07):
        m = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日[^。]{0,30}普通株式1株(?:に)?つき(\d+)株の割合で株式分割', s1 + ' ' + s2) or re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日[^。]{0,30}普通株式1株(?:に)?つき(\d+)株の割合で株式分割', (s1 or '').replace(' ', ''))
        n = int(m.group(4)) if m else 0
        if n and abs(med - n) <= 0.05 * n:
            fac = n; splitnote = '(%s/%s/%sの株式分割で1株が%d株になったため、前の数字を%d倍にして比べました)' % (m.group(1), m.group(2), m.group(3), n, n)
        else:
            return {'verdict': 'split?', 'ratio': round(med, 3), 'split': s1 or s2}
    asof = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日現在', a2); asof = '%s/%s/%s' % (asof.group(1), asof.group(2), asof.group(3)) if asof else ''
    filed = re.search(r'提出日】\s*(\d{4})年(\d{1,2})月(\d{1,2})日', h2); filed = '%s/%s/%s' % filed.groups() if filed else ''
    ents = []
    for holder, raw in rows:
        n = clean(holder)
        if len(n) < 3 or re.search(r'信託|カストディ', n): continue
        i = clean(a2).find(n)
        if i < 0: continue
        # 正規化した位置を元の位置に戻せないので、表を名前ごとに探し直す
        pos = -1
        for m in re.finditer(re.escape(holder[:6]) if holder[:6] in a2 else re.escape(nz(holder)[:6]), a2):
            pos = m.start(); break
        if pos < 0: continue
        nxt = [(sh, pc) for st, sh, pc in p2 if st >= pos][:1]
        if not nxt: continue
        sh, pc = nxt[0]
        old = re.search(r'は\s*(?:株式の)?([\d,]+)(千株|株)', nz(raw))
        oldpc = re.search(r'(\d{1,2}\.\d{2})%', nz(raw))
        if not old or not oldpc: continue
        osh = int(old.group(1).replace(',', '')) * (1000 if old.group(2) == '千株' else 1) * fac
        if osh and not (0.5 < sh / osh < 2): continue
        d = sh - osh
        msg = '株数は同じです' if abs(d) <= max(1000, osh * 0.001) else ('株数は%s株%sています' % (format(abs(d), ','), '増え' if d > 0 else '減っ'))
        disp = ('%s千株' % format(sh // 1000, ',')) if u2 == 1000 else ('%s株' % format(sh, ','))
        ents.append([holder, '%s(%.2f%%)' % (disp, pc), oldpc.group(1), msg + splitnote])
    return {'verdict': 'same', 'ratio': round(med, 3), 'asof': asof, 'filed': filed, 'doc': han[0], 'ents': ents}

if __name__ == '__main__':
    codes = sys.argv[1].split(','); out = sys.argv[3] if len(sys.argv) > 3 else None
    rowsfile = json.load(open(sys.argv[2], encoding='utf-8'))
    res = {}
    for c in codes:
        try: res[c] = run(c, [tuple(x) for x in rowsfile.get(c, [])])
        except Exception as e: res[c] = {'verdict': 'err', 'err': str(e)[:80]}
        print(c, res[c].get('verdict'), len(res[c].get('ents', [])), flush=True)
        if out: json.dump(res, open(out, 'w'), ensure_ascii=False)
