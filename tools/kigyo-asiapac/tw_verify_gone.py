import sqlite3,json,urllib.request,urllib.parse,time,os
from concurrent.futures import ThreadPoolExecutor
U='https://data.gcis.nat.gov.tw/od/data/api/6BBA2268-1367-4B42-9CCA-BC17499EBE8C?'
db=sqlite3.connect('world_tw_names.sqlite'); db.execute('CREATE TABLE IF NOT EXISTS vg (id TEXT PRIMARY KEY, found INTEGER)')
new={r[0] for r in db.execute('select id from wcorp')}; done={r[0] for r in db.execute('select id from vg')}
cur={}
for l in open('cur_tw.jsonl',encoding='utf-8'):
    r=json.loads(l); cur[r[1]]=r[2]
todo=[(i,n) for i,n in cur.items() if i not in new and i not in done]
print('候補',len(todo),flush=True)
def chk(a):
    i,n=a
    for t in range(4):
        try:
            r=urllib.request.urlopen(U+urllib.parse.urlencode({'$format':'json','$top':1000,'$filter':'Company_Name like %s and Company_Status eq 01'%n}),timeout=90).read().decode()
            j=json.loads(r) if r.startswith('[') else []
            time.sleep(0.2)
            return i,any(x.get('Business_Accounting_NO')==i for x in j),j
        except Exception: time.sleep(3*(t+1))
    return i,None,[]
k=0
with ThreadPoolExecutor(4) as ex:
    for i,f,j in ex.map(chk,todo):
        if f is None: continue
        db.execute('INSERT OR REPLACE INTO vg VALUES (?,?)',(i,1 if f else 0))
        for x in j:  # 見つかった会社の行も新に足す(足すだけ)
            if x.get('Business_Accounting_NO') and x['Business_Accounting_NO'] not in new and x['Business_Accounting_NO']==i:
                loc=x.get('Company_Location') or ''
                d=(x.get('Company_Setup_Date') or '').strip()
                since='%04d-%s-%s'%(int(d[:-4])+1911,d[-4:-2],d[-2:]) if len(d)>=6 and d.isdigit() else ''
                db.execute('INSERT OR IGNORE INTO wcorp VALUES (?,?,?,?,?,?,?,?)',('TW',i,x.get('Company_Name',''),'',loc[:8],'',since,''))
        k+=1
        if k%200==0: db.commit(); print(k,flush=True)
db.commit(); print('完了',k)
