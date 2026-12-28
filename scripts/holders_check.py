#!/usr/bin/env python3
"""大株主の線(株主名・持株比率)を、会社の有価証券報告書(EDINET)の「大株主の状況」と照らす道具(2026/12/28追加)。
流れ: holders_dump.js が出典のない「大株主の線」を書き出す → 会社ごとに j-lic.com の提出書類の一覧から最新の有価証券報告書の
書類番号・提出日をとる → EDINET の PDF を開いて「大株主の状況」の表を読む → 線の株主名と比率が表にあるものだけ「合う」。
読むだけ(出力は /tmp)。合うものを investsrc.js に足すのは --apply。足すだけ(すでにあるキーは飛ばす)。
使い方:
  node scripts/holders_dump.js /tmp/holders.json
  python3 scripts/holders_check.py --max 10 [--apply]   # 先頭から10社
  python3 scripts/holders_check.py --only トヨタ自動車
結果: /tmp/holders_result.json (合う・合わない・読めない)、合わないものは inbox/holders/mismatch.md に足す(消さない)。
"""
import argparse, io, json, os, re, sys, time, unicodedata, urllib.request, logging
logging.getLogger('pypdf').setLevel(logging.ERROR)
from pypdf import PdfReader
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'Mozilla/5.0'}

def get(url, raw=False, tries=3):
    for i in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
            return r if raw else r.decode('utf-8', 'ignore')
        except Exception as e:
            err = e; time.sleep(2 * (i + 1))
    raise err

def latest_yuho(code):
    h = get('https://j-lic.com/companies/%s' % code)
    m = re.search(r'href="/edinet_documents/(S100\w{4})"[^>]*>有価証券報告書－第', h)
    return (m.group(1) if m else None), ''

def cover_date(pdf):
    t = PdfReader(io.BytesIO(pdf)).pages[0].extract_text() or ''
    m = re.search(r'提出日\s*】?\s*(\d{4})年\s*(\d+)月\s*(\d+)日', unicodedata.normalize('NFKC', t))
    return '%s/%02d/%02d' % (m.group(1), int(m.group(2)), int(m.group(3))) if m else ''

def norm(s):
    s = unicodedata.normalize('NFKC', s)
    return re.sub(r'[\s　㈱\(\)（）株式会社・,\.]', '', s)

def table_text(pdf):
    r = PdfReader(io.BytesIO(pdf))
    n = len(r.pages)
    for i in range(n):
        t = r.pages[i].extract_text() or ''
        if '大株主の状況' in t and '所有株式数' in t:
            j = t.index('大株主の状況')
            tt = t[j:]
            if len(tt) < 600 and i + 1 < n:
                tt += (r.pages[i + 1].extract_text() or '')
            k = tt.find('計')
            return tt[:k + 40] if k > 0 else tt[:3500]
    return ''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default='/tmp/holders.json'); ap.add_argument('--max', type=int, default=10)
    ap.add_argument('--only'); ap.add_argument('--skip', type=int, default=0); ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()
    H = json.load(open(a.src, encoding='utf-8'))
    n2c = {}
    s = open(os.path.join(ROOT, 'site/data/jpco.js'), encoding='utf-8').read()
    for key, name in re.findall(r'"key": "jp_(\w+)", "name": "([^"]+)"', s): n2c[name] = key
    targets = [t for t in H if t in n2c and (not a.only or t == a.only)]
    targets = targets[a.skip:a.skip + a.max]
    res = []; rows = []; ds = {}
    for t in targets:
        code = n2c[t]
        try:
            did, date = latest_yuho(code)
            if not did: res.append({'t': t, 'status': '書類番号なし'}); continue
            pdf = get('https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % did, raw=True)
            date = cover_date(pdf); tab = unicodedata.normalize('NFKC', table_text(pdf))
            if not tab: res.append({'t': t, 'status': '表が読めない', 'doc': did}); continue
            nt = norm(tab); pcts = {round(float(x), 2) for x in re.findall(r'\b(\d{1,2}\.\d{2})\b', tab)}
            m = re.search(r'(\d{4})年\s*(\d+)月\s*(\d+)日現在', tab); asof = '%s/%s/%s' % m.groups() if m else ''
            ok = []; ng = []
            for nm, lab, y in H[t]:
                p = round(float(lab.rstrip('%')), 2)
                i0 = nt.find(norm(nm)[:5])
                seg = nt[i0:i0 + 450] if i0 >= 0 else ''  # 名前のすぐあと(同じ行)に比率があること
                if i0 >= 0 and ('%.2f' % p).replace('.', '') in seg:
                    ok.append((nm, lab))
                else: ng.append((nm, lab))
            res.append({'t': t, 'status': 'ok', 'doc': did, 'date': date, 'asof': asof, 'match': len(ok), 'miss': len(ng), 'ng': ng})
            key = 'yh_%s_%s' % (code, did[-4:].lower())
            if ok:
                label = '%s 有価証券報告書(%s提出、大株主の状況で確認%s)' % (t, date, '、' + asof + '現在' if asof else '')
                ds[key] = [label, 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf' % did, 'f']
                for nm, lab in ok: rows.append([nm, t, [key], lab + ('(%s現在)' % asof if asof else ''), '2026/12/28'])
            print(t, code, did, date, 'ok', len(ok), 'miss', len(ng), flush=True)
        except Exception as e:
            res.append({'t': t, 'status': 'エラー: %s' % e}); print(t, 'ERR', e, flush=True)
    json.dump({'res': res, 'rows': rows, 'ds': ds}, open('/tmp/holders_result.json', 'w'), ensure_ascii=False, indent=1)
    if a.apply and rows:
        p = os.path.join(ROOT, 'site/data/investsrc.js'); sj = open(p, encoding='utf-8').read()
        add_ds = ''.join(" %s:%s,\n" % (k, json.dumps(v, ensure_ascii=False).replace('"', "'")) for k, v in ds.items() if (k + ':') not in sj)
        have = set(re.findall(r"^\s*\['([^']+)','([^']+)'", sj, re.M))
        add_rows = ''.join(" %s,\n" % json.dumps(r, ensure_ascii=False).replace('"', "'") for r in rows if (r[0], r[1]) not in have)
        sj = sj.replace(' /*MONEY_DS_END*/', add_ds + ' /*MONEY_DS_END*/').replace(' /*MONEY_SRC_END*/', add_rows + ' /*MONEY_SRC_END*/')
        open(p, 'w', encoding='utf-8').write(sj); print('足した 行', add_rows.count('\n'), '出典', add_ds.count('\n'))
    ng = [r for r in res if r.get('ng')]
    if ng:
        os.makedirs(os.path.join(ROOT, 'inbox/holders'), exist_ok=True)
        with open(os.path.join(ROOT, 'inbox/holders/mismatch.md'), 'a', encoding='utf-8') as f:
            for r in ng:
                f.write('\n## 2026/12/28 %s (%s、%s提出)\n' % (r['t'], r['doc'], r['date']))
                for nm, lab in r['ng']: f.write('- %s %s\n' % (nm, lab))
if __name__ == "__main__":
    main()
