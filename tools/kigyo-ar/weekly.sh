#!/bin/bash
# アルゼンチンの法人を新しい版として足す(足すだけ。表は kigyo-ee の f_ar / ver_ar)。公開元は毎月(年1ファイル)更新。毎月の日曜に動かす。
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-ar-work}; V=${VER:-$(TZ=Asia/Tokyo date +%F)}; DBID=447e5998-a593-4f52-8cf1-3ea66eab00a3
mkdir -p "$W" && cd "$W"
curl -fsSL --retry 10 --retry-all-errors -C - -o ar.zip "https://datos.jus.gob.ar/dataset/ee83de85-4305-4c53-9a9f-fd3d15e42c36/resource/13a1a66f-9f49-4d2d-9582-7b4540ef1b83/download/registro-nacional-sociedades-2026.zip"
python3 -I "$REPO/tools/kigyo-ar/ar_prep.py" ar.zip ar_companies.csv
VERTBL=ver_ar MAXL=24 bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" ar_companies.csv ar 1500 "Registro Nacional de Sociedades (Ministerio de Justicia, fuente ARCA) / CC BY 4.0" AR "$REPO/tools/kigyo-ar/load_d1.py" "$V" 6
