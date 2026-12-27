import{buscarCabate}from"../../../cabates.js";
// Vercel: GET /api/cabate/:n serve cabate selado buscando raw GitHub.
export default async function handler(req,res){
  const r=await buscarCabate(req.query.n);
  if(!r.ok)return res.status(r.erro==="FALTANTE"?404:409).json(r);
  res.setHeader("content-type","application/octet-stream");
  res.setHeader("x-sha256",r.sha256);res.setHeader("x-nuvem-origem",r.nuvem_origem);
  res.status(200).send(Buffer.from(r.bytes));
}
