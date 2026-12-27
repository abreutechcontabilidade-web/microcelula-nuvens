# Microcélula / cérebrozinho multi-nuvem

A placa de silício virtual do Alesson, rodando em todas as nuvens: um núcleo
único pequeno que sente, decide e cala — sem depender de fibra de ninguém.
Cada nuvem é só uma tomada onde a mesma célula pluga.

**Nada foi cadastrado, publicado ou gasto.** Pacote local, prova local.
Publicar em qualquer nuvem só com sim explícito do Alesson, uma de cada vez.

## O núcleo (`nucleo.js`, 2.306 bytes, zero dependência)

Porta JS da prova `zbit-aia-supreme` (2026-12-24) + selos do cérebrozinho
da Nossa Nuvem. Sente um canal por leitura, com selo de quem mediu:

- Canais: `rio_cm_dia` (ANA), `pm25` (PurpleAir/Fiocruz), `fogo_km` (INPE)
- Selos: INPE/ANA/Fiocruz = oficial; PurpleAir/guardião = comunidade
- Decide: **CALADO / OBSERVA / AVISA / QUARENTENA**
  - sem selo ou valor inválido → QUARENTENA (não aprende, não vira fato)
  - sensor travado (8 leituras iguais) → QUARENTENA
  - mediana de 5 mata spike isolado; CUSUM pega deriva sustentada
  - histerese: AVISA não pisca
- **Estado serializado ≤ 242 bytes** (medido: máx. 102 bytes na prova)
- Quem mediu vai na resposta (`quem_mediu` + `selo`), nunca misturado

## Adaptadores (mesmo núcleo, só a tomada muda)

| Nuvem | Arquivo | Estado mora onde | Observação honesta |
|---|---|---|---|
| Cloudflare Worker | `cloudflare/worker.js` + `wrangler.toml` | KV (binding) ou memória do isolate | borda, latência menor; conta nova só com sim |
| Render | `render/server.js` + `render.yaml` | memória do processo | grátis dorme 15 min: aviso urgente não mora só aqui |
| Vercel | `vercel/api/microcelula.js` | memória da instância (efêmero) | Hobby é não comercial; persistência = Neon |
| Oracle VM | `oracle/server.js` + `microcelula.service` | arquivo local ≤242 B | Always Free, sempre ligada; cartão só identidade |
| GitHub Codespaces/Actions | `github/cli.js` + workflow + devcontainer | arquivo no repo/workspace | bancada e tarefa temporária, não vigia 24h |
| Neon | `neon/estado.js` + `schema.sql` | Postgres, `check octet_length <= 242` | guarda estado; quem decide é o núcleo |

## Prova (local, 2026-12-26)

`node prova/prova.mjs` — mesmos 7 vetores (`vetores.json`) em todos os
6 adaptadores: normal CALADO, PM alto AVISA, fogo perto AVISA, sem selo
QUARENTENA, valor inválido QUARENTENA, travado QUARENTENA, subida
sustentada OBSERVA/AVISA.

Resultado em `prova/resultado.json`: **VERDE nos 6**, estado máx. 102/242
bytes, latência local 9–71 µs/decisão (1.000 decisões/adaptador; Oracle e
GitHub incluem escrita do arquivo de estado, Cloudflare inclui Request/JSON).

Limites declarados da prova: adaptadores simulados localmente (KV falso,
store Neon em memória, sem rede); latência é desta máquina, não da nuvem;
vetores sintéticos, não campo. Prova viva = publicar 1 nuvem com sim e
medir de verdade, depois replicar.

## Processo

1. Lido o estado anterior: `zbit-aia-supreme/prova_supreme.py` (EWMA+CUSUM+
   mediana+histerese+travado) e `nossa-nuvem/cerebrozinho/prova.py` (selos).
2. Núcleo portado para JS sem dependência — a língua que todas as nuvens
   falam (Worker, Vercel, Render, Oracle, Actions) sem tradutor.
3. Falha achada e corrigida na prova: fogo a 2 km dava CALADO (escala
   fraca) e Worker com KV herdava estado da memória. Causa registrada,
   correção no núcleo/adaptador, prova refeita verde.
4. Nenhuma conta criada, nada publicado, nenhum gasto, nenhum segredo.

## Prova viva Cloudflare 2026-12-26
Worker microcelula free sem cartão: https://microcelula.abreu-tech-contabilidade.workers.dev/
GET 200; Fiocruz pm25 80 AVISA selo oficial estado 83 bytes; sem selo QUARENTENA; Fiocruz pm25 10 CALADO 82 bytes. GET latência desta máquina 0,27–0,83s (5x); POST frio 4,58s. Sem KV: estado memória isolate pode zerar. cf-ray Fortaleza.

## Correções Claude 2026-12-26 (local, NÃO publicado/deployado)
Vetores falhos primeiro (prova VERMELHA nos 6), depois correção, prova VERDE
16 vetores x 6 adaptadores, estado máx. 58B/canal:
1. Estado separado por fonte+tipo+estação (máx. 16 canais): PM2,5 alto da
   Fiocruz não contamina rio da ANA nem outra estação.
2. Fonte/tipo em lista fechada (Map): "constructor"/"toString" = QUARENTENA.
3. Selo do corpo é só declarado: resposta traz `selo_declarado`,
   `quem_mediu_declarado`, `autenticado:false`. Autenticação real = chave
   fora do corpo, pendente (autoridade/Durable Object, sim do Alesson).
4. Vazante detectada: rio usa módulo, -30 cm/dia já AVISA.
5. Fogo limiar duro: 10 km AVISA, 4 km AVISA (antes 4 km CALADO).
6. JSON ruim = QUARENTENA em todos adaptadores (texto bruto ao núcleo),
   provado HTTP real no Render: ruim responde e o próximo bom funciona.
Limites: teto 242B é por canal; `bytes_total` cresce com canais. Núcleo
cresceu 2.306 -> 5.030 bytes (honestidade: correção custou tamanho).
Publicar/deployar só com sim explícito do Alesson.

## Cabates foto nas nuvens (preparado 2026-12-26, sem deploy)
`cabates.js` compartilhado: `GET /cabate/:n` busca raw GitHub `prova-rede-foto/nuvem-a|b|c`, decodifica base64, confere SHA-256 do manifesto, serve binário com headers x-sha256/x-nuvem-origem; faltante 404 FALTANTE, selo errado 409 QUARENTENA. `GET /cerebro` estado 50 bytes. Cloudflare worker.js e Render server.js com rotas; Vercel `api/cabate/[n].js` (`/api/cabate/:n`). Prova local `prova/prova-cabates.mjs`: 77/77, 623.645 B idênticos, hash igual, 999 FALTANTE, cérebro 50 B; Render local /cabate/0 8192 B selo ok. worker-unico.js não regenerado (wrangler usa worker.js). Deploy pendente sim Alesson.

Deploy cabates nuvens 2026-12-26.
