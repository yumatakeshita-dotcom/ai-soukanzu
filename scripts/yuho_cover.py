#!/usr/bin/env python3
"""有価証券報告書の「発行済株式」の表から、事業年度末現在の発行済株式総数(自己株式を含む)を読む(2026/12/30追加。読むだけ)。
引数の証券コードごとに、j-lic.com の書類一覧から事業年度末が 2026/3/31 に一番近い有価証券報告書をEDINETのPDFで開き、
結果を /tmp/cover.json に足す。 python3 scripts/yuho_cover.py 7203 6758 ..."""
import sys,os,re,json,subprocess,datetime,io,logging
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import holders_check2 as H
import pypdf
logging.disable(logging.CRITICAL)
OUT=os.environ.get('COVER_OUT','/tmp/cover.json')
res=json.load(open(OUT)) if os.path.exists(OUT) else {}
tg=datetime.date(2026,3,31)
def pdf(did):
    return subprocess.run(['curl','-s','-m','90','-L','-A','Mozilla/5.0','https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/%s.pdf'%did],capture_output=True).stdout
def one(c):
    ds=[d for d in H.docs(c) if d[1].startswith('有価証券報告書')]
    best=None
    for did,title in ds[:3]:
        m0=re.search(r'(\d{4})/(\d{2})/(\d{2})\)',title)
        if not m0:continue
        pe=datetime.date(int(m0.group(1)),int(m0.group(2)),int(m0.group(3)))
        if best and abs((pe-tg).days)>=best[0]:continue
        b=pdf(did)
        if b[:4]!=b'%PDF':continue
        r=pypdf.PdfReader(io.BytesIO(b));sh=[]
        for pg in r.pages:
            try:tx=pg.extract_text() or ''
            except Exception:continue
            k=tx.find('【発行済株式】')
            if k<0 and '事業年度末現在発行数' in tx:k=tx.find('事業年度末現在発行数')
            if k>=0:
                blk=re.sub(r'\s+',' ',tx[k:k+900]);mm=re.search(r'普通株式 ([\d,]{6,}) ([\d,]{6,})',blk)
                if mm:sh=[mm.group(1),mm.group(2)];break
        if sh:best=(abs((pe-tg).days),str(pe),did,sh,title)
    return best
for c in sys.argv[1:]:
    if c in res:continue
    try:res[c]=one(c)
    except Exception as e:res[c]=None
    json.dump(res,open(OUT,'w'),ensure_ascii=False);print(c,res[c],flush=True)
