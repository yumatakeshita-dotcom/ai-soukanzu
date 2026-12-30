#!/usr/bin/env python3
"""日本の会社の新しい有価証券報告書・半期報告書の知らせ(2026/12/30追加。読むだけ)。
大株主の表にある日本の会社(キー jp_数字)について、j-lic.com の最新4件の書類IDを前回の記録(inbox/holders/docs_seen.json)と比べ、
新しい書類があれば inbox/holders/new_docs-日付.md に会社・書類名・IDを書く(3月決算の6月・12月決算の3月など、次の報告書が出た時期に気づくため)。
会社ごとの初回は記録を作るだけ(知らせは出さない)。時間の上限つきで、前回の続きから順番に見る。sec_watch.py(毎週火曜)の最後から呼ばれる。
python3 scripts/hold_newdoc.py [--budget 600]"""
import json,os,re,sys,time,datetime
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import holders_check2 as H2
SEEN=R+'/inbox/holders/docs_seen.json'
def main(budget=600):
    s=open(R+'/site/index.html',encoding='utf-8').read()
    codes=sorted(set(re.findall(r"\['jp_(\d{4}\w?)'",s)))
    st=json.load(open(SEEN)) if os.path.exists(SEEN) else {'docs':{},'next':0}
    first=not st['docs'];t0=time.time();new=[];n=len(codes);i=st.get('next',0)%max(n,1);done=0
    while done<n and time.time()-t0<budget:
        c=codes[i];i=(i+1)%n;done+=1
        try:d=H2.docs(c)
        except Exception:continue
        known=c in st['docs'];old=set(st['docs'].get(c,[]))
        if d and known:
            for did,title in d:
                if did not in old:new.append((c,did,title))
        if d:st['docs'][c]=sorted(old|{x[0] for x in d})
    st['next']=i;os.makedirs(os.path.dirname(SEEN),exist_ok=True);json.dump(st,open(SEEN,'w'),ensure_ascii=False)
    print('新しい報告書の確認:',done,'/',n,'社を見た。',('初回の記録づくり' if first else '新着 %d 件'%len(new)))
    if new:
        f=R+'/inbox/holders/new_docs-%s.md'%datetime.date.today().isoformat()
        with open(f,'a',encoding='utf-8') as fp:
            for c,did,t in new:fp.write('- %s: %s(書類ID %s)。大株主の表を開いて、数字と確かめた日を足す\n'%(c,t,did))
if __name__=='__main__':
    b=600
    if '--budget' in sys.argv:b=int(sys.argv[sys.argv.index('--budget')+1])
    main(b)
