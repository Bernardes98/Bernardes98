# Demo de site para barbearias (com agendamento)

Site estático (HTML/CSS/JS, sem build) que se personaliza pelo link: `index.html?b=<slug>` abre com o nome, bairro, endereço e WhatsApp da barbearia.

- **Agendamento**: serviço → profissional → dia → horário livre → nome/WhatsApp. Horários ocupados são simulados para a agenda parecer real; os agendamentos ficam salvos no navegador (localStorage) e podem ser cancelados em "Meus horários".
- **Confirmação no WhatsApp**: após agendar, o cliente envia a confirmação pronta para o número da barbearia.
- **Painel do barbeiro**: `#painel` no fim do link mostra a agenda do dia (visão do dono).

## Arquivos
- `data/barbearias.json` — lista de barbearias prospectadas (contato, fonte, observações).
- `gerar.py` — gera `barbearias.js` e `prospeccao-barbearias.xlsx` (links do demo + link de WhatsApp com mensagem pronta).
- `prospeccao-barbearias.xlsx` — planilha para os envios.

## Publicar
Qualquer hospedagem estática serve (GitHub Pages, Vercel, Netlify). Depois de publicar, regenere os links com o endereço real:

```bash
python3 gerar.py https://SEU-ENDERECO/
```
