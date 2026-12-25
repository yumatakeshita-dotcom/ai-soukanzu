# 人物が少ない会社に人を足す(2026/12/25追加)

きっかけ: 「相関図の人物が企業より少ない」。数えた結果(2026/12/25): 会社の図1,923社のうち、人物0人が946社・1人が250社。多くはVCの投資先(vc_ 891社)・ユニコーン(un_ 143社)・買収された会社(aq_ 125社)。

## 手順
1. `node scripts/people_gap_dump.js /tmp/names.json` → 出力の `out` が対象(人物0〜1人の会社)。そのまま使うなら `python3 -c "import json;d=json.load(open('/tmp/names.json'));json.dump(d['out'],open('/tmp/names_out.json','w'))"`
2. 候補を作る(どちらも inbox/deep/ に足すだけ。すでにいる人・名前が合わない会社は足さない。調べ済みの会社は次回飛ばす)
   - `python3 scripts/people_wikidata.py /tmp/names_out.json` … Wikidataの創業者・いまのCEO・いまの会長。ラベルが会社名と完全一致で、同名の会社が複数あるものは足さない
   - `python3 scripts/people_wikipedia.py /tmp/names_out.json` … 英語版Wikipediaの会社の枠の創業者・CEO・会長
3. `python3 scripts/merge_inbox.py` が相関図の「つながり」に取り込む(確かさ「報道」。出典はWikidata/Wikipediaのページ)

## 注意(2026/12/25に分かったこと)
- Wikimedia(Wikidata・Wikipedia)は、この環境から連続で呼ぶと「1分に1回」の制限(429)に当たり、15分以上戻らなかった。**1分に1回以下**で、少しずつ流す。連続で叩き直すと制限が延びる
- 出典がWikidata・Wikipediaだけの人は「報道」の印。公式ページや開示で確かめられた人は別途 `DS` の出典を足して印を上げる
