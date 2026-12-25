#!/bin/bash
# キプロスの会社を新しい版として足す(足すだけ。表は kigyo-ee の f_cy / ver_cy)。公開元は毎月更新。毎月の日曜に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-cy-work}; V=${VER:-$(TZ=Asia/Tokyo date +%F)}; DBID=447e5998-a593-4f52-8cf1-3ea66eab00a3
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -C - -o organisations.csv https://www.data.gov.cy/sites/default/files/organisations_104.csv
python3 -I "$REPO/tools/kigyo-cy/cy_prep.py" organisations.csv cy_companies.csv
VERTBL=ver_cy MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" cy_companies.csv cy 1500 "Department of Registrar of Companies and Intellectual Property (Cyprus), data.gov.cy / CC BY 4.0" CY "$REPO/tools/kigyo-cy/load_d1.py" "$V" 6
