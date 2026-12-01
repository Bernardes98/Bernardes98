(function () {
  'use strict';

  // ---------- Barbearia (personalizada via ?b=slug) ----------
  var params = new URLSearchParams(location.search);
  var slug = params.get('b') || '';
  var lista = window.BARBEARIAS || [];
  var info = window.SITE || lista.find(function (x) { return x.slug === slug; }) || {
    slug: 'demo', nome: 'Barbearia Modelo', cidade: 'Porto Alegre', bairro: 'Centro', endereco: '', whatsapp: ''
  };

  var SERVICOS = info.servicos || [
    { id: 'corte', nome: 'Corte', preco: 45, min: 30, desc: 'Corte na tesoura ou máquina, pensado para o formato do seu rosto.' },
    { id: 'barba', nome: 'Barba', preco: 35, min: 30, desc: 'Toalha quente, navalha e produtos que hidratam a pele.' },
    { id: 'combo', nome: 'Corte + Barba', preco: 70, min: 60, desc: 'O combo completo para sair renovado, com preço especial.' },
    { id: 'degrade', nome: 'Degradê na navalha', preco: 50, min: 40, desc: 'Transição suave e acabamento na navalha, do jeito que está na moda.' },
    { id: 'sobrancelha', nome: 'Sobrancelha', preco: 15, min: 15, desc: 'Limpeza e alinhamento na navalha para um olhar marcante.' },
    { id: 'pigmentacao', nome: 'Pigmentação', preco: 40, min: 30, desc: 'Preenche falhas no cabelo e na barba com aspecto natural.' }
  ];
  var BARBEIROS = info.barbeiros || [
    { id: 'qualquer', nome: 'Sem preferência', desc: 'primeiro livre' },
    { id: 'b1', nome: 'Barbeiro 1', desc: 'corte e degradê' },
    { id: 'b2', nome: 'Barbeiro 2', desc: 'barba e navalha' }
  ];
  var ICONES = { corte: 'tesoura', barba: 'navalha', combo: 'bigode', degrade: 'pente', sobrancelha: 'navalha', pigmentacao: 'tesoura' };
  // Fotos gratuitas do Unsplash (licença Unsplash) para cada serviço
  var FOTOS = { corte: '1622286342621-4bd786c2447c', barba: '1532710093739-9470acff878f', combo: '1596728325488-58c87691e9af', degrade: '1593702275687-f8b402bf1fb5', sobrancelha: '1599351431202-1e0f0137899a', pigmentacao: '1567894340315-735d7c361db0' };
  function foto(id) { return 'https://images.unsplash.com/photo-' + (FOTOS[id] || FOTOS.corte) + '?w=800&q=65&auto=format&fit=crop'; }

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

  // ---------- Armazenamento ----------
  function carregar() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function salvar(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) { /* modo privado */ }
  }
  var agendamentos = carregar();

  // ---------- Datas / horários ----------
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function proximosDias(n) {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 0; i < n; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  function horariosDoDia(d) {
    var dow = d.getDay();
    if (dow === 0) return [];
    var fim = dow === 6 ? 17 : 19, out = [];
    for (var h = 9; h < fim; h++) {
      if (h === 12) continue; // almoço
      out.push(String(h).padStart(2, '0') + ':00', String(h).padStart(2, '0') + ':30');
    }
    return out;
  }
  // ocupação simulada determinística, para a agenda parecer real
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  function ocupadoSimulado(dataIso, hora, barb) { return hash(info.slug + dataIso + hora + barb) % 100 < 28; }
  function ocupadoReal(dataIso, hora, barb) {
    return agendamentos.some(function (a) { return a.data === dataIso && a.hora === hora && (barb === 'qualquer' || a.barbeiro === barb); });
  }
  function livre(dataIso, hora, barb) {
    var agora = new Date();
    var dt = new Date(dataIso + 'T' + hora + ':00');
    if (dt <= agora) return false;
    if (barb === 'qualquer') {
      return BARBEIROS.slice(1).some(function (b) { return !ocupadoSimulado(dataIso, hora, b.id) && !ocupadoReal(dataIso, hora, b.id); });
    }
    return !ocupadoSimulado(dataIso, hora, barb) && !ocupadoReal(dataIso, hora, barb);
  }

  // ---------- Estado ----------
  var sel = { servico: null, barbeiro: 'qualquer', data: null, hora: null };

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
        '<div class="rodape-serv"><span class="preco">' + brl(s.preco) + '</span><span class="tempo"><svg><use href="#i-relogio"/></svg>' + s.min + ' min</span></div></div>';
    }).join('');
    if (io) observar();
    var c = $('#chipsServico'); c.innerHTML = '';
    SERVICOS.forEach(function (s) {
      c.appendChild(botao('chip', s.nome + '<small>' + brl(s.preco) + '</small>', sel.servico === s.id, function () { sel.servico = s.id; render(); }));
    });
  }
  function renderBarbeiros() {
    var c = $('#chipsBarbeiro'); c.innerHTML = '';
    BARBEIROS.forEach(function (b) {
      c.appendChild(botao('chip', b.nome + '<small>' + b.desc + '</small>', sel.barbeiro === b.id, function () { sel.barbeiro = b.id; sel.hora = null; render(); }));
    });
  }
  function renderDias() {
    var c = $('#dias'); c.innerHTML = '';
    proximosDias(14).forEach(function (d) {
      var di = iso(d), fechado = d.getDay() === 0;
      c.appendChild(botao('dia', '<small>' + DIAS_SEMANA[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + String(d.getMonth() + 1).padStart(2, '0') + '</small>',
        sel.data === di, function () { sel.data = di; sel.hora = null; render(); }, fechado));
    });
  }
  function renderHorarios() {
    var c = $('#horarios');
    if (!sel.data) { c.innerHTML = '<p class="dica">Escolha um dia para ver os horários livres.</p>'; return; }
    c.innerHTML = '';
    var hs = horariosDoDia(new Date(sel.data + 'T00:00:00')), algum = false;
    hs.forEach(function (h) {
      var ok = livre(sel.data, h, sel.barbeiro); if (ok) algum = true;
      c.appendChild(botao('hora', h, sel.hora === h, function () { sel.hora = h; render(); }, !ok));
    });
    if (!algum) c.innerHTML = '<p class="dica">Sem horários livres neste dia. Tente outro.</p>';
  }
  function fmtData(di) {
    var d = new Date(di + 'T00:00:00');
    return DIAS_SEMANA[d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function renderResumo() {
    var s = SERVICOS.find(function (x) { return x.id === sel.servico; });
    var b = BARBEIROS.find(function (x) { return x.id === sel.barbeiro; });
    if (!s || !sel.data || !sel.hora) { $('#resumo').textContent = 'Selecione serviço, profissional, dia e horário.'; return; }
    $('#resumo').innerHTML = '<strong>' + s.nome + '</strong> com ' + b.nome + ' — ' + fmtData(sel.data) + ' às <strong>' + sel.hora + '</strong> · ' + brl(s.preco);
  }
  function itemHTML(a, comCancelar) {
    var s = SERVICOS.find(function (x) { return x.id === a.servico; }) || { nome: a.servico, preco: 0 };
    var b = BARBEIROS.find(function (x) { return x.id === a.barbeiro; }) || { nome: '' };
    return '<div class="item"><div><div class="quando">' + fmtData(a.data) + ' · ' + a.hora + '</div><div class="det">' + s.nome + ' · ' + b.nome + ' · ' + esc(a.nome) + (a.exemplo ? ' (exemplo)' : '') + '</div></div>' +
      (comCancelar ? '<button type="button" data-cancelar="' + a.id + '">Cancelar</button>' : '<div class="det">' + brl(s.preco) + '</div>') + '</div>';
  }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function renderMeus() {
    var futuros = agendamentos.filter(function (a) { return new Date(a.data + 'T' + a.hora) > new Date(); })
      .sort(function (x, y) { return (x.data + x.hora).localeCompare(y.data + y.hora); });
    $('#listaMeus').innerHTML = futuros.length ? futuros.map(function (a) { return itemHTML(a, true); }).join('') : '<p class="vazio">Você ainda não tem horários marcados.</p>';
  }

  // ---------- Painel do barbeiro ----------
  var painelData = iso(new Date());
  var NOMES = ['João', 'Pedro', 'Lucas', 'Rafael', 'Bruno', 'Diego', 'Matheus', 'André', 'Gustavo', 'Thiago'];
  function renderPainel() {
    var c = $('#painelDias'); c.innerHTML = '';
    proximosDias(7).forEach(function (d) {
      var di = iso(d);
      c.appendChild(botao('dia', '<small>' + DIAS_SEMANA[d.getDay()] + '</small><b>' + d.getDate() + '</b>', painelData === di, function () { painelData = di; renderPainel(); }, d.getDay() === 0));
    });
    var itens = agendamentos.filter(function (a) { return a.data === painelData; });
    horariosDoDia(new Date(painelData + 'T00:00:00')).forEach(function (h) {
      BARBEIROS.slice(1).forEach(function (b) {
        if (ocupadoSimulado(painelData, h, b.id)) {
          var n = hash(painelData + h + b.id);
          itens.push({ data: painelData, hora: h, barbeiro: b.id, servico: SERVICOS[n % SERVICOS.length].id, nome: NOMES[n % NOMES.length], exemplo: true });
        }
      });
    });
    itens.sort(function (x, y) { return x.hora.localeCompare(y.hora); });
    $('#painelLista').innerHTML = itens.length ? itens.map(function (a) { return itemHTML(a, false); }).join('') : '<p class="dica">Nenhum agendamento neste dia.</p>';
  }
  function mostrarPainel() {
    var on = location.hash === '#painel';
    $('#painel').hidden = !on;
    if (on) renderPainel();
  }

  function render() { renderServicos(); renderBarbeiros(); renderDias(); renderHorarios(); renderResumo(); renderMeus(); }

  // ---------- Eventos ----------
  $('#formAgenda').addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = $('#cliNome').value.trim(), fone = $('#cliFone').value.replace(/\D/g, '');
    var erro = '';
    if (!sel.servico) erro = 'Escolha um serviço.';
    else if (!sel.data || !sel.hora) erro = 'Escolha dia e horário.';
    else if (nome.length < 2) erro = 'Informe seu nome.';
    else if (fone.length < 10) erro = 'Informe um WhatsApp válido com DDD.';
    $('#erro').textContent = erro;
    if (erro) return;

    var barb = sel.barbeiro;
    if (barb === 'qualquer') {
      var livreB = BARBEIROS.slice(1).find(function (b) { return !ocupadoSimulado(sel.data, sel.hora, b.id) && !ocupadoReal(sel.data, sel.hora, b.id); });
      barb = livreB ? livreB.id : 'b1';
    }
    var a = { id: Date.now().toString(36), servico: sel.servico, barbeiro: barb, data: sel.data, hora: sel.hora, nome: nome, fone: fone };
    agendamentos.push(a); salvar(agendamentos);

    var s = SERVICOS.find(function (x) { return x.id === a.servico; });
    var b = BARBEIROS.find(function (x) { return x.id === a.barbeiro; });
    var txt = s.nome + ' com ' + b.nome + ' — ' + fmtData(a.data) + ' às ' + a.hora + '.';
    $('#modalTexto').textContent = txt;
    var msg = 'Olá! Agendei pelo site: ' + txt + ' Nome: ' + nome + '.';
    $('#modalWhats').href = whatsBase + '?text=' + encodeURIComponent(msg);
    $('#modal').hidden = false;

    sel.hora = null; render();
  });
  $('#modalFechar').addEventListener('click', function () { $('#modal').hidden = true; location.hash = '#meus'; });
  $('#listaMeus').addEventListener('click', function (e) {
    var id = e.target.getAttribute('data-cancelar');
    if (!id) return;
    agendamentos = agendamentos.filter(function (a) { return a.id !== id; });
    salvar(agendamentos); render();
  });
  $('#cliFone').addEventListener('input', function (e) {
    var v = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 3) + ' ' + v.slice(3, 7) + '-' + v.slice(7);
    else if (v.length > 2) v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
    e.target.value = v;
  });
  window.addEventListener('hashchange', mostrarPainel);

  render();
  observar();
  mostrarPainel();
})();
