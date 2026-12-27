import{estadoInicial,responder}from"../nucleo.js";import{buscarCabate,buscarCerebro}from"../cabates.js";
// Cloudflare Worker: estado em KV se binding MICROCELULA existir; senao memoria do isolate (declarado).
let mem=estadoInicial();
export default{async fetch(req,env){
  const url=new URL(req.url);const mc=url.pathname.match(/^\/cabate\/(\d+)$/);
  if(mc){const r=await buscarCabate(mc[1]);return r.ok?new Response(r.bytes,{headers:{"content-type":"application/octet-stream","x-cabate":String(r.n),"x-sha256":r.sha256,"x-nuvem-origem":r.nuvem_origem,"x-estado-cerebro-bytes":String(r.estado_cerebro_bytes)}}):Response.json(r,{status:r.erro==="FALTANTE"?404:409});}
  if(url.pathname==="/cerebro")return Response.json({...await buscarCerebro(),nuvem:"cloudflare"});
  if(req.method!=="POST")return Response.json({ok:true,servico:"microcelula",nuvem:"cloudflare",cabate:"/cabate/:n",cerebro:"/cerebro"});
  let st=mem;
  if(env?.MICROCELULA){try{const raw=await env.MICROCELULA.get("estado");st=raw?JSON.parse(raw):estadoInicial()}catch{st=estadoInicial()}}
  const r=responder(st,await req.text()); // texto bruto: JSON ruim vira QUARENTENA, nao derruba
  mem=st;
  if(env?.MICROCELULA)await env.MICROCELULA.put("estado",JSON.stringify(r.estado));
  return Response.json({...r,nuvem:"cloudflare"});
}};
