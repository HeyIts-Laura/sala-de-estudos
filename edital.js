/* ------------------------------------------------------------------
   edital.js: o conteúdo fixo da sala de estudos.
   Tudo aqui veio da planilha "Edital verticalizado BB, Agente de
   Tecnologia". O que você marca, anota ou cronometra NÃO fica neste
   arquivo: fica salvo no navegador (veja banco.js).
   ------------------------------------------------------------------ */

const PROVA = {
  titulo: "BB Escriturário, Agente de Tecnologia",
  base: "Edital nº 1, 2022/001 (Banco do Brasil / Cesgranrio), prova de 23/04/2023",
  corte: 0.5,      // aproveitamento mínimo em cada bloco e no total (item 7.1.4)
  redacao: 70      // nota mínima da redação, de 100
};

// q = número de questões, p = pontos por questão
const MATERIAS = [
  { id: "PT", nome: "Português", bloco: "Básicos", q: 10, p: 1.5 },
  { id: "IN", nome: "Inglês", bloco: "Básicos", q: 5, p: 1 },
  { id: "MA", nome: "Matemática", bloco: "Básicos", q: 5, p: 1.5 },
  { id: "AT", nome: "Atualidades", bloco: "Básicos", q: 5, p: 1 },
  { id: "ES", nome: "Estatística", bloco: "Específicos", q: 5, p: 1.5 },
  { id: "BA", nome: "Bancários", bloco: "Específicos", q: 5, p: 1.5 },
  { id: "TI", nome: "TI", bloco: "Específicos", q: 35, p: 1.5 },
];

// Não são matérias do edital, mas entram na grade e no cronômetro
const EXTRAS = [
  { id: "RE", nome: "Redação" },
  { id: "SI", nome: "Simulado" },
  { id: "LI", nome: "Livre para atrasos" }
];

// Os 36 tópicos de TI vêm em 6 grupos (o número antes do ponto no item)
const GRUPOS_TI = {
  1: "Aprendizado de máquina",
  2: "Banco de dados",
  3: "Big Data",
  4: "Mobile",
  5: "Estrutura de dados",
  6: "Linguagens e ferramentas"
};

// [matéria, item, tópico]. O item é texto de propósito: como número,
// 2.10 viraria 2.1 e os dois se misturariam.
const TOPICOS_BASE = [
  ["PT", "1", "Compreensão de textos"],
  ["PT", "2", "Ortografia oficial"],
  ["PT", "3", "Classe e emprego de palavras"],
  ["PT", "4", "Emprego do acento indicativo de crase"],
  ["PT", "5", "Sintaxe da oração e do período"],
  ["PT", "6", "Emprego dos sinais de pontuação"],
  ["PT", "7", "Concordância verbal e nominal"],
  ["PT", "8", "Regência verbal e nominal"],
  ["PT", "9", "Colocação dos pronomes oblíquos átonos (próclise, mesóclise e ênclise)"],
  ["IN", "1.1", "Vocabulário fundamental"],
  ["IN", "1.2", "Aspectos gramaticais básicos"],
  ["IN", "1.3", "Compreensão de textos"],
  ["MA", "1", "Números inteiros, racionais e reais; problemas de contagem"],
  ["MA", "2", "Sistema legal de medidas"],
  ["MA", "3", "Razões e proporções; divisão proporcional; regras de três simples e compostas; porcentagens"],
  ["MA", "4", "Lógica proposicional"],
  ["MA", "5", "Noções de conjuntos"],
  ["MA", "6", "Relações e funções; funções polinomiais, exponenciais e logarítmicas"],
  ["MA", "7", "Matrizes"],
  ["MA", "8", "Determinantes"],
  ["MA", "9", "Sistemas lineares"],
  ["MA", "10", "Sequências"],
  ["MA", "11", "Progressões aritméticas e geométricas"],
  ["AT", "1", "Os bancos na era digital: atualidade, tendências e desafios"],
  ["AT", "2", "Internet banking"],
  ["AT", "3", "Mobile banking"],
  ["AT", "4", "Open banking"],
  ["AT", "5", "Novos modelos de negócios"],
  ["AT", "6", "Fintechs, startups e big techs"],
  ["AT", "7", "Sistema de bancos-sombra (shadow banking)"],
  ["AT", "8", "Funções da moeda"],
  ["AT", "9", "Dinheiro na era digital: blockchain, bitcoin e demais criptomoedas"],
  ["AT", "10", "Marketplace"],
  ["AT", "11", "Correspondentes bancários"],
  ["AT", "12", "Arranjos de pagamentos"],
  ["AT", "13", "Sistema de pagamentos instantâneos (Pix)"],
  ["AT", "14", "Segmentação e interações digitais"],
  ["AT", "15", "Transformação digital no Sistema Financeiro"],
  ["ES", "1", "Representação tabular e gráfica"],
  ["ES", "2.1", "Medidas de tendência central e de posição (média, mediana, moda, mínimo e máximo)"],
  ["ES", "2.2", "Medidas de dispersão (amplitude, amplitude interquartil, variância, desvio padrão e coeficiente de variação)"],
  ["ES", "3", "Variáveis aleatórias e distribuição de probabilidade"],
  ["ES", "4", "Teorema de Bayes"],
  ["ES", "5", "Probabilidade condicional"],
  ["ES", "6", "População e amostra"],
  ["ES", "7", "Variância e covariância"],
  ["ES", "8", "Correlação linear simples"],
  ["ES", "9", "Distribuição binomial e distribuição normal"],
  ["ES", "10", "Noções de amostragem e inferência estatística"],
  ["BA", "1", "Sistema Financeiro Nacional: estrutura; órgãos normativos e instituições supervisoras, executoras e operadoras"],
  ["BA", "2", "Mercado financeiro e seus desdobramentos (mercados monetário, de crédito, de capitais e cambial)"],
  ["BA", "3", "Moeda e política monetária: políticas convencionais e não convencionais (Quantitative Easing); taxa Selic e operações compromissadas; depósitos remunerados dos bancos no Banco Central"],
  ["BA", "4", "Orçamento público, títulos do Tesouro Nacional e dívida pública"],
  ["BA", "5", "Produtos bancários: cartões de crédito e débito, crédito direto ao consumidor, crédito rural, poupança, capitalização, previdência, consórcio, investimentos e seguros"],
  ["BA", "6", "Noções de mercado de capitais"],
  ["BA", "7", "Noções de mercado de câmbio: instituições autorizadas a operar e operações básicas"],
  ["BA", "8", "Regimes de taxas de câmbio fixas, flutuantes e intermediários"],
  ["BA", "9", "Taxas de câmbio nominais e reais"],
  ["BA", "10", "Impactos das taxas de câmbio sobre exportações e importações"],
  ["BA", "11", "Diferencial de juros interno e externo, prêmios de risco, fluxo de capitais e impactos sobre o câmbio"],
  ["BA", "12", "Dinâmica do mercado: operações no mercado interbancário"],
  ["BA", "13", "Mercado bancário: operações de tesouraria, varejo bancário e recuperação de crédito"],
  ["BA", "14", "Taxas de juros de curto prazo e curva de juros; taxas de juros nominais e reais"],
  ["BA", "15", "Garantias do SFN: aval, fiança, penhor mercantil, alienação fiduciária, hipoteca e fianças bancárias"],
  ["BA", "16", "Lavagem de dinheiro: conceito, etapas, prevenção e combate (Lei 9.613/98, Circular 3.978/2020 e Carta Circular 4.001/2020)"],
  ["BA", "17", "Autorregulação bancária e normativos SARB"],
  ["BA", "18", "Sigilo bancário (LC 105/2001)"],
  ["BA", "19", "Lei Geral de Proteção de Dados – LGPD (Lei 13.709/2018)"],
  ["BA", "20", "Legislação anticorrupção (Lei 12.846/2013 e Decreto 11.129/2022)"],
  ["BA", "21", "Segurança cibernética (Resolução CMN 4.893/2021)"],
  ["BA", "22", "Ética aplicada: ética, moral, valores e virtudes; ética empresarial e profissional; gestão da ética; Código de Ética do BB"],
  ["BA", "23", "Política de Responsabilidade Socioambiental do BB"],
  ["BA", "24", "ASG (ambiental, social e governança): economia sustentável, financiamentos e mercado PJ"],
  ["TI", "1.1", "Aprendizado de máquina: fundamentos básicos"],
  ["TI", "1.2", "Aprendizado de máquina: algoritmos supervisionados (noções)"],
  ["TI", "1.3", "Aprendizado de máquina: algoritmos não supervisionados (noções)"],
  ["TI", "1.4", "Aprendizado de máquina: processamento de linguagem natural (noções)"],
  ["TI", "2.1", "Banco de dados: conceitos e sistemas gerenciadores (SGBD)"],
  ["TI", "2.2", "Banco de dados: modelagem conceitual (entidade-relacionamento)"],
  ["TI", "2.3", "Banco de dados: modelo relacional (conceitos básicos)"],
  ["TI", "2.4", "Banco de dados: normalização"],
  ["TI", "2.5", "Banco de dados: linguagem SQL (SQL:2008)"],
  ["TI", "2.6", "Banco de dados: PostgreSQL"],
  ["TI", "2.7", "Banco de dados: NoSQL — conceitos básicos"],
  ["TI", "2.8", "Banco de dados: NoSQL — orientado a grafos, colunas, chave/valor e documentos"],
  ["TI", "2.9", "Banco de dados: MongoDB"],
  ["TI", "2.10", "Banco de dados: data warehouse (modelagem conceitual, dados multidimensionais)"],
  ["TI", "3.1", "Big Data: fundamentos"],
  ["TI", "3.2", "Big Data: técnicas de preparação de dados"],
  ["TI", "3.3", "Big Data: técnicas de apresentação de dados"],
  ["TI", "4.1", "Mobile: Java/Kotlin"],
  ["TI", "4.2", "Mobile: Swift"],
  ["TI", "4.3", "Mobile: React Native 0.59"],
  ["TI", "4.4", "Mobile: Android (API 30)"],
  ["TI", "4.5", "Mobile: iOS (Xcode 10)"],
  ["TI", "5.1", "Estrutura de dados: busca sequencial e busca binária em arrays"],
  ["TI", "5.2", "Estrutura de dados: ordenação (bolha, seleção e inserção)"],
  ["TI", "5.3", "Estrutura de dados: lista encadeada"],
  ["TI", "5.4", "Estrutura de dados: pilha e fila"],
  ["TI", "5.5", "Estrutura de dados: árvore binária (noções)"],
  ["TI", "6.1", "Python 3.9 aplicado a IA/ML e analytics"],
  ["TI", "6.2", "Python: Pandas"],
  ["TI", "6.3", "Python: NumPy"],
  ["TI", "6.4", "Python: SciPy"],
  ["TI", "6.5", "Python: Matplotlib"],
  ["TI", "6.6", "Python: Scikit-learn"],
  ["TI", "6.7", "Java (SE 11 e EE 8)"],
  ["TI", "6.8", "TypeScript 4.0"],
  ["TI", "6.9", "Ansible"],
].map(([m, item, nome], ordem) => ({
  id: m + "-" + item, m, item, nome, ordem,
  g: m === "TI" ? item.split(".")[0] : null
}));

const DICAS = [
  "Tecnologia da Informação tem 35 das 70 questões e vale 52,5 dos 100 pontos. É onde vale investir mais tempo.",
  "Na prova de 2023, pela classificação aproximada do QConcursos, foram cerca de 15 questões de Banco de Dados e 16 de Programação, quase todo o bloco de TI.",
  "O TI desse edital é focado em dados e programação: não cobra redes nem sistemas operacionais, e segurança só aparece como norma (Resolução CMN 4.893, em Bancários).",
  "As versões citadas (Python 3.9, React Native 0.59, Xcode 10) estão defasadas e a banca pode mudar: foque nos conceitos e ajuste os tópicos quando sair o novo edital."
];

const DESEMPATE = ["Específicos", "TI", "Probabilidade e Estatística", "Português", "Matemática", "Atualidades"];

const FONTES = [
  {
    "nome": "Edital nº 1, 2022/001 (PDF no site do BB)",
    "url": "https://www.bb.com.br/docs/portal/dipes/Edital-de-Abertura-de-Selecao-Externa-2022-01.pdf"
  },
  {
    "nome": "Prova de 2023, Agente de Tecnologia (QConcursos)",
    "url": "https://www.qconcursos.com/questoes-de-concursos/provas/cesgranrio-2023-banco-do-brasil-agente-de-tecnologia-microrregiao-158-ti"
  }
];


/* A grade inicial: segunda a sábado, 8h30 por dia, domingo livre.
   Divide 48h pelo peso na prova (70%) e pelo número de tópicos (30%),
   e guarda 1h para redação e 2h livres no sábado para repor atrasos.
   "TI90" quer dizer 90 minutos de TI. Depois que você usa o site, a sua
   grade fica salva no navegador e esta aqui serve só de ponto de partida. */
const GRADE_INICIAL = Object.fromEntries(Object.entries({
  d1: "TI90 PT60 TI90 MA60 TI90 ES60 AT60",
  d2: "TI90 PT60 BA90 MA60 TI90 ES60 IN60",
  d3: "TI90 PT60 TI90 MA60 TI90 BA60 AT60",
  d4: "TI90 PT60 BA90 ES60 TI90 AT60 IN60",
  d5: "TI90 PT60 TI90 MA60 TI90 ES60 AT60",
  d6: "TI90 PT60 TI90 BA90 RE60 LI120",
  d0: ""
}).map(([dia, texto]) => [dia, texto.split(" ").filter(Boolean).map((b, i) => ({
  id: dia + "-" + (i + 1), mat: b.slice(0, 2), min: Number(b.slice(2))
}))]));

if (typeof module !== "undefined") {
  module.exports = { PROVA, MATERIAS, EXTRAS, GRUPOS_TI, TOPICOS_BASE, DICAS, DESEMPATE, FONTES, GRADE_INICIAL };
}
