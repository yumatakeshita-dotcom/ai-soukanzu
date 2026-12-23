"""2026-12-23 変更: スマホ幅(560px以下)で、国の選択を検索欄の下の段に回す(入力欄が狭くならないように)。add_ccfilter_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if "select{order:3" in js:
    print("already"); raise SystemExit
a = "@media (max-width:560px){"
assert js.count(a) == 1
js = js.replace(a, a + ".top form,.hero form{flex-wrap:wrap}.top select,.hero select{order:3;max-width:none;flex:1 1 100%}")
open(p, "w").write(js); print("ok")
