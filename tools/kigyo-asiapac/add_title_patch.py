"""2026-12-25 変更: サイトの見出しを「世界の会社を調べる」に直し、トップの説明を実際の中身に合わせる(アルゼンチンのように解散済みを区別できない国がある)。add_ar・add_cy_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
def e(s): return "".join(c if ord(c) < 128 else "\\u%04X" % ord(c) for c in s)
if e("世界の会社を調べる") in js:
    print("already"); raise SystemExit
def rep(a, b):
    global js
    a, b = e(a), e(b)
    assert js.count(a) == 1, a[:40]
    js = js.replace(a, b)
rep('SITE = { name: "アジア・オセアニアの会社を調べる" }', 'SITE = { name: "世界の会社を調べる" }')
rep('アジア・オセアニアの会社を、会社名で調べる</h1><p>各国の政府が公開している会社登記から、現存する会社を検索できます。</p>',
    '世界の会社を、会社名で調べる</h1><p>各国の政府が公開している会社登記から、会社を検索できます。多くの国は現存する会社だけですが、公開元に解散の情報がない国(アルゼンチンなど)は解散済みも含みます。国ごとの範囲は、各会社のページに書いてあります。</p>')
rep('台湾・オーストラリア・シンガポールの会社登記から、会社名で検索できます。', '世界各国の政府の会社登記から、会社名で検索できます。')
open(p, "w").write(js); print("ok")
