# Armの社名は、なぜ「Acorn」から「Advanced」に変わったのか: 名前に残ったAppleとの関係

状態: 下書き(投稿はしていません)。段階式の深掘り(docs/deep_research.md)で作った版。材料は事実カード(facts.jsonl、35枚)だけ。
確かさ: 2016年のソフトバンクによる買収の部分だけ公式発表(公式)で確かめました。それ以外はほとんどWikipediaの記述で、本文では「Wikipediaによると」と書いています(一次資料での確認はまだです)。★は未確認のところ。

---

携帯電話の市場で大きなシェアを持つとされる会社、Arm。この名前は、もともと「Acorn RISC Machine」の略でした。それが1990年に会社として独立するとき、「Advanced RISC Machines」に変わります。変えた理由は、Appleでした。

Wikipediaによると、Armの開発者スティーブ・ファーバー氏は、会社が1990年につくられたとき、ARMの意味が「Acorn RISC Machine」から「Advanced RISC Machines」に変わったのは、Appleが競合する会社の名前を社名に入れたくなかったためだと説明しています(ファーバー氏本人の発言を、一次資料では確かめていません。★)。

この記事は、その名前の裏にある、Acorn・Apple・VLSIの関係をたどります。

## 1. 「Acorn」という名前の由来も、Appleだった

まず元の名前から。Wikipediaによると、Acornという社名は、最初の製品(1979年1月)が「拡張でき、成長を志向する」ものだったことに加え、電話帳でApple Computerより前に載るという利点もあったために選ばれました。

つまりAcornは、最初からAppleを意識した名前でした。そして11年後、今度はAppleの都合で、その名前が会社の略称から外れることになります。

## 2. 自分たちで作るしかなかった(1983年)

AcornはBBC Micro(英国の教育用コンピューター)のCPUの代わりを探して、既存のプロセッサを調べましたが、合うものがありませんでした。米国のカリフォルニア大学バークレーのRISC(命令を単純にして速くする考え方)の論文に触発され、自分たちで設計することにしました。1983年10月にRISCの研究計画を始め、1987年までに500万ポンドを使いました(Wikipedia)。

きっかけの1つは、米国のWestern Design Centerを訪ねたことでした。技術者のファーバー氏とソフィー・ウィルソン氏は、ごく小さな会社が6502(当時のCPU)を改良しているのを見て、巨大な設備がなくても自分たちで設計できると確信したそうです。ウィルソン氏が命令セットを設計し、BBC BASICで動く模擬プログラムを書いて、技術者たちに方向が正しいと納得させました。

最初のチップは、VLSI Technologyが1985年4月26日につくり、一度で動きました。開発は極秘で、1985年にOlivettiがAcornの支配株を買う交渉をしたとき、開発チームの存在は交渉が終わるまで知らされなかったといいます。

## 3. なぜAppleが出てくるのか(1990年)

| 時期 | できごと |
|---|---|
| 1986年 | ARMの最初の商用の使い方は、BBC Microの第2プロセッサ。1987年にARM搭載のAcorn Archimedesが出る |
| 1990年 | Appleの研究グループが、実験機「Möbius」にARMを使う。Möbiusは止まったが、Apple社内でARMの認知が広がった |
| 1990年 | AppleのNewton(携帯型の情報機器)向けに、低消費電力のプロセッサが必要だった |
| 1990年11月12日 | Widelogic Limitedとして設立(12月3日にAdvanced RISC Machines Limitedへ改名)。Acorn・Apple・VLSIの合弁 |
| 1991年 | ロビン・サクスビー氏が最初のCEOに |

Wikipediaの「Apple Newton」の項目によると、Newton部門の副社長ラリー・テスラー氏は、グラフィックスの処理に高度で低電力のプロセッサが要ると考え、Acornの共同創業者ハーマン・ハウザー氏を見つけて、Advanced RISC Machines(現Arm)を組み立てたと書かれています。

出資の中身は、Wikipediaによると、Acornが12人の社員、VLSIが設計ツール、Appleが300万ドルでした。ただし、サクスビー氏の項目では、Appleの出資は150万ドルと書かれていて、食い違っています(どちらが正しいか未確認。★)。

## 4. 「売る」のでなく「ライセンスする」

最初のCEOになったサクスビー氏は、Acornの技術者12人を連れて新会社に入り、プロセッサを売るのでなく「ライセンスする」モデルを導入したと、Wikipediaは書きます。携帯電話の市場で95%のシェアにつながったとも書いています(この数字の出典は未確認。★)。VLSIは最初のライセンス先でもありました。

## 5. 持ち株はどう動いたか

- 1996年: AcornとApple Computerが、それぞれARMの株式の43%を持っていました。
- 1998年: 上場(IPO)のときに、社名が「ARM Holdings」に変わりました。
- 1999年2月4日: CNETによると、AppleがARM Holdingsの200万株を3,600万ポンド(5,900万ドル)で売りました。それでもAppleは14.8%を持ち、時価は1.31億ポンド(2.15億ドル)でした。

その後、2016年7月18日にソフトバンクグループがArmの買収を発表します(公式発表)。1株1,700ペンスの現金で、買収価格は約240億ポンド(約310億米ドル)、希薄化後の株式で計算すると約243億ポンドです。2016年7月15日の終値に対し約43.0%の上乗せでした。Armの英国の従業員を5年で少なくとも2倍にし、独立した事業として残す意向も示しています。

2020年9月13日にはNvidiaが400億ドルでの買収を発表しましたが、規制当局の反対などで2022年2月に取引は壊れました(Wikipedia)。2023年9月14日にナスダックに上場し、48.7億ドルを調達、評価額は545億ドルでした。上場後もソフトバンクグループが約9割を持ちます(Wikipedia)。

## 6. 読み取れること(筆者の読み取りです)

- 名前を決めたのは、技術より関係でした。Acornは電話帳でAppleの前に載るために名前を選び、Appleは自社の競合の名前を社名に入れたくなかった。2つの出来事は、同じ「Appleとの距離」でつながっています。
- 1990年のArmは、1社では出せなかった技術に、複数の会社の出資を集めた形でした。のちに「ライセンスする」会社になった理由の一部は、この最初の株主構成にあるのかもしれません(これは筆者の想像で、材料はありません。★)。
- 1996年にAcornとAppleは、英国の教育市場向けの合弁Xemplarもつくっています。Wikipediaは「ありえない組み合わせ」「便宜的な結婚」と書きました。

## 7. まだ分かっていないこと

- ファーバー氏本人の話(社名の理由)。Computer History Museumにウィルソン氏の口述記録(2012年、27ページ)がありますが、目録だけで本文は読めていません。
- Appleの最初の出資額(300万ドルか150万ドルか)。
- Arm自身の公式の社史。arm.comの会社紹介のページは、読めませんでした。
- 1998年の社名変更を伝えたBusiness Wireの記事(本文は読めていません)。

投稿の前に、出典のページはご自身で開いて確かめてください。

<!--SOURCES-->
## 出典
- Wikipedia「Acorn Computers」(報道) https://en.wikipedia.org/wiki/Acorn_Computers
- Wikipedia「Arm Holdings」/「Acorn Computers」(報道) https://en.wikipedia.org/wiki/Arm_Holdings
- Wikipedia「Hermann Hauser」(報道) https://en.wikipedia.org/wiki/Hermann_Hauser
- Wikipedia「Apple Newton」(報道) https://en.wikipedia.org/wiki/Apple_Newton
- Wikipedia「Robin Saxby」(報道) https://en.wikipedia.org/wiki/Robin_Saxby
- Wikipedia「VLSI Technology」(報道) https://en.wikipedia.org/wiki/VLSI_Technology
- CNET(1999-02-04)(報道) https://www.cnet.com/tech/tech-industry/short-take-apple-sells-arm-shares/
- Wikipedia「Steve Furber」(報道) https://en.wikipedia.org/wiki/Steve_Furber
- Wikipedia「Sophie Wilson」(報道) https://en.wikipedia.org/wiki/Sophie_Wilson
- Wikipedia「Larry Tesler」(報道) https://en.wikipedia.org/wiki/Larry_Tesler
- ソフトバンクグループ公式発表(2016-07-18)(公式) https://group.softbank/en/news/press/20160718
- Arm公式発表(2016-07)(公式) https://www.arm.com/ja/company/news/2016/07/recommended-acquisition-of-arm-holdings-plc-by-softbank-group-corp
- Computer History Museum「Wilson, Sophie oral history」(報道) https://www.computerhistory.org/collections/catalog/102746190
