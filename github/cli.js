import{readFileSync,writeFileSync,existsSync}from"node:fs";import{estadoInicial,responder}from"../nucleo.js";
// Codespaces (bancada) e Actions (tarefa temporaria): le entrada JSON, decide, grava estado.
const arqEstado=process.env.MICROCELULA_ESTADO||"estado-microcelula.json";
let st=estadoInicial();try{if(existsSync(arqEstado))st=JSON.parse(readFileSync(arqEstado,"utf8"))}catch{st=estadoInicial()}
export function tratar(entrada){const r=responder(st,entrada);writeFileSync(arqEstado,JSON.stringify(r.estado));return{...r,nuvem:"github"}}
export function reiniciar(){st=estadoInicial()}
if(import.meta.url===`file://${process.argv[1]}`){
  const entrada=readFileSync(process.argv[2]||"/dev/stdin","utf8"); // bruto
  console.log(JSON.stringify(tratar(entrada)));
}
