// シンガポール(ACRA)の会社を、kigyo-asiapac と同じ形の静的ファイルにする
import fs from 'node:fs';
const [,, src, out] = process.argv;
// 国コードと出典は、ほかの国にも使えるように切り替えられる(2026-11-19。何も指定しなければシンガポール)
const CC = process.env.CC || 'SG', SOURCE = process.env.SOURCE || 'ACRA, data.gov.sg / Singapore Open Data Licence v1.0';
const LEG = new Set(["ltd","limited","plc","llp","llc","inc","lp","cic","sas","sarl","sa","sasu","eurl","sci","snc","as","asa","ans","da","ba","oy","oyj","ab","gmbh","ag","kg","ug","bv","nv","ou","tu","uu","mu","fie","co","company","the","pty","nl"]);
const core = (name) => { const s = String(name||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
  const toks = s.replace(/[^\p{L}\p{N}]+|_/gu," ").split(" ").filter(Boolean);
  for(;;){ if(toks.length>1&&LEG.has(toks[toks.length-1]))toks.pop(); else if(toks.length>1&&LEG.has(toks[0]))toks.shift();
    else if(toks.length>3&&(toks[0]==="trustee"||toks[0]==="trustees")&&(toks[1]==="for"||toks[1]==="of"))toks.splice(0,2); else break; }
  return toks.join(""); };
const fnv = (k) => { let h=2166136261; for(let i=0;i<k.length;i++) h=Math.imul(h^k.charCodeAt(i),16777619)>>>0; return h; };
// 英国は約1GB・520万社でメモリに載らないので、2回に分けて読む
//  1回目: 検索用の「先頭の文字」の数だけ数えて hot を決める  2回目: 読みながら箱ごとのファイルに書き足し、最後に箱ごとに仕上げる
const NB = Number(process.env.NB||700), ND = Number(process.env.ND||700), T = 1500;
const tmp = out + '/_tmp'; fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(tmp+'/c',{recursive:true}); fs.mkdirSync(tmp+'/n',{recursive:true});
async function scan(cb){ const { StringDecoder } = await import('node:string_decoder');
  const fd=fs.openSync(src,'r'); const buf=Buffer.alloc(1<<26); const dec=new StringDecoder('utf8');
  let H=null, ix=null, row=[],f='',q=false,n,carry='';
  const handle=(r)=>{ if(!H){H=r; ix=Object.fromEntries(H.map((h,i)=>[h,i])); return;} if(r.length===H.length) cb(r,ix); };
  const feed=(t)=>{ for(let i=0;i<t.length;i++){const c=t[i];
    if(q){ if(c==='"'){ if(t[i+1]==='"'){f+='"';i++;} else q=false; } else f+=c; }
    else if(c==='"') q=true; else if(c===','){row.push(f);f='';} else if(c==='\n'){row.push(f); handle(row); row=[];f='';} else if(c!=='\r') f+=c; } };
  while((n=fs.readSync(fd,buf,0,buf.length,null))>0){ let t=carry+dec.write(buf.subarray(0,n)); carry='';
    if(t.endsWith('"')){ carry='"'; t=t.slice(0,-1); }
    feed(t); }
  feed(carry+dec.end()); if(f||row.length){row.push(f); handle(row);} fs.closeSync(fd); }
// 1回目
const cores=[]; let total=0;
const oldsOf=(r,ix)=>(r[ix.former_names]||'').split(' / ').map(s=>s.trim()).filter(s=>s&&s!==r[ix.name]);
const keyList=(r,ix)=>{ const ct=core(r[ix.name]); const res=[[ct,null]]; const seen=new Set([ct]);
  for(const o of oldsOf(r,ix)){ const k=core(o); if(k.length<2||seen.has(k)) continue; seen.add(k); res.push([k,o]); } return res; };
await scan((r,ix)=>{ total++; for(const [k] of keyList(r,ix)) cores.push(k); });
console.log('pass1',total,'keys',cores.length);
const hot={}; let cur=cores;
const MAXL = Number(process.env.MAXL||6);
for (let L=2; L<MAXL; L++){ const cnt=new Map(); for(const c of cur){ if(c.length>L){ const p=c.slice(0,L); cnt.set(p,(cnt.get(p)||0)+1);} }
  hot[L]=new Set([...cnt].filter(([,n])=>n>T).map(([p])=>p)); cur=cur.filter(c=>c.length>L&&hot[L].has(c.slice(0,L))); }
cores.length=0; cur=null;
// 2回目: 箱ごとの一時ファイルに1行ずつ(JSON)足す
const bufN=new Map(), bufD=new Map(); let pending=0;
const add=(m,i,line)=>{ let a=m.get(i); if(!a){a=[];m.set(i,a);} a.push(line); pending++; };
const flush=()=>{ for(const [m,dir] of [[bufN,'n'],[bufD,'c']]){ for(const [i,a] of m){ fs.appendFileSync(`${tmp}/${dir}/${i}.jsonl`,a.join('\n')+'\n'); } m.clear(); } pending=0; };
await scan((r,ix)=>{ const c=r[ix.industry_code], d=r[ix.industry]; const id=r[ix.id], name=r[ix.name], addr=r[ix.address];
  const olds=oldsOf(r,ix);
  add(bufD, fnv(CC+':'+id)%ND, JSON.stringify([CC,id,name,r[ix.type],addr,r[ix.postal_code],r[ix.established], c?(d?`${c} ${d}`:`SIC ${c}`):(d||''), olds.join(' / ')]));
  for(const [k,o] of keyList(r,ix)){ let L=2; while(L<MAXL && k.length>L && hot[L]?.has(k.slice(0,L))) L++;
    add(bufN, fnv(k.slice(0,L))%NB, JSON.stringify(o===null?[CC,id,name,addr]:[CC,id,o,addr,name])); }
  if(pending>400000) flush(); });
flush();
// 仕上げ: 箱ごとに読み直して書き出す
fs.mkdirSync(out+'/c',{recursive:true}); fs.mkdirSync(out+'/n',{recursive:true});
let maxn=0,maxd=0;
for(let i=0;i<NB;i++){ const p=`${tmp}/n/${i}.jsonl`; let a=fs.existsSync(p)?fs.readFileSync(p,'utf8').split('\n').filter(Boolean).map(x=>JSON.parse(x)):[];
  a.sort((x,y)=>x[2].localeCompare(y[2])); const j=JSON.stringify(a); maxn=Math.max(maxn,j.length); fs.writeFileSync(`${out}/n/${i}.json`,j); }
for(let i=0;i<ND;i++){ const p=`${tmp}/c/${i}.jsonl`; let a=fs.existsSync(p)?fs.readFileSync(p,'utf8').split('\n').filter(Boolean):[];
  const j='['+a.join(',')+']'; maxd=Math.max(maxd,j.length); fs.writeFileSync(`${out}/c/${i}.json`,j); }
fs.rmSync(tmp,{recursive:true,force:true});
fs.writeFileSync(`${out}/n/hot.json`,JSON.stringify(Object.fromEntries(Object.entries(hot).map(([L,s])=>[L,[...s].sort()]))));
fs.writeFileSync(`${out}/c/meta.json`,JSON.stringify({total,by:{[CC]:total},nd:ND,nb:NB,built:new Date().toISOString().slice(0,10),source:SOURCE}));
console.log('rows',total,'hot',Object.fromEntries(Object.entries(hot).map(([L,s])=>[L,s.size])),'max nb file',maxn,'max nd file',maxd);
