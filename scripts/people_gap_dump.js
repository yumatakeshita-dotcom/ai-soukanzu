// 人物が0〜1人の会社の一覧を /tmp/names.json に書き出す(読むだけ)。使い方: node scripts/people_gap_dump.js [出力先]。2026/12/25追加
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.PW_CHROMIUM||undefined});const p=await b.newPage();
await p.goto('file://'+require('path').join(__dirname,'..','site','index.html')+'',{waitUntil:'load',timeout:180000});await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{const out=[];for(const c of Object.keys(DATA)){if(!COMPANIES[c])continue;let d;try{d=DATA[c]()}catch(e){continue}
 const ppl=d.N.filter(n=>n.kind==='p');if(ppl.length>1)continue;const co=d.N.find(n=>n.id===d.center);
 out.push({k:c,name:COMPANIES[c].name,cn:co&&co.name,ppl:ppl.map(n=>d.EN[n.id]||n.name),n:d.N.length,desc:(co&&co.desc||'').slice(0,120)})}
 return {out,uni:typeof UNI!=='undefined'?UNI.map(u=>({n:u.n,w:u.w,f:u.f})):[]}});
fs.writeFileSync(''+(process.argv[2]||'/tmp/names.json')+'',JSON.stringify(r));console.log(r.out.length,r.uni.length);await b.close()})();
