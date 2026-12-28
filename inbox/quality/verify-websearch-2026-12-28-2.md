# 403で開けなかった出典の別ルート確認(残り5件)と「問題」1件の原因 2026-12-28(品質チェック係)

読むだけの記録。inbox/ の調査ファイルは書き換えていない。確かさはどれも「報道」「公式(会社発表)」のまま。

## 確認待ち5件(WebSearchで別の公開出典を探した)
| 件 | 結果 | 別の公開出典 |
|---|---|---|
| OpenAI 約110億ドル・評価額1.25兆ドル(Bloomberg 403) | 確認できた。11/6にBloomberg・Reuters報道。ただし「第1回の締め」で全体はまだ途中、出資者名は報道で違う(SoftBank・MGX・Coatue等)。調査ファイルの「出資者名は未公表」は妥当 | https://www.thestar.com.my/tech/tech-news/2026/11/07/openai-secures-11-billion-funding-at-125-trillion-valuation-bloomberg-news-reports ・ https://gulfnews.com/technology/openai-secures-11-billion-in-new-funding-1.500739301 |
| Skild AI 約14億ドル・評価額140億ドル超(Bloomberg 403) | 確認できた。1/14、SoftBank主導、NVentures・Macquarie・Bezos Expeditions・1789 Capitalなど参加。会社のBusiness Wire発表あり。Macquarieは「Capital」(発表)と「Group」(Bloomberg)で表記が違う | https://www.businesswire.com/news/home/20260114335623/en ・ https://siliconangle.com/?p=727789 |
| Skild AI × ABB・Universal Robots・NVIDIA(GlobeNewswire 403) | 確認できた。2026-03-16発表。Reuters報道(Foxconn Houston)あり。内容は会社側の説明 | https://www.aap.com.au/aapreleases/globenewswire9673222/ ・ https://www.thestar.com.my/tech/tech-news/2026/03/17/skild-ai-nvidia-deploy-robot-brain-on-blackwell-assembly-lines |
| Skild AI × VinDynamics 覚書(vingroup.net 403) | 確認できた。2026-06-08、会社発表(プレスリリース)の転載のみ。独立した報道は見つからず。共同開発・量産は「検討」で約束ではない | https://vir.com.vn/vindynamics-and-skild-ai-sign-mou-to-advance-humanoid-robotics-and-embodied-ai-154303.html ・ https://www.accessnewswire.com/newsroom/en/computers-technology-and-internet/vindynamics-and-skild-ai-form-strategic-partnership-to-advance-hu-1173841 |
| パノス・パネイ Microsoft→Amazon(CNBC 403) | 確認できた。2023-09-18に退社を本人がXで発表、09-27にAmazonが採用を発表(Devices & Services統括、10月末入社)。なお他のスレッドで見たMiniMaxの件は verify-websearch-2026-12-28.md | https://www.theregister.com/2023/09/18/microsoft_surface_panos_panay/ ・ https://www.tomshardware.com/news/panos-panay-surface-windows-leaves-microsoft |

## 「問題」1件の原因(moves/2026-12-15-jp-hr-2.json、トニー・アン)
- 原因: 日付が 2026-12-31(オリックスの適時開示 12/14 にある退任日。顧問は2027/1/1付)で、チェックの「日付が未来」の決まりに当たっただけ。出典(TDnet PDF)も日付も作り話ではない
- 動き: 品質の自動保留(quality_hold)のため、日付が来る 12/31 まで取り込まれず、それ以降は次の回で自動で入る。直す必要はない
- 調査係(日本人事)への残す一言: 「未来日付の退任・就任(発令日が先)は、日付を発令日のまま書いてよい。取り込みは日付が来てから自動で行われる」
