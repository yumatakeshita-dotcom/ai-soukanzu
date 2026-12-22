import json, os, sys, urllib.request, time
from concurrent.futures import ThreadPoolExecutor
out="/tmp/fi/raw"
total=json.load(urllib.request.urlopen("https://avoindata.prh.fi/opendata-ytj-api/v3/companies?totalResults=true&maxResults=1",timeout=60))["totalResults"]
pages=(total+99)//100
def get(p):
    f=f"{out}/{p}.json"
    if os.path.exists(f): return
    for t in range(4):
        try:
            b=urllib.request.urlopen(f"https://avoindata.prh.fi/opendata-ytj-api/v3/companies?page={p}",timeout=90).read()
            json.loads(b); open(f+".tmp","wb").write(b); os.rename(f+".tmp",f); return
        except Exception as e: time.sleep(3*(t+1))
    print("fail",p,flush=True)
with ThreadPoolExecutor(8) as ex: list(ex.map(get,range(1,pages+1)))
print("done",pages)
