#!/bin/bash
# カナダ連邦法人を新しい版として足す(足すだけ。表は kigyo-lv の f_ca / ver_ca)。公開元は毎日更新。毎週日曜に動かす(スロバキアの後)。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-ca-work}; V=${VER:-$(TZ=Asia/Tokyo date +%F)}; DBID=9b7cd675-907f-4398-bc5e-ad77e19e017b
mkdir -p "$W" && cd "$W"
U=https://d4bf66bykfyaf.cloudfront.net
for f in corporations-active-cbca-en corporations-active-non-cbca-en; do curl -fsSL --retry 10 --retry-all-errors -o $f.csv $U/$f.csv; done
python3 -I "$REPO/tools/kigyo-ca/ca_prep.py" corporations-active-cbca-en.csv corporations-active-non-cbca-en.csv ca_companies.csv
VERTBL=ver_ca MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" ca_companies.csv ca 1500 "Corporations Canada (ISED), Federal Corporations / Open Government Licence - Canada" CA "$REPO/tools/kigyo-ca/load_d1.py" "$V" 6
