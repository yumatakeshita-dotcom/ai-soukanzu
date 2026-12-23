#!/bin/bash
# アイルランドの会社を新しい版として足す(足すだけ。表は kigyo-fi の f_ie / ver_ie)。毎週金曜に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-ie-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=e892b125-248a-4baa-82e4-54e02df5caa0
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -o c.zip "https://opendata.cro.ie/dataset/bf6f837d-0946-4c14-9a99-82cd6980c121/resource/3fef41bc-b8f4-4b10-8434-ce51c29b1bba/download/companies.csv.zip" && unzip -o -q c.zip
python3 -I "$REPO/tools/kigyo-ie/ie_prep.py" companies.csv ie_companies.csv
VERTBL=ver_ie MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" ie_companies.csv ie 600 "Companies Registration Office (CRO), opendata.cro.ie / CC BY 4.0" IE "$REPO/tools/kigyo-ie/load_d1.py" "$V" 6
