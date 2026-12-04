#!/bin/zsh
# Ativa a agenda compartilhada no Cloudflare e publica todos os sites.
# Rode no Mac, dentro de ~/Momozi/Barbearias/repo/demo-salao:   ./ativar-agenda.sh
# - cria (ou reaproveita) o banco D1 "agendas" e aplica as tabelas
# - cria uma senha de painel e uma chave de calendário para cada site que ainda não tem
#   (as senhas ficam SÓ em ~/Momozi/Barbearias/senhas-paineis.txt — não vão para o GitHub)
# - gera os sites e publica cada um
set -e
cd "$(dirname "$0")"
export CLOUDFLARE_ACCOUNT_ID=b69a06e3ea621f92aac4ead6b7b3b419
W() { npx -y wrangler@4 "$@"; }
SENHAS=~/Momozi/Barbearias/senhas-saloes.txt

# 1. banco
acha_id() { W d1 list --json 2>/dev/null | python3 -c "import json,sys;t=sys.stdin.read();i=t.find('[');d=json.loads(t[i:]) if i>=0 else [];print(next((x['uuid'] for x in d if x['name']=='agendas'),''))"; }
ID=${D1_ID:-$(acha_id)}
if [ -z "$ID" ]; then
  W d1 create agendas
  ID=$(acha_id)
fi
[ -n "$ID" ] || { echo "Não achei o banco 'agendas'. Rode de novo com D1_ID=<id> ./ativar-agenda.sh"; exit 1; }
echo "Banco D1: $ID"
python3 -c "import json;json.dump({'database_name':'agendas','database_id':'$ID'},open('../demo-barbearia/data/cloudflare.json','w'))"
W d1 execute agendas --remote --file ../demo-barbearia/worker/schema.sql >/dev/null
# coluna de observação (bancos antigos); se já existir, o erro é ignorado
W d1 execute agendas --remote --file ../demo-barbearia/worker/migracao-001-obs.sql >/dev/null 2>&1 || true
echo "Tabelas ok"

python3 gerar_sites.py >/dev/null

# 2. senhas e chaves (só para quem ainda não tem)
python3 - "$SENHAS" <<'PY' > /tmp/lojas.sql
import hashlib, json, secrets, sys, os
arq = sys.argv[1]
ja = set()
if os.path.exists(arq):
    ja = {l.split("|")[0].strip() for l in open(arq, encoding="utf-8") if "|" in l}
novas = []
for b in json.load(open("data/lojas.json", encoding="utf-8")):
    b["slug"] = b["loja"]
    if b["slug"] in ja:
        continue
    pin = "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(8))
    h = hashlib.sha256(f"{b['slug']}:{pin}".encode()).hexdigest()
    print(f"INSERT OR IGNORE INTO lojas (slug, pin_hash, feed_key) VALUES ('{b['slug']}', '{h}', '{secrets.token_hex(16)}');")
    novas.append(f"{b['slug']} | {b['nome']} | senha do painel: {pin}")
if novas:
    with open(arq, "a", encoding="utf-8") as f:
        f.write("\n".join(novas) + "\n")
PY
if [ -s /tmp/lojas.sql ]; then W d1 execute agendas --remote --file /tmp/lojas.sql >/dev/null; fi
rm -f /tmp/lojas.sql
chmod 600 "$SENHAS"
echo "Senhas dos painéis em $SENHAS"

# 3. gerar e publicar
python3 gerar_sites.py >/dev/null
for d in sites/*/; do
  slug=$(basename "$d")
  if W deploy --config "${d}wrangler.toml" >/tmp/deploy.log 2>&1; then
    echo "$slug ok"
  else
    echo "$slug FALHOU:"; grep -E "ERROR" /tmp/deploy.log | head -3
  fi
done
