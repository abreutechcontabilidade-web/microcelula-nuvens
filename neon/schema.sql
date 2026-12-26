-- Neon: guarda o estado (<=242 bytes) da microcelula; quem decide e o nucleo.
create table if not exists microcelula_estado(
  id text primary key,
  estado jsonb not null check (octet_length(estado::text) <= 242),
  atualizado_em timestamptz not null default now()
);
