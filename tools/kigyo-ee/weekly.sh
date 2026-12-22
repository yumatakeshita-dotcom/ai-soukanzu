#!/bin/bash
# エストニアの会社を新しい版として足す(足すだけ)。リポジトリの一番上のフォルダで: bash tools/kigyo-ee/weekly.sh
set -euo pipefail
REPO=$(pwd); W=${WORK:-/tmp/kigyo-ee-work}; V=$(TZ=Asia/Tokyo date +%F); DBID=447e5998-a593-4f52-8cf1-3ea66eab00a3
mkdir -p "$W" && cd "$W"
curl -fsSL -o l.zip https://avaandmed.ariregister.rik.ee/sites/default/files/avaandmed/ettevotja_rekvisiidid__lihtandmed.csv.zip && unzip -o -q l.zip
python3 -I "$REPO/tools/kigyo-ee/ee_prep.py" ettevotja_rekvisiidid__lihtandmed.csv ee_companies.csv
bash "$REPO/tools/kigyo-asiapac/weekly_common.sh" "$DBID" ee_companies.csv ee 300 "Äriregister (RIK), avaandmed.ariregister.rik.ee / CC BY 4.0" EE "$REPO/tools/kigyo-ee/load_d1.py" "$V" 6
