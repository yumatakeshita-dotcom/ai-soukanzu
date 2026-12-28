#!/usr/bin/env python3
"""毎週の使用量の目安を inbox/usage/YYYY-MM-DD.md に保存する(足すだけ)。
正確な使用量(トークン数)はここからは取れないので、
「main への commit の件数」と「inbox/ に増えたファイル数」から、各定期タスクが何回動いたかの目安を出す。
使い方: python3 scripts/usage_report.py [--days 7]
"""
import jst
import subprocess, datetime, argparse, re, os, collections

# commit メッセージの先頭 → 定期タスク名 と モデル(docs/task_models.md と同じ)
TASKS = [
    ("毎日更新", "AI企業の相関図 毎日更新", "標準"),
    ("調査(moves)", "調査: 引き抜き", "標準"),
    ("調査(money)", "調査: お金の流れ", "標準"),
    ("調査(vc)", "調査: LP・VC資金", "標準"),
    ("調査(world)", "調査: 世界企業", "標準"),
    ("調査(deep)", "調査: 深堀り", "標準"),
    ("調査(薄いところ)", "調査: まだ薄いところ", "標準"),
    ("Xアカウント一覧に追加", "Xアカウント毎日10個", "標準(軽くできる)"),
    ("調査の新着", "調査の新着をサイトに追加", "標準(軽くできる)"),
    ("ニュースのリンクを元記事に", "ニュースのリンク直し", "標準(軽くできる)"),
    ("数字の確かめ直し", "報道だけの数字を確かめ直す", "標準"),
    ("週のまとめ", "週のまとめ(月曜)", "標準"),
]

# 2026-12-28追加: commit の名前では数えられない回(まとめて取り込まれた・名前が違う)を、
# inbox/ の「日付名の記録ファイル」の日数でも数える(足すだけ。commit 数は変えない)
PLAIN = re.compile(r"^(\d{4}-\d{2}-\d{2})(-\d+)?\.json$")
FILES = {  # 定期タスク名 -> [(フォルダ, 見分け方)]
    "調査: 引き抜き": [("inbox/moves", PLAIN)],
    "調査: お金の流れ": [("inbox/money", PLAIN)],
    "調査: LP・VC資金": [("inbox/vc", re.compile(r"^(\d{4}-\d{2}-\d{2})"))],
    "調査: 世界企業": [("inbox/world", re.compile(r"^(\d{4}-\d{2}-\d{2})"))],
    "調査: 深堀り": [("inbox/deep", re.compile(r"^(\d{4}-\d{2}-\d{2})"))],
    "調査: まだ薄いところ": [("inbox/moves", re.compile(r"^(\d{4}-\d{2}-\d{2})_thin")),
                          ("inbox/money", re.compile(r"^(\d{4}-\d{2}-\d{2})_thin"))],
    "報道だけの数字を確かめ直す": [("inbox/verify", re.compile(r"^(\d{4}-\d{2}-\d{2})"))],
}

def days_with_files(rules, since):
    ds = set()
    for d, rx in rules:
        if os.path.isdir(d):
            for f in os.listdir(d):
                m = rx.match(f)
                if m and m.group(1) >= since:
                    ds.add(m.group(1))
    return ds

ap = argparse.ArgumentParser(); ap.add_argument("--days", type=int, default=7)
a = ap.parse_args()
since = (jst.today() - datetime.timedelta(days=a.days)).isoformat()
log = subprocess.run(["git", "log", "origin/main", f"--since={since}", "--pretty=%s"],
                     capture_output=True, text=True).stdout.splitlines()
cnt = collections.Counter()
for s in log:
    for key, name, _ in TASKS:
        if s.startswith(key):
            cnt[name] += 1
            break

# 毎日更新(2026-12-28追加): commit の名前ではなく、その日の終わりの時点の LAST_CHECK の値の日数で数える
lc_days = set()
for i in range(a.days, -1, -1):
    day = jst.today() - datetime.timedelta(days=i)
    end = f"{(day + datetime.timedelta(days=1)).isoformat()}T00:00:00+09:00"
    rev = subprocess.run(["git", "rev-list", "-1", f"--before={end}", "origin/main"], capture_output=True, text=True).stdout.strip()
    if rev:
        txt = subprocess.run(["git", "show", f"{rev}:site/index.html"], capture_output=True, text=True).stdout
        m = re.search(r"const LAST_CHECK='(\d{4}-\d{2}-\d{2})'", txt)
        if m and m.group(1) >= since:
            lc_days.add(m.group(1))

out = [f"# 定期タスクの使用量の目安 ({since} 〜 {jst.today()})", "",
       "※ トークン数そのものは取れません。main への commit の件数(=その回に変更が出た回数)と、",
       "inbox/ に増えたファイル数からの目安です。変更が無かった回は数えられません。", "",
       "| 定期タスク | モデル | commit した回数 | 記録ファイルが出た日数 |", "|---|---|---|---|"]
for key, name, model in TASKS:
    fd = days_with_files(FILES[name], since) if name in FILES else (lc_days if name == "AI企業の相関図 毎日更新" else None)
    out.append(f"| {name} | {model} | {cnt.get(name, 0)} | {len(fd) if fd is not None else '-'} |")
out += ["", "※「記録ファイルが出た日数」は inbox/ の日付名ファイルの日数(まとめて取り込まれた回も数えられる)。'-' は記録ファイルが無い種類。毎日更新は、その日の終わりの LAST_CHECK の日付の数。"]

out += ["", "## inbox/ に増えたファイル(期間内の日付名)", "", "| 種類 | 件数 |", "|---|---|"]
for kind in ["moves", "money", "vc", "world", "deep", "verify", "disclosures", "usage"]:
    d = os.path.join("inbox", kind)
    n = 0
    if os.path.isdir(d):
        for f in os.listdir(d):
            m = re.match(r"(\d{4}-\d{2}-\d{2})", f)
            if m and m.group(1) >= since:
                n += 1
    out.append(f"| {kind} | {n} |")

# 見張り役の記録(inbox/watchdog/日付*.md)の週まとめ(2026-12-28追加)。見張り役は毎日見る係。
# ここでは「見張り役自身が動かなかった日」と「問題・注意が出た日」を1週間分まとめるだけ
wd = "inbox/watchdog"
days = collections.OrderedDict()
for i in range(a.days, -1, -1):
    days[(jst.today() - datetime.timedelta(days=i)).isoformat()] = {"files": 0, "mon": 0, "chu": 0, "rows": []}
if os.path.isdir(wd):
    for f in sorted(os.listdir(wd)):
        m = re.match(r"(\d{4}-\d{2}-\d{2})(-\d+)?\.md$", f)
        if m and m.group(1) in days:
            t = days[m.group(1)]; t["files"] += 1
            for ln in open(os.path.join(wd, f), encoding="utf-8"):
                if ln.startswith("| 問題 |"):
                    t["mon"] += 1; t["rows"].append(ln.split("|")[2].strip())
                elif ln.startswith("| 注意 |"):
                    t["chu"] += 1; t["rows"].append(ln.split("|")[2].strip())
out += ["", "## 見張り役の記録の週まとめ", "", "| 日 | 記録の数 | 問題 | 注意 | 主な項目 |", "|---|---|---|---|---|"]
for d, t in days.items():
    mark = "記録なし" if t["files"] == 0 else str(t["files"])
    out.append(f"| {d} | {mark} | {t['mon']} | {t['chu']} | {'、'.join(sorted(set(t['rows']))[:3])} |")
gap = [d for d, t in days.items() if t["files"] == 0 and d < jst.today().isoformat()]
out.append("")
out.append("- 見張り役の記録が無い日: " + (("、".join(gap) + "(見張り役自身が動かなかった可能性。使用量の上限で止まった日も含む)") if gap else "なし"))

out += ["", "## 目安の読み方", "",
        "- 週あたりの回数(予定): 引き抜き7・Xアカウント7・毎日更新7・調査の新着7・リンク直し7・公開7・D1追加7、お金2、他は週1。",
        "- 回数が予定より少ない = 途中で止まった回があるかもしれない。commit の数と記録ファイルの日数の両方が少ないときだけ、本当に止まった疑いがある。",
        "- 正確な使用量は claude.ai の設定 → 使用量 で確認する。"]

today = jst.today().isoformat()
os.makedirs("inbox/usage", exist_ok=True)
p = f"inbox/usage/{today}.md"
if os.path.exists(p):
    p = f"inbox/usage/{today}-2.md"
open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
print(p)
