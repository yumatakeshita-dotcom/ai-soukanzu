import json,glob,re,sys
pen=json.load(open('/tmp/vg/pen.json'));m5=json.load(open('/tmp/vg/def/meta_5290.json'))
tick=lambda k:k[3:].lower()
CO={}
def fm(n):return format(int(round(n)),',')
def dj(d):return d.replace('-','/')
rows='';ds={};cnt=0;skipped=[]
for fn in sorted(glob.glob('/tmp/f4/k_*.json')+glob.glob('/tmp/f4/out_us_WMT.json')):
    if fn.endswith('out_us_WMT.json'):
        data={'us_WMT':json.load(open(fn))['us_WMT']};k='us_WMT'
    else:
        k=re.search(r'k_(us_\w+)\.json',fn).group(1);data={k:json.load(open(fn))}
    ent=data[k]
    if not ent:continue
    cik=m5[k][3]
    by={}
    for ja,title,di,note,d,sh,acc,fd in ent:
        if not re.search(r'(?i)common|ordinary|class [abc]',title or ''):continue
        by.setdefault(ja,[]).append((title,di,note,d,sh,acc,fd))
    for ja,es in by.items():
        es.sort(key=lambda e:(e[0],e[1]!='D',e[2]))
        parts=[];dates=[];accs=[]
        for title,di,note,d,sh,acc,fd in es:
            t=(title or '').replace("'","’")
            kind='直接' if di=='D' else '間接'+('('+note.replace("'","’")+')' if note else '')
            parts.append('%s %s株[%s、%sの取引後]'%(kind,fm(sh),t,dj(d)))
            dates.append(d)
            if acc not in accs:accs.append(acc)
        latest=max(dates)
        label='Form 4の保有数(最新%sの取引後): '%dj(latest)+'・'.join(parts[:3])+('・ほか%d区分'%(len(parts)-3) if len(parts)>3 else '')
        label=label.replace('%','')
        desc="【時点】(2026/12/30、出典で確かめた: SECのForm 4(取締役・役員の保有株の届け出)の取引後の保有数。株の種類と、直接保有・間接保有(信託・配偶者・退職金口座など)の区分ごとの数で、合計の持ち分や発行済み株式に対する割合ではない。内訳: %s)"%('、'.join(parts))
        desc=desc.replace('%','')
        keys=[]
        for a in accs[:3]:
            dk='f4_%s_%s'%(tick(k),a.replace('-','')[-10:])
            ds[dk]="['%s Form 4(SEC、%s)','https://www.sec.gov/Archives/edgar/data/%d/%s/','f']"%(k[3:],a,cik,a.replace('-',''))
            keys.append("'%s'"%dk)
        rows+=" ['%s','%s','%s','%s',[%s],2026],\n"%(k,ja,label,desc,','.join(keys));cnt+=1
if '--apply' in sys.argv:
    p='/home/user/ai-soukanzu/site/index.html';s=open(p,encoding='utf-8').read()
    dsl='Object.assign(DS,{'+','.join('%s:%s'%(a,b) for a,b in ds.items())+'});\n'
    i=s.index("Object.assign(DS,{pr26_brk_wb");j=s.index('\n',i)+1
    s=s[:j]+dsl+s[j:]
    mk="\n ['us_PG','Vanguard Capital Management'"
    a=s.index(mk);e=s.index('\n',a+1)+1
    s=s[:e]+rows+s[e:]
    open(p,'w',encoding='utf-8').write(s)
print(cnt,'rows',len(ds),'ds')
if '--show' in sys.argv:print(rows[:3000])
