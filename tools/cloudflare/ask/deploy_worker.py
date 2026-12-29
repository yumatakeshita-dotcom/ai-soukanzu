#!/usr/bin/env python3
"""kigyo-ask(質問欄のAIの部分)を Cloudflare に置く。標準ライブラリだけ。2026/12/29
・回数のカウンターは Durable Object(SQLite)1つ。D1は無料の数の上限(10個)なので使わない。ほかの Worker・D1 には触らない
・Worker は Workers AI の無料枠(1日10,000 Neurons)だけを使う。有料プランには関係しない
使い方: python3 tools/cloudflare/ask/deploy_worker.py [--dry-run]
"""
import json, os, sys, urllib.request, urllib.error, uuid
API = "https://api.cloudflare.com/client/v4"
NAME = "kigyo-ask"
HERE = os.path.dirname(os.path.abspath(__file__))

def call(method, path, data=None, ctype=None):
    h = {"User-Agent": "ask-deploy/1"}
    t = os.environ.get("CLOUDFLARE_API_TOKEN")
    if t and t != "placeholder": h["Authorization"] = "Bearer " + t
    if ctype: h["Content-Type"] = ctype
    req = urllib.request.Request(API + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"止めました: Cloudflare が {e.code} を返しました: {e.read().decode('utf-8','replace')[:500]}")

def main():
    acc = os.environ.get("CLOUDFLARE_ACCOUNT_ID") or call("GET", "/accounts")["result"][0]["id"]
    if "--dry-run" in sys.argv:
        print(f"(試し) {NAME} を置く(AI + Durable Object Meter)"); return
    code = open(os.path.join(HERE, "worker.mjs"), "rb").read()
    meta = {"main_module": "worker.mjs", "compatibility_date": "2026-11-01",
            "bindings": [{"type": "ai", "name": "AI"}, {"type": "durable_object_namespace", "name": "METER", "class_name": "Meter"}],
            }
    if "--test-limits" in sys.argv:   # 確認用: 1人1時間の上限をゆるめる(確認が終わったら、付けずにもう一度置く)
        meta["bindings"] += [{"type": "plain_text", "name": "PER_IP_HOUR", "text": "300"}]
    have = [n for n in call("GET", f"/accounts/{acc}/workers/durable_objects/namespaces")["result"] or [] if n.get("script") == NAME]
    if not have:   # 初回だけクラスを登録する(2回目以降は付けない)
        meta["migrations"] = {"new_tag": "v1", "new_sqlite_classes": ["Meter"]}
    b = uuid.uuid4().hex
    body = (f'--{b}\r\nContent-Disposition: form-data; name="metadata"; filename="metadata.json"\r\nContent-Type: application/json\r\n\r\n{json.dumps(meta)}\r\n'
            f'--{b}\r\nContent-Disposition: form-data; name="worker.mjs"; filename="worker.mjs"\r\nContent-Type: application/javascript+module\r\n\r\n').encode() + code + f"\r\n--{b}--\r\n".encode()
    out = call("PUT", f"/accounts/{acc}/workers/scripts/{NAME}", body, f"multipart/form-data; boundary={b}")
    if not out.get("success"): sys.exit("止めました: " + json.dumps(out.get("errors"), ensure_ascii=False))
    call("POST", f"/accounts/{acc}/workers/scripts/{NAME}/subdomain", json.dumps({"enabled": True}).encode(), "application/json")
    print(f"OK: {NAME} → https://{NAME}.yuma-takeshita.workers.dev/ask")

if __name__ == "__main__": main()
