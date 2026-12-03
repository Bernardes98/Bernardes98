# Sites para salões de beleza e manicures (com agenda compartilhada)

48 salões e manicures de Porto Alegre, Gravataí e Canoas (`data/saloes.json`), cada um com site próprio.
Usa o **mesmo modelo** das barbearias (`../demo-barbearia`: `index.html`, `style.css`, `app.js` e o servidor
`worker/index.js`), com textos, ícones, fotos e serviços do ramo de beleza.

- **Agenda compartilhada** (Cloudflare Worker + banco D1): só aparecem horários livres; serviços longos ocupam o tempo todo.
- **Equipe por especialidade**: a profissional só aparece para os serviços que faz (`faz` em `gerar_sites.py`/`ajustes.json`).
- **Atendimento solo**: com uma profissional só, a escolha de profissional some (ex.: Leticia Barbosa).
- **Observação da cliente** (cor desejada, alergia…), que aparece no painel e na agenda do celular.
- **Painel com senha** (`#painel`): agenda do dia, cancelar, bloquear horário/dia e link de calendário para o celular.

## Arquivos
- `data/saloes.json` — salões (nome, tipo `unhas`/`salao`, endereço, WhatsApp, Instagram, avaliação, slogan).
- `data/ajustes.json` — personalizações por salão (serviços, equipe, slogan).
- `gerar_sites.py` — gera `sites/<slug>/` (`public/`, `src/index.js`, `wrangler.toml`).
- `gerar.py` — gera `mensagens.html`, `mensagens.txt` e `prospeccao-saloes.xlsx`.
- `ativar-agenda.sh` — no Mac: cria as senhas dos painéis (em `~/Momozi/Barbearias/senhas-saloes.txt`) e publica os 48 sites.

Endereço de cada site: `https://salao-<slug>.fgbernardes98.workers.dev/`.
