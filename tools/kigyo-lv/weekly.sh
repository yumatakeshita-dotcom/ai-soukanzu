#!/bin/bash
# ラトビアの会社を新しい版として足す(足すだけ)。リポジトリの一番上で: bash tools/kigyo-lv/weekly.sh   (毎週水曜に動かす)
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-lv-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=9b7cd675-907f-4398-bc5e-ad77e19e017b
mkdir -p "$W" && cd "$W"
curl -fsSL -o register.csv "https://data.gov.lv/dati/dataset/4de9697f-850b-45ec-8bba-61fa09ce932f/resource/25e80bf3-f107-4ab4-89ef-251b5b9374e9/download/register.csv"
python3 -I "$REPO/tools/kigyo-lv/lv_prep.py" register.csv lv_companies.csv
MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" lv_companies.csv lv 300 "Uzņēmumu reģistrs, data.gov.lv / CC0 1.0" LV "$REPO/tools/kigyo-lv/load_d1.py" "$V" 6
