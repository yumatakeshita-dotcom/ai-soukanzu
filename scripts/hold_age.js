// 大株主の「確かめた日」の古さを数える(2026/12/30)。読むだけ。見張り役(watchdog.py の holdage_rows)が使う。
// 確かめた日=出典を開いて確かめた日(表の基準日ではない)。説明の「(YYYY/M/D、…確かめた|確認…)」の一番新しい日を会社ごとに数える。
const {chromium}=require('playwright');const {start}=require('./serve');
(async()=>{const srv=await start(8125);const b=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM,args:['--no-sandbox']}:{});const pg=await b.newPage();
await pg.goto('http://localhost:8125/',{waitUntil:'load',timeout:120000});await pg.waitForTimeout(5000);
const r=await pg.evaluate(([DAYS])=>{const re=/\((\d{4})\/(\d{1,2})\/(\d{1,2})(?:、[^)]{0,40})?(?:確かめた|確認)/g;const out=[];
 const cut=Date.now()-90*864e5;const rows=[];
 htCollect().forEach(c=>{let last=0,n=0;c.rows.forEach(x=>{n++;let m;re.lastIndex=0;while((m=re.exec(x.raw||''))){const t=Date.UTC(+m[1],+m[2]-1,+m[3]);if(t>last)last=t}});out.push([c.key,c.name||c.key,n,last?new Date(last).toISOString().slice(0,10):'']);if(DAYS&&last&&last<cut)c.rows.forEach(x=>rows.push({co:c.key,holder:x.holder,raw:x.raw||'',src:(x.src||[]).map(k=>[k,(DS[k]||[])[1]||''])}))});return DAYS?rows:out},[+(process.env.HOLD_ROWS||0)]);
console.log(JSON.stringify(r));await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
