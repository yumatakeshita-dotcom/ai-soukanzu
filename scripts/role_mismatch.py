#!/usr/bin/env python3
"""幹部の年表(site/data/exectl.js)と、各社の相関図(index.html の人物の役職)の食い違いを一覧にする(2026/12/24追加)。

読むだけ。書き換えない。年表の最新の動き(退社 out / 入社・復帰 in)と、相関図の人物の役職・to(退いた年)が
合わないものを inbox/quality/role_mismatch/日付.md に出す。直すのは、出典を開いて確かめてから(手で、足す形で)。
  python3 scripts/role_mismatch.py            # 一覧を書く
毎朝の品質チェック(quality_check.py)の最後から呼ばれる。
"""
import jst
import datetime, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GONE = re.compile(r"元|前|退任|退社|辞任|辞め|former|ex-|旧")
OUT = os.path.join(ROOT, "inbox", "quality", "role_mismatch")


def timeline():
    """(英語名) -> 年表の最新の動き。コメントアウトの重複ブロックも同じ内容なので、同じ日付・種類は1つにまとめる。"""
    s = open(os.path.join(ROOT, "site", "data", "exectl.js"), encoding="utf-8").read()
    ev, cur = {}, None
    for line in s.split("\n"):
        mk = re.match(r"^(\w+):\{\s*$", line)
        if mk:
            cur = mk.group(1)
        for m in re.finditer(r"\{d:'([\d-]+)',t:'(in|out|role|co)',p:'([^']*)',en:'([^']*)'(?:,role:'([^']*)')?", line):
            d, t, p, en, role = m.groups()
            if t in ("in", "out") and en and cur:
                ev.setdefault((cur, en), set()).add((d, t, role or ""))
    return {k: sorted(v)[-1] for k, v in ev.items()}


# 年表の会社の目印 -> 相関図の中心の会社名に含まれる言葉(同じ会社の図の中だけで比べる。別の会社の図の役職は見ない)
COKEY = {"openai": ["openai"], "anthropic": ["anthropic"], "nvidia": ["nvidia"], "xai": ["xai"], "gdm": ["deepmind"], "amd": ["amd"]}


def nodes():
    """index.html の各社の図の人物(kind p)。 -> [(会社の目印, 英語名, 日本語名, role, to)]"""
    t = open(os.path.join(ROOT, "site", "index.html"), encoding="utf-8").read()
    dec = json.JSONDecoder()
    out = []
    for m in re.finditer(r"\nconst N = \[", t):
        try:
            arr, end = dec.raw_decode(t[m.end() - 1:])
        except Exception:  # noqa: BLE001
            continue
        mm = re.search(r"\nconst EN=(\{.*?\});?\n", t[m.end() - 1 + end:m.end() - 1 + end + 400000], re.S)
        en = {}
        if mm:
            try:
                en = json.loads(mm.group(1))
            except Exception:  # noqa: BLE001
                pass
        center = next((n["name"] for n in arr if n.get("kind") == "c"), "")
        for n in arr:
            if n.get("kind") == "p" and en.get(n["id"]):
                out.append((center, en[n["id"]], n["name"], n.get("role", ""), n.get("to")))
    return out


def run():
    tl, rows = timeline(), []
    for center, en, ja, role, to in nodes():
        hit = [k for k, ws in COKEY.items() if (k, en) in tl and any(w in center.lower() for w in ws)]
        if not hit:
            continue
        d, t, trole = tl[(hit[0], en)]
        gone = (bool(GONE.search(role or "")) or bool(to)) and "復帰" not in (role or "")
        if t == "out" and not gone:
            rows.append((en, ja, center, role, to, f"年表の最新は退社({d})だが、相関図は現職のまま"))
        elif t == "in" and gone:
            rows.append((en, ja, center, role, to, f"年表の最新は入社・復帰({d})だが、相関図は退任済みの表示"))
    seen, uniq = set(), []
    for r in rows:
        if (r[0], r[2], r[5]) not in seen:
            seen.add((r[0], r[2], r[5])); uniq.append(r)
    return uniq


def dates_8k():
    """年表の行の日付と、出典の8-Kのファイル名の日付(8-Kの『最初の出来事の日』)がずれている行。
    着任日・発効日で入れた行は、ずれて当然(説明に選任日などがあるか確かめる)。ずれていて説明にもないものが直す対象。"""
    s = open(os.path.join(ROOT, "site", "data", "exectl.js"), encoding="utf-8").read()
    out, cur = [], None
    for line in s.split("\n"):
        mk = re.match(r"^(\w+):\{\s*$", line)
        if mk:
            cur = mk.group(1)
        for m in re.finditer(r"\{d:'([\d-]+)',t:'(\w+)',p:'([^']*)',en:'([^']*)'", line):
            d, t, p, en = m.groups()
            for fd in re.findall(r"sec\.gov/Archives/edgar/data/\d+/\d+/[a-z0-9]+-(\d{8})\.htm", line):
                fd = f"{fd[:4]}-{fd[4:6]}-{fd[6:]}"
                if fd != d and ("着任" in line or "発効" in line or "有効" in line or "就任" in line):
                    continue  # 説明に着任・発効などの言葉がある行は、日付のずれが意図的
                if fd != d:
                    out.append((cur, p, d, fd))
    return sorted(set(out))


def main():
    rows = run()
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, jst.strftime("%Y-%m-%d") + ".md")
    L = [f"# 年表と相関図の役職の食い違い({jst.strftime('%Y-%m-%d')})", "",
         "読むだけの一覧です。自動では直しません。出典(年表の行の出典・会社の公式発表)を開いて確かめてから、手で足す形で直します。", ""]
    L += [f"- 件数: {len(rows)}", ""] + [f"- **{r[1]}**({r[0]}) / {r[2]}の図: 役職「{r[3]}」to={r[4]} → {r[5]}" for r in rows]
    dd = dates_8k()
    L += ["", f"## 年表の日付と8-Kのファイル名の日付のずれ(説明に着任・発効などの言葉がない行だけ。{len(dd)}件)", ""]
    L += [f"- {c} / {p}: 年表 {d} ↔ 8-K {fd}。8-Kの本文の「実際に起きた日」を確かめ、ずれていれば実際の日に揃えて発表日を説明に添える" for c, p, d, fd in dd]
    open(path, "w", encoding="utf-8").write("\n".join(L) + "\n")
    return len(rows), path


if __name__ == "__main__":
    n, p = main()
    print(f"食い違いの候補: {n}件 → {os.path.relpath(p, ROOT)}")
