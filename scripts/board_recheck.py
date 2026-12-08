#!/usr/bin/env python3
"""取締役の兼任線の確かめ直し(2026/12/9追加)。読むだけで、サイトは変えない。

index.html の BOARDLINKS(取締役が共通の線)を読み、各社の最近の開示(inbox/ir/ の役員人事、
inbox/disclosures/ の SEC 8-K の項目 5.02「取締役・役員の異動」・5.07「株主総会の結果」)に、
その線の会社が出ていないか調べる。見つかったら「要確認」として一覧にする。
一覧は inbox/board_check/日付.md に足す(前の記録は消さない)。直すのは人が出典を開いて確かめてから
(日本は scripts/board_links.js の EXCLUDE、海外は MANUAL)。

使い方: python3 scripts/board_recheck.py [--days 45]
"""
import json, os, re, sys, glob, datetime, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'site', 'index.html')
OUT = os.path.join(ROOT, 'inbox', 'board_check')
DAYS = int(sys.argv[sys.argv.index('--days') + 1]) if '--days' in sys.argv else 45
TODAY = datetime.date.today()
SINCE = (TODAY - datetime.timedelta(days=DAYS)).isoformat()


def nk(s):
    return re.sub(r'[\s　.・,]', '', unicodedata.normalize('NFKC', str(s or ''))).lower()


def board_links():
    s = open(HTML, encoding='utf8').read()
    a = s.index('/*BOARD_START*/')
    b = s.index('/*BOARD_END*/')
    blk = s[a:b]
    m = re.search(r'const BOARDLINKS=\[(.*?)\n\];', blk, re.S)
    rows = []
    for line in m.group(1).split('\n'):
        mm = re.match(r'\s*\["([^"]+)","([^"]+)","link","取締役が共通\(([^)]*)\)"', line)
        if mm:
            rows.append((mm.group(1), mm.group(2), mm.group(3)))
    # 会社の表示名
    names = {}
    for k, nm in re.findall(r"^\s*'?([A-Za-z0-9_]+)'?:\{name:'([^']+)'", s, re.M):
        names.setdefault(k, nm)
    return rows, names


def jp_code(cid):
    m = re.match(r'jp_(\w{4})$', cid)
    return m.group(1).lower() if m else None


def load_ir():
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'inbox', 'ir', '*.json'))):
        try:
            d = json.load(open(f, encoding='utf8'))
        except Exception:
            continue
        its = d.get('items') if isinstance(d, dict) else d
        if not isinstance(its, list):
            continue
        for x in its:
            if isinstance(x, dict) and x.get('cat') == '役員人事' and str(x.get('d', '')) >= SINCE:
                out.append(x)
    return out


def load_sec():
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'inbox', 'disclosures', '*.json'))):
        try:
            d = json.load(open(f, encoding='utf8'))
        except Exception:
            continue
        if not isinstance(d, list):
            continue
        for x in d:
            if isinstance(x, dict) and str(x.get('d', '')) >= SINCE and any(i in ('5.02', '5.07') for i in x.get('items', [])):
                out.append(x)
    return out


def main():
    rows, names = board_links()
    ir, sec = load_ir(), load_sec()
    hits, seen = [], set()
    for A, B, who in rows:
        persons = [nk(p) for p in who.replace('ほか', '・').split('・') if p and p != '候補']
        for cid in (A, B):
            code = jp_code(cid)
            for x in ir:
                same = code and str(x.get('code', '')).lower().startswith(code)
                if not same:
                    continue
                text = nk(x.get('title', '') + x.get('snippet', ''))
                named = [p for p in persons if p and p in text]
                key = (A, B, x.get('url'))
                if key in seen:
                    continue
                seen.add(key)
                hits.append((A, B, who, x.get('d'), x.get('co'), x.get('title'), x.get('url'),
                             '本文に名前あり' if named else '名前は未確認(中身を開いて確かめる)'))
            if not code:
                nm = nk(names.get(cid, ''))
                for x in sec:
                    if nm and nm[:6] and nm[:6] in nk(x.get('co', '')):
                        key = (A, B, x.get('url'))
                        if key in seen:
                            continue
                        seen.add(key)
                        hits.append((A, B, who, x.get('d'), x.get('co'), '8-K ' + ','.join(x.get('items_ja') or x.get('items')), x.get('url'), '5.02=役員の異動 / 5.07=総会の結果'))
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, TODAY.isoformat() + '.md')
    L = [f'# 取締役の兼任線の確かめ直し {TODAY.isoformat()}', '',
         f'対象: 兼任線 {len(rows)} 本 / 見た期間: {SINCE} 以降 / 日本の役員人事の開示 {len(ir)} 件・SEC 8-K(5.02/5.07) {len(sec)} 件', '']
    if not hits:
        L.append('要確認なし(該当する開示は見つかりませんでした)。')
    for h in hits:
        L += [f'- **{h[0]} ⇄ {h[1]}**({h[2]}) {h[3]} {h[4]}: {h[5]} [{h[7]}]', f'  {h[6]}']
    L += ['', '※ 読むだけの記録です。直すときは出典のページを開いて確かめてから、scripts/board_links.js を直して `node scripts/board_links.js --apply`。']
    open(path, 'w', encoding='utf8').write('\n'.join(L) + '\n')
    print(path, '要確認', len(hits), '件')


if __name__ == '__main__':
    main()
