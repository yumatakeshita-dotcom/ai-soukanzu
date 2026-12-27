#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""決算が出た会社だけを知らせる(2026/12/27追加・読むだけ)

TDnetの直近の一覧から「決算短信」を出した会社のうち、site/data/earnings.js に行がある会社を拾い、
まだ更新していないものだけを inbox/earnings_due/日付.md に書く。earnings.js は書き換えない。
1回に書く件数は --max(初期値10)まで。TDnetの一覧を数ページ読むだけで、有料の道具は使わない。

「更新済み」の見分け方: 会社の出典URLに、今回の開示日以降の日付(disclosure/20261110/ や 140120261110… の形)が
入っていれば、すでに足したものとして飛ばす。2月15日の日本全社の一括更新と重ならない。
一度書いた会社は inbox/earnings_due/seen.txt に足し、同じ開示を2度書かない(足すだけ)。

  python3 scripts/earnings_due.py            # 直近3日
  python3 scripts/earnings_due.py --days 7 --max 20 --dry
"""
import argparse, datetime, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ir_watch as W

ROOT = W.ROOT
OUT = os.path.join(ROOT, 'inbox', 'earnings_due')
SEEN = os.path.join(OUT, 'seen.txt')
TITLE = re.compile(r'決算短信|四半期報告|Summary of (Consolidated )?Financial|Financial Results')


def load_earn():
    s = open(os.path.join(ROOT, 'site', 'data', 'earnings.js'), encoding='utf-8').read()
    i = s.index('const EARN={')
    j = s.index('\n};', i)
    body = s[i:j]
    ents = {}
    for m in re.finditer(r"\n (jp_[0-9A-Z]{4}):\{(.*?)(?=\n (?:jp|us|vc|[a-z]+_[0-9A-Za-z]+):\{|\Z)", body, re.S):
        code = m.group(1)[3:]
        txt = m.group(2)
        urls = re.findall(r"https?://[^'\"\s]+", txt)
        dates = []
        for u in urls:
            for d in re.findall(r'/disclosure/(20\d{6})/', u) + re.findall(r'1[0-9]{2}120(2\d{5})', u) + re.findall(r'(20\d{6})', u):
                dates.append(d if len(d) == 8 else '20' + d)
        ents[code] = {'open': len(re.findall(r"理由は未確認", txt)), 'max_src': max(dates) if dates else '0'}
    return ents


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--days', type=int, default=3)
    ap.add_argument('--max', type=int, default=10)
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    ents = load_earn()
    seen = set(open(SEEN, encoding='utf-8').read().split('\n')) if os.path.exists(SEEN) else set()
    today = datetime.datetime.now(W.JST).date()
    found, skipped_updated, skipped_seen = [], 0, 0
    for k in range(a.days):
        day = today - datetime.timedelta(days=k)
        if day.weekday() >= 5:
            continue
        try:
            rows = W.tdnet_rows(day)
        except Exception as e:
            print('一覧が読めない', day, str(e)[:60]); continue
        for tm, code, name, title, pdf in rows:
            c = W.nfkc(code)[:4] if len(code) >= 4 else code
            if c not in ents or not TITLE.search(title) or re.search(r'訂正|数値データ', title):
                continue
            ymd = day.strftime('%Y%m%d')
            key = f'{c}|{ymd}|{title[:30]}'
            if key in seen:
                skipped_seen += 1; continue
            if ents[c]['max_src'] >= ymd:
                skipped_updated += 1; continue
            found.append((c, name, title, 'https://www.release.tdnet.info/inbs/' + pdf, ymd, ents[c]['open'], key))
    found = found[:a.max]
    print(f'対象 {len(found)}件(更新済みで飛ばした {skipped_updated}、記録済み {skipped_seen})')
    for f in found:
        print(' ', f[0], f[1], f[2][:40], f[4], '未確認行', f[5])
    if a.dry or not found:
        return
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, today.strftime('%Y-%m-%d') + '.md')
    with open(p, 'a', encoding='utf-8') as fh:
        if fh.tell() == 0:
            fh.write(f'# 決算が出た会社(earnings.js を更新する候補) {today}\n\n')
        for c, name, title, url, ymd, n, key in found:
            fh.write(f'- {c} {name} / {title} / 開示日 {ymd} / 未確認の行 {n} / {url}\n')
    with open(SEEN, 'a', encoding='utf-8') as fh:
        for f in found:
            fh.write(f[6] + '\n')
    print('書いた:', p)


if __name__ == '__main__':
    main()
