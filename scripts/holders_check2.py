#!/usr/bin/env python3
"""大株主の線のうち、最新の有価証券報告書と合わなかったものを、前の期の有価証券報告書・半期報告書でも照らす道具(2026/12/28追加)。
合うと確かめられた線だけ、どの報告書(種類・期・提出日・基準日)かを付けて site/data/investsrc.js に足す(足すだけ)。
合わないものは直さず inbox/holders/mismatch2.md に「どの報告書にも無い」と残す。線の数字は書き換えない。
使い方: node scripts/holders_dump.js /tmp/holders_after.json
        python3 scripts/holders_check2.py --src /tmp/holders_after.json --skip 0 --max 30 --apply"""
import argparse, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import holders_check as hc
ROOT = hc.ROOT

def docs(code):
    page = hc.get('https://j-lic.com/companies/%s' % code)
    m = re.search(r'submitter=(E\d+)', page)
    if not m: return []
    h = hc.get('https://j-lic.com/edinet_documents?company=%s&menu_item=AnnualReport&submitter=%s' % (code, m.group(1)))
    out = []; seen = set()
    for x in re.finditer(r'href="/edinet_documents/(S100\w{4})">((?:有価証券報告書|半期報告書)－第[^<]*)</a>', h):
        if x.group(1) in seen: continue
        seen.add(x.group(1)); out.append((x.group(1), x.group(2)))
    return out[:4]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default='/tmp/holders_after.json'); ap.add_argument('--skip', type=int, default=0)
    ap.add_argument('--max', type=int, default=30); ap.add_argument('--apply', action='store_true'); ap.add_argument('--only')
    a = ap.parse_args()
    H = json.load(open(a.src, encoding='utf-8'))
    s = open(os.path.join(ROOT, 'site/data/jpco.js'), encoding='utf-8').read()
    n2c = {n: c for c, n in re.findall(r'"key": "jp_(\w+)", "name": "([^"]+)"', s)}
    targets = [t for t in H if t in n2c and (not a.only or t == a.only)][a.skip:a.skip + a.max]
    rows = []; ds = {}; left = {}
    for t in targets:
        code = n2c[t]; todo = [tuple(x) for x in H[t]]
        try:
            for did, title in docs(code):
                if not todo: break
                pdf = hc.get('https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % did, raw=True)
                date = hc.cover_date(pdf); tab = unicodedata.normalize('NFKC', hc.table_text(pdf))
                if not tab: continue
                nt = hc.norm(tab)
                m = re.search(r'(\d{4})年\s*(\d+)月\s*(\d+)日現在', tab); asof = '%s/%s/%s' % m.groups() if m else ''
                kind = '半期報告書' if '半期' in title else '有価証券報告書'
                per = re.search(r'第(\d+)期', title).group(1)
                key = 'yh_%s_%s' % (code, did[-4:].lower()); got = []
                for nm, lab, y in todo:
                    p = round(float(lab.rstrip('%')), 2); pre = hc.norm(nm)[:10]
                    # 名前の頭(口座番号つきの名義は番号まで)が表のどの行にあっても、その行のすぐあとに同じ比率があれば合う(2026/12/28)
                    hit = any(('%.2f' % p).replace('.', '') in nt[mm.start():mm.start() + 450] for mm in re.finditer(re.escape(pre), nt))
                    if hit: got.append((nm, lab, y))
                if got:
                    ds[key] = ['%s %s(第%s期、%s提出、大株主の状況で確認%s)。線の数字は前の期のものと一致' % (t, kind, per, date, '、' + asof + '現在' if asof else ''),
                               'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % did, 'f']
                    for nm, lab, y in got:
                        rows.append([nm, t, [key], lab + ('(%s現在、%s)' % (asof, kind) if asof else ''), '2026/12/28'])
                    todo = [x for x in todo if x not in got]
            if todo: left[t] = todo
            print(t, code, 'ok', len(H[t]) - len(todo), 'left', len(todo), flush=True)
        except Exception as e:
            print(t, 'ERR', e, flush=True)
    if a.apply and rows:
        p = os.path.join(ROOT, 'site/data/investsrc.js'); sj = open(p, encoding='utf-8').read()
        add_ds = ''.join(" %s:%s,\n" % (k, json.dumps(v, ensure_ascii=False)) for k, v in ds.items() if (k + ':') not in sj)
        have = set(re.findall(r"^\s*\[[\"']([^\"']+)[\"'], ?[\"']([^\"']+)[\"']", sj, re.M))
        add_rows = ''.join(" %s,\n" % json.dumps(r, ensure_ascii=False) for r in rows if (r[0], r[1]) not in have)
        sj = sj.replace(' /*MONEY_DS_END*/', add_ds + ' /*MONEY_DS_END*/').replace(' /*MONEY_SRC_END*/', add_rows + ' /*MONEY_SRC_END*/')
        open(p, 'w', encoding='utf-8').write(sj); print('足した 行', add_rows.count('\n'), '出典', add_ds.count('\n'))
    if left:
        os.makedirs(os.path.join(ROOT, 'inbox/holders'), exist_ok=True)
        with open(os.path.join(ROOT, 'inbox/holders/mismatch2.md'), 'a', encoding='utf-8') as f:
            for t, v in left.items():
                f.write('\n## 2026/12/28 %s(最新と前の4件の報告書のどれにも無い)\n' % t)
                for nm, lab, y in v: f.write('- %s %s\n' % (nm, lab))
if __name__ == '__main__': main()
