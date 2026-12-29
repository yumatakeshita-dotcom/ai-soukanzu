# -*- coding: utf-8 -*-
"""品質チェックの「問題」を、取り込みで自動の保留にするための共通の判定(2026/11/21追加)。

- 判定だけをする小さな部品。inbox/ のファイルは読むだけで、書き換えも削除もしない
- 保留 = サイトに取り込まない(finds.js・相関図・幹部の年表に足さない)。元のファイルは inbox/ にそのまま残る
- 保留の理由: 出典(src)が無い/URLが不正、日付の書式が読めない(月だけ・年だけの日付は可)、日付が未来(明日より先)
- 次の日に判定し直すので、未来の日付だったものは日付が来れば自動で取り込まれる(直したファイルも同じ)
- 品質チェック係(quality_check.py)の「問題」と同じ決まり。merge_inbox.py・finds_map.py・exectl_auto.py が使う
"""
import datetime, os, re

JST = datetime.timezone(datetime.timedelta(hours=9))


def today_jst():
    return datetime.datetime.now(JST).date()


def parse_date(s):
    """YYYY-MM-DD(先頭10文字)。YYYY-MM と YYYY は「月だけ・年だけ」の日付として、その月・年の1日で読む。それ以外は None"""
    s = str(s).strip()
    try:
        if re.match(r'^\d{4}-\d{2}-\d{2}', s):
            return datetime.date.fromisoformat(s[:10])
        m = re.match(r'^(\d{4})(?:-(\d{2}))?$', s)
        if m:
            return datetime.date(int(m.group(1)), int(m.group(2) or 1), 1)
    except ValueError:
        return None
    return None


def has_src(it):
    for s in it.get('src') or []:
        if isinstance(s, (list, tuple)) and len(s) >= 2 and str(s[1]).startswith('http'):
            return True
        if isinstance(s, str) and s.startswith('http'):
            return True
    return False


PLAN_DAYS = 60  # 公式・開示で確かめた予定は、この日数先まで「予定」として取り込む(2026/12/21追加)


def is_planned(it, today=None):
    """未来の日付でも、公式・開示の出典つきで60日以内なら「予定」(例: 12/31付の退任)。True/False"""
    today = today or today_jst()
    d = parse_date(it.get('date')) if it.get('date') not in (None, '') else None
    if d is None or d <= today + datetime.timedelta(days=1):
        return False
    return it.get('confidence') in ('公式', '開示') and has_src(it) and (d - today).days <= PLAN_DAYS


def hold_reason(it, today=None, file_date=None, need_date=False):
    """保留にする理由(日本語の短い文)。問題がなければ None
    need_date=True(取り込み merge_inbox.py だけが指定。2026/12/29追加): 項目にもファイルにも日付(時点)が無ければ「確認待ち」に置く。
    出典か日付を足せば次の回で自動で入る(元のファイルは消さない・書き換えない)"""
    today = today or today_jst()
    if not has_src(it):
        return '出典(src)が無い、またはURLが http で始まらない'
    raw = it.get('date')
    if need_date and raw in (None, '') and file_date in (None, ''):
        return '時点(date)が無い(項目にもファイルにも日付が無いので、確認待ち)'
    if raw not in (None, ''):
        d = parse_date(raw)
        if d is None:
            return f'日付の書式が読めない(YYYY-MM-DD・YYYY-MM・YYYY のどれか): {raw}'
        if d > today + datetime.timedelta(days=1) and not is_planned(it, today):
            return f'日付が先(未来): {d}'
    return None
