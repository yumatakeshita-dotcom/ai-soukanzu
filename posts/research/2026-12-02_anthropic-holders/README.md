# Anthropic上場前後の株主の整理(事実カードと書き方の素材)
2026/11/29 作成。前日の解説 `newsletter/column/2026-11-29.md`(半導体・部品の会社が取引先のAI会社の株主になっている)の続き。
note用の深掘り記事(投稿日の案: 12/2 水 お金の動き)の素材。**書いてよいのは `facts.jsonl` のカードにあることだけ。**

## 主な出典(すべて本文を開いて確認)
- Anthropic 424B4 目論見書(SEC、2026/11/19提出、1株83ドル): https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm
  - 「Concurrent Private Placement」「Principal and Selling Stockholders」「Liquidity and Capital Resources—Convertible Notes」「AMD Agreement」「Underwriting」を読んだ
- 報道(確かさ=報道): Futurum(11/20)・Fortune(11/10)・Reuters/Bloomberg経由の申込み倍率(11/12)

## 公式・開示で確かめられたこと(カード F001〜F015)
1. 私募の7社と金額(Google・NVIDIA 各約100億ドル、AMD 約25億ドル、Broadcom・Micron・Microsoft 各約10億ドル、TSMC 約5億ドル、計約260億ドル)。昨日の解説は「報道ベース、公式では未確認」と書いたが、**目論見書で確認できた**(開示)
2. 大株主はAmazon(Class Nの34.4%・資本全体の14.6%)とGoogle(31.5%・13.4%)。2社で資本全体の約28%。議決権はない
3. 議決権は共同創業者7人のFounder LLC(50.1%固定)とLTBT(取締役の過半数)に集まる構造
4. AMD・Google・Amazon・Broadcomは、株や社債で今後も資金を出す枠がある(取引の進み具合と連動するもの)

## 報道だけ・未確認のこと
- 11/20の報道が言う「IPO価格で取得」はカードの目論見書と一致。ただしクローズ(実際の払込み完了)を示す書類(8-K)はまだ読んでいない
- 申込みが約6倍、ガス発電機34億ドルは報道のみ
- 「出資と取引が結びついているか」は、目論見書の範囲では、AMDの株購入約束がGPU納入の節目に連動する(開示)こと以外は断定できない
- 上場前の既存の出資者(Series F・Gの出資者など)の持ち分の比率は、5%超でない限り目論見書の表に出ない。**GICやCoatueなどの持ち分は未確認**
- 5%超の株主の表はClass Aだけ。Class Nの大口は本文の説明(Amazon・Google)で確認した

## 記事に使える「読み取り」(筆者の読み取りと明記すること)
- 取引先が株主でもある: 計算資源の契約でGoogle・Amazon・Microsoftは売る側であり、Class Nの大口または私募の買い手でもある。SpaceXAI(最大1,205億ドル)は株主の一覧に出てこない
- お金が輪になる形: AnthropicはGoogle・Amazonに計算資源の代金を払い、両社はAnthropicの株と社債で資金を出す。AMDは「GPUを納める→納入に応じて株を買う」形で、売り手と買い手の関係が株で結ばれている
- 議決権のない株(Class N)に取引先を集め、議決権はFounder LLCとLTBTに残す設計になっている

## まだ分からないこと(次に調べる)
- 私募のクローズを示す8-K、上場後の最初の10-Q/13Dで見えるClass Aの大株主
- 既存の機関投資家(Series F・Gの出資者)の持ち分
- Microsoft・NVIDIAの2025年11月の出資約束(最大50億・100億ドル)が今回の私募の金額とどう関係するか(目論見書で未確認)
- 売り出す創業者7人の売却額の計算(3,378,378株×83ドル≒2.8億ドル)は筆者の計算で、書類の数字ではない
