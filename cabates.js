// Cabates foto servidos pelas nuvens: busca raw GitHub prova-rede-foto/nuvem-a|b|c,
// decodifica base64, confere selo SHA-256 do manifesto. Estado cérebro: 50 bytes.
const BASE="https://raw.githubusercontent.com/abreutechcontabilidade-web/microcelula-nuvens/main/prova-rede-foto";
let manifesto=null;
async function buscarComRetry(url,fetchFn){let r;for(let t=0;t<4;t++){r=await fetchFn(url);if(r.ok||r.status===404)return r;await new Promise(x=>setTimeout(x,500*(t+1)));}return r;}
export async function carregarManifesto(fetchFn=fetch){
  if(manifesto)return manifesto;
  const r=await buscarComRetry(`${BASE}/manifesto.json`,fetchFn);
  if(!r.ok)throw new Error(`manifesto ${r.status}`);
  manifesto=await r.json();return manifesto;
}
export async function buscarCabate(n,fetchFn=fetch){
  const m=await carregarManifesto(fetchFn);
  const c=m.cabates.find(x=>x.i===Number(n));
  if(!c)return{ok:false,erro:"FALTANTE",n:Number(n)};
  const arquivo=c.arquivo.replace(/\.bin$/,".b64");
  const r=await buscarComRetry(`${BASE}/nuvem-${c.nuvem}/${arquivo}`,fetchFn);
  if(!r.ok)return{ok:false,erro:"FALTANTE",n:c.i,status:r.status};
  const b64=(await r.text()).trim();
  const bin=atob(b64);const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const hash=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))]
    .map(b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!==c.sha256)return{ok:false,erro:"QUARENTENA",n:c.i,motivo:"selo nao confere"};
  return{ok:true,n:c.i,nuvem_origem:c.nuvem,bytes,sha256:hash,estado_cerebro_bytes:m.estado_cerebro_bytes};
}
export async function buscarCerebro(fetchFn=fetch){
  const r=await buscarComRetry(`${BASE}/cerebro-estado.b64`,fetchFn);
  if(!r.ok)return{ok:false,erro:"FALTANTE"};
  const bin=atob((await r.text()).trim());
  return{ok:true,estado_bytes:bin.length};
}
