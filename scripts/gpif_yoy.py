#!/usr/bin/env python3
"""GPIFの保有株数を前年度末と比べた増減を、index.html のGPIFの行(出典キー gpif26)の説明に足す(2026/12/30追加。足すだけ・何度動かしても同じ)。
新=GPIF公式の「保有全銘柄(2025年度末)」、旧=「保有全銘柄(2024年度末)」のExcel(銘柄コード=ISINで結ぶ)。

python3 scripts/gpif_yoy.py NEW.xlsx OLD.xlsx [--apply]"""
import sys,re,unicodedata,openpyxl,math
new,old=sys.argv[1],sys.argv[2];ap='--apply' in sys.argv
def nz(s):return unicodedata.normalize('NFKC',s or '').replace('株式会社','').replace(' ','').replace('・','').replace('　','').upper()
def nm(x):
    x=re.sub(r'[^a-z0-9 ]',' ',x.lower().replace('&',' and '));return ' '.join(w for w in x.split() if w not in('inc','corp','corporation','co','company','ltd','plc','the','holdings','holding','group','class','cl','a','com','new','de','nv','sa','ord','shs','cap','stk'))
def load(f):
    wb=openpyxl.load_workbook(f,read_only=True,data_only=True);J={};F={}
    for r in wb['国内株式'].iter_rows(min_row=6,values_only=True):
        if isinstance(r[0],int) and r[2]:J[r[1]]=(nz(r[2]),int(r[4]),int(r[5]))
    for r in wb['外国株式'].iter_rows(min_row=5,values_only=True):
        if isinstance(r[0],int) and r[2]:F[r[1]]=(nm(r[2]),int(r[3]),int(r[4]))
    return J,F
# 有価証券報告書(発行済株式総数の推移の注記)で2025/3/31より後の株式分割の倍率を確かめた会社(2026/12/30)。GPIFの2026/3/31の株数は分割後に直された数なので、前年度末の株数を倍率で換算して比べる
SPLIT={'1878':5,'4062':2,'5401':4,'5803':6,'7012':5,'7013':7,'7181':3,'7532':5,'8001':5,'9602':5,'9684':3,'9843':5,'7735':2,'7453':2,'8830':2,'5108':2,'8473':2,'3391':5}
NOTE={'3391':'(ツルハは2025/9/1に1株→5株の分割と、ウエルシアHDとの株式交換(有価証券報告書に記載)があったため、増えた分には株式交換で受け取った株が含まれる可能性があります)'}
NJ,NF=load(new);OJ,OF=load(old)
nj={v[0]:(k,v) for k,v in NJ.items()};nf={v[0]:(k,v) for k,v in NF.items()}
p='site/index.html';s=open(p,encoding='utf-8').read();n=[0,0,0]
pat=re.compile(r"\['((?:jp|us)_\w+)','GPIF\(年金積立金管理運用独立行政法人\)','([^']*)','((?:[^'\\]|\\.)*)',\['gpif26'((?:,'\w+')*)\],2026\],")
def cname(k):
    m=re.search(r"\n%s:\(\)=>\{\nconst N = \[\{\"id\": \"co\", \"name\": \"([^\"]+)\""%k,s);return m.group(1) if m else ''
def rep(m):
    k,lab,desc,more=m.groups()
    desc=re.sub(r'。前年度末\(2025/3/31[^。]*','',desc)
    desc=re.sub(r'。株式分割などで株数が大きく変わった可能性があるため、増減は出していません','',desc);desc=re.sub(r'。株数が大きく変わっており、株式分割などの可能性があるため、増減は出していません\(分割の有無を開示で確かめられた会社だけ後で足します\)','',desc)
    q1=int(re.search(r'(?:現在 |株式 )([\d,]+)株',desc if '】2026/3/31現在 ' in desc else lab).group(1).replace(',',''))
    if k.startswith('jp_'):
        hit=nj.get(nz(cname(k)));O=OJ
    else:
        mm=re.search(r'GPIFの公式Excel',desc);hit=None;
        # 米国は株数で新ファイルの行を探す
        for isin,v in NF.items():
            if v[1]==q1 and isin.startswith('US'):hit=(isin,v);break
        O=OF
    if not hit:return m.group(0)
    isin,v=hit;q1,v1=v[1],v[2]
    if isin not in O:add='前年度末(2025/3/31)の公式Excelには載っておらず、増減は出していません'
    else:
        q0,v0=O[isin][1],O[isin][2];fct=SPLIT.get(k[3:],1) if k.startswith('jp_') else 1;q0raw=q0;q0=q0*fct;r=q1/q0;pp=(v1/q1)/(v0/q0)
        if (r>=1.8 or r<=0.55) or (fct==1 and r>1.2 and pp<0.62):add='前年度末(2025/3/31)の保有は%s株。株数が大きく変わっており、株式分割などの可能性があるため、増減は出していません(分割の有無を開示で確かめられた会社だけ後で足します)'%format(q0,',');n[2]+=1;print('OMIT',k,q0,q1)
        else:
            d=q1-q0;sp=('(分割前の%s株を、有価証券報告書で確かめた株式分割の倍率%d倍で換算)'%(format(q0raw,','),fct)) if fct>1 else '';add='前年度末(2025/3/31、GPIF公式Excel)の保有は%s株で、%s株%s(%+.1f%%)'%(format(q0,','),format(abs(d),','),'増' if d>0 else '減' if d<0 else '(変化なし)',(r-1)*100)+sp+(NOTE.get(k[3:],'') if k.startswith('jp_') else '') if d else '前年度末(2025/3/31、GPIF公式Excel)の保有は%s株で、変化なし'%format(q0,',');n[0]+=1
    n[1]+=1
    return "['%s','GPIF(年金積立金管理運用独立行政法人)','%s','%s',['gpif26'%s],2026],"%(k,lab,desc+'。'+add,more)
s2=pat.sub(rep,s);print('増減を足した',n[0],'分割などで出さない',n[2],'行',n[1])
if ap:open(p,'w',encoding='utf-8').write(s2)
