-- Adiciona a observação da cliente em bancos criados antes dela existir (rodar uma vez; erro de coluna duplicada pode ser ignorado).
ALTER TABLE agendamentos ADD COLUMN obs TEXT;
