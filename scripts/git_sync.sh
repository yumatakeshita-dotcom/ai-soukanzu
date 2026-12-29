#!/bin/sh
# 作業の始めに使う共通の道具(2026/12/29追加)。使い方: sh scripts/git_sync.sh
# 手元の main と origin/main が食い違っていても、手元だけの変更をバックアップのブランチに残してから、
# origin/main の最新から作業用ブランチ work を作り直す。消さない・force pushしない。
set -e
cd "$(dirname "$0")/.."
git fetch -q origin main
ts=$(date +%Y%m%d-%H%M%S)
# 手元の main にだけあるコミットがあれば残す
if git rev-parse -q --verify main >/dev/null && [ -n "$(git log origin/main..main --oneline 2>/dev/null)" ]; then
  git branch "backup-main-$ts" main && echo "バックアップ: backup-main-$ts"
fi
# 書きかけの変更があれば stash に残す(消さない)
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  git stash push -q -m "git_sync-$ts" && echo "書きかけの変更を stash に退避: git_sync-$ts"
fi
git checkout -q -B work origin/main
echo "work を origin/main の最新($(git rev-parse --short HEAD))から作りました。終わったら: git push origin work:main"
