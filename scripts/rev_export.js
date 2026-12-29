// 向きが逆の疑いのある出資の線の一覧を site/data/revlines.js に書く(2026/12/29追加。何度動かしても同じ)。
// 決まりは site/data/common.js の cmMarkRev(質問欄・出資の一覧・本体の注記が同じ決まりを使う)。元のデータは変えない。
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,'site',decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p+='/index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.end(d)})}).listen(8135,async()=>{
 const b=await chromium.launch();const pg=await b.newPage();
 const old=fs.existsSync(path.join(ROOT,'site/data/revlines.js'));
 await pg.route('**/data/revlines.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:'const REVLINES=[];'}));   // 注記なしの状態で数える
 await pg.goto('http://localhost:8135/');await pg.waitForFunction(()=>window.__askTest,{timeout:90000});
 const rows=await pg.evaluate(()=>{const G=cmBuild();try{invApplySrc(G)}catch(e){}cmMarkRev(G);
  return G.edges.filter(e=>e.rv).map(e=>[G.nodes[e.a].k,G.nodes[e.b].k,e.rv,G.nodes[e.a].n,G.nodes[e.b].n])});
 rows.sort((x,y)=>(x[0]+x[1]).localeCompare(y[0]+y[1]));
 const body='/* 向きが逆の疑いのある出資の線(scripts/rev_export.js が作る。手で直さない)。[出資する側の点の名前, される側, 理由の番号, 表示名, 表示名] */\nconst REVLINES='+JSON.stringify(rows)+';\n';
 fs.writeFileSync(path.join(ROOT,'site/data/revlines.js'),body);console.log('向きが逆の疑いの線:',rows.length,'本 → site/data/revlines.js');
 await b.close();srv.close()});
