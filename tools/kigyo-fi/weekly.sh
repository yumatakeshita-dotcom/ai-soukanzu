#!/bin/bash
# フィンランドの会社を新しい版として足す(足すだけ、約40分)。リポジトリの一番上のフォルダで: bash tools/kigyo-fi/weekly.sh
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-fi-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=e892b125-248a-4baa-82e4-54e02df5caa0
mkdir -p "$W/raw" && cd "$W"
rm -f raw/*.json
sed "s#/tmp/fi/raw#$W/raw#" "$REPO/tools/kigyo-fi/fi_fetch.py" > fetch.py && python3 -u fetch.py
python3 -I "$REPO/tools/kigyo-fi/fi_prep.py" raw fi_companies.csv
MAXL=10 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" fi_companies.csv fi 600 "PRH YTJ open data (avoindata.prh.fi) / CC BY 4.0" FI "$REPO/tools/kigyo-fi/load_d1.py" "$V" 6
