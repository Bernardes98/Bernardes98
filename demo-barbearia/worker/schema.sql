-- Banco da agenda compartilhada (Cloudflare D1). Um banco para todos os sites; cada site usa sua "loja".
CREATE TABLE IF NOT EXISTS lojas (
  slug TEXT PRIMARY KEY,
  pin_hash TEXT NOT NULL,      -- sha256("<slug>:<senha>")
  feed_key TEXT NOT NULL,      -- chave do link de calendário (.ics)
  criado TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id TEXT PRIMARY KEY,
  loja TEXT NOT NULL,
  data TEXT NOT NULL,          -- AAAA-MM-DD
  ini INTEGER NOT NULL,        -- minutos desde 00:00
  fim INTEGER NOT NULL,
  barbeiro TEXT NOT NULL,
  servico TEXT NOT NULL,
  nome TEXT NOT NULL,
  fone TEXT NOT NULL,
  token TEXT NOT NULL,         -- permite à cliente cancelar o próprio horário
  obs TEXT,                    -- observação da cliente (cor desejada, alergia...)
  cancelado INTEGER NOT NULL DEFAULT 0,
  criado TEXT
);
CREATE INDEX IF NOT EXISTS ag_loja_data ON agendamentos (loja, data);

CREATE TABLE IF NOT EXISTS bloqueios (
  id TEXT PRIMARY KEY,
  loja TEXT NOT NULL,
  data TEXT NOT NULL,
  ini INTEGER NOT NULL,
  fim INTEGER NOT NULL,
  barbeiro TEXT,               -- NULL = todos os profissionais
  motivo TEXT
);
CREATE INDEX IF NOT EXISTS bl_loja_data ON bloqueios (loja, data);
