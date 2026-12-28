/* ------------------------------------------------------------------
   telas.js: o desenho de cada tela.
   Cada função recebe os dados e devolve o HTML em texto. Quem põe esse
   HTML na página, sem apagar o que você está digitando, é o app.js.
   ------------------------------------------------------------------ */

// Troca os caracteres especiais, para que um texto seu nunca vire código
const esc = s =>
  String(s ?? "").replace(
    /[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
const se = (condicao, html) => (condicao ? html : "");
const lista = (itens, f) => itens.map(f).join("");

const DESENHOS = {
  tocar: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pausar: '<path d="M8 5.5v13M16 5.5v13" stroke-width="3.2"/>',
  parar: '<rect x="6.5" y="6.5" width="11" height="11" rx="1" fill="currentColor"/>',
  certo: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  fechar: '<path d="m6 6 12 12M18 6 6 18"/>',
  opcoes: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>',
  antes: '<path d="m14.5 6-6 6 6 6"/>',
  depois: '<path d="m9.5 6 6 6-6 6"/>',
  abrir: '<path d="m6 9.5 6 6 6-6"/>',
  lupa: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4.5 4.5"/>',
  baixar: '<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/>',
  fora: '<path d="M13.5 5.5h5v5M18.5 5.5 11 13M9.5 6.5h-4v12h12v-4"/>'
};
const icone = nome =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[nome]}</svg>`;

const SIGLAS = { RE: "Red", SI: "Sim", LI: "Livre" };
const sigla = id => SIGLAS[id] ?? id;
const etiqueta = id =>
  `<span class="etiqueta m-${esc(id)}" title="${esc(nomeMateria(id))}">${esc(sigla(id))}</span>`;
const nomeAtividade = (a, etapa) =>
  ({
    teoria: "teoria",
    questoes: "questões",
    revisao: etapa === "rev2" ? "revisão 2" : etapa === "rev1" ? "revisão 1" : "revisão",
    simulado: "simulado",
    redacao: "redação"
  })[a] ?? a;
const acertos = (f, dica = "") =>
  f === null
    ? `<span class="acerto vazio" title="Sem questões registradas">sem questões</span>`
    : `<span class="acerto ${faixaAcerto(f)}" title="${esc(dica)}">${porcento(f)}</span>`;
const botao = (acao, texto, extra = "", classe = "") =>
  `<button type="button" class="${classe}" data-acao="${acao}" ${extra}>${texto}</button>`;
const opcao = (valor, texto, atual) =>
  `<option value="${esc(valor)}"${String(valor) === String(atual ?? "") ? " selected" : ""}>${esc(texto)}</option>`;

function opcoesTopicos(dados, mat, atual, vazio) {
  const ts = listaTopicos(dados, true).filter(t => t.m === mat && (!t.arquivado || t.id === atual)),
    linha = t => opcao(t.id, t.item + ". " + t.nome, atual);
  const grupos = mat === "TI" ? Object.entries(GRUPOS_TI) : [];
  return (
    opcao("", vazio, atual) +
    lista(
      grupos,
      ([g, nome]) =>
        `<optgroup label="${esc(nome)}">${lista(
          ts.filter(t => t.g === g),
          linha
        )}</optgroup>`
    ) +
    lista(
      ts.filter(t => !grupos.some(([g]) => g === t.g)),
      linha
    )
  );
}
const opcoesMaterias = (atual, semLivre) =>
  lista(
    TODAS.filter(m => !semLivre || m.id !== "LI"),
    m => opcao(m.id, m.nome, atual)
  );

/* ---------- Peças que se repetem ---------- */

// As quatro bolhas do cartão-resposta: uma para cada etapa do tópico
function bolhas(t, dados, grande = false) {
  const r = revisaoMarcada(t, dados),
    dia = hoje();
  return (
    `<span class="bolhas${se(grande, " grandes")}">` +
    lista(ETAPAS, e => {
      const vence = r && r.etapa === e.id && r.data <= dia,
        quando = t[e.id] ? `, feita em ${dataCurta(t[e.id])}` : vence ? ", vencida" : "";
      return `<button type="button" class="bolha${se(vence, " vence")}" aria-pressed="${!!t[e.id]}" data-acao="etapa" data-top="${esc(t.id)}" data-etapa="${e.id}" aria-label="${e.nome}${quando}: ${esc(t.nome)}" title="${e.nome}${quando}">${e.letra}</button>`;
    }) +
    "</span>"
  );
}

// A trilha de marcas da borda do cartão-resposta: cada marca vale 15 minutos
function trilha(blocos, rotulo) {
  return (
    `<div class="trilha" role="img" aria-label="${esc(rotulo)}">` +
    lista(blocos, b => {
      const n = Math.max(1, Math.round(b.min / 15));
      const marcas = Array.from(
        { length: n },
        (_, i) =>
          `<i style="--p:${Math.round(100 * Math.max(0, Math.min(1, b.feito / 15 - i)))}%"></i>`
      ).join("");
      return `<span class="grupo" style="flex:${n} 1 0"><span class="marcas">${marcas}</span><span class="sig">${esc(sigla(b.mat))}</span></span>`;
    }) +
    "</div>"
  );
}

const barra = (f, rotulo, marca) =>
  `<span class="barra" role="img" aria-label="${esc(rotulo)}" title="${esc(rotulo)}"><i style="width:${Math.min(100, f * 100).toFixed(1)}%"></i>${se(marca !== undefined, `<b style="left:${Math.min(100, marca * 100).toFixed(1)}%"></b>`)}</span>`;

function linhaSessao(s, topicos, comData = true) {
  const t = topicos[s.top];
  return `<li class="sessao" data-k="${esc(s.id)}">${etiqueta(s.mat)}
    <span class="quem"><b>${esc(t ? t.nome : nomeMateria(s.mat))}</b>
      <small>${s.seg ? duracao(Math.max(1, s.seg / 60)) + " de " : ""}${esc(nomeAtividade(s.ativ))}${comData ? ", " + dataRelativa(s.data) : ""}${s.q ? `, ${numero(s.c)} de ${plural(s.q, "questão certa", "questões certas")}` : ""}</small></span>
    ${botao("editarSessao", "Corrigir", `data-id="${esc(s.id)}" data-data="${s.data}"`, "leve")}</li>`;
}

/* ---------- 1. Hoje ---------- */

function sugestaoDe(b) {
  if (b.mat === "LI") return "Livre para repor o que atrasou";
  if (b.mat === "RE") return "Escrever uma redação";
  if (b.mat === "SI") return "Fazer um simulado";
  return b.sugestao ? b.sugestao.t.nome : nomeMateria(b.mat) + ", tópico à sua escolha";
}
const atividadeDe = b =>
  b.mat === "RE" ? "redacao" : b.mat === "SI" ? "simulado" : (b.sugestao?.ativ ?? "teoria");

// botoes: "todos" (hoje), "opcoes" (dias futuros) ou "nenhum" (só leitura)
function linhaBloco(b, data, { proximo, agora, botoes = "todos", topicos = {} }) {
  const feitos = b.tops.map(id => topicos[id]?.nome).filter(Boolean);
  const titulo =
    b.situacao === "feito" && feitos.length
      ? feitos[0] + (feitos.length > 1 ? ` e mais ${feitos.length - 1}` : "")
      : sugestaoDe(b);
  const falta = Math.round(b.min - b.feito);
  const resumoLinha =
    b.situacao === "feito"
      ? `Feita, ${duracao(b.feito)}`
      : agora
        ? `Estudando agora, faltam ${duracao(falta)}`
        : b.situacao === "parcial"
          ? `Faltam ${duracao(falta)} de ${duracao(b.min)}`
          : duracao(b.min) +
            (b.mat === "LI" ? "" : " de " + nomeAtividade(atividadeDe(b), b.sugestao?.etapa));
  const texto = `<b>${esc(titulo)}</b><small>${b.hora ? esc(b.hora) + ", " : ""}${resumoLinha}${b.de ? `, remarcada de ${dataCurta(b.de)}` : ""}${b.movido ? `, parte foi para ${dataCurta(b.movido.para)}` : ""}</small>`;
  const alvo = `data-data="${data}" data-id="${esc(b.id)}"`;
  return `<li class="bloco ${b.situacao}${se(proximo, " proximo")}" data-k="${esc(b.id)}">
    ${etiqueta(b.mat)}
    ${botoes === "nenhum" ? `<span class="quem">${texto}</span>` : `<button type="button" class="quem abre" data-acao="abrirBloco" ${alvo} title="Ver opções desta sessão">${texto}</button>`}
    ${
      botoes !== "todos"
        ? ""
        : b.situacao === "feito"
          ? `<span class="ok">${icone("certo")}</span>`
          : agora
            ? `<span class="par">${botao("ir", "Abrir a sala", 'data-tela="sala"', "forte")}</span>`
            : proximo
              ? `<span class="par">${botao("comecarBloco", icone("tocar") + "Começar", alvo, "forte")}${botao("abrirBloco", "Opções", alvo, "leve")}</span>`
              : botao(
                  "comecarBloco",
                  icone("tocar"),
                  `${alvo} aria-label="Começar ${esc(nomeMateria(b.mat))}: ${esc(titulo)}"`,
                  "redondo"
                )
    }
  </li>`;
}

function telaHoje({ dados, ap, vivo, topicos, ui }) {
  const dia = hoje(),
    est = comSugestoes(dados, estadoDoDia(dados, dia, ap, vivo), ap);
  const falta = Math.max(0, est.planejado - est.estudado),
    livre = !est.blocos.length;
  const revs = revisoesAte(dados, dia),
    atras = pendencias(dados, ap),
    prova = dados.config.prova;
  const seg = segundaDe(dia),
    semana = ORDEM_SEMANA.map((_, i) =>
      estadoDoDia(dados, somaDias(seg, i), ap, somaDias(seg, i) === dia ? vivo : null)
    );
  const feitoSemana = semana.reduce((s, d) => s + d.estudado, 0),
    metaSemana = semana.reduce((s, d) => s + d.planejado, 0);
  const agora = vivo && est.blocos.find(b => b.mat === vivo.mat && b.situacao !== "feito"),
    proximo = agora || est.blocos.find(b => b.situacao !== "feito");
  let amanha = somaDias(dia, 1);
  for (let i = 0; i < 7 && !planoDoDia(dados, amanha).length; i++) amanha = somaDias(amanha, 1);
  const estAmanha = livre ? comSugestoes(dados, estadoDoDia(dados, amanha, ap), ap) : null;
  const mostraAtras = ui.todasAtras ? atras : atras.slice(0, 3);

  return `<header class="cab"><h1>${maiuscula(dataLonga(dia))}</h1>
      <p>${livre ? "Dia livre na sua grade." : `${plural(est.blocos.length, "sessão planejada", "sessões planejadas")}, ${duracao(est.planejado)} no total.`}
      ${prova && prova >= dia ? ` ${prova === dia ? "A prova é hoje." : `Faltam ${plural(diasEntre(dia, prova), "dia", "dias")} para a prova.`}` : ""}</p></header>

    <section class="campo dia" aria-label="Progresso de hoje">
      <div class="feito-hoje"><strong>${duracao(est.estudado)}</strong>
        <span>${livre ? "de estudo hoje" : falta >= 1 ? `de estudo. Faltam ${duracao(falta)} para a meta.` : "de estudo. Meta do dia cumprida."}${est.alem >= 1 && !livre && falta < 1 ? ` Você fez ${duracao(est.alem)} além do plano.` : ""}</span></div>
      ${
        livre
          ? `<p class="convite">Aproveite a folga. Se der vontade de estudar, o tempo conta do mesmo jeito. ${botao("ir", "Abrir a sala", 'data-tela="sala"', "forte")}</p>`
          : trilha(
              est.blocos,
              `Hoje: ${duracao(est.estudado)} de estudo, plano de ${duracao(est.planejado)}`
            ) + `<p class="nota">Cada marca vale 15 minutos.</p>`
      }
    </section>

    <div class="duas">
      <section>
        <h2>${livre ? `${maiuscula(dataRelativa(amanha))}, ${duracao(estAmanha.planejado)} de estudo` : "Sessões de hoje"}</h2>
        ${se(!ap.total.n && !livre, `<p class="dica">Toque em Começar na primeira sessão. Quando você encerrar, o site marca o tópico, as horas e o calendário sozinho.</p>`)}
        ${
          livre
            ? estAmanha.blocos.length
              ? `<ol class="blocos">${lista(estAmanha.blocos, b => linhaBloco(b, amanha, { botoes: "nenhum" }))}</ol>`
              : `<p class="vazio">Sua grade está vazia. ${botao("ir", "Montar a grade", 'data-tela="semana"', "leve")}</p>`
            : `<ol class="blocos">${lista(est.blocos, b => linhaBloco(b, dia, { proximo: b === proximo, agora: b === agora, topicos }))}</ol>`
        }
        <p class="acoes">${botao("lancar", "Lançar estudo à mão", `data-data="${dia}"`, "leve")}${livre ? "" : botao("folga", "Marcar folga hoje", `data-data="${dia}"`, "leve")}</p>
      </section>

      <div class="lado">
        <section><h2>Revisões</h2>
          ${
            revs.length
              ? `<ul class="avisos-dia">${lista(
                  revs.slice(0, 8),
                  r => `<li data-k="${esc(r.t.id)}">${etiqueta(r.t.m)}<span class="quem"><b>${esc(r.t.nome)}</b><small>${r.etapa === "rev1" ? "Revisão 1" : "Revisão 2"}, ${r.data === dia ? "vence hoje" : "venceu " + dataRelativa(r.data)}</small></span>
              <span class="par">${botao("revisar", "Revisar", `data-top="${esc(r.t.id)}"`, "medio")}${botao("adiar", "Adiar", `data-top="${esc(r.t.id)}" data-etapa="${r.etapa}"`, "leve")}</span></li>`
                )}</ul>${se(revs.length > 8, `<p class="nota">E mais ${revs.length - 8}. ${botao("verVencidas", "Ver todas", "", "leve")}</p>`)}`
              : `<p class="vazio">Nenhuma vence hoje. A Revisão 1 aparece aqui ${ajuste(dados, "r1")} dias depois que você conclui a teoria de um tópico.</p>`
          }
        </section>
        ${se(
          atras.length,
          `<section><h2>Ficou para trás</h2>
          <ul class="avisos-dia">${lista(
            mostraAtras,
            b => `<li data-k="${esc(b.data + b.id)}">${etiqueta(b.mat)}<span class="quem"><b>${esc(nomeMateria(b.mat))}</b><small>${duracao(b.falta)}, de ${dataRelativa(b.data)}</small></span>
            <span class="par">${botao("remarcar", "Remarcar", `data-data="${b.data}" data-id="${esc(b.id)}" data-min="${b.falta}"`, "medio")}${botao("descartar", "Descartar", `data-data="${b.data}" data-id="${esc(b.id)}"`, "leve")}</span></li>`
          )}</ul>
          <p class="acoes">${se(atras.length > 3 && !ui.todasAtras, botao("verAtras", `Ver as ${atras.length}`, "", "leve"))}${se(atras.length > 1, botao("descartarTudo", "Descartar todas", "", "leve"))}</p></section>`
        )}
        <section><h2>Esta semana</h2>
          ${metaSemana ? `<p class="semana-total"><strong>${duracao(feitoSemana)}</strong> de ${duracao(metaSemana)}</p>${barra(feitoSemana / metaSemana, `${duracao(feitoSemana)} de ${duracao(metaSemana)} nesta semana`)}` : `<p class="vazio">Sua grade tem ${duracao(Object.values(horasDaGrade(gradeEm(dados, amanha))).reduce((x, y) => x + y, 0))} por semana. A conta começa no seu primeiro estudo.</p>`}
        </section>
      </div>
    </div>`;
}

/* ---------- 2. Matérias ---------- */

const SITUACOES = [
  ["", "Todos os tópicos"],
  ["pendente", "Ainda não concluídos"],
  ["andamento", "Em andamento"],
  ["vencida", "Revisão vencida"],
  ["baixo", "Acerto abaixo de 60%"],
  ["pronto", "Concluídos"],
  ["arquivado", "Arquivados"]
];

function linhaTopico(t, { dados, ap }, semPrefixo) {
  const a = ap.topico[t.id],
    f = acerto(a),
    nome =
      semPrefixo && t.nome.includes(": ")
        ? maiuscula(t.nome.slice(t.nome.indexOf(": ") + 2))
        : t.nome;
  return `<li class="topico${se(concluido(t), " pronto")}" data-k="${esc(t.id)}">
    <button type="button" class="nome" data-acao="abrirTopico" data-top="${esc(t.id)}"><span class="item">${esc(t.item)}</span><span>${esc(nome)}</span></button>
    ${bolhas(t, dados)}
    <span class="num">${f === null ? "" : acertos(f, `${numero(a.c)} de ${numero(a.q)} questões`)}</span>
    <span class="num horas">${a?.seg ? duracao(Math.max(1, a.seg / 60)) : ""}</span>
    ${t.notas ? `<span class="tem-nota">${esc(t.notas.split("\n")[0].slice(0, 90))}</span>` : ""}</li>`;
}

function telaMaterias(ctx) {
  const { dados, ap, ui } = ctx,
    { sit, busca } = ui.filtro,
    dia = hoje(),
    r = resumo(dados, ap);
  const alvo = semAcento(busca.trim()),
    filtrando = !!(alvo || sit);
  const passa = t => {
    if (alvo && !semAcento(t.item + " " + t.nome + " " + (t.notas ?? "")).includes(alvo))
      return false;
    const rev = revisaoMarcada(t, dados),
      f = acerto(ap.topico[t.id]);
    return {
      "": true,
      pendente: !concluido(t),
      andamento: comecou(t, ap) && !concluido(t),
      vencida: !!rev && rev.data <= dia,
      baixo: f !== null && f < 0.6,
      pronto: concluido(t),
      arquivado: !!t.arquivado
    }[sit];
  };
  const todos = listaTopicos(dados, sit === "arquivado").filter(passa);
  const grupos = r.linhas
    .map(l => {
      const ts = todos.filter(t => t.m === l.id),
        aberta = filtrando || !!ui.abertas[l.id];
      if (filtrando && !ts.length) return "";
      const corpo =
        l.id === "TI"
          ? lista([...Object.entries(GRUPOS_TI), [null, "Outros"]], ([g, nome]) => {
              const dele = ts.filter(t => (g === null ? !GRUPOS_TI[t.g] : t.g === g));
              return dele.length
                ? `<h3>${esc(nome)}${se(g === "2", "<small>cerca de 15 questões em 2023</small>")}${se(g === "6", "<small>Programação somou cerca de 16 em 2023</small>")}</h3><ul class="topicos">${lista(dele, t => linhaTopico(t, ctx, ["1", "2", "3", "4", "5"].includes(g)))}</ul>`
                : "";
            })
          : `<ul class="topicos">${lista(ts, t => linhaTopico(t, ctx))}</ul>`;
      return `<section class="materia" data-k="${l.id}">
      <h2><button type="button" data-acao="abrirMateria" data-mat="${l.id}" aria-expanded="${aberta}">${etiqueta(l.id)}<span class="quem"><b>${esc(l.nome)}</b><small>${esc(l.bloco)}, ${plural(l.q, "questão", "questões")}</small></span>
        <span class="mini-progresso">${barra(l.f.teoria, `${l.feitos.teoria} de ${l.n} com teoria concluída`)}<small>teoria ${l.feitos.teoria} de ${l.n}</small></span>${icone("abrir")}</button></h2>
      ${aberta ? corpo : ""}</section>`;
    })
    .join("");

  return `<header class="cab"><h1>Matérias</h1><p>${plural(r.total.n, "tópico", "tópicos")} do edital, ${plural(r.prontos, "concluído", "concluídos")}.</p></header>
    <section class="campo filtros">
      <label class="busca"><span>Buscar tópico</span><input type="search" id="busca" data-digita="busca" value="${esc(busca)}" placeholder="crase, Pix, SQL" autocomplete="off"></label>
      <label><span>Mostrar</span><select id="situacao" data-muda="situacao">${lista(SITUACOES, ([v, n]) => opcao(v, n, sit))}</select></label>
    </section>
    <p class="legenda"><span><span class="bolha">T</span>teoria</span><span><span class="bolha">Q</span>questões</span><span><span class="bolha">1</span><span class="bolha">2</span>revisões</span><span class="diga">Toque na bolha para marcar.</span></p>
    ${grupos || `<p class="vazio">Nenhum tópico com esse filtro. ${botao("limparFiltro", "Limpar filtro", "", "leve")}</p>`}
    <p class="acoes">${botao("novoTopico", icone("mais") + "Novo tópico", "", "medio")}</p>`;
}

/* ---------- 3. Sala de estudos ---------- */

const MODOS = [
  ["duracao", "Com duração"],
  ["pomodoro", "Pomodoro"],
  ["livre", "Livre"]
];
const digitos = texto =>
  [...texto].map(c => `<span class="${c === ":" ? "dp" : "dg"}">${c}</span>`).join("");

function textoCronometro(c, l) {
  if (!c.rodando) return "Pausado";
  if (c.modo === "pomodoro")
    return l.fase === "foco" ? `Foco ${l.volta}, até a pausa` : `Pausa ${l.volta}, até voltar`;
  if (c.modo === "duracao") return l.passou ? "além do planejado" : "para terminar";
  return "estudando";
}

function caderno(t, dados) {
  const links = t.links ?? [];
  return `<label class="notas"><span>Anotações do tópico</span><textarea id="notas-${esc(t.id)}" data-digita="notas" data-top="${esc(t.id)}" rows="7" placeholder="O que você errou, macetes, o que revisar">${esc(t.notas ?? "")}</textarea></label>
    <div class="material"><h3>Material</h3>
      ${links.length ? `<ul>${lista(links, (l, i) => `<li data-k="${esc(l.u + i)}"><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.n || l.u)} ${icone("fora")}</a>${botao("tirarLink", icone("fechar"), `data-top="${esc(t.id)}" data-i="${i}" aria-label="Tirar ${esc(l.n || l.u)}"`, "redondo claro")}</li>`)}</ul>` : `<p class="vazio">Guarde aqui os links das aulas e dos PDFs deste tópico.</p>`}
      <form data-envia="link" data-top="${esc(t.id)}" class="novo-link"><label><span>Endereço</span><input name="u" id="link-u-${esc(t.id)}" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="https://" required data-solto></label><label><span>Nome</span><input name="n" id="link-n-${esc(t.id)}" placeholder="Aula 3 de SQL" data-solto></label><button class="medio">Guardar link</button></form></div>`;
}

function telaSala(ctx) {
  const { dados, ap, topicos, ui, vivo } = ctx,
    c = dados.cron;
  if (c.ativo) {
    const l = lerCronometro(c),
      t = topicos[c.top];
    return `<section class="quadro${se(!c.rodando, " parado")}${se(l.fase === "pausa" && c.rodando, " pausa")}" aria-label="Cronômetro">
        <p class="assunto">${etiqueta(c.mat)}<b>${esc(t ? t.nome : nomeMateria(c.mat))}</b><small>${maiuscula(nomeAtividade(c.ativ))}</small>${botao("trocarCron", "Trocar", "", "leve")}</p>
        <div class="tempo" id="tempo" role="timer" aria-label="Tempo">${digitos(relogio(l.mostra))}</div>
        <p class="estado"><span id="estado">${textoCronometro(c, l)}</span><span id="total-estudo">${duracaoViva(l.estudo)}</span></p>
        <p class="comandos">${c.rodando ? botao("pausar", icone("pausar") + "Pausar", "", "claro") : botao("retomar", icone("tocar") + "Continuar", "", "claro")}${botao("encerrar", icone("parar") + "Encerrar", "", "claro cheio")}</p>
        ${se(c.modo === "pomodoro" && l.fase === "pausa" && c.rodando, `<p class="pular">${botao("pularPausa", "Pular a pausa", "", "leve")}</p>`)}
        ${se(talvezEsqueceu(c, l.estudo), `<p class="esqueceu">O cronômetro está ligado há bastante tempo. Se você esqueceu, corrija o tempo ao encerrar.</p>`)}
      </section>
      ${t ? `<div class="mesa"><p class="etapas-sala"><span>Etapas deste tópico</span>${bolhas(t, dados, true)}</p>${caderno(t, dados)}</div>` : `<p class="vazio">${c.mat === "SI" ? "No fim, anote quantas questões você fez e acertou." : c.mat === "RE" ? "A redação precisa de pelo menos 70 pontos de 100 para não eliminar." : "Sem tópico escolhido. Toque em Trocar para escolher um."}</p>`}`;
  }

  const est = comSugestoes(dados, estadoDoDia(dados, hoje(), ap, vivo), ap),
    proximo = est.blocos.find(b => b.situacao !== "feito");
  const repor = proximo?.mat === "LI",
    atrasada = repor ? pendencias(dados, ap)[0] : null,
    cartao = proximo && !repor;
  const s = ui.sala,
    modo = ajuste(dados, "modo"),
    mat = s.mat || atrasada?.mat || (cartao ? proximo.mat : "TI"),
    comTopico = ehMateria(mat);
  const fila = comTopico ? filaDaMateria(dados, mat, hoje(), ap) : [],
    top = s.top ?? fila[0]?.t.id ?? "",
    ativ = s.ativ || fila.find(x => x.t.id === top)?.ativ || "teoria";
  return `<header class="cab"><h1>Começar a estudar</h1><p>O tempo conta certo mesmo com a tela apagada ou a página fechada.</p></header>
    ${cartao ? `<section class="campo agora"><h2>Próxima do seu plano</h2><ol class="blocos">${linhaBloco(proximo, hoje(), { proximo: true, topicos })}</ol></section>` : ""}
    <form class="montar" data-envia="comecar"><h2>${cartao ? "Ou estude outra coisa" : repor ? `Horário livre: ${duracao(proximo.min - proximo.feito)} para repor atrasos` : "O que você vai estudar?"}</h2>
      <fieldset><legend>Matéria</legend><div class="chips">${lista(
        TODAS.filter(m => m.id !== "LI"),
        m =>
          `<label class="chip m-${m.id}"><input type="radio" name="mat" value="${m.id}" data-muda="salaMat"${mat === m.id ? " checked" : ""}>${esc(m.nome)}</label>`
      )}</div></fieldset>
      ${se(
        comTopico,
        `<label><span>Tópico</span><select name="top" id="sala-top" data-muda="salaTop">${opcoesTopicos(dados, mat, top, "Sem tópico definido")}</select></label>
      <fieldset><legend>Atividade</legend><div class="chips">${lista(["teoria", "questoes", "revisao"], a => `<label class="chip"><input type="radio" name="ativ" value="${a}" data-muda="salaAtiv"${ativ === a ? " checked" : ""}>${maiuscula(nomeAtividade(a))}</label>`)}</div></fieldset>`
      )}
      <fieldset><legend>Cronômetro</legend><div class="chips">${lista(MODOS, ([v, n]) => `<label class="chip"><input type="radio" name="modo" value="${v}" data-muda="salaModo"${modo === v ? " checked" : ""}>${n}</label>`)}</div>
        ${
          modo === "duracao"
            ? `<label class="curto"><span>Duração em minutos</span><input type="number" name="alvo" id="sala-alvo" inputmode="numeric" min="5" max="600" value="${s.alvo}" data-muda="salaAlvo"></label>`
            : modo === "pomodoro"
              ? `<div class="lado-a-lado"><label class="curto"><span>Foco, em minutos</span><input type="number" id="cfg-foco" inputmode="numeric" min="5" max="120" value="${ajuste(dados, "foco")}" data-muda="config" data-campo="foco"></label><label class="curto"><span>Pausa, em minutos</span><input type="number" id="cfg-pausa" inputmode="numeric" min="1" max="60" value="${ajuste(dados, "pausa")}" data-muda="config" data-campo="pausa"></label></div>`
              : `<p class="nota">Conta para cima até você encerrar.</p>`
        }</fieldset>
      <p class="acoes"><button class="forte">${icone("tocar")}Começar</button>${botao("lancar", "Lançar estudo à mão", `data-data="${hoje()}"`, "leve")}</p></form>`;
}
const duracaoViva = seg =>
  seg < 60 ? "menos de 1 min estudado" : duracao(Math.floor(seg / 60)) + " de estudo";

/* ---------- 4. Semana e calendário ---------- */

function telaSemana(ctx) {
  const { ui } = ctx,
    aba = ui.semana.aba;
  return `<header class="cab"><h1>Semana e calendário</h1></header>
    <div class="abas" role="tablist">${lista(
      [
        ["grade", "Grade da semana"],
        ["mes", "Calendário"]
      ],
      ([id, n]) =>
        `<button type="button" role="tab" aria-selected="${aba === id}" data-acao="aba" data-aba="${id}">${n}</button>`
    )}</div>
    ${aba === "grade" ? abaGrade(ctx) : abaCalendario(ctx)}`;
}

function abaGrade({ dados }) {
  const grade = gradeEm(dados, hoje()),
    horas = horasDaGrade(grade),
    total = Object.values(horas).reduce((s, x) => s + x, 0);
  const estudo = MATERIAS.reduce((s, m) => s + (horas[m.id] ?? 0), 0),
    pesos = materiasComPeso(dados);
  return `<p class="intro">Toque numa sessão para mudar. A grade se repete toda semana, e mudanças valem de hoje em diante.</p>
    <section class="grade" aria-label="Grade da semana">${lista(ORDEM_SEMANA, d => {
      const bs = grade["d" + d] ?? [],
        min = bs.reduce((s, b) => s + b.min, 0);
      return `<div class="dia-grade" data-k="d${d}"><h3>${maiuscula(DIAS[d])}<small>${min ? duracao(min) : "livre"}</small></h3>
        <div class="linha">${lista(bs, (b, i) => `<button type="button" class="bg m-${b.mat}" style="flex:${b.min} 1 0" data-k="${esc(b.id)}" data-acao="editarGrade" data-dia="${d}" data-i="${i}" aria-label="${esc(nomeMateria(b.mat))}, ${duracao(b.min)}${b.hora ? ", às " + esc(b.hora) : ""}"><b>${esc(sigla(b.mat))}</b><small>${b.hora ? `<span class="hr">${esc(b.hora)}, </span>` : ""}${duracao(b.min)}</small></button>`)}
          ${botao("novaGrade", icone("mais"), `data-dia="${d}" aria-label="Adicionar sessão na ${DIAS[d]}"`, "bg soma")}</div></div>`;
    })}</section>
    <p class="acoes">${botao("horarios", "Pôr horários na grade", "", "medio")}${botao("copiarDia", "Copiar um dia para outros", "", "medio")}${botao("gradeInicial", "Voltar à grade inicial", "", "leve")}</p>
    <section><h2>Para onde vão suas ${duracao(total)} por semana</h2>
      <p class="intro">A barra é a sua divisão de tempo. O traço rosa é o peso da matéria na nota.</p>
      <ul class="divisao">${lista(pesos, m => {
        const h = horas[m.id] ?? 0,
          f = estudo ? h / estudo : 0;
        return `<li data-k="${m.id}">${etiqueta(m.id)}<span class="quem"><b>${esc(m.nome)}</b></span>${barra(f / 0.6, `${porcento(f)} do tempo, ${porcento(m.peso, 1)} da nota`, m.peso / 0.6)}<span class="num">${duracao(h)}</span></li>`;
      })}
        ${lista(
          EXTRAS.filter(e => horas[e.id]),
          e =>
            `<li data-k="${e.id}">${etiqueta(e.id)}<span class="quem"><b>${esc(e.nome)}</b></span><span></span><span class="num">${duracao(horas[e.id])}</span></li>`
        )}</ul>
      <p class="nota">A grade inicial divide o tempo pelo peso na prova (70%) e pelo número de tópicos (30%). Bancários, por exemplo, vale 7,5 pontos, mas tem 24 tópicos.</p></section>`;
}

function abaCalendario(ctx) {
  const { dados, ap, ui, vivo } = ctx,
    mes = ui.semana.mes,
    [ano, m] = mes.split("-").map(Number),
    dia = hoje();
  const primeiro = mes + "-01",
    comeco = segundaDe(primeiro),
    fim = textoData(new Date(ano, m, 0, 12)),
    dias = [];
  for (let d = comeco; d <= fim || diaDaSemana(d) !== 1; d = somaDias(d, 1)) dias.push(d);
  const revs = {};
  for (const t of listaTopicos(dados)) {
    const r = revisaoMarcada(t, dados);
    if (r) {
      const q = r.data < dia ? dia : r.data;
      revs[q] = (revs[q] ?? 0) + 1;
    }
  }
  const est = dias.map(d => estadoDoDia(dados, d, ap, d === dia ? vivo : null)),
    doMes = est.filter(e => e.data.startsWith(mes));
  return `<div class="cal-topo">${botao("mes", icone("antes"), 'data-n="-1" aria-label="Mês anterior"', "redondo claro")}<h2>${maiuscula(MESES[m - 1])} de ${ano}</h2>${botao("mes", icone("depois"), 'data-n="1" aria-label="Próximo mês"', "redondo claro")}
      <p><strong>${duracao(doMes.reduce((s, e) => s + e.estudado, 0))}</strong> de estudo no mês</p></div>
    <div class="calendario"><div class="cal" role="group" aria-label="Calendário">${lista(ORDEM_SEMANA, d => `<span class="dow">${DIAS_CURTOS[d]}</span>`)}
      ${lista(est, e => {
        const n = Number(e.data.slice(8)),
          f = e.planejado ? e.estudado / e.planejado : e.estudado ? 1 : 0,
          r = revs[e.data] ?? 0,
          antes = e.data < inicioDoUso(dados),
          folga = !!dados.dias[e.data]?.folga,
          simulado = e.blocos.some(b => b.mat === "SI");
        const rotulo = `${dataLonga(e.data)}: ${duracao(e.estudado)} de estudo${e.planejado ? ", planejado " + duracao(e.planejado) : ""}${folga ? ", folga" : ""}${simulado ? ", simulado" : ""}${r ? ", " + plural(r, "revisão", "revisões") : ""}`;
        return `<button type="button" class="cd${se(!e.data.startsWith(mes), " fora")}${se(e.data === dia, " hoje")}${se(antes, " antes")}${se(!antes && !e.planejado, " livre")}" data-k="${e.data}" data-acao="verDia" data-data="${e.data}" aria-pressed="${ui.semana.dia === e.data}" aria-label="${esc(rotulo)}" title="${esc(rotulo)}">
          <b>${n}</b>${e.planejado || e.estudado ? `<span class="cd-barra"><i style="height:${Math.min(100, f * 100).toFixed(0)}%"></i></span>` : ""}${r ? `<span class="cd-rev">${r} rev</span>` : ""}${simulado ? `<span class="cd-rev">simul</span>` : folga ? `<span class="cd-rev">folga</span>` : ""}<small>${e.estudado ? duracao(e.estudado) : e.data >= dia && e.planejado ? duracao(e.planejado) : ""}</small></button>`;
      })}</div>
      <p class="legenda-cal"><span><i class="q cheio"></i>estudado</span><span><i class="q"></i>planejado</span><span><span class="cd-rev">2 rev</span>revisões que vencem</span></p></div>
    ${painelDia(ctx, ui.semana.dia ?? dia)}`;
}

function painelDia({ dados, ap, topicos, vivo }, data) {
  const dia = hoje(),
    est = comSugestoes(dados, estadoDoDia(dados, data, ap, data === dia ? vivo : null), ap),
    registro = dados.dias[data] ?? {};
  const sess = ap.sessoes.filter(s => s.data === data),
    revs = listaTopicos(dados)
      .map(t => ({ t, ...revisaoMarcada(t, dados) }))
      .filter(r => r.data && (r.data === data || (data === dia && r.data < dia)));
  const passado = data < dia,
    antes = data < inicioDoUso(dados);
  return `<section class="painel" aria-label="Dia escolhido"><h2>${maiuscula(dataLonga(data))}</h2>
    <p>${antes ? "Antes de você começar a usar o site." : registro.folga ? "Folga marcada." : data > dia && est.planejado ? `${duracao(est.planejado)} de estudo no plano.` : est.planejado ? `${duracao(est.estudado)} de estudo. O plano ${passado ? "era" : "é"} ${duracao(est.planejado)}.` : "Dia livre na sua grade."}</p>
    ${se(
      est.blocos.length,
      `<ol class="blocos">${lista(est.blocos, b =>
        passado
          ? `<li class="bloco ${b.situacao}" data-k="${esc(b.id)}">${etiqueta(b.mat)}<span class="quem"><b>${esc(nomeMateria(b.mat))}</b><small>${b.situacao === "feito" ? "Feita, " + duracao(b.feito) : (b.situacao === "parcial" ? "Fez " + duracao(b.feito) + " de " : "Não feita, ") + duracao(b.min)}${b.descartado ? ", descartada" : ""}</small></span>${b.situacao === "feito" ? `<span class="ok">${icone("certo")}</span>` : b.descartado || b.mat === "LI" ? "" : botao("remarcar", "Remarcar", `data-data="${data}" data-id="${esc(b.id)}" data-min="${Math.round(b.min - b.feito)}"`, "medio")}</li>`
          : linhaBloco(b, data, { botoes: data === dia ? "todos" : "opcoes", topicos })
      )}</ol>`
    )}
    ${se(revs.length, `<h3>Revisões</h3><ul class="avisos-dia">${lista(revs, r => `<li data-k="${esc(r.t.id)}">${etiqueta(r.t.m)}<span class="quem"><b>${esc(r.t.nome)}</b><small>${r.etapa === "rev1" ? "Revisão 1" : "Revisão 2"}</small></span>${botao("abrirTopico", "Abrir", `data-top="${esc(r.t.id)}"`, "leve")}</li>`)}</ul>`)}
    ${se(sess.length, `<h3>O que você estudou</h3><ul class="sessoes">${lista(sess, s => linhaSessao(s, topicos, false))}</ul>`)}
    <p class="acoes">${passado || antes ? "" : botao("novoExtra", icone("mais") + "Planejar sessão", `data-data="${data}"`, "medio") + botao("folga", registro.folga ? "Tirar a folga" : "Marcar folga", `data-data="${data}"`, "leve")}${data <= dia ? botao("lancar", "Lançar estudo à mão", `data-data="${data}"`, "leve") : ""}</p></section>`;
}

/* ---------- 5. Resumo ---------- */

function telaResumo({ dados, ap, ui, vivo, topicos }) {
  const r = resumo(dados, ap),
    dia = hoje(),
    seg = ui.resumo.semana ?? segundaDe(dia),
    dias = ORDEM_SEMANA.map((_, i) =>
      estadoDoDia(dados, somaDias(seg, i), ap, somaDias(seg, i) === dia ? vivo : null)
    );
  const teto = Math.max(60, ...dias.map(d => Math.max(d.planejado, d.estudado))),
    feito = dias.reduce((s, d) => s + d.estudado, 0),
    meta = dias.reduce((s, d) => s + d.planejado, 0);
  const planoMat = {},
    feitoMat = {};
  for (const d of dias) {
    for (const b of d.blocos) planoMat[b.mat] = (planoMat[b.mat] ?? 0) + b.min;
    for (const [m, s] of Object.entries(ap.dia[d.data]?.mat ?? {}))
      feitoMat[m] = (feitoMat[m] ?? 0) + s / 60;
  }
  const usadas = TODAS.filter(m => m.id !== "LI" && (planoMat[m.id] || feitoMat[m.id])),
    tetoMat = Math.max(60, ...usadas.map(m => Math.max(planoMat[m.id] ?? 0, feitoMat[m.id] ?? 0)));
  const celula = (rotulo, f, extra = "") =>
    `<td class="et" data-l="${rotulo}"><b>${porcento(f)}</b>${barra(f, `${rotulo}: ${porcento(f)}${extra}`)}</td>`;
  const mostradas = ui.resumo.todas ? ap.sessoes : ap.sessoes.slice(0, 8);

  return `<header class="cab"><h1>Resumo</h1></header>
    <section class="campo placar"><div><strong>${porcento(r.ponderado.teoria)}</strong><span>da nota da prova com a teoria estudada</span></div>
      <div><strong>${r.total.acerto === null ? "0" : porcento(r.total.acerto)}</strong><span>${r.total.acerto === null ? "questões registradas até agora" : `de acerto em ${plural(ap.total.q, "questão", "questões")}`}</span></div>
      <div><strong>${duracao(ap.total.seg / 60)}</strong><span>de estudo desde o começo</span></div></section>

    <section><div class="cal-topo">${botao("semanaResumo", icone("antes"), 'data-n="-7" aria-label="Semana anterior"', "redondo claro")}<h2>Semana de ${dataCurta(seg)} a ${dataCurta(somaDias(seg, 6))}</h2>${botao("semanaResumo", icone("depois"), `data-n="7" aria-label="Próxima semana" ${seg >= segundaDe(dia) ? "disabled" : ""}`, "redondo claro")}<p><strong>${duracao(feito)}</strong> de ${duracao(meta)}</p></div>
      <div class="semana-resumo"><div><div class="colunas">${lista(dias, d => `<div class="coluna" data-k="${d.data}" tabindex="0" title="${esc(maiuscula(dataLonga(d.data)))}: ${duracao(d.estudado)} de ${duracao(d.planejado)}" aria-label="${esc(dataLonga(d.data))}: ${duracao(d.estudado)} de ${duracao(d.planejado)}"><span class="valor">${d.estudado >= 1 ? duracao(d.estudado) : ""}</span><span class="haste"><i class="meta" style="height:${((100 * d.planejado) / teto).toFixed(1)}%"></i><i class="fez" style="height:${((100 * d.estudado) / teto).toFixed(1)}%"></i></span><span class="rot${se(d.data === dia, " hoje")}">${DIAS_CURTOS[diaDaSemana(d.data)]}</span></div>`)}</div>
      <p class="legenda-cal"><span><i class="q cheio"></i>estudado</span><span><i class="q"></i>planejado</span></p></div>
      ${usadas.length ? `<div><h3>Por matéria nesta semana</h3><ul class="divisao">${lista(usadas, m => `<li data-k="${m.id}">${etiqueta(m.id)}<span class="quem"><b>${esc(m.nome)}</b></span><span class="barra dupla" role="img" aria-label="${duracao(feitoMat[m.id] ?? 0)} de ${duracao(planoMat[m.id] ?? 0)}"><u style="width:${((100 * (planoMat[m.id] ?? 0)) / tetoMat).toFixed(1)}%"></u><i style="width:${((100 * (feitoMat[m.id] ?? 0)) / tetoMat).toFixed(1)}%"></i></span><span class="num">${duracao(feitoMat[m.id] ?? 0)}<small> de ${duracao(planoMat[m.id] ?? 0)}</small></span></li>`)}</ul></div>` : ""}</div></section>

    <section><h2>Edital por matéria</h2>
      <table class="resumo"><thead><tr><th>Matéria</th><th>Nº de questões</th><th>Pontos por questão</th><th>Pontos</th><th>Peso na nota</th><th>Tópicos</th><th>Teoria</th><th>Questões</th><th>Revisão 1</th><th>Revisão 2</th><th>Acertos</th></tr></thead><tbody>
        ${lista(
          r.linhas,
          l => `<tr data-k="${l.id}"><th scope="row"><span class="junto">${etiqueta(l.id)}<span class="quem"><b>${esc(l.nome)}</b><small>${esc(l.bloco)}</small></span></span></th>
          <td data-l="Questões">${numero(l.q)}</td><td data-l="Valor">${numero(l.p)}</td><td data-l="Pontos">${numero(l.pontos)}</td><td data-l="Peso">${porcento(l.peso, 1)}</td><td data-l="Tópicos">${l.n}</td>
          ${celula("Teoria", l.f.teoria)}${celula("Questões", l.f.questoes)}${celula("Revisão 1", l.f.rev1)}${celula("Revisão 2", l.f.rev2)}<td class="ac" data-l="Acertos">${acertos(l.acerto)}</td></tr>`
        )}
        <tr class="total"><th scope="row"><b>Total</b></th><td data-l="Questões">${numero(r.total.q)}</td><td data-l="Valor"></td><td data-l="Pontos">${numero(r.total.pontos)}</td><td data-l="Peso">100%</td><td data-l="Tópicos">${r.total.n}</td>
          ${celula("Teoria", r.total.f.teoria)}${celula("Questões", r.total.f.questoes)}${celula("Revisão 1", r.total.f.rev1)}${celula("Revisão 2", r.total.f.rev2)}<td class="ac" data-l="Acertos">${acertos(r.total.acerto)}</td></tr>
        <tr class="total pond"><th scope="row"><b>Progresso ponderado pela nota</b></th><td class="so-pc" colspan="5"></td>
          ${celula("Teoria", r.ponderado.teoria)}${celula("Questões", r.ponderado.questoes)}${celula("Revisão 1", r.ponderado.rev1)}${celula("Revisão 2", r.ponderado.rev2)}<td class="so-pc"></td></tr>
      </tbody></table>
      <p class="nota">O progresso ponderado dá a cada matéria o peso que ela tem na prova. TI vale mais da metade.</p></section>

    <section><h2>Últimas sessões</h2>${ap.sessoes.length ? `<ul class="sessoes">${lista(mostradas, s => linhaSessao(s, topicos))}</ul>${se(ap.sessoes.length > 8 && !ui.resumo.todas, `<p class="acoes">${botao("todasSessoes", `Ver as ${ap.sessoes.length} sessões`, "", "leve")}</p>`)}` : `<p class="vazio">Suas sessões aparecem aqui assim que você encerrar o primeiro cronômetro.</p>`}</section>`;
}

/* ---------- 6. Edital ---------- */

function telaEdital({ dados }) {
  const cortes = notasDeCorte(dados),
    corte = dados.config.corte ?? PROVA.corte,
    prova = dados.config.prova ?? "",
    dia = hoje();
  return `<header class="cab"><h1>Edital</h1><p>${esc(PROVA.titulo)}. ${esc(PROVA.base)}.</p></header>
    <section class="campo prova-data"><label class="curto"><span>Data da sua prova</span><input type="date" id="cfg-prova" value="${esc(prova)}" data-muda="config" data-campo="prova"></label>
      <p>${!prova ? "Ainda não há data. Quando sair o novo edital, preencha aqui e o site mostra a contagem regressiva." : prova < dia ? "Essa data já passou." : `Faltam ${plural(diasEntre(dia, prova), "dia", "dias")}.`}</p></section>
    <div class="duas"><div>
      <section><h2>O que elimina</h2>
        <table class="cortes"><thead><tr><th>Prova objetiva</th><th>Vale</th><th>Mínimo</th></tr></thead><tbody>${lista(cortes, c => `<tr><th scope="row">${esc(c.nome)}</th><td>${numero(c.pontos)}</td><td><b>${numero(c.minimo)}</b></td></tr>`)}</tbody></table>
        <ul class="texto"><li>É preciso fazer pelo menos ${porcento(corte)} em cada bloco e no total (item 7.1.4).</li><li>Nota zero em qualquer matéria elimina.</li><li>Redação abaixo de ${PROVA.redacao} de 100 pontos elimina. Ela é dissertativo-argumentativa e só é corrigida para quem fica bem classificado na objetiva.</li></ul></section>
      <section><h2>Questões e pontos</h2><p class="intro">Mude aqui quando sair o novo edital. Os pesos e os mínimos se ajustam.</p>
        <table class="pesos"><thead><tr><th>Matéria</th><th>Questões</th><th>Pontos por questão</th></tr></thead><tbody>${lista(materiasComPeso(dados), m => `<tr data-k="${m.id}"><th scope="row">${etiqueta(m.id)} ${esc(m.nome)}</th><td><input type="number" id="q-${m.id}" aria-label="Questões de ${esc(m.nome)}" inputmode="numeric" min="0" max="200" value="${m.q}" data-muda="peso" data-mat="${m.id}" data-campo="q"></td><td><input type="number" id="p-${m.id}" aria-label="Pontos por questão de ${esc(m.nome)}" inputmode="decimal" min="0" max="20" step="0.1" value="${m.p}" data-muda="peso" data-mat="${m.id}" data-campo="p"></td></tr>`)}</tbody></table>
        <label class="curto"><span>Nota de corte, em %</span><input type="number" id="cfg-corte" inputmode="numeric" min="0" max="100" value="${numero(corte * 100).replace(",", ".")}" data-muda="corte"></label></section>
    </div><div>
      <section><h2>Ordem de desempate</h2><p class="intro">Depois da prioridade legal para maiores de 60 anos:</p><ol class="ordem">${lista(DESEMPATE, d => `<li>${esc(d)}</li>`)}</ol></section>
      <section><h2>Dicas para priorizar</h2><ul class="texto">${lista(DICAS, d => `<li>${esc(d)}</li>`)}</ul></section>
      <section><h2>Fontes</h2><ul class="texto links">${lista(FONTES, f => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nome)} ${icone("fora")}</a></li>`)}</ul></section>
      <section><h2>Como usar o site</h2><ul class="texto"><li>Em Hoje, toque em Começar. Ao encerrar, informe questões e acertos e marque a etapa que terminou.</li>
        <li>Cada tópico tem quatro etapas: teoria, questões, Revisão 1 e Revisão 2. Com as quatro prontas, a linha fica verde.</li>
        <li>O acerto fica vermelho abaixo de 60%, amarelo de 60% a 79% e verde a partir de 80%.</li>
        <li>Esqueceu de ligar o cronômetro? Use Lançar estudo à mão. Errou o tempo? Use Corrigir, no Resumo ou no calendário.</li></ul></section>
      <section><h2>Ajustes</h2><div class="lado-a-lado"><label class="curto"><span>Revisão 1, dias depois da teoria</span><input type="number" id="cfg-r1" inputmode="numeric" min="1" max="60" value="${ajuste(dados, "r1")}" data-muda="config" data-campo="r1"></label><label class="curto"><span>Revisão 2, dias depois da teoria</span><input type="number" id="cfg-r2" inputmode="numeric" min="2" max="180" value="${ajuste(dados, "r2")}" data-muda="config" data-campo="r2"></label></div>
        <label class="marca"><input type="checkbox" id="cfg-som" data-muda="config" data-campo="som"${ajuste(dados, "som") ? " checked" : ""}><span>Tocar um som quando o tempo do cronômetro acabar</span></label></section>
      <section><h2>Seus dados</h2><p class="intro">Seus estudos ficam salvos só neste navegador. Baixe uma cópia de vez em quando. Para continuar em outro aparelho, abra o site nele e restaure a cópia.</p>
        <input type="file" id="copia" data-muda="restaurar" aria-label="Arquivo da cópia" hidden>
        <p class="acoes">${botao("baixarCopia", icone("baixar") + "Baixar cópia", "", "medio")}${botao("escolherCopia", "Restaurar cópia", "", "medio")}</p>
        <p class="intro">A planilha é para ler no Excel: resumo, tópicos, anotações, sessões e grade.</p>
        <p class="acoes">${botao("exportar", icone("baixar") + "Baixar planilha", "", "medio")}</p></section>
    </div></div>`;
}

/* ---------- Caixas (janelas por cima da tela) ---------- */

const topoCaixa = titulo =>
  `<header class="topo-caixa"><h2 id="titulo-caixa">${titulo}</h2>${botao("fecharCaixa", icone("fechar"), 'aria-label="Fechar"', "redondo claro")}</header>`;
const campoTempo = min =>
  `<div class="lado-a-lado"><label class="curto"><span>Horas</span><input type="number" name="h" id="f-h" inputmode="numeric" min="0" max="23" value="${Math.floor(min / 60)}" data-solto></label><label class="curto"><span>Minutos</span><input type="number" name="m" id="f-m" inputmode="numeric" min="0" max="59" value="${min % 60}" data-solto></label></div>`;
const campoQuestoes = (q = "", c = "") =>
  `<div class="lado-a-lado"><label class="curto"><span>Questões feitas</span><input type="number" name="q" id="f-q" inputmode="numeric" min="0" max="999" value="${q || ""}" data-solto></label><label class="curto"><span>Acertos</span><input type="number" name="c" id="f-c" inputmode="numeric" min="0" max="999" value="${q ? c : ""}" data-solto></label></div>`;
const campoEtapas = (t, ativ) =>
  !t
    ? ""
    : `<fieldset class="concluiu"><legend>Concluiu alguma etapa deste tópico?</legend>${
        lista(
          ETAPAS.filter(
            e => !t[e.id] && (e.id === "rev1" ? t.teoria : e.id === "rev2" ? t.rev1 : true)
          ),
          e =>
            `<label class="marca"><input type="checkbox" name="etapa" value="${e.id}" data-solto><span>${{ teoria: "Terminei a teoria", questoes: "Terminei as questões", rev1: "Fiz a Revisão 1", rev2: "Fiz a Revisão 2" }[e.id]}</span></label>`
        ) || `<p class="nota">As quatro etapas já estão marcadas.</p>`
      }</fieldset>`;
const erroForm = x => se(x.erro, `<p class="erro" role="alert">${esc(x.erro)}</p>`);

const CAIXAS = {
  fim({ dados, topicos }, x) {
    const c = dados.cron,
      t = topicos[c.top],
      min = Math.round(x.seg / 60);
    return (
      topoCaixa("Encerrar sessão") +
      `<form data-envia="fim"><p class="de-que">${etiqueta(c.mat)}<b>${esc(t ? t.nome : nomeMateria(c.mat))}</b></p>
      ${se(x.esqueceu, `<p class="esqueceu">Passou bastante do normal. Se você esqueceu o cronômetro ligado, corrija o tempo abaixo.</p>`)}
      ${campoTempo(min)}${campoQuestoes()}${campoEtapas(t)}${erroForm(x)}
      <p class="acoes"><button class="forte">Salvar sessão</button>${botao("voltarEstudo", "Voltar ao estudo", "", "medio")}${x.certeza ? `<span class="certeza">Descartar sem salvar? ${botao("descartarCron", "Sim, descartar", "", "leve perigo")}</span>` : botao("pedirDescarte", "Descartar", "", "leve")}</p></form>`
    );
  },
  sessao({ dados, topicos }, x) {
    const t = topicos[x.top],
      comTopico = ehMateria(x.mat);
    return (
      topoCaixa(x.id ? "Corrigir sessão" : "Lançar estudo à mão") +
      `<form data-envia="sessao">
      <div class="lado-a-lado"><label><span>Dia</span><input type="date" name="data" id="f-data" value="${x.data}" max="${hoje()}" required data-solto></label><label><span>Matéria</span><select name="mat" id="f-mat" data-muda="caixaMat">${opcoesMaterias(x.mat, true)}</select></label></div>
      ${se(
        comTopico,
        `<label><span>Tópico</span><select name="top" id="f-top" data-muda="caixaTop">${opcoesTopicos(dados, x.mat, x.top, "Sem tópico definido")}</select></label>
      <label><span>Atividade</span><select name="ativ" id="f-ativ" data-muda="caixaAtiv">${lista(["teoria", "questoes", "revisao"], a => opcao(a, maiuscula(nomeAtividade(a)), x.ativ))}</select></label>`
      )}
      ${campoTempo(Math.round((x.seg ?? 0) / 60))}${campoQuestoes(x.q, x.c)}${x.id ? "" : campoEtapas(t)}${erroForm(x)}
      <p class="acoes"><button class="forte">Salvar</button>${x.id ? botao("apagarSessao", "Apagar sessão", "", "leve perigo") : ""}</p></form>`
    );
  },
  topico(ctx, x) {
    const { dados, ap, topicos } = ctx,
      t = topicos[x.top];
    if (!t) return "";
    const a = ap.topico[t.id],
      f = acerto(a),
      r = revisaoMarcada(t, dados),
      minhas = ap.sessoes.filter(s => s.top === t.id);
    return (
      topoCaixa(esc(t.nome)) +
      `<p class="de-que">${etiqueta(t.m)}<span>${esc(nomeMateria(t.m))}, item ${esc(t.item)}${t.g && GRUPOS_TI[t.g] ? ", " + esc(GRUPOS_TI[t.g]) : ""}</span></p>
      <p class="acoes">${botao("estudarTopico", icone("tocar") + "Estudar agora", `data-top="${esc(t.id)}"`, "forte")}${botao("lancar", "Lançar à mão", `data-top="${esc(t.id)}" data-data="${hoje()}"`, "medio")}</p>
      <ul class="etapas">${lista(ETAPAS, e => {
        const marcada = r?.etapa === e.id;
        return `<li data-k="${e.id}"><button type="button" class="bolha${se(marcada && r.data <= hoje(), " vence")}" aria-pressed="${!!t[e.id]}" data-acao="etapa" data-top="${esc(t.id)}" data-etapa="${e.id}" aria-label="${e.nome}">${e.letra}</button><span class="quem"><b>${e.nome}</b><small>${t[e.id] ? "" : marcada ? (r.data <= hoje() ? "venceu " : "marcada para ") + dataRelativa(r.data) : e.id.startsWith("rev") && !t.teoria ? "a data aparece quando você concluir a teoria" : e.id === "rev2" && !t.rev1 ? "a data aparece depois da Revisão 1" : "não feita"}</small></span>
          ${t[e.id] ? `<input type="date" id="quando-${e.id}" aria-label="Data em que você concluiu: ${e.nome}" value="${t[e.id]}" max="${hoje()}" data-muda="dataEtapa" data-top="${esc(t.id)}" data-etapa="${e.id}">` : marcada ? botao("adiar", "Adiar", `data-top="${esc(t.id)}" data-etapa="${e.id}"`, "leve") : ""}</li>`;
      })}</ul>
      <p class="numeros-topico"><span><b>${duracao((a?.seg ?? 0) / 60)}</b> de estudo</span><span>${f === null ? "Nenhuma questão registrada" : `${acertos(f)} em ${plural(a.q, "questão", "questões")}`}</span></p>
      ${caderno(t, dados)}
      ${se(minhas.length, `<h3>Sessões deste tópico</h3><ul class="sessoes">${lista(minhas.slice(0, 20), s => linhaSessao(s, topicos))}</ul>`)}
      <p class="acoes">${botao("editarTopico", "Mudar nome", `data-top="${esc(t.id)}"`, "leve")}${botao("arquivar", t.arquivado ? "Trazer de volta" : "Arquivar tópico", `data-top="${esc(t.id)}"`, "leve")}</p>`
    );
  },
  editarTopico({ topicos }, x) {
    const t = topicos[x.top];
    return (
      topoCaixa(t ? "Mudar tópico" : "Novo tópico") +
      `<form data-envia="topico">
      ${t ? "" : `<label><span>Matéria</span><select name="mat" id="f-mat" data-muda="caixaMat">${lista(MATERIAS, m => opcao(m.id, m.nome, x.mat))}</select></label>${se(x.mat === "TI", `<label><span>Grupo</span><select name="g" id="f-g" data-solto>${lista(Object.entries(GRUPOS_TI), ([g, n]) => opcao(g, n, ""))}</select></label>`)}`}
      <div class="item-nome"><label class="curto"><span>Item</span><input name="item" id="f-item" value="${esc(t?.item ?? "")}" placeholder="7.1" maxlength="8" data-solto></label><label><span>Nome do tópico</span><input name="nome" id="f-nome" value="${esc(t?.nome ?? "")}" required maxlength="300" data-solto></label></div>
      <p class="acoes"><button class="forte">Salvar tópico</button></p></form>`
    );
  },
  bloco(ctx, x) {
    const { dados, ap, vivo } = ctx,
      est = comSugestoes(
        dados,
        estadoDoDia(dados, x.data, ap, x.data === hoje() ? vivo : null),
        ap
      ),
      b = est.blocos.find(y => y.id === x.id);
    if (!b) return "";
    const escolhido = dados.dias[x.data]?.escolhas?.[b.id] ?? "";
    return (
      topoCaixa(`${esc(nomeMateria(b.mat))}, ${duracao(b.min)}`) +
      `<p class="de-que">${etiqueta(b.mat)}<span>${maiuscula(dataLonga(x.data))}</span></p>
      ${se(ehMateria(b.mat), `<label><span>Tópico desta sessão</span><select id="f-escolha" data-muda="escolhaBloco" data-data="${x.data}" data-id="${esc(b.id)}">${opcoesTopicos(dados, b.mat, escolhido, "Sugestão: " + (b.sugestao && !escolhido ? b.sugestao.t.nome : "próximo do edital"))}</select></label>`)}
      <p class="acoes pilha">${se(x.data === hoje(), botao("comecarBloco", icone("tocar") + "Começar", `data-data="${x.data}" data-id="${esc(b.id)}"`, "forte"))}${se(x.data <= hoje() && b.mat !== "LI", botao("lancar", "Já estudei, lançar à mão", `data-data="${x.data}" data-mat="${b.mat}" data-top="${esc(b.sugestao?.t.id ?? "")}" data-min="${Math.round(b.min - b.feito)}"`, "medio"))}${se(b.mat !== "LI", botao("remarcar", "Mudar de dia", `data-data="${x.data}" data-id="${esc(b.id)}" data-min="${Math.round(b.min - b.feito)}"`, "medio"))}${botao("tirarBloco", x.data === hoje() ? "Tirar de hoje" : "Tirar deste dia", `data-data="${x.data}" data-id="${esc(b.id)}"`, "leve")}</p>`
    );
  },
  mudar({ dados }, x) {
    const b = blocoOriginal(dados, x.data, x.id),
      livres = diasComFolga(dados)
        .filter(d => d.data !== x.data)
        .slice(0, 2),
      dia = hoje();
    const rapidos = [dia, somaDias(dia, 1)].filter(d => d !== x.data);
    return (
      topoCaixa("Remarcar sessão") +
      `<p class="de-que">${etiqueta(b.mat)}<span>${esc(nomeMateria(b.mat))}, ${duracao(x.min)}, de ${dataRelativa(x.data)}</span></p>
      <p class="acoes pilha">${lista(livres, d => botao("mudarPara", `${maiuscula(dataRelativa(d.data))}, no horário livre (${duracao(d.livre)})`, `data-para="${d.data}"`, "medio"))}${lista(
        rapidos.filter(d => !livres.some(l => l.data === d)),
        d =>
          botao(
            "mudarPara",
            `${maiuscula(dataRelativa(d))}, além do que já tem`,
            `data-para="${d}"`,
            "medio"
          )
      )}</p>
      <form data-envia="mudar" class="linha-form"><label><span>Outro dia</span><input type="date" name="para" id="f-para" min="${dia}" required data-solto></label><button class="medio">Remarcar</button></form>`
    );
  },
  grade({ dados }, x) {
    const grade = gradeEm(dados, hoje()),
      b = x.i === null ? { mat: "TI", min: 60, hora: "" } : grade["d" + x.dia][x.i],
      n = (grade["d" + x.dia] ?? []).length;
    if (!b) return "";
    return (
      topoCaixa(x.i === null ? "Nova sessão na grade" : "Mudar sessão da grade") +
      `<form data-envia="grade">
      <div class="lado-a-lado"><label><span>Matéria</span><select name="mat" id="f-mat" data-solto>${opcoesMaterias(b.mat)}</select></label><label><span>Dia da semana</span><select name="dia" id="f-dia" data-solto>${lista(ORDEM_SEMANA, d => opcao(d, maiuscula(DIAS[d]), x.dia))}</select></label></div>
      <div class="lado-a-lado"><label class="curto"><span>Duração em minutos</span><input type="number" name="min" id="f-min" inputmode="numeric" min="10" max="600" step="5" value="${b.min}" required data-solto></label><label class="curto"><span>Horário, se quiser</span><input type="time" name="hora" id="f-hora" value="${esc(b.hora ?? "")}" data-solto></label></div>
      ${se(
        x.i !== null && n > 1,
        `<label class="curto"><span>Posição no dia</span><select name="pos" id="f-pos" data-solto>${lista(
          Array.from({ length: n }, (_, i) => i),
          i => opcao(i, `${i + 1}ª sessão`, x.i)
        )}</select></label>`
      )}
      <p class="acoes"><button class="forte">Salvar</button>${x.i === null ? "" : botao("apagarGrade", "Tirar da grade", "", "leve perigo")}</p></form>`
    );
  },
  horarios({ dados }) {
    const tem = ORDEM_SEMANA.some(d => (gradeEm(dados, hoje())["d" + d] ?? []).some(b => b.hora));
    return (
      topoCaixa("Horários da grade") +
      `<form data-envia="horarios"><p class="nota">O site calcula a hora de cada sessão, em todos os dias. Depois você pode mudar uma por uma.</p>
      <div class="lado-a-lado"><label class="curto"><span>Começo do estudo</span><input type="time" name="inicio" id="f-inicio" value="08:00" required data-solto></label><label class="curto"><span>Intervalo entre sessões, em minutos</span><input type="number" name="intervalo" id="f-intervalo" inputmode="numeric" min="0" max="120" value="10" data-solto></label></div>
      <div class="lado-a-lado"><label class="curto"><span>Almoço, por volta de</span><input type="time" name="almoco" id="f-almoco" value="12:00" data-solto></label><label class="curto"><span>Duração do almoço, em minutos</span><input type="number" name="almocoMin" id="f-almocoMin" inputmode="numeric" min="0" max="240" value="60" data-solto></label></div>
      <p class="acoes"><button class="forte">Calcular horários</button>${se(tem, botao("semHorarios", "Tirar os horários", "", "leve"))}</p></form>`
    );
  },
  copiar() {
    return (
      topoCaixa("Copiar um dia para outros") +
      `<form data-envia="copiar"><label><span>Copiar as sessões de</span><select name="de" id="f-de" data-solto>${lista(ORDEM_SEMANA, d => opcao(d, maiuscula(DIAS[d]), 1))}</select></label>
      <fieldset><legend>Para estes dias (o que houver neles é trocado)</legend><div class="chips">${lista(ORDEM_SEMANA, d => `<label class="chip"><input type="checkbox" name="para" value="${d}" data-solto>${maiuscula(DIAS[d])}</label>`)}</div></fieldset><p class="acoes"><button class="forte">Copiar</button></p></form>`
    );
  },
  extra(ctx, x) {
    return (
      topoCaixa("Planejar sessão") +
      `<form data-envia="extra"><p class="de-que"><span>${maiuscula(dataLonga(x.data))}</span></p><label><span>Matéria</span><select name="mat" id="f-mat" data-solto>${opcoesMaterias("TI", true)}</select></label>
      <div class="lado-a-lado"><label class="curto"><span>Duração em minutos</span><input type="number" name="min" id="f-min" inputmode="numeric" min="10" max="600" step="5" value="60" required data-solto></label><label class="curto"><span>Horário, se quiser</span><input type="time" name="hora" id="f-hora" data-solto></label></div><p class="acoes"><button class="forte">Planejar</button></p></form>`
    );
  },
  trocar({ dados }, x) {
    return (
      topoCaixa("Trocar o que está estudando") +
      `<form data-envia="trocar"><label><span>Matéria</span><select name="mat" id="f-mat" data-muda="caixaMat">${opcoesMaterias(x.mat, true)}</select></label>
      ${se(ehMateria(x.mat), `<label><span>Tópico</span><select name="top" id="f-top" data-muda="caixaTop">${opcoesTopicos(dados, x.mat, x.top, "Sem tópico definido")}</select></label><label><span>Atividade</span><select name="ativ" id="f-ativ" data-muda="caixaAtiv">${lista(["teoria", "questoes", "revisao"], a => opcao(a, maiuscula(nomeAtividade(a)), x.ativ))}</select></label>`)}
      <p class="nota">O tempo já contado continua valendo.</p><p class="acoes"><button class="forte">Trocar</button></p></form>`
    );
  }
};

// Procura a sessão planejada mesmo que ela já tenha sido remarcada em parte
function blocoOriginal(dados, data, id) {
  return (
    dados.dias[data]?.extras?.[id] ??
    (gradeEm(dados, data)["d" + diaDaSemana(data)] ?? []).find(b => b.id === id) ?? {
      mat: "TI",
      min: 0
    }
  );
}
