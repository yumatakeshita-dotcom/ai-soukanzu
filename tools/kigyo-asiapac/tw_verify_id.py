import os,sqlite3,json,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
U='https://data.gcis.nat.gov.tw/od/data/api/5F64D864-61CB-4D0D-8AD9-492047CC1EA6?'
db=sqlite3.connect(os.environ.get('TW_DIR','/home/user/work_tw')+'/world_tw_names.sqlite')
db.execute('CREATE TABLE IF NOT EXISTS vid (id TEXT PRIMARY KEY, status TEXT, name TEXT, loc TEXT, since TEXT)')
new={r[0] for r in db.execute('select id from wcorp')}; done={r[0] for r in db.execute('select id from vid')}
cur=[json.loads(l)[1] for l in open(os.environ.get('TW_DIR','/home/user/work_tw')+'/cur_tw.jsonl',encoding='utf-8')]
todo=[i for i in cur if i not in new and i not in done]
print('候補',len(todo),flush=True)
def chk(i):
    for t in range(4):
        try:
            r=urllib.request.urlopen(U+urllib.parse.urlencode({'$format':'json','$filter':'Business_Accounting_NO eq '+i,'$skip':0,'$top':1}),timeout=60).read().decode()
            time.sleep(0.25)
            j=json.loads(r) if r.startswith('[') else []
            return i,(j[0] if j else {})
        except Exception: time.sleep(3*(t+1))
    return i,None
k=0
with ThreadPoolExecutor(4) as ex:
    for i,x in ex.map(chk,todo):
        if x is None: continue
        d=(x.get('Company_Setup_Date') or '').strip()
        since='%04d-%s-%s'%(int(d[:-4])+1911,d[-4:-2],d[-2:]) if len(d)>=6 and d.isdigit() else ''
        db.execute('INSERT OR REPLACE INTO vid VALUES (?,?,?,?,?)',(i,x.get('Company_Status_Desc','(記録なし)') if x else '(記録なし)',x.get('Company_Name',''),(x.get('Company_Location') or '')[:8],since))
        k+=1
        if k%500==0: db.commit(); print(k,flush=True)
db.commit(); print('完了',k,flush=True)
