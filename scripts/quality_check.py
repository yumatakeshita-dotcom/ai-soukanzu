#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""品質チェック係(2026/11/21追加): 取り込み(merge_inbox.py)の前に、まだサイトに入っていない候補を一括で確かめる。

見るもの(まだ finds.js に入っていない項目だけ。inbox/ は読むだけで、書き換えない):
  - 出典切れ: 出典(src)が無い・URLが http で始まらない(この項目は取り込まれない)。--urls を付けると、URLを実際に開いて確かめる(上限あり)
  - 日付のずれ: 日付が書式どおりでない・今日より先・5年より前(さかのぼりの項目を除く)・項目の日付がファイルの日付より先
  - 確かさ(confidence)が決まった言葉でない・無い
  - 出典URLが401/403/429で断られたものは「確認待ち」(リンク切れの「注意」と分ける。sec.gov は環境変数 SEC_UA を使う。2026/12/23)
  - 重複: 別のファイルに同じ内容(種類+名前+最初の出典URL)がある。同じ名前の組で、すでに finds.js にあるもの(別の出典)は「情報」として出す
結果は inbox/quality/日付.md と .json に足す(同じ日は -2)。取り込み(9:13)は止めない・壊さない: これは知らせるだけ。
使い方:
  python3 scripts/quality_check.py            # 確かめて inbox/quality/ に足す
  python3 scripts/quality_check.py --no-write # 表示だけ
  python3 scripts/quality_check.py --urls 30  # 出典URLを最大30件、実際に開く(開けない=クラウドの許可外のこともあるので「注意」)
終了コード: 問題があれば 1。Gemini は使わない。
"""
import argparse, time, datetime, glob, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import merge_inbox as mi  # noqa: E402
import quality_hold as qh  # noqa: E402

JST = datetime.timezone(datetime.timedelta(hours=9))
CONF = {'公式', '開示', '報道', '本人の発言', '推定', ''}  # ''は「無い」として別に数える
KINDS = mi.KINDS


parse_date = qh.parse_date  # 保留の判定(quality_hold.py)と同じ決まり


def pending_items():
    have = mi.load_existing()
    keys = {h['key'] for h in have}
    names = {}
    for h in have:
        names.setdefault(h['key'].rsplit('|', 1)[0], h['key'])
    out, seen_key = [], {}
    for kind in KINDS:
        for f in sorted(glob.glob(os.path.join(ROOT, 'inbox', kind, '*.json'))):
            try:
                d = json.load(open(f, encoding='utf-8'))
            except Exception:
                continue
            for i, it in enumerate(d.get('items') or []):
                if not isinstance(it, dict):
                    continue
                k = mi.key_of(kind, it)
                has_src = bool(mi.src_list(it))
                if has_src and k in keys:
                    continue  # すでにサイトにある
                out.append({'kind': kind, 'file': os.path.relpath(f, ROOT), 'i': i, 'item': it, 'key': k,
                            'file_date': str(d.get('date') or '')[:10],
                            'same_pair_have': names.get(k.rsplit('|', 1)[0])})
    return out


def check(today, url_limit, budget=0):
    rows = []  # (判定, ファイル, 項目, ひとこと)
    P = pending_items()
    keymap = {}
    for p in P:
        keymap.setdefault(p['key'], []).append(p)
    urls_done = 0
    t0 = time.time()
    for p in P:
        it, f = p['item'], p['file']
        title = mi.title_of(p['kind'], it)[:60] or '(題なし)'
        srcs = mi.src_list(it)
        raw = it.get('src')
        if not srcs:
            rows.append(('問題', f, title, '出典(src)が無い、またはURLが http で始まらない(この項目は取り込まれない)' if raw is not None else '出典(src)の項目が無い(取り込まれない)'))
        elif url_limit and urls_done < url_limit and not p['kind'] == 'fun' and not (budget and time.time() - t0 > budget):
            urls_done += 1
            u = srcs[0][1]
            try:
                ua = 'Mozilla/5.0 (quality-check)'
                if 'sec.gov' in u:  # SECは名前とメールの入った User-Agent を求める(値は環境変数。記録には書かない)
                    ua = os.environ.get('SEC_UA', '').strip() or ua
                req = urllib.request.Request(u, headers={'User-Agent': ua})
                urllib.request.urlopen(req, timeout=12).close()
            except Exception as e:
                code = getattr(e, 'code', None)
                if code in (401, 403, 429):  # 相手が自動の取得を断っているだけ。リンク切れとは分ける(2026/12/23)
                    rows.append(('確認待ち', f, title, f'出典URLは自動では開けなかった(HTTP {code})。公式のページのこともある。人が開いて確かめる: {u[:80]}'))
                else:
                    rows.append(('注意', f, title, f'出典URLが開けなかった({str(e)[:50]})。クラウドの許可外のこともある: {u[:80]}'))
        d = parse_date(it.get('date'))
        if it.get('date') in (None, ''):
            rows.append(('注意', f, title, '日付が無い(各項目に "date":"YYYY-MM-DD" を入れる。深堀りは出典にある主な発表日)'))
        elif d is None:
            rows.append(('問題', f, title, f'日付の書式が YYYY-MM-DD でない: {it.get("date")}'))
        else:
            if d > today + datetime.timedelta(days=1) and qh.is_planned(it, today):
                rows.append(('注意', f, title, f'予定の日付(公式・開示つき): {d}。予定として取り込む'))
            elif d > today + datetime.timedelta(days=1):
                rows.append(('問題', f, title, f'日付が先(未来): {d}'))
            elif (today - d).days > 365 * 5 and not it.get('backfill'):
                rows.append(('注意', f, title, f'日付が5年より前: {d}(さかのぼりなら backfill:true を付ける)'))
            fd = parse_date(p['file_date'])
            if fd and d > fd + datetime.timedelta(days=1):
                rows.append(('注意', f, title, f'項目の日付 {d} がファイルの日付 {fd} より先(日付のずれの可能性)'))
        c = it.get('confidence', '')
        if c not in CONF:
            rows.append(('注意', f, title, f'確かさ(confidence)が決まった言葉でない: {c}'))
        elif c == '':
            rows.append(('注意', f, title, '確かさ(confidence)が無い'))
        if p['same_pair_have'] and srcs:
            rows.append(('情報', f, title, 'すでにサイトにある内容(別の出典で入っている)。重複として足されないものも含む'))
    for k, lst in keymap.items():
        files = sorted({x['file'] for x in lst})
        if len(files) > 1 and lst[0]['item'].get('src'):
            seed = [x for x in files if '-seed-' in x]
            rows.append(('情報' if seed else '注意', files[0], mi.title_of(lst[0]['kind'], lst[0]['item'])[:60],
                         f'同じ内容が {len(files)} つのファイルにある' + ('(初回の拾い seed を含む。取り込みで1件にまとまる)' if seed else '(取り込みで1件にまとまる)') + ': ' + ', '.join(os.path.basename(x) for x in files[:3])))
    return len(P), rows


def to_md(now, n, rows):
    prob = [r for r in rows if r[0] == '問題']
    warn = [r for r in rows if r[0] == '注意']
    L = [f'# 品質チェックの記録 {now:%Y-%m-%d %H:%M}(日本時間)', '',
         f'**結果: ' + ('問題あり' if prob else ('注意あり' if warn else 'すべて順調')) + f'**(まだサイトに入っていない候補 {n} 件 / 問題 {len(prob)} / 注意 {len(warn)} / 情報 {sum(r[0]=="情報" for r in rows)} / 確認待ち {sum(r[0]=="確認待ち" for r in rows)})', '',
         '取り込み(9:13)は止めません。この記録は知らせるだけで、inbox/ のファイルは書き換えていません。', '']
    if not rows:
        return '\n'.join(L[:3]) + '\n(指摘なし)\n'
    if rows:
        L += ['| 判定 | ファイル | 項目 | ひとこと |', '|---|---|---|---|']
        for r in sorted(rows, key=lambda r: ['問題', '注意', '確認待ち', '情報'].index(r[0])):
            L.append('| ' + ' | '.join(str(x).replace('|', '/') for x in r) + ' |')
    return '\n'.join(L) + '\n'


def agent_of(path):
    """ファイルの場所から調査の係を決める(例: inbox/money/2026-12-28-depth.json → money/depth)"""
    parts = path.split('/')
    kind = parts[1] if len(parts) > 2 else '?'
    base = os.path.splitext(parts[-1])[0]
    suf = base[11:].lstrip('-') or '本体'
    return f'{kind}/{suf}'


def agent_lines(now, d):
    """係ごとの指摘の内訳(重複=情報の割合つき)を返す。サイトには出さない(2026/12/28追加)"""
    per = {}
    for f in sorted(glob.glob(os.path.join(d, '20??-??-??*.json'))):
        if (now.date() - datetime.date.fromisoformat(os.path.basename(f)[:10])).days > 7:
            continue
        try:
            j = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        for r in j.get('rows', []):
            c = per.setdefault(agent_of(r[1]), {})
            c[r[0]] = c.get(r[0], 0) + 1
    if not per:
        return []
    L = ['', '## 係ごとの内訳(重複の割合)', '', '| 係 | 指摘 計 | 重複(情報) | 重複の割合 | 問題 | 注意 | 確認待ち |', '|---|---|---|---|---|---|---|']
    for k, c in sorted(per.items(), key=lambda x: -sum(x[1].values())):
        t = sum(c.values())
        L.append(f"| {k} | {t} | {c.get('情報', 0)} | {round(100 * c.get('情報', 0) / t)}% | {c.get('問題', 0)} | {c.get('注意', 0)} | {c.get('確認待ち', 0)} |")
    L += ['', '※ 指摘された候補だけの内訳です(指摘なしの候補は数えていません)。']
    return L


def weekly(now, d):
    """この7日間の記録(inbox/quality/日付.json)を数えて weekly-日付.md に足す(読むだけ・上書きしない)"""
    out = os.path.join(d, f'weekly-{now:%Y-%m-%d}.md')
    if os.path.exists(out):
        return
    cnt, days, dups = {}, 0, {}
    for f in sorted(glob.glob(os.path.join(d, '20??-??-??*.json'))):
        day = os.path.basename(f)[:10]
        if (now.date() - datetime.date.fromisoformat(day)).days > 7:
            continue
        try:
            j = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        days += 1
        for r in j.get('rows', []):
            cnt[r[0]] = cnt.get(r[0], 0) + 1
            if r[0] == '情報':
                dups[r[1]] = dups.get(r[1], 0) + 1
    L = [f'# 品質チェックの週のまとめ {now:%Y-%m-%d}', '', f'この7日間の記録 {days} 回分。', '']
    L += [f'- {k}: {v} 件' for k, v in sorted(cnt.items())] or ['- 指摘なし']
    if dups:
        L += ['', '重複(情報)が多かったファイル:'] + [f'- {k}: {v} 件' for k, v in sorted(dups.items(), key=lambda x: -x[1])[:5]]
    # 前の週のまとめとの差(件数)
    prev = sorted(f for f in glob.glob(os.path.join(d, 'weekly-*.md')) if f != out)
    if prev:
        pc = {}
        for line in open(prev[-1], encoding='utf-8'):
            m = re.match(r'- (問題|注意|情報|確認待ち): (\d+) 件', line)
            if m:
                pc[m.group(1)] = int(m.group(2))
        diffs = [f'{k} {cnt.get(k,0)-pc.get(k,0):+d}' for k in ['問題', '注意', '情報', '確認待ち'] if cnt.get(k, 0) != pc.get(k, 0)]
        L += ['', f'前回({os.path.basename(prev[-1])[7:17]})との差: ' + (' / '.join(diffs) or '変わらず')]
    L += agent_lines(now, d)
    open(out, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('保存:', os.path.relpath(out, ROOT))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-write', action='store_true')
    ap.add_argument('--urls', type=int, default=0, help='出典URLを実際に開く件数の上限')
    ap.add_argument('--budget', type=int, default=0, help='URLを開くのに使う秒数の上限(超えたら残りは開かない。9:13に間に合わせる用)')
    ap.add_argument('--weekly', action='store_true', help='週のまとめも作る(月曜は自動)')
    a = ap.parse_args()
    now = datetime.datetime.now(JST)
    n, rows = check(now.date(), a.urls, a.budget)  # 候補が少なければ開く数も自然に少なくなる(上限は最大値)
    md = to_md(now, n, rows)
    print(md)
    if not a.no_write:
        d = os.path.join(ROOT, 'inbox', 'quality')
        os.makedirs(d, exist_ok=True)
        base, i = os.path.join(d, f'{now:%Y-%m-%d}'), 2
        while os.path.exists(base + '.md'):
            base = os.path.join(d, f'{now:%Y-%m-%d}-{i}'); i += 1
        open(base + '.md', 'w', encoding='utf-8').write(md)
        json.dump({'at': now.isoformat(), 'pending': n, 'rows': rows}, open(base + '.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('保存:', os.path.relpath(base + '.md', ROOT))
        if a.weekly or now.weekday() == 0:
            weekly(now, d)
    if not a.no_write:  # 年表と相関図の役職の食い違い(2026/12/24追加。読むだけ。失敗しても止めない)
        try:
            import role_mismatch
            k, pth = role_mismatch.main()
            print(f'年表と相関図の役職の食い違い: {k}件 → {os.path.relpath(pth, ROOT)}')
        except Exception as e:  # noqa: BLE001
            print('役職の食い違いの確認は動かず:', str(e)[:80])
    sys.exit(1 if any(r[0] == '問題' for r in rows) else 0)


if __name__ == '__main__':
    main()
