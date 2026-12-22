#!/bin/bash
# ノルウェーの会社を、毎週新しい版にする(足すだけ。前の版は消さない)。
# 使い方: bash tools/kigyo-no/weekly.sh   (リポジトリの一番上のフォルダで)
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-no-work}; V=$(TZ=Asia/Tokyo date +%F)
DBID=4363fcfd-2abd-4d65-8fa1-14278afb32b7
mkdir -p "$W" && cd "$W"
curl -fsSL -o enheter.csv.gz https://data.brreg.no/enhetsregisteret/api/enheter/lastned/csv
python3 -I "$REPO/tools/kigyo-no/no_prepare.py" enheter.csv.gz no_companies.csv
N=$(($(wc -l < no_companies.csv) - 1)); SHA=$(sha256sum no_companies.csv | cut -c1-64)
q(){ python3 -I -c 'import json,sys,urllib.request
DB="https://api.cloudflare.com/client/v4/accounts/b7b515e722cbecf8000c746711d00a41/d1/database/'$DBID'/query"
r=json.loads(urllib.request.urlopen(urllib.request.Request(DB,json.dumps({"sql":sys.argv[1],"params":sys.argv[2:]}).encode(),{"Content-Type":"application/json","Authorization":"Bearer x"})).read())
print(json.dumps(r["result"][0]["results"]))' "$@"; }
q "CREATE TABLE IF NOT EXISTS src (sha TEXT PRIMARY KEY, v TEXT, at TEXT)" >/dev/null
if [ "$(q "SELECT v FROM src WHERE sha = ?" "$SHA")" != "[]" ]; then echo "変わりなし"; exit 0; fi
PT=$(q "SELECT total FROM ver ORDER BY v DESC LIMIT 1" | python3 -I -c 'import json,sys;print(json.load(sys.stdin)[0]["total"])')
SIZE=$(python3 -I -c 'import json,urllib.request;print(json.load(urllib.request.urlopen(urllib.request.Request("https://api.cloudflare.com/client/v4/accounts/b7b515e722cbecf8000c746711d00a41/d1/database/'$DBID'",headers={"Authorization":"Bearer x"})))["result"]["file_size"])')
echo "今回 $N 社 / 前の版 $PT 社 / DB $SIZE バイト"
[ "$N" -lt $((PT * 9 / 10)) ] && { echo "件数が大きく減ったので止めます"; exit 2; }
[ "$SIZE" -gt 340000000 ] && { echo "データベースが340MBを超えたので止めます(古い版を消すかは持ち主が決める)"; exit 3; }
rm -rf no && CC=NO SOURCE="Brønnøysundregistrene Enhetsregisteret (brreg.no) / NLOD 2.0" NB=1400 ND=1400 node --max-old-space-size=6000 "$REPO/tools/kigyo-sg/build_sg.mjs" no_companies.csv no
D1_DB=$DBID python3 -u "$REPO/tools/kigyo-no/load_d1.py" no --ver "$V"
q "INSERT OR IGNORE INTO src (sha, v, at) VALUES (?, ?, datetime('now'))" "$SHA" "$V" >/dev/null
echo "完了: 版 $V($N 社)"
