#!/usr/bin/env python3
"""契約残(RPO)・設備投資の数字の差分ウォッチ(2026/12/22追加)

SEC の XBRL(data.sec.gov の companyfacts)から、sec_watch.py の対象の会社の
「契約残(RevenueRemainingPerformanceObligation)」と「設備投資(有形固定資産の購入)」を読み、
前に記録した数字と比べて、新しく出た数字・あとから変わった数字を知らせる。
- 記録は inbox/disclosures/metrics_history.json に足すだけ(消さない・書き換えない)。
- 差分は inbox/disclosures/metrics_diff/日付.md に足すだけ。
- 1枚資料(docs/compute_deals_2026-11.html)の <!-- METRICS_START --> 〜 <!-- METRICS_END --> の間を、記録から書き直す(前の数字も並べて残す)。
- 毎週の開示ウォッチ(sec_watch.py)の最後に自動で動く(失敗しても開示ウォッチは止めない)。
- 一人で動かす: SEC_UA="名前 メール" python3 scripts/metrics_watch.py
  最初の1回は記録を作るだけで、差分は出さない(各社の最新の数字だけ表示)。
日本の会社(決算短信)の数字はXBRLがここにないので、1枚資料(docs/compute_deals_2026-11.html)に手で足す。
"""
import json, os, sys, time, datetime, importlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'inbox', 'disclosures')
HIST = os.path.join(OUT, 'metrics_history.json')
DIFF_DIR = os.path.join(OUT, 'metrics_diff')
CONCEPTS = [
    ('RevenueRemainingPerformanceObligation', 'us-gaap', '契約残(RPO)'),
    ('PaymentsToAcquirePropertyPlantAndEquipment', 'us-gaap', '設備投資(有形固定資産の購入)'),
]


def facts_of(sw, cik, U):
    d = json.loads(sw.get(f'https://data.sec.gov/api/xbrl/companyfacts/CIK{int(cik):010d}.json', U))
    out = []
    for c, ns, label in CONCEPTS:
        units = d.get('facts', {}).get(ns, {}).get(c, {}).get('units', {})
        for unit, arr in units.items():
            for f in arr:
                if f.get('form') not in ('10-Q', '10-K', '20-F', '6-K', '10-K/A', '10-Q/A'):
                    continue
                days = None
                if f.get('start'):
                    days = (datetime.date.fromisoformat(f['end']) - datetime.date.fromisoformat(f['start'])).days
                out.append({'concept': c, 'label': label, 'unit': unit, 'start': f.get('start'), 'end': f['end'],
                            'days': days, 'val': f['val'], 'form': f['form'], 'filed': f['filed'], 'acc': f['accn']})
    return out


def kind(f):
    if f['days'] is None:
        return '時点'
    if f['days'] < 120:
        return '3か月'
    if f['days'] < 200:
        return '6か月累計'
    if f['days'] < 300:
        return '9か月累計'
    return '1年'


def fmt(v, unit):
    if unit == 'USD':
        return f'${v / 1e9:,.2f}B'
    return f'{v:,} {unit}'


def run(U=None):
    sw = importlib.import_module('sec_watch')
    U = U or sw.ua()
    first = not os.path.exists(HIST)
    hist = json.load(open(HIST, encoding='utf-8')) if not first else {}
    lines, newhist = [], dict(hist)
    # 2026/12/29: 外国の会社(20-F・円や元建て)は単位が混ざるので契約残・設備投資の差分には入れない
    SKIP = {'937966', '1973239', '1577552', '1329099'}
    for cik, key, name in sw.COMPANIES:
        if cik in SKIP:
            continue
        try:
            fs = facts_of(sw, cik, U)
        except Exception:
            time.sleep(0.3)
            continue  # 数字がない会社(未上場など)は飛ばす
        time.sleep(0.3)
        for f in fs:
            k = f"{cik}|{f['concept']}|{f['start']}|{f['end']}"
            rec = {'co': name, 'label': f['label'], 'kind': kind(f), 'unit': f['unit'], 'start': f['start'],
                   'end': f['end'], 'val': f['val'], 'form': f['form'], 'filed': f['filed'], 'acc': f['acc']}
            old = hist.get(k)
            if old is None:
                newhist[k] = rec
                if not first:
                    prev = [h for kk, h in hist.items() if kk.startswith(f"{cik}|{f['concept']}|") and h['kind'] == rec['kind'] and h['end'] < rec['end']]
                    prev = max(prev, key=lambda h: h['end']) if prev else None
                    s = f"- 新しい: {name} {f['label']} {rec['kind']} {f['end']} = {fmt(f['val'], f['unit'])}({f['form']}、{f['filed']}提出)"
                    if prev and prev['val']:
                        s += f" 前の記録 {prev['end']} の {fmt(prev['val'], prev['unit'])} から {(f['val'] / prev['val'] - 1) * 100:+.1f}%"
                    lines.append(s)
            elif old['val'] != f['val'] and f['filed'] > old['filed']:
                # あとから数字が変わった(訂正・組み替え)。古い記録は消さず、新しい版を別の名前で足す
                newhist[k + '|改訂' + f['filed']] = rec
                lines.append(f"- 変わった: {name} {f['label']} {rec['kind']} {f['end']} {fmt(old['val'], old['unit'])} → {fmt(f['val'], f['unit'])}({f['form']}、{f['filed']}提出)")
    os.makedirs(OUT, exist_ok=True)
    json.dump(newhist, open(HIST, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    today = datetime.date.today().isoformat()
    try:
        if rewrite_page(newhist):
            print('1枚資料の「数字の履歴」を書き直しました(共有リンクにも出し直してください)')
    except Exception as e:
        print('1枚資料の書き直しは見送り:', e)
    if first:
        print(f'数字の記録を作りました: {len(newhist)}件(今回は差分なし)')
        return lines
    print(f'数字の差分: {len(lines)}件')
    for s in lines:
        print(s)
    if lines:
        os.makedirs(DIFF_DIR, exist_ok=True)
        p = os.path.join(DIFF_DIR, today + '.md')
        with open(p, 'a', encoding='utf-8') as f:
            f.write(f'## {today}\n' + '\n'.join(lines) + '\n\n')
    return lines


PAGE = os.path.join(ROOT, 'docs', 'compute_deals_2026-11.html')
M0, M1 = '<!-- METRICS_START -->', '<!-- METRICS_END -->'


def rewrite_page(hist):
    """1枚資料の「数字の履歴」の節を、記録(足すだけ)から作り直す。前の数字も消えずに残る。"""
    if not os.path.exists(PAGE):
        return 0
    page = open(PAGE, encoding='utf-8').read()
    if M0 not in page or M1 not in page:
        return 0
    groups = {}
    for k, h in hist.items():
        if h['end'] < '2025-01-01' or h['kind'] == '1年':
            continue  # 古い数字・年間の数字は履歴の表には出さない(記録には残る)
        base = k.split('|改訂')[0]
        groups.setdefault((h['co'], h['label'], h['kind']), {}).setdefault(h['end'], []).append((h['filed'], h['val'], h['unit'], '|改訂' in k))
    rows = []
    for (co, label, kd), by in sorted(groups.items()):
        ends = sorted(by, reverse=True)[:5]
        parts = []
        for e in ends:
            vs = sorted(by[e])  # 提出日の古い順。訂正があれば古い数字も残す
            txt = ' → '.join(fmt(v, u) for _, v, u, _ in vs)
            parts.append(f'{e}: {txt}')
        rows.append(f'      <tr><td>{co}</td><td>{label}({kd})</td><td>' + '<br>'.join(parts) + '</td></tr>\n')
    html = (f'{M0}\n  <p class="note" style="margin-top:10px">SECの数字(XBRL)から自動で書き直しています(最終 {datetime.date.today().isoformat()})。新しい期のほうが上です。あとから数字が訂正されたときは「古い数字 → 新しい数字」と並べ、前の数字は消しません。直近5期まで(2025年以降)。設備投資は3か月・6か月累計・9か月累計を分けて載せています。米国の会社だけです。Microsoftの契約残はXBRLの全体の数字で、上の表の「商業分」とは数え方が違います。</p>\n'
            '  <div class="tw"><table class="stack">\n    <thead><tr><th>会社</th><th>項目</th><th>期末: 数字(新しい順)</th></tr></thead>\n    <tbody>\n'
            + ''.join(rows) + f'    </tbody>\n  </table></div>\n  {M1}')
    a, b = page.index(M0), page.index(M1) + len(M1)
    if page[a:b] != html:
        open(PAGE, 'w', encoding='utf-8').write(page[:a] + html + page[b:])
        return 1
    return 0


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    run()
