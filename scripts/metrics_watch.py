#!/usr/bin/env python3
"""契約残(RPO)・設備投資の数字の差分ウォッチ(2026/12/22追加)

SEC の XBRL(data.sec.gov の companyfacts)から、sec_watch.py の対象の会社の
「契約残(RevenueRemainingPerformanceObligation)」と「設備投資(有形固定資産の購入)」を読み、
前に記録した数字と比べて、新しく出た数字・あとから変わった数字を知らせる。
- 記録は inbox/disclosures/metrics_history.json に足すだけ(消さない・書き換えない)。
- 差分は inbox/disclosures/metrics_diff/日付.md に足すだけ。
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
    for cik, key, name in sw.COMPANIES:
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


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    run()
