// GERADO de nucleo.js + cloudflare/worker.js - nao editar a mao.
// Microcelula/cerebrozinho - nucleo unico multi-nuvem.
// Estado SEPARADO por fonte+tipo+estacao: um canal nunca contamina outro.
// Selo vindo do corpo e apenas DECLARADO, nao autenticado: quem prova quem
// mediu e chave autenticada fora do corpo (pendente, ver README). Ate la
// toda resposta declara autenticado:false.
// Decide CALADO/OBSERVA/AVISA/QUARENTENA. Estado por canal <=242 bytes.
const SELOS = new Map([["INPE","oficial"],["ANA","oficial"],["Fiocruz","oficial"],["PurpleAir","comunidade"],["guardiao","comunidade"]]);
const LIMIAR = new Map([["rio_cm_dia",30],["pm25",35],["fogo_km",10]]); // fogo: menor=perto, <=10 avisa
const FAIXA = new Map([["rio_cm_dia",[-500,500]],["pm25",[0,1000]],["fogo_km",[0,10000]]]);
const MAX_CANAIS = 16;
// subestado compacto: [ewma, cusum, decisao, buffer, repeticoes, ultimoX, n, quarentenas]
const novoCanal = () => [0,0,"CALADO",[],0,null,0,0];
function estadoInicial(){ return {v:2,c:{}}; }
function normalizar(st){
  if(!st || typeof st!=="object" || st.v!==2 || !st.c || typeof st.c!=="object"){
    const novo = estadoInicial();
    if(st && typeof st==="object"){ for(const k of Object.keys(st)) delete st[k]; Object.assign(st,novo); return st; }
    return novo;
  }
  return st;
}
const arred = x => +Number(x).toFixed(2);
function serializarCanal(a){ return JSON.stringify([arred(a[0]),arred(a[1]),a[2],a[3].map(x=>+x.toFixed(1)),a[4],a[5]===null?null:arred(a[5]),a[6],a[7]]); }
function serializar(st){ st=normalizar(st); const c={}; for(const [k,a] of Object.entries(st.c)) c[k]=JSON.parse(serializarCanal(a)); return JSON.stringify({v:2,c}); }
function bytesEstado(st,chave){ const s = chave && st?.c?.[chave] ? serializarCanal(st.c[chave]) : serializar(st); return new TextEncoder().encode(s).length; }
const mediana = a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };

function quarentena(st,motivo,extra={}){
  return {decisao:"QUARENTENA",motivo,selo_declarado:null,autenticado:false,quem_mediu_declarado:null,estado:st,...extra};
}
function passo(st,entrada){
  st = normalizar(st);
  if(typeof entrada==="string"){
    try{ entrada = JSON.parse(entrada); }
    catch{ return quarentena(st,"json invalido"); }
  }
  if(!entrada || typeof entrada!=="object" || Array.isArray(entrada)) return quarentena(st,"entrada invalida");
  const {fonte,tipo,valor} = entrada;
  const estacao = entrada.estacao===undefined ? "sem-estacao" : entrada.estacao;
  // listas fechadas via Map: "constructor"/"toString" nao sao fonte nem tipo
  const selo = typeof fonte==="string" ? SELOS.get(fonte) : undefined;
  if(!selo) return quarentena(st,"fonte sem selo declarado");
  if(typeof tipo!=="string" || !LIMIAR.has(tipo)) return quarentena(st,"tipo invalido",{selo_declarado:selo,quem_mediu_declarado:fonte});
  if(typeof estacao!=="string" || !/^[\p{L}\p{N} _.-]{1,40}$/u.test(estacao))
    return quarentena(st,"estacao invalida",{selo_declarado:selo,quem_mediu_declarado:fonte});
  const [min,max] = FAIXA.get(tipo);
  if(typeof valor!=="number" || !Number.isFinite(valor) || valor<min || valor>max)
    return quarentena(st,"valor invalido",{selo_declarado:selo,quem_mediu_declarado:fonte});
  const chave = `${fonte}|${tipo}|${estacao}`;
  if(!st.c[chave] && Object.keys(st.c).length>=MAX_CANAIS)
    return quarentena(st,"limite de canais",{selo_declarado:selo,quem_mediu_declarado:fonte,chave});
  const a = st.c[chave] ?? (st.c[chave]=novoCanal());
  a[6]++;
  // perigo cresce com x em todos canais: rio usa modulo (subida E vazante),
  // fogo invertido com limiar duro (10 km ja e x=80, 4 km x=128)
  const x = arred(tipo==="fogo_km" ? Math.max(0, 80+(LIMIAR.get(tipo)-valor)*8)
          : Math.abs(valor)*(80/LIMIAR.get(tipo))); // arredondado: travado sobrevive a gravar/recarregar
  if(a[5]!==null && x===a[5]) a[4]++; else a[4]=0;
  a[5]=x;
  const base={selo_declarado:selo,autenticado:false,quem_mediu_declarado:fonte,chave,canal:{fonte,tipo,estacao},estado:st};
  if(a[4]>=8){ a[7]++; return {decisao:"QUARENTENA",motivo:"sensor travado",...base}; }
  a[3].push(x); a[3]=a[3].slice(-5);
  const med=mediana(a[3]);
  if(a[6]-a[7]===1) a[0]=med;
  a[1]=Math.max(0,a[1]+(med-a[0])-2);
  a[0]=0.85*a[0]+0.15*med;
  if(a[2]!=="AVISA" && (a[1]>25 || med>=80)) a[2]="AVISA";
  else if(a[2]==="AVISA" && a[1]<8 && med<60){ a[2]="CALADO"; a[1]=0; }
  else if(a[1]>10){ if(a[2]!=="AVISA") a[2]="OBSERVA"; }
  else if(a[2]==="OBSERVA" && a[1]<4) a[2]="CALADO";
  return {decisao:a[2],motivo:a[2]==="CALADO"?"dentro do normal":a[2]==="OBSERVA"?"deriva sustentada":"limiar/deriva alta",...base};
}
function responder(st,entrada){
  const r=passo(st,entrada);
  const estado=JSON.parse(serializar(r.estado));
  return {decisao:r.decisao,motivo:r.motivo,selo_declarado:r.selo_declarado,autenticado:false,
    quem_mediu_declarado:r.quem_mediu_declarado,canal:r.canal||null,
    bytes_estado:r.chave?bytesEstado(r.estado,r.chave):bytesEstado(r.estado),
    bytes_total:bytesEstado(r.estado),estado};
}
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
