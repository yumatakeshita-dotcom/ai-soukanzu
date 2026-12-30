#!/usr/bin/env python3
"""大株主の「確かめた日」が90日より古い会社の行の出典を開き直し、数字が株主の名前の近くにまだ載っていれば、
index.html の RECHECK(/*RC_START*/〜/*RC_END*/)に [会社, 株主, 出典キー, 日付] を足す(2026/12/30追加)。足すだけ・元の説明は変えない。
数字が出典から見つからない行は何も足さない(確かめていないものに日付は付けない)。毎週火曜の開示ウォッチ(sec_watch.py)の最後に動く。
使い方: python3 scripts/hold_reopen.py [--apply]   (付けないと一覧だけ)"""
import json, os, re, subprocess, sys, hashlib, unicodedata, datetime, html, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDX = os.path.join(ROOT, 'site', 'index.html')
UA = os.environ.get('SEC_UA', '')
CACHE = tempfile.mkdtemp(prefix='hold_reopen_')


def fetch(u):
    f = os.path.join(CACHE, hashlib.md5(u.encode()).hexdigest())
    if not os.path.exists(f):
        a = ['curl', '-sL', '-m', '60', '-o', f, u]
        if 'sec.gov' in u and UA:
            a[1:1] = ['-A', UA]
        subprocess.run(a, capture_output=True)
    if not os.path.exists(f):
        return ''
    head = open(f, 'rb').read(5)
    if head[:4] == b'%PDF':
        t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True).stdout.decode('utf-8', 'ignore')
        if len(t) < 20000:
            try:
                import logging, pdfplumber
                logging.disable(logging.CRITICAL)
                with pdfplumber.open(f) as pdf:
                    t = ' '.join((p.extract_text() or '') for p in pdf.pages)
            except Exception:
                pass
    else:
        t = html.unescape(re.sub(r'<[^>]+>', ' ', open(f, encoding='utf-8', errors='ignore').read()))
    return unicodedata.normalize('NFKC', re.sub(r'\s+', ' ', t))


def tok(h):
    h = unicodedata.normalize('NFKC', h)
    h = re.sub(r'\(.*?\)|（.*?）', '', h)
    h = re.sub(r'(株式会社|有限会社|公益財団法人|Inc\.?|Corp\.?|LLC|Limited|Ltd\.?|,)', '', h).replace(' ', '').lower()
    return h[:4] if re.search(r'[぀-ヿ一-鿿]', h) else h[:6]


def main():
    apply = '--apply' in sys.argv
    r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'hold_age.js')], cwd=ROOT, capture_output=True, text=True, timeout=250, env=dict(os.environ, HOLD_ROWS='1'))
    rows = json.loads(r.stdout.strip().splitlines()[-1])
    today = datetime.date.today()
    dt = '%d/%d/%d' % (today.year, today.month, today.day)
    add = []
    for x in rows:
        nums = re.findall(r'\d{1,3}(?:,\d{3})+', x['raw'])[:4]
        if not nums:
            continue
        for k, u in x['src']:
            if not u:
                continue
            t = fetch(u)
            if not t or not all(n in t for n in nums):
                continue
            T = tok(x['holder']).replace(' ', '')
            if any(T in t[max(0, m.start() - 700):m.end() + 300].replace(' ', '').lower() for m in re.finditer(re.escape(nums[0]), t)):
                add.append([x['co'], x['holder'], k, dt])
                break
    print('90日より古い行 %d行のうち、開き直して確かめられたもの %d行' % (len(rows), len(add)))
    if apply and add:
        s = open(IDX, encoding='utf-8').read()
        i = s.index('/*RC_START*/'); j = s.index('\n];', s.index('const RECHECK=[', i))
        body = ''.join(",\n ['%s','%s','%s','%s']" % (a, b.replace("'", "\\'"), k, d) for a, b, k, d in add)
        s = s[:j] + body + s[j:]
        open(IDX, 'w', encoding='utf-8').write(s)
        print('index.html の RECHECK に足しました')


if __name__ == '__main__':
    main()
