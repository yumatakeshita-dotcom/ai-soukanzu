#!/usr/bin/env python3
"""米国の公的年金(CalPERS・CalSTRS・NY州・テキサス教職員・ワシントン州・ウィスコンシン州・オハイオ州職員)の13F(四半期の持ち株報告)から、
相関図の米国の会社(inbox/form4/state.json のCIKの会社)の保有株数を読み、割合=株数÷最新の発行済み株数 を /tmp/pension13f.json に書く(読むだけ)。
SEC_UA が要る。 python3 scripts/pension13f.py"""
import json,re,os,sys,time,subprocess
import xml.etree.ElementTree as ET
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA=os.environ.get('SEC_UA')
if not UA:sys.exit('SEC_UA がありません')
FUNDS={'CalPERS':(919079,'California Public Employees Retirement System'),'CalSTRS':(1081019,'California State Teachers Retirement System'),
 'NYSCRF':(810265,'New York State Common Retirement Fund'),'TRS Texas':(796848,'Teacher Retirement System of Texas'),
 'WSIB':(943712,'Washington State Investment Board'),'SWIB':(854157,'State of Wisconsin Investment Board'),'OPERS':(1007280,'Public Employees Retirement System of Ohio'),
 'CPPIB':(1283718,'Canada Pension Plan Investment Board'),'OTPP':(937567,'Ontario Teachers Pension Plan Board'),'PSP':(1396318,'Public Sector Pension Investment Board'),
 'AIMCo':(1463559,'Alberta Investment Management Corp'),'QIA':(1441449,'Qatar Investment Authority'),'Mubadala':(1704268,'Mubadala Investment Co PJSC'),
 'NPS':(1608046,'National Pension Service'),'Temasek':(1021944,'Temasek Holdings (Private) Ltd'),'Kuwait':(933491,'Kuwait Investment Authority')}
def get(u):
    for _ in range(3):
        r=subprocess.run(['curl','-s','-m','50','-A',UA,u],capture_output=True)
        if r.stdout and b'<html' not in r.stdout[:300].lower():return r.stdout
        time.sleep(1)
    return r.stdout
def nm(n):
    n=re.sub(r'[^a-z0-9 ]',' ',n.lower().replace('&',' and '));w=[x for x in n.split() if x not in('inc','corp','corporation','co','company','ltd','plc','the','holdings','holding','group','class','cl','a','com','new','de','nv','sa','ord','shs','cap','stk')]
    return ' '.join(w)
S=json.load(open(R+'/inbox/form4/state.json'))['cik'];co={}
for k,c in S.items():
    d=json.loads(get('https://data.sec.gov/submissions/CIK%010d.json'%int(c)));co[nm(d['name'])]=(k,int(c),d['name'])
out={}
for fk,(fc,fn) in FUNDS.items():
    sub=json.loads(get('https://data.sec.gov/submissions/CIK%010d.json'%fc))['filings']['recent']
    i=next((j for j,f in enumerate(sub['form']) if f=='13F-HR'),None)
    if i is None:print(fk,'13Fなし');continue
    acc=sub['accessionNumber'][i];rep=sub['reportDate'][i];fd=sub['filingDate'][i]
    idx=get('https://www.sec.gov/Archives/edgar/data/%d/%s/'%(fc,acc.replace('-','')))
    xs=re.findall(rb'href="(/Archives/edgar/data/[^"]+\.xml)"',idx);doc=None
    for x in xs:
        if b'primary_doc' in x:continue
        doc=x.decode();break
    if not doc:print(fk,'no infotable',acc);continue
    X=get('https://www.sec.gov'+doc);X=re.sub(rb'\sxmlns(:\w+)?="[^"]+"',b'',X);X=re.sub(rb'<(/?)\w+:',rb'<\1',X);X=re.sub(rb'\s\w+:\w+="[^"]*"',b'',X)
    sh={}
    for it in ET.fromstring(X).iter('infoTable'):
        n=nm(it.findtext('nameOfIssuer') or '');v=it.find('shrsOrPrnAmt');t=(v.findtext('sshPrnamtType') if v is not None else '')
        if t!='SH' or (it.findtext('putCall') or ''):continue
        if n in co:sh[n]=sh.get(n,0)+int(v.findtext('sshPrnamt'))
    for n,q in sh.items():
        k,c,full=co[n];out.setdefault(k,{'name':full,'cik':c,'rows':[]})['rows'].append({'fund':fn,'fk':fk,'shares':q,'report':rep,'filed':fd,'acc':acc,'fc':fc})
    print(fk,acc,rep,fd,len(sh),flush=True)
for k,o in out.items():
    try:
        j=json.loads(get('https://data.sec.gov/api/xbrl/companyconcept/CIK%010d/dei/EntityCommonStockSharesOutstanding.json'%o['cik']))
        u=sorted(j['units']['shares'],key=lambda x:x['end'])[-1];o['out']=u['val'];o['out_end']=u['end']
    except Exception as e:o['out']=None
json.dump(out,open('/tmp/pension13f.json','w'),ensure_ascii=False,indent=1)
print(len(out),'社')
