// Microcelula/cerebrozinho - nucleo unico multi-nuvem (porta JS da prova zbit-aia-supreme)
// Sente: valor de um canal (rio_cm_dia | pm25 | fogo_km) com selo de fonte.
// Decide: CALADO / OBSERVA / AVISA / QUARENTENA. Estado serializado <=242 bytes.
// Sem rede, sem dependencia: roda igual em Worker, Node, navegador, placa.
const SELOS={INPE:"oficial",ANA:"oficial",Fiocruz:"oficial",PurpleAir:"comunidade",guardiao:"comunidade"};
const LIMIAR={rio_cm_dia:30,pm25:35,fogo_km:10}; // fogo: menor=perto
function estadoInicial(){return{e:0,c:0,s:"CALADO",b:[],r:0,u:null,n:0,q:0}}
function serializar(st){return JSON.stringify({e:+st.e.toFixed(2),c:+st.c.toFixed(2),s:st.s,b:st.b.map(x=>+x.toFixed(1)),r:st.r,u:st.u,n:st.n,q:st.q})}
function bytesEstado(st){return new TextEncoder().encode(serializar(st)).length}
const mediana=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};
function passo(st,entrada){
  st.n++;
  const {fonte,tipo,valor}=entrada||{};
  const selo=SELOS[fonte];
  if(!selo||!(tipo in LIMIAR)||typeof valor!=="number"||!Number.isFinite(valor)){st.q++;return{decisao:"QUARENTENA",motivo:!selo?"fonte sem selo":"valor invalido",selo:selo||null,estado:st}}
  // normaliza: perigo cresce com x em todos canais (fogo invertido)
  const x=tipo==="fogo_km"?Math.max(0,(LIMIAR.fogo_km-valor))*12:valor*(80/LIMIAR[tipo]);
  if(st.u!==null&&x===st.u)st.r++;else st.r=0;
  st.u=x;
  if(st.r>=8){st.q++;return{decisao:"QUARENTENA",motivo:"sensor travado",selo,estado:st}}
  st.b.push(x);st.b=st.b.slice(-5);
  const med=mediana(st.b);
  if(st.n-st.q===1)st.e=med;
  const residuo=med-st.e;
  st.c=Math.max(0,st.c+residuo-2);
  st.e=0.85*st.e+0.15*med;
  if(st.s!=="AVISA"&&(st.c>25||med>80))st.s="AVISA";
  else if(st.s==="AVISA"&&st.c<8&&med<60){st.s="CALADO";st.c=0}
  else if(st.c>10){if(st.s!=="AVISA")st.s="OBSERVA"}
  else if(st.s==="OBSERVA"&&st.c<4)st.s="CALADO";
  return{decisao:st.s,motivo:st.s==="CALADO"?"dentro do normal":st.s==="OBSERVA"?"deriva sustentada":"limiar/deriva alta",selo,quem_mediu:fonte,estado:st};
}
function responder(st,entrada){const r=passo(st,entrada);return{decisao:r.decisao,motivo:r.motivo,selo:r.selo,quem_mediu:r.quem_mediu||null,bytes_estado:bytesEstado(st),estado:JSON.parse(serializar(st))}}
// Cloudflare Worker: estado em KV se binding MICROCELULA existir; senao memoria do isolate (declarado).
let mem=estadoInicial();
export default{async fetch(req,env){
  if(req.method!=="POST")return Response.json({ok:true,servico:"microcelula",nuvem:"cloudflare"});
  let st=mem;
  if(env?.MICROCELULA){const raw=await env.MICROCELULA.get("estado");st=raw?JSON.parse(raw):estadoInicial()}
  const r=responder(st,await req.json());
  mem=st;
  if(env?.MICROCELULA)await env.MICROCELULA.put("estado",JSON.stringify(r.estado));
  return Response.json({...r,nuvem:"cloudflare"});
}};
