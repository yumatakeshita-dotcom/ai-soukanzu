#!/usr/bin/env python3
"""お金の流れの調査(inbox/money/)の出資のうち、公式・開示で出典のあるものを、出資の一覧の出典に足す道具(2026/11/21追加)。

対象: kind が「出資」で、confidence が「公式」か「開示」、src に URL があるもの。
出資する側(from)は「・」「、」「,」「/」で分け、「(リード)」などのかっこと「ほか」は外す。
2段階の確かめ(2026/12/24): まず公式の出典のページを開いて出資者名を探す。なければ同じ候補の別の出典(報道)で探し、あれば確かさ「報道」で足す。どちらにも無ければ足さない(見送りと表示)。
足す先: site/data/investsrc.js の /*MONEY_SRC_START*/〜/*MONEY_SRC_END*/(行)と
        /*MONEY_DS_START*/〜/*MONEY_DS_END*/(出典)。足すだけ。すでにある行・キーは飛ばす。
名前が相関図の点と合わない行は、画面では何も起きない(壊れない)。

使い方:
  python3 scripts/invest_src_from_money.py          # 足す行を表示するだけ
  python3 scripts/invest_src_from_money.py --apply  # investsrc.js に足す
"""
import argparse
import glob
import hashlib
import json
import os
import re
import time
import jst

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, "site", "data", "investsrc.js")
OKCONF = {"公式": "o", "開示": "f"}


def clean(name):
    name = re.sub(r"[(（][^)）]*[)）]", "", name or "")
    name = re.sub(r"\s*(ほか|など|他)$", "", name.strip())
    return name.strip(" 　")


def investors(frm):
    out = []
    for p in re.split(r"[・、,/]", frm or ""):
        p = clean(p)
        if p and p not in ("ほか", "など") and len(p) <= 40 and p not in out:
            out.append(p)
    return out


_PAGE = {}


def page_text(url):
    """出典のページを開いて本文の文字を返す(同じURLは1回だけ)。開けなければ None。"""
    if url not in _PAGE:
        import subprocess
        try:
            r = subprocess.run(["curl", "-sL", "-m", "40", "-A", "Mozilla/5.0", url], capture_output=True, timeout=60)
            import html
            t = html.unescape(re.sub(r"<[^>]+>", " ", r.stdout.decode("utf-8", "ignore")))
            t = re.sub(r"\s+", " ", t).lower()
            _PAGE[url] = t if len(t) > 500 else None
        except Exception:  # noqa: BLE001
            _PAGE[url] = None
    return _PAGE[url]


# 別名は「同じ会社だと確かめられるもの」だけ。グループ会社・別ファンドは同じ扱いにしない
# (例: 三菱UFJ銀行と三菱UFJキャピタル、Goldman Sachs と Goldman Sachs Alternatives)。
ALIAS = {
    "a16z": ["andreessen horowitz"],
    "andreessen horowitz": ["a16z"],
    "j.p. morgan": ["j.p morgan", "jpmorgan", "jp morgan"],
    "qia": ["qatar investment authority"],
    "qatar investment authority": ["qia"],
    "sequoia capital": ["sequoia"],
    "gv": ["google ventures"],
    "nventures": ["nvidia ventures"],
    "tiger global": ["tiger global management"],
    "ソフトバンクグループ": ["softbank group"],
    "softbank group": ["ソフトバンクグループ"],
    "ソフトバンク・ビジョン・ファンド": ["softbank vision fund"],
    "日本政策投資銀行": ["dbj", "development bank of japan"],
    "ntt": ["日本電信電話"],
}
# 末尾にあっても別会社にならない一般語(Capital・Ventures など)だけ外す。「銀行」「キャピタル」「アルタナティブ」などは外さない
GENERIC_TAIL = re.compile(r"\s+(capital|ventures|partners|management|fund|group|investments?)$")
GUARD = re.compile(r"(銀行|キャピタル|証券|信託|生命|保険|ベンチャー|アセット|インベストメント|ファンド|ホールディングス|グループ|リース|カード|ファイナンス|alternatives|asset|bank|securities|credit|trust|life|insurance|holdings)")
LEGAL = re.compile(r"(株式会社|\(株\)|有限会社|合同会社|㈱)")


def _norm(x):
    import unicodedata
    x = unicodedata.normalize("NFKC", x).lower()
    return re.sub(r"\s+", " ", LEGAL.sub("", x)).strip()


def name_in_page(name, url):
    """出資者の名前が出典の本文にあるか(全角半角・株式会社の有無は同じ扱い。別名は ALIAS の同一会社だけ)。
    True/False、ページが開けないときは None。"""
    t = page_text(url)
    if t is None:
        return None
    t = _norm(t)
    n = _norm(name)
    base = GENERIC_TAIL.sub("", n)
    cands = {n, base}
    for al in ALIAS.get(n, []):
        cands.add(_norm(al))
    dropped = n[len(base):].strip()  # 外した末尾の語(例: capital)
    for c in cands:
        if not c or len(c) < 2:
            continue
        i = t.find(c)
        while i >= 0:
            rest = t[i + len(c):i + len(c) + 30].lstrip(" ・")
            # 直後に「別会社を示す語」が続く場合は同じ出資者とみなさない(グループ会社・別ファンド)
            if not GUARD.match(rest) or (dropped and c == base and rest.startswith(dropped)):
                return True
            i = t.find(c, i + 1)
    return False


def q(s):
    return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--audit", action="store_true", help="すでに足した行の出資者名が出典の本文にあるか確かめる(読むだけ)")
    ap.add_argument("--no-verify", action="store_true", help="本文の名前照合を飛ばす(使わない)")
    a = ap.parse_args()
    txt = open(FILE, encoding="utf-8").read()
    if a.audit:
        ds = dict(re.findall(r"(im_[0-9a-f]{8}):\['[^']*','([^']+)'", txt))
        bad = 0
        for inv, to, key in re.findall(r"\['([^']+)','([^']+)',\['(im_[0-9a-f]{8})'\]", txt):
            if key in ds:
                ok = name_in_page(inv, ds[key])
                if ok is not True:
                    bad += 1
                    print(("本文に名前なし" if ok is False else "ページが開けない"), inv, "→", to, ds[key])
        print(f"名前が確かめられなかった行: {bad}")
        return 0
    have = set(re.findall(r"\['([^']+)','([^']+)',\['(?:im_[0-9a-f]+)", txt))
    today = jst.strftime("%Y/%m/%d")
    ds_lines, row_lines, seen = [], [], set()
    for f in sorted(glob.glob(os.path.join(ROOT, "inbox", "money", "*.json"))):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            continue
        for it in d.get("items") or [] if isinstance(d, dict) else []:
            cf = OKCONF.get(it.get("confidence"))
            if it.get("kind") != "出資" or not cf:
                continue
            src = [s for s in (it.get("src") or []) if len(s) > 1 and str(s[1]).startswith("http")]
            to = clean(it.get("to"))
            if not src or not to:
                continue
            key = "im_" + hashlib.md5(src[0][1].encode()).hexdigest()[:8]
            if f"{key}:[" not in txt and key not in seen:
                ds_lines.append(f" {key}:[{q(src[0][0])},{q(src[0][1])},'{cf}'],")
            seen.add(key)
            note = " ".join(x for x in [it.get("amount") or "", (it.get("date") or "").replace("-", "/")] if x).strip()
            for inv in investors(it.get("from")):
                if (inv, to) in have or (inv, to, key) in seen:
                    continue
                seen.add((inv, to, key))
                if not a.no_verify and name_in_page(inv, src[0][1]) is not True:
                    # 2段目: 同じ候補の別の出典(報道)の本文に名前があれば、確かさ「報道」で足す
                    alt = next((x for x in src[1:] if name_in_page(inv, x[1]) is True), None)
                    if not alt:
                        print(f"  見送り(出典の本文に名前が見つからない・開けない): {inv} → {to}")
                        continue
                    akey = "im_" + hashlib.md5((alt[1] + "r").encode()).hexdigest()[:8]
                    if f"{akey}:[" not in txt and akey not in seen:
                        ds_lines.append(f" {akey}:[{q(alt[0] + '・報道')},{q(alt[1])},'r'],")
                    seen.add(akey)
                    print(f"  報道で足す(公式の本文には名前なし): {inv} → {to}")
                    row_lines.append(f" [{q(inv)},{q(to)},['{akey}'],{q(note[:60] + ' (報道ベース)')},{q(today)}],")
                    continue
                row_lines.append(f" [{q(inv)},{q(to)},['{key}'],{q(note[:60])},{q(today)}],")
    if not row_lines:
        print("足すものはありません")
        return 0
    print("\n".join(ds_lines + row_lines))
    if not a.apply:
        print(f"\n(表示だけ。足すには --apply)  行 {len(row_lines)} / 出典 {len(ds_lines)}")
        return 0
    txt = txt.replace("/*MONEY_DS_END*/", "".join(l + "\n" for l in ds_lines) + " /*MONEY_DS_END*/", 1)
    txt = txt.replace("/*MONEY_SRC_END*/", "".join(l + "\n" for l in row_lines) + " /*MONEY_SRC_END*/", 1)
    open(FILE, "w", encoding="utf-8").write(txt)
    print(f"site/data/investsrc.js に 行 {len(row_lines)} / 出典 {len(ds_lines)} を足しました")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
