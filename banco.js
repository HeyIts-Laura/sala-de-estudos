/* ------------------------------------------------------------------
   banco.js: guarda e busca os seus dados.

   Tudo fica no localStorage, um espaço que o navegador reserva para cada
   site. Ele funciona sem internet, mas não passa sozinho de um aparelho
   para outro. Para isso existem copia() e restaurar().

   Os dados são um objeto só, com cinco partes:
   config, grade, cron, topicos ("TI-2.4": {...}) e dias ("2026-12-28": {...}).
   ------------------------------------------------------------------ */

const Banco = (() => {
  const CHAVE = "sala-de-estudos";
  const VAZIO = { config: {}, grade: {}, cron: {}, topicos: {}, dias: {} };
  const situacao = { erro: null }; // null, "cheio" ou "bloqueado"
  let guardado = VAZIO;
  let avisar = () => {};

  const ehObjeto = x => x !== null && typeof x === "object" && !Array.isArray(x);

  // Junta uma mudança ao que já existe, sem apagar os outros campos
  function mesclar(antes, mudanca) {
    const r = { ...(ehObjeto(antes) ? antes : {}) };
    for (const k in mudanca) r[k] = ehObjeto(mudanca[k]) ? mesclar(r[k], mudanca[k]) : mudanca[k];
    return r;
  }

  /* ---------- Ler e salvar no navegador ---------- */

  function ler() {
    let texto = null;
    try {
      texto = localStorage.getItem(CHAVE);
      return texto ? { ...VAZIO, ...JSON.parse(texto) } : VAZIO;
    } catch {
      if (texto) guardarEstragado(texto);
      return guardado;
    }
  }
  // Se o texto salvo não puder ser lido, fica à parte em vez de ser apagado
  function guardarEstragado(texto) {
    try {
      localStorage.setItem(CHAVE + "-estragado", texto);
    } catch {
      /* sem espaço para guardar */
    }
  }

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(guardado));
      situacao.erro = null;
    } catch (e) {
      situacao.erro = /quota/i.test(e.name) ? "cheio" : "bloqueado";
    }
  }

  // Passa a usar estes dados: guarda, salva e avisa a tela
  function usar(dados) {
    guardado = dados;
    salvar();
    avisar();
  }

  // gravar("topicos/TI-2.4", { teoria: "2026-12-28" }) muda só esse campo
  function gravar(caminho, mudanca) {
    const [parte, id] = caminho.split("/");
    const atual = situacao.erro ? guardado : ler(); // lê de novo: outra aba pode ter mudado algo
    usar(mesclar(atual, { [parte]: id ? { [id]: mudanca } : mudanca }));
  }

  /* ---------- Cópia dos dados em arquivo ---------- */

  // O cronômetro ligado fica de fora: ele só faz sentido no aparelho em que está
  function copia() {
    const { cron, ...dados } = guardado;
    return JSON.stringify({ site: CHAVE, versao: 1, feita: hoje(), dados }, null, 1);
  }

  // Um arquivo pode vir estragado ou mexido por outra pessoa. Só entra o que
  // tem o formato certo: texto livre nos campos de texto, e o resto sem símbolos.
  const TEXTO_LIVRE = ["notas", "nome", "item", "n"];
  function limpar(valor, campo = "") {
    if (Array.isArray(valor)) return valor.map(v => limpar(v)).filter(v => v !== undefined);
    if (ehObjeto(valor)) {
      const r = {};
      for (const [k, v] of Object.entries(valor)) {
        const limpo = /^[\w.:-]{1,60}$/.test(k) && k !== "__proto__" ? limpar(v, k) : undefined;
        if (limpo !== undefined) r[k] = limpo;
      }
      return r;
    }
    if (typeof valor === "string") {
      if (campo === "u") return /^https?:\/\//i.test(valor) ? valor : undefined; // endereço de link
      return TEXTO_LIVRE.includes(campo) || /^[\w .:-]*$/.test(valor) ? valor : undefined;
    }
    return ["number", "boolean"].includes(typeof valor) || valor === null ? valor : undefined;
  }

  // Junta a cópia ao que já existe aqui e devolve o dia em que ela foi feita
  function restaurar(texto) {
    const { site, feita, dados } = JSON.parse(texto);
    if (site !== CHAVE || !ehObjeto(dados)) throw new Error("Não é uma cópia deste site");
    const { config = {}, grade = {}, topicos = {}, dias = {} } = limpar(dados);
    usar(mesclar(guardado, { config, grade, topicos, dias }));
    return /^\d{4}-\d\d-\d\d$/.test(feita) ? feita : hoje();
  }

  /* ---------- Começo ---------- */

  function iniciar(aoMudar) {
    avisar = aoMudar;
    guardado = ler();
    try {
      localStorage.setItem(CHAVE + "-teste", "1");
      localStorage.removeItem(CHAVE + "-teste");
    } catch {
      situacao.erro = "bloqueado";
    }
    // Com o site aberto em duas abas, uma fica sabendo do que a outra salvou
    addEventListener("storage", e => {
      if (e.key !== CHAVE && e.key !== null) return;
      guardado = ler();
      avisar();
    });
  }

  return { iniciar, dados: () => guardado, gravar, usar, copia, restaurar, situacao };
})();
