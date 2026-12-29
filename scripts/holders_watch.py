#!/usr/bin/env python3
"""大株主の「確認待ち」見張り(2026/12/29追加)

毎週の開示ウォッチ(sec_watch.py)の最後に動く。新しい定期タスクは作らない。
米国の会社の 委任状(DEF 14A)・年次報告書(10-K/20-F)・大量保有報告書(SC 13G/13D 系)の
新着を見つけて、site/data/holdpend.js(HOLDPEND)に「確認待ち」として足す(足すだけ・消さない)。
ここに出るだけでは数字は表に入れない。提出書類を開いて株主の表を確かめてから、
index.html の EDGE_NOTES / HOLDNEW に足し、確かめたら該当行の status を '確認済み' にする
(行は消さない)。日本の会社の有価証券報告書は ir_watch.py(TDnet)が見ているので対象外。
"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jst
import sec_watch as S

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'site', 'data', 'holdpend.js')
HF = {'DEF 14A': '委任状説明書(5%以上・役員の株主の表)', '10-K': '年次報告書(10-K)', '10-K/A': '年次報告書(訂正)',
      '20-F': '年次報告書(20-F)', 'SC 13G': '大量保有報告書(13G)', 'SC 13G/A': '大量保有報告書(13G訂正)',
      'SC 13D': '大量保有報告書(13D)', 'SC 13D/A': '大量保有報告書(13D訂正)'}

def draft_of(url, U):
    """委任状から「5%以上の株主」の表の周りの文字を切り出す(下書き・未確認。本体の表には入れない)"""
    try:
        t = S.text_of(S.get(url, U))
    except Exception as e:
        return ''
    t = re.sub(r'\s+', ' ', t)
    best = ''
    for m in re.finditer(r'(more than 5%|5% or more|greater than 5%|beneficial owner[s]? of more than|Principal Stockholders|Security Ownership of Certain Beneficial Owners)', t, re.I):
        seg = t[m.start():m.start() + 900]
        if len(re.findall(r'\d{1,3}(?:,\d{3}){2,}', seg)) >= 2:
            best = seg; break
    return best

def load():
    if not os.path.exists(OUT): return []
    t = open(OUT, encoding='utf-8').read()
    m = re.search(r'HOLDPEND=(\[.*\]);', t, re.S)
    return json.loads(m.group(1)) if m else []

def main(U=None, days=21):
    U = U or S.ua()
    rows = load(); seen = {r['url'] for r in rows}
    since = (jst.today() - datetime.timedelta(days=days)).isoformat()
    new = []
    for cik, key, name in S.COMPANIES:
        try:
            d = json.loads(S.get(f'https://data.sec.gov/submissions/CIK{int(cik):010d}.json', U))
        except Exception as e:
            print('株主の見張り: 読めませんでした', name, e); continue
        r = d['filings']['recent']
        for i in range(len(r['accessionNumber'])):
            form, date = r['form'][i], r['filingDate'][i]
            if form not in HF and form not in ('SCHEDULE 13G', 'SCHEDULE 13G/A', 'SCHEDULE 13D', 'SCHEDULE 13D/A'): continue
            if date < since: continue
            acc = r['accessionNumber'][i]
            url = f'https://www.sec.gov/Archives/edgar/data/{int(cik)}/{acc.replace("-", "")}/' + r['primaryDocument'][i]
            if url in seen: continue
            seen.add(url)
            row = {'co': name, 'key': key, 'form': form, 'd': date, 'what': HF.get(form, '大量保有報告書'), 'url': url, 'status': '確認待ち'}
            if form == 'DEF 14A':
                dr = draft_of(url, U)
                if dr:
                    row['draft'] = dr  # 下書き(未確認)。本体の表・図には入れない
            new.append(row)
    rows = new + rows
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* 大株主の確認待ち(scripts/holders_watch.py が足す。消さない・手で直さない。確かめたら status を 確認済み に) */\nconst HOLDPEND=' + json.dumps(rows, ensure_ascii=False, indent=0) + ';\n')
    print(f'株主の確認待ち: 新着{len(new)}件(合計{len(rows)}件)')

if __name__ == '__main__':
    main()
