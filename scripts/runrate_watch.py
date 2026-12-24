#!/usr/bin/env python3
"""売上ペース(年換算)の新しい公式発表を探す見張り(2026/12/24追加)

site/data/runrate.js の各社の「公式ブログ・ニュースの一覧ページ」を開き、まだ見ていない記事のうち、
本文に run-rate / ARR / annualized revenue と金額が出てくるものを inbox/runrate/日付.md に書く。
- 知らせるだけ。runrate.js は自動では書き換えない(本文を開いて確かめ、数字の意味・発表日を見てから手で足す)。
- 見た記事は inbox/runrate/seen.txt に足すだけ(消さない)。最初の1回は一覧の記事を「見た」にするだけで、知らせは出さない。
- 毎週の開示ウォッチ(sec_watch.py)の最後に自動で動く(失敗しても開示ウォッチは止めない)。
- 一人で動かす: python3 scripts/runrate_watch.py
"""
import os, re, sys, html, datetime, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'inbox', 'runrate')
SEEN = os.path.join(OUT, 'seen.txt')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'   # 会社のサイトによっては名乗りのあるUAを断るため
# 会社 -> (一覧ページ, 記事のURLの形)。公式のページだけ
WATCH = {
    'Anthropic': ('https://www.anthropic.com/news', r'href="(/news/[a-z0-9\-]+)"', 'https://www.anthropic.com'),
    'OpenAI': ('https://openai.com/news/', r'href="(/index/[a-z0-9\-]+/?)"', 'https://openai.com'),
    'Cognition': ('https://cognition.ai/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://cognition.ai'),
    'ElevenLabs': ('https://elevenlabs.io/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://elevenlabs.io'),
    'Sierra': ('https://sierra.ai/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://sierra.ai'),
    'Glean': ('https://www.glean.com/press', r'href="(/press/[a-z0-9\-]+)"', 'https://www.glean.com'),
    'Lovable': ('https://lovable.dev/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://lovable.dev'),
    'Cursor': ('https://cursor.com/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://cursor.com'),
    'Perplexity': ('https://www.perplexity.ai/hub/blog', r'href="(/hub/blog/[a-z0-9\-]+)"', 'https://www.perplexity.ai'),
    'Mistral': ('https://mistral.ai/news', r'href="(/news/[a-z0-9\-]+)/?"', 'https://mistral.ai'),
    'Replit': ('https://blog.replit.com', r'href="(/[a-z0-9\-]+)"', 'https://blog.replit.com'),
    'Harvey': ('https://www.harvey.ai/blog', r'href="(/blog/[a-z0-9\-]+)"', 'https://www.harvey.ai'),
}
KEY = re.compile(r'run[- ]rate|\bARR\b|annualized (?:revenue|recurring)|annual recurring revenue', re.I)
AMT = re.compile(r'\$\s?[0-9][0-9.,]*\s?(?:billion|million|B|M)\b', re.I)


def get(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.read().decode('utf-8', 'ignore')
    except Exception:
        # サイトによっては urllib だけ断られる(Perplexity など)。curl で開き直す
        import subprocess
        r = subprocess.run(['curl', '-sfL', '--max-time', '25', '-A', UA, url], capture_output=True)
        if r.returncode != 0 or not r.stdout:
            raise
        return r.stdout.decode('utf-8', 'ignore')


def text_of(h):
    h = re.sub(r'<script.*?</script>|<style.*?</style>', '', h, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h)))


def main():
    os.makedirs(OUT, exist_ok=True)
    seen = set(open(SEEN, encoding='utf-8').read().split()) if os.path.exists(SEEN) else set()
    today = datetime.date.today().isoformat()
    lines, newseen = [], []
    for co, (idx, pat, base) in WATCH.items():
        try:
            links = sorted(set(re.findall(pat, get(idx))))
        except Exception as e:
            lines.append(f'- {co}: 一覧ページが開けませんでした({e})')
            continue
        first_co = not any(x.startswith(base) for x in seen)   # この会社を初めて見る回は、記録するだけ
        for l in links:
            u = base + l
            if u in seen:
                continue
            newseen.append(u)
            if first_co:
                continue
            try:
                t = text_of(get(u))
            except Exception:
                continue
            hits = [t[max(0, m.start() - 80):m.start() + 160] for m in KEY.finditer(t) if AMT.search(t[max(0, m.start() - 80):m.start() + 160])]
            if hits:
                lines.append(f'- {co}: {u}\n  {hits[0]}')
    if newseen:
        with open(SEEN, 'a', encoding='utf-8') as f:
            f.write('\n'.join(newseen) + '\n')
    print(f'売上ペースの見張り: 新しく見た記事 {len(newseen)}件' + (''))
    if lines:
        p = os.path.join(OUT, today + '.md')
        with open(p, 'a', encoding='utf-8') as f:
            f.write(f'# 売上ペースの新しい公式発表の候補 {today}\n\n本文を開いて、数字の意味・発表日を確かめてから site/data/runrate.js に足す(自動では足さない)。\n\n' + '\n'.join(lines) + '\n\n')
        print('候補:', p)


if __name__ == '__main__':
    main()
