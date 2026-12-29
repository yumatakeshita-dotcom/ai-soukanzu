"""置き直し(deploy_worker.py)の前後に、国が外れないかを自動で確かめる。読むだけ。
  python3 tools/kigyo-asiapac/predeploy_check.py before   置き直す前: 今動いている版の接続(D1)の一覧と、国ごとの社数を /tmp/predeploy.json に控える。
  python3 tools/kigyo-asiapac/predeploy_check.py after    置き直したあと: (1)接続が前より減っていない (2)国ごとの社数が前より減っていない (3)検索の見本が全部当たる。ひとつでも外れたら終了コード1=すぐ前の版に戻す
前の版に戻す: python3 tools/kigyo-asiapac/deploy_worker.py --rollback <版の番号>(before が控えた「版の番号」)"""
import json, os, re, sys, urllib.request, urllib.parse
A = "b7b515e722cbecf8000c746711d00a41"
S = f"https://api.cloudflare.com/client/v4/accounts/{A}/workers/scripts/kigyo-asiapac"
B = "https://kigyo-asiapac.yuma-takeshita.workers.dev"
H = {"Authorization": "Bearer x", "User-Agent": "kigyo-predeploy/1.0"}
STATE = "/tmp/predeploy.json"
SAMPLES = [("Telstra", "AU"), ("DBS Bank", "SG"), ("台灣積體電路製造", "TW"), ("Tesco PLC", "GB"), ("TotalEnergies", "FR"), ("Equinor", "NO")]

def api(path):
    return json.load(urllib.request.urlopen(urllib.request.Request(S + path, headers=H), timeout=60))["result"]

def web(path):
    return urllib.request.urlopen(urllib.request.Request(B + path, headers={"User-Agent": "kigyo-predeploy/1.0"}), timeout=60).read().decode()

def snapshot():
    settings = api("/settings")
    binds = sorted(f'{b["type"]}:{b["name"]}:{b.get("id") or b.get("namespace_id") or ""}' for b in settings.get("bindings", []))
    top = web("/")
    plain = re.sub(r"<[^>]+>", " ", top)
    counts = {k: int(v.replace(",", "")) for k, v in re.findall(r"([^\s\d,]+)\s*([\d,]{4,})\s*社", plain) if k != "掲載"}
    return {"bindings": binds, "counts": counts}

mode = sys.argv[1] if len(sys.argv) > 1 else ""
if mode == "before":
    s = snapshot()
    try:  # 戻し先の版の番号(今の100%の版)
        d = json.load(urllib.request.urlopen(urllib.request.Request(S + "/deployments", headers=H), timeout=60))["result"]["deployments"][0]
        s["rollback_version"] = d["versions"][0]["version_id"]
    except Exception as e:
        s["rollback_version"] = f"(読めず: {e})"
    json.dump(s, open(STATE, "w"), ensure_ascii=False, indent=1)
    print("控えました。戻し先の版:", s["rollback_version"], "/ 接続", len(s["bindings"]), "/ 国", len(s["counts"]))
elif mode == "after":
    before = json.load(open(STATE)); now = snapshot(); bad = []
    for b in before["bindings"]:
        if b not in now["bindings"]: bad.append(f"接続が外れた: {b}")
    for k, v in before["counts"].items():
        if now["counts"].get(k, 0) < v: bad.append(f"{k}の社数が減った/消えた: {v:,}→{now['counts'].get(k, 0):,}")
    for q, cc in SAMPLES:
        try:
            if f'/e/{cc}/' not in web("/search?q=" + urllib.parse.quote(q) + f"&cc={cc}"): bad.append(f"検索「{q}」({cc})が当たらない")
        except Exception as e:
            bad.append(f"検索「{q}」に失敗: {e}")
    print("すべて順調(国は外れていません)" if not bad else "★問題あり: " + " / ".join(bad) + f"\n戻す: python3 tools/kigyo-asiapac/deploy_worker.py --rollback {before.get('rollback_version')}")
    sys.exit(1 if bad else 0)
else:
    print(__doc__)
