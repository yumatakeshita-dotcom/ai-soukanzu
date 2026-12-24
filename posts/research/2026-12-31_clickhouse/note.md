# ClickHouseは1年で評価額が上がった。1月と12月の出資者の名簿を並べて読む

2026年12月14日、データ基盤の会社ClickHouseが5億ドルのSeries Eを発表しました。評価額は250億ドルです。2026年1月のSeries Dは150億ドルでしたから、1年が終わる前に評価額が上がっています。この記事では、出資者の名前、買収した会社、新しく取締役に入った人の経歴を並べて、どんな線が見えるかを書きます。公式ブログと報道の本文を読んで確かめたものだけを使い、筆者の読みは「読み取れること」に分けました。

## ClickHouseとはどんな会社か
ClickHouseの技術は、ロシアのYandexで2009年に始まった実験が出発点です。2012年に初めて実運用に入り、2016年にオープンソースになりました。会社としては2021年9月に米国で設立されました(Wikipedia)。2021年にYandexから独立した、とTechCrunchも書いています。ClickHouseはオープンソースで、管理つきのクラウド版を売って稼ぎます。SnowflakeやDatabricksの競合として語られます。

## 評価額と調達の流れ
| 時期 | 内容 |
|---|---|
| 2021年10月 | Series B 2.5億ドル、評価額20億ドル。Coatue Managementなどが主導 |
| 2025年5月 | Series C 3.5億ドル、評価額約63.5億ドル。Khosla Venturesが主導 |
| 2026年1月 | Series D 4億ドル、評価額150億ドル。Dragoneer Investment Groupが主導 |
| 2026年12月 | Series E 5億ドル、評価額250億ドル。Goldman Sachs Alternativesのグロースエクイティが主導 |

(出典: Wikipedia、TechCrunch、ClickHouse公式ブログ)

2026年1月のSeries Dは、報道によると前年5月の約2.5倍の評価額でした。同じ1年のうちにもう一段上がったことになります。

## 出資者の名簿を読む
Series Dの参加者は、Dragoneer、Bessemer Venture Partners、GIC、Index Ventures、Khosla Ventures、Lightspeed Venture Partners、T. Rowe Priceの助言する口座、WCM Investment Managementでした。

Series Eでは、新しい出資者はQube Research & Technologies(QRT)とArchermanCapitalです。既存の出資者にはBDT & MSD Partners、Benchmark Capital Advisors、Bessemer、Coatue、Hanabi Capital、Index Ventures、J.P. Morgan Private Capital、Lightspeed、20VC、T. Rowe Priceが並びます。

初期のIndex VenturesとBenchmark、2021年のCoatue、2025年のKhoslaやBessemer、2026年1月のDragoneerと、各回の主導役が入れ替わりながら、前の回の出資者が残っています。

## 12月に取締役会へ入った人
Series Eの発表で、Palo Alto NetworksのChairman兼CEOであるNikesh Arora氏がClickHouseの取締役会に加わった、と公式に書かれました。

Arora氏の経歴はWikipediaによると次の通りです。2004年にGoogleに入り、欧州・中東・アフリカの責任者や世界の営業・事業開発の責任者を務め、2014年にシニアバイスプレジデント兼最高事業責任者を辞めました。2014年から2016年までSoftBankの社長兼COOを務め、当時の報酬は日本の記録だったとされます。2018年6月からPalo Alto NetworksのCEO兼会長です。2025年にはUberの取締役に選ばれました。

## 1年で増えた「買った会社」の線
ClickHouseは小さな会社を何度も買ってきました。Wikipediaの一覧では、Arctype(2022年10月)、chDB(2024年3月)、PeerDB(2024年7月)、HyperDX(2025年3月)、LibreChat(2025年11月)、Langfuse(2026年1月)です。

2026年はとくに多くなりました。
- 1月: LLMの動きを見るLangfuseを、Series Dの発表と同時に買収しました。
- 9月1日: セキュリティのデータ基盤RunRevealを買収しました(検索結果で確認、条件は非公表)。
- 11月9日: ベルリンのXataを買収しました(条件は非公表)。Xataは2021年にElastic出身の創業者が始め、Index Venturesが主導する500万ドルのシードと、IndexとRedpointが共同主導した3,000万ドルのSeries Aを調達していました。

Dealroomの記事は、ClickHouseが取引データ、観察とセキュリティ、AI開発の3つを1つの基盤に載せようとしている、と書きます。Databricksが2025年にNeonを買ったのと似た動きだ、という指摘もあります。

## お金と顧客
Series Dの時点で顧客は3,000社超、ARRは前年比250%超の伸びでした。Series Eの時点では顧客は5,000社超になり、Tesla、Meta、Visa、Cisco、Ramp、Lovable、Sierraなどが使っています。Ciscoは、あるセキュリティの処理でインフラ費用を75%減らしたと公式は書きます。

## 読み取れること(筆者の読み)
ここからは筆者の読みで、事実ではありません。

1. 出資者が前の回から残り続けているので、新しい回のたびに「全員が上乗せした」形になっています。一方、評価額の根拠となる売上の数字は、ここで読んだ資料には載っていませんでした。
2. 取締役にSoftBank出身でGoogle出身、さらにセキュリティの会社の経営者を迎えたことと、9月のRunReveal買収は、時期が近い話です。ただし両者がつながっているとは、どの資料にも書かれていません。
3. 同じ12月に、BDT & MSD Partners、Coatue、T. Rowe Priceの名前は、Databricksの40億ドルの調達の参加者にも並びました。データの会社の周りで、同じ投資家が複数の会社に出資している様子が見えます。

## まだ分かっていないこと
- 売上(ARR)の金額は、公式の資料に出ていません。
- 買収した会社の金額は、いずれも非公表です。
- Aaron Katz氏のElasticでの肩書は、情報源で食い違っています。確かめられていません。
- Series Eの5億ドルのうち、新しい株の分と既存の株主が売る分の内訳は、読んだ資料にありません。

<!--SOURCES-->
- ClickHouse公式ブログ「Series E」(2026-12-14)
- ClickHouse公式ブログ「Series D」(2026-01-16)
- TechCrunch(2026-01-16)
- Dealroom(2026-11-09)
- Wikipedia: ClickHouse / Nikesh Arora
- Databricks発表(2026-12-16)
