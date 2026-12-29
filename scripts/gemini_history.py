#!/usr/bin/env python3
"""Geminiの調べ方の履歴(目次)を作る。足すだけ・元の記録は書き換えない(2026/11/20)

読むもの: inbox/gemini/ の 日付.json(調査の結果と process=検索の言葉・見たページ)、
          日付_verified.json(確かめの結果)、日付_process_raw.json(試しに残した生の返答)
作るもの: inbox/gemini/README.md(日付ごとの目次) と inbox/gemini/history.html(見やすい版。共有リンクに公開する)
使い方:   python3 scripts/gemini_history.py
"""
import glob, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GDIR = os.path.join(ROOT, 'inbox', 'gemini')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def load(p):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return None


def runs():
    out = []
    for p in sorted(glob.glob(os.path.join(GDIR, '*.json'))):
        b = os.path.basename(p)[:-5]
        if b.endswith('_verified') or b == 'verified':
            continue
        d = load(p)
        if not isinstance(d, dict):
            continue
        if b.endswith('_raw'):  # 試しに残した生の返答 → 同じ形に直す
            if 'candidates' not in d:
                continue
            import gemini_research as gr
            pr = gr.process_info(d)
            txt = gr.resp_text(d)
            items = gr.parse_items(txt)
            pm = os.path.join(GDIR, b[:-4] + '.md')
            topic = ''
            if os.path.exists(pm):
                m = re.search(r'テーマ:\s*(.+)', open(pm, encoding='utf-8').read())
                topic = m.group(1).strip() if m else ''
            out.append({'id': b, 'date': b[:10], 'topic': topic or '(手動の試し)', 'model': '', 'items': items, 'process': pr,
                        'note': '試しに生の返答をそのまま残した記録'})
            continue
        if d.get('kind') != 'gemini':
            continue
        v = load(os.path.join(GDIR, b + '_verified.json')) or {}
        d = dict(d)
        d['id'] = b
        d['verify'] = v.get('results') or []
        out.append(d)
    return out


def esc(s):
    return html.escape(str(s or ''))


def state_of(it, verify):
    for r in verify:
        x = r.get('item') or {}
        if x.get('会社名') == it.get('会社名') and x.get('相手') == it.get('相手') and x.get('日付') == it.get('日付'):
            return r.get('verdict') or r.get('判定') or ''
    return ''


def to_md(rs):
    gp = gap_rows(rs)
    L = ['# Geminiの調べ方の履歴', '',
         'Gemini API で調べたときに、Geminiが**自分で打った検索の言葉**、**見たページ**、**出てきた候補**を日付ごとに並べた目次です。',
         'GeminiアプリやNotebookLMの履歴には出ないため、ここに残しています(`python3 scripts/gemini_history.py` で自動で作り直し)。',
         '見やすい版: inbox/gemini/history.html(共有リンクにも公開)', '']
    if gp:
        L += ['## 調査の記録がない日(最近20日分)', ''] + [f'- {k}: {w}' for k, w in gp[-20:]] + ['']
    for r in sorted(rs, key=lambda x: x['id'], reverse=True):
        p = r.get('process') or {}
        L += [f"## {r['id']}　{r.get('topic','')}", '', f"- モデル: {r.get('model') or '(不明)'}　/　候補 {len(r.get('items') or [])}件" + (f"　/　{r['note']}" if r.get('note') else ''), '']
        if p.get('queries'):
            L += ['**Geminiが打った検索の言葉**', ''] + [f'- {q}' for q in p['queries']] + ['']
        else:
            L += ['**Geminiが打った検索の言葉**: (この回は記録なし)', '']
        srcs = r.get('grounding') or p.get('sources') or []
        if srcs:
            L += ['**見たページ**', ''] + [f'- [{t}]({u})' for t, u in srcs[:20]] + ['']
        if r.get('items'):
            L += ['**出てきた候補**', '']
            for it in r['items']:
                st = state_of(it, r.get('verify') or [])
                L.append(f"- {it.get('会社名','')} → {it.get('関係','')} → {it.get('相手','')}({it.get('日付','')})" + (f"【{st}】" if st else ''))
            L.append('')
        L.append(f"記録ファイル: inbox/gemini/{r['id']}.json" + (f" / {r['id']}.md" if os.path.exists(os.path.join(GDIR, r['id'] + '.md')) else ''))
        L.append('')
    return '\n'.join(L)


CSS = ('''<style>
:root{--bg:#f2f4f6;--surface:#fff;--fg:#161b22;--muted:#5d6875;--line:#d5dbe1;--accent:#4a5dd0;--ok:#1a7f4b;--ng:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#11151a;--surface:#1a2027;--fg:#e8ecf0;--muted:#97a3b0;--line:#2e3741;--accent:#8394f5;--ok:#5fd39a;--ng:#ff8a80;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:"Noto Sans JP",system-ui,sans-serif;line-height:1.6;padding:20px 16px}
.wrap{max-width:900px;margin:0 auto;display:grid;gap:14px}h1{margin:0;font-size:24px}p,.m{color:var(--muted);margin:0;font-size:14px}
details{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px}summary{cursor:pointer;font-weight:700;overflow-wrap:anywhere}
h3{font-size:13px;color:var(--muted);margin:14px 0 4px}ul{margin:0;padding-left:20px}li{overflow-wrap:anywhere;font-size:14px}
a{color:var(--accent)}.q{display:inline-block;background:var(--bg);border:1px solid var(--line);border-radius:999px;padding:2px 10px;margin:2px 4px 2px 0;font-size:13px}
.ok{color:var(--ok);font-weight:700}.ng{color:var(--ng);font-weight:700}
</style>''')


def usage_by_date():
    # usage.jsonl(呼び出しの記録)から、日ごとの結果の数を数える。読むだけ
    import collections
    u = collections.defaultdict(collections.Counter)
    try:
        for l in open(os.path.join(GDIR, 'usage.jsonl'), encoding='utf-8'):
            try:
                d = json.loads(l)
                u[d['at'][:10]][d.get('result', '')] += 1
            except Exception:
                pass
    except Exception:
        pass
    return u


def grounded_429_by_date():
    # 検索つき(grounded)の呼び出しが断られた(429)回数。無料枠切れの目印。読むだけ
    import collections
    g = collections.Counter()
    try:
        for l in open(os.path.join(GDIR, 'usage.jsonl'), encoding='utf-8'):
            try:
                d = json.loads(l)
                if d.get('grounded') and d.get('result') == '429':
                    g[d['at'][:10]] += 1
            except Exception:
                pass
    except Exception:
        pass
    return g


def passed_count(day):
    # その日の inbox/money・moves の「-gemini.json」にある合格件数(ファイルの件数)
    n = 0
    for sub in ('money', 'moves'):
        for f in glob.glob(os.path.join(ROOT, 'inbox', sub, day + '-gemini*.json')):
            try:
                n += len((json.load(open(f, encoding='utf-8')) or {}).get('items') or [])
            except Exception:
                pass
    return n


def daily_html():
    import datetime
    u = usage_by_date()
    g = grounded_429_by_date()
    today = datetime.date.today()
    rows = ''
    for i in range(14):
        k = (today - datetime.timedelta(days=i)).isoformat()
        c = u.get(k) or {}
        if g.get(k):
            st = f'<span class="ng">無料枠切れ(検索つきの呼び出しを{g[k]}回断られた)</span> <span class="m">→ この日はウェブ検索で代わりに調べる日(Geminiは検索の言葉づくりだけ)</span>'
        elif c.get('ok'):
            st = f'<span class="ok">動いた(成功{c["ok"]}回)</span>'
        else:
            st = '<span class="m">記録なし</span>'
        rows += f'<li><b>{k}</b> {st} / 合格 {passed_count(k)}件</li>'
    return '<details open><summary>日ごとの様子(最近14日・今日の合格件数つき)</summary><ul>' + rows + '</ul></details>'


def weekly_refused_html():
    # 週ごと(月曜はじまり・最近8週)の「検索つきを断られた回数」を横棒で。読むだけ
    import datetime, collections
    g = grounded_429_by_date()
    w = collections.Counter()
    for k, n in g.items():
        try:
            d = datetime.date.fromisoformat(k)
        except Exception:
            continue
        w[d - datetime.timedelta(days=d.weekday())] += n
    if not w:
        return ''
    mon = datetime.date.today() - datetime.timedelta(days=datetime.date.today().weekday())
    mx = max(w.values())
    rows = ''
    for i in range(7, -1, -1):
        d = mon - datetime.timedelta(weeks=i)
        n = w.get(d, 0)
        rows += f'<li><b>{d.isoformat()}の週</b> <span style="display:inline-block;height:.8em;width:{int(n*100/mx)}px;background:currentColor;opacity:.5"></span> {n}回</li>'
    return '<details><summary>検索つきを断られた回数(週ごと・最近8週)</summary><ul>' + rows + '</ul></details>'


def active_dates():
    # 検索の言葉の記録はなくても、調査をした記録がある日(Geminiの呼び出し成功、または inbox の各調査のその日のファイル)
    ds = set()
    for k, c in usage_by_date().items():
        if c.get('ok'):
            ds.add(k)
    for sub in ('gemini', 'moves', 'money', 'vc', 'deep', 'world'):
        for f in glob.glob(os.path.join(ROOT, 'inbox', sub, '20??-??-??*')):
            b = os.path.basename(f)
            if sub == 'gemini' and b.endswith(('_verified.json', '_verified.md')) is False and b.startswith('20'):
                ds.add(b[:10])
            elif sub != 'gemini':
                ds.add(b[:10])
    return ds


def gap_rows(rs):
    # 最初の記録の日から今日までで、調査の記録がない日。理由は usage.jsonl で確かめられる分だけ書く
    import datetime
    ds = sorted({r['date'] for r in rs if re.match(r'\d{4}-\d\d-\d\d$', r.get('date') or '')})
    if not ds:
        return []
    d0 = datetime.date.fromisoformat(ds[0])
    d1 = max(datetime.date.today(), datetime.date.fromisoformat(ds[-1]))
    u = usage_by_date()
    G = grounded_429_by_date()
    act = active_dates()
    out = []
    d = d0
    while d <= d1:
        k = d.isoformat()
        if k not in ds:
            c = u.get(k) or {}
            if k in act:
                why = '調査あり(検索の言葉の記録なし)' + (f"・Gemini呼び出し成功{c['ok']}回" if c.get('ok') else '') + (f"・検索つきを{G[k]}回断られた(無料枠切れ)" if G.get(k) else '')
            elif False:
                why = ''
            elif c.get('429'):
                why = f"Gemini側に断られた(429)記録が{c['429']}回"
            elif c:
                why = '呼び出しの記録: ' + '、'.join(f'{a}={b}回' for a, b in c.items())
            else:
                why = '呼び出しの記録なし。理由は記録からは分からない'
            out.append((k, why))
        d += datetime.timedelta(days=1)
    return out


def word_counts(rs, month=None):
    # よく調べられる会社: 検索の言葉の頭の単語と、候補の会社名を数える(month='2026-12' ならその月だけ)
    import collections
    q = collections.Counter()
    c = collections.Counter()
    for r in rs:
        if month and not (r.get('date') or '').startswith(month):
            continue
        for w in (r.get('process') or {}).get('queries') or []:
            t = w.split()
            if t:
                q[t[0]] += 1
        for it in r.get('items') or []:
            if it.get('会社名'):
                c[it['会社名']] += 1
    return q.most_common(15), c.most_common(15)


def streak_banner(rs):
    # 記録のない日が今日まで3日以上続いていたら、ページの先頭で知らせる(見張り役とは別に、このページだけの表示)
    import datetime
    gaps = [k for k, w in gap_rows(rs) if not w.startswith('調査あり')]
    today = datetime.date.today()
    n = 0
    d = today
    while d.isoformat() in gaps:
        n += 1
        d -= datetime.timedelta(days=1)
    if n < 3:
        return ''
    return f'<p class="ng">注意: どの調査の記録もない日が今日まで{n}日続いています。理由は下の「調査がない日」で確かめられる分だけ載せています。</p>'


def month_html(rs):
    months = sorted({(r.get('date') or '')[:7] for r in rs if re.match(r'\d{4}-\d\d', r.get('date') or '')}, reverse=True)
    out = ''
    for m in months:
        q, c = word_counts(rs, m)
        n = sum(1 for r in rs if (r.get('date') or '').startswith(m))
        qh = '、'.join(f'{esc(a)} {b}' for a, b in q[:10]) or 'なし'
        ch = '、'.join(f'{esc(a)} {b}' for a, b in c[:10]) or 'なし'
        out += f'<li><b>{m}</b>({n}回) 検索: {qh}<br>候補: {ch}</li>'
    return '<details><summary>月ごとの偏り(上位10)</summary><ul>' + out + '</ul></details>'


def summary_html(rs):
    gaps = gap_rows(rs)
    q, c = word_counts(rs)
    g = ''.join(f'<li><b>{esc(k)}</b> {esc(w) if w.startswith('調査あり') else '調査の記録なし(' + esc(w) + ')'}</li>' for k, w in gaps[-20:]) or '<li class="m">なし</li>'
    qh = ''.join(f'<li>{esc(a)}:{b}回</li>' for a, b in q) or '<li class="m">なし</li>'
    ch = ''.join(f'<li>{esc(a)}:{b}件</li>' for a, b in c) or '<li class="m">なし</li>'
    return (daily_html() + weekly_refused_html() + '<details><summary>検索の言葉の記録がない日(最近20日分)</summary><ul>' + g + '</ul></details>'
            '<details><summary>よく調べられた会社(検索の言葉の頭の単語・上位15)</summary><ul>' + qh + '</ul></details>'
            '<details><summary>候補によく出た会社(上位15)</summary><ul>' + ch + '</ul></details>' + month_html(rs))


def to_html(rs):
    B = []
    for i, r in enumerate(sorted(rs, key=lambda x: x['id'], reverse=True)):
        p = r.get('process') or {}
        qs = ''.join(f'<span class="q">{esc(q)}</span>' for q in p.get('queries') or []) or '<span class="m">この回は記録なし</span>'
        srcs = r.get('grounding') or p.get('sources') or []
        sl = ''.join(f'<li><a href="{esc(u)}" rel="noopener">{esc(t)}</a></li>' for t, u in srcs[:20]) or '<li class="m">なし</li>'
        il = ''
        for it in r.get('items') or []:
            st = state_of(it, r.get('verify') or [])
            cls = 'ok' if st == '合格' else ('ng' if st == '除外' else '')
            il += f"<li>{esc(it.get('会社名'))} → {esc(it.get('関係'))} → {esc(it.get('相手'))}({esc(it.get('日付'))}) " + (f'<span class="{cls}">{esc(st)}</span>' if st else '') + '</li>'
        B.append(f'<details{" open" if i == 0 else ""}><summary>{esc(r["id"])}　{esc(r.get("topic"))}</summary>'
                 f'<p>モデル: {esc(r.get("model") or "不明")} / 候補 {len(r.get("items") or [])}件{(" / " + esc(r["note"])) if r.get("note") else ""}</p>'
                 f'<h3>Geminiが打った検索の言葉</h3><div>{qs}</div><h3>見たページ</h3><ul>{sl}</ul><h3>出てきた候補</h3><ul>{il or "<li class=m>なし</li>"}</ul></details>')
    return ('<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Gemini調査の履歴</title>' + CSS + '</head><body><div class="wrap"><h1>Gemini調査の履歴</h1>'
            '<p>Gemini API の調査で、Geminiが打った検索の言葉・見たページ・出てきた候補を日付ごとに残しています。毎朝8:23の調査のあとに自動で増えます。</p>'
            + streak_banner(rs) + summary_html(rs) + ''.join(B) + '</div></body></html>')


def build():
    rs = runs()
    open(os.path.join(GDIR, 'README.md'), 'w', encoding='utf-8').write(to_md(rs))
    open(os.path.join(GDIR, 'history.html'), 'w', encoding='utf-8').write(to_html(rs))
    print(f'履歴 {len(rs)}回分: inbox/gemini/README.md と inbox/gemini/history.html を作りました')
    return rs


if __name__ == '__main__':
    build()
