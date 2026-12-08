# 12億ドルを集めたのは、DECから27年つづいた4人組だった: ジェフ・ディーン氏らのDiscovery Loopと、お金の出し手の顔ぶれ

状態: 下書き(投稿はしていません)。段階式の深掘り(docs/deep_research.md)で作った版。材料は事実カード(facts.jsonl、44枚)だけ。
確かさ: 会社の公式サイト・本人のXは「公式」「本人」。出資の中身や人物の経歴の多くは報道(TechCrunch・The Next Web・Wikipediaなど)で、本文中に書きました。★は事実カードにない・未確認のところ。

---

2026年12月2日、ジェフ・ディーン氏は、新会社Discovery Loopが12億ドルのシード(最初の資金調達)を終えたと発表しました。主導はRadical VenturesとKhosla Ventures。ほかにLightspeed、Kleiner Perkins、Doerr Capital、そしてGoogleの親会社Alphabetが入り、200人超の個人も出資しました(TechCrunch)。

金額だけを見れば「大型の資金調達」のニュースです。この記事では、お金の出し手と創業した4人が、それぞれどんな線でつながっているかを見ます。評価額のように分からない部分は、分からないと書きます。

## 1. 4人は、Googleより前から、あるいはGoogleの中で、ずっと一緒だった

Discovery Loopの創業者は4人。ディーン氏(CEO)、サンジェイ・ゲマワット氏、クオック・レ氏、オリオル・ヴィニャルス氏(CTO)です(本人のXの自己紹介)。

| 時期 | できごと | 確かさ |
|---|---|---|
| Google入社前 | ディーン氏・ゲマワット氏が、DECの近くの研究所で協力を始める | 報道(Wikipedia) |
| 1999年 | ディーン氏がGoogleに入り、ゲマワット氏が続く | 報道 |
| 2011年 | Google Brainが生まれ、レ氏は創設メンバー、ディーン氏は2012年にリーダー | 報道 |
| 2014年 | seq2seq論文(サツケバー氏・ヴィニャルス氏・レ氏) | 報道(論文目録で確認) |
| 2015年 | 蒸留の論文(ヒントン氏・ヴィニャルス氏・ディーン氏) | 報道(論文目録で確認) |
| 2026年8月5日 | ディーン氏が約27年で去ると発表。4人でDiscovery Loopを立ち上げ | 報道 |
| 2026年12月2日 | 12億ドルのシードを発表 | 報道 |

ディーン氏とゲマワット氏の関係は、Wikipediaによると、Googleに入る前のDECの研究所に遡ります。DECがCompaqに買収されたあと、ディーン氏が新しい検索会社Googleに入り、ゲマワット氏が1999年に続きました。

ヴィニャルス氏は8月5日にXで「13年前、ディーン氏との短いメールのやりとりでGoogleに来た」と書いています(Wikipediaの引用)。4人の間をつなぐのは、会社の役職でなく、論文の共著でした。2014年のseq2seq(サツケバー氏・ヴィニャルス氏・レ氏)、2015年の蒸留(ヒントン氏・ヴィニャルス氏・ディーン氏)、2016年のTensorFlow(ディーン氏とゲマワット氏を含む多数)、2017年のmixture-of-experts(シェイジア氏・レ氏・ヒントン氏・ディーン氏ら)です。Discovery Loopの公式サイトが、4人の「作ったもの」として並べる中に、蒸留とmixture-of-expertsも入っています。

## 2. Googleは、去る側であり、出し手でもある

The New Stackによると、Googleの再編で4人が去り、デミス・ハサビス氏は戦略の役割へ移りました。Googleは同時に、Discovery Loopの出資者として関わり、クラウドの計算資源も提供する形です。Analytics India Magazineも、Alphabetを創業時からの出資者に挙げています。

12月2日の資金調達にも、Alphabetが入りました。金額は公表されていません(★。Googleの出資額やクラウド契約の中身は、確かめられていません)。

## 3. 12億ドルの出し手

主導した2つの会社。Radical Venturesは、Layer 6(2018年にTD銀行が約1億ドルで買収したと報じられたAI企業)の共同創業者2人が始めた、カナダのAI特化の投資会社です(TechCrunch)。そのRadicalの公式サイトは、投資先の一番上にDiscovery Loopを置き、続けてCohere、Decart、World Labs(フェイフェイ・リー氏が創業)、Etched、Generalistなどを載せています(2026年12月6日に確認)。

Khosla Venturesの公式サイトのトップには、Discovery Loopを名指しする記述は見つかりませんでした。サイトは、ヴィノッド・コースラ氏とサム・アルトマン氏の対談動画など、OpenAIへの初期投資の考え方を載せています。

個人の出資者には、ジェフリー・ヒントン氏、ヤン・ルカン氏、ジョン・ヘネシー氏、ジェニファー・ダウドナ氏、フェイフェイ・リー氏、ラケル・ウルタスン氏、ヴィント・サーフ氏の名前が挙がります(TechCrunch)。ここに、先の論文の線が重なります。ヒントン氏は蒸留とmixture-of-expertsの論文の共著者で、2013年にGoogleに入り、2023年5月に去りました。リー氏は、Radicalの投資先World Labsの創業者でもあり、同時に個人の出資者でもあります。

ヴィニャルス氏は、Xの自己紹介に「224 VenturesのPartner」とあり、The Next Webは、ルカン氏の新しいベンチャーファンドにも加わったと書いています(同じ基金かは未確認★)。

## 4. 会社の中身と、数字の確かさ

Discovery Loopは公益法人(public benefit corporation)で、実験を提案→実行→結果の確認→やり直し、という一巡を自動化するAIをつくるといいます。まず機械学習の研究を自動化し、自分たちの技術の最適化で「最初の顧客」になると、公式サイトは書いています。

ただし、数字の多くは会社自身の主張です。

- 従業員は43人(TechCrunch。創業後に数千通の履歴書、約400回の面接を経て)。
- 「1人あたり、他で見たものの少なくとも10倍の生産性」「5,000回超の自動の改善ループ」(会社の主張。測り方の説明はない。The Next Web)。
- 評価額は非公表。Business Insiderは8月に、約100億ドルの評価額で約10億ドルを調達する交渉中と報じています(報道ベース)。

## 5. 読み取れること(筆者の読み取りです)

- 12億ドルの出し手は、投資会社、親会社だったAlphabet、そして4人とすでに論文でつながっている研究者たち、の3層に見えます。「お金」と「共著」は、別々の線ではなく、重なっています。
- 創業者が自分の手で、公式サイトに「作ったもの」を並べ、主な数字を自社で発表しているため、第三者が確かめた数字は、いまのところ少ないです。
- 同じ時期に「AIに研究させる会社」への出資が続いています。The Next Webは、2026年6月に元Anthropicの研究者2人のMirendilが2億ドル、12月2日にAmazonがLila Sciencesの研究所に最大1億ドルを使うと発表した、と書きます。

## 6. まだ分かっていないこと

- 4人が同時に去った理由(本人の説明)。
- Googleの出資額とクラウド契約の中身。
- 評価額。
- 8月にWSJ・NYT・Wiredが書いた記事の本文(読めていません)。
- 「224 Ventures」とルカン氏の基金の関係。

投稿の前に、出典の各ページはご自身で開いて確かめてください。

<!--SOURCES-->
## 出典
- Wikipedia「Jeff Dean」(報道) https://en.wikipedia.org/wiki/Jeff_Dean
- Wikipedia「Sanjay Ghemawat」(報道) https://en.wikipedia.org/wiki/Sanjay_Ghemawat
- Wikipedia「Quoc V. Le」(報道) https://en.wikipedia.org/wiki/Quoc_V._Le
- Wikipedia「Oriol Vinyals」(報道) https://en.wikipedia.org/wiki/Oriol_Vinyals
- Oriol Vinyalsの本人のX(2026-12-06に確認)(本人) https://x.com/OriolVinyalsML
- The New Stack(2026-08)(報道) https://thenewstack.io/deepmind-discovery-loop-departures/
- Analytics India Magazine(2026-08)(報道) https://analyticsindiamag.com/ai-news/jeff-dean-sanjay-ghemawat-exit-google-launch-ai-startup-to-accelerate-discoveries
- TechCrunch(2026-12-02)(報道) https://techcrunch.com/2026/12/02/jeff-deans-new-startup-discovery-loop-raises-whopping-1-2b-seed/
- The Next Web(2026-12-02)(報道) https://thenextweb.com/news/discovery-loop-1-2b-seed-jeff-dean-automate-research
- Discovery Loop公式サイト(2026-12-06に確認)(公式) https://discoveryloop.com/
- Jeff Deanの本人のX(2026-12-06に確認)(本人) https://x.com/JeffDean
- Quoc Leの本人のX(2026-12-06に確認)(本人) https://x.com/quocleix
- arXiv 1409.3215(Hugging Face論文目録で著者・日付を確認)(報道) https://arxiv.org/abs/1409.3215
- arXiv 1506.05869(Hugging Face論文目録で著者・日付を確認)(報道) https://arxiv.org/abs/1506.05869
- arXiv 1503.02531(Hugging Face論文目録で著者・日付を確認)(報道) https://arxiv.org/abs/1503.02531
- arXiv 1603.04467(Hugging Face論文目録で著者・日付を確認)(報道) https://arxiv.org/abs/1603.04467
- arXiv 1701.06538(Hugging Face論文目録で著者・日付を確認)(報道) https://arxiv.org/abs/1701.06538
- Wikipedia「Geoffrey Hinton」(報道) https://en.wikipedia.org/wiki/Geoffrey_Hinton
- Radical Ventures公式サイト(2026-12-06に確認)(公式) https://radical.vc/
- Khosla Ventures公式サイト(2026-12-06に確認)(公式) https://www.khoslaventures.com/
