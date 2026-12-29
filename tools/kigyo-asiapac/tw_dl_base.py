import urllib.request, json, os, sys, time
B="https://kigyo-asiapac.yuma-takeshita.workers.dev/c/%d.json"
out="/home/user/work_tw/cur_tw.jsonl"
done=set()
if os.path.exists("/home/user/work_tw/dl_done.txt"): done=set(map(int,open("/home/user/work_tw/dl_done.txt").read().split()))
for i in range(1861):
    if i in done: continue
    for t in range(5):
        try:
            rows=json.loads(urllib.request.urlopen(urllib.request.Request(B%i,headers={"User-Agent":"kigyo-health/1.0"}),timeout=60).read()); break
        except Exception: time.sleep(3*(t+1))
    else: print("fail",i); continue
    with open(out,"a",encoding="utf-8") as f:
        for r in rows:
            if r[0]=="TW": f.write(json.dumps(r,ensure_ascii=False)+"\n")
    open("/home/user/work_tw/dl_done.txt","a").write(f"{i}\n")
    time.sleep(0.3)
print("DL完了")
