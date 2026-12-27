import{createServer}from"node:http";import{estadoInicial,responder}from"../nucleo.js";import{buscarCabate,buscarCerebro}from"../cabates.js";
// Render web service (dorme apos 15 min no gratis: aviso urgente nao mora aqui sozinho)
let st=estadoInicial();
export function tratar(entrada){return{...responder(st,entrada),nuvem:"render"}}
export function reiniciar(){st=estadoInicial()}
if(import.meta.url===`file://${process.argv[1]}`){
  createServer(async(req,res)=>{
    const mc=req.url.match(/^\/cabate\/(\d+)$/);
    if(mc){const r=await buscarCabate(mc[1]);if(!r.ok){res.statusCode=r.erro==="FALTANTE"?404:409;res.setHeader("content-type","application/json");return res.end(JSON.stringify(r));}
      res.setHeader("content-type","application/octet-stream");res.setHeader("x-sha256",r.sha256);res.setHeader("x-nuvem-origem",r.nuvem_origem);return res.end(Buffer.from(r.bytes));}
    res.setHeader("content-type","application/json");
    if(req.url==="/cerebro")return res.end(JSON.stringify({...await buscarCerebro(),nuvem:"render"}));
    if(req.method!=="POST")return res.end(JSON.stringify({ok:true,servico:"microcelula",nuvem:"render",cabate:"/cabate/:n",cerebro:"/cerebro"}));
    let corpo="";for await(const c of req)corpo+=c;
    res.end(JSON.stringify(tratar(corpo))); // bruto: JSON ruim = QUARENTENA
  }).listen(process.env.PORT||10000);
}
