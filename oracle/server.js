import{createServer}from"node:http";import{readFileSync,writeFileSync,existsSync}from"node:fs";
import{estadoInicial,responder}from"../nucleo.js";
// Oracle VM Always Free: processo sempre ligado, estado em arquivo local <=242 bytes.
const ARQ=process.env.MICROCELULA_ESTADO||new URL("./estado.json",import.meta.url).pathname;
let st=estadoInicial();try{if(existsSync(ARQ))st=JSON.parse(readFileSync(ARQ,"utf8"))}catch{st=estadoInicial()}
export function tratar(entrada){const r=responder(st,entrada);writeFileSync(ARQ,JSON.stringify(r.estado));return{...r,nuvem:"oracle"}}
export function reiniciar(){st=estadoInicial()}
if(import.meta.url===`file://${process.argv[1]}`){
  createServer(async(req,res)=>{res.setHeader("content-type","application/json");
    if(req.method!=="POST")return res.end(JSON.stringify({ok:true,servico:"microcelula",nuvem:"oracle"}));
    let corpo="";for await(const c of req)corpo+=c;
    res.end(JSON.stringify(tratar(corpo)));
  }).listen(process.env.PORT||8787);
}
