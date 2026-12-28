const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.cwd()+'/site/index.html');await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{const G=cmBuild();invApplySrc(G);const out={};
G.edges.forEach(e=>{if(e.k!=='invest'&&e.k!=='invest2')return;if(!/^\d+(\.\d+)?%$/.test(e.l||''))return;if(e.src&&e.src.length)return;
const t=G.nodes[e.b].n;(out[t]=out[t]||[]).push([G.nodes[e.a].n,e.l,e.y||''])});return out});
fs.writeFileSync(process.argv[2]||'/tmp/holders.json',JSON.stringify(r));
const ks=Object.keys(r);console.log(ks.length,ks.reduce((a,k)=>a+r[k].length,0));console.log(ks.slice(0,15).join(','));await b.close()})();
