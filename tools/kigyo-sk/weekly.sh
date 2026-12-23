#!/bin/bash
# スロバキアの会社を新しい版として足す(足すだけ。表は kigyo-ee の f_sk / ver_sk)。公開元は毎月第1土曜に全件を出すので、毎月(第1土曜の後の日曜)に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-sk-work}; V=${VER:-$(TZ=Asia/Tokyo date +%F)}; DBID=447e5998-a593-4f52-8cf1-3ea66eab00a3
mkdir -p "$W" && cd "$W"
python3 -I "$REPO/tools/kigyo-sk/sk_prep.py" sk_companies.csv "$W/raw"
VERTBL=ver_sk MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" sk_companies.csv sk 1500 "Register právnických osôb (RPO), Ministerstvo vnútra SR / CC BY 4.0" SK "$REPO/tools/kigyo-sk/load_d1.py" "$V" 6
