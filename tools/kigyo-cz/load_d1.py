"""英国の検索用ファイル(build_uk.mjs の出力)を D1 に足す。足すだけ(INSERT OR IGNORE)。
使い方(環境変数 D1_DB に入れ先の uuid):
  D1_DB=<kigyo-uk の uuid>  python3 load_d1_uk.py uk --ver 2026-12-21 --dirs c   # 会社の詳細 /c/ を kigyo-uk に
  D1_DB=<kigyo-uk2 の uuid> python3 load_d1_uk.py uk --ver 2026-12-21 --dirs n   # 検索用 /n/ を kigyo-uk2 に
どちらも、gzip+base64 で /版/c/... /版/n/... として表 f に入れ、全部入ったら表 ver に版を足す(kigyo-sg と同じ)。
途中で止まっても、もう一度動かせば続きから入る。Authorization ヘッダは付けない(環境が自動で付ける)。
"""
import json, os, sys, time, gzip, base64, urllib.request
from concurrent.futures import ThreadPoolExecutor
# 入れ先のデータベース(何も指定しなければシンガポールの「kigyo-sg」。ほかの国は環境変数 D1_DB にその番号を入れる)
DB = "https://api.cloudflare.com/client/v4/accounts/b7b515e722cbecf8000c746711d00a41/d1/database/" + os.environ.get("D1_DB", "") + "/query"

def q(sql, params=None):
    body = json.dumps({"sql": sql, "params": params or []}).encode()
    for t in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(DB, body, {"Content-Type": "application/json"}), timeout=180)
            return json.loads(r.read())["result"][0]["results"]
        except urllib.error.HTTPError as e:
            print(e.code, e.read()[:300], flush=True)
            if e.code < 500 and e.code != 429: raise
        except Exception as e:
            print("retry", e, flush=True)
        time.sleep(3 * (t + 1))
    raise SystemExit("failed")

src = sys.argv[1]
ver = sys.argv[sys.argv.index("--ver") + 1] if "--ver" in sys.argv else ""
pre = f"/{ver}" if ver else ""
DIRS = sys.argv[sys.argv.index("--dirs") + 1].split(",") if "--dirs" in sys.argv else ["c", "n"]
q("CREATE TABLE IF NOT EXISTS f_cz (path TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID")
q("CREATE TABLE IF NOT EXISTS ver_cz (v TEXT PRIMARY KEY, z INTEGER NOT NULL, total INTEGER, at TEXT)")
have = {r["path"] for r in q("SELECT path FROM f_cz WHERE path LIKE ?", [pre + "/%"])}
files = sorted(f"/{d}/{fn}" for d in DIRS for fn in os.listdir(os.path.join(src, d)))

def enc(p):
    t = open(src + p, "rb").read()
    return base64.b64encode(gzip.compress(t, 9)).decode() if ver else t.decode()

def put(p):
    q("INSERT OR IGNORE INTO f_cz (path, data) VALUES (?, ?)", [pre + p, enc(p)])

todo = [p for p in files if pre + p not in have]
with ThreadPoolExecutor(6) as ex:
    for i, _ in enumerate(ex.map(put, todo), 1):
        if i % 100 == 0: print(i, flush=True)
got = {r["path"] for r in q("SELECT path FROM f_cz WHERE path LIKE ?", [pre + "/%"])}
miss = [p for p in files if pre + p not in got]
print("added", len(todo), "missing", len(miss))
if miss: raise SystemExit("まだ入っていないものがあるので、切り替えない")
if ver:
    total = json.load(open(src + "/c/meta.json"))["total"]  # c/meta.json は /c/ を入れる側に入る。n だけの側は meta なし(件数は c 側の版と同じ)
    q("INSERT OR IGNORE INTO ver_cz (v, z, total, at) VALUES (?, 1, ?, datetime('now'))", [ver, total])
    print("switched to", ver, total)
