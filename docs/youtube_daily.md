# 毎日のYouTube確認(2026/11/21追加)

調査タスクが「YouTubeを見る」を飛ばさないように、道具で必ず通す形にした。

- 見るチャンネルの一覧: `inbox/youtube_channels.txt`(ID|名前|種類|確かめ方。足すだけ)。公式RSSのチャンネル名と一致したものだけ入れている(21件)
- `python3 scripts/yt_daily.py`: 全チャンネルの公式RSSを見て、直近7日の新着(説明文つき)を `inbox/youtube/日付.json` に足す。断られたら30秒・90秒待ってやり直し、それでも見られないチャンネルは理由つきで記録(翌日また見る)。見た動画は `inbox/youtube/seen.txt` に足す
- `python3 scripts/yt_fetch.py --retry-queue` を呼ぶと、この確認も一緒に動く(引き抜き・お金の流れの調査は元から呼んでいるので、プロンプトを変えなくても毎回通る)。止めるときだけ `--no-daily`
- 最後に「YouTube確認: ○/○チャンネル、新着○本」の1行が出る。調査の notes と報告にそのまま書く
- `scripts/watchdog.py` が毎朝 `inbox/youtube/` に今日のファイルがあるか確かめる
- 字幕はクラウドからロボット確認で断られやすいので、RSSの説明文と報道を使う(断られ方をごまかす工夫はしない)

## ポッドキャスト・手がかりのまとめ・Gemini(2026/11/21追加)
- Spotifyには公開RSSがないので、同じ番組の公開RSS(Apple Podcastsの検索で配信元を調べたもの)を使う。一覧は `inbox/podcast_feeds.txt`(20番組。日本語は今のところ Rebuild だけ)
- `python3 scripts/pod_daily.py`: 新着エピソードのタイトル・説明文・日付を `inbox/podcasts/日付.json` に足す(音声の文字起こしはしない)。見られない番組は理由つきで記録して翌日また見る
- `python3 scripts/media_digest.py`: 動画・番組の新着から、移籍・出資などの言葉と会社名があるものを `inbox/media/日付.md` にまとめる。**手がかりなので、出典を開いて確かめてから** inbox/moves・money に足す
- `yt_fetch.py --retry-queue` で上の3つが一緒に動く
- Geminiの調査(`gemini_research.py`)は、最新の手がかりのタイトルをプロンプトに添える(探すのはGemini、事実は検索で別の出典を確かめる)
- 配信元ホストが環境の許可に無いと見られない(2026/11/21に5つを許可して、20番組すべて見られた。以前は 20VC・All-In・Dwarkesh・Latent Space・Odd Lots・Rebuild は2026/11/21時点で未許可。許可すれば自動で見られる): rss.libsyn.com, apple.dwarkesh-podcast.workers.dev, podcast.latent.space, www.omnycontent.com, feeds.rebuild.fm
- 日本語のYouTubeは NewsPicks・ReHacQ・PIVOT・テレ東BIZ・日経・ソフトバンクグループを足した(計27)

## 過去の動画をさかのぼる(2026/11/21追加)
- 公式RSSは直近15本までなので、`python3 scripts/yt_backfill.py [--leads]` がチャンネルの「アップロード一覧」の公開ページから各チャンネル最新100本(動画ID・題名・おおよその古さ)を読み、`inbox/youtube/backfill/日付.json` に足す(足すだけ。取った動画は飛ばす)。2026/11/21の試運転で30/30チャンネル・2,885本。説明文は取らない(題名と会社名が手がかり。確かめは別の出典で)
- `--leads` を付けると、移籍・出資の言葉と会社名がある題名だけ表示する
## 日本語・アジアの情報源を追加(2026/11/21)
- ポッドキャスト16番組を `inbox/podcast_feeds.txt` に追加(計35)。日本のVC・スタートアップ(VIVA VC、XTech Ventures、スタートアップ投資TV、令和スタートアップ、Startup Now、川邊の会食、Off Topic、海外スタートアップレポート)、経済ニュース(日経ビジネス、NewsPicks)、アジア(SEA of Startups、Forbes India、韓国の스타인・와우레터、The New Playbook)。Apple Podcastsを国別(jp・kr・tw・cn・in・id・sg)に検索して選んだ。過去120日分(323本)を `pod_daily.py --days 120` で記録
- `media_digest.py` の会社名リストに日本・アジアの名前を足した(手がかり用。足すだけ)
- 確かめて足せたもの: movus technologies のシリーズB(出資1件、PR TIMESの会社リリースで確認)
- **まだ見られないもの(環境の許可に無いホスト)**:
  - ポッドキャスト: api.robotstart.jp(10分でわかるスタートアップ・資金調達ニュース)、hiromaeda.com(前田ヒロ)、www.radionikkei.jp(耳でわかるビジネステック)、rss.listen.style(Catalyst)、feed.pod.co(BRAVE Southeast Asia Tech)、feed.firstory.me(創創燒 TVCA ほか台湾)、feeds.captivate.fm(Prime Venture Partners)
  - 決算資料(IR): www.jpx.co.jp、www.release.tdnet.info、disclosure2.edinet-fsa.go.jp、api.edinet-fsa.go.jp、www.hkexnews.hk、dart.fss.or.kr、mops.twse.com.tw、www.bseindia.com、www.sgx.com、group.softbank
  - 記事: techinasia.com、e27.co、startup-db.com、entrackr.com
  - 許可済みで使えるもの: prtimes.jp、thebridge.jp、dealstreetasia.com、kr-asia.com、inc42.com、nikkei.com

### 許可後の確認(2026/11/21 夕)
- 追加で許可された19ホストのうち、読めた: api.robotstart.jp、www.radionikkei.jp、rss.listen.style、feed.pod.co、feed.firstory.me、feeds.captivate.fm、www.jpx.co.jp、www.release.tdnet.info(適時開示)、www.hkexnews.hk、mops.twse.com.tw、www.bseindia.com、www.sgx.com、www.techinasia.com、startup-db.com、entrackr.com。番組7つを足して計42番組(41が読めた)
- まだ読めない: dart.fss.or.kr(空の応答)、group.softbank(断られた)、disclosure2.edinet-fsa.go.jp(サイト側が403)、api.edinet-fsa.go.jp(転送先を確認中)
- 前田ヒロは `www.hiromaeda.com` に転送されるため、その許可が要る(URLは www に直した)
- 決算資料(IR)の取り込みの道具は、まだ作っていない(次の作業)
## 過去の動画をさかのぼる(2026/11/21追加)
- RSSは最新15本までなので、`python3 scripts/yt_deep.py` で各チャンネルの「アップロード一覧」(再生リスト UU+チャンネルID)の公開ページから直近100本(タイトル・長さ・おおよその投稿時期)を読む。30チャンネルで約2900本、約3か月〜1年分。結果は `inbox/youtube/deep/日付.json`(見た動画は `deep/seen.txt`)
- 説明文は取れない(動画ページはロボット確認で断られる)。タイトルは手がかりなので、報道・公式で確かめてから inbox/moves・money に足す
- 100本より先(続きの読み込み)は、YouTubeの内部APIを使うことになるので行っていない
- 新しい許可ドメインは不要(www.youtube.com は許可済み)

## PCのブラウザで文字起こしを読む(2026/11/21追加)
- クラウドからは字幕が取れないが、祐真さんのPCのブラウザ(ログイン不要)では、YouTubeの動画ページで「概要欄を開く → 文字起こしを表示」で本文が読める。ページ内の `transcript-segment-view-model` が1行ずつの文字起こし。章立ては動画ページのデータ(chapterRenderer)に入っている
- 読むときは、移籍・買収・出資の言葉(acquire / joined / led by / raised など)で絞り、出てきた発言は必ず報道・公式で確かめてから `inbox/` に足す(文字起こしだけでは足さない)
- Apple Podcastsの番組ページ(podcasts.apple.com)はログイン不要で、直近の回の概要まで読める(文字起こしはない)
- この方法で2026/11/21に確かめて足したもの: `inbox/money/2026-11-21-pc-media.json`、`inbox/moves/2026-11-21-pc-media.json`
- 2026/11/21: `yt_daily.py` の最後に `yt_backfill.py` を自動で呼ぶようにした(毎日、新しく見つかった過去動画だけ足す。失敗しても毎日の確認は止まらない。見られなかったチャンネルは翌日また見る)

## 出資の候補を説明文から拾う(2026/11/21追加)
`python3 scripts/media_money_candidates.py [--days 30]` が、番組・動画の説明文から「○○が△ドル調達」「シリーズB」などの具体的な文だけを `inbox/media/candidates-日付.md` に書く。すでに inbox/money にある会社は飛ばす。相関図には入れない。確かめる人が出典の記事を開き、日付・金額・リードを確かめてから inbox/money に足す。

## PCが止まった日はクラウドが代わりに拾う(2026/11/23追加)
- YouTube確認・ポッドキャスト確認はPC側の予定作業。その日の記録(`inbox/youtube/日付*`・`inbox/podcasts/日付*`)が7:26+90分を過ぎても無いとき、`python3 scripts/watchdog.py --catchup` がクラウドで `yt_daily.py`・`pod_daily.py`・`media_digest.py` を代わりに動かす(公式RSSと公開ページだけを読むので、クラウドで動く)
- 代わりに拾った記録のJSONには `filled_by: cloud-catchup` の印が付く。見張り役の記録(`inbox/watchdog/`)の最後にも「クラウドでの代行」として出る
- すでに今日の記録があれば何もしない。足すだけで消さない。PCの動画の文字起こしなど、PCでしか読めないものは代行できない
- 見張り番の定期タスクの実行コマンドは `python3 scripts/watchdog.py` を `--catchup` 付きにする
- 2026/11/23の試運転: 30/30チャンネル・新着11本、42/42番組・新着1本を拾えた

- 2026/12/23: `scripts/media_health.py` が `yt_daily.py` の最後に動き、`inbox/youtube/health.json` に毎日(確かめ待ち一覧の件数・2日以上続けて見られないチャンネル/番組)を足す(同じ日は置き換え)。見張り役が読んで、続けて見られないものがあれば「注意」で出す

- 2026/12/24: `yt_backfill.py --pages N`(100本より先を続きのページでN回分たどる)を足した。毎日の `yt_daily.py` は `pages=1`。同じ日に古さの読み取り(`approx_date`)が「3 months ago」の長い書き方を読めず全部「今日」になっていた不具合を直した

- コミット名の本数(2026/12/29追加): add の前に `git commit -m "$(python3 scripts/media_commit_msg.py)"` で、新着の本数が入った名前が出る(読むだけ)。
