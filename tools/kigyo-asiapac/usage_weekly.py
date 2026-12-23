"""企業検索の使われ方を、日ごとの「件数だけ」でまとめる(読むだけ・追記だけ)。
Cloudflare の集計(Workers のリクエスト数、D1 の読み取り)だけを使う。検索した言葉・IP・利用者が分かる情報は、取らないし保存しない。
使い方: python3 tools/kigyo-asiapac/usage_weekly.py [日数=7]  → docs/kigyo_usage.csv に日ごとの1行を足す(同じ日は足さない)。
検索の回数は「D1の読み取り問い合わせ数 ÷ 12」の見込み(1回の検索で約12行。国を絞ると約1行なので、実際は多めに見積もる)。"""
import json, sys, os, csv, datetime, urllib.request, collections
A = "b7b515e722cbecf8000c746711d00a41"
KIGYO_DB_PREFIX = ["e892b125","b1b4af48","a7ea7e2a","9b7cd675","4363fcfd","447e5998","302453f4","1c465b29","7b8a6adb"]  # 企業検索のD1(日本のサイト houjin は含めない)
def gql(qq):
    r = json.loads(urllib.request.urlopen(urllib.request.Request("https://api.cloudflare.com/client/v4/graphql", json.dumps({"query": qq}).encode(), {"Content-Type": "application/json", "Authorization": "Bearer x"})).read())
    return r["data"]["viewer"]["accounts"][0]
days = int(sys.argv[1]) if len(sys.argv) > 1 else 7
now = datetime.datetime.now(datetime.timezone.utc); since = (now - datetime.timedelta(days=days)).strftime("%Y-%m-%dT00:00:00Z"); until = now.strftime("%Y-%m-%dT%H:%M:%SZ")
req = collections.Counter(); reads = collections.Counter(); rows = collections.Counter()
w = gql('query{viewer{accounts(filter:{accountTag:"%s"}){workersInvocationsAdaptive(limit:5000,filter:{datetime_geq:"%s",datetime_lt:"%s",scriptName:"kigyo-asiapac"}){dimensions{datetimeHour} sum{requests}}}}}' % (A, since, until))
for g in w["workersInvocationsAdaptive"]: req[g["dimensions"]["datetimeHour"][:10]] += g["sum"]["requests"]
d = gql('query{viewer{accounts(filter:{accountTag:"%s"}){d1AnalyticsAdaptiveGroups(limit:5000,filter:{datetime_geq:"%s",datetime_lt:"%s"}){dimensions{databaseId date} sum{readQueries rowsRead}}}}}' % (A, since, until))
for g in d["d1AnalyticsAdaptiveGroups"]:
    if g["dimensions"]["databaseId"][:8] in KIGYO_DB_PREFIX:
        reads[g["dimensions"]["date"]] += g["sum"]["readQueries"]; rows[g["dimensions"]["date"]] += g["sum"]["rowsRead"]
path = os.path.join(os.path.dirname(__file__), "..", "..", "docs", "kigyo_usage.csv")
have = set()
if os.path.exists(path): have = {r[0] for r in csv.reader(open(path)) if r}
today = now.strftime("%Y-%m-%d")
new = [["day", "workers_requests", "d1_read_queries", "d1_rows_read", "est_searches"]] if not have else []
for day in sorted(set(req) | set(reads)):
    if day in have or day == today: continue  # 今日は途中なので、翌日以降に足す
    new.append([day, req[day], reads[day], rows[day], round(reads[day] / 12)])
if new:
    with open(path, "a", newline="") as f: csv.writer(f).writerows(new)
for r in new: print(*r, sep=",")
print("今日(途中)", today, req[today], reads[today], rows[today])
