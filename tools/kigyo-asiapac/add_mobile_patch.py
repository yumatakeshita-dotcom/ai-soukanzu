"""2026-12-23 変更: スマホ(390px)でヘッダーが横にはみ出すのを直す(検索欄を2段目に回す)。add_report_patch.py のあとに当てる。"""
import os
p = os.path.join(os.path.dirname(__file__), "worker.js")
js = open(p).read()
if ".top form{flex-basis:100%" in js:
    print("already"); raise SystemExit
a = ".top form button{padding:9px 12px}}"
assert js.count(a) == 1
js = js.replace(a, ".top form button{padding:9px 12px}.top .in{flex-wrap:wrap}.top form{flex-basis:100%;order:3}.brand{white-space:normal}.navlink{white-space:normal}}")
open(p, "w").write(js); print("ok")
