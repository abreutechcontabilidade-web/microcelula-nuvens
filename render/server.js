import{createServer}from"node:http";import{estadoInicial,responder}from"../nucleo.js";
// Render web service (dorme apos 15 min no gratis: aviso urgente nao mora aqui sozinho)
let st=estadoInicial();
export function tratar(entrada){return{...responder(st,entrada),nuvem:"render"}}
export function reiniciar(){st=estadoInicial()}
if(import.meta.url===`file://${process.argv[1]}`){
  createServer(async(req,res)=>{res.setHeader("content-type","application/json");
    if(req.method!=="POST")return res.end(JSON.stringify({ok:true,servico:"microcelula",nuvem:"render"}));
    let corpo="";for await(const c of req)corpo+=c;
    res.end(JSON.stringify(tratar(corpo))); // bruto: JSON ruim = QUARENTENA
  }).listen(process.env.PORT||10000);
}
