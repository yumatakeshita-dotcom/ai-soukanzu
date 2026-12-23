"""企業検索のD1の容量と空き(読むだけ)。無料枠の上限: 1つ500MB・全体5GB・データベースは10個まで。
使い方: python3 tools/kigyo-asiapac/capacity.py [足したいMB]   例: 300 → 入れられるDBを出す"""
import json, sys, urllib.request
A = "b7b515e722cbecf8000c746711d00a41"
r = json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{A}/d1/database?per_page=50", headers={"Authorization": "Bearer x"})))["result"]
need = float(sys.argv[1]) if len(sys.argv) > 1 else 0
tot = 0
print(f"{'名前':12} {'今(MB)':>8} {'空き(MB)':>9}")
for d in sorted(r, key=lambda x: -x["file_size"]):
    mb = d["file_size"] / 1e6; tot += mb
    print(f"{d['name']:12} {mb:8.0f} {460 - mb:9.0f}" + ("  <- 入る" if need and 460 - mb >= need else ""))
print(f"\nデータベース {len(r)}/10 個、合計 {tot:.0f}MB / 5000MB(目安の空きは各DB 460MBまで)")
