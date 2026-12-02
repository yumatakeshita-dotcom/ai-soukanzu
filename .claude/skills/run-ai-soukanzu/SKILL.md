---
name: run-ai-soukanzu
description: AI企業の相関図(site/ の静的サイト)を起動・表示・スクリーンショット・動作確認(npm run check)する。「相関図を動かして」「画面を撮って」「変更が表示できるか確認」のときに使う。
---

# run-ai-soukanzu

`site/` をそのまま配信する静的サイト(`scripts/serve.js`)。ビルド不要。ブラウザの中の関数(`build('openai')` など)を呼んで画面を切り替える。
道具は `driver.mjs`(Playwright で開く→JS実行→スクショ)。パスはリポジトリ直下から。作業前に `git pull`。

## 準備(実行確認済み)
```bash
npm install
```
- Chromium は入れ直さない。`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` を driver が直接使う(`CHROME=` で変更可)。

## 実行(エージェント用)
```bash
node .claude/skills/run-ai-soukanzu/driver.mjs <ページ> <出力png> ["実行するJS"] [幅=1280]
node .claude/skills/run-ai-soukanzu/driver.mjs index.html /tmp/top.png
node .claude/skills/run-ai-soukanzu/driver.mjs index.html /tmp/openai.png "build('openai')"
node .claude/skills/run-ai-soukanzu/driver.mjs index.html /tmp/sp.png "showCommon('楽天グループ','OpenAI')" 390
```
- 表示される `errors:`(ページ内エラー)と `overflow:`(横はみ出し)が `none` / `false` なら正常。エラーがあれば終了コード1。
- 画面を切り替える関数の例は `scripts/check.js` の `PAGES` にある(`showHome()` `showCommon(a,b)` `showFlowRank()` `showExecTl('openai')` `showFun()` など)。実験ページは `lab/route.html` など、`agents/index.html` もある。
- 撮ったpngは Read で必ず見る。

## 確認(変更後に必ず)
`npm run check` は全ページを1280px・390pxで開く(約3〜5分)。この環境ではそのままだと Chromium が見つからず落ちるので、次の形で動かす:
```bash
node -e "const {chromium}=require('playwright');const o=chromium.launch.bind(chromium);chromium.launch=(a={})=>o({...a,executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--no-sandbox']});require('./scripts/check.js')"
```
2分を超えるのでバックグラウンドで動かす。

## 人が見る場合
`npm run serve` → http://localhost:8000 (止めるのは Ctrl+C)。

## 落とし穴
- `playwright` が 1.47.2 固定で、期待する Chromium(1134)がこのコンテナに無い → `executablePath` を指定する(上記)。`npx playwright install` は不要。
- `site/index.html` は約5.4MB。開いて1.5秒待ってから JS を実行している(データの読み込み待ち)。足りなければ driver の待ち時間を延ばす。
- 変更を `site/data/` に足したら共有リンクのアーティファクトにも公開が必要(CLAUDE.md 参照)。毎朝の自動更新は index.html しか公開しない。
