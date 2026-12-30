import json,re,subprocess,sys,os,time
import xml.etree.ElementTree as ET
pen=json.load(open('/tmp/vg/pen.json'));m5=json.load(open('/tmp/vg/def/meta_5290.json'))
UA=os.environ['SEC_UA']
def get(u):
    for _ in range(3):
        r=subprocess.run(['curl','-s','-A',UA,u],capture_output=True,timeout=40)
        if r.stdout and b'<html' not in r.stdout[:200].lower() or u.endswith('.json'):return r.stdout
        time.sleep(1)
    return r.stdout
def norm(n):return re.sub(r'[^a-z ]','',n.lower().replace(',',' ').replace('.',' ')).split()
def match(owner,en):
    o=norm(owner);e=[w for w in norm(en) if w not in('jr','sr','ii','iii')]
    if len(e)<2:return False
    return e[-1] in o and e[0][:3]==(next((w for w in o if w!=e[-1] and len(w)>1),'')[:3])
out={}
for k in sys.argv[1:]:
    if os.path.exists('/tmp/f4/k_%s.json'%k):continue
    cik=m5[k][3]
    sub=json.loads(get('https://data.sec.gov/submissions/CIK%010d.json'%cik))['filings']['recent']
    lst=[(sub['filingDate'][i],sub['accessionNumber'][i],sub['primaryDocument'][i]) for i,f in enumerate(sub['form']) if f=='4'][:140]
    res={}
    for fd,acc,doc in lst:
        raw=doc.split('/')[-1]
        x=get('https://www.sec.gov/Archives/edgar/data/%d/%s/%s'%(cik,acc.replace('-',''),raw))
        try:r=ET.fromstring(x)
        except Exception:continue
        if (r.findtext('issuer/issuerCik') or '').lstrip('0')!=str(cik):continue
        nm=r.findtext('reportingOwner/reportingOwnerId/rptOwnerName') or ''
        hit=[ja for ja,en in pen[k] if match(nm,en)]
        if not hit:continue
        for t in r.findall('nonDerivativeTable/nonDerivativeTransaction'):
            title=t.findtext('securityTitle/value');d=t.findtext('transactionDate/value')
            sh=t.findtext('postTransactionAmounts/sharesOwnedFollowingTransaction/value');di=t.findtext('ownershipNature/directOrIndirectOwnership/value')
            note=t.findtext('ownershipNature/natureOfOwnership/value') or ''
            if not sh:continue
            key=(hit[0],title,di,note)
            if key not in res or d>res[key][0]:res[key]=(d,float(sh),acc,fd)
        for t in r.findall('nonDerivativeTable/nonDerivativeHolding'):
            title=t.findtext('securityTitle/value');sh=t.findtext('postTransactionAmounts/sharesOwnedFollowingTransaction/value');di=t.findtext('ownershipNature/directOrIndirectOwnership/value')
            note=t.findtext('ownershipNature/natureOfOwnership/value') or ''
            if not sh:continue
            key=(hit[0],title,di,note);d=r.findtext('periodOfReport') or fd
            if key not in res or d>res[key][0]:res[key]=(d,float(sh),acc,fd)
    out[k]=[[*key,*v] for key,v in res.items()]
    print(k,len(lst),len(res),flush=True)
    json.dump(out[k],open('/tmp/f4/k_%s.json'%k,'w'),ensure_ascii=False)
json.dump(out,open('/tmp/f4/out_%s.json'%sys.argv[1],'w'),ensure_ascii=False)
