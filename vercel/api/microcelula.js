import{estadoInicial,responder}from"../../nucleo.js";
// Vercel function: estado em memoria da instancia (efemero, declarado); persistencia = Neon.
let st=estadoInicial();
export function tratar(entrada){return{...responder(st,entrada),nuvem:"vercel"}}
export function reiniciar(){st=estadoInicial()}
export default async function handler(req,res){
  if(req.method!=="POST")return res.status(200).json({ok:true,servico:"microcelula",nuvem:"vercel"});
  const corpo=typeof req.body==="string"?req.body:(req.body||{}); // bruto: JSON ruim = QUARENTENA
  res.status(200).json(tratar(corpo));
}
