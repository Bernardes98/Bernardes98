"""Gera um site personalizado (pasta própria) para cada barbearia em sites/<slug>/.

Usa o template (index.html, style.css, app.js) + data/barbearias.json + data/temas.json.
Uso: python3 gerar_sites.py
"""
import html
import json
import shutil
from pathlib import Path
from urllib.parse import quote_plus

AQUI = Path(__file__).parent
SAIDA = AQUI / "sites"
barbearias = json.loads((AQUI / "data" / "barbearias.json").read_text(encoding="utf-8"))
temas = json.loads((AQUI / "data" / "temas.json").read_text(encoding="utf-8"))
template = (AQUI / "index.html").read_text(encoding="utf-8")


def lum(hexcor):
    r, g, b = (int(hexcor[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contraste(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def escurecer(hexcor, fator):
    r, g, b = (int(hexcor[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02x%02x%02x" % tuple(int(c * fator) for c in (r, g, b))


def accent_ink(accent, bg):
    """Cor de destaque legível sobre fundo claro (contraste >= 4.5)."""
    c, f = accent, 1.0
    while contraste(c, "#ffffff") < 4.5 or contraste(c, bg) < 4.5:
        f -= 0.05
        c = escurecer(accent, f)
    return c


def iniciais(nome):
    ignorar = {"barbearia", "barber", "shop", "e", "do", "da", "de", "nº", "brechó"}
    pal = [p for p in nome.replace("'", "").split() if p.lower() not in ignorar]
    return "".join(p[0] for p in pal[:2]).upper() or nome[0]


def gerar(b, t):
    pasta = SAIDA / b["slug"]
    if pasta.exists():
        shutil.rmtree(pasta)
    pasta.mkdir(parents=True)
    for arq in ("style.css", "app.js"):
        shutil.copy(AQUI / arq, pasta / arq)

    nome = html.escape(b["nome"])
    local = " · ".join(x for x in (b["bairro"], b["cidade"]) if x and x != "-") + " · RS"
    pesada = t["fonte"] in ("Playfair Display", "Cinzel")
    fonte_url = quote_plus(t["fonte"]) + (":wght@700" if pesada else "")
    ink = accent_ink(t["accent"], t["bg"])
    tema_css = (
        f":root{{--dark:{t['dark']};--dark2:{t['dark2']};--gold:{t['accent']};--gold2:{t['accent2']};"
        f"--bg:{t['bg']};--on-accent:{t['onAccent']};--accent-ink:{ink};"
        f"--ft:'{t['fonte']}',Impact,sans-serif;--fw:{700 if pesada else 400};"
        f"--tt:{'uppercase' if t['maiusculas'] else 'none'}}}"
    )
    pagina = (
        template
        .replace("<title>Barbearia — Agende seu horário</title>",
                 f"<title>{nome} — Agende seu horário</title>\n"
                 f"<meta property=\"og:title\" content=\"{nome} — Agende online\">\n"
                 f"<meta property=\"og:description\" content=\"{html.escape(t['slogan'])}\">\n"
                 f"<meta name=\"theme-color\" content=\"{t['dark']}\">")
        .replace("family=Oswald:wght@500;700&", f"family={fonte_url}&")
        .replace('<link rel="stylesheet" href="style.css">',
                 f'<link rel="stylesheet" href="style.css">\n<style>{tema_css}</style>')
        .replace('<section class="hero">', f'<section class="hero p-{t["padrao"]}">')
        .replace('<a href="#" class="logo" data-nome>Barbearia</a>',
                 f'<a href="#" class="logo"><span class="logo-marca">{html.escape(iniciais(b["nome"]))}</span><span data-nome>{nome}</span></a>')
        .replace("Corte, barba e acabamento de respeito. Agende online em menos de 1 minuto — sem esperar resposta no WhatsApp.",
                 html.escape(t["slogan"]) + " Agende online em menos de 1 minuto.")
        .replace('<script src="barbearias.js"></script>', '<script src="config.js"></script>')
        .replace(">Barbearia<", f">{nome}<")
        .replace(">sua barbearia<", f">{nome}<")
        .replace('data-local>Porto Alegre · RS<', f"data-local>{html.escape(local)}<")
    )
    # varia a foto inicial do topo entre as barbearias
    linhas = pagina.split("\n")
    idx = [i for i, l in enumerate(linhas) if 'class="slide"' in l]
    if idx:
        sl = [linhas[i] for i in idx]
        k = sum(map(ord, b["slug"])) % len(sl)
        for i, l in zip(idx, sl[k:] + sl[:k]):
            linhas[i] = l
        pagina = "\n".join(linhas)
    (pasta / "index.html").write_text(pagina, encoding="utf-8")

    config = {k: b[k] for k in ("slug", "nome", "cidade", "bairro", "endereco", "whatsapp")}
    (pasta / "config.js").write_text(
        "// Dados da barbearia. Para mudar serviços/preços, adicione \"servicos\": [{id, nome, preco, min}]\n"
        "// e para os barbeiros, \"barbeiros\": [{id, nome, desc}] (o primeiro deve ser 'Sem preferência').\n"
        "window.SITE = " + json.dumps(config, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    (pasta / "README.md").write_text(
        f"# {b['nome']} — site com agendamento online\n\n"
        f"Prévia de site para **{b['nome']}** ({local}).\n\n"
        "- Agendamento online: serviço, profissional, dia e horário; confirmação pelo WhatsApp da barbearia.\n"
        "- Área \"Meus horários\" para o cliente e painel do barbeiro (abra o site com `#painel` no fim do endereço).\n"
        "- Site estático: basta publicar a pasta (Vercel, Netlify ou GitHub Pages).\n\n"
        "Cores e fonte ficam no `<style>` logo após o `style.css` em `index.html`; dados da barbearia em `config.js`.\n\n"
        "Desenvolvido por Felipe Bernardes.\n",
        encoding="utf-8",
    )
    return ink


if __name__ == "__main__":
    for b in barbearias:
        ink = gerar(b, temas[b["slug"]])
        print(f"{b['slug']:<20} ok  (accent-ink {ink})")
