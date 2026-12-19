/* 自由ライセンスの人物画像の記録(scripts/portraits.py が作る。手で直さない)。f=ファイル(site/portraits/)、lic=ライセンス、by=撮影者、src=Commonsのページ、ja=ニュース見出しとの照合語 */
const PORTRAITS={
"Sam Altman": {
"f": "sam-altman.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Steve Jurvetson",
"src": "https://commons.wikimedia.org/wiki/File:Sam_Altman_speaking_at_TED_(cropped).jpg",
"q": "Q7407093",
"ja": [
"アルトマン"
]
},
"Elon Musk": {
"f": "elon-musk.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Gage Skidmore",
"src": "https://commons.wikimedia.org/wiki/File:Elon_Musk_(54816836217)_(cropped_2)_(b).jpg",
"q": "Q317521",
"ja": [
"マスク"
]
},
"Satya Nadella": {
"f": "satya-nadella.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Brian Smale and Microsoft",
"src": "https://commons.wikimedia.org/wiki/File:MS-Exec-Nadella-Satya-2017-08-31-22_(cropped).jpg",
"q": "Q7426870",
"ja": [
"ナデラ"
]
},
"Sundar Pichai": {
"f": "sundar-pichai.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "Photographer: Lukasz Kobus (European Commission)",
"src": "https://commons.wikimedia.org/wiki/File:Sundar_Pichai_-_2023_(cropped).jpg",
"q": "Q3503829",
"ja": [
"ピチャイ"
]
},
"Mark Zuckerberg": {
"f": "mark-zuckerberg.jpg",
"lic": "Public domain",
"licUrl": "",
"by": "The White House",
"src": "https://commons.wikimedia.org/wiki/File:P20260929DT-1655_(55561811540)_(cropped_2).jpg",
"q": "Q36215",
"ja": [
"ザッカーバーグ"
]
},
"Demis Hassabis": {
"f": "demis-hassabis.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "John Sears",
"src": "https://commons.wikimedia.org/wiki/File:Demis_Hassabis,_2024_Nobel_Prize_Laureate_in_Chemistry_7_(cropped).jpg",
"q": "Q3022141",
"ja": [
"ハサビス"
]
},
"Masayoshi Son": {
"f": "masayoshi-son.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "European Communities, 2025 / EC - Audiovisual Service",
"src": "https://commons.wikimedia.org/wiki/File:Masayoshi_Son_(P066533-522034,_cropped).jpg",
"q": "Q717038",
"ja": [
"孫正義"
]
},
"Mustafa Suleyman": {
"f": "mustafa-suleyman.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Joi Ito from Cambridge, MA, USA",
"src": "https://commons.wikimedia.org/wiki/File:Mustafa_Suleyman_(29099346447).jpg",
"q": "Q16847797",
"ja": [
"スレイマン"
]
},
"Ilya Sutskever": {
"f": "ilya-sutskever.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Eladkarmel",
"src": "https://commons.wikimedia.org/wiki/File:Ilya_Sutskever_and_Sam_Altman_in_TAU_(cropped).jpg",
"q": "Q21712134",
"ja": [
"サツケバー"
]
},
"Mira Murati": {
"f": "mira-murati.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "SWinxy",
"src": "https://commons.wikimedia.org/wiki/File:Guests_at_the_2026_Met_Gala_274_(Mira_Murati).jpg",
"q": "Q116706551",
"ja": [
"ムラティ"
]
},
"Tim Cook": {
"f": "tim-cook.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "Dati Bendo / European Union",
"src": "https://commons.wikimedia.org/wiki/File:Tim_Cook_in_New_York_City_-_2026_(cropped).jpg",
"q": "Q265852",
"ja": [
"ティム・クック"
]
},
"Larry Ellison": {
"f": "larry-ellison.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Oracle PR Hartmann Studios",
"src": "https://commons.wikimedia.org/wiki/File:Larry_Ellison_picture.png",
"q": "Q92759",
"ja": [
"エリソン"
]
},
"Fei-Fei Li": {
"f": "fei-fei-li.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "ITU Pictures",
"src": "https://commons.wikimedia.org/wiki/File:Fei-Fei_Li_at_AI_for_Good_2017.jpg",
"q": "Q18686107",
"ja": [
"フェイフェイ"
]
},
"Andrew Ng": {
"f": "andrew-ng.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "TechCrunch",
"src": "https://commons.wikimedia.org/wiki/File:Andrew_Ng_at_TechCrunch_Disrupt_SF_2017.jpg",
"q": "Q2846695",
"ja": [
"アンドリュー・ン"
]
},
"Yann LeCun": {
"f": "yann-lecun.jpg",
"lic": "CC BY-SA 2.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/2.0",
"by": "Ecole  polytechnique from Paris",
"src": "https://commons.wikimedia.org/wiki/File:Yann_LeCun_-_2025_(cropped).jpg",
"q": "Q3571662",
"ja": [
"ルカン"
]
},
"Geoffrey Hinton": {
"f": "geoffrey-hinton.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Cmichel67",
"src": "https://commons.wikimedia.org/wiki/File:Geoffrey_Hinton_in_2026.jpg",
"q": "Q92894",
"ja": [
"ヒントン"
]
},
"Arthur Mensch": {
"f": "arthur-mensch.jpg",
"lic": "CC0",
"licUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
"by": "Jan2342342423",
"src": "https://commons.wikimedia.org/wiki/File:Arthur_Mensch.png",
"q": "Q123758735",
"ja": [
"メンシュ"
]
},
"Aravind Srinivas": {
"f": "aravind-srinivas.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "TechCrunch",
"src": "https://commons.wikimedia.org/wiki/File:Aravind_Srinivas_2024.jpg",
"q": "Q120492201",
"ja": [
"スリニヴァス"
]
},
"Alexandr Wang": {
"f": "alexandr-wang.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Village Global",
"src": "https://commons.wikimedia.org/wiki/File:Guillaume_Pousaz_%26_Alexandr_Wang_-_The_Grove_2022_(Wang_crop).jpg",
"q": "Q112629173",
"ja": [
"アレクサンダー・ワン"
]
},
"Patrick Collison": {
"f": "patrick-collison.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "JD Lasica",
"src": "https://commons.wikimedia.org/wiki/File:Patrick_Collison.jpg",
"q": "Q7146257",
"ja": [
"コリソン"
]
},
"Brian Chesky": {
"f": "brian-chesky.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Celeste Sloman",
"src": "https://commons.wikimedia.org/wiki/File:Brian_Chesky_2025.jpg",
"q": "Q4963341",
"ja": [
"チェスキー"
]
},
"Reid Hoffman": {
"f": "reid-hoffman.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "U.S. Secretary of Defense",
"src": "https://commons.wikimedia.org/wiki/File:2022_Reid_Hoffman_(cropped).jpg",
"q": "Q211098",
"ja": [
"ホフマン"
]
},
"Peter Thiel": {
"f": "peter-thiel.jpg",
"lic": "CC BY-SA 3.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/3.0",
"by": "Gage Skidmore",
"src": "https://commons.wikimedia.org/wiki/File:Peter_Thiel_by_Gage_Skidmore.jpg",
"q": "Q705525",
"ja": [
"ティール"
]
},
"Sergey Brin": {
"f": "sergey-brin.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Steve Jurvetson",
"src": "https://commons.wikimedia.org/wiki/File:Sergey_Brin_Ted_2010_(cropped).jpg",
"q": "Q92764",
"ja": [
"ブリン"
]
},
"Larry Page": {
"f": "larry-page.jpg",
"lic": "CC BY-SA 4.0",
"licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
"by": "Marcin Mycielski, European Parliament (Stansfield)",
"src": "https://commons.wikimedia.org/wiki/File:Larry_Page_in_the_European_Parliament,_17.06.2009.jpg",
"q": "Q4934",
"ja": [
"ラリー・ペイジ"
]
},
"Bill Gates": {
"f": "bill-gates.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "Bogdan Hoyaux / European Union",
"src": "https://commons.wikimedia.org/wiki/File:Bill_Gates_at_the_European_Commission_-_2025_-_P067383-987995_(cropped).jpg",
"q": "Q5284",
"ja": [
"ゲイツ"
]
},
"Pat Gelsinger": {
"f": "pat-gelsinger.jpg",
"lic": "CC BY 2.5",
"licUrl": "https://creativecommons.org/licenses/by/2.5",
"by": "[Web Summit https://www.flickr.com/people/74711243@N06]",
"src": "https://commons.wikimedia.org/wiki/File:Pat_Gelsinger.jpg",
"q": "Q7143480",
"ja": [
"ゲルシンガー"
]
},
"Morris Chang": {
"f": "morris-chang.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "總統府",
"src": "https://commons.wikimedia.org/wiki/File:Morris_Chang_2021APEC.jpg",
"q": "Q4745214",
"ja": [
"張忠謀",
"モリス・チャン"
]
},
"Jack Ma": {
"f": "jack-ma.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Foundations World Economic Forum",
"src": "https://commons.wikimedia.org/wiki/File:Enabling_eCommerce-_Small_Enterprises,_Global_Players_(39008130265)_(cropped).jpg",
"q": "Q1137062",
"ja": [
"ジャック・マー",
"馬雲"
]
},
"Yoshua Bengio": {
"f": "yoshua-bengio.jpg",
"lic": "CC BY 4.0",
"licUrl": "https://creativecommons.org/licenses/by/4.0",
"by": "Maryse Boyce",
"src": "https://commons.wikimedia.org/wiki/File:Yoshua_Bengio_2019_cropped.jpg",
"q": "Q3572699",
"ja": [
"ベンジオ"
]
},
"Clément Delangue": {
"f": "cl-ment-delangue.jpg",
"lic": "CC BY 3.0",
"licUrl": "https://creativecommons.org/licenses/by/3.0",
"by": "SiliconANGLE theCUBE",
"src": "https://commons.wikimedia.org/wiki/File:Cl%C3%A9ment_Delangue_on_SiliconANGLE_theCUBE.jpg",
"q": "Q140527842",
"ja": [
"ドゥランゲ"
]
},
"Safra Catz": {
"f": "safra-catz.jpg",
"lic": "CC BY 2.0",
"licUrl": "https://creativecommons.org/licenses/by/2.0",
"by": "Oracle PR/Hartmann Studios",
"src": "https://commons.wikimedia.org/wiki/File:Safra_Catz_2014_(cropped).jpg",
"q": "Q450628",
"ja": [
"キャッツ"
]
},
"Lip-Bu Tan": {
"f": "lip-bu-tan.jpg",
"lic": "Public domain",
"licUrl": "",
"by": "United States Department of Commerce",
"src": "https://commons.wikimedia.org/wiki/File:Intel_CEO_Lip-Bu_Tan_(2025)_(cropped).jpg",
"q": "Q19561225",
"ja": [
"リップブー・タン",
"タンCEO"
]
}
};
