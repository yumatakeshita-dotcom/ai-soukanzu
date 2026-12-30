import json,re,os,hashlib,subprocess,unicodedata
rows=json.load(open('/tmp/nodate.json'))
def fn(u):return '/tmp/rc/'+hashlib.md5(u.encode()).hexdigest()
tc={}
def text(u):
    if u in tc:return tc[u]
    f=fn(u)
    if not os.path.exists(f):tc[u]=None;return None
    d=open(f,'rb').read(5)
    if d[:4]==b'%PDF':
        t=subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True).stdout.decode('utf-8','ignore')
        if len(t)<20000 and os.path.exists(f+'.pages.json'):t=' '.join(json.load(open(f+'.pages.json')))
    else:
        import html
        t=open(f,encoding='utf-8',errors='ignore').read();t=re.sub(r'<[^>]+>',' ',t);t=html.unescape(t)
    t=unicodedata.normalize('NFKC',re.sub(r'\s+',' ',t));tc[u]=t;return t
def tok(h):
    h=unicodedata.normalize('NFKC',h);h=re.sub(r'\(.*?\)|（.*?）','',h)
    h=re.sub(r'(株式会社|有限会社|公益財団法人|Inc\.?|Corp\.?|LLC|Limited|Ltd\.?|,)','',h).replace(' ','').replace('　','').lower()
    return h[:4] if re.search(r'[぀-ヿ一-鿿]',h) else h[:6]
ok=[];no=[]
for r in rows:
    raw=r['raw'] or '';nums=re.findall(r'\d{1,3}(?:,\d{3})+',raw)[:4]
    if not nums:no.append((r['co'],r['holder'],'数字なし'));continue
    hit=None
    for k,u in r['src']:
        t=text(u)
        if not t:continue
        if not all(n in t for n in nums):continue
        T=tok(r['holder']);tt=t.replace(' ','').lower()
        for m in re.finditer(re.escape(nums[0]),t):
            seg=t[max(0,m.start()-700):m.end()+300].replace(' ','').lower()
            if T and T in seg:hit=(k,u);break
        if hit:break
    (ok if hit else no).append((r['co'],r['holder'],hit or '近くに名前なし/数字なし'))
print(len(ok),len(no))
json.dump([[a,b,c[0],c[1]] for a,b,c in ok],open('/tmp/rc/verified.json','w'),ensure_ascii=False)
for x in no:print(x[0],x[1][:28],x[2] if isinstance(x[2],str) else '')
