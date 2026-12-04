# 自分の会社のCEOを、出資者に譲った。その数か月後、同じ人は次の会社を始めた: Tenstorrent、Taalas、そしてAMDへ戻るまで

状態: 下書き(投稿はしていません)。段階式の深掘り(docs/deep_research.md)で作った版。材料は事実カード(facts.jsonl、40枚)だけ。
確かさ: 公式発表・会社の公式ページは「公式」。経歴や売却額の多くは報道(Fortune・The Logic・The Recursiveなど)で、本文中に書きました。★は事実カードにない・未確認のところ。

---

2026年8月6日、AMDは、AI推論用の専用チップを作るスタートアップTaalas(本社トロント、2023年創業)を買収する最終契約に達したと発表しました。Taalasの共同創業者でCEOのバイチ氏は、「AMDに加わることで、規模・技術の人材・世界への広がりが得られる」と述べています(AMDの発表)。

カナダの報道サイトThe Logicは、この買収をバイチ氏にとっての「古巣への帰還」と書きました。バイチ氏はキャリアの多くをAMDで過ごしたあと、チップのスタートアップを興した人だからです。

この記事は、ニュースの要約ではなく、バイチ氏の仕事の線をたどります。AMDで出会った人、自分の会社のCEOを出資者に譲った時期、そこから次の会社を始めるまでの間隔、そして「約29億ドル」という売却額がどこまで確かなのか。分かったことと、まだ分からないことを分けて書きます。

## 1. 仕事の線: AMD、Nvidia、そしてAMD

Fortuneの2021年1月の記事は、バイチ氏がAMDで10年超チップの設計をしたと書きます。NvidiaとVLSIでも働いたそうです。同じFortuneの2021年5月の記事は、少し違う順番で書いています。ユーゴスラビア時代のセルビアで育ち、高校はモスクワ。1985年にカナダへ移って電気工学を学び、シリコンバレーでチップの仕事に就き、VLSIとNvidiaを経て、2014年にAMDに移った、という流れです。(この2つの記事は「AMDで10年超」と「2014年にAMDへ」で、年数が合いません。どちらかの数え方が違うのか、本文からは分かりません。★)

MIT Technology Reviewのイベントの登壇者紹介(2022年)では、バイチ氏はTenstorrentのCEOで、2016年に共同創業。創業前は、AMDでIC設計・アーキテクチャのディレクター、Nvidiaでシニア・アーキテクトを務めた、とあります。

AMDでの出会いが、この話の芯です。Fortuneによると、バイチ氏は2014年にAMDに移り、そこでジム・ケラー氏と出会い、ケラー氏の下で働きました。ケラー氏はその後Teslaへ移り、バイチ氏は自分の考えをもとに起業します。

## 2. Tenstorrentの始まりと、出資者から社長・CEOになったケラー氏

The Logicによると、バイチ氏は2016年3月、トロントでTenstorrentを創業しました。公式の説明では、共同創業者はバイチ氏のほか、イワン・ハマー氏とミロシュ・トラジコビッチ氏です。

Fortuneの2021年5月の記事は、創業の資金の話を伝えています。ケラー氏は、バイチ氏が「何かすごいもの」を思いついたら創業資金を出すと励ましていました。バイチ氏は機械学習向けのチップの試作品を作り、「大きな茶色のぼろ箱」に入れてTeslaのケラー氏に見せ、初めの出資が決まったそうです。ケラー氏は理由を、「彼と仲間が1年地下室で技術を作る姿は面白いと思ったから、でもある」と、冗談めかして語っています。The Logicも、ケラー氏を最初の個人出資者と書いています。

2021年1月、ケラー氏はTenstorrentに社長・CTO・取締役として加わりました(Tom's Hardware)。そのときバイチ氏はCEOのままでした。バイチ氏は、ケラー氏の加入を「設計・文化・組織づくりのどれでも優れた人は、ほかにいない」と述べています(SiliconANGLE)。

## 3. 役割の入れ替えと、一歩引くまで

| 時期 | できごと | 確かさ |
|---|---|---|
| 2016年3月 | バイチ氏がトロントでTenstorrentを創業 | 報道(The Logic) |
| 2021年1月 | ケラー氏が社長・CTO・取締役として加わる。バイチ氏はCEOのまま | 報道 |
| 2023年1月 | ケラー氏がCEO、バイチ氏が社長兼CTOに。LinkedInで2人が発表 | 報道(BetaKit・The Logic) |
| 2023年4月 | バイチ氏は常勤の役割から一歩引き、助言役として残る | 公式 |
| 2023年8〜9月 | バイチ氏がTaalasを始める | 報道(The Recursive) |

役割を入れ替えた時期は、記事によって書き方が違います。BetaKitとThe Logicは2023年1月、The Recursiveは「2023年の初め」で、Tenstorrentの公式発表も「今年、役割を入れ替えた」と書いています。ほかに「2022年10月」とする情報もありましたが、本文で確かめられなかったので使っていません。

2023年4月の公式発表では、バイチ氏は常勤の役割から退き、助言役として会社に残るとされました。バイチ氏は「地下室の思いつきから、本格的な会社になるまでを見られたのは、すばらしい成果」と述べ、ケラー氏は「いまのTenstorrentにしてくれたことに深く感謝している」と述べています。新しい取り組みを探すとも書かれていました。同じ日、Intelから来たラジャ・コドゥリ氏が取締役会に加わりました。このころ会社は従業員がほぼ300人でした。

つまり、出資者として迎えた人にCEOを渡し、4月に退いたあと、Taalasを始めたのは同じ年の8〜9月です。4月から数えて約4〜5か月でした(筆者の数え方)。

## 4. Taalasと、お金の線

The Recursiveによると、Taalasは2023年の創業後はトロントで静かに活動し、2024年3月に姿を現して、2つの回で合計5,000万ドルの調達を発表しました。主導はピエール・ラモンド氏とQuiet Capitalです。2026年2月にはシリーズAで1.69億ドルを調達しました(Fidelity・Quiet Capital・Fifth Quarter Ventures・ラモンド氏)。

幹部は、Tenstorrentの身近な人たちから集めました。共同創業者でCOOのレイラ・バイチ氏(AMD/ATIの元上級エンジニアリング管理職)と、共同創業者でCTOのドラゴ・イグニャトビッチ氏(AMDの元上級設計エンジニア)です。

欧州で唯一の出資者になったFifth Quarter Ventures(ベオグラード)のゼネラル・パートナー、ティホミル・バイチ氏は、2020年にセルビア起業家の団体を通じて、当時Tenstorrentを率いていたバイチ氏と出会ったといいます。投資の理由は「モデルの構造は収れんしていく。推論では速さとトークン当たりの費用が汎用性より重要」という見立てで、これは出し手の側の説明です。

Taalasの考え方は、Taalas公式サイトの言葉では「AIモデルをすばやく専用のシリコンに変える基盤をつくる」ことです。できあがるチップはソフトウェア版より1,000倍効率的だと主張しています(会社の主張)。The Recursiveによると、最初の試作チップHC1は6ナノメートルで、MetaのLlama 3.1 8Bを、1ユーザーあたり毎秒約1万7,000トークン、消費電力は約200ワットで動かしました(報道ベース)。

## 5. 売却額は、どこまで確かか

AMDの発表(公式)が伝えているのは、買収の最終契約に達したこと、Taalasの技術部門がAMDのAIグループに入ることです。金額は公表されていません。StorageReviewも「金額などの条件は公表されていない」と書きます。

金額は報道だけです。Tech.euは約29億ドルの取引と書き、The Recursiveは、現金と株式で評価額は約29億ドル、うち約14億ドルは条件付きの支払いで、2026年11月に完了したと書きます。The Recursiveは「正確な最終価格は公式には未確認」と明記しています。検索結果の要約には、完了日を11月17日とするものもありましたが、本文を読めなかったので、ここでは使いません(★)。

つまり「29億ドルで売った」とは言い切れません。約29億ドルは報道の数字で、そのうち約14億ドル(おおよそ半分)は、条件が満たされて初めて支払われるものと書かれています(「約半分」は筆者の計算)。

## 6. 読み取れること(筆者の読み取りです)

- バイチ氏の線は、AMD→Nvidia→AMD→Tenstorrent→Taalas→AMDと、同じ会社に何度も戻っています。そして節目に、AMDで知り合った人が出てきます。ケラー氏(最初の出資者、のちのCEO)、コドゥリ氏(AMDでバイチ氏とケラー氏の両方と働き、Tenstorrentの取締役になった)、Taalasの共同創業者2人(AMD出身)です。
- 自分の会社のCEOを、出資者に渡すという選び方は、珍しく見えます。ただ、理由は公式には「技術に全力を注げる」(BetaKit。LinkedInの発表)と「新しい取り組みを探す」だけで、それ以上は分かりません。
- 売却先が、バイチ氏自身が長く働いた会社だったことは事実ですが、それが条件や交渉にどう影響したかは、材料がありません。

## 7. まだ分かっていないこと

- バイチ氏本人のXやLinkedInでの発表。(@LjubisaBajicというXのアカウントは別人の可能性が高く、使っていません)
- AMDに加わったあとの、バイチ氏の役職。
- Taalasの創業が8月か9月か。
- AMDの開示書類(8-K・10-Q)での、買収額・完了日・条件付きの支払いの中身。
- 「AMDで10年超」と「2014年にAMDへ」という、Fortuneの2つの記事の食い違い。

投稿の前に、出典のページはご自身で開いて確かめてください。

<!--SOURCES-->
## 出典
- Fortune(2021-01-06)(報道) https://fortune.com/2021/01/06/former-intel-and-apple-design-star-jim-keller-joins-a-i-chip-startup/
- Fortune(2021-05-21)(報道) https://fortune.com/2021/05/21/tenstorrent-a-i-chips-nvidia-keller-funding/
- MIT Technology Review イベントの登壇者ページ(2022)(報道) https://event.technologyreview.com/future-compute-2022/speaker/398816/ljubisa-bajic
- The Logic(2026-08)(報道) https://thelogic.co/news/amd-acquires-taalas-canada-ai-hardware/
- SiliconANGLE(2021-01-06)(報道) https://siliconangle.com/?p=535747
- The Recursive(2026-11-23)(報道) https://www.therecursive.com/taalas-acquisition-amd-ai-silicon/
- Tom's Hardware(2023-04-06)(報道) https://tomshardware.com/news/raja-koduri-joins-tenstorrent-bod
- Wikipedia「List of unicorn startup companies」(報道) https://en.wikipedia.org/wiki/Tenstorrent
- Tenstorrent公式「About」(2026-11-30に確認)(公式) https://tenstorrent.com/about
- Taalas公式サイト(2026-11-30に確認)(公式) https://taalas.com
- AMD公式プレスリリース(2026-08-06)(公式) https://ir.amd.com/news-events/press-releases/detail/1296
- StorageReview(2026-08)(報道) https://www.storagereview.com/news/amd-to-acquire-taalas-the-toronto-startup-building-silicon-around-one-model
- Tech.eu(2026-11-23)(報道) https://tech.eu/2026/11/23/amd-acquires-ai-chip-startup-taalas-for-29b-to-advance-ai-inference-technology/
- Tom's Hardware(2021-01-06)(報道) https://www.tomshardware.com/news/ex-intel-and-amd-chip-architect-jim-keller-joins-ai-startup-tenstorrent
- BetaKit(2023-01)(報道) https://betakit.com/tenstorrent-swaps-ceos-as-apple-amd-intel-alum-takes-helm-of-ai-chip-unicorn/
- The Logic(2023-01)(報道) https://thelogic.co/briefing/tenstorrent-names-chip-veteran-as-ceo-hires-coo-from-google/
- Tenstorrent公式ニュースルーム(2023-04)(公式) https://tenstorrent.com/newsroom/raja-koduri-joins-tenstorrents-board-of-directors-cto-ljubisa-bajic-scales-back-his-role
- fourweekmba(2026-11、検索結果の要約)(報道) https://fourweekmba.com/ai-amd-closes-taalas-days-after-world-labs-11-1b-in-two-deals/
