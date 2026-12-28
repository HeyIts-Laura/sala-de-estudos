/* ------------------------------------------------------------------
   regras.js: as contas da sala de estudos.
   Aqui só há funções "puras": recebem os dados e devolvem um resultado,
   sem mexer na tela nem no banco. Por isso dá para testar cada uma.

   Formato dos dados (vem do banco.js):
   dados.config   { inicio, prova, r1, r2, foco, pausa, som, pesos, corte }
   dados.grade    { versoes: { "2026-12-28": { d1: [bloco, ...], ... } } }
   dados.topicos  { "TI-2.4": { teoria, questoes, rev1, rev2, notas, links } }
   dados.dias     { "2026-12-28": { sessoes, folga, ajustes, extras, escolhas } }
   ------------------------------------------------------------------ */

if (typeof module !== "undefined") Object.assign(globalThis, require("./edital.js"));

/* ---------- Datas: sempre texto "AAAA-MM-DD", no fuso do aparelho ---------- */

const doisDigitos = n => String(n).padStart(2, "0");
const textoData = d =>
  d.getFullYear() + "-" + doisDigitos(d.getMonth() + 1) + "-" + doisDigitos(d.getDate());
const lerData = s => {
  const [a, m, d] = s.split("-").map(Number);
  return new Date(a, m - 1, d, 12);
};
const hoje = () => textoData(new Date());
const somaDias = (s, n) => {
  const d = lerData(s);
  d.setDate(d.getDate() + n);
  return textoData(d);
};
const diaDaSemana = s => lerData(s).getDay(); // 0 = domingo
const segundaDe = s => somaDias(s, -((diaDaSemana(s) + 6) % 7)); // a semana começa na segunda
const diasEntre = (a, b) => Math.round((lerData(b) - lerData(a)) / 864e5);

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro"
];
const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];
const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);

const dataCurta = s => {
  const [, m, d] = s.split("-");
  return d + "/" + m;
};
const dataMedia = s => DIAS_CURTOS[diaDaSemana(s)] + ", " + dataCurta(s);
const dataLonga = s => {
  const d = lerData(s);
  return DIAS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()];
};
function dataRelativa(s, base = hoje()) {
  const n = diasEntre(base, s);
  return n === 0 ? "hoje" : n === 1 ? "amanhã" : n === -1 ? "ontem" : dataMedia(s);
}

/* ---------- Números do jeito brasileiro ---------- */

const numero = (n, casas = 2) =>
  Number(n).toLocaleString("pt-BR", { maximumFractionDigits: casas });
const porcento = (f, casas = 0) => numero(f * 100, casas) + "%";
function duracao(minutos) {
  // 510 vira "8h30"
  const t = Math.round(minutos),
    h = Math.floor(t / 60),
    m = t % 60;
  return h === 0 ? (m === 0 ? "0h" : m + " min") : h + "h" + (m ? doisDigitos(m) : "");
}
function relogio(segundos) {
  // 3725 vira "1:02:05"
  const s = Math.max(0, Math.floor(segundos)),
    h = Math.floor(s / 3600);
  return (
    (h ? h + ":" + doisDigitos(Math.floor(s / 60) % 60) : Math.floor(s / 60)) +
    ":" +
    doisDigitos(s % 60)
  );
}
const plural = (n, um, varios) => numero(n) + " " + (n === 1 ? um : varios);
const semAcento = s =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/* ---------- Matérias, pesos e tópicos ---------- */

const PADRAO = { r1: 7, r2: 30, foco: 25, pausa: 5, som: true, modo: "duracao" };
const ajuste = (dados, chave) => dados.config?.[chave] ?? PADRAO[chave];
const TODAS = [...MATERIAS, ...EXTRAS];
const nomeMateria = id => TODAS.find(m => m.id === id)?.nome ?? id;
const ehMateria = id => MATERIAS.some(m => m.id === id);

function materiasComPeso(dados) {
  const lista = MATERIAS.map(m => {
    const p = dados.config?.pesos?.[m.id] ?? {};
    const q = p.q ?? m.q,
      pq = p.p ?? m.p;
    return { ...m, q, p: pq, pontos: q * pq };
  });
  const total = lista.reduce((s, m) => s + m.pontos, 0);
  return lista.map(m => ({ ...m, peso: total ? m.pontos / total : 0 }));
}

// Junta o tópico do edital com o que você marcou, anotou ou mudou nele
function listaTopicos(dados, comArquivados = false) {
  const salvos = dados.topicos ?? {};
  const lista = TOPICOS_BASE.map(b => ({
    ...b,
    ...salvos[b.id],
    id: b.id,
    m: b.m,
    g: b.g,
    ordem: b.ordem,
    item: salvos[b.id]?.item ?? b.item,
    nome: salvos[b.id]?.nome ?? b.nome
  }));
  for (const [id, t] of Object.entries(salvos))
    if (t?.novo) lista.push({ ...t, id, m: t.m, g: t.g ?? null });
  return lista.filter(t => comArquivados || !t.arquivado).sort((a, b) => a.ordem - b.ordem);
}
const ETAPAS = [
  { id: "teoria", letra: "T", nome: "Teoria" },
  { id: "questoes", letra: "Q", nome: "Questões" },
  { id: "rev1", letra: "1", nome: "Revisão 1" },
  { id: "rev2", letra: "2", nome: "Revisão 2" }
];
const concluido = t => ETAPAS.every(e => t[e.id]);
const comecou = (t, ap) => ETAPAS.some(e => t[e.id]) || !!ap.topico[t.id];

/* ---------- Apuração: soma todas as sessões de estudo ---------- */

const zero = () => ({ seg: 0, q: 0, c: 0, n: 0, ultima: "" });
function apurar(dados) {
  const ap = { topico: {}, materia: {}, dia: {}, total: zero(), sessoes: [] };
  for (const [data, dia] of Object.entries(dados.dias ?? {})) {
    for (const [id, s] of Object.entries(dia?.sessoes ?? {})) {
      if (!s) continue; // sessão apagada
      ap.sessoes.push({ ...s, id, data });
      const doDia = (ap.dia[data] ??= { ...zero(), mat: {}, lista: [] });
      doDia.lista.push(s);
      doDia.mat[s.mat] = (doDia.mat[s.mat] ?? 0) + s.seg;
      const somar = [ap.total, doDia, (ap.materia[s.mat] ??= zero())];
      if (s.top) somar.push((ap.topico[s.top] ??= zero()));
      for (const x of somar) {
        x.seg += s.seg;
        x.q += s.q || 0;
        x.c += s.c || 0;
        x.n++;
        if (data > x.ultima) x.ultima = data;
      }
    }
  }
  const momento = s => s.inicio || s.criada || 0; // a mais recente primeiro
  ap.sessoes.sort((a, b) => b.data.localeCompare(a.data) || momento(b) - momento(a));
  for (const d of Object.values(ap.dia)) d.lista.sort((a, b) => momento(a) - momento(b));
  return ap;
}
// Acertos sobre o total de questões, e não a média das porcentagens
const acerto = x => (x && x.q > 0 ? x.c / x.q : null);
const faixaAcerto = f => (f === null ? "" : f < 0.6 ? "ruim" : f < 0.8 ? "regular" : "bom");

/* ---------- Revisões com data ---------- */

function revisaoMarcada(t, dados) {
  if (!t.teoria) return null;
  const r1 = ajuste(dados, "r1"),
    r2 = ajuste(dados, "r2");
  if (!t.rev1) return { etapa: "rev1", data: t.adia1 || somaDias(t.teoria, r1) };
  if (!t.rev2) {
    const pelaTeoria = somaDias(t.teoria, r2),
      depoisDaPrimeira = somaDias(t.rev1, r1);
    return {
      etapa: "rev2",
      data: t.adia2 || (pelaTeoria > depoisDaPrimeira ? pelaTeoria : depoisDaPrimeira)
    };
  }
  return null;
}
function revisoesAte(dados, data) {
  return listaTopicos(dados)
    .map(t => ({ t, ...revisaoMarcada(t, dados) }))
    .filter(r => r.data && r.data <= data)
    .sort((a, b) => a.data.localeCompare(b.data) || a.t.ordem - b.t.ordem);
}

/* ---------- O plano de cada dia ---------- */

// Cada mudança na grade cria uma versão com data. Assim o passado
// continua mostrando a grade que valia naquela época.
function gradeEm(dados, data) {
  const versoes = dados.grade?.versoes ?? {};
  const vale = Object.keys(versoes)
    .filter(d => d <= data && versoes[d])
    .sort()
    .pop();
  return vale ? versoes[vale] : GRADE_INICIAL;
}
const inicioDoUso = dados => dados.config?.inicio ?? hoje();

function planoDoDia(dados, data) {
  if (data < inicioDoUso(dados)) return [];
  const dia = dados.dias?.[data] ?? {};
  const base = dia.folga ? [] : (gradeEm(dados, data)["d" + diaDaSemana(data)] ?? []);
  const extras = Object.entries(dia.extras ?? {})
    .filter(([, b]) => b)
    .map(([id, b]) => ({ ...b, id, extra: true }));
  let repor = extras.filter(b => b.de).reduce((s, b) => s + b.min, 0);
  const blocos = [];
  for (const b of [...base, ...extras]) {
    const aj = dia.ajustes?.[b.id] ?? {}; // { tira, descarta, min e para (remarcado) }
    if (aj.tira) continue;
    const novo = { ...b };
    if (aj.min) {
      novo.min -= aj.min;
      novo.movido = aj;
    }
    if (aj.descarta) novo.descartado = true;
    if (b.mat === "LI" && repor > 0) {
      // o que foi remarcado para cá ocupa o horário livre
      const usa = Math.min(repor, novo.min);
      novo.min -= usa;
      repor -= usa;
    }
    if (novo.min > 0) blocos.push(novo);
  }
  return blocos.length && blocos.every(b => b.hora)
    ? blocos.sort((a, b) => a.hora.localeCompare(b.hora))
    : blocos;
}

// Distribui os minutos estudados no dia entre as sessões planejadas da
// mesma matéria. O que passar do planejado preenche o horário livre.
function estadoDoDia(dados, data, ap, vivo = null) {
  const sobra = {}; // sessões do dia, por matéria, em ordem
  for (const x of [...(ap.dia[data]?.lista ?? []), ...(vivo ? [vivo] : [])])
    (sobra[x.mat] ??= []).push({ seg: x.seg, top: x.top });
  const estudado =
    Object.values(sobra)
      .flat()
      .reduce((s, x) => s + x.seg, 0) / 60;
  const blocos = planoDoDia(dados, data).map(b => ({ ...b, seg: 0, tops: [] }));
  const usar = (b, mat) => {
    for (const x of sobra[mat] ?? []) {
      const parte = Math.min(x.seg, b.min * 60 - b.seg);
      if (parte <= 0) continue;
      x.seg -= parte;
      b.seg += parte;
      if (x.top && parte >= 300 && !b.tops.includes(x.top)) b.tops.push(x.top);
    }
  };
  for (const b of blocos) if (b.mat !== "LI") usar(b, b.mat);
  for (const b of blocos) if (b.mat === "LI") for (const mat in sobra) usar(b, mat);
  for (const b of blocos) {
    b.feito = b.seg / 60;
    b.situacao = b.feito >= b.min * 0.9 ? "feito" : b.feito >= 1 ? "parcial" : "aberto";
  }
  const planejado = blocos.reduce((s, b) => s + b.min, 0);
  const cumprido = blocos.reduce((s, b) => s + b.feito, 0);
  return { data, blocos, planejado, estudado, alem: Math.max(0, estudado - cumprido) };
}

// O que ficou para trás nos últimos 14 dias
function pendencias(dados, ap, base = hoje()) {
  const lista = [];
  let d = somaDias(base, -14);
  if (d < inicioDoUso(dados)) d = inicioDoUso(dados);
  for (; d < base; d = somaDias(d, 1)) {
    for (const b of estadoDoDia(dados, d, ap).blocos) {
      const falta = Math.round(b.min - b.feito);
      if (b.mat !== "LI" && !b.descartado && b.situacao !== "feito" && falta >= 10)
        lista.push({ ...b, data: d, falta });
    }
  }
  return lista;
}

// Próximos dias com horário livre para atrasos
function diasComFolga(dados, base = hoje(), quantos = 21) {
  const lista = [];
  for (let i = 0; i < quantos; i++) {
    const d = somaDias(base, i),
      livre = planoDoDia(dados, d)
        .filter(b => b.mat === "LI")
        .reduce((s, b) => s + b.min, 0);
    if (livre) lista.push({ data: d, livre });
  }
  return lista;
}

/* ---------- Qual tópico estudar ---------- */

// Ordem: revisão vencida, o que ficou pela metade, o próximo do edital
// e, por último, tópicos prontos com acerto abaixo de 60%.
function filaDaMateria(dados, mat, data, ap) {
  const rev = [],
    meio = [],
    novos = [],
    reforco = [];
  for (const t of listaTopicos(dados)) {
    if (t.m !== mat) continue;
    const r = revisaoMarcada(t, dados),
      a = ap.topico[t.id];
    if (r && r.data <= data) rev.push({ t, ativ: "revisao", etapa: r.etapa, data: r.data });
    else if (t.teoria && !t.questoes) meio.push({ t, ativ: "questoes", peso: 0 });
    else if (!t.teoria && a) meio.push({ t, ativ: "teoria", peso: 1 });
    else if (!t.teoria) novos.push({ t, ativ: "teoria" });
    else if (acerto(a) !== null && acerto(a) < 0.6)
      reforco.push({ t, ativ: "questoes", f: acerto(a) });
  }
  rev.sort((a, b) => a.data.localeCompare(b.data));
  meio.sort((a, b) => a.peso - b.peso);
  reforco.sort((a, b) => a.f - b.f);
  return [...rev, ...meio, ...novos, ...reforco];
}

// Põe um tópico em cada sessão que ainda falta no dia
function comSugestoes(dados, estado, ap) {
  const filas = {},
    todos = Object.fromEntries(listaTopicos(dados).map(t => [t.id, t]));
  const escolhas = dados.dias?.[estado.data]?.escolhas ?? {};
  for (const b of estado.blocos) {
    if (!ehMateria(b.mat) || b.situacao === "feito") continue;
    const fila = (filas[b.mat] ??= filaDaMateria(dados, b.mat, estado.data, ap));
    const fixo = todos[escolhas[b.id]];
    if (fixo) {
      const i = fila.findIndex(x => x.t.id === fixo.id);
      b.sugestao =
        i >= 0 ? fila.splice(i, 1)[0] : { t: fixo, ativ: fixo.teoria ? "questoes" : "teoria" };
    } else b.sugestao = fila.shift() ?? null;
  }
  return estado;
}

/* ---------- Resumo (a aba Resumo da planilha) ---------- */

function resumo(dados, ap) {
  const topicos = listaTopicos(dados),
    linhas = materiasComPeso(dados).map(m => {
      const meus = topicos.filter(t => t.m === m.id),
        l = { ...m, n: meus.length, feitos: {}, f: {} };
      for (const e of ETAPAS) {
        l.feitos[e.id] = meus.filter(t => t[e.id]).length;
        l.f[e.id] = meus.length ? l.feitos[e.id] / meus.length : 0;
      }
      l.acerto = acerto(ap.materia[m.id]);
      return l;
    });
  const soma = f => linhas.reduce((s, l) => s + f(l), 0);
  const n = soma(l => l.n),
    pontos = soma(l => l.pontos);
  const total = { q: soma(l => l.q), pontos, n, f: {}, acerto: acerto(ap.total) },
    ponderado = {};
  for (const e of ETAPAS) {
    total.f[e.id] = n ? soma(l => l.feitos[e.id]) / n : 0;
    ponderado[e.id] = pontos ? soma(l => l.f[e.id] * l.pontos) / pontos : 0;
  }
  return { linhas, total, ponderado, prontos: topicos.filter(concluido).length };
}
function notasDeCorte(dados) {
  const corte = dados.config?.corte ?? PROVA.corte,
    ms = materiasComPeso(dados);
  const pontos = b => ms.filter(m => !b || m.bloco === b).reduce((s, m) => s + m.pontos, 0);
  return [
    ["Conhecimentos Básicos", "Básicos"],
    ["Conhecimentos Específicos", "Específicos"],
    ["Total da prova objetiva", null]
  ].map(([nome, b]) => ({ nome, pontos: pontos(b), minimo: pontos(b) * corte }));
}
// Põe hora em cada sessão da grade, com intervalo e almoço (tudo em minutos)
const emMinutos = hora => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};
const emHora = min => doisDigitos(Math.floor(min / 60) % 24) + ":" + doisDigitos(min % 60);
function comHorarios(blocos, { inicio, intervalo = 10, almoco = null, almocoMin = 60 }) {
  let t = inicio,
    fimAnterior = inicio,
    almocou = almoco === null || almoco <= inicio;
  return blocos.map(b => {
    if (!almocou && t + b.min / 2 > almoco) {
      t = Math.max(almoco, fimAnterior) + almocoMin;
      almocou = true;
    }
    const novo = { ...b, hora: emHora(t) };
    fimAnterior = t + b.min;
    t = fimAnterior + intervalo;
    return novo;
  });
}
function horasDaGrade(grade) {
  const h = {};
  for (const d of ORDEM_SEMANA)
    for (const b of grade["d" + d] ?? []) h[b.mat] = (h[b.mat] ?? 0) + b.min;
  return h;
}

/* ---------- Cronômetro: guarda horários, não segundos contados ---------- */

// Como a conta usa a hora em que você começou, ela continua certa com a
// tela apagada ou a página fechada.
function tempoCorrido(c, agora = Date.now()) {
  // em ms, já sem as pausas que você fez
  return (c.acumulado || 0) + (c.rodando ? Math.max(0, agora - c.desde) : 0);
}
function lerCronometro(c, agora = Date.now()) {
  const corrido = tempoCorrido(c, agora);
  if (c.modo !== "pomodoro") {
    const estudo = corrido / 1000,
      alvo = c.modo === "duracao" ? c.alvo * 60 : null;
    return {
      estudo,
      fase: "foco",
      mostra: alvo === null ? estudo : Math.abs(alvo - estudo),
      passou: alvo !== null && estudo >= alvo,
      alvo
    };
  }
  const foco = c.foco * 6e4,
    ciclo = foco + c.pausa * 6e4;
  const voltas = Math.floor(corrido / ciclo),
    dentro = corrido - voltas * ciclo,
    emFoco = dentro < foco;
  return {
    estudo: (voltas * foco + Math.min(dentro, foco)) / 1000,
    fase: emFoco ? "foco" : "pausa",
    volta: voltas + 1,
    mostra: Math.ceil((emFoco ? foco - dentro : ciclo - dentro) / 1000),
    falta: ciclo - dentro,
    passou: false,
    alvo: null
  };
}
// Passou demais do planejado, ou de 3 horas sem plano: talvez esqueceu ligado
const talvezEsqueceu = (c, estudo) =>
  estudo > (c.modo === "duracao" ? Math.max(c.alvo * 90, c.alvo * 60 + 1800) : 10800);

if (typeof module !== "undefined") {
  module.exports = {
    hoje,
    somaDias,
    diaDaSemana,
    segundaDe,
    diasEntre,
    dataCurta,
    dataMedia,
    dataLonga,
    dataRelativa,
    numero,
    porcento,
    duracao,
    relogio,
    plural,
    semAcento,
    materiasComPeso,
    listaTopicos,
    apurar,
    acerto,
    faixaAcerto,
    revisaoMarcada,
    revisoesAte,
    gradeEm,
    planoDoDia,
    estadoDoDia,
    pendencias,
    diasComFolga,
    filaDaMateria,
    comSugestoes,
    resumo,
    notasDeCorte,
    horasDaGrade,
    comHorarios,
    emMinutos,
    tempoCorrido,
    lerCronometro,
    talvezEsqueceu,
    concluido,
    comecou
  };
}
