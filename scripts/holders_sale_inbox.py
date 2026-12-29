#!/usr/bin/env python3
"""書類に「売却」と明記された大株主の動きを、調査の新着に出す(2026/12/29追加)

site/data/holdpend.js の sale がある行(大量保有報告書の本文に売却と書いてあるものだけ)を、
inbox/money/日付-holders.json に足す(足すだけ・同じ書類は二度足さない)。
種類は「売却」(図の線にはならず、調査の新着の一覧にだけ出る)。merge_inbox.py が取り込む。
売却と書いていない13G・5%を下回っただけの動きは入れない(確認待ちのまま)。
"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jst
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    t = open(os.path.join(ROOT, 'site', 'data', 'holdpend.js'), encoding='utf-8').read()
    rows = json.loads(re.search(r'HOLDPEND=(\[.*\]);', t, re.S).group(1))
    done = set()
    for f in glob.glob(os.path.join(ROOT, 'inbox', 'money', '*-holders.json')):
        try:
            for it in json.load(open(f, encoding='utf-8')).get('items', []):
                for s in it.get('src', []): done.add(s[1])
        except Exception:
            pass
    items = []
    for r in rows:
        if not r.get('sale') or r['url'] in done: continue
        m = re.match(r'保有者 (.+?) / 発行会社 (.+?) / ([\d,]+)株 / ([\d.]+)% / 基準日 (\d\d)/(\d\d)/(\d{4})', r.get('draft', ''))
        if not m: continue
        holder, issuer, sh, pc, mo, dy, yr = m.groups()
        issuer = re.sub(r'\s*\(c\)\s*$', '', issuer)
        items.append({'from': holder, 'to': issuer, 'kind': '売却', 'amount': f'売却後 {sh}株({pc}%)',
                      'date': f'{yr}-{mo}-{dy}', 'region': '米国',
                      'note': f'大量保有報告書(SEC)の本文に売却と書いてあるもの。書類の記載: {r["sale"][:200]}',
                      'src': [[f'SEC {r["what"]}({r["d"]}提出)', r['url']]], 'confidence': '開示'})
    if not items:
        print('売却の新着: なし'); return
    p = os.path.join(ROOT, 'inbox', 'money', f'{jst.today().isoformat()}-holders.json')
    cur = {'date': jst.today().isoformat(), 'kind': 'money', 'items': []}
    if os.path.exists(p):
        cur = json.load(open(p, encoding='utf-8'))
    cur['items'] += items
    json.dump(cur, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'売却の新着: {len(items)}件 → {os.path.relpath(p, ROOT)}')

if __name__ == '__main__':
    main()
