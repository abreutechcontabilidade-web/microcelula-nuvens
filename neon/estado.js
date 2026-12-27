import{estadoInicial,responder}from"../nucleo.js";
// Adaptador Neon: persistencia via SQL. Local/prova usa store em memoria com mesma interface.
// Producao: passar query(sql,params) do driver pg/neon (dependencia fora do nucleo, so com sim).
export function criarAdaptador(store){
  return{async tratar(entrada){
    const raw=await store.get("estado");
    let st=estadoInicial();try{if(raw)st=JSON.parse(raw)}catch{st=estadoInicial()}
    const r=responder(st,entrada);
    await store.set("estado",JSON.stringify(r.estado));
    return{...r,nuvem:"neon"};
  },async reiniciar(){await store.set("estado",JSON.stringify(estadoInicial()))}};
}
export function storeMemoria(){const m=new Map();return{get:async k=>m.get(k)??null,set:async(k,v)=>m.set(k,v)}}
export const SQL_GET="select estado::text as estado from microcelula_estado where id=$1";
export const SQL_SET="insert into microcelula_estado(id,estado) values($1,$2::jsonb) on conflict(id) do update set estado=excluded.estado,atualizado_em=now()";
