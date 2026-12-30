#!/usr/bin/env python3
"""Form 4の取引コード(2026/12/30追加)。state.json の各行の取引について、届け出のXMLから取引コード(P・S・F・M・A・G…)・
取得/処分(A/D)・株数・事前の売却計画(10b5-1)の印を読み、site/index.html の /*F4C_START*/〜/*F4C_END*/ の間(F4CODES)を作り直す
(元の行は変えない。説明の終わりに足して見せるだけ)。F(税金の源泉)・M(オプション行使)は「売り」「買い」に含めない。
SEC_UA が要る。 python3 scripts/form4_codes.py [--apply]"""
import json,re,os,sys,time,subprocess
import xml.etree.ElementTree as ET
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ST=R+'/inbox/form4/state.json';CF=R+'/inbox/form4/codes.json';PEN=json.load(open(R+'/inbox/form4/pen.json'))
UA=os.environ.get('SEC_UA')
if not UA:sys.exit('SEC_UA がありません')
NAME={'P':'公開市場などでの購入','S':'公開市場などでの売却','F':'税金の源泉のための株の差し引き(売りではない)','M':'オプション・権利の行使や転換(売買ではない)','A':'会社からの付与・株式報酬','G':'贈与','D':'会社への処分','C':'派生証券の転換','X':'オプションの行使','J':'その他(届け出の説明を見る必要あり)','I':'会社からの裁量による取得','W':'相続などによる取得・処分','V':'届け出の自主報告','L':'少額の取得(小口)','E':'権利の失効','H':'権利の失効','K':'エクイティ・スワップ','O':'オプションの行使(市場外)','U':'公開買付けへの応募','Z':'議決権信託への預け入れ・引き出し'}
def get(u):
    for _ in range(3):
        r=subprocess.run(['curl','-s','-A',UA,u],capture_output=True,timeout=40)
        if r.stdout and b'<html' not in r.stdout[:200].lower():return r.stdout
        time.sleep(1)
    return r.stdout
def norm(n):return re.sub(r'[^a-z ]','',n.lower().replace(',',' ').replace('.',' ')).split()
def match(owner,en):
    o=norm(owner);e=[w for w in norm(en) if w not in('jr','sr','ii','iii')]
    if len(e)<2:return False
    return e[-1] in o and e[0][:3]==(next((w for w in o if w!=e[-1] and len(w)>1),'')[:3])
def doc_of(k,cik,acc,cache):
    sub=cache.get(k)
    if sub is None:
        sub=json.loads(get('https://data.sec.gov/submissions/CIK%010d.json'%int(cik)))['filings']['recent'];cache[k]=sub
    for i,a in enumerate(sub['accessionNumber']):
        if a==acc:return sub['primaryDocument'][i].split('/')[-1]
    return None
def main():
    S=json.load(open(ST));C=json.load(open(CF)) if os.path.exists(CF) else {}
    cache={};n=0
    for k,rows in S['rows'].items():
        cik=S['cik'][k]
        for acc in sorted({r[6] for r in rows}):
            if acc in C:continue
            doc=doc_of(k,cik,acc,cache)
            if not doc:C[acc]={'tx':[],'p':0,'miss':1};continue
            try:r=ET.fromstring(get('https://www.sec.gov/Archives/edgar/data/%d/%s/%s'%(int(cik),acc.replace('-',''),doc)))
            except Exception:continue
            nm=r.findtext('reportingOwner/reportingOwnerId/rptOwnerName') or ''
            ja=[j for j,en in PEN.get(k,[]) if match(nm,en)]
            fn=' '.join((f.text or '') for f in r.findall('footnotes/footnote'))
            p=1 if ((r.findtext('aff10b5One') or '').lower() in('1','true') or re.search(r'10b5-?1',fn)) else 0
            tx=[]
            for t in r.findall('nonDerivativeTable/nonDerivativeTransaction'):
                tx.append([t.findtext('securityTitle/value'),t.findtext('ownershipNature/directOrIndirectOwnership/value'),t.findtext('ownershipNature/natureOfOwnership/value') or '',t.findtext('transactionDate/value'),t.findtext('transactionCoding/transactionCode'),t.findtext('transactionAmounts/transactionAcquiredDisposedCode/value'),t.findtext('transactionAmounts/transactionShares/value')])
            C[acc]={'tx':tx,'p':p,'ja':ja[:1]};n+=1
            if n%50==0:json.dump(C,open(CF,'w'),ensure_ascii=False)
    json.dump(C,open(CF,'w'),ensure_ascii=False)
    # 人・会社・最新の日付ごとの文
    out={}
    for k,rows in S['rows'].items():
        by={}
        for r in rows:by.setdefault(r[0],[]).append(r)
        for ja,rs in by.items():
            latest=max(r[4] for r in rs);parts=[];p10=0
            for r in sorted(rs,key=lambda r:(r[1],r[2]!='D',r[3])):
                c=C.get(r[6],{});hit=[t for t in c.get('tx',[]) if t[0]==r[1] and t[1]==r[2] and (t[2] or '')==(r[3] or '') and t[3]==r[4]]
                kind='直接' if r[2]=='D' else '間接'+('('+(r[3] or '')+')' if r[3] else '')
                if hit:
                    cs=[]
                    for t in hit:
                        code=t[4] or '?';sh=int(round(float(t[6]))) if t[6] else 0
                        cs.append('コード%s(%s、%s %s株)'%(code,NAME.get(code,'届け出の説明を見る'),'取得' if t[5]=='A' else '処分',format(sh,',')))
                    parts.append('%s %s: %s'%(kind,r[4].replace('-','/'),'・'.join(cs)))
                    p10=p10 or c.get('p',0)
                else:parts.append('%s %s: 取引ではなく保有欄の報告'%(kind,r[4].replace('-','/')))
            txt='取引の種類(Form 4の取引コードのとおり。コードF・Mは売り・買いに含めない): '+'、'.join(parts)
            if p10:txt+='。この届け出に、事前に決めた売買計画(10b5-1)の印または記載がある'
            out['%s|%s|%s'%(k,ja,latest.replace('-','/'))]=txt.replace("'","’").replace('%','')
    print('コードを読んだ届け出',n,'文',len(out))
    if '--apply' in sys.argv:
        p=R+'/site/index.html';s=open(p,encoding='utf-8').read()
        a=s.index('/*F4C_START*/');e=s.index('/*F4C_END*/')
        body='/*F4C_START*/\n/* Form 4の取引コード(2026/12/30追加。scripts/form4_codes.py が作る。手で直さない) */\nconst F4CODES='+json.dumps(out,ensure_ascii=False)+';\n'
        s=s[:a]+body+s[e:];open(p,'w',encoding='utf-8').write(s)
main()
