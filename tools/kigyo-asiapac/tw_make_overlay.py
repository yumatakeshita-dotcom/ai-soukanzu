import os,sqlite3,json,subprocess,collections
db=sqlite3.connect(os.environ.get('TW_DIR','/home/user/work_tw')+'/world_tw_names.sqlite')
cur={}
for l in open(os.environ.get('TW_DIR','/home/user/work_tw')+'/cur_tw.jsonl',encoding='utf-8'):
    r=json.loads(l); cur[r[1]]=(r[2],r[4],r[6])
new={i:(n,c,s) for i,n,c,s in db.execute('select id,name,city,since from wcorp')}
vid={i:(st,n,c,s) for i,st,n,c,s in db.execute('select id,status,name,loc,since from vid')}
ids={}; cnt=collections.Counter()
for k,v in new.items():
    if k not in cur: ids[k]=[v[0],v[1],v[2],'n']; cnt['n']+=1
    elif v[0]!=cur[k][0] or v[1]!=cur[k][1]: ids[k]=[v[0],v[1],v[2],'c']; cnt['c']+=1
for k,(st,n,c,s) in vid.items():
    if k in new or k not in cur: continue
    if st=='核准設立':
        if n!=cur[k][0] or c!=cur[k][1]: ids[k]=[n,c,s,'c']; cnt['c生存']+=1
        else: cnt['変化なし(取り漏れ)']+=1
    else: ids[k]=['','','','x',st]; cnt['x:'+st]+=1
import datetime
out={'v':datetime.date.today().isoformat(),'ids':ids}
json.dump(out,open(os.environ.get("TW_DIR","/home/user/work_tw")+'/ov.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(cur),len(new),dict(cnt),len(json.dumps(out,ensure_ascii=False).encode()))
unver=[i for i in cur if i not in new and i not in vid]; print('未確認',len(unver))
