#!/bin/bash
# ウクライナの会社を新しい版として足す(足すだけ。表は kigyo-lv の f_ua / ver_ua)。毎週土曜に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-ua-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=9b7cd675-907f-4398-bc5e-ad77e19e017b
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -C - -o uo.zip "https://data.gov.ua/dataset/03cc1239-3988-4451-aa0d-aadb77448714/resource/d40cc921-39bb-44fd-be06-dc02589f45c6/download/uo.zip"
python3 -I "$REPO/tools/kigyo-ua/ua_prep.py" uo.zip ua_companies.csv
LEGX="$(python3 -I -c 'import json,sys;print(",".join(json.load(open(sys.argv[1]))[sys.argv[2]]))' "$REPO/tools/kigyo-asiapac/legx.json" UA)" VERTBL=ver_ua MAXL=16 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" ua_companies.csv ua 1500 "Єдиний державний реєстр (EDR), Мін'юст України, data.gov.ua / CC BY" UA "$REPO/tools/kigyo-ua/load_d1.py" "$V" 6
