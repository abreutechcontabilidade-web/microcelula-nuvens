import{estadoInicial,responder}from"../nucleo.js";
// Cloudflare Worker: estado em KV se binding MICROCELULA existir; senao memoria do isolate (declarado).
let mem=estadoInicial();
export default{async fetch(req,env){
  if(req.method!=="POST")return Response.json({ok:true,servico:"microcelula",nuvem:"cloudflare"});
  let st=mem;
  if(env?.MICROCELULA){try{const raw=await env.MICROCELULA.get("estado");st=raw?JSON.parse(raw):estadoInicial()}catch{st=estadoInicial()}}
  const r=responder(st,await req.text()); // texto bruto: JSON ruim vira QUARENTENA, nao derruba
  mem=st;
  if(env?.MICROCELULA)await env.MICROCELULA.put("estado",JSON.stringify(r.estado));
  return Response.json({...r,nuvem:"cloudflare"});
}};
