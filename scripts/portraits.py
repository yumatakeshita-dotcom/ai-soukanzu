#!/usr/bin/env python3
"""自由ライセンスの人物画像を Wikimedia Commons から集める(2026/12/19)。
- Wikidata の画像(P18)→ Commons のファイルページで、ライセンス・撮影者(作者)・URLを読む
- ライセンスが CC0 / CC BY / CC BY-SA / パブリックドメインのものだけ使う(それ以外・不明は捨てる)
- 240px幅の縮小版を site/portraits/ に保存し、記録を site/data/portraits.js に書く(足すだけ・何度動かしても同じ)
使い方: python3 scripts/portraits.py"""
import json, os, re, sys, time, urllib.parse, urllib.request, html
UA = {'User-Agent': 'ai-soukanzu-portraits/1.0 (non-commercial research map)'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'site', 'portraits'); DATA = os.path.join(ROOT, 'site', 'data', 'portraits.js')
# 英語名, 日本語の呼び名(ニュース見出しとの照合用)
PEOPLE = [('Sam Altman', ['アルトマン']), ('Jensen Huang', ['ジェンセン・フアン', 'フアンCEO', 'ファン']), ('Elon Musk', ['マスク']), ('Satya Nadella', ['ナデラ']),
 ('Sundar Pichai', ['ピチャイ']), ('Mark Zuckerberg', ['ザッカーバーグ']), ('Demis Hassabis', ['ハサビス']), ('Masayoshi Son', ['孫正義']), ('Lisa Su', ['リサ・スー']),
 ('Mustafa Suleyman', ['スレイマン']), ('Ilya Sutskever', ['サツケバー']), ('Andrej Karpathy', ['カルパシー']), ('Mira Murati', ['ムラティ']), ('Jeff Bezos', ['ベゾス']),
 ('Tim Cook', ['ティム・クック']), ('Larry Ellison', ['エリソン']), ('Fei-Fei Li', ['フェイフェイ']), ('Andrew Ng', ['アンドリュー・ン']), ('Yann LeCun', ['ルカン']),
 ('Geoffrey Hinton', ['ヒントン']), ('Arthur Mensch', ['メンシュ']), ('Aravind Srinivas', ['スリニヴァス']), ('Alexandr Wang', ['アレクサンダー・ワン']), ('Patrick Collison', ['コリソン']),
 ('Brian Chesky', ['チェスキー']), ('Reid Hoffman', ['ホフマン']), ('Peter Thiel', ['ティール']), ('Sergey Brin', ['ブリン']), ('Larry Page', ['ラリー・ペイジ']), ('Bill Gates', ['ゲイツ']),
 ('Pat Gelsinger', ['ゲルシンガー']), ('Morris Chang', ['張忠謀', 'モリス・チャン']), ('Jack Ma', ['ジャック・マー', '馬雲']), ('Daniela Amodei', ['ダニエラ']), ('Satoshi Tajiri', []),
 ('Yoshua Bengio', ['ベンジオ']), ('Clément Delangue', ['ドゥランゲ']), ('Safra Catz', ['キャッツ']), ('Arvind Krishna', ['クリシュナ']), ('Lip-Bu Tan', ['リップブー・タン', 'タンCEO']),
 # 2026/12/19 追加(足すだけ)
 ('Dario Amodei', ['ダリオ・アモデイ', 'アモデイ']), ('Greg Brockman', ['ブロックマン']), ('Ray Kurzweil', ['カーツワイル']), ('Kai-Fu Lee', ['李開復', 'カイフー・リー']), ('Eric Schmidt', ['シュミット']),
 ('Steve Jobs', ['ジョブズ']), ('Jack Dorsey', ['ドーシー']), ('Marc Andreessen', ['アンドリーセン']), ('Vinod Khosla', []), ('Sebastian Thrun', []),
 ('Jeff Dean', ['ジェフ・ディーン']), ('Ian Goodfellow', ['グッドフェロー']), ('Alex Karp', []), ('Palmer Luckey', []), ('Dylan Field', []),
 ('Daniel Ek', []), ('Reed Hastings', ['ヘイスティングス']), ('Linus Torvalds', ['トーバルズ']), ('Tim Berners-Lee', ['バーナーズ＝リー']), ('Vitalik Buterin', ['ブテリン']),
 ('Travis Kalanick', ['カラニック']), ('Evan Spiegel', ['スピーゲル']), ('Ginni Rometty', ['ロメッティ']), ('Hiroshi Mikitani', ['三木谷']), ('Tadashi Yanai', ['柳井']),
 ('Akio Toyoda', ['豊田章男']), ('Kevin Scott', ['ケビン・スコット']), ('Emmett Shear', []), ('Noam Shazeer', ['シャジーア']), ('Gary Marcus', []),
 ('Mike Krieger', ['クリーガー']), ('Jan Leike', []), ('Chris Lattner', ['ラトナー']), ('Rodney Brooks', []), ('Jürgen Schmidhuber', ['シュミットフーバー'])]
OKLIC = re.compile(r'^(CC0|CC BY(-SA)? \d\.\d|CC BY(-SA)? \d\.\d [A-Za-z]+|Public domain|PD|CC BY(-SA)? \d\.\d-migrated)', re.I)
def get(url):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            time.sleep(2 + 3 * i)
    return None
def jget(url):
    b = get(url); return json.loads(b) if b else None
def strip(s):
    t = html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()
    t = re.sub(r'https?://\S+', '', t)            # 作者欄に入っているURLは外す
    t = re.sub(r'[\[\]]', '', t)
    return re.sub(r'\s{2,}', ' ', t).strip(' /,;')
QID = {'Elon Musk': 'Q317521', 'Geoffrey Hinton': 'Q92894'}  # 検索で出ない人は番号を直接指定
def find(name):
    if name in QID: return QID[name]
    d = jget('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=3&search=' + urllib.parse.quote(name))
    for e in (d or {}).get('search', []):
        if (e.get('description') or '') and re.search(r'(entrepreneur|executive|businessperson|business|CEO|computer scientist|researcher|engineer|investor|scientist|chairman|founder|technology|semiconductor|billionaire|artificial|professor|programmer|manager)', e['description'], re.I):
            return e['id']
    return None
def csearch(name):
    """Wikidataに画像が無い人: Commonsで名前を検索し、ファイル名に姓名の両方が入るものだけ候補にする(別人を避ける)"""
    toks = [re.sub(r'[^a-z]', '', x.lower()) for x in name.replace('-', ' ').split()]
    toks = [x for x in toks if x]
    d = jget('https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=12&srsearch=' + urllib.parse.quote('"' + name + '"'))
    for r in ((d or {}).get('query') or {}).get('search', []):
        t = r['title']; tl = re.sub(r'[^a-z ]', '', t.lower())
        if t.lower().endswith(('.jpg', '.jpeg', '.png')) and all(x in tl for x in toks) and not re.search(r'logo|signature|autograph|book|cover|book|with |and ', tl):
            return t
    return None
def one(name):
    t = None
    q = find(name)
    if q:
        c = jget(f'https://www.wikidata.org/w/api.php?action=wbgetentities&ids={q}&props=claims&format=json')
        cl = (c or {}).get('entities', {}).get(q, {}).get('claims', {}).get('P18')
        if cl: t = 'File:' + cl[0]['mainsnak']['datavalue']['value']
    if not t:
        t = csearch(name)
        if not t: return None, ('画像なし' if q else 'Wikidataで見つからない')
    m = jget('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=240&titles=' + urllib.parse.quote(t))
    pg = list(((m or {}).get('query') or {}).get('pages', {}).values())
    if not pg or 'imageinfo' not in pg[0]: return None, 'Commonsで読めない'
    ii = pg[0]['imageinfo'][0]; em = ii.get('extmetadata', {})
    lic = strip(em.get('LicenseShortName', {}).get('value')); by = strip(em.get('Artist', {}).get('value'))
    if not lic or not OKLIC.search(lic): return None, f'ライセンス不可/不明({lic or "なし"})'
    if not by: return None, '撮影者が不明'
    if em.get('NonFree', {}).get('value', '').lower() in ('true', '1') or em.get('Restrictions', {}).get('value'):
        return None, '利用制限あり'
    img = get(ii['thumburl'])
    if not img: return None, '画像を取れない'
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, slug + '.jpg'), 'wb').write(img)
    return {'f': slug + '.jpg', 'lic': lic, 'licUrl': strip(em.get('LicenseUrl', {}).get('value')), 'by': by[:80], 'src': ii['descriptionurl'], 'q': q}, 'ok'
def main():
    res = {}; ng = []
    old = {}
    try: old = json.loads(open(DATA, encoding='utf8').read().split('const PORTRAITS=', 1)[1].rsplit(';', 1)[0])
    except Exception: pass
    for name, ja in PEOPLE:
        r, why = one(name)
        if not r and why in ('Wikidataで見つからない', 'Commonsで読めない', '画像を取れない', '画像なし'):
            time.sleep(3); r, why = one(name)
        if not r and name in old and why.startswith(('Wikidata', 'Commons', '画像を取', '画像なし')) and os.path.exists(os.path.join(OUT, old[name]['f'])): r = old[name]  # 通信の失敗のときは前回の記録を残す
        if r: r['ja'] = ja; res[name] = r; print('OK ', name, r['lic'], '|', r['by'][:30])
        else: ng.append((name, why)); print('NG ', name, why)
        time.sleep(0.4)
    js = '/* 自由ライセンスの人物画像の記録(scripts/portraits.py が作る。手で直さない)。f=ファイル(site/portraits/)、lic=ライセンス、by=撮影者、src=Commonsのページ、ja=ニュース見出しとの照合語 */\nconst PORTRAITS=' + json.dumps(res, ensure_ascii=False, indent=0) + ';\n'
    open(DATA, 'w', encoding='utf8').write(js)
    # 顔写真の権利の一覧(docs/photo_rights/photo_licenses.json)にも足す(同じ「set」の行を作り直す。ほかの行は触らない)。
    # このあと python3 scripts/make_photo_credits.py で site/credits.html と .csv が作り直される
    pj = os.path.join(ROOT, 'docs', 'photo_rights', 'photo_licenses.json')
    rows = json.load(open(pj, encoding='utf-8'))
    rows = [r for r in rows if r.get('set') != 'portraits.js']
    for name, r in res.items():
        pd = bool(re.match(r'(CC0|Public domain|PD)', r['lic'], re.I))
        rows.append({'set': 'portraits.js', 'key': r['f'][:-4], 'name': name, 'ja': '', 'q': r['q'], 'cat': 'ok' if pd else 'credit', 'lic': r['lic'], 'licurl': r['licUrl'], 'artist': r['by'], 'file': urllib.parse.unquote(r['src'].rsplit('File:', 1)[-1]).replace('_', ' '), 'src': r['src'], 'restr': '', 'nfiles': 1, 'why': '', 'origsrc': 'Wikidata の画像(P18)。2026/12/19 に scripts/portraits.py で取得'})
    json.dump(rows, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(res), '人分。使えなかった:', len(ng))
main()
