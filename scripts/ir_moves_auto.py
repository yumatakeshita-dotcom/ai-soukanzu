#!/usr/bin/env python3
"""適時開示(TDnet)の役員人事を、相関図にある会社のぶんだけ自動で inbox/moves/日付-ir-auto.json に足す(2026-12-25追加)。

- 対象: inbox/ir/日付.json の cat=役員人事 のうち、すでに inbox/moves/ の出典にあるPDFは除く。
  見る会社は ir_watch.py が jpco.js(相関図の日本の会社)から決めたものだけ。
- PDFの「異動の内容」の表から「氏名 新職 現職」の行を読む。名前が漢字2語・役職が決まった言葉だけで
  1通りに分けられた行だけ足す(推測しない)。「兼」を含む・分け方が2通り以上・名前が読めない行は
  inbox/ir/moves_todo-日付.md に残して、手で本文を確かめてから足す。
- 足すだけ。既存のファイルは書き換えない。何度動かしても同じ(同じPDFは2回足さない)。
使い方: python3 scripts/ir_moves_auto.py [--date YYYY-MM-DD]  (省略時は inbox/ir/ の最新)
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ATOMS = ['代表取締役', '代表執行役', '取締役', '執行役員', '執行役', '副会長', '副社長', '特別顧問', '相談役', '顧問',
         '会長', '社長', '専務', '常務', '上席', '兼']
BASE = {'代表取締役', '取締役', '代表執行役', '執行役'}
TITLE = {'会長', '副会長', '社長', '副社長', '専務', '常務', '上席', '特別顧問', '相談役', '顧問'}
EXEC = {'執行役員'}


def nf(s):
    return unicodedata.normalize('NFKC', s)


def tokenize(s):
    s = re.sub(r'\s+', '', s)
    out = []
    while s:
        for a in ATOMS:
            if s.startswith(a):
                out.append(a); s = s[len(a):]; break
        else:
            return None
    return out


def is_phrase(tk):
    i = 0
    if i < len(tk) and tk[i] in BASE: i += 1
    if i < len(tk) and tk[i] in TITLE: i += 1
    if i < len(tk) and tk[i] in EXEC: i += 1
    return i == len(tk) and len(tk) > 0


def split_roles(tail):
    tk = tokenize(tail)
    if not tk or '兼' in tk:
        return None
    ok = [(tk[:i], tk[i:]) for i in range(1, len(tk)) if is_phrase(tk[:i]) and is_phrase(tk[i:])]
    if len(ok) != 1:
        return None
    return ''.join(ok[0][0]), ''.join(ok[0][1])  # 新, 現


def pdf_text(url):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'x.pdf')
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        open(p, 'wb').write(urllib.request.urlopen(req, timeout=40).read())
        return subprocess.run(['pdftotext', '-layout', p, '-'], capture_output=True, text=True).stdout


ROLE_RE = '(?:' + '|'.join(ATOMS) + r')(?:\s*(?:' + '|'.join(ATOMS) + r'))*'
ROW = re.compile(r'^\s*(?:[ぁ-ゟ]+\s+[ぁ-ゟ]+\s+)?([一-龥々]{1,3})\s+([一-龥々]{1,3})\s+(' + ROLE_RE + r')\s*$')


def parse_rows(text):
    t = nf(text)
    i = t.find('異動の内容')
    if i < 0:
        return []
    sec = t[i:]
    m = re.search(r'※|３[．.]|3[．.]|以\s*上', sec)
    sec = sec[:m.start()] if m else sec[:600]
    out = []
    for line in sec.split('\n')[1:]:
        if not any(x in line for x in ATOMS) or line.strip().startswith('氏名'):
            continue
        m = ROW.match(line)
        out.append((m.group(1) + ' ' + m.group(2), m.group(3)) if m else ('?', line.strip()))
    return out


HK_NAME = re.compile(r'\b(?:Mr|Ms|Mrs|Dr|Prof)\.?\s+([A-Z][A-Za-z\-\']+(?:\s+[A-Z][A-Za-z\-\']+){1,3})')
HK_VERB = [('resign', re.compile(r'\b(resign(?:s|ed|ation)?|retire[sd]?|retirement|step down)\b', re.I)),
           ('appoint', re.compile(r'\b(appoint(?:s|ed|ment)?|re-?designat\w*|elect(?:ed)?)\b', re.I))]


def parse_hk(text):
    """HKEXの役員人事: 名前が1人だけ・動きが辞任か就任の1種類だけのときだけ読む。それ以外は None(手で確認)"""
    t = nf(text)
    body = t.split('By Order of the Board')[0]
    body = re.split(r'\(Stock Code', body, 1)[-1]
    names = {re.sub(r'\s+', ' ', n) for n in HK_NAME.findall(body)}
    # 名前の一部だけの重なり(Mr. Lok Kam と Mr. Lok)は同一人物として束ねない=2人以上とみなす
    if len(names) != 1:
        return None
    kinds = [k for k, rx in HK_VERB if rx.search(body)]
    if len(kinds) != 1:
        return None
    m = re.search(r'(?:as|of)\s+(?:an?\s+|the\s+)?((?:Independent\s+)?(?:Non-executive\s+|Executive\s+)?(?:Chairman|Chief [A-Z][a-z]+ Officer|Director|President|Vice[- ]Chairman|CEO|CFO))', body)
    if not m:
        return None
    role = re.sub(r'\s+', ' ', m.group(1)).strip()
    name = names.pop()
    if kinds[0] == 'resign':
        return {'name': name, 'from': '%s(' + role + ')', 'to': '退任・引退', 'role': role + '(退任)'}
    return {'name': name, 'from': '', 'to': '%s(' + role + ')', 'role': role + '(就任)'}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--date')
    a = ap.parse_args()
    files = sorted(f for f in glob.glob(os.path.join(ROOT, 'inbox/ir/20??-??-??.json')))
    f = os.path.join(ROOT, 'inbox/ir/%s.json' % a.date) if a.date else files[-1]
    day = os.path.basename(f)[:-5]
    if not os.path.exists(f):
        print('今日の開示記録なし:', f); return
    allitems = [i for i in json.load(open(f, encoding='utf-8')).get('items', []) if i.get('cat') == '役員人事']
    items = [i for i in allitems if i.get('market', '').startswith('TDnet')]
    hk = [i for i in allitems if i.get('market', '').startswith('HKEX')]
    used, have = set(), []
    for g in glob.glob(os.path.join(ROOT, 'inbox/moves/*.json')):
        try:
            for it in json.load(open(g, encoding='utf-8')).get('items', []):
                for s in it.get('src', []):
                    used.add(s[1])
                have.append((re.sub(r'\s+', '', nf(it.get('name_ja') or '')).lower(), re.sub(r'\s+', '', nf(it.get('name_en') or '')).lower(),
                             nf(json.dumps([it.get('from'), it.get('to'), it.get('role')], ensure_ascii=False))))
        except Exception:
            pass

    def dup(name, co):
        # 同じ人・同じ会社が、日本の人事係など別の出典で既に入っていれば足さない
        n = re.sub(r'\s+', '', nf(name)).lower()
        short = re.sub(r'(株式会社|ホールディングス|ＨＤ|HD)', '', nf(co))
        return any(n and n in (a, b) and short and short in blob for a, b, blob in have)
    new, todo = [], []
    for it in items:
        if it['url'] in used:
            continue
        try:
            rows = parse_rows(pdf_text(it['url']))
        except Exception as e:
            todo.append('- %s(%s): PDFを開けず %s %s' % (it['co'], it['title'], e, it['url'])); continue
        if not rows:
            todo.append('- %s(%s): 異動の表を読めず(手で確認) %s' % (it['co'], it['title'], it['url'])); continue
        for name, tail in rows:
            r = split_roles(tail) if name != '?' else None
            if not r:
                todo.append('- %s: %s の役職「%s」は1通りに分けられず(手で確認) %s' % (it['co'], name, tail, it['url'])); continue
            new_r, old_r = r
            if new_r == old_r or dup(name, it['co']):
                continue
            new.append({'name_en': '', 'name_ja': name, 'from': '%s(%s)' % (it['co'], old_r), 'to': '%s(%s)' % (it['co'], new_r),
                        'role': new_r, 'date': it['d'], 'note': '適時開示で確認(表の読み取りは自動・日付は異動の発効日と別)',
                        'src': [['適時開示(%s %s)' % (it['co'], it['d']), it['url']]], 'confidence': '開示'})
    for it in hk:
        if it['url'] in used:
            continue
        try:
            r = parse_hk(pdf_text(it['url']))
        except Exception as e:
            todo.append('- %s(HKEX・%s): PDFを開けず %s' % (it['co'], it['title'][:50], it['url'])); continue
        if not r or dup(r['name'], it['co']):
            if not r:
                todo.append('- %s(HKEX・%s): 1人・1通りに読めず(手で確認) %s' % (it['co'], it['title'][:50], it['url']))
            continue
        new.append({'name_en': r['name'], 'name_ja': '', 'from': r['from'].replace('%s', it['co']), 'to': r['to'].replace('%s', it['co']), 'role': r['role'],
                    'date': it['d'], 'note': 'HKEX開示で確認(1人だけの発表を自動で読み取り)',
                    'src': [['HKEX開示(%s %s)' % (it['co'], it['d']), it['url']]], 'confidence': '開示'})
    if new:
        out = os.path.join(ROOT, 'inbox/moves/%s-ir-auto.json' % day)
        n = 2
        while os.path.exists(out):
            out = os.path.join(ROOT, 'inbox/moves/%s-ir-auto-%d.json' % (day, n)); n += 1
        json.dump({'date': day, 'kind': 'moves', 'items': new, 'notes': 'ir_moves_auto.py: 適時開示の役員人事(相関図にある会社)'},
                  open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('足した:', len(new), out)
    if todo:
        p = os.path.join(ROOT, 'inbox/ir/moves_todo-%s.md' % day)
        open(p, 'a', encoding='utf-8').write('\n'.join(todo) + '\n')
        print('手で確認:', len(todo), p)
    if not new and not todo:
        print('対象なし')


if __name__ == '__main__':
    main()
