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
    "Olá, tudo bem? Aqui é o Felipe, sou desenvolvedor aqui da região de Porto Alegre.\n\n"
    "Vi que a {nome} ainda não tem site próprio, então montei uma demonstração de como ficaria um site de vocês, "
    "já com agendamento online: o cliente escolhe o serviço, o barbeiro, o dia e o horário, "
    "sem precisar esperar resposta no WhatsApp.\n\n"
    "Dá uma olhada (abre melhor no celular):\n{link}\n\n"
    "Se curtirem, ajusto com os serviços, preços, fotos e a cara de vocês. "
    "Posso mostrar como funciona em 5 minutinhos?"
)

# para quem já usa app/link de agendamento
MENSAGEM_APP = (
    "Olá, tudo bem? Aqui é o Felipe, sou desenvolvedor aqui da região de Porto Alegre.\n\n"
    "Vi que vocês já usam agendamento online e montei uma demonstração de um site próprio da {nome}, "
    "com a identidade de vocês: serviços com fotos, localização e agendamento direto no site, "
    "pra quem procura vocês no Google cair num lugar com a cara da barbearia.\n\n"
    "Dá uma olhada (abre melhor no celular):\n{link}\n\n"
    "Se curtirem, ajusto com os serviços, preços e fotos de vocês, e dá pra manter o app que já usam. "
    "Posso mostrar como funciona em 5 minutinhos?"
)


def mensagem(b, link):
    return (MENSAGEM_APP if b.get("ja_agenda") else MENSAGEM).format(nome=b["nome"], link=link)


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
    msg = mensagem(b, link)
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

# ---- mensagens prontas para copiar e colar ----
import html as _html


def precisa_confirmar(b):
    o = (b.get("obs") or "").lower()
    return "confirmar" in o or "divergem" in o


ordem = sorted(dados, key=lambda b: (precisa_confirmar(b), b["cidade"] != "Porto Alegre", b["nome"]))
txt = ["MENSAGENS PRONTAS — copie o bloco de cada barbearia e cole no WhatsApp dela.", ""]
cards = []
for b in ordem:
    link = site_url(b["slug"])
    msg = mensagem(b, link)
    wa = f"https://wa.me/55{b['whatsapp']}?text={quote(msg)}"
    aviso = "⚠ Confirmar antes de enviar: " + b["obs"] if precisa_confirmar(b) else ""
    txt += ["=" * 60, f"{b['nome']} — {b['cidade']} — WhatsApp {fone_fmt(b['whatsapp'])}"]
    if aviso:
        txt.append(aviso)
    txt += ["-" * 60, msg, ""]
    e = _html.escape
    cards.append(f"""<article class="card{' alerta' if aviso else ''}">
  <header><div><h2>{e(b['nome'])}</h2><p>{e(b['cidade'])}{' · ' + e(b['bairro']) if b['bairro'] != '-' else ''} · WhatsApp {fone_fmt(b['whatsapp'])}</p></div>
  <span class="tag">{'Já usa agendamento' if b.get('ja_agenda') else 'Sem site'}</span></header>
  {f'<p class="aviso">{e(aviso)}</p>' if aviso else ''}
  <div class="msg">{e(msg)}</div>
  <div class="acoes"><button type="button" class="copiar">Copiar mensagem</button>
  <a class="wa" href="{e(wa)}" target="_blank" rel="noopener">Abrir no WhatsApp</a>
  <a class="site" href="{e(link)}" target="_blank" rel="noopener">Ver site</a></div>
</article>""")

(AQUI / "mensagens.txt").write_text("\n".join(txt), encoding="utf-8")
(AQUI / "mensagens.html").write_text("""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mensagens prontas</title>
<style>
:root{--bg:#f4f2ee;--card:#fff;--ink:#1c1c1c;--muted:#6b6b6b;--line:#e4e0d8;--verde:#1f8f4e;--ouro:#b8892c;--alerta:#b54708}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#111;--card:#1b1b1b;--ink:#eee;--muted:#a3a3a3;--line:#2c2c2c}}
:root[data-theme="dark"]{--bg:#111;--card:#1b1b1b;--ink:#eee;--muted:#a3a3a3;--line:#2c2c2c}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:28px 16px 60px}
h1{font-size:1.6rem;margin:0 0 6px}.intro{color:var(--muted);margin:0 0 24px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;margin-bottom:16px}
.card.alerta{border-color:var(--alerta)}
.card header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.card h2{font-size:1.1rem;margin:0}.card header p{margin:2px 0 0;color:var(--muted);font-size:.88rem}
.tag{font-size:.72rem;border:1px solid var(--line);border-radius:99px;padding:3px 10px;white-space:nowrap;color:var(--muted)}
.aviso{background:color-mix(in srgb,var(--alerta) 12%,transparent);color:var(--alerta);border-radius:8px;padding:8px 10px;font-size:.86rem;margin:12px 0 0}
.msg{white-space:pre-wrap;background:var(--bg);border-radius:10px;padding:14px;margin:14px 0;font-size:.95rem;word-break:break-word}
.acoes{display:flex;gap:8px;flex-wrap:wrap}
.acoes button,.acoes a{font:inherit;font-size:.9rem;font-weight:600;border-radius:99px;padding:9px 16px;cursor:pointer;text-decoration:none;border:1px solid var(--line);background:transparent;color:var(--ink)}
.acoes .copiar{background:var(--ouro);border-color:var(--ouro);color:#fff}
.acoes .copiar.ok{background:var(--verde);border-color:var(--verde)}
.acoes .wa{color:var(--verde);border-color:var(--verde)}
</style></head><body><main>
<h1>Mensagens prontas</h1>
<p class="intro">""" + str(len(ordem)) + """ barbearias. Clique em <b>Copiar mensagem</b> e cole no WhatsApp, ou em <b>Abrir no WhatsApp</b> para a conversa abrir com o texto já escrito. As que pedem confirmação estão no fim, com aviso em laranja.</p>
""" + "\n".join(cards) + """
</main>
<script>
document.querySelectorAll('.copiar').forEach(function(btn){btn.addEventListener('click',function(){
  var t=btn.closest('.card').querySelector('.msg').innerText;
  function ok(){btn.textContent='Copiado ✓';btn.classList.add('ok');setTimeout(function(){btn.textContent='Copiar mensagem';btn.classList.remove('ok')},2000)}
  function alt(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}a.remove()}
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(ok,alt)}else{alt()}
})});
</script></body></html>
""", encoding="utf-8")
print("OK: mensagens.txt e mensagens.html")
