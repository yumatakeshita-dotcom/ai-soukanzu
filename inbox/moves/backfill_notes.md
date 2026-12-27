# さかのぼり調査の手順の追記(2026-12-23)
- 通常の検索で出ない月は、WebSearch を mode "extended" にして、会社名・人名など具体的な言葉で探す(別の作業で通常検索に出なかった記事が見つかった)。
- 公式ブログ(OpenAI・Google・Meta・Anthropic・Microsoft・Nvidia)の人事発表ページを直接開いて探す。
- 再調査の対象: 2023-10(検索で拾えず)。その次に 2023-09 を同じ方法で。
- 本文を開いて確かめられたものだけ足す(推測しない)。

# 追記(2026-12-24)
- 検索の言葉は「月」ではなく、人名・会社名・役職で具体的に(例: "Mustafa Suleyman Microsoft AI 2024-03")。月だけで探すと2026年の記事ばかり出る。
- 公式の人事発表は各社のニュースページ(openai.com/news、anthropic.com/news、blog.google、about.fb.com/news、blogs.microsoft.com、nvidianews.nvidia.com)を直接開き、日付で探す。
- 2023-10・2023-09 は通常検索・extendedとも月指定では拾えなかった(2026-12-24)。次は人名指定で試す。
- 新着YouTubeはCNBCなど経済番組が多く、移籍の話は少ない。タイトルに人名と会社名があるものだけ開く。

# 追記(2026-12-25)
- 月だけ・役職だけでは当たらない。「その月に知っている移籍の人名+会社名」で探すと当たる(2023-09は Panos Panay で発見)。公式ブログの人事ページは直接取れないことが多いので、CNBC・Engadgetなど本文が読める報道で確かめる。
- 当たりやすい手順: ①その月の大きな移籍を記憶・Wikipediaの人物ページ(年表)から候補にする ②「人名 会社 joins/leaves 年月」で検索 ③CNBCなど本文を WebFetch で開いて日付・役職を確認 ④本文が読めない2媒体目は note に「本文未確認」。
- 2023-08 の候補の例: Dave Limp(Amazon退任→Blue Origin、発表は別月に注意)、Inflection・Mistral関連。2023-07以前は Wikipedia の会社・人物ページの「2023年」の節も手がかりにする。
- 適時開示の役員人事は scripts/ir_moves_auto.py が、相関図にある会社のぶんを表から自動で inbox/moves/日付-ir-auto.json に足す(1通りに読めた行だけ。読めない行は inbox/ir/moves_todo-日付.md に残るので、毎回それを見て手で足す)。
- (2026-12-25) ir_moves_auto.py は ir_watch.py の最後に自動で動く(毎朝の手順0bの中)。日本の人事係(火・金8:14、inbox/moves/日付-jp-hr.json)と同じ人・同じ会社が既にあれば足さない(名前+会社名で照合)。香港(HKEX)は、名前が1人だけで辞任か就任のどちらか1種類のときだけ自動、それ以外は inbox/ir/moves_todo-日付.md に残る。

# 追記(2026-12-27) 引き継ぎ
- さかのぼりは2か月続けて空振り(2023-10・2023-09・2023-08)。**月ごとに探すのをやめ、人名リストから先に当たる方式にする。** 手順: ①Wikipedia の「OpenAI」「Anthropic」「DeepMind」「Meta AI」「xAI」「Mistral」などの人物・沿革の節から、2023年の入社・退社・就任の人名と月を拾って一覧にする ②その人名+会社名で検索し、CNBC・Engadget など本文が読める報道で日付と役職を確かめる ③月ごとの空振りは backfill.txt に「0件」と書くだけにして、人名リストの上から順に進める。進み具合は backfill.txt の最後に書く。
- 2023-08 は 0件で済み(Dave Limp は Amazon→Blue Origin でAI企業外)。次は人名リスト方式で 2023-07 から。
- SGX(シンガポール取引所)は自動取得を相手側が断る(403)。**回避しない。** 代わりに、各社のIR(投資家向け)ページと報道(Business Times、The Edge Singapore など)で確かめる。対象は相関図にあるシンガポール上場の会社の役員人事・出資・買収。確かめた本文だけ inbox/moves・money に足し、読めなければ足さない。ir/status.json の sgx ok:false は報告に1行書くだけでよい。

# 追記(2026-12-28) 毎朝の手順(人名指定方式・SGX)
- 2023-06以前のさかのぼりは、月で探さず「人名+会社名」で探す。毎朝の手順: ①Wikipediaの会社・人物ページ(2023年の節)や記憶から、その月の入社・退社・就任の人名を3〜5人挙げる ②相関図(site/index.html)と inbox/moves に既にいるかを grep で確かめる ③いない人だけ「人名 会社 joins/left 年月」で検索し、本文が読める報道で日付・役職を確認 ④見つからなければ backfill.txt に「0件」と書くだけ。
- 2023-06は人名指定で Mistral創業チーム(Mensch=2023-05にDeepMind退社)を発見。Lample・Lacroixの移籍元(Meta)は本文未確認なので次回に確かめる。
- SGX: 取引所側が断るので回避しない。各社の公式IRページ(Singtel・Keppel)を試したが、Singtelのメディアページは中身が動的で一覧が読めず、KeppelのニュースURLは404(2026-12-28)。**今は「見られない」**と記録して終わり。報道(Business Times・The Edge Singapore)を使う場合は、本文が読めたものだけ足す。
