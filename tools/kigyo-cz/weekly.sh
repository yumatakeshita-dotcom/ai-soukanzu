#!/bin/bash
# チェコの会社を新しい版として足す(足すだけ。表は kigyo-ee の f_cz / ver_cz)。毎週木曜に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-cz-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=447e5998-a593-4f52-8cf1-3ea66eab00a3
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -C - -o res_data.csv https://opendata.csu.gov.cz/soubory/od/od_org03/res_data.csv
python3 -I "$REPO/tools/kigyo-cz/cz_prep.py" res_data.csv cz_companies.csv
VERTBL=ver_cz MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" cz_companies.csv cz 1500 "ČSÚ RES (opendata.csu.gov.cz)" CZ "$REPO/tools/kigyo-cz/load_d1.py" "$V" 6
