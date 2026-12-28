/* ------------------------------------------------------------------
   app.js: liga os dados, as contas e as telas.
   1) desenhar() monta a tela atual e troca só o que mudou.
   2) Cada botão tem data-acao="nome"; o nome diz qual função de `acoes`
      roda. Campos usam data-muda ou data-digita, formulários data-envia.
   ------------------------------------------------------------------ */
{
  const pega = id => document.getElementById(id);
  const TITULO = document.title; // o nome do site, que está no index.html
  const tela = pega("tela"),
    caixa = pega("caixa"),
    miolo = pega("miolo"),
    faixa = pega("faixa"),
    avisos = pega("avisos"),
    mini = pega("mini");
  const TELAS = {
    hoje: telaHoje,
    materias: telaMaterias,
    sala: telaSala,
    semana: telaSemana,
    resumo: telaResumo,
    edital: telaEdital
  };

  // O que você está olhando agora. Não vai para o banco.
  let ui = {
    tela: "hoje",
    caixa: null,
    todasAtras: false,
    filtro: { sit: "", busca: "" },
    abertas: {},
    semana: { aba: "grade", mes: hoje().slice(0, 7), dia: null },
    resumo: { semana: null, todas: false },
    sala: { alvo: 60 }
  };
  let ctx = null;

  /* ---------- Desenho ---------- */

  function contexto() {
    const dados = Banco.dados(),
      c = dados.cron;
    return {
      dados,
      ui,
      ap: apurar(dados),
      topicos: Object.fromEntries(listaTopicos(dados, true).map(t => [t.id, t])),
      vivo:
        c.ativo && c.data === hoje()
          ? { mat: c.mat, top: c.top, seg: lerCronometro(c).estudo }
          : null
    };
  }

  let pedido = false;
  function pedirDesenho() {
    if (pedido) return;
    pedido = true;
    Promise.resolve().then(() => {
      pedido = false;
      desenhar();
    });
  }

  function desenhar() {
    ctx = contexto();
    trocar(faixa, textoFaixa(Banco.situacao.erro));
    faixa.hidden = !faixa.firstChild;
    if (tela.className !== "tela-" + ui.tela) {
      tela.textContent = "";
      tela.className = "tela-" + ui.tela;
    }
    trocar(tela, TELAS[ui.tela](ctx));
    for (const a of document.querySelectorAll("#menu a"))
      a.toggleAttribute("aria-current", a.hash === "#" + ui.tela);
    for (const a of document.querySelectorAll("#menu a[aria-current]"))
      a.setAttribute("aria-current", "page");
    const html = ui.caixa ? CAIXAS[ui.caixa.tipo](ctx, ui.caixa) : "";
    if (!html) ui.caixa = null;
    miolo.className = html ? "caixa-" + ui.caixa.tipo : "";
    const quem = html ? identidade(ui.caixa) : "";
    if (miolo.dataset.quem !== quem) {
      miolo.textContent = "";
      miolo.dataset.quem = quem;
      caixa.scrollTop = 0;
    }
    trocar(miolo, html);
    if (html && !caixa.open) {
      caixa.showModal();
      miolo.focus({ preventScroll: true });
    }
    if (!html && caixa.open) caixa.close();
    // O aviso precisa estar dentro da caixa aberta, ou ficaria atrás dela
    const lar = caixa.open ? caixa : document.body;
    if (avisos.parentNode !== lar) lar.append(avisos);
    desenharMini();
  }

  // Numa sessão lançada à mão o tópico pode mudar sem a caixa ser outra
  const identidade = x =>
    [
      x.tipo,
      x.id,
      x.data,
      x.dia,
      x.i,
      x.tipo === "topico" || x.tipo === "editarTopico" ? x.top : ""
    ].join();

  function textoFaixa(erro) {
    if (erro === "cheio")
      return "O espaço que o navegador dá para o site acabou. Baixe uma cópia na tela Edital para não perder nada.";
    if (erro === "bloqueado")
      return "Este navegador não está deixando o site salvar. O que você fizer agora some quando a página fechar.";
    return "";
  }

  // Compara o HTML novo com o que está na página e muda só as diferenças.
  // Assim o texto que você digita e a posição da tela não se perdem.
  function trocar(alvo, html) {
    const novo = document.createElement("div");
    novo.innerHTML = html;
    casarFilhos(alvo, novo);
  }
  const chave = n => (n.nodeType === 1 ? n.dataset.k : undefined);
  function casarFilhos(velho, novo) {
    const comChave = new Map();
    for (const f of velho.children) if (chave(f)) comChave.set(chave(f), f);
    let aqui = velho.firstChild;
    for (const n of [...novo.childNodes]) {
      const k = chave(n);
      let igual = null;
      if (k && comChave.get(k)?.nodeName === n.nodeName) {
        igual = comChave.get(k);
        comChave.delete(k);
      } else if (!k && aqui && aqui.nodeName === n.nodeName && !chave(aqui)) igual = aqui;
      if (!igual) {
        velho.insertBefore(n, aqui);
        continue;
      }
      if (igual === aqui) aqui = aqui.nextSibling;
      else velho.insertBefore(igual, aqui);
      casar(igual, n);
    }
    while (aqui) {
      const prox = aqui.nextSibling;
      aqui.remove();
      aqui = prox;
    }
  }
  function casar(velho, novo) {
    if (velho.nodeType !== 1) {
      if (velho.nodeValue !== novo.nodeValue) velho.nodeValue = novo.nodeValue;
      return;
    }
    const campo = /^(INPUT|TEXTAREA|SELECT)$/.test(velho.nodeName),
      solto =
        campo &&
        ((velho === document.activeElement &&
          velho.nodeName !== "SELECT" &&
          !/^(radio|checkbox)$/.test(velho.type)) ||
          novo.hasAttribute("data-solto"));
    const valorAntes = campo ? velho.value : null,
      valorNovo = campo ? novo.value : null; // lidos antes: as opções vão mudar de lugar
    for (const { name } of [...velho.attributes])
      if (!novo.hasAttribute(name)) velho.removeAttribute(name);
    for (const { name, value } of novo.attributes)
      if (velho.getAttribute(name) !== value && !(solto && name === "value"))
        velho.setAttribute(name, value);
    if (velho.nodeName === "TEXTAREA") {
      if (!solto && velho.value !== novo.value) velho.value = novo.value;
      return;
    }
    casarFilhos(velho, novo);
    if (velho.nodeName === "SELECT") {
      velho.value = solto ? valorAntes : valorNovo;
      if (velho.selectedIndex < 0) velho.selectedIndex = 0;
    } else if (velho.nodeName === "INPUT" && !solto) {
      if (/^(radio|checkbox)$/.test(velho.type)) velho.checked = novo.hasAttribute("checked");
      else if (velho.value !== novo.value) velho.value = novo.value;
    }
  }

  /* ---------- Avisos rápidos, com "Desfazer" ---------- */

  let fimAviso = 0,
    desfazerAtual = null;
  function avisar(texto, desfazer = null) {
    clearTimeout(fimAviso);
    desfazerAtual = desfazer;
    avisos.innerHTML = `<p>${esc(texto)}${desfazer ? botao("desfazer", "Desfazer", "", "leve") : ""}</p>`;
    fimAviso = setTimeout(
      () => {
        avisos.textContent = "";
        desfazerAtual = null;
      },
      desfazer ? 9000 : 6000
    );
  }

  /* ---------- Gravar ---------- */

  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const agoraDados = () => Banco.dados();

  // No primeiro estudo, guarda o dia de início e a grade que valia. É desse
  // dia em diante que uma sessão não feita passa a contar como atrasada.
  function garantirInicio() {
    const d = agoraDados();
    if (!d.config.inicio) Banco.gravar("config", { inicio: hoje() });
    if (!d.grade.versoes) Banco.gravar("grade", { versoes: { [hoje()]: GRADE_INICIAL } });
  }
  const salvar = Banco.gravar;

  let notasPendentes = null,
    fimNotas = 0;
  function guardarNotas() {
    clearTimeout(fimNotas);
    if (notasPendentes) {
      const { top, texto } = notasPendentes;
      notasPendentes = null;
      salvar("topicos/" + top, { notas: texto });
    }
  }

  function gravarSessao(data, id, sessao) {
    if (sessao) garantirInicio();
    salvar("dias/" + data, { sessoes: { [id]: sessao } });
  }

  function mudarGrade(mexer, texto) {
    const antes = gradeEm(agoraDados(), hoje()),
      nova = structuredClone(antes);
    mexer(nova);
    for (const d of ORDEM_SEMANA) {
      const l = (nova["d" + d] ??= []);
      if (l.length && l.every(b => b.hora)) l.sort((a, b) => a.hora.localeCompare(b.hora));
    }
    Banco.gravar("grade", { versoes: { [hoje()]: nova } });
    avisar(texto, () => Banco.gravar("grade", { versoes: { [hoje()]: antes } }));
  }

  function moverBloco({ data, id, min }, para) {
    const d = agoraDados(),
      b = blocoOriginal(d, data, id),
      antes = d.dias[data]?.ajustes?.[id] ?? {},
      novo = novoId();
    salvar("dias/" + data, { ajustes: { [id]: { para, min: (antes.min || 0) + Number(min) } } });
    salvar("dias/" + para, { extras: { [novo]: { mat: b.mat, min: Number(min), de: data } } });
    ui.caixa = null;
    avisar(`${nomeMateria(b.mat)} remarcada para ${dataRelativa(para)}.`, () => {
      Banco.gravar("dias/" + data, {
        ajustes: { [id]: { para: antes.para ?? null, min: antes.min ?? null } }
      });
      Banco.gravar("dias/" + para, { extras: { [novo]: null } });
    });
  }

  /* ---------- Cronômetro ---------- */

  let audio = null;
  function prepararSom() {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
    } catch {
      audio = null;
    }
  }
  function tocar() {
    if (!audio || !ajuste(ctx.dados, "som")) return;
    try {
      [0, 0.28, 0.56].forEach((quando, i) => {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime + quando;
        o.frequency.value = [660, 660, 880][i];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.26);
      });
    } catch {
      /* sem som neste aparelho */
    }
    try {
      navigator.vibrate?.([200, 100, 200]);
    } catch {
      /* idem */
    }
  }

  function iniciarCronometro({ mat, top = null, ativ, modo, alvo = 0 }) {
    prepararSom();
    ui.caixa = null;
    const d = agoraDados();
    if (d.cron.ativo) {
      irPara("sala");
      return avisar("Já há um cronômetro ligado. Encerre esse antes de começar outro.");
    }
    const agora = Date.now();
    garantirInicio();
    salvar("cron", {
      ativo: true,
      rodando: true,
      desde: agora,
      acumulado: 0,
      comecou: agora,
      data: hoje(),
      mat,
      top: top || null,
      ativ,
      modo,
      alvo: Number(alvo) || 60,
      foco: ajuste(d, "foco"),
      pausa: ajuste(d, "pausa")
    });
    ui.sala = { alvo: ui.sala.alvo };
    irPara("sala");
  }
  const pausarCronometro = () => {
    const c = agoraDados().cron;
    if (c.rodando) Banco.gravar("cron", { rodando: false, acumulado: tempoCorrido(c) });
  };
  const retomarCronometro = () => {
    prepararSom();
    Banco.gravar("cron", { rodando: true, desde: Date.now() });
  };
  const desligarCronometro = () =>
    Banco.gravar("cron", { ativo: false, rodando: false, acumulado: 0 });

  function desenharMini() {
    const c = ctx.dados.cron,
      mostrar = c.ativo && ui.tela !== "sala";
    mini.hidden = !mostrar;
    if (mostrar) {
      const l = lerCronometro(c);
      trocar(
        mini,
        `${etiqueta(c.mat)}<span id="mini-tempo">${relogio(l.estudo)}</span><span class="mini-txt">${c.rodando ? (l.fase === "pausa" ? "em pausa" : "estudando") : "pausado"}</span>`
      );
    }
  }

  let marca = "",
    minuto = -1,
    diaDesenhado = hoje();
  function tique() {
    if (!ctx) return;
    if (hoje() !== diaDesenhado) {
      diaDesenhado = hoje();
      pedirDesenho();
    }
    const c = ctx.dados.cron,
      titulo = TITULO;
    if (!c.ativo) {
      marca = "";
      if (document.title !== titulo) document.title = titulo;
      return;
    }
    const l = lerCronometro(c),
      agora = [c.comecou, l.fase, l.volta, l.passou].join();
    const t = pega("tempo"),
      texto = relogio(l.mostra);
    if (t && t.dataset.v !== texto) {
      t.dataset.v = texto;
      trocar(t, digitos(texto));
    }
    const est = pega("estado"),
      tot = pega("total-estudo"),
      mt = pega("mini-tempo");
    if (est) est.textContent = textoCronometro(c, l);
    if (tot) tot.textContent = duracaoViva(l.estudo);
    if (mt) mt.textContent = relogio(l.estudo);
    document.title = (c.rodando ? "" : "Pausado, ") + relogio(l.mostra) + " " + sigla(c.mat);
    if (marca && marca !== agora && marca.split(",")[0] === String(c.comecou)) {
      if (c.rodando) tocar();
      pedirDesenho();
    }
    marca = agora;
    const m = Math.floor(l.estudo / 60);
    if (m !== minuto) {
      minuto = m;
      if (ui.tela !== "materias") pedirDesenho();
    }
  }

  /* ---------- Navegação ---------- */

  function irPara(nome) {
    if (!TELAS[nome]) nome = "hoje";
    if (location.hash !== "#" + nome)
      location.hash = nome; // dispara "hashchange"
    else {
      ui.tela = nome;
      pedirDesenho();
      scrollTo(0, 0);
    } // já está na tela: volta ao topo dela
  }
  addEventListener("hashchange", () => {
    guardarNotas();
    ui.tela = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : "hoje";
    ui.caixa = null;
    desenhar();
    scrollTo(0, 0);
    tela.focus({ preventScroll: true });
  });

  /* ---------- Botões ---------- */

  const blocoDoDia = (data, id) =>
    comSugestoes(
      ctx.dados,
      estadoDoDia(ctx.dados, data, ctx.ap, data === hoje() ? ctx.vivo : null),
      ctx.ap
    ).blocos.find(b => b.id === id);
  const abrir = (tipo, resto = {}) => {
    ui.caixa = { tipo, ...resto };
    avisos.textContent = "";
    desfazerAtual = null;
    pedirDesenho();
  };
  const sugerido = mat =>
    ehMateria(mat) ? filaDaMateria(ctx.dados, mat, hoje(), ctx.ap)[0] : undefined;

  const acoes = {
    ir: ({ tela: t }) => irPara(t),
    desfazer: () => {
      const f = desfazerAtual;
      avisos.textContent = "";
      desfazerAtual = null;
      f?.();
    },
    fecharCaixa: () => {
      if (ui.caixa?.tipo === "fim" && ui.caixa.rodava) retomarCronometro();
      ui.caixa = null;
      pedirDesenho();
    },

    // Plano do dia
    comecarBloco({ data, id }) {
      const b = blocoDoDia(data, id);
      if (!b) return;
      const falta = Math.max(5, Math.round(b.min - b.feito));
      if (b.mat === "LI") {
        ui.caixa = null;
        ui.sala = { alvo: falta };
        return irPara("sala");
      }
      iniciarCronometro({
        mat: b.mat,
        top: b.sugestao?.t.id,
        ativ: atividadeDe(b),
        modo: ajuste(ctx.dados, "modo"),
        alvo: falta
      });
    },
    abrirBloco: ({ data, id }) => abrir("bloco", { data, id }),
    tirarBloco({ data, id }) {
      salvar("dias/" + data, { ajustes: { [id]: { tira: true } } });
      ui.caixa = null;
      avisar(`${nomeMateria(blocoOriginal(ctx.dados, data, id).mat)} saiu do dia.`, () =>
        Banco.gravar("dias/" + data, { ajustes: { [id]: { tira: null } } })
      );
    },
    remarcar: ({ data, id, min }) => abrir("mudar", { data, id, min: Number(min) }),
    mudarPara: ({ para }) => moverBloco(ui.caixa, para),
    descartar({ data, id }) {
      salvar("dias/" + data, { ajustes: { [id]: { descarta: true } } });
      avisar("Sessão descartada.", () =>
        Banco.gravar("dias/" + data, { ajustes: { [id]: { descarta: null } } })
      );
    },
    descartarTudo() {
      const dias = {};
      for (const b of pendencias(ctx.dados, ctx.ap))
        (dias[b.data] ??= {})[b.id] = { descarta: true };
      for (const [data, ajustes] of Object.entries(dias)) salvar("dias/" + data, { ajustes });
      avisar("Sessões atrasadas descartadas.", () => {
        for (const [data, a] of Object.entries(dias))
          Banco.gravar("dias/" + data, {
            ajustes: Object.fromEntries(Object.keys(a).map(k => [k, { descarta: null }]))
          });
      });
    },
    verAtras: () => {
      ui.todasAtras = true;
      pedirDesenho();
    },
    folga({ data }) {
      const tinha = !!ctx.dados.dias[data]?.folga;
      salvar("dias/" + data, { folga: tinha ? null : true });
      avisar(tinha ? "Folga retirada." : `Folga marcada para ${dataRelativa(data)}.`, () =>
        Banco.gravar("dias/" + data, { folga: tinha ? true : null })
      );
    },

    // Revisões e etapas
    revisar({ top }) {
      const t = ctx.topicos[top];
      iniciarCronometro({ mat: t.m, top, ativ: "revisao", modo: "livre" });
    },
    adiar({ top, etapa }) {
      const t = ctx.topicos[top],
        campo = etapa === "rev1" ? "adia1" : "adia2",
        antes = t[campo] ?? null,
        r = revisaoMarcada(t, ctx.dados);
      const nova = somaDias(r.data > hoje() ? r.data : hoje(), 1);
      salvar("topicos/" + top, { [campo]: nova });
      avisar(`Revisão adiada para ${dataRelativa(nova)}.`, () =>
        Banco.gravar("topicos/" + top, { [campo]: antes })
      );
    },
    verVencidas: () => {
      ui.filtro = { sit: "vencida", busca: "" };
      irPara("materias");
    },
    etapa({ top, etapa }) {
      const t = ctx.topicos[top],
        antes = { [etapa]: t[etapa] ?? null, adia1: t.adia1 ?? null, adia2: t.adia2 ?? null };
      const p = { [etapa]: t[etapa] ? null : hoje() };
      if (etapa === "teoria") {
        p.adia1 = null;
        p.adia2 = null;
      } else if (etapa === "rev1") p.adia2 = null;
      salvar("topicos/" + top, p);
      const depois = { ...t, ...p },
        r = revisaoMarcada(depois, ctx.dados),
        nome = ETAPAS.find(e => e.id === etapa).nome;
      avisar(
        !p[etapa]
          ? `${nome} desmarcada.`
          : concluido(depois)
            ? "Tópico concluído, com as quatro etapas prontas."
            : r && (etapa === "teoria" || etapa === "rev1")
              ? `${nome} feita. ${r.etapa === "rev1" ? "Revisão 1" : "Revisão 2"} marcada para ${dataCurta(r.data)}.`
              : `${nome} ${etapa === "questoes" ? "feitas" : "feita"}.`,
        () => Banco.gravar("topicos/" + top, antes)
      );
    },

    // Matérias e tópicos
    abrirMateria({ mat }) {
      ui.abertas[mat] = !ui.abertas[mat];
      pedirDesenho();
    },
    limparFiltro: () => {
      ui.filtro = { sit: "", busca: "" };
      pega("busca").value = "";
      pedirDesenho();
    },
    abrirTopico: ({ top }) => abrir("topico", { top }),
    estudarTopico({ top }) {
      const t = ctx.topicos[top],
        x = filaDaMateria(ctx.dados, t.m, hoje(), ctx.ap).find(f => f.t.id === top);
      iniciarCronometro({
        mat: t.m,
        top,
        ativ: x?.ativ ?? (t.teoria ? "questoes" : "teoria"),
        modo: "livre"
      });
    },
    novoTopico: () => abrir("editarTopico", { mat: "PT" }),
    editarTopico: ({ top }) => abrir("editarTopico", { top }),
    arquivar({ top }) {
      const era = !!ctx.topicos[top].arquivado;
      salvar("topicos/" + top, { arquivado: era ? null : true });
      ui.caixa = null;
      avisar(
        era ? "Tópico de volta à lista." : "Tópico arquivado. Ele não conta mais no resumo.",
        () => Banco.gravar("topicos/" + top, { arquivado: era ? true : null })
      );
    },
    tirarLink({ top, i }) {
      const antes = ctx.topicos[top].links ?? [];
      salvar("topicos/" + top, { links: antes.filter((_, n) => n !== Number(i)) });
      avisar("Link retirado.", () => Banco.gravar("topicos/" + top, { links: antes }));
    },

    // Cronômetro
    pausar: pausarCronometro,
    retomar: retomarCronometro,
    encerrar() {
      const c = agoraDados().cron,
        l = lerCronometro(c),
        rodava = !!c.rodando;
      pausarCronometro();
      abrir("fim", { seg: Math.round(l.estudo), rodava, esqueceu: talvezEsqueceu(c, l.estudo) });
    },
    voltarEstudo: () => acoes.fecharCaixa(),
    pedirDescarte: () => {
      ui.caixa.certeza = true;
      pedirDesenho();
    },
    descartarCron() {
      const antes = agoraDados().cron;
      desligarCronometro();
      irPara("sala");
      ui.caixa = null;
      avisar("Cronômetro descartado.", () =>
        Banco.gravar("cron", { ...antes, ativo: true, rodando: false })
      );
    },
    pularPausa() {
      const c = agoraDados().cron,
        l = lerCronometro(c);
      if (l.fase === "pausa")
        Banco.gravar("cron", { acumulado: tempoCorrido(c) + l.falta, desde: Date.now() });
    },
    trocarCron() {
      const c = agoraDados().cron;
      abrir("trocar", { mat: c.mat, top: c.top ?? "", ativ: c.ativ });
    },

    // Sessões lançadas à mão
    lancar({ data, top, mat, min }) {
      const t = ctx.topicos[top],
        m = t?.m ?? mat ?? "TI",
        x = ehMateria(m) ? filaDaMateria(ctx.dados, m, hoje(), ctx.ap) : [],
        escolhido = top || x[0]?.t.id || "";
      abrir("sessao", {
        data,
        mat: m,
        top: escolhido,
        ativ: x.find(f => f.t.id === escolhido)?.ativ ?? "teoria",
        seg: (Number(min) || 60) * 60
      });
    },
    editarSessao({ id, data }) {
      const s = ctx.dados.dias[data].sessoes[id];
      abrir("sessao", {
        id,
        data,
        de: data,
        mat: s.mat,
        top: s.top ?? "",
        ativ: s.ativ,
        seg: s.seg,
        q: s.q,
        c: s.c
      });
    },
    apagarSessao() {
      const { id, de } = ui.caixa,
        antes = ctx.dados.dias[de].sessoes[id];
      gravarSessao(de, id, null);
      ui.caixa = null;
      avisar("Sessão apagada.", () => gravarSessao(de, id, antes));
    },
    todasSessoes: () => {
      ui.resumo.todas = true;
      pedirDesenho();
    },

    // Grade e calendário
    aba: ({ aba }) => {
      ui.semana.aba = aba;
      pedirDesenho();
    },
    editarGrade: ({ dia, i }) => abrir("grade", { dia: Number(dia), i: Number(i) }),
    novaGrade: ({ dia }) => abrir("grade", { dia: Number(dia), i: null }),
    apagarGrade() {
      const { dia, i } = ui.caixa;
      ui.caixa = null;
      mudarGrade(g => g["d" + dia].splice(i, 1), "Sessão tirada da grade.");
    },
    copiarDia: () => abrir("copiar"),
    horarios: () => abrir("horarios"),
    semHorarios() {
      ui.caixa = null;
      mudarGrade(g => {
        for (const d of ORDEM_SEMANA) for (const b of g["d" + d] ?? []) delete b.hora;
      }, "Horários retirados da grade.");
    },
    gradeInicial: () =>
      mudarGrade(g => {
        for (const d of ORDEM_SEMANA) g["d" + d] = structuredClone(GRADE_INICIAL["d" + d]);
      }, "Grade inicial de volta."),
    mes({ n }) {
      const [a, m] = ui.semana.mes.split("-").map(Number);
      ui.semana.mes = textoData(new Date(a, m - 1 + Number(n), 1, 12)).slice(0, 7);
      pedirDesenho();
    },
    verDia({ data }) {
      ui.semana.dia = data;
      ui.semana.mes = data.slice(0, 7);
      pedirDesenho();
    },
    novoExtra: ({ data }) => abrir("extra", { data }),
    semanaResumo({ n }) {
      ui.resumo.semana = somaDias(ui.resumo.semana ?? segundaDe(hoje()), Number(n));
      pedirDesenho();
    },

    // Seus dados
    baixarCopia() {
      baixar(`sala-de-estudos-copia-${hoje()}.json`, Banco.copia(), "application/json");
      avisar("Cópia baixada. Guarde o arquivo num lugar seguro.");
    },
    escolherCopia: () => pega("copia").click(),
    exportar() {
      baixar(
        `sala-de-estudos-${hoje()}.xlsx`,
        Planilha.gerar(ctx),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      avisar("Planilha pronta.");
    }
  };

  // Entrega um arquivo para o navegador baixar
  function baixar(nome, conteudo, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  /* ---------- Campos ---------- */

  const limitar = el => {
    const v = Number(el.value);
    return el.value === "" || Number.isNaN(v)
      ? null
      : Math.min(Number(el.max || Infinity), Math.max(Number(el.min || 0), v));
  };
  const muda = {
    async restaurar(_, el) {
      const arquivo = el.files[0],
        antes = Banco.dados();
      if (!arquivo) return;
      try {
        const feita = Banco.restaurar(await arquivo.text());
        // Desenha todas as telas em segredo: se alguma falhar, a cópia não serve
        for (const nome in TELAS) TELAS[nome](contexto());
        avisar(`Cópia de ${dataCurta(feita)} juntada ao que já estava aqui.`, () =>
          Banco.usar(antes)
        );
      } catch {
        Banco.usar(antes);
        avisar("Este arquivo não é uma cópia da sala de estudos, ou está incompleto.");
      }
    },
    situacao: (_, el) => {
      ui.filtro.sit = el.value;
      pedirDesenho();
    },
    salaMat: (_, el) => {
      ui.sala = { ...ui.sala, mat: el.value, top: undefined, ativ: undefined };
      pedirDesenho();
    },
    salaTop: (_, el) => {
      ui.sala = {
        ...ui.sala,
        mat: ui.sala.mat || el.form.elements.mat.value,
        top: el.value,
        ativ: undefined
      };
      pedirDesenho();
    },
    salaAtiv: (_, el) => {
      ui.sala.ativ = el.value;
      pedirDesenho();
    },
    salaModo: (_, el) => salvar("config", { modo: el.value }),
    salaAlvo: (_, el) => {
      ui.sala.alvo = limitar(el) ?? ui.sala.alvo;
      pedirDesenho();
    },
    config({ campo }, el) {
      const v =
        el.type === "checkbox" ? el.checked : el.type === "date" ? el.value || null : limitar(el);
      if (v === null && el.type !== "date") return pedirDesenho();
      salvar("config", { [campo]: v });
      avisar("Ajuste salvo.");
    },
    peso({ mat, campo }, el) {
      const v = limitar(el);
      if (v !== null) {
        salvar("config", { pesos: { [mat]: { [campo]: v } } });
        avisar("Peso atualizado.");
      } else pedirDesenho();
    },
    corte(_, el) {
      const v = limitar(el);
      if (v !== null) {
        salvar("config", { corte: v / 100 });
        avisar("Nota de corte atualizada.");
      } else pedirDesenho();
    },
    caixaMat(_, el) {
      ui.caixa.mat = el.value;
      if (ui.caixa.tipo !== "editarTopico") {
        const x = sugerido(el.value);
        ui.caixa.top = x?.t.id ?? "";
        ui.caixa.ativ = x?.ativ ?? ui.caixa.ativ;
      }
      pedirDesenho();
    },
    caixaTop: (_, el) => {
      ui.caixa.top = el.value;
      pedirDesenho();
    },
    caixaAtiv: (_, el) => {
      ui.caixa.ativ = el.value;
      pedirDesenho();
    },
    dataEtapa({ top, etapa }, el) {
      if (el.value && el.value <= hoje())
        salvar("topicos/" + top, {
          [etapa]: el.value,
          ...(etapa === "teoria" ? { adia1: null, adia2: null } : {})
        });
      else pedirDesenho();
    },
    escolhaBloco({ data, id }, el) {
      salvar("dias/" + data, { escolhas: { [id]: el.value || null } });
    }
  };
  const digita = {
    busca: (_, el) => {
      ui.filtro.busca = el.value;
      pedirDesenho();
    },
    notas({ top }, el) {
      if (notasPendentes && notasPendentes.top !== top) guardarNotas();
      notasPendentes = { top, texto: el.value };
      clearTimeout(fimNotas);
      fimNotas = setTimeout(guardarNotas, 900);
    }
  };

  /* ---------- Formulários ---------- */

  const falhar = texto => {
    ui.caixa.erro = texto;
    pedirDesenho();
  };
  function lerSessao(f, segAntes) {
    const min = Number(f.get("h") || 0) * 60 + Number(f.get("m") || 0),
      q = Number(f.get("q") || 0),
      c = Number(f.get("c") || 0);
    if (c > q) return { erro: "Os acertos não podem passar das questões feitas." };
    if (!min && !q) return { erro: "Informe o tempo estudado ou as questões feitas." };
    return { seg: min === Math.round(segAntes / 60) ? segAntes : min * 60, q, c };
  }
  const atividadeCerta = (mat, ativ) =>
    mat === "RE" ? "redacao" : mat === "SI" ? "simulado" : ativ;
  function marcarEtapas(f, top, data) {
    const feitas = f.getAll("etapa");
    if (!top || !feitas.length) return null;
    salvar("topicos/" + top, Object.fromEntries(feitas.map(e => [e, data])));
    return Object.fromEntries(feitas.map(e => [e, null]));
  }

  const envia = {
    comecar(_, f) {
      const mat = f.get("mat"),
        modo = f.get("modo");
      iniciarCronometro({
        mat,
        top: f.get("top"),
        ativ: atividadeCerta(mat, f.get("ativ") ?? "teoria"),
        modo,
        alvo: f.get("alvo")
      });
    },
    fim(_, f) {
      const c = agoraDados().cron,
        s = lerSessao(f, ui.caixa.seg);
      if (s.erro) return falhar(s.erro);
      const id = novoId(),
        data = c.data;
      gravarSessao(data, id, {
        inicio: c.comecou,
        seg: s.seg,
        mat: c.mat,
        top: c.top,
        ativ: c.ativ,
        q: s.q,
        c: s.c
      });
      const voltar = marcarEtapas(f, c.top, data);
      desligarCronometro();
      ui.caixa = null;
      irPara("hoje");
      avisar(
        `Sessão salva: ${s.seg ? duracao(Math.max(1, s.seg / 60)) + " de " : ""}${nomeMateria(c.mat)}.`,
        () => {
          gravarSessao(data, id, null);
          if (voltar) Banco.gravar("topicos/" + c.top, voltar);
          Banco.gravar("cron", { ...c, ativo: true, rodando: false });
          irPara("sala");
        }
      );
    },
    sessao(_, f) {
      const x = ui.caixa,
        s = lerSessao(f, x.seg ?? 0),
        data = f.get("data"),
        mat = f.get("mat"),
        top = ehMateria(mat) ? f.get("top") || null : null;
      if (s.erro) return falhar(s.erro);
      if (!data || data > hoje()) return falhar("Escolha um dia até hoje.");
      const id = x.id ?? novoId(),
        antes = x.id ? ctx.dados.dias[x.de].sessoes[id] : null;
      const nova = {
        inicio: antes?.inicio ?? null,
        seg: s.seg,
        mat,
        top,
        ativ: atividadeCerta(mat, f.get("ativ") ?? "teoria"),
        q: s.q,
        c: s.c,
        ...(antes && !antes.manual ? {} : { manual: true, criada: antes?.criada ?? Date.now() })
      };
      if (antes && x.de !== data) gravarSessao(x.de, id, null);
      gravarSessao(data, id, nova);
      const voltar = x.id ? null : marcarEtapas(f, top, data);
      ui.caixa = null;
      avisar(x.id ? "Sessão corrigida." : "Estudo lançado.", () => {
        if (x.de !== data || !antes) gravarSessao(data, id, null);
        if (antes) gravarSessao(x.de, id, antes);
        if (voltar) Banco.gravar("topicos/" + top, voltar);
      });
    },
    trocar(_, f) {
      const mat = f.get("mat");
      Banco.gravar("cron", {
        mat,
        top: ehMateria(mat) ? f.get("top") || null : null,
        ativ: atividadeCerta(mat, f.get("ativ") ?? "teoria")
      });
      ui.caixa = null;
    },
    topico(_, f) {
      const nome = f.get("nome").trim(),
        item = f.get("item").trim() || "extra",
        x = ui.caixa;
      if (!nome) return;
      if (x.top) salvar("topicos/" + x.top, { nome, item });
      else {
        const m = f.get("mat"),
          g = m === "TI" ? f.get("g") : null,
          vizinhos = listaTopicos(ctx.dados, true).filter(
            t => t.m === m && (g === null || t.g === g)
          );
        salvar("topicos/" + m + "-x" + novoId(), {
          novo: true,
          m,
          g,
          item,
          nome,
          ordem: Math.max(0, ...vizinhos.map(t => t.ordem)) + 0.01
        });
        ui.abertas[m] = true;
      }
      ui.caixa = null;
      avisar(x.top ? "Tópico atualizado." : "Tópico criado.");
    },
    link({ top }, f, form) {
      let u = f.get("u").trim();
      if (!/^https?:\/\//i.test(u)) u = "https://" + u;
      u = u.replace(/^http:/i, "https:");
      if (!/^https:\/\/[^\s.\/]+\.\S+$/i.test(u))
        return avisar("Confira o endereço do link. Ele deve ser como youtube.com/aula.");
      salvar("topicos/" + top, {
        links: [...(ctx.topicos[top].links ?? []), { u, n: f.get("n").trim() }]
      });
      form.reset();
    },
    mudar(_, f) {
      const para = f.get("para");
      if (para && para >= hoje() && para !== ui.caixa.data) moverBloco(ui.caixa, para);
      else avisar("Escolha outro dia, de hoje em diante.");
    },
    grade(_, f) {
      const x = ui.caixa,
        dia = Number(f.get("dia")),
        hora = f.get("hora") || undefined;
      const mudou = { mat: f.get("mat"), min: Math.round(Number(f.get("min"))) };
      ui.caixa = null;
      mudarGrade(
        g => {
          const b = {
            id: x.i === null ? "g" + novoId() : g["d" + x.dia].splice(x.i, 1)[0].id,
            ...mudou
          };
          if (hora) b.hora = hora;
          const alvo = (g["d" + dia] ??= []);
          alvo.splice(
            x.i !== null && dia === x.dia && f.get("pos") !== null
              ? Number(f.get("pos"))
              : alvo.length,
            0,
            b
          );
        },
        x.i === null ? "Sessão adicionada à grade." : "Grade atualizada."
      );
    },
    horarios(_, f) {
      const h = {
        inicio: emMinutos(f.get("inicio")),
        intervalo: Number(f.get("intervalo") || 0),
        almoco: f.get("almoco") ? emMinutos(f.get("almoco")) : null,
        almocoMin: Number(f.get("almocoMin") || 0)
      };
      ui.caixa = null;
      mudarGrade(g => {
        for (const d of ORDEM_SEMANA) g["d" + d] = comHorarios(g["d" + d] ?? [], h);
      }, "Horários calculados para a semana.");
    },
    copiar(_, f) {
      const de = f.get("de"),
        para = f.getAll("para").filter(d => d !== de);
      if (!para.length) return avisar("Escolha pelo menos um dia de destino.");
      ui.caixa = null;
      mudarGrade(g => {
        for (const d of para)
          g["d" + d] = structuredClone(g["d" + de] ?? []).map(b => ({ ...b, id: "g" + novoId() }));
      }, "Dia copiado.");
    },
    extra(_, f) {
      const { data } = ui.caixa,
        id = novoId(),
        hora = f.get("hora");
      salvar("dias/" + data, {
        extras: {
          [id]: {
            mat: f.get("mat"),
            min: Math.round(Number(f.get("min"))),
            ...(hora ? { hora } : {})
          }
        }
      });
      ui.caixa = null;
      avisar(`Sessão planejada para ${dataRelativa(data)}.`, () =>
        Banco.gravar("dias/" + data, { extras: { [id]: null } })
      );
    }
  };

  /* ---------- Ligação dos eventos ---------- */

  addEventListener("click", e => {
    const b = e.target.closest?.("[data-acao]");
    if (!b || b.disabled) return;
    if (b.dataset.acao !== "desfazer") guardarNotas();
    if (ctx) {
      ctx = contexto();
      acoes[b.dataset.acao]?.(b.dataset, b);
      pedirDesenho();
    }
  });
  addEventListener("change", e => {
    const el = e.target.closest?.("[data-muda]");
    if (el && ctx) {
      muda[el.dataset.muda](el.dataset, el);
      pedirDesenho();
    }
  });
  addEventListener("input", e => {
    const el = e.target.closest?.("[data-digita]");
    if (el && ctx) digita[el.dataset.digita](el.dataset, el);
  });
  addEventListener("submit", e => {
    const f = e.target.closest?.("[data-envia]");
    if (!f) return;
    e.preventDefault();
    guardarNotas();
    ctx = contexto();
    envia[f.dataset.envia](f.dataset, new FormData(f), f);
    pedirDesenho();
  });
  addEventListener("focusout", e => {
    if (e.target.dataset?.digita === "notas") guardarNotas();
  });
  addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) guardarNotas();
      else pedirDesenho();
    },
    true
  );
  addEventListener("pagehide", guardarNotas);
  caixa.addEventListener("cancel", e => {
    e.preventDefault();
    acoes.fecharCaixa();
  });
  caixa.addEventListener("click", e => {
    if (e.target === caixa && !miolo.querySelector("form[data-envia]:not(.novo-link)"))
      acoes.fecharCaixa();
  });

  /* ---------- Começo ---------- */

  if (TELAS[location.hash.slice(1)]) ui.tela = location.hash.slice(1);
  Banco.iniciar(pedirDesenho);
  desenhar();
  setInterval(tique, 500);
}
