#!/bin/sh
# 台湾の差を作り直して反映する(週1回・続きから動く)。D1は既存 kigyo-fr2 の表 f_tw の1行だけ置き換える。サイトの置き直しは要らない。
# 長い(取得に数時間)ので、途中で止まっても同じ手順をもう一度動かせば続きから進む。  使い方: sh tools/kigyo-asiapac/tw_weekly.sh [続きの段 1|2|3|4]
set -e
export TW_DIR=${TW_DIR:-/home/user/work_tw}; T=$(dirname "$0"); mkdir -p "$TW_DIR"
cd "$TW_DIR"
[ -f cur_tw.jsonl ] || { [ -f /mnt/project-files/tw-update/cur_tw.jsonl.gz ] && gunzip -c /mnt/project-files/tw-update/cur_tw.jsonl.gz > cur_tw.jsonl || { echo "1) 今のサイトの台湾の行を取る(約25分)"; python3 -I "$OLDPWD/$T/tw_dl_base.py"; }; }
# 週ごとに新しく取る(前の週のデータの上に積まない)
[ -n "$2" ] || true
echo "2) 公式の最新を取る(続きから。数時間。見つかる割合が98.5%を超えたら止めてよい)"
echo "   python3 -I $T/tw_crawl.py   ← バックグラウンドで動かして10分ごとに割合を見る"
echo "3) 新しいデータにない会社を会社番号で1社ずつ確かめる(約30分): python3 -I $T/tw_verify_id.py"
echo "4) 差を作る: python3 $T/tw_make_overlay.py → \$TW_DIR/ov.json"
echo "5) 反映(置き直しは不要): python3 $T/predeploy_check.py before && python3 $T/load_tw_overlay.py \$TW_DIR/ov.json && python3 $T/predeploy_check.py after   (afterが失敗したら ov を前の版に戻す=表 f_tw の行を前の ov で置き換え)"
