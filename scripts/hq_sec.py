#!/usr/bin/env python3
"""本社の国の印(質問欄の条件「国」で使う)を、SECの提出会社情報(事業所の住所)で確かめる。読むだけ・足すのは別(site/data/hq.js)。2026/12/29
使い方: SEC_UA="名前 メール" python3 scripts/hq_sec.py /tmp/unmarked.json [件数]
 /tmp/unmarked.json は ask.js の attrs() で国の印がない会社(名前・図の符号・つながり数)。符号が us_銘柄 のもの+下の EXTRA だけ調べる。
 米国の州コードの住所だけを「米国」として出す(外国の住所・見つからないものは出さない)。"""
import json, os, sys, time, urllib.request
UA = os.environ.get("SEC_UA", "").strip()
if not UA: sys.exit("SEC_UA(名前 メール)を環境変数に入れてください")
EXTRA = {"Nvidia": "NVDA", "Microsoft": "MSFT", "State Street Corporation": "STT", "CoreWeave": "CRWV", "Uber / Uber Eats": "UBER", "Tesla": "TSLA", "Intel": "INTC", "Cisco": "CSCO"}
US = set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split())
def get(url):
    r = urllib.request.Request(url, headers={"User-Agent": UA}); time.sleep(0.2)
    return json.load(urllib.request.urlopen(r, timeout=30))
def main():
    rows = json.load(open(sys.argv[1])); lim = int(sys.argv[2]) if len(sys.argv) > 2 else 60
    tick = {v["ticker"]: v for v in get("https://www.sec.gov/files/company_tickers.json").values()}
    out = []
    for name, code, deg in rows[:400]:
        t = EXTRA.get(name) or (code[3:] if code and code.startswith("us_") else None)
        if not t or t not in tick: continue
        cik = str(tick[t]["cik_str"]).zfill(10)
        try: j = get(f"https://data.sec.gov/submissions/CIK{cik}.json")
        except Exception as e: print("失敗", name, e, file=sys.stderr); continue
        a = (j.get("addresses") or {}).get("business") or {}
        sc = a.get("stateOrCountry") or ""
        inc = j.get("stateOfIncorporation") or ""
        ok = sc in US and (inc in US or inc == "")  # 住所と設立州の両方が米国のものだけ(外国法人の米国事務所を「本社」としない)
        print(("OK " if ok else "-- ") + f"{name} | {j.get('name')} | {a.get('city')} {sc} (設立: {inc})")
        if ok: out.append([name, "米国", f"https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK={cik}&type=10-K", f"SEC提出会社情報(事業所の所在地: {a.get('city')}, {sc}。設立州: {inc or "記載なし"})", j.get("name")])
        if len(out) >= lim: break
    json.dump(out, open("/tmp/hq_sec_out.json", "w"), ensure_ascii=False, indent=0)
    print(len(out), "件 → /tmp/hq_sec_out.json")
main()
