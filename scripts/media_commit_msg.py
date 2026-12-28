#!/usr/bin/env python3
"""動画・音声の確認のコミット名を、新着の本数つきで出す(2026/12/29追加。読むだけ)。
実行前(git add の前でよい)に使う: git commit -m "$(python3 scripts/media_commit_msg.py)"
新着 = inbox/youtube/seen.txt と inbox/podcasts/seen.txt に、まだ commit していない行が何行足されたか。"""
import subprocess, os, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def added(path):
    r = subprocess.run(["git", "diff", "HEAD", "--numstat", "--", path], cwd=ROOT, capture_output=True, text=True).stdout.split()
    return int(r[0]) if r and r[0].isdigit() else 0

jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()
print(f"動画・音声の確認 {jst}: YouTube新着{added('inbox/youtube/seen.txt')}本・番組新着{added('inbox/podcasts/seen.txt')}本")
