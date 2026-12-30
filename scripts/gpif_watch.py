#!/usr/bin/env python3
"""GPIFの新しい「保有全銘柄」Excelの知らせ(2026/12/30追加。毎年7月ごろ。読むだけ)。
GPIF公式の運用状況ページ(operation/last-years-results.html)の「保有全銘柄(20XX年度末)」のリンクを見て、
前回の記録(inbox/holders/gpif_seen.json)と違えば Excelを inbox/holders/gpif/ に保存し、
inbox/holders/gpif_new-日付.md に「更新の手順」を書く(サイトの行は自動では書き換えない)。sec_watch.py(毎週火曜)から呼ばれる。"""
import re,os,json,subprocess,datetime
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def get(u,b=False):
    r=subprocess.run(['curl','-s','-m','90','-L','-A','Mozilla/5.0',u],capture_output=True).stdout
    return r if b else r.decode('utf-8','ignore')
def main():
    h=get('https://www.gpif.go.jp/operation/last-years-results.html')
    m=re.search(r'<a href="(https://www\.gpif\.go\.jp/[^"]+\.xlsx?)">保有全銘柄（(\d{4})年度末）',h)
    if not m:print('GPIFの保有全銘柄のリンクが見つかりません(ページの形が変わった可能性)');return
    url,yr=m.group(1),m.group(2);sf=R+'/inbox/holders/gpif_seen.json'
    seen=json.load(open(sf)) if os.path.exists(sf) else {'year':'2025','url':'https://www.gpif.go.jp/operation/73509681gpif/unyoujoukyou_2025_12_1.xlsx'}
    if yr==seen['year'] and url==seen['url']:print('GPIFの保有全銘柄: 新しいものはありません(%s年度末)'%yr);return
    os.makedirs(R+'/inbox/holders/gpif',exist_ok=True);f=R+'/inbox/holders/gpif/%s.xlsx'%yr
    open(f,'wb').write(get(url,True))
    prev=R+'/inbox/holders/gpif/%s.xlsx'%seen['year']
    with open(R+'/inbox/holders/gpif_new-%s.md'%datetime.date.today().isoformat(),'a',encoding='utf-8') as fp:
        fp.write('- GPIFの新しい保有全銘柄(%s年度末): %s\n  - 保存: %s\n  - 更新の手順: (1) 国内・外国の株数の行を足し直す(出典キー gpif26 は年を分けた新しいキーにする。前の年の行は消さない) (2) `python3 scripts/gpif_yoy.py %s %s --apply` で前年度末との増減を足す (3) 発行済み株数は `scripts/yuho_cover.py` で確かめる (4) `npm run check` のあと共有リンクに公開\n'%(yr,url,f,f,prev))
    json.dump({'year':yr,'url':url},open(sf,'w'))
    print('GPIFの新しい保有全銘柄を見つけました:',yr,'年度末')
if __name__=='__main__':main()
