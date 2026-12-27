import{buscarCabate,buscarCerebro}from"../cabates.js";
import{createHash}from"node:crypto";
const partes=[];let ok=0;
for(let n=0;n<77;n++){const r=await buscarCabate(n);if(!r.ok)throw new Error(JSON.stringify(r));partes.push(Buffer.from(r.bytes));ok++;}
const foto=Buffer.concat(partes);
const hash=createHash("sha256").update(foto).digest("hex");
const faltante=await buscarCabate(999);
const cerebro=await buscarCerebro();
console.log(JSON.stringify({cabates_ok:ok,bytes:foto.length,hash,identica:hash==="271bc40dd0c3b5f66987f8e7cef45d00fbf7ae777aab56ff360d2edde66543c1",faltante,cerebro},null,1));
