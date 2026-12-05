(function () {
  'use strict';

  // ---------- Estabelecimento (dados em config.js; tipo: barbearia | salao | unhas) ----------
  var params = new URLSearchParams(location.search);
  var slug = params.get('b') || '';
  var lista = window.BARBEARIAS || [];
  var info = window.SITE || lista.find(function (x) { return x.slug === slug; }) || {
    slug: 'demo', nome: 'Barbearia Modelo', cidade: 'Porto Alegre', bairro: 'Centro', endereco: '', whatsapp: ''
  };

  // Serviços, equipe, ícones e fotos padrão de cada tipo de negócio.
  // Fotos gratuitas do Unsplash (licença Unsplash). Profissional com "faz" só atende aqueles serviços.
  var PADRAO = {
    barbearia: {
      servicos: [
        { id: 'corte', nome: 'Corte', preco: 45, min: 30, desc: 'Corte na tesoura ou máquina, pensado para o formato do seu rosto.' },
        { id: 'barba', nome: 'Barba', preco: 35, min: 30, desc: 'Toalha quente, navalha e produtos que hidratam a pele.' },
        { id: 'combo', nome: 'Corte + Barba', preco: 70, min: 60, desc: 'O combo completo para sair renovado, com preço especial.' },
        { id: 'degrade', nome: 'Degradê na navalha', preco: 50, min: 40, desc: 'Transição suave e acabamento na navalha, do jeito que está na moda.' },
        { id: 'sobrancelha', nome: 'Sobrancelha', preco: 15, min: 15, desc: 'Limpeza e alinhamento na navalha para um olhar marcante.' },
        { id: 'pigmentacao', nome: 'Pigmentação', preco: 40, min: 30, desc: 'Preenche falhas no cabelo e na barba com aspecto natural.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeiro livre' },
        { id: 'b1', nome: 'Barbeiro 1', desc: 'corte e degradê' },
        { id: 'b2', nome: 'Barbeiro 2', desc: 'barba e navalha' }
      ],
      icones: { corte: 'tesoura', barba: 'navalha', combo: 'bigode', degrade: 'pente', sobrancelha: 'navalha', pigmentacao: 'tesoura' },
      fotos: { corte: '1622286342621-4bd786c2447c', barba: '1532710093739-9470acff878f', combo: '1596728325488-58c87691e9af', degrade: '1593702275687-f8b402bf1fb5', sobrancelha: '1599351431202-1e0f0137899a', pigmentacao: '1567894340315-735d7c361db0' }
    },
    unhas: {
      servicos: [
        { id: 'maos', nome: 'Manicure', preco: 35, min: 45, desc: 'Cutilagem caprichada e esmaltação tradicional com acabamento impecável.' },
        { id: 'pes', nome: 'Pedicure', preco: 40, min: 50, desc: 'Pés cuidados, hidratados e com esmaltação que dura.' },
        { id: 'combo', nome: 'Mãos + Pés', preco: 70, min: 90, desc: 'O combo completo com preço especial.' },
        { id: 'gel', nome: 'Esmaltação em gel', preco: 60, min: 60, desc: 'Brilho intenso e duração de até 3 semanas, sem lascar.' },
        { id: 'alongamento', nome: 'Alongamento', preco: 140, min: 120, desc: 'Fibra de vidro ou gel, no formato e tamanho que você quiser.' },
        { id: 'nailart', nome: 'Nail art', preco: 15, min: 20, desc: 'Decoração por unha: francesinha, desenhos, pedrarias e efeitos.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeira livre' },
        { id: 'p1', nome: 'Profissional 1', desc: 'alongamento e gel' },
        { id: 'p2', nome: 'Profissional 2', desc: 'mãos e pés' }
      ],
      icones: { maos: 'esmalte', pes: 'flor', combo: 'flor', gel: 'esmalte', alongamento: 'pincel', nailart: 'pincel', blindagem: 'esmalte', reconstrucao: 'pincel' },
      fotos: { maos: '1457972729786-0411a3b2b626', pes: '1519415510236-718bdfcd89c8', combo: '1610992015732-2449b76344bc', gel: '1607779097040-26e80aa78e66', alongamento: '1604654894610-df63bc536371', nailart: '1519014816548-bf5fe059798b', blindagem: '1632345031435-8727f6897d53', reconstrucao: '1610992015732-2449b76344bc' }
    },
    salao: {
      servicos: [
        { id: 'corte', nome: 'Corte feminino', preco: 70, min: 45, desc: 'Corte pensado para o seu rosto e o seu estilo, com finalização.' },
        { id: 'escova', nome: 'Escova', preco: 50, min: 45, desc: 'Lisa, modelada ou com movimento, para sair pronta para qualquer ocasião.' },
        { id: 'coloracao', nome: 'Coloração', preco: 120, min: 90, desc: 'Cobertura de brancos ou mudança de cor, com produtos profissionais.' },
        { id: 'hidratacao', nome: 'Hidratação', preco: 60, min: 40, desc: 'Tratamento que devolve brilho, maciez e vida aos fios.' },
        { id: 'manicure', nome: 'Manicure e pedicure', preco: 65, min: 80, desc: 'Mãos e pés caprichados, com esmaltação que dura.' },
        { id: 'maquiagem', nome: 'Maquiagem', preco: 90, min: 60, desc: 'Make para festas, eventos e ensaios, do natural ao glam.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeira livre' },
        { id: 'p1', nome: 'Cabeleireira', desc: 'corte, cor e escova', faz: ['corte', 'escova', 'coloracao', 'hidratacao'] },
        { id: 'p2', nome: 'Manicure', desc: 'mãos, pés e make', faz: ['manicure', 'maquiagem'] }
      ],
      icones: { corte: 'tesoura', escova: 'secador', coloracao: 'pincel', hidratacao: 'flor', manicure: 'esmalte', maquiagem: 'pincel' },
      fotos: { corte: '1562322140-8baeececf3df', escova: '1580618672591-eb180b1a973f', coloracao: '1522337360788-8b13dee7a37e', hidratacao: '1515377905703-c4788e51af15', manicure: '1632345031435-8727f6897d53', maquiagem: '1487412947147-5cebf100ffc2' }
    },
    sobrancelha: {
      servicos: [
        { id: 'design', nome: 'Design de sobrancelhas', preco: 40, min: 30, desc: 'Desenho pensado para o formato do seu rosto, com acabamento natural.' },
        { id: 'henna', nome: 'Design com henna', preco: 55, min: 45, desc: 'Preenche as falhas e realça o olhar por vários dias.' },
        { id: 'brow', nome: 'Brow lamination', preco: 120, min: 60, desc: 'Fios alinhados, volumosos e no lugar por semanas.' },
        { id: 'lash', nome: 'Lash lifting', preco: 120, min: 60, desc: 'Curvatura e destaque para os seus cílios naturais.' },
        { id: 'extensao', nome: 'Extensão de cílios', preco: 180, min: 120, desc: 'Fio a fio ou volume, do natural ao marcante.' },
        { id: 'micro', nome: 'Micropigmentação', preco: 400, min: 120, aPartir: true, desc: 'Sobrancelhas definidas por muito mais tempo, com técnica fio a fio.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeira livre' },
        { id: 'p1', nome: 'Profissional 1', desc: 'sobrancelhas e micro' },
        { id: 'p2', nome: 'Profissional 2', desc: 'cílios' }
      ],
      icones: { design: 'pincel', henna: 'pincel', brow: 'pincel', lash: 'flor', extensao: 'flor', micro: 'pincel' },
      fotos: { design: '1512290923902-8a9f81dc236c', henna: '1596462502278-27bfdc403348', brow: '1522335789203-aabd1fc54bc9', lash: '1512290923902-8a9f81dc236c', extensao: '1616394584738-fc6e612e71b9', micro: '1570172619644-dfd03ed5d881' }
    },
    tatuagem: {
      servicos: [
        { id: 'avaliacao', nome: 'Avaliação e orçamento', preco: 0, min: 30, desc: 'Conversa sobre a ideia, o tamanho e o local para montar o seu orçamento.' },
        { id: 'pequena', nome: 'Tattoo pequena', preco: 200, min: 120, aPartir: true, desc: 'Traços finos, minimalistas e lettering.' },
        { id: 'media', nome: 'Tattoo média', preco: 450, min: 240, aPartir: true, desc: 'Projetos com mais detalhe e sombreamento.' },
        { id: 'retoque', nome: 'Retoque', preco: 0, min: 60, desc: 'Retoque de tattoo feita no estúdio, dentro do prazo.' },
        { id: 'piercing', nome: 'Piercing', preco: 80, min: 30, aPartir: true, desc: 'Aplicação com material esterilizado e joia inclusa.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeiro livre' },
        { id: 't1', nome: 'Tatuador 1', desc: 'fine line e lettering' },
        { id: 't2', nome: 'Tatuador 2', desc: 'realismo e blackwork' }
      ],
      icones: { avaliacao: 'pincel', pequena: 'pincel', media: 'pincel', retoque: 'pincel', piercing: 'navalha' },
      fotos: { avaliacao: '1562962230-16e4623d36e6', pequena: '1598371839696-5c5bb00bdc28', media: '1611501275019-9b5cda994e8d', retoque: '1565058379802-bbe93b2f703a', piercing: '1598371839696-5c5bb00bdc28' }
    },
    depilacao: {
      servicos: [
        { id: 'buco', nome: 'Buço', preco: 15, min: 15, desc: 'Rápido, com cera de qualidade e cuidado com a pele.' },
        { id: 'axila', nome: 'Axilas', preco: 25, min: 20, desc: 'Pele lisinha por semanas.' },
        { id: 'pernas', nome: 'Pernas inteiras', preco: 60, min: 45, desc: 'Depilação completa com acabamento caprichado.' },
        { id: 'virilha', nome: 'Virilha', preco: 50, min: 30, desc: 'Simples ou completa, com todo o cuidado.' },
        { id: 'laser', nome: 'Laser (sessão)', preco: 150, min: 30, aPartir: true, desc: 'Redução definitiva dos pelos, com aparelho profissional.' },
        { id: 'limpeza', nome: 'Limpeza de pele', preco: 120, min: 60, desc: 'Pele limpa, renovada e com viço.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeira livre' },
        { id: 'p1', nome: 'Profissional 1', desc: 'depilação' },
        { id: 'p2', nome: 'Profissional 2', desc: 'laser e estética' }
      ],
      icones: { buco: 'flor', axila: 'flor', pernas: 'flor', virilha: 'flor', laser: 'raio', limpeza: 'flor' },
      fotos: { buco: '1616394584738-fc6e612e71b9', axila: '1540555700478-4be289fbecef', pernas: '1519823551278-64ac92734fb1', virilha: '1560750588-73207b1ef5b8', laser: '1570172619644-dfd03ed5d881', limpeza: '1616394584738-fc6e612e71b9' }
    },
    pet: {
      servicos: [
        { id: 'banho', nome: 'Banho', preco: 50, min: 60, aPartir: true, desc: 'Banho com produtos próprios para cães e gatos, secagem e perfume.' },
        { id: 'banhotosa', nome: 'Banho e tosa', preco: 90, min: 90, aPartir: true, desc: 'Banho completo e tosa na máquina ou na tesoura.' },
        { id: 'higienica', nome: 'Tosa higiênica', preco: 40, min: 30, desc: 'Patinhas, barriga e áreas íntimas sempre limpinhas.' },
        { id: 'hidratacao', nome: 'Hidratação', preco: 40, min: 30, desc: 'Pelagem macia, brilhante e desembaraçada.' },
        { id: 'unhas', nome: 'Corte de unhas', preco: 20, min: 15, desc: 'Rápido e seguro, sem estresse para o pet.' }
      ],
      equipe: [
        { id: 'qualquer', nome: 'Sem preferência', desc: 'primeiro livre' },
        { id: 'p1', nome: 'Tosador 1', desc: 'banho e tosa' },
        { id: 'p2', nome: 'Tosador 2', desc: 'banho e hidratação' }
      ],
      icones: { banho: 'pata', banhotosa: 'tesoura', higienica: 'tesoura', hidratacao: 'pata', unhas: 'pata' },
      fotos: { banho: '1516734212186-a967f81ad0d7', banhotosa: '1548199973-03cce0bbc87b', higienica: '1583337130417-3346a1be7dee', hidratacao: '1600804340584-c7db2eacf0bf', unhas: '1587300003388-59208cc962cb' }
    }
  };
  var base = PADRAO[info.tipo] || PADRAO.barbearia;
  var SERVICOS = info.servicos || base.servicos;
  var BARBEIROS = info.barbeiros || info.profissionais || base.equipe;
  var ICONES = base.icones;
  var FOTOS = base.fotos;
  var fotoPadrao = FOTOS[Object.keys(FOTOS)[0]];
  function foto(id) { return 'https://images.unsplash.com/photo-' + (FOTOS[id] || fotoPadrao) + '?w=800&q=65&auto=format&fit=crop'; }
  // profissional sem lista "faz" atende todos os serviços
  function faz(b, servico) { return !servico || !b.faz || b.faz.indexOf(servico) >= 0; }

  // animação de entrada ao rolar a página
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  function observar() {
    document.querySelectorAll('.reveal:not(.on)').forEach(function (el, i) {
      if (!io) { el.classList.add('on'); return; }
      if (el.classList.contains('servico')) el.style.transitionDelay = (i % 6) * 70 + 'ms';
      io.observe(el);
    });
  }
  var DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var KEY = 'agenda-demo:' + info.slug;

  var $ = function (s) { return document.querySelector(s); };
  var brl = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ','); };
  // preço do serviço: 0 = sob consulta; aPartir = "a partir de"
  function preco(s) { return !s.preco ? 'Sob consulta' : (s.aPartir ? 'a partir de ' : '') + brl(s.preco); }
  var local = [info.bairro, info.cidade].filter(function (x) { return x && x !== '-'; }).join(' · ') + ' · RS';
  var endereco = [info.endereco, info.bairro, info.cidade].filter(function (x) { return x && x !== '-'; }).join(', ') + ' - RS';

  // ---------- Preenche textos ----------
  document.title = info.nome + ' — Agende seu horário';
  document.querySelectorAll('[data-nome]').forEach(function (el) { el.textContent = info.nome; });
  document.querySelectorAll('[data-local]').forEach(function (el) { el.textContent = local; });
  document.querySelectorAll('[data-endereco]').forEach(function (el) { el.textContent = endereco; });
  $('#linkMapa').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(info.nome + ' ' + endereco);
  var whatsBase = info.whatsapp ? 'https://wa.me/55' + info.whatsapp : 'https://wa.me/';
  $('#heroWhats').href = whatsBase;
  var rw = $('#rodapeWhats');
  if (rw && info.whatsapp) { var w = info.whatsapp; rw.href = whatsBase; rw.textContent = 'WhatsApp (' + w.slice(0, 2) + ') ' + w.slice(2, 3) + ' ' + w.slice(3, 7) + '-' + w.slice(7); }
  var voltar = $('.topo-voltar');
  if (voltar) window.addEventListener('scroll', function () { voltar.classList.toggle('on', window.scrollY > 600); }, { passive: true });


  // ---------- Agenda compartilhada (servidor /api) ----------
  var PASSO = 30;
  var HORARIO = info.horario || { 1: [540, 1140], 2: [540, 1140], 3: [540, 1140], 4: [540, 1140], 5: [540, 1140], 6: [540, 1020] };
  var ALMOCO = info.almoco || [720, 780];
  var PROFS = BARBEIROS.filter(function (b) { return b.id !== 'qualquer'; });

  function api(metodo, caminho, dados, pin) {
    var op = { method: metodo, headers: {} };
    if (dados) { op.headers['content-type'] = 'application/json'; op.body = JSON.stringify(dados); }
    if (pin) op.headers['x-pin'] = pin;
    return fetch(caminho, op).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.erro || 'Falha de conexão.'); e.status = r.status; throw e; }
        return j;
      });
    });
  }

  // horários que a própria cliente marcou neste aparelho (para ela poder cancelar)
  function carregar() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function salvar(arr) { try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) { /* modo privado */ } }
  var meus = carregar();

  // ---------- Datas / horários ----------
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function proximosDias(n) {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 0; i < n; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  var hhmm = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  var paraMin = function (h) { return +h.slice(0, 2) * 60 + +h.slice(3, 5); };
  function expediente(di) { return HORARIO[new Date(di + 'T12:00:00').getDay()] || null; }
  function duracao() {
    var s = SERVICOS.find(function (x) { return x.id === sel.servico; });
    return Math.ceil((s ? s.min : PASSO) / PASSO) * PASSO;
  }
  var cacheDia = {};          // data -> {ocupados, bloqueios} | 'carregando' | 'erro'
  function buscarDia(di, forcar) {
    if (!forcar && cacheDia[di] && cacheDia[di] !== 'erro') return;
    cacheDia[di] = 'carregando';
    api('GET', '/api/horarios?data=' + di).then(function (j) { cacheDia[di] = j; }, function () { cacheDia[di] = 'erro'; })
      .then(function () { if (sel.data === di) { renderHorarios(); renderResumo(); } });
  }
  function profLivre(dia, b, ini, fim) {
    var choca = function (x) { return x.ini < fim && ini < x.fim; };
    return !dia.ocupados.some(function (x) { return x.b === b && choca(x); }) &&
      !dia.bloqueios.some(function (x) { return (x.b === null || x.b === b) && choca(x); });
  }
  function livre(di, ini) {
    var dia = cacheDia[di], ex = expediente(di), fim = ini + duracao();
    if (!dia || typeof dia === 'string' || !ex || fim > ex[1]) return false;
    if (ini < ALMOCO[1] && ALMOCO[0] < fim) return false;
    var agora = new Date();
    if (di === iso(agora) && ini <= agora.getHours() * 60 + agora.getMinutes()) return false;
    var alvo = PROFS.filter(function (b) { return (sel.barbeiro === 'qualquer' || b.id === sel.barbeiro) && faz(b, sel.servico); });
    return alvo.some(function (b) { return profLivre(dia, b.id, ini, fim); });
  }

  // ---------- Estado ----------
  var sel = { servico: null, barbeiro: PROFS.length === 1 ? PROFS[0].id : 'qualquer', data: null, hora: null };
  if (PROFS.length === 1) {
    var passoProf = $('#chipsBarbeiro').closest('.passo');
    passoProf.hidden = true;
    document.querySelectorAll('#formAgenda .passo:not([hidden]) h3 span').forEach(function (sp, i) { sp.textContent = i + 1; });
  }

  function botao(cls, html, pressed, onClick, disabled) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.innerHTML = html;
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    if (disabled) b.disabled = true;
    b.addEventListener('click', onClick);
    return b;
  }

  function renderServicos() {
    if (!$('#listaServicos').children.length) $('#listaServicos').innerHTML = SERVICOS.map(function (s) {
      var ic = ICONES[s.id] || 'tesoura';
      return '<div class="servico reveal"><div class="foto" style="background-image:url(\'' + foto(s.id) + '\')"></div>' +
        '<div class="ic-serv"><svg><use href="#i-' + ic + '"/></svg></div><h3>' + s.nome + '</h3>' +
        (s.desc ? '<p class="desc">' + s.desc + '</p>' : '') +
        '<div class="rodape-serv"><span class="preco">' + preco(s) + '</span><span class="tempo"><svg><use href="#i-relogio"/></svg>' + s.min + ' min</span></div></div>';
    }).join('');
    if (io) observar();
    var c = $('#chipsServico'); c.innerHTML = '';
    SERVICOS.forEach(function (s) {
      c.appendChild(botao('chip', s.nome + '<small>' + preco(s) + '</small>', sel.servico === s.id, function () {
        sel.servico = s.id;
        var atual = BARBEIROS.find(function (b) { return b.id === sel.barbeiro; });
        if (atual && !faz(atual, s.id)) sel.barbeiro = PROFS.length === 1 ? PROFS[0].id : 'qualquer';
        sel.hora = null; render();
      }));
    });
  }
  function renderBarbeiros() {
    var c = $('#chipsBarbeiro'); c.innerHTML = '';
    BARBEIROS.forEach(function (b) {
      c.appendChild(botao('chip', b.nome + '<small>' + (b.desc || '') + '</small>', sel.barbeiro === b.id, function () { sel.barbeiro = b.id; sel.hora = null; render(); }, !faz(b, sel.servico)));
    });
  }
  function botaoDia(d, ativo, onClick) {
    return botao('dia', '<small>' + DIAS_SEMANA[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + String(d.getMonth() + 1).padStart(2, '0') + '</small>',
      ativo, onClick, !expediente(iso(d)));
  }
  function renderDias() {
    var c = $('#dias'); c.innerHTML = '';
    proximosDias(14).forEach(function (d) {
      var di = iso(d);
      c.appendChild(botaoDia(d, sel.data === di, function () { sel.data = di; sel.hora = null; buscarDia(di, true); render(); }));
    });
  }
  function renderHorarios() {
    var c = $('#horarios');
    if (!sel.data) { c.innerHTML = '<p class="dica">Escolha um dia para ver os horários livres.</p>'; return; }
    var dia = cacheDia[sel.data];
    if (!dia || dia === 'carregando') { c.innerHTML = '<p class="dica">Carregando horários…</p>'; return; }
    if (dia === 'erro') { c.innerHTML = '<p class="dica">Não foi possível carregar a agenda. Verifique a internet e toque no dia de novo.</p>'; return; }
    c.innerHTML = '';
    var ex = expediente(sel.data), algum = false;
    for (var m = ex[0]; m + PASSO <= ex[1]; m += PASSO) {
      if (m >= ALMOCO[0] && m < ALMOCO[1]) continue;
      (function (h, ok) {
        if (ok) algum = true;
        c.appendChild(botao('hora', h, sel.hora === h, function () { sel.hora = h; render(); }, !ok));
      })(hhmm(m), livre(sel.data, m));
    }
    if (!algum) c.innerHTML = '<p class="dica">Sem horários livres neste dia' + (sel.servico ? ' para este serviço' : '') + '. Tente outro.</p>';
  }
  function fmtData(di) {
    var d = new Date(di + 'T00:00:00');
    return DIAS_SEMANA[d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function renderResumo() {
    var s = SERVICOS.find(function (x) { return x.id === sel.servico; });
    var b = BARBEIROS.find(function (x) { return x.id === sel.barbeiro; });
    if (!s || !sel.data || !sel.hora) { $('#resumo').textContent = 'Selecione serviço, profissional, dia e horário.'; return; }
    $('#resumo').innerHTML = '<strong>' + s.nome + '</strong> com ' + b.nome + ' — ' + fmtData(sel.data) + ' às <strong>' + sel.hora + '</strong> · ' + preco(s);
  }
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : t; return d.innerHTML; }
  var nomeServ = function (id) { var s = SERVICOS.find(function (x) { return x.id === id; }); return s ? s.nome : id; };
  var nomeProf = function (id) { var b = BARBEIROS.find(function (x) { return x.id === id; }); return b ? b.nome : id; };
  function renderMeus() {
    var agora = new Date();
    var futuros = meus.filter(function (a) { return new Date(a.data + 'T' + a.hora) > agora; })
      .sort(function (x, y) { return (x.data + x.hora).localeCompare(y.data + y.hora); });
    $('#listaMeus').innerHTML = futuros.length ? futuros.map(function (a) {
      return '<div class="item"><div><div class="quando">' + fmtData(a.data) + ' · ' + a.hora + '</div><div class="det">' +
        esc(nomeServ(a.servico)) + ' · ' + esc(nomeProf(a.barbeiro)) + '</div></div><button type="button" data-cancelar="' + a.id + '">Cancelar</button></div>';
    }).join('') : '<p class="vazio">Você ainda não tem horários marcados.</p>';
  }

  function render() { renderServicos(); renderBarbeiros(); renderDias(); renderHorarios(); renderResumo(); renderMeus(); }

  // ---------- Agendar ----------
  var enviando = false;
  $('#formAgenda').addEventListener('submit', function (e) {
    e.preventDefault();
    if (enviando) return;
    var nome = $('#cliNome').value.trim(), fone = $('#cliFone').value.replace(/\D/g, '');
    var erro = '';
    if (!sel.servico) erro = 'Escolha um serviço.';
    else if (!sel.data || !sel.hora) erro = 'Escolha dia e horário.';
    else if (nome.length < 2) erro = 'Informe seu nome.';
    else if (fone.length < 10) erro = 'Informe um WhatsApp válido com DDD.';
    $('#erro').textContent = erro;
    if (erro) return;

    var botaoEnviar = $('#formAgenda button[type=submit]');
    enviando = true; botaoEnviar.disabled = true; botaoEnviar.textContent = 'Confirmando…';
    var campoObs = $('#cliObs'), obs = campoObs ? campoObs.value.trim() : '';
    api('POST', '/api/agendamentos', { servico: sel.servico, barbeiro: sel.barbeiro, data: sel.data, hora: sel.hora, nome: nome, fone: fone, obs: obs })
      .then(function (r) {
        meus.push({ id: r.id, token: r.token, data: r.data, hora: r.hora, servico: sel.servico, barbeiro: r.barbeiro });
        salvar(meus);
        var txt = nomeServ(sel.servico) + ' com ' + nomeProf(r.barbeiro) + ' — ' + fmtData(r.data) + ' às ' + r.hora + '.';
        $('#modalTexto').textContent = txt;
        var s = SERVICOS.find(function (x) { return x.id === sel.servico; });
        var linhas = ['Olá! Agendei pelo site:', '', '*Serviço:* ' + s.nome + ' (' + preco(s) + ')', '*Profissional:* ' + nomeProf(r.barbeiro),
          '*Dia:* ' + fmtData(r.data) + ' às ' + r.hora, '*Nome:* ' + nome];
        if (obs) linhas.push('*Observação:* ' + obs);
        $('#modalWhats').href = whatsBase + '?text=' + encodeURIComponent(linhas.join('\n'));
        $('#modal').hidden = false;
        sel.hora = null;
      }, function (err) {
        $('#erro').textContent = err.message;
        if (err.status === 409) sel.hora = null;
      })
      .then(function () {
        enviando = false; botaoEnviar.disabled = false; botaoEnviar.textContent = 'Confirmar agendamento';
        if (sel.data) buscarDia(sel.data, true);
        render();
      });
  });
  $('#modalFechar').addEventListener('click', function () { $('#modal').hidden = true; location.hash = '#meus'; });
  $('#listaMeus').addEventListener('click', function (e) {
    var id = e.target.getAttribute('data-cancelar');
    if (!id) return;
    var a = meus.find(function (x) { return x.id === id; });
    e.target.disabled = true; e.target.textContent = 'Cancelando…';
    api('DELETE', '/api/agendamentos/' + id + '?token=' + encodeURIComponent(a.token)).then(null, function (err) {
      if (err.status !== 404) throw err;           // 404: já tinha sido cancelado pelo estabelecimento
    }).then(function () {
      meus = meus.filter(function (x) { return x.id !== id; }); salvar(meus);
      if (sel.data === a.data) buscarDia(a.data, true);
      render();
    }, function (err) { e.target.disabled = false; e.target.textContent = 'Cancelar'; alertaErro(err); });
  });
  function alertaErro(err) { $('#erro').textContent = err.message; }
  $('#cliFone').addEventListener('input', function (e) {
    var v = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 3) + ' ' + v.slice(3, 7) + '-' + v.slice(7);
    else if (v.length > 2) v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
    e.target.value = v;
  });

  // ---------- Painel do estabelecimento (com senha) ----------
  var PIN_KEY = 'painel-pin:' + info.slug;
  var pin = (function () { try { return sessionStorage.getItem(PIN_KEY) || ''; } catch (e) { return ''; } })();
  var painelData = iso(new Date());

  function painelEntrar(p) {
    return api('POST', '/api/painel/entrar', {}, p).then(function () {
      pin = p; try { sessionStorage.setItem(PIN_KEY, p); } catch (e) { /* ok */ }
      $('#painelLogin').hidden = true; $('#painelApp').hidden = false;
      renderPainel(); carregarFeed();
    });
  }
  function renderPainel() {
    var c = $('#painelDias'); c.innerHTML = '';
    proximosDias(14).forEach(function (d) {
      var di = iso(d);
      var b = botaoDia(d, painelData === di, function () { painelData = di; renderPainel(); });
      b.disabled = false; // no painel dá pra ver e bloquear qualquer dia
      c.appendChild(b);
    });
    $('#bloqData').textContent = fmtData(painelData);
    var lista = $('#painelLista');
    lista.innerHTML = '<p class="dica">Carregando…</p>';
    api('GET', '/api/painel/agenda?data=' + painelData, null, pin).then(function (j) {
      var itens = j.agendamentos.map(function (a) {
        return { ini: a.ini, html: '<div class="item"><div><div class="quando">' + hhmm(a.ini) + '–' + hhmm(a.fim) + ' · ' + esc(a.nome) + '</div><div class="det">' +
          esc(nomeServ(a.servico)) + ' · ' + esc(nomeProf(a.barbeiro)) + (a.obs ? ' · <em>' + esc(a.obs) + '</em>' : '') + ' · <a href="https://wa.me/55' + esc(a.fone.replace(/^55/, '')) + '" target="_blank" rel="noopener">WhatsApp</a></div></div>' +
          '<button type="button" data-tipo="agendamentos" data-id="' + a.id + '">Cancelar</button></div>' };
      }).concat(j.bloqueios.map(function (x) {
        var quando = x.ini === 0 && x.fim === 1440 ? 'Dia inteiro' : hhmm(x.ini) + '–' + hhmm(x.fim);
        return { ini: x.ini, html: '<div class="item bloqueio"><div><div class="quando">' + quando + ' · Bloqueado</div><div class="det">' +
          (x.barbeiro ? esc(nomeProf(x.barbeiro)) : 'Todos') + (x.motivo ? ' · ' + esc(x.motivo) : '') + '</div></div>' +
          '<button type="button" data-tipo="bloqueios" data-id="' + x.id + '">Liberar</button></div>' };
      })).sort(function (p, q) { return p.ini - q.ini; }).map(function (i) { return i.html; });
      lista.innerHTML = itens.length ? itens.join('') : '<p class="dica">Nenhum agendamento neste dia.</p>';
    }, painelErro);
  }
  function painelErro(err) {
    if (err.status === 401) { pin = ''; try { sessionStorage.removeItem(PIN_KEY); } catch (e) { /* ok */ } $('#painelApp').hidden = true; $('#painelLogin').hidden = false; }
    $('#pinErro').textContent = err.message;
  }
  function carregarFeed() {
    api('GET', '/api/painel/feed', null, pin).then(function (j) {
      $('#feedUrl').value = j.url;
      $('#feedApple').href = j.url.replace(/^https:/, 'webcal:');
      $('#feedGoogle').href = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(j.url.replace(/^https:/, 'webcal:'));
    }, painelErro);
  }
  // o painel fica num endereço próprio (/painel), fora da página inicial
  function mostrarPainel() {
    var on = location.pathname.replace(/\/+$/, '') === '/painel';
    $('#painel').hidden = !on;
    document.documentElement.classList.toggle('modo-painel', on);
    if (on) document.title = 'Painel — ' + info.nome;
    if (!on) return;
    var bs = $('#bloqProf');
    if (bs && !bs.options.length) {
      bs.innerHTML = '<option value="todos">Todos</option>' + PROFS.map(function (b) { return '<option value="' + b.id + '">' + esc(b.nome) + '</option>'; }).join('');
    }
    if (pin) painelEntrar(pin).then(null, painelErro);
  }
  $('#painelLogin').addEventListener('submit', function (e) {
    e.preventDefault();
    $('#pinErro').textContent = '';
    painelEntrar($('#pinCampo').value.trim()).then(null, painelErro);
  });
  $('#painelLista').addEventListener('click', function (e) {
    var t = e.target.getAttribute('data-tipo'), id = e.target.getAttribute('data-id');
    if (!t) return;
    e.target.disabled = true;
    api('DELETE', '/api/painel/' + t + '/' + id, null, pin).then(renderPainel, painelErro);
  });
  $('#formBloqueio').addEventListener('submit', function (e) {
    e.preventDefault();
    var diaTodo = $('#bloqDiaTodo').checked;
    var dados = { data: painelData, barbeiro: $('#bloqProf').value, motivo: $('#bloqMotivo').value };
    if (!diaTodo) { dados.inicio = $('#bloqIni').value; dados.fim = $('#bloqFim').value; }
    api('POST', '/api/painel/bloqueios', dados, pin).then(function () { $('#bloqMotivo').value = ''; renderPainel(); }, painelErro);
  });
  $('#bloqDiaTodo').addEventListener('change', function (e) { $('#bloqHoras').hidden = e.target.checked; });
  $('#feedCopiar').addEventListener('click', function () {
    var v = $('#feedUrl').value, b = $('#feedCopiar');
    var ok = function () { b.textContent = 'Copiado ✓'; setTimeout(function () { b.textContent = 'Copiar link'; }, 2000); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(ok);
    else { $('#feedUrl').select(); try { document.execCommand('copy'); ok(); } catch (er) { /* ok */ } }
  });
  $('#painelSair').addEventListener('click', function () {
    pin = ''; try { sessionStorage.removeItem(PIN_KEY); } catch (e) { /* ok */ }
    $('#painelApp').hidden = true; $('#painelLogin').hidden = false; $('#pinCampo').value = '';
  });

  render();
  observar();
  mostrarPainel();
})();
