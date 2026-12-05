// Servidor da agenda compartilhada (Cloudflare Worker + banco D1).
// Rotas públicas:  GET /api/horarios?data=AAAA-MM-DD   POST /api/agendamentos   DELETE /api/agendamentos/:id?token=
// Painel (senha no cabeçalho X-PIN): POST /api/painel/entrar  GET /api/painel/agenda?data=
//   POST /api/painel/bloqueios  DELETE /api/painel/bloqueios/:id  DELETE /api/painel/agendamentos/:id  GET /api/painel/feed
// Calendário para o celular: GET /agenda.ics?k=<chave>
// Tudo o mais é servido como arquivo estático (o site).

const PADRAO_HORARIO = { "1": [540, 1140], "2": [540, 1140], "3": [540, 1140], "4": [540, 1140], "5": [540, 1140], "6": [540, 1020] };
const PADRAO_ALMOCO = [720, 780];
const PASSO = 30;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      // painel do salão: endereço próprio, serve a mesma página (o app.js mostra só o painel)
      if (url.pathname === "/painel" || url.pathname === "/painel/") return env.ASSETS.fetch(new Request(new URL("/", url), req));
      if (url.pathname === "/agenda.ics") return await feedIcs(url, env);
      if (url.pathname.startsWith("/api/")) return await api(req, url, env);
    } catch (e) {
      return json({ erro: "Erro no servidor. Tente de novo em instantes." }, 500);
    }
    return env.ASSETS.fetch(req);
  },
};

// ---------- utilidades ----------
function json(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
const cfg = (env) => ({
  loja: env.LOJA,
  servicos: JSON.parse(env.SERVICOS || "{}"),
  barbeiros: JSON.parse(env.BARBEIROS || "[]"),
  horario: JSON.parse(env.HORARIO || "null") || PADRAO_HORARIO,
  almoco: JSON.parse(env.ALMOCO || "null") || PADRAO_ALMOCO,
  nome: env.NOME || env.LOJA,
  nomesServicos: JSON.parse(env.NOMES_SERVICOS || "{}"),
});
function agoraSP() {
  // "AAAA-MM-DD HH:MM:SS" no horário de Brasília
  const s = new Date().toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" });
  return { data: s.slice(0, 10), min: +s.slice(11, 13) * 60 + +s.slice(14, 16) };
}
const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Date.parse(d + "T00:00:00Z"));
const paraMin = (h) => (/^\d{2}:\d{2}$/.test(h || "") ? +h.slice(0, 2) * 60 + +h.slice(3) : NaN);
const paraHora = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const diaSemana = (d) => new Date(d + "T12:00:00Z").getUTCDay();
const id = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
async function sha256(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function corpo(req) {
  try { return await req.json(); } catch { return {}; }
}
const limpa = (t, n) => String(t || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

// ---------- API ----------
async function api(req, url, env) {
  const c = cfg(env);
  const p = url.pathname;
  const m = req.method;

  if (p === "/api/horarios" && m === "GET") return horarios(url, env, c);
  if (p === "/api/agendamentos" && m === "POST") return agendar(req, env, c);
  let r = p.match(/^\/api\/agendamentos\/([a-f0-9]{16})$/);
  if (r && m === "DELETE") return cancelarCliente(r[1], url, env, c);

  if (p.startsWith("/api/painel/")) {
    const loja = await env.DB.prepare("SELECT pin_hash, feed_key FROM lojas WHERE slug = ?").bind(c.loja).first();
    const pin = req.headers.get("x-pin") || "";
    if (!loja || !pin || (await sha256(c.loja + ":" + pin)) !== loja.pin_hash) return json({ erro: "Senha incorreta." }, 401);
    if (p === "/api/painel/entrar") return json({ ok: true });
    if (p === "/api/painel/agenda" && m === "GET") return painelAgenda(url, env, c);
    if (p === "/api/painel/feed" && m === "GET") return json({ url: `${url.origin}/agenda.ics?k=${loja.feed_key}` });
    if (p === "/api/painel/bloqueios" && m === "POST") return bloquear(req, env, c);
    r = p.match(/^\/api\/painel\/(bloqueios|agendamentos)\/([a-f0-9]{16})$/);
    if (r && m === "DELETE") {
      const tabela = r[1] === "bloqueios" ? "DELETE FROM bloqueios" : "UPDATE agendamentos SET cancelado = 1";
      await env.DB.prepare(`${tabela} WHERE id = ? AND loja = ?`).bind(r[2], c.loja).run();
      return json({ ok: true });
    }
  }
  return json({ erro: "Não encontrado." }, 404);
}

// ocupação do dia (sem nomes nem telefones)
async function horarios(url, env, c) {
  const data = url.searchParams.get("data");
  if (!dataValida(data)) return json({ erro: "Data inválida." }, 400);
  const ag = await env.DB.prepare("SELECT barbeiro b, ini, fim FROM agendamentos WHERE loja = ? AND data = ? AND cancelado = 0")
    .bind(c.loja, data).all();
  const bl = await env.DB.prepare("SELECT barbeiro b, ini, fim FROM bloqueios WHERE loja = ? AND data = ?").bind(c.loja, data).all();
  return json({ data, ocupados: ag.results, bloqueios: bl.results });
}

async function agendar(req, env, c) {
  const d = await corpo(req);
  const nome = limpa(d.nome, 60);
  const fone = String(d.fone || "").replace(/\D/g, "").slice(0, 13);
  const dur = c.servicos[d.servico];
  const ini = paraMin(d.hora);
  if (!dataValida(d.data) || isNaN(ini) || !dur) return json({ erro: "Escolha serviço, dia e horário." }, 400);
  if (nome.length < 2 || fone.length < 10) return json({ erro: "Informe nome e WhatsApp com DDD." }, 400);
  const fim = ini + Math.ceil(dur / PASSO) * PASSO;

  // dentro do horário de funcionamento, fora do almoço e no futuro
  const exp = c.horario[String(diaSemana(d.data))];
  const [a0, a1] = c.almoco;
  if (!exp || ini < exp[0] || fim > exp[1] || (ini < a1 && a0 < fim) || ini % PASSO) return json({ erro: "Horário fora do atendimento." }, 409);
  const agora = agoraSP();
  if (d.data < agora.data || (d.data === agora.data && ini <= agora.min)) return json({ erro: "Esse horário já passou." }, 409);

  // profissional sem lista "faz" atende todos os serviços
  const aptos = c.barbeiros.filter((b) => !b.faz || b.faz.includes(d.servico)).map((b) => b.id);
  const candidatos = d.barbeiro && d.barbeiro !== "qualquer" ? [d.barbeiro] : aptos;
  if (!candidatos.length || candidatos.some((b) => !aptos.includes(b))) return json({ erro: "Profissional não atende este serviço." }, 400);
  const obs = limpa(d.obs, 140);

  const novo = id(), token = id();
  for (const b of candidatos) {
    // insere só se não houver conflito com outro agendamento ou bloqueio (uma única instrução, sem corrida)
    const res = await env.DB.prepare(
      `INSERT INTO agendamentos (id, loja, data, ini, fim, barbeiro, servico, nome, fone, token, obs, criado)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, datetime('now')
       WHERE NOT EXISTS (SELECT 1 FROM agendamentos WHERE loja = ?2 AND data = ?3 AND barbeiro = ?6 AND cancelado = 0 AND ini < ?5 AND ?4 < fim)
         AND NOT EXISTS (SELECT 1 FROM bloqueios WHERE loja = ?2 AND data = ?3 AND (barbeiro IS NULL OR barbeiro = ?6) AND ini < ?5 AND ?4 < fim)`
    ).bind(novo, c.loja, d.data, ini, fim, b, d.servico, nome, fone, token, obs).run();
    if (res.meta.changes === 1) return json({ id: novo, token, barbeiro: b, data: d.data, hora: paraHora(ini) }, 201);
  }
  return json({ erro: "Esse horário acabou de ser ocupado. Escolha outro, por favor." }, 409);
}

async function cancelarCliente(idAg, url, env, c) {
  const res = await env.DB.prepare("UPDATE agendamentos SET cancelado = 1 WHERE id = ? AND loja = ? AND token = ?")
    .bind(idAg, c.loja, url.searchParams.get("token") || "").run();
  return res.meta.changes ? json({ ok: true }) : json({ erro: "Agendamento não encontrado." }, 404);
}

async function painelAgenda(url, env, c) {
  const data = url.searchParams.get("data");
  if (!dataValida(data)) return json({ erro: "Data inválida." }, 400);
  const ag = await env.DB.prepare(
    "SELECT id, ini, fim, barbeiro, servico, nome, fone, obs FROM agendamentos WHERE loja = ? AND data = ? AND cancelado = 0 ORDER BY ini"
  ).bind(c.loja, data).all();
  const bl = await env.DB.prepare("SELECT id, ini, fim, barbeiro, motivo FROM bloqueios WHERE loja = ? AND data = ? ORDER BY ini")
    .bind(c.loja, data).all();
  return json({ agendamentos: ag.results, bloqueios: bl.results });
}

async function bloquear(req, env, c) {
  const d = await corpo(req);
  if (!dataValida(d.data)) return json({ erro: "Data inválida." }, 400);
  let ini = 0, fim = 1440;
  if (d.inicio || d.fim) {
    ini = paraMin(d.inicio); fim = paraMin(d.fim);
    if (isNaN(ini) || isNaN(fim) || fim <= ini) return json({ erro: "Horário inválido." }, 400);
  }
  const b = d.barbeiro && d.barbeiro !== "todos" ? d.barbeiro : null;
  if (b && !c.barbeiros.some((x) => x.id === b)) return json({ erro: "Profissional inválido." }, 400);
  const novo = id();
  await env.DB.prepare("INSERT INTO bloqueios (id, loja, data, ini, fim, barbeiro, motivo) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(novo, c.loja, d.data, ini, fim, b, limpa(d.motivo, 80)).run();
  return json({ id: novo }, 201);
}

// ---------- calendário (iCalendar) para assinar no celular ----------
async function feedIcs(url, env) {
  const c = cfg(env);
  const loja = await env.DB.prepare("SELECT feed_key FROM lojas WHERE slug = ?").bind(c.loja).first();
  if (!loja || url.searchParams.get("k") !== loja.feed_key) return new Response("Não autorizado", { status: 401 });
  const hoje = agoraSP().data;
  const ag = await env.DB.prepare(
    "SELECT id, data, ini, fim, barbeiro, servico, nome, fone, obs FROM agendamentos WHERE loja = ? AND cancelado = 0 AND data >= date(?, '-7 days') ORDER BY data, ini"
  ).bind(c.loja, hoje).all();
  const nomeB = Object.fromEntries(c.barbeiros.map((b) => [b.id, b.nome]));
  const esc = (t) => String(t).replace(/[\\;,]/g, (x) => "\\" + x).replace(/\n/g, "\\n");
  const dt = (data, m) => data.replace(/-/g, "") + "T" + paraHora(m).replace(":", "") + "00";
  const carimbo = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const linhas = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Agenda Online//PT-BR", "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + esc("Agenda " + c.nome), "X-WR-TIMEZONE:America/Sao_Paulo", "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
    "X-PUBLISHED-TTL:PT15M",
    "BEGIN:VTIMEZONE", "TZID:America/Sao_Paulo", "BEGIN:STANDARD", "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0300", "TZOFFSETTO:-0300", "TZNAME:-03", "END:STANDARD", "END:VTIMEZONE",
  ];
  for (const a of ag.results) {
    linhas.push(
      "BEGIN:VEVENT", "UID:" + a.id + "@agenda", "DTSTAMP:" + carimbo,
      "DTSTART;TZID=America/Sao_Paulo:" + dt(a.data, a.ini), "DTEND;TZID=America/Sao_Paulo:" + dt(a.data, a.fim),
      "SUMMARY:" + esc(a.nome + " — " + (c.nomesServicos[a.servico] || a.servico)),
      "DESCRIPTION:" + esc("Profissional: " + (nomeB[a.barbeiro] || a.barbeiro) + "\nWhatsApp: " + a.fone + (a.obs ? "\nObs.: " + a.obs : "")),
      "END:VEVENT"
    );
  }
  linhas.push("END:VCALENDAR");
  return new Response(linhas.join("\r\n"), { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "no-store" } });
}
