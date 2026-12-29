"""台湾の差(ov.json)を、既存のD1「kigyo-fr2」の新しい表 f_tw に1行で入れる(既存の表には触らない。新しいD1は10個の上限で作れないため)。
使い方: python3 tools/kigyo-asiapac/load_tw_overlay.py ov.json
書き込みは「表を作る」「/ov.json の1行を置き換える」の2つだけ。D1の1日の書き込み上限(10万行)にほぼ影響しない。大きさは ov.json ぐらい。
元に戻す(重ねを外す)ときは、表 f_tw の /ov.json の行を空のJSON('{}')に置き換えるだけ(台湾のファイルは無傷)。"""
import json, sys, urllib.request
A = "b7b515e722cbecf8000c746711d00a41"
CF = f"https://api.cloudflare.com/client/v4/accounts/{A}/d1/database"
H = {"Authorization": "Bearer x", "Content-Type": "application/json", "User-Agent": "kigyo-tw/1.0"}
def call(url, body=None):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode() if body is not None else None, H, "POST" if body is not None else "GET"), timeout=120))
ov = open(sys.argv[1], encoding="utf-8").read()
json.loads(ov)
dbs = {d["name"]: d["uuid"] for d in call(CF + "?per_page=50")["result"]}
q = f"{CF}/{dbs['kigyo-fr2']}/query"
call(q, {"sql": "CREATE TABLE IF NOT EXISTS f_tw (path TEXT PRIMARY KEY, data TEXT)"})
r = call(q, {"sql": "INSERT OR REPLACE INTO f_tw (path, data) VALUES ('/ov.json', ?)", "params": [ov]})
print(r["success"], "bytes", len(ov.encode()))
