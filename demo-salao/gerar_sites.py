"""Gera um site com agenda compartilhada para cada salão / manicure em sites/<slug>/.

Usa o MESMO modelo das barbearias (../demo-barbearia: index.html, style.css, app.js e o servidor worker/index.js),
trocando textos, ícones e fotos para o ramo de beleza. Dados: data/saloes.json + ajustes em data/ajustes.json.
Cada site vira public/ (arquivos do site) + src/index.js (servidor) + wrangler.toml (publicação no Cloudflare).
Uso: python3 gerar_sites.py
"""
import html
import json
import shutil
from pathlib import Path
from urllib.parse import quote_plus

AQUI = Path(__file__).parent
BARB = AQUI.parent / "demo-barbearia"
SAIDA = AQUI / "sites"
saloes = json.loads((AQUI / "data" / "saloes.json").read_text(encoding="utf-8"))
ajustes = json.loads((AQUI / "data" / "ajustes.json").read_text(encoding="utf-8"))
CLOUDFLARE = json.loads((BARB / "data" / "cloudflare.json").read_text(encoding="utf-8"))
template = (BARB / "index.html").read_text(encoding="utf-8")

# (destaque, destaque claro, texto sobre o destaque)
PALETAS = [
    ("#d8a39d", "#efc7c1", "#1a1112"),  # rosé
    ("#e8a0b4", "#f6c6d3", "#1a1015"),  # blush
    ("#d9b38c", "#ecd2b4", "#17120c"),  # nude
    ("#c5a3e0", "#ddc7ef", "#140f1a"),  # lilás
    ("#e6c79c", "#f3dfc2", "#17130c"),  # champagne
    ("#e07a9b", "#f2a9c0", "#1a0d12"),  # framboesa
    ("#f0907f", "#f8b9ad", "#1a0f0c"),  # coral
]
FONTES = ["Playfair Display", "Cormorant Garamond", "Marcellus", "Italiana", "Dancing Script"]
SLIDES = {
    "unhas": ["1632345031435-8727f6897d53", "1604654894610-df63bc536371", "1610992015732-2449b76344bc"],
    "salao": ["1560066984-138dadb4c035", "1562322140-8baeececf3df", "1600948836101-f9ffda59d250"],
}
FAIXA = "1600948836101-f9ffda59d250"

# serviços (id -> duração em minutos e nome) e equipe padrão — os mesmos do app.js, usados pelo servidor
PADRAO = {
    "unhas": {
        "servicos": [("maos", "Manicure", 45), ("pes", "Pedicure", 50), ("combo", "Mãos + Pés", 90),
                     ("gel", "Esmaltação em gel", 60), ("alongamento", "Alongamento", 120), ("nailart", "Nail art", 20)],
        "equipe": [{"id": "p1", "nome": "Profissional 1"}, {"id": "p2", "nome": "Profissional 2"}],
    },
    "salao": {
        "servicos": [("corte", "Corte feminino", 45), ("escova", "Escova", 45), ("coloracao", "Coloração", 90),
                     ("hidratacao", "Hidratação", 40), ("manicure", "Manicure e pedicure", 80), ("maquiagem", "Maquiagem", 60)],
        "equipe": [{"id": "p1", "nome": "Cabeleireira", "faz": ["corte", "escova", "coloracao", "hidratacao"]},
                   {"id": "p2", "nome": "Manicure", "faz": ["manicure", "maquiagem"]}],
    },
}

ICONES_EXTRA = """  <symbol id="i-esmalte" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="2.5" width="4" height="7" rx="1"/><path d="M8 9.5h8l1 3v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7z"/><path d="M7.5 15h9"/></symbol>
  <symbol id="i-flor" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10.5 3 12 3s2 3 0 6.5zM12 14.5c-2 3.5-1.5 6.5 0 6.5s2-3 0-6.5zM9.5 12C6 10 3 10.5 3 12s3 2 6.5 0zM14.5 12c3.5-2 6.5-1.5 6.5 0s-3 2-6.5 0z"/></symbol>
  <symbol id="i-secador" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a5 5 0 0 1 5-5h7l3 2v6l-3 2H8a5 5 0 0 1-5-5z"/><circle cx="8" cy="8" r="1.8"/><path d="M11 13l1.5 8h3L14 13M21 6.5v3"/></symbol>
  <symbol id="i-pincel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5l6 6-7 7-6-6z"/><path d="M7.5 10.5 4 14c-1.5 1.5-1 4 1 6 2 2 4.5 2.5 6 1l3.5-3.5"/></symbol>
"""


def projeto(slug):
    return f"salao-{slug}"


def site_url(slug):
    return f"https://{projeto(slug)}.fgbernardes98.workers.dev/"


def iniciais(nome):
    ignorar = {"salão", "salao", "de", "da", "do", "e", "beleza", "studio", "espaço", "nail", "nails", "designer", "conceito", "em", "unhas"}
    pal = [p for p in nome.replace("'", "").split() if p.lower() not in ignorar]
    return "".join(p[0] for p in pal[:2]).upper() or nome[0]


def troca(texto, antigo, novo):
    assert antigo in texto, f"trecho não encontrado no modelo: {antigo[:50]}"
    return texto.replace(antigo, novo)


def gerar(s):
    s = {**s, **ajustes.get(s["slug"], {})}
    raiz = SAIDA / s["slug"]
    if raiz.exists():
        shutil.rmtree(raiz)
    pasta = raiz / "public"
    pasta.mkdir(parents=True)
    (raiz / "src").mkdir()
    shutil.copy(BARB / "worker" / "index.js", raiz / "src" / "index.js")
    for arq in ("style.css", "app.js"):
        shutil.copy(BARB / arq, pasta / arq)

    k = sum(map(ord, s["slug"]))
    acc, acc2, on = PALETAS[k % len(PALETAS)]
    fonte = FONTES[(k // 7) % len(FONTES)]
    nome = html.escape(s["nome"])
    local = " · ".join(x for x in (s["bairro"], s["cidade"]) if x and x != "-") + " · RS"
    pesada = fonte in ("Playfair Display", "Cormorant Garamond")
    fonte_url = quote_plus(fonte) + (":wght@600;700" if pesada else "")
    tema_css = (
        f":root{{--gold:{acc};--gold2:{acc2};--on-accent:{on};"
        f"--ft:'{fonte}',Georgia,serif;--fs:'Cormorant Garamond',Georgia,serif;--fw:{700 if pesada else 400};--tt:none;"
        f"--faixa:url('https://images.unsplash.com/photo-{FAIXA}?w=1920&q=70&auto=format&fit=crop')}}"
    )
    slides = SLIDES.get(s["tipo"], SLIDES["salao"])
    slides = slides[k % 3:] + slides[:k % 3]

    p = template
    p = troca(p, "<title>Barbearia — Agende seu horário</title>",
              f"<title>{nome} — Agende seu horário</title>\n"
              f"<meta property=\"og:title\" content=\"{nome} — Agende online\">\n"
              f"<meta property=\"og:description\" content=\"{html.escape(s['slogan'])}\">\n"
              f"<meta name=\"theme-color\" content=\"#0b0b0b\">")
    p = troca(p, "family=Oswald:wght@500;700&family=Cinzel:wght@500;700&", f"family={fonte_url}&family=Cormorant+Garamond:wght@600;700&")
    p = troca(p, '<link rel="stylesheet" href="style.css">', f'<link rel="stylesheet" href="style.css">\n<style>{tema_css}</style>')
    p = troca(p, '  <symbol id="i-seta"', ICONES_EXTRA + '  <symbol id="i-seta"')
    p = troca(p, '<a href="#" class="logo" data-nome>Barbearia</a>',
              f'<a href="#" class="logo"><span class="logo-marca">{html.escape(iniciais(s["nome"]))}</span><span data-nome>{nome}</span></a>')
    for antiga, nova in zip(("1585747860715-2ba37e788b70", "1622287162716-f311baa1a2b8", "1503951914875-452162b0f3f1"), slides):
        p = troca(p, "photo-" + antiga, "photo-" + nova)
    p = troca(p, "Corte, barba e acabamento de respeito. Agende online em menos de 1 minuto — sem esperar resposta no WhatsApp.",
              html.escape(s["slogan"]) + " Agende online em menos de 1 minuto.")
    p = troca(p, "Escolha seu barbeiro", "Escolha sua profissional")
    p = troca(p, "Do corte clássico ao degradê na navalha, com o capricho de sempre.", "Cuidado em cada detalhe, do jeitinho que você gosta.")
    p = troca(p, '<label>WhatsApp<input id="cliFone"',
              '<label class="campo-largo">Observação<input id="cliObs" maxlength="140" placeholder="Opcional: cor desejada, alergia..."></label>\n        <label>WhatsApp<input id="cliFone"')
    p = troca(p, '<use href="#i-bigode"/></svg><strong data-nome>', '<use href="#i-flor"/></svg><strong data-nome>')
    p = troca(p, "Painel do barbeiro", "Painel do salão")
    p = troca(p, '<script src="barbearias.js"></script>', '<script src="config.js"></script>')
    p = p.replace(">Barbearia<", f">{nome}<").replace(">sua barbearia<", f">{nome}<")
    p = troca(p, 'data-local>Porto Alegre · RS<', f"data-local>{html.escape(local)}<")
    # mantém o campo de observação logo depois do nome
    p = p.replace('<label class="campo-largo">Observação', '<label class="campo-largo" style="order:3">Observação')
    (pasta / "index.html").write_text(p, encoding="utf-8")

    base = PADRAO[s["tipo"]]
    servicos = s.get("servicos") or [{"id": i, "nome": n, "min": m} for i, n, m in base["servicos"]]
    equipe = s.get("barbeiros") or base["equipe"]
    config = {k2: s[k2] for k2 in ("slug", "nome", "tipo", "cidade", "bairro", "endereco", "whatsapp")}
    if s.get("servicos"):
        config["servicos"] = s["servicos"]
    if s.get("barbeiros"):
        config["barbeiros"] = s["barbeiros"]
    (pasta / "config.js").write_text(
        "// Dados do salão. Serviços: \"servicos\": [{id, nome, preco, min, desc}]; equipe: \"barbeiros\": [{id, nome, desc, faz?}].\n"
        "window.SITE = " + json.dumps(config, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    tq = lambda v: "'" + json.dumps(v, ensure_ascii=False).replace("'", "\\u0027") + "'"
    (raiz / "wrangler.toml").write_text(
        f'name = "{projeto(s["slug"])}"\n'
        'main = "src/index.js"\n'
        'compatibility_date = "2026-12-01"\n\n'
        '[assets]\ndirectory = "./public"\nbinding = "ASSETS"\nrun_worker_first = ["/api/*", "/agenda.ics"]\n\n'
        f'[[d1_databases]]\nbinding = "DB"\ndatabase_name = "{CLOUDFLARE["database_name"]}"\ndatabase_id = "{CLOUDFLARE["database_id"]}"\n\n'
        '[vars]\n'
        f'LOJA = "{projeto(s["slug"])}"\n'
        f'NOME = {json.dumps(s["nome"], ensure_ascii=False)}\n'
        f'SERVICOS = {tq({x["id"]: x["min"] for x in servicos})}\n'
        f'NOMES_SERVICOS = {tq({x["id"]: x["nome"] for x in servicos})}\n'
        f'BARBEIROS = {tq([{k3: v for k3, v in e.items() if k3 in ("id", "nome", "faz")} for e in equipe if e["id"] != "qualquer"])}\n',
        encoding="utf-8",
    )
    (raiz / "README.md").write_text(
        f"# {s['nome']} — site com agendamento online\n\n"
        f"Prévia de site para **{s['nome']}** ({local}).\n\n"
        "- Agenda compartilhada: só aparecem horários livres; confirmação pelo WhatsApp do salão.\n"
        "- \"Meus horários\" para a cliente e painel do salão com senha (`#painel`), bloqueios e agenda no celular.\n"
        "- Cloudflare Worker (`src/index.js`) + banco D1; publique com `npx wrangler deploy`.\n\n"
        "Desenvolvido por Felipe Bernardes.\n",
        encoding="utf-8",
    )
    return acc, fonte


if __name__ == "__main__":
    for s in saloes:
        acc, fonte = gerar(s)
        print(f"{s['slug']:<20} {s['tipo']:<6} {acc} {fonte}")
