# Barbearia Nove Três Quartos — site com agendamento online

Prévia de site para **Barbearia Nove Três Quartos** (Centro Histórico · Porto Alegre · RS).

- Agendamento online: serviço, profissional, dia e horário; confirmação pelo WhatsApp da barbearia.
- Área "Meus horários" para o cliente e painel do barbeiro (abra o site com `#painel` no fim do endereço).
- Agenda compartilhada: Cloudflare Worker (`src/index.js`) + banco D1; publique com `npx wrangler deploy`.

Cores e fonte ficam no `<style>` logo após o `style.css` em `public/index.html`; dados em `public/config.js` e `wrangler.toml`.

Desenvolvido por Felipe Bernardes.
