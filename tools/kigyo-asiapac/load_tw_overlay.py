"""台湾の差(ov.json)を D1「kigyo-tw」に1行で入れる。足すだけ(表 f の path='/ov.json' を置き換えるのはこの1行だけ)。
使い方: python3 tools/kigyo-asiapac/load_tw_overlay.py ov.json [--create]   (--create: D1 が無ければ作る)
D1 の書き込みは1回あたり1行。無料枠(1日10万行)にほぼ影響しない。大きさは ov.json ぐらい(数百KB)。
入れたあとに worker 側(TWDB の接続)を足すには deploy_worker.py を使うが、置き直しの前後に predeploy_check.py before / after を必ず動かす。"""
import json, sys, urllib.request
A = "b7b515e722cbecf8000c746711d00a41"
CF = f"https://api.cloudflare.com/client/v4/accounts/{A}/d1/database"
H = {"Authorization": "Bearer x", "Content-Type": "application/json", "User-Agent": "kigyo-tw/1.0"}
def call(url, body=None):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode() if body is not None else None, H, "POST" if body is not None else "GET"), timeout=120))
path = sys.argv[1]
ov = open(path, encoding="utf-8").read()
json.loads(ov)  # 形の確認
dbs = {d["name"]: d["uuid"] for d in call(CF + "?per_page=50")["result"]}
if "kigyo-tw" not in dbs:
    if "--create" not in sys.argv: sys.exit("kigyo-tw がありません(--create で作る)")
    dbs["kigyo-tw"] = call(CF, {"name": "kigyo-tw"})["result"]["uuid"]
q = f"{CF}/{dbs['kigyo-tw']}/query"
call(q, {"sql": "CREATE TABLE IF NOT EXISTS f (path TEXT PRIMARY KEY, data TEXT)"})
r = call(q, {"sql": "INSERT OR REPLACE INTO f (path, data) VALUES ('/ov.json', ?)", "params": [ov]})
print(r["success"], "uuid", dbs["kigyo-tw"], "bytes", len(ov.encode()))
