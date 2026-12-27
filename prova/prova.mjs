// Mesma prova de vetores em todos adaptadores, local, sem rede/conta/gasto.
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { performance } from "node:perf_hooks";
import worker from "../cloudflare/worker.js";
import * as render from "../render/server.js";
import * as vercel from "../vercel/api/microcelula.js";
import * as oracle from "../oracle/server.js";
import * as github from "../github/cli.js";
import { criarAdaptador, storeMemoria } from "../neon/estado.js";

process.env.MICROCELULA_ESTADO = "/tmp/microcelula-estado-prova.json";
const vetores = JSON.parse(readFileSync(new URL("../vetores.json", import.meta.url), "utf8")).vetores;

function passosDe(v) {
  return v.passos.map(p => ({ ...(v.preenche || {}), ...p }));
}
function conferir(v, decisoes, respostas=[]) {
  if (v.espera_campos && !Object.entries(v.espera_campos).every(([k,val])=>respostas.at(-1)?.[k]===val)) return false;
  if (v.espera) return JSON.stringify(decisoes) === JSON.stringify(v.espera);
  if (v.espera_ultimo) return decisoes.at(-1) === v.espera_ultimo;
  if (v.espera_ultimo_em) return v.espera_ultimo_em.includes(decisoes.at(-1));
  return false;
}

// Cada adaptador: reiniciar() + tratar(entrada) -> {decisao, bytes_estado}
const neon = criarAdaptador(storeMemoria());
const adaptadores = {
  cloudflare: {
    reiniciar: async () => { await worker.fetch(new Request("http://x/", { method: "POST", body: JSON.stringify({ fonte: "__reset__" }) }), {}); },
    // nota: worker guarda estado no isolate; reset real = novo isolate. Para prova, usamos KV falso por vetor:
    tratar: null, // substituido abaixo
  },
  render: { reiniciar: async () => render.reiniciar(), tratar: async e => render.tratar(e) },
  vercel: { reiniciar: async () => vercel.reiniciar(), tratar: async e => vercel.tratar(e) },
  oracle: { reiniciar: async () => oracle.reiniciar(), tratar: async e => oracle.tratar(e) },
  github: { reiniciar: async () => github.reiniciar(), tratar: async e => github.tratar(e) },
  neon: { reiniciar: async () => neon.reiniciar(), tratar: async e => neon.tratar(e) },
};
// Cloudflare com KV falso novo por vetor (isolate novo simulado, declarado)
let kvAtual = null;
adaptadores.cloudflare = {
  reiniciar: async () => { const m = new Map(); kvAtual = { get: async k => m.get(k) ?? null, set: async (k, v) => m.set(k, v), MICROCELULA: null };
    kvAtual.MICROCELULA = { get: async k => m.get(k) ?? null, put: async (k, v) => m.set(k, v) }; },
  tratar: async e => {
    const r = await worker.fetch(new Request("http://x/", { method: "POST", body: JSON.stringify(e) }), { MICROCELULA: kvAtual.MICROCELULA });
    return r.json();
  },
};

const resultado = { data: "2026-12-26", local: true, rede: false, adaptadores: {} };
let tudoOk = true;
for (const [nome, ad] of Object.entries(adaptadores)) {
  const casos = [];
  let maxBytes = 0;
  for (const v of vetores) {
    await ad.reiniciar();
    const decisoes = []; const respostas=[];
    for (const p of passosDe(v)) {
      const r = await ad.tratar(p);
      respostas.push(r); decisoes.push(r.decisao);
      maxBytes = Math.max(maxBytes, r.bytes_estado);
    }
    const ok = conferir(v, decisoes, respostas);
    tudoOk &&= ok;
    casos.push({ vetor: v.nome, decisoes, ok });
  }
  // latencia: 1000 decisoes leitura normal (estado quente)
  await ad.reiniciar();
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) await ad.tratar({ fonte: "ANA", tipo: "rio_cm_dia", valor: 10 + (i % 5) });
  const us = ((performance.now() - t0) / 1000) * 1000;
  resultado.adaptadores[nome] = { casos, max_bytes_estado: maxBytes, latencia_us_media: +us.toFixed(1), ok: casos.every(c => c.ok) };
}
resultado.nucleo_bytes = statSync(new URL("../nucleo.js", import.meta.url)).size;
resultado.teto_estado_bytes = 242;
resultado.estado_dentro_do_teto = Object.values(resultado.adaptadores).every(a => a.max_bytes_estado <= 242);
resultado.ok = tudoOk && resultado.estado_dentro_do_teto;
writeFileSync(new URL("./resultado.json", import.meta.url), JSON.stringify(resultado, null, 1));
for (const [nome, a] of Object.entries(resultado.adaptadores))
  console.log(nome, a.ok ? "OK" : "FALHOU", "max_estado=" + a.max_bytes_estado + "B", "latencia=" + a.latencia_us_media + "us/decisao");
console.log("nucleo.js", resultado.nucleo_bytes, "bytes | teto estado 242 | prova", resultado.ok ? "VERDE" : "VERMELHA");
process.exit(resultado.ok ? 0 : 1);
