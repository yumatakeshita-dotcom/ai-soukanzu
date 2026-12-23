#!/bin/bash
# モルドバの会社を新しい版として足す(足すだけ。表は kigyo-fi の f_md / ver_md)。毎週土曜に動かす(ウクライナの後)。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-md-work}; V=${VER:-$(TZ=Asia/Tokyo date +%F)}; DBID=e892b125-248a-4baa-82e4-54e02df5caa0
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -o company.xlsx https://asp.gov.md/sites/default/files/date-deschise/date-statistice/2026/rsud/company.xlsx
python3 -I "$REPO/tools/kigyo-md/md_prep.py" company.xlsx md_companies.csv
LEGX="$(python3 -I -c 'import json,sys;print(",".join(json.load(open(sys.argv[1]))[sys.argv[2]]))' "$REPO/tools/kigyo-asiapac/legx.json" MD)" VERTBL=ver_md MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" md_companies.csv md 300 "Agenția Servicii Publice (RSUD), asp.gov.md / 標準ライセンス(法 109/2025)" MD "$REPO/tools/kigyo-md/load_d1.py" "$V" 6
