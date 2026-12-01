"""Gera barbearias.js (dados do site) e a planilha de prospecção.

Uso: python3 gerar.py [URL_BASE_DO_SITE]
Ex.: python3 gerar.py https://minha-demo.vercel.app/
"""
import json
import sys
from pathlib import Path
from urllib.parse import quote

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

AQUI = Path(__file__).parent
BASE = sys.argv[1] if len(sys.argv) > 1 else "https://bernardes98.github.io/Bernardes98/demo-barbearia/"
if not BASE.endswith("/"):
    BASE += "/"

MENSAGEM = (
    "Olá, tudo bem? Aqui é o Felipe, desenvolvedor de Porto Alegre. "
    "Vi que a {nome} ainda não tem site próprio e montei uma demonstração de como ficaria, "
    "com agendamento online 24h: o cliente escolhe serviço, barbeiro, dia e horário sem precisar "
    "esperar resposta no WhatsApp.\n\n"
    "Dá uma olhada (é só abrir no celular):\n{link}\n\n"
    "Se curtir, adapto com os serviços, preços, fotos e a cara de vocês. "
    "Posso te mostrar como funciona em 5 minutinhos?"
)

dados = json.loads((AQUI / "data" / "barbearias.json").read_text(encoding="utf-8"))

# ---- dados para o site ----
(AQUI / "barbearias.js").write_text(
    "// Gerado por gerar.py a partir de data/barbearias.json\nwindow.BARBEARIAS = "
    + json.dumps([{k: b[k] for k in ("slug", "nome", "cidade", "bairro", "endereco", "whatsapp")} for b in dados],
                 ensure_ascii=False, indent=1)
    + ";\n",
    encoding="utf-8",
)


def projeto(slug):
    return "los-angelos-barber" if slug == "los-angelos" else f"barbearia-{slug}"


def site_url(slug):
    return f"https://{projeto(slug)}.fgbernardes98.workers.dev/"


def repo_url(slug):
    nome = "los-angelos-barber" if slug == "los-angelos" else f"barbearia-{slug}"
    return f"https://github.com/Bernardes98/{nome}"


def fone_fmt(d):
    return f"({d[:2]}) {d[2]} {d[3:7]}-{d[7:]}"


# ---- planilha ----
wb = Workbook()
ws = wb.active
ws.title = "Prospecção"
cab = ["#", "Barbearia", "Cidade", "Bairro", "Endereço", "WhatsApp", "Instagram",
       "Link do site demo", "Enviar no WhatsApp (clique)", "Mensagem", "Status", "Data de envio",
       "Observações", "Fonte do contato", "Repositório GitHub"]
ws.append(cab)
F = "Arial"
for c in ws[1]:
    c.font = Font(name=F, bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="1B1712")
    c.alignment = Alignment(vertical="center", wrap_text=True)

for i, b in enumerate(dados, start=1):
    link = site_url(b["slug"])
    msg = MENSAGEM.format(nome=b["nome"], link=link)
    wa = f"https://wa.me/55{b['whatsapp']}?text={quote(msg)}"
    ws.append([i, b["nome"], b["cidade"], b["bairro"], b["endereco"], fone_fmt(b["whatsapp"]),
               b["instagram"], link, "Abrir conversa", msg, "A enviar", None, b["obs"], b["fonte"], repo_url(b["slug"])])
    r = ws.max_row
    ws.cell(r, 8).hyperlink = link
    ws.cell(r, 9).hyperlink = wa
    ws.cell(r, 14).hyperlink = b["fonte"]
    ws.cell(r, 15).hyperlink = repo_url(b["slug"])
    for col in (8, 9, 14, 15):
        ws.cell(r, col).font = Font(name=F, color="0563C1", underline="single")
    for col in range(1, len(cab) + 1):
        cell = ws.cell(r, col)
        if col not in (8, 9, 14, 15):
            cell.font = Font(name=F)
        cell.alignment = Alignment(vertical="top", wrap_text=col in (5, 10, 13))
    ws.cell(r, 12).number_format = "dd/mm/yyyy"

larg = [4, 28, 13, 17, 30, 18, 20, 44, 18, 70, 14, 13, 40, 40, 48]
for idx, w in enumerate(larg, start=1):
    ws.column_dimensions[ws.cell(1, idx).column_letter].width = w
ws.freeze_panes = "C2"
ws.auto_filter.ref = ws.dimensions

dv = DataValidation(type="list", formula1='"A enviar,Enviado,Respondeu,Interessado,Fechado,Sem interesse"', allow_blank=True)
ws.add_data_validation(dv)
dv.add(f"K2:K{ws.max_row}")

# ---- aba de instruções ----
info = wb.create_sheet("Como usar")
linhas = [
    ("Como usar esta planilha", None),
    ("1. Coluna \"Enviar no WhatsApp\": clique e o WhatsApp abre com a mensagem pronta para aquela barbearia.", None),
    ("2. Depois de enviar, mude o Status (lista suspensa) e preencha a Data de envio.", None),
    ("3. Cada barbearia tem um site próprio publicado no Cloudflare (coluna \"Link do site demo\").", None),
    ("Sites publicados em:", "https://<projeto>.fgbernardes98.workers.dev/"),
    ("Para republicar após mudanças: rode publicar.sh na pasta ~/Momozi/Barbearias do Mac.", None),
    ("Cuidados", None),
    ("• Contatos vieram de diretórios públicos (fonte na última coluna) e podem estar desatualizados — veja Observações.", None),
    ("• \"Sem site próprio\" = nenhum site próprio apareceu nas buscas; confirme no Google/Instagram antes de enviar.", None),
    ("• Envie poucas mensagens por dia e de forma individual, para o número não ser bloqueado como spam.", None),
]
for t, v in linhas:
    info.append([t, v])
for row in info.iter_rows():
    for c in row:
        c.font = Font(name=F, bold=c.row in (1, 7))
info["B5"].font = Font(name=F, color="0000FF")
info.column_dimensions["A"].width = 110
info.column_dimensions["B"].width = 55

saida = AQUI / "prospeccao-barbearias.xlsx"
wb.save(saida)
print(f"OK: {len(dados)} barbearias -> {saida.name} e barbearias.js (base {BASE})")
