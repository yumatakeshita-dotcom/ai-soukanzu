#!/usr/bin/env python3
"""Form 4の毎週の更新(2026/12/30追加)。足すだけ・前の行は消さない。
追跡中の米国の会社(inbox/form4/state.json)の新しいForm 4を読み、図の人の名前と合う届け出に
前回より新しい取引があれば、その人の最新の保有数の行を site/index.html の /*F4W_START*/〜/*F4W_END*/ の間に足す。
行は「株の種類・直接/間接の区分ごとの取引後の保有数」で、合計の持ち分や割合ではない。
SEC_UA(名前とメール)が要る。 python3 scripts/form4_weekly.py [--apply] [--only us_WMT]"""
import json,re,os,sys,time,subprocess
import xml.etree.ElementTree as ET
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ST=R+'/inbox/form4/state.json';PEN=json.load(open(R+'/inbox/form4/pen.json'))
UA=os.environ.get('SEC_UA')
if not UA:sys.exit('SEC_UA がありません')
def get(u):
    for _ in range(3):
        r=subprocess.run(['curl','-s','-A',UA,u],capture_output=True,timeout=40)
        if r.stdout and (b'<html' not in r.stdout[:200].lower() or u.endswith('.json')):return r.stdout
        time.sleep(1)
    return r.stdout
def norm(n):return re.sub(r'[^a-z ]','',n.lower().replace(',',' ').replace('.',' ')).split()
def match(owner,en):
    o=norm(owner);e=[w for w in norm(en) if w not in('jr','sr','ii','iii')]
    if len(e)<2:return False
    return e[-1] in o and e[0][:3]==(next((w for w in o if w!=e[-1] and len(w)>1),'')[:3])
fm=lambda n:format(int(round(n)),',')
dj=lambda d:d.replace('-','/')
def fetch(k,cik,since):
    sub=json.loads(get('https://data.sec.gov/submissions/CIK%010d.json'%int(cik)))['filings']['recent']
    lst=[(sub['filingDate'][i],sub['accessionNumber'][i],sub['primaryDocument'][i]) for i,f in enumerate(sub['form']) if f=='4' and sub['filingDate'][i]>=since][:60]
    res={}
    for fd,acc,doc in lst:
        x=get('https://www.sec.gov/Archives/edgar/data/%d/%s/%s'%(int(cik),acc.replace('-',''),doc.split('/')[-1]))
        try:r=ET.fromstring(x)
        except Exception:continue
        if (r.findtext('issuer/issuerCik') or '').lstrip('0')!=str(int(cik)):continue
        nm=r.findtext('reportingOwner/reportingOwnerId/rptOwnerName') or ''
        hit=[ja for ja,en in PEN.get(k,[]) if match(nm,en)]
        if not hit:continue
        for tag in ('nonDerivativeTransaction','nonDerivativeHolding'):
            for t in r.findall('nonDerivativeTable/'+tag):
                title=t.findtext('securityTitle/value');sh=t.findtext('postTransactionAmounts/sharesOwnedFollowingTransaction/value')
                di=t.findtext('ownershipNature/directOrIndirectOwnership/value');note=t.findtext('ownershipNature/natureOfOwnership/value') or ''
                d=t.findtext('transactionDate/value') or r.findtext('periodOfReport') or fd
                if not sh:continue
                key=(hit[0],title,di,note)
                if key not in res or d>res[key][0]:res[key]=(d,float(sh),acc,fd)
    return [[*kk,*v] for kk,v in res.items()]
INGEST='--ingest' in sys.argv
ING={}
if INGEST:
    d=sys.argv[sys.argv.index('--ingest')+1]
    import glob
    for fn in glob.glob(d+'/k_*.json'):
        ING[re.search(r'k_(us_\w+)\.json',fn).group(1)]=json.load(open(fn))
def main():
    apply='--apply' in sys.argv;only=[a for a in sys.argv[1:] if a.startswith('us_')]
    if INGEST:only=list(ING)
    if '--only' in sys.argv:only=[sys.argv[sys.argv.index('--only')+1]]
    S=json.load(open(ST));since=S['since'];today=time.strftime('%Y-%m-%d')
    if INGEST:
        M=json.load(open(sys.argv[sys.argv.index('--meta')+1]))
        for k in ING:S['cik'].setdefault(k,M[k][3])
    rows='';ds={};n=0
    for k,cik in S['cik'].items():
        if only and k not in only:continue
        cur={tuple(r[:4]):r for r in S['rows'].get(k,[])}
        new=ING.get(k) if INGEST else fetch(k,cik,since);changed=set()
        for r in new:
            kk=tuple(r[:4])
            if not re.search(r'(?i)common|ordinary|class [abc]',r[1] or ''):continue
            if kk not in cur or r[4]>cur[kk][4]:cur[kk]=r;changed.add(r[0])
        S['rows'][k]=list(cur.values())
        for ja in changed:
            es=sorted([r for r in cur.values() if r[0]==ja],key=lambda e:(e[1],e[2]!='D',e[3]))
            parts=[];accs=[]
            for _,title,di,note,d,sh,acc,fd in es:
                t=(title or '').replace("'","’");kind='直接' if di=='D' else '間接'+('('+note.replace("'","’")+')' if note else '')
                parts.append('%s %s株[%s、%sの取引後]'%(kind,fm(sh),t,dj(d)))
                if acc not in accs:accs.append(acc)
            latest=max(e[4] for e in es)
            label='Form 4の保有数(最新%sの取引後): '%dj(latest)+'・'.join(parts[:3])+('・ほか%d区分'%(len(parts)-3) if len(parts)>3 else '')
            desc="【時点】(%s、出典で確かめた: SECのForm 4(取締役・役員の保有株の届け出)の取引後の保有数。株の種類と、直接保有・間接保有の区分ごとの数で、合計の持ち分や発行済み株式に対する割合ではない。前の行は消さずに残している。内訳: %s)"%(dj(today),'、'.join(parts))
            keys=[]
            for a in accs[:3]:
                dk='f4_%s_%s'%(k[3:].lower(),a.replace('-','')[-10:]);ds[dk]="['%s Form 4(SEC、%s)','https://www.sec.gov/Archives/edgar/data/%d/%s/','f']"%(k[3:],a,int(cik),a.replace('-',''))
                keys.append("'%s'"%dk)
            rows+=" ['%s','%s','%s','%s',[%s],2026],\n"%(k,ja,label.replace('%',''),desc.replace('%',''),','.join(keys));n+=1
    print('新しい行',n)
    if apply and n:
        p=R+'/site/index.html';s=open(p,encoding='utf-8').read()
        a=s.index('/*F4W_START*/');e=s.index('/*F4W_END*/')
        blk=s[a:e]
        i=blk.index('const F4NEW=[\n')+len('const F4NEW=[\n');j=blk.index('];\n/*F4W_DS*/')
        blk=blk[:j]+rows+blk[j:]
        blk=blk.replace('/*F4W_DS*/\n','/*F4W_DS*/\nObject.assign(DS,{'+','.join('%s:%s'%(x,y) for x,y in ds.items())+'});\n',1)
        s=s[:a]+blk+s[e:]
        open(p,'w',encoding='utf-8').write(s)
        S['since']=(time.strftime('%Y-%m-%d',time.gmtime(time.time()-7*86400)))
        json.dump(S,open(ST,'w'),ensure_ascii=False)
    elif apply:
        S['since']=time.strftime('%Y-%m-%d',time.gmtime(time.time()-7*86400));json.dump(S,open(ST,'w'),ensure_ascii=False)
main()
