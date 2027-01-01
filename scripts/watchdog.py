#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""毎朝の自動作業が止まっていないかを、リポジトリに残った記録だけから確かめる見張り役(2026/11/20追加)。

使い方:
  python3 scripts/watchdog.py              # 今日(日本時間)と前日を確かめ、inbox/watchdog/日付.md に足す
  python3 scripts/watchdog.py --no-write   # 表示だけ
  python3 scripts/watchdog.py --git-add    # 書いた3つ(記録の.md・site/data/watchstatus.js・site/agents/status.json)を git add まで行う。定期タスクはこれで動かし、git status で漏れが無いか見てから commit・push する
  python3 scripts/watchdog.py --now 2026-11-20T10:30   # 日本時間の時刻を決めて試す
  python3 scripts/watchdog.py --catchup    # (2026/11/23追加)PCの予定作業が止まった日に、クラウドで代わりに拾う

何を見るか(「その時刻に出るはずの記録が、リポジトリにあるか」):
  更新(6:43)  site/index.html の LAST_CHECK が今日の日付か
  調査        inbox/moves・money・vc・deep・world・gemini に、その曜日のファイルがあるか(壊れたJSONも検知)
  調査の新着  main に今日の commit が1件でもあるか(9:13以降)
  Gemini の枠  inbox/gemini/usage.jsonl で、その日の呼び出しが全部 429(枠切れ)なら「注意」
  宿題リスト  inbox/queue.json の先頭が何日も動いていないか
  月曜だけ    先週のGemini使用回数・やり直し・宿題リストの消化(scripts/gemini_usage_summary.py。回数中心、金額は「仮定」)
見られないもの: 共有リンクのアーティファクト(9:41の公開)と Cloudflare は、リポジトリに記録が残らない。
  定期タスク側(scripts/watchdog.py の外)で、公開ページの LAST_CHECK を読んで比べる。

判定: 問題 = 記録が無い・壊れている / 注意 = 動いたが気になる(枠切れなど) / 時刻前 = まだ確かめない。
終了コード: 問題があれば 1、なければ 0。記録は足すだけ(同じ日に2回なら -2 を付ける)。
"""
import argparse, datetime, glob, json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JST = datetime.timezone(datetime.timedelta(hours=9))
GRACE_MIN = 90  # 予定の時刻から、この分数たってから確かめる

# (名前, 予定の時刻(時,分), 曜日(月=0。None=毎日), フォルダ, ファイル名の目印[, 見はじめる日])
SCHEDULE = [
    ('引き抜き調査(moves)', (7, 26), None, 'inbox/moves', ''),
    ('お金の流れ調査(money)', (7, 52), (0, 1, 3, 4), 'inbox/money', ''),
    ('LP・VC調査(vc)', (7, 48), (1, 4), 'inbox/vc', ''),
    ('世界企業調査(world)', (7, 30), (2,), 'inbox/world', ''),
    ('深堀り調査(deep)', (7, 41), (1, 4), 'inbox/deep', ''),
    ('薄いところ調査(moves _thin)', (7, 38), (5,), 'inbox/moves', '_thin'),
    ('YouTube確認(youtube)', (7, 26), None, 'inbox/youtube', ''),
    ('ポッドキャスト確認(podcasts)', (7, 26), None, 'inbox/podcasts', ''),
    ('Gemini調査(gemini)', (8, 23), None, 'inbox/gemini', ''),
    # 2026/11/21追加: 新しい6係(0件でもファイルを作る決まり)。ファイル名の目印で、ほかの係のファイルと区別する
    ('採用・求人係(hiring)', (8, 5), (1, 4), 'inbox/moves', '-hiring', '2026-11-22'),
    ('日本の提携係(jp)', (8, 11), (0, 2, 4), 'inbox/money', '-jp.json', '2026-11-22'),
    ('日本の人事係(jp-hr)', (8, 14), (0, 2, 4), 'inbox/moves', '-jp-hr', '2026-11-22'),
    ('日本の資金調達係(jp-fund)', (8, 17), (0, 2, 4), 'inbox/money', '-jp-fund', '2026-11-22'),
    ('データセンター・電力係(dc)', (8, 20), (2, 5), 'inbox/money', '-dc', '2026-11-22'),
    ('解説・まとめ係(column)', (20, 0), (6,), 'newsletter/column', '', '2026-11-22'),
    ('開示ウォッチ(disclosures)', (10, 19), (1,), 'inbox/disclosures', ''),
    ('報道だけの数字の確かめ直し(verify)', (10, 23), (6,), 'inbox/verify', ''),
]


def run(cmd):
    return subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True).stdout


def files_for(folder, date, mark):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, folder, f'{date}*'))):
        b = os.path.basename(f)
        if mark and mark not in b:
            continue
        if b.endswith(('_verified.json', '_verified.md', '_process_raw.json')) and folder == 'inbox/gemini':
            continue
        out.append(f)
    return out


def check_json(files):
    """JSONの壊れているファイルの名前を返す"""
    bad = []
    for f in files:
        if f.endswith('.json'):
            try:
                json.load(open(f, encoding='utf-8'))
            except Exception:
                bad.append(os.path.basename(f))
    return bad


def last_check():
    s = open(os.path.join(ROOT, 'site', 'index.html'), encoding='utf-8', errors="ignore").read()
    m = re.search(r"const LAST_CHECK='([0-9-]+)'", s)
    return m.group(1) if m else None


def gemini_quota(date):
    """その日(日本時間)の Gemini 呼び出し(成功, 枠切れ)。記録が無ければ None"""
    p = os.path.join(ROOT, 'inbox', 'gemini', 'usage.jsonl')
    if not os.path.exists(p):
        return None
    ok = quota = 0
    for ln in open(p, encoding='utf-8'):
        try:
            e = json.loads(ln)
        except json.JSONDecodeError:
            continue
        t = str(e.get('at') or e.get('t') or e.get('time') or '')
        try:
            d = datetime.datetime.fromisoformat(t.replace('Z', '+00:00'))
            d = (d if d.tzinfo else d.replace(tzinfo=datetime.timezone.utc)).astimezone(JST).date().isoformat()
        except ValueError:
            d = t[:10]
        if d != date:
            continue
        if e.get('result') == 'ok':
            ok += 1
        elif e.get('result') == '429':
            quota += 1
    return ok, quota


def deepen_history(now):
    """浅いクローンだと git log の数が0件になるので、直近の履歴だけ取り足す(2026/12/23追加。読むだけ・失敗しても続ける)"""
    try:
        since = (now - datetime.timedelta(days=4)).date().isoformat()
        run(['git', 'fetch', '-q', f'--shallow-since={since}', 'origin', 'main'])
    except Exception:
        pass


def websearch_alt(date):
    """Geminiが枠切れの日に、WebSearchで代わりに調べた記録(2026/12/23追加)。
    inbox/gemini/ のその日のファイル(queue_rewritten など)か、inbox/money・moves のその日のファイルに WebSearch の印があれば、その名前を返す"""
    hits = []
    for f in glob.glob(os.path.join(ROOT, 'inbox', 'gemini', f'*{date}*')):
        if not os.path.basename(f).endswith(('_verified.json', '_verified.md', '_process_raw.json')):
            hits.append(os.path.relpath(f, ROOT))
    for sub in ('money', 'moves'):
        for f in glob.glob(os.path.join(ROOT, 'inbox', sub, f'{date}*')):
            try:
                if re.search(r'web[ _-]?search', open(f, encoding='utf-8', errors='ignore').read(), re.I):
                    hits.append(os.path.relpath(f, ROOT))
            except OSError:
                pass
    return hits


def live_last_check():
    """公開ページ(kigyo-relmap)の LAST_CHECK。取れなければ None(2026/12/23追加。読むだけ)"""
    try:
        html = subprocess.run(['curl', '-s', '--max-time', '40', 'https://kigyo-relmap.yuma-takeshita.workers.dev/'],
                              capture_output=True, timeout=60).stdout
        m = re.search(rb"const LAST_CHECK='([0-9-]+)'", html)
        return m.group(1).decode() if m else None
    except Exception:
        return None


def evaluate(now):
    rows = []  # (判定, 項目, ひとこと)
    deepen_history(now)
    for back in (1, 0):
        day = (now - datetime.timedelta(days=back)).date()
        d = day.isoformat()
        tag = '今日' if back == 0 else '前日'

        def due(hm):
            t = datetime.datetime.combine(day, datetime.time(*hm), tzinfo=JST) + datetime.timedelta(minutes=GRACE_MIN)
            return now >= t
        # 更新(6:43)
        if due((6, 43)):
            lc = last_check()
            if back == 0:
                rows.append(('OK' if lc == d else '問題', f'{tag} 毎朝の更新(6:43)',
                             f'LAST_CHECK = {lc}' + ('' if lc == d else f'(今日は {d}。更新が動いていないか、push されていない)')))
        for name, hm, wd, folder, mark, *since in SCHEDULE:
            if since and d < since[0]:
                continue  # 作る前の日は見ない(2026/11/21追加)
            if wd is not None and day.weekday() not in wd:
                continue
            if not due(hm):
                rows.append(('時刻前', f'{tag} {name}', f'{hm[0]}:{hm[1]:02d}の予定。まだ確かめません'))
                continue
            fs = files_for(folder, d, mark)
            if not fs and folder == 'inbox/gemini':
                # 2026/11/21追加: 朝のGemini調査は、ファイル名の日付がUTCのずれで前日になることがある。
                # その日(日本時間)に Gemini を呼んだ記録(usage.jsonl)があれば、動いたとみなす
                q = gemini_quota(d)
                if q and (q[0] or q[1]):
                    rows.append(('OK', f'{tag} {name}', f'ファイルの日付は前日になっているが、Geminiを呼んだ記録あり(成功 {q[0]}・枠切れ {q[1]})'))
                    continue
            if not fs and folder == 'inbox/gemini':
                alt = websearch_alt(d)
                if alt:
                    rows.append(('OK', f'{tag} {name}', f'Geminiは枠切れ。代わりのWebSearch調査の記録あり({alt[0]}ほか{len(alt)}件)'))
                    continue
            if not fs:
                rows.append(('問題', f'{tag} {name}', f'{folder}/ に {d} のファイルが無い(動かなかったか、push されていない)'))
                continue
            bad = check_json(fs)
            if bad:
                rows.append(('問題', f'{tag} {name}', 'JSONが壊れている: ' + ', '.join(bad)))
            else:
                rows.append(('OK', f'{tag} {name}', f'{len(fs)}ファイル'))
        # Gemini の枠
        q = gemini_quota(d) if due((8, 23)) else None
        if q and q[1] and not q[0] and websearch_alt(d):
            rows.append(('OK', f'{tag} Geminiの無料枠', f'枠切れ {q[1]} 回。代わりのWebSearch調査が動いた'))
        elif q and q[1] and not q[0]:
            rows.append(('注意', f'{tag} Geminiの無料枠', f'成功 0 回・枠切れ {q[1]} 回(今日の調査は後回し。宿題リストは状態を変えず翌朝に回る)'))
        elif q:
            rows.append(('OK', f'{tag} Geminiの無料枠', f'成功 {q[0]} 回・枠切れ {q[1]} 回'))
        # main の動き(9:13の「調査の新着」などが push したか)
        if due((9, 13)):
            n = run(['git', 'log', 'origin/main', f'--since={d}T00:00:00+09:00', f'--until={d}T23:59:59+09:00', '--oneline']).strip()
            c = len(n.splitlines()) if n else 0
            rows.append(('OK' if c else '問題', f'{tag} main への push', f'{c}件' + ('' if c else '(朝の作業が1つも push していない)')))
        if back == 0:
            lv = live_last_check()
            if lv is None:
                rows.append(('注意', '公開ページ', '公開ページの LAST_CHECK を読めなかった(ネットワークの断りか、公開側の不具合)'))
            else:
                rows.append(('OK' if lv == d else '問題', '公開ページ', f'LAST_CHECK = {lv}' + ('' if lv == d else f'(今日は {d}。公開が止まっている可能性)')))
    # 動画・音声: 2日以上続けて見られないチャンネル・番組(2026/12/23追加。inbox/youtube/health.json)
    hp = os.path.join(ROOT, 'inbox', 'youtube', 'health.json')
    if os.path.exists(hp):
        try:
            h = json.load(open(hp, encoding='utf-8'))[-1]
            st = h.get('stuck') or []
            if st:
                rows.append(('注意', '動画・音声 続けて見られない', '、'.join(f"{x['name']}({x['days']}日)" for x in st[:5])))
            else:
                rows.append(('OK', '動画・音声 見られないもの', f"2日続けて見られないものなし(確かめ待ち {h.get('queue_total')}件)"))
        except Exception:
            pass
    # 見張り役自身の抜け(2026/12/28追加): 過去3日のうち、記録の.mdが1つも無い日は注意。
    # 新しい定期タスクは作らず、毎朝動くこの見張り役に足した確認(上限で止まった日の気づき用)
    try:
        miss = []
        for back in (1, 2, 3):
            dd = (now - datetime.timedelta(days=back)).date().isoformat()
            if not glob.glob(os.path.join(ROOT, 'inbox', 'watchdog', dd + '*.md')):
                miss.append(dd)
        if miss:
            rows.append(('注意', '見張り役の記録が無い日', '、'.join(miss) + '(見張り役自身が動かなかった可能性。使用量の上限や push 失敗を疑う)'))
    except Exception:
        pass
    # 宿題リスト
    qp = os.path.join(ROOT, 'inbox', 'queue.json')
    if os.path.exists(qp):
        q = json.load(open(qp, encoding='utf-8'))
        last = max([it.get('last_researched') or '' for it in q['items']] or [''])
        if last:
            age = (now.date() - datetime.date.fromisoformat(last)).days
            rows.append(('注意' if age >= 3 else 'OK', '宿題リスト', f'最後に調べたのは {last}({age}日前)' + ('。無料枠切れか、Geminiの調査が止まっている可能性' if age >= 3 else '')))
        else:
            rows.append(('注意', '宿題リスト', 'まだ1件も調べていない'))
    # 署名待ちの確認(2026/12/24追加): 【最終確認】が7日以上前なら注意
    try:
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import pending_list
        st = pending_list.stale(now.date())
        if st:
            # 2026/12/29: 「動きがない(確認済み)」と「確認していない」を分けて出す
            chk = {n: pending_list._age(c, now.date()) for n, c, m in pending_list.pending()}
            done = [(n, a) for n, d, a in st if chk.get(n, 99) < 3]
            notyet = [(n, a) for n, d, a in st if chk.get(n, 99) >= 3]
            if done:
                rows.append(('OK', '署名待ち(動きなし・確認済み)', '、'.join('%s(動き %s日前・確認 %s日前)' % (n, a, chk[n]) for n, a in done[:4])))
            if notyet:
                rows.append(('注意', '署名待ちが長く動かず、確認もしていない', '、'.join('%s(動き %s日前)' % (n, a) for n, a in notyet[:4]) + '。出典を開いて状況を確かめる'))
        uc = pending_list.unchecked(now.date())
        if uc:
            rows.append(('注意', '署名待ちの確認が止まっている', '、'.join('%s(確認 %s日前)' % (n, a) for n, d, a in uc[:4]) + '。毎日更新で調べて【最終確認】を書き換える'))
    except Exception:
        pass
    return rows


# PC側の予定作業のうち、クラウドから代わりに動かせるもの(2026/11/23追加)
# (名前, フォルダ, 予定の時刻, 動かす道具)。公式RSS・公開ページだけを読む道具なので、クラウドで動く
CATCHUP = [
    ('YouTube確認', 'inbox/youtube', (7, 26), ['scripts/yt_daily.py']),
    ('ポッドキャスト確認', 'inbox/podcasts', (7, 26), ['scripts/pod_daily.py']),
]


def catchup(now):
    """今日のファイルがまだ無いものを、クラウドで動かして拾う。足すだけ。動かした結果の一覧(文)を返す"""
    day = now.date()
    d = day.isoformat()
    notes, ran = [], False
    for name, folder, hm, cmd in CATCHUP:
        t = datetime.datetime.combine(day, datetime.time(*hm), tzinfo=JST) + datetime.timedelta(minutes=GRACE_MIN)
        if now < t:
            continue
        if files_for(folder, d, ''):
            continue
        before = set(files_for(folder, d, ''))
        try:
            r = subprocess.run([sys.executable] + cmd, cwd=ROOT, capture_output=True, text=True, timeout=1500)
            out = (r.stdout.strip().splitlines() or [''])[0][:200]
            err = r.stderr.strip()[-150:]
        except Exception as ex:  # noqa: BLE001
            notes.append(f'{name}: クラウドでの代行に失敗({str(ex)[:100]})')
            continue
        new = [f for f in files_for(folder, d, '') if f not in before and f.endswith('.json')]
        for f in new:  # 「クラウドが代わりに拾った」印を足す
            try:
                j = json.load(open(f, encoding='utf-8'))
                j['filled_by'] = 'cloud-catchup(PCの予定作業が見当たらなかったため、見張り役が代行)'
                json.dump(j, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            except Exception:  # noqa: BLE001
                pass
        ran = True
        notes.append(f'{name}: PC側の記録が無かったのでクラウドで代行 → {out or "出力なし"}' + (f' (エラー: {err})' if r.returncode and err else ''))
    if ran:  # 手がかりのまとめも作り直す(失敗しても続ける)
        try:
            r = subprocess.run([sys.executable, 'scripts/media_digest.py'], cwd=ROOT, capture_output=True, text=True, timeout=300)
            notes.append('手がかりのまとめ(media_digest)も作り直した' if r.returncode == 0 else '手がかりのまとめは失敗')
        except Exception:  # noqa: BLE001
            notes.append('手がかりのまとめは失敗')
    return notes


def stopped_agents(now):
    """一覧の「記録なし」の係を、名前つきで『注意』に足す(2026/11/22追加)。失敗しても見張りは止めない"""
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import agents_status
        names = {a['id']: a['name'] for a in json.load(open(os.path.join(ROOT, 'docs', 'agents.json'), encoding='utf-8'))['agents']}
        return [('注意', f'係: {names.get(k, k)}', '今日の記録なし。' + v['detail']) for k, v in agents_status.evaluate(now).items() if v['state'] == 'ng']
    except Exception:
        return []


def hold_rows():
    """取り込みの「確認待ち」(出典なし・日付なし・日付の書式や未来)の件数を1行にする(2026/12/29追加)。読むだけ。
    inbox/quality/hold-今日.json(merge_inbox.py が書く)を数える。0件ならOK、あれば「注意」で理由の内訳を出す(取り込みは止まらない)"""
    try:
        jst = datetime.timezone(datetime.timedelta(hours=9))
        today = datetime.datetime.now(jst).strftime('%Y-%m-%d')
        jp = os.path.join(ROOT, 'inbox', 'quality', 'hold-%s.json' % today)
        if not os.path.exists(jp):
            return [('OK', '取り込みの確認待ち', '今日は0件(出典・日付がない候補はありません)')]
        rows = json.load(open(jp, encoding='utf-8'))
        nodate = sum(1 for r in rows if '時点(date)が無い' in str(r.get('reason', '')))
        nosrc = sum(1 for r in rows if '出典(src)' in str(r.get('reason', '')))
        other = len(rows) - nodate - nosrc
        return [('注意', '取り込みの確認待ち', '今日は%d件(出典なし%d・日付なし%d・日付の書式か未来%d)。理由は inbox/quality/hold-%s.md。日付か出典を足せば次の回で自動で入ります(取り込みは止まっていません)' % (len(rows), nosrc, nodate, other, today))]
    except Exception as ex:
        return [('OK', '取り込みの確認待ち', '(読めませんでした: %s)' % str(ex)[:60])]


def holdage_rows():
    """大株主の「確かめた日」(出典を開いて確かめた日。表の基準日ではない)が90日より古い会社の数を1行にする(2026/12/30追加)。読むだけ。
    scripts/hold_age.js が各社の一番新しい確かめた日を出す。日付のない会社は別に数える。古い会社があれば「注意」"""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'hold_age.js')], cwd=ROOT, capture_output=True, text=True, timeout=200)
        data = json.loads(r.stdout.strip().splitlines()[-1])
        jst = datetime.timezone(datetime.timedelta(hours=9))
        today = datetime.datetime.now(jst).date()
        old = []; nod = 0
        for key, name, n, last in data:
            if not last:
                nod += 1; continue
            age = (today - datetime.date.fromisoformat(last)).days
            if age > 90:
                old.append((age, name))
        old.sort(reverse=True)
        msg = '全%d社のうち、確かめた日が90日より古い会社は%d社、確かめた日の記載がない会社は%d社' % (len(data), len(old), nod)
        if old:
            msg += '(古い順: ' + '・'.join('%s %d日' % (nm, a) for a, nm in old[:5]) + ')'
        return [('注意' if old else 'OK', '大株主の確かめた日', msg + '。大株主の推移の「確かめた割合」で並べ替えて確認できます')]
    except Exception as ex:
        return [('OK', '大株主の確かめた日', '(読めませんでした: %s)' % str(ex)[:60])]


def gemini_refused_rows():
    """検索つきのGemini呼び出しが3日続けて断られたら「注意」(2026/12/30追加)。読むだけ。履歴は scripts/gemini_history.py の数え方と同じ"""
    try:
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import gemini_history as gh
        g = gh.grounded_429_by_date()
        jst = datetime.timezone(datetime.timedelta(hours=9))
        t = datetime.datetime.now(jst).date()
        days = [(t - datetime.timedelta(days=i)).isoformat() for i in range(1, 4)]
        n = sum(1 for d in days if g.get(d))
        if n == 3:
            return [('注意', 'Geminiの検索つき', '直近3日続けて断られました(無料枠切れ)。ウェブ検索で代わりに調べる日です。上限は上げません')]
        return [('OK', 'Geminiの検索つき', '直近3日のうち断られた日は%d日' % n)]
    except Exception as ex:
        return [('OK', 'Geminiの検索つき', '(読めませんでした: %s)' % str(ex)[:60])]


def publish_rows():
    """共有リンクへの出し忘れの確認(2026/12/29追加)。新しい定期タスクは作らず、見張り役の中で動かす。読むだけ。
    index.html が読み込む data/*.js と index.html が、最後に出した記録(inbox/publish/published.json)と同じかを見る。
    記録に無い(新しいファイル)・中身が違うものがあれば「注意」。出したあとは scripts/publish_record.py --record … か --record-from list.json で記録を足す。"""
    try:
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import publish_record as pr
        miss, diff = pr.check()
        if not miss and not diff:
            try:
                os.remove(os.path.join(ROOT, 'inbox', 'publish', 'pending.txt'))
            except Exception:
                pass
            return [('OK', '共有リンクへの出し忘れ', '本体と読み込むデータは、最後に出した記録と同じです')]
        try:   # 出す対象の全部を inbox/publish/pending.txt に書く(上書き。出し終えて記録が付けば次の回で消える)
            open(os.path.join(ROOT, 'inbox', 'publish', 'pending.txt'), 'w', encoding='utf-8').write('\n'.join(['# 共有リンクに出す対象(見張り役が毎朝書く。出したあと publish_record.py --confirm)'] + ['記録なし: ' + x for x in miss] + ['中身が違う: ' + x for x in diff]) + '\n')
        except Exception:
            pass
        parts = []
        if miss:
            parts.append('記録なし(新しいファイルか未記録)%d件: %s' % (len(miss), '、'.join(miss[:6])))
        if diff:
            parts.append('中身が違う(出し直し)%d件: %s' % (len(diff), '、'.join(diff[:6])))
        return [('注意', '共有リンクへの出し忘れ', ' / '.join(parts) + '。artifact_publish_plan.py で差分を出して公開し、publish_record.py で記録してください')]
    except Exception as ex:
        return [('OK', '共有リンクへの出し忘れ', '(確認できませんでした: %s)' % str(ex)[:60])]


def delist_rows():
    """上場廃止の照合(2026/12/30追加)。日本取引所グループの上場廃止銘柄一覧(公式)と相関図の日本の会社を、会社名と証券コードの両方で照らす。読むだけ。
    新しい該当があれば「注意」(公式の発表を開いて確かめてから ask.js の DELISTED と delist_check.py の KNOWN に足す)。読めないときはOK扱い"""
    try:
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import delist_check as dc
        h = dc.check()
        try:
            u = dc.us_check()
        except Exception:
            u = None
        if u:
            return [('注意', '上場廃止の照合', '米国(SEC): %s。公式の書類を開いて確かめてから印を足してください' % ' / '.join('%s %s %s' % x for x in u[:5]))]
        if not h:
            return [('OK', '上場廃止の照合', '新しい該当はありません(公式の一覧と、会社名・証券コードの両方が合うもの)')]
        return [('注意', '上場廃止の照合', '%d件: %s。公式の発表を開いて確かめてから、印を足してください' % (len(h), ' / '.join('%s %s(%s)' % (x[0], x[1], x[2]) for x in h[:5])))]
    except Exception as ex:
        return [('OK', '上場廃止の照合', '(読めませんでした: %s)' % str(ex)[:60])]


def linkcheck_rows():
    """ニュース元記事リンクの週1確認の結果(2027/1/1追加)。inbox/linkcheck/history.json の最新の週を読むだけ。
    10日以上記録がなければ注意。切れた件数が前の週より2倍以上に増えたときも注意"""
    try:
        import datetime
        hp = os.path.join(ROOT, 'inbox', 'linkcheck', 'history.json')
        h = json.load(open(hp, encoding='utf-8'))
        if not h:
            return [('OK', 'リンク確認(週1)', '(記録はまだありません)')]
        last = h[-1]
        d = datetime.date.fromisoformat(last['date'])
        age = (datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date() - d).days
        msg = '%s: %d件中 切れ %d件' % (last['date'], last['checked'], last['dead'])
        if age > 10:
            return [('注意', 'リンク確認(週1)', '最後の確認が%d日前です(%s)。月曜の回が動いていません' % (age, msg))]
        if len(h) >= 2 and h[-2]['dead'] >= 3 and last['dead'] >= 2 * h[-2]['dead']:
            return [('注意', 'リンク確認(週1)', '%s。前の週(%d件)から倍以上に増えました。inbox/linkcheck/ を見てください' % (msg, h[-2]['dead']))]
        return [('OK', 'リンク確認(週1)', msg)]
    except Exception as ex:
        return [('OK', 'リンク確認(週1)', '(読めませんでした: %s)' % str(ex)[:60])]


def revlines_rows():
    """向きが逆の疑いの線の一覧(site/data/revlines.js)を毎朝作り直し、変わったかを1行にする(2026/12/29追加)。新しい定期タスクは作らない。
    scripts/rev_export.js(自動で作るファイルなので、書き換えてよい。元の相関図のデータは変えない)。変わったら共有リンクにも公開が必要(注意で知らせる)。
    動かせない環境(node・playwright なし)では見ない。"""
    try:
        path = os.path.join(ROOT, 'site', 'data', 'revlines.js')
        before = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'rev_export.js')], cwd=ROOT, capture_output=True, text=True, timeout=240)
        if r.returncode != 0:
            return [('OK', '向きが逆の疑いの線の一覧', '(作り直せませんでした: %s)' % (r.stderr or r.stdout)[-80:].strip())]
        after = open(path, encoding='utf-8').read()
        m = re.search(r'向きが逆の疑いの線: (\d+)', r.stdout)
        n = m.group(1) if m else '?'
        if before == after:
            return [('OK', '向きが逆の疑いの線の一覧', '%s本。前回から変わっていません(revlines.js は最新)' % n)]
        return [('注意', '向きが逆の疑いの線の一覧', '%s本。データが変わったので revlines.js を作り直しました。共有リンクにも data/revlines.js を公開してください(本体の注記が古いままになります)' % n)]
    except Exception as ex:
        return [('OK', '向きが逆の疑いの線の一覧', '(確認できませんでした: %s)' % str(ex)[:60])]


def ask_test_rows():
    """質問欄の自動試験(scripts/ask_test.js)を動かして1行にする(2026/12/29追加)。新しい定期タスクは作らず、見張り役の中で動かす。
    終了コード 0=合格 / 2=期待した言葉のずれだけ(毎朝データが増えて答えが変わっただけのことがある→注意) / 1=今と過去の分け方・出典の決まりごとの違反など(→問題)。
    ローカルのサイトに対して動かすので、AI(Worker)の回数は使わない。動かせない環境(node・playwright なし)では見ない。"""
    try:
        snap = os.path.join(ROOT, 'inbox', 'ask_test', 'latest.json')
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'ask_test.js')], cwd=ROOT, capture_output=True, text=True, timeout=300, env=dict(os.environ, ASK_SNAPSHOT=snap))
    except Exception as ex:
        return [('OK', '質問欄の自動試験', '(この環境では動かせないため見ていません: %s)' % str(ex)[:60])]
    out = r.stdout or ''
    if 'Cannot find module' in (r.stderr or '') or (r.returncode not in (0, 1, 2)):
        return [('OK', '質問欄の自動試験', '(この環境では動かせないため見ていません)')]
    last = [l for l in out.strip().split('\n') if l.startswith('質問欄の試験')]
    ng = [l.strip() for l in out.split('\n') if l.startswith('NG ') or l.startswith('      ')][:6]
    nd = [l for l in out.split('\n') if l.startswith('時点の記載なしの行')]
    nd_txt = (' / ' + nd[-1]) if nd else ''
    if nd:  # 前回との差も出す(増えたら知らせるだけ。2026/12/29追加)
        try:
            sj2 = json.load(open(snap, encoding='utf-8'))
            if sj2.get('prev_nodate_sum') is not None:
                nd_txt += '(前回 %s行)' % sj2['prev_nodate_sum']
        except Exception:
            pass
    if r.returncode == 0:
        return [('OK', '質問欄の自動試験', (last[-1] if last else '合格') + nd_txt)]
    diff = ''
    try:  # 前回の記録と比べて、新しくずれた質問と、前回から続くものを分ける(2026/12/29追加)
        sj = json.load(open(snap, encoding='utf-8'))
        new = [q for q in sj.get('failed', []) if q not in sj.get('prev_failed', [])]
        old = [q for q in sj.get('failed', []) if q in sj.get('prev_failed', [])]
        diff = '【新しく: %s】【前回から続く: %s】 ' % (('、'.join(new[:4]) or 'なし'), ('、'.join(old[:4]) or 'なし'))
    except Exception:
        pass
    if r.returncode == 2:
        return [('注意', '質問欄の自動試験(期待した言葉のずれ)', diff + ' / '.join(ng)[:300] + '。毎朝データが増えて答えが変わっただけかもしれません。今と過去・出典の決まりごとは合格。scripts/ask_test.js の cases を見直す')]
    return [('問題', '質問欄の自動試験', diff + ' / '.join(ng)[:300] + '。質問欄の答えが崩れています(今と過去の分け方・出典の決まりごとの違反、または別人の取り違え)')]


def to_md(now, rows):
    prob = [r for r in rows if r[0] == '問題']
    warn = [r for r in rows if r[0] == '注意']
    L = [f'# 見張り役の記録 {now:%Y-%m-%d %H:%M}(日本時間)', '',
         f'**結果: ' + ('問題あり' if prob else ('注意あり' if warn else 'すべて順調')) + f'**(問題 {len(prob)} / 注意 {len(warn)} / OK {sum(r[0]=="OK" for r in rows)})', '',
         '| 判定 | 項目 | ひとこと |', '|---|---|---|']
    # 全体停止の1行(2026/12/27追加。足すだけ・表の行は消さない): 問題が8件以上で、毎朝の更新も止まっているとき
    try:
        import re, datetime as _dt
        m = next((re.search(r'LAST_CHECK = (\d{4}-\d{2}-\d{2})', r[2]) for r in prob if r[1].endswith('毎朝の更新(6:43)') and 'LAST_CHECK' in r[2]), None)
        if m and len(prob) >= 8:
            d = (now.date() - _dt.date.fromisoformat(m.group(1))).days
            L.insert(4, f'**全体停止の疑い: 毎朝の更新が {d} 日止まっています**(問題 {len(prob)} 件の多くは同じ原因。まず再開を待つ)。'); L.insert(5, '')
    except Exception:
        pass
    for r in sorted(rows, key=lambda r: ['問題', '注意', 'OK', '時刻前'].index(r[0])):
        L.append(f'| {r[0]} | {r[1]} | {r[2]} |')
    if now.weekday() == 0:  # 月曜は、先週のGemini使用回数・やり直し・宿題リストの消化を付ける(2026/11/20追加)
        try:
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import gemini_usage_summary
            L += ['', gemini_usage_summary.summary(now.date()).rstrip()]
        except Exception as ex:
            L += ['', f'(Geminiの使用まとめを作れませんでした: {str(ex)[:100]})']
    L += ['', '※ 共有リンクのアーティファクト(9:41の公開)と Cloudflare は、リポジトリに記録が残らないため、この表では見ていません。']
    return '\n'.join(L) + '\n'


def status_js(now, rows):
    """ホームの画面に色で出す用の短い記録(site/data/watchstatus.js)。毎回、最新の1件で置き換える(履歴は inbox/watchdog/ の .md)。2026/11/23追加"""
    prob = [r for r in rows if r[0] == '問題']
    warn = [r for r in rows if r[0] == '注意']
    st = {'t': f'{now:%Y-%m-%d %H:%M}', 'level': 'r' if prob else ('y' if warn else 'g'),
          'p': len(prob), 'w': len(warn), 'ok': sum(r[0] == 'OK' for r in rows),
          'items': [[r[0], r[1], r[2][:120]] for r in prob + warn][:8]}
    # 質問欄の自動試験は、全体の色とは別に、専用の1行(注意=期待した言葉のずれ・問題=決まりごと違反)でも出す(2026/12/29追加)
    ak = next((r for r in rows if r[1].startswith('質問欄の自動試験')), None)
    if ak:
        m = re.search(r'(\d+)問', ak[2])
        st['ask'] = {'s': {'OK': 'g', '注意': 'y', '問題': 'r'}.get(ak[0], 'g'), 'n': int(m.group(1)) if m else 0, 'm': ak[2][:160],
                     'skip': ('見ていません' in ak[2])}
    return '// 見張り役の最新の結果(scripts/watchdog.py が書く。手で直さない)。level: g=順調 y=注意 r=問題\nconst WATCH_STATUS=' + json.dumps(st, ensure_ascii=False) + ';\n'


def rows_from_md(path):
    rows = []
    for ln in open(path, encoding='utf-8'):
        m = re.match(r'\| (問題|注意|OK|時刻前) \| (.+?) \| (.*) \|$', ln.rstrip())
        if m:
            rows.append((m.group(1), m.group(2), m.group(3)))
    return rows


def check_status():
    """site/data/watchstatus.js が、inbox/watchdog/ の一番新しい記録と合っているかを確かめる(npm run check が使う。2026/12/7追加)。合えば0、ずれていれば1"""
    best = None
    for f in glob.glob(os.path.join(ROOT, 'inbox', 'watchdog', '*.md')):
        if not re.match(r'\d{4}-\d\d-\d\d(-\d+)?\.md$', os.path.basename(f)):
            continue
        m = re.search(r'(\d{4}-\d\d-\d\d) (\d\d:\d\d)', open(f, encoding='utf-8').readline())
        if m and (best is None or m.expand(r'\1 \2') > best[0]):
            best = (m.expand(r'\1 \2'), f)
    if not best:
        print('見張りの記録がまだありません'); return 0
    cur = open(os.path.join(ROOT, 'site', 'data', 'watchstatus.js'), encoding='utf-8').read()
    want = status_js(datetime.datetime.fromisoformat(best[0].replace(' ', 'T')), rows_from_md(best[1]))
    if cur == want:
        print('見張りの表示は最新の記録と合っています(' + best[0] + ')'); return 0
    print('site/data/watchstatus.js が最新の記録(' + os.path.relpath(best[1], ROOT) + ')と合っていません')
    print('→ python3 scripts/watchdog.py --status-from-md ' + os.path.relpath(best[1], ROOT) + ' で直せます')
    return 1


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-write', action='store_true')
    ap.add_argument('--status-from-md', help='記録の .md から site/data/watchstatus.js だけ作る(例 inbox/watchdog/2026-11-23.md)')
    ap.add_argument('--catchup', action='store_true', help='YouTube・ポッドキャストの今日の記録が無ければ、クラウドで代わりに動かす')
    ap.add_argument('--git-add', action='store_true', help='書いたファイル(記録の .md・watchstatus.js・status.json)を git add する。見張りの定期タスクはこれを付けて動かす(2026/12/7追加: watchstatus.js を入れ忘れて表示が古くなったため)')
    ap.add_argument('--now', help='日本時間の時刻(例 2026-11-20T10:30)')
    ap.add_argument('--check-status', action='store_true', help='watchstatus.js が最新の記録と合っているか確かめる')
    ap.add_argument('--no-fresh-check', action='store_true', help='手元が最新かの確認を省く(通常は使わない)')
    a = ap.parse_args()
    if a.check_status:
        sys.exit(check_status())
    now = datetime.datetime.fromisoformat(a.now).replace(tzinfo=JST) if a.now else datetime.datetime.now(JST)
    if a.status_from_md:
        md_path = os.path.join(ROOT, a.status_from_md)
        t = datetime.datetime.fromisoformat(re.search(r'(\d{4}-\d\d-\d\d) (\d\d:\d\d)', open(md_path, encoding='utf-8').readline()).expand(r'\1T\2')).replace(tzinfo=JST)
        open(os.path.join(ROOT, 'site', 'data', 'watchstatus.js'), 'w', encoding='utf-8').write(status_js(t, rows_from_md(md_path)))
        print('保存: site/data/watchstatus.js')
        return
    run(['git', 'fetch', '-q', 'origin', 'main'])
    # 2026/12/24追加: 手元が origin/main の最新に追いついていないと「今日の記録が無い」と誤って出る。先に止める(手元の変更は消さない)
    if not a.no_fresh_check and subprocess.run(['git', 'merge-base', '--is-ancestor', 'origin/main', 'HEAD'], cwd=ROOT).returncode != 0:
        print('止まりました: 手元が origin/main の最新と違います。判定せずに終わります。')
        print('先に最新に合わせてください: git fetch origin main && git checkout -B work origin/main(手元の変更は先に退避)')
        sys.exit(2)
    notes = catchup(now) if a.catchup else []
    rows = evaluate(now)
    rows += stopped_agents(now)
    rows += hold_rows()
    rows += holdage_rows()
    rows += revlines_rows()
    rows += delist_rows()
    rows += linkcheck_rows()
    rows += gemini_refused_rows()
    rows += publish_rows()
    rows += ask_test_rows()
    md = to_md(now, rows)
    if notes:
        md += '\n## クラウドでの代行(PCの予定作業が止まっていた分)\n' + '\n'.join('- ' + n for n in notes) + '\n'
    print(md)
    if not a.no_write:
        d = os.path.join(ROOT, 'inbox', 'watchdog')
        os.makedirs(d, exist_ok=True)
        p, i = os.path.join(d, f'{now:%Y-%m-%d}.md'), 2
        while os.path.exists(p):
            p = os.path.join(d, f'{now:%Y-%m-%d}-{i}.md'); i += 1
        open(p, 'w', encoding='utf-8').write(md)
        print('保存:', os.path.relpath(p, ROOT))
        open(os.path.join(ROOT, 'site', 'data', 'watchstatus.js'), 'w', encoding='utf-8').write(status_js(now, rows))
        print('保存: site/data/watchstatus.js')
        saved = [os.path.relpath(p, ROOT), 'site/data/watchstatus.js', 'inbox/ask_test/latest.json']
        try:  # 調査エージェント一覧の「今朝動いたか」の色(2026/11/21追加)。失敗しても見張りは止めない
            import agents_status
            agents_status.write(now)
        except Exception as ex:
            print('係ごとの状態(status.json)を作れませんでした:', str(ex)[:100])
        saved.append('site/agents/status.json')
        print('コミットに入れるファイル(git add する):', ' '.join(saved))
        if a.git_add:
            subprocess.run(['git', 'add', '--'] + [f for f in saved if os.path.exists(os.path.join(ROOT, f))], cwd=ROOT)
    sys.exit(1 if any(r[0] == '問題' for r in rows) else 0)


if __name__ == '__main__':
    main()
