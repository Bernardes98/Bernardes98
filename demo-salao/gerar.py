"""Gera mensagens prontas (mensagens.html / mensagens.txt) e a planilha de prospecção dos salões.

Uso: python3 gerar.py
"""
import html as _html
import json
from pathlib import Path
from urllib.parse import quote

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from gerar_sites import site_url, projeto, saloes

AQUI = Path(__file__).parent
dados = saloes  # salões, manicures e os outros ramos (data/outros.json)

MENSAGEM = (
    "Olá, tudo bem? Me chamo Felipe, sou desenvolvedor de sites e softwares aqui da região de Porto Alegre.\n\n"
    "Fiz uma demonstração de site para {nome}, com agendamento online: {quem} escolhe o serviço, {prof}"
    "o dia e o horário, só aparecem os horários livres e a confirmação chega no WhatsApp de vocês.\n\n"
    "Dá uma olhada (abre melhor no celular):\n{link}\n\n"
    "Vocês teriam interesse em adquirir o site? Se quiserem, ajusto com os serviços, preços e fotos de vocês."
)
# quem já está conversando com o Felipe recebe um texto próprio
ESPECIAIS = {
    "leticia-barbosa": (
        "Oi Leticia! Montei o teu site de teste, já com o teu nome e os teus serviços (alongamento, reconstrução, "
        "blindagem, gel, manicure e pedicure):\n{link}\n\n"
        "Funciona assim: a cliente escolhe o serviço, o dia e o horário, e só aparecem os horários livres. "
        "Quando uma marca, aquele horário some pras outras, então não tem como marcarem duas no mesmo horário. "
        "Quando ela confirma, chega a mensagem no teu WhatsApp, e as marcações aparecem num painel com senha só tua "
        "e na agenda do teu celular. Lá tu também bloqueia horário ou dia (almoço, folga, curso).\n\n"
        "Os preços e tempos ali são de exemplo: me manda os teus que eu ajusto, junto com teus horários de atendimento "
        "e algumas fotos dos teus trabalhos. A semana de teste é grátis, e se não gostar não paga nada 😊"
    )
}


QUEM = {"tatuagem": ("o cliente", "o tatuador, "), "pet": ("o tutor", ""), "depilacao": ("a cliente", "a profissional, ")}
RAMO = {"unhas": "Manicure", "salao": "Salão", "sobrancelha": "Sobrancelha e cílios", "tatuagem": "Tatuagem",
        "depilacao": "Depilação", "pet": "Banho e tosa"}


def mensagem(s, link):
    quem, prof = QUEM.get(s["tipo"], ("a cliente", "a profissional, "))
    return ESPECIAIS.get(s["slug"], MENSAGEM).format(nome=s["nome"], link=link, quem=quem, prof=prof)


def fone_fmt(d):
    return f"({d[:2]}) {d[2]} {d[3:7]}-{d[7:]}"


# ---- planilha ----
wb = Workbook()
ws = wb.active
ws.title = "Prospecção"
cab = ["#", "Nome", "Tipo", "Cidade", "Bairro", "Endereço", "WhatsApp", "Instagram", "Avaliação Google",
       "Link do site demo", "Enviar no WhatsApp (clique)", "Mensagem", "Status", "Data de envio"]
ws.append(cab)
F = "Arial"
for c in ws[1]:
    c.font = Font(name=F, bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="2A1A1E")
    c.alignment = Alignment(vertical="center", wrap_text=True)
for i, s in enumerate(dados, start=1):
    link = site_url(s["slug"])
    msg = mensagem(s, link)
    wa = f"https://wa.me/55{s['whatsapp']}?text={quote(msg)}"
    status = "Em conversa" if s["slug"] in ESPECIAIS else "A enviar"
    ws.append([i, s["nome"], RAMO[s["tipo"]], s["cidade"], s["bairro"],
               s["endereco"], fone_fmt(s["whatsapp"]), s["instagram"], s["avaliacao"], link, "Abrir conversa", msg, status, None])
    r = ws.max_row
    ws.cell(r, 10).hyperlink = link
    ws.cell(r, 11).hyperlink = wa
    for col in range(1, len(cab) + 1):
        cell = ws.cell(r, col)
        cell.font = Font(name=F, color="0563C1", underline="single") if col in (10, 11) else Font(name=F)
        cell.alignment = Alignment(vertical="top", wrap_text=col in (6, 12))
    ws.cell(r, 14).number_format = "dd/mm/yyyy"
for idx, w in enumerate([4, 30, 16, 13, 18, 30, 18, 24, 12, 44, 18, 70, 14, 13], start=1):
    ws.column_dimensions[ws.cell(1, idx).column_letter].width = w
ws.freeze_panes = "C2"
ws.auto_filter.ref = ws.dimensions
dv = DataValidation(type="list", formula1='"A enviar,Em conversa,Enviado,Respondeu,Interessado,Fechado,Sem interesse"', allow_blank=True)
ws.add_data_validation(dv)
dv.add(f"M2:M{ws.max_row}")
info = wb.create_sheet("Como usar")
for t in [
    "Como usar esta planilha",
    "1. Coluna \"Enviar no WhatsApp\": clique e o WhatsApp abre com a mensagem pronta.",
    "2. Depois de enviar, mude o Status (lista suspensa) e preencha a Data de envio.",
    "3. Cada salão tem um site próprio publicado no Cloudflare (coluna \"Link do site demo\").",
    "Cuidados",
    "• Contatos e avaliações vieram do Google; confirme no Instagram/Google antes de enviar.",
    "• Envie poucas mensagens por dia e de forma individual, para o número não ser bloqueado como spam.",
]:
    info.append([t])
for row in info.iter_rows():
    for c in row:
        c.font = Font(name=F, bold=c.row in (1, 5))
info.column_dimensions["A"].width = 110
wb.save(AQUI / "prospeccao-saloes.xlsx")

# ---- mensagens prontas para copiar e colar ----
ordem = sorted(dados, key=lambda s: (s["slug"] not in ESPECIAIS, s["cidade"] != "Porto Alegre", s["nome"]))
txt = ["MENSAGENS PRONTAS — copie o bloco de cada salão e cole no WhatsApp dele.", ""]
cards = []
for b in ordem:
    link = site_url(b["slug"])
    msg = mensagem(b, link)
    wa = f"https://wa.me/55{b['whatsapp']}?text={quote(msg)}"
    aviso = "Já em conversa com você — esta é a resposta com o site de teste." if b["slug"] in ESPECIAIS else ""
    b = {**b, "ja_agenda": False, "bairro": b["bairro"]}
    txt += ["=" * 60, f"{b['nome']} — {b['cidade']} — WhatsApp {fone_fmt(b['whatsapp'])}", "-" * 60, msg, ""]
    e = _html.escape
    cards.append(f"""<article class="card{' alerta' if aviso else ''}">
  <header><div><h2>{e(b['nome'])}</h2><p>{e(b['cidade'])}{' · ' + e(b['bairro']) if b['bairro'] != '-' else ''} · WhatsApp {fone_fmt(b['whatsapp'])}</p></div>
  <span class="tag">{RAMO[b['tipo']]}{' · ⭐ ' + e(b['avaliacao']) if b['avaliacao'] != '-' else ''}</span></header>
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
<p class="intro">""" + str(len(ordem)) + """ salões e manicures. Clique em <b>Copiar mensagem</b> e cole no WhatsApp, ou em <b>Abrir no WhatsApp</b> para a conversa abrir com o texto já escrito. A da Leticia, que já está conversando com você, vem primeiro.</p>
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
print(f"OK: {len(dados)} salões -> prospeccao-saloes.xlsx, mensagens.html e mensagens.txt")
