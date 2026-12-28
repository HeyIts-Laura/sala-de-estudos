/* ------------------------------------------------------------------
   planilha.js: monta a cópia de segurança em Excel (.xlsx).
   Um .xlsx é um arquivo .zip com textos em XML dentro. Aqui o zip é
   montado à mão, sem compactar, para não depender de nada de fora.
   ------------------------------------------------------------------ */

const Planilha = (() => {
  // Estilos, na ordem em que aparecem em styles.xml
  const CABECA = 1,
    PCT = 2,
    QUEBRA = 3,
    NEGRITO = 4,
    DATA = 5,
    NUM = 6,
    PCT_NEGRITO = 7;
  const c = (v, s = 0) => ({ v, s });
  const cabeca = nomes => nomes.map(n => c(n, CABECA));
  const dataExcel = s =>
    s
      ? c(
          (Date.UTC(...s.split("-").map((x, i) => (i === 1 ? x - 1 : Number(x)))) -
            Date.UTC(1899, 11, 30)) /
            864e5,
          DATA
        )
      : c("");
  const horas = seg => c(Math.round(seg / 36) / 100, NUM);
  const feito = t => (t ? "✓" : "");

  function abas({ dados, ap, topicos }) {
    const r = resumo(dados, ap),
      pct = (f, s = PCT) => (f === null ? c("") : c(f, s));
    const abaResumo = [
      [c(PROVA.titulo, NEGRITO)],
      [c(PROVA.base)],
      cabeca([
        "Disciplina",
        "Bloco",
        "Nº de questões",
        "Pontos por questão",
        "Pontos",
        "Peso na nota",
        "Tópicos",
        "% Teoria",
        "% Questões",
        "% Revisão 1",
        "% Revisão 2",
        "Acertos",
        "Horas de estudo"
      ]),
      ...r.linhas.map(l => [
        c(l.nome),
        c(l.bloco),
        c(l.q),
        c(l.p),
        c(l.pontos),
        pct(l.peso),
        c(l.n),
        ...ETAPAS.map(e => pct(l.f[e.id])),
        pct(l.acerto),
        horas(ap.materia[l.id]?.seg ?? 0)
      ]),
      [
        c("Total", NEGRITO),
        c(""),
        c(r.total.q, NEGRITO),
        c(""),
        c(r.total.pontos, NEGRITO),
        pct(1, PCT_NEGRITO),
        c(r.total.n, NEGRITO),
        ...ETAPAS.map(e => pct(r.total.f[e.id], PCT_NEGRITO)),
        pct(r.total.acerto, PCT_NEGRITO),
        horas(ap.total.seg)
      ],
      [
        c("Progresso ponderado pela nota", NEGRITO),
        ...Array(6).fill(c("")),
        ...ETAPAS.map(e => pct(r.ponderado[e.id], PCT_NEGRITO))
      ]
    ];
    const abaTopicos = [
      cabeca([
        "Disciplina",
        "Item",
        "Tópico",
        "Teoria",
        "Questões",
        "% acertos",
        "Revisão 1",
        "Revisão 2",
        "Anotações",
        "Horas de estudo",
        "Questões feitas",
        "Acertos",
        "Teoria em",
        "Questões em",
        "Revisão 1 em",
        "Revisão 2 em",
        "Material",
        "Arquivado"
      ]),
      ...listaTopicos(dados, true).map(t => {
        const a = ap.topico[t.id];
        return [
          c(nomeMateria(t.m)),
          c(t.item),
          c(t.nome, QUEBRA),
          c(feito(t.teoria)),
          c(feito(t.questoes)),
          pct(acerto(a)),
          c(feito(t.rev1)),
          c(feito(t.rev2)),
          c(t.notas ?? "", QUEBRA),
          horas(a?.seg ?? 0),
          c(a?.q ?? 0),
          c(a?.c ?? 0),
          dataExcel(t.teoria),
          dataExcel(t.questoes),
          dataExcel(t.rev1),
          dataExcel(t.rev2),
          c((t.links ?? []).map(l => (l.n ? l.n + ": " : "") + l.u).join("\n"), QUEBRA),
          c(t.arquivado ? "sim" : "")
        ];
      })
    ];
    const abaSessoes = [
      cabeca([
        "Data",
        "Início",
        "Disciplina",
        "Tópico",
        "Atividade",
        "Minutos",
        "Questões",
        "Acertos",
        "Lançada à mão"
      ]),
      ...ap.sessoes.map(s => {
        const d = s.inicio ? new Date(s.inicio) : null;
        return [
          dataExcel(s.data),
          c(d ? doisDigitos(d.getHours()) + ":" + doisDigitos(d.getMinutes()) : ""),
          c(nomeMateria(s.mat)),
          c(topicos[s.top]?.nome ?? "", QUEBRA),
          c(nomeAtividade(s.ativ)),
          c(Math.round(s.seg / 60)),
          c(s.q || 0),
          c(s.c || 0),
          c(s.manual ? "sim" : "")
        ];
      })
    ];
    const grade = gradeEm(dados, hoje());
    const abaGrade = [
      cabeca(["Dia", "Ordem", "Horário", "Disciplina", "Minutos"]),
      ...ORDEM_SEMANA.flatMap(d =>
        (grade["d" + d] ?? []).map((b, i) => [
          c(maiuscula(DIAS[d])),
          c(i + 1),
          c(b.hora ?? ""),
          c(nomeMateria(b.mat)),
          c(b.min)
        ])
      )
    ];
    return [
      {
        nome: "Resumo",
        linhas: abaResumo,
        larguras: [30, 13, 11, 11, 9, 10, 9, 10, 11, 11, 11, 10, 12],
        fixas: 3
      },
      {
        nome: "Tópicos",
        linhas: abaTopicos,
        larguras: [13, 7, 60, 8, 9, 10, 10, 10, 50, 10, 10, 9, 12, 12, 12, 12, 40, 10],
        fixas: 1
      },
      {
        nome: "Sessões",
        linhas: abaSessoes,
        larguras: [12, 8, 14, 60, 12, 9, 10, 9, 14],
        fixas: 1
      },
      { nome: "Grade", linhas: abaGrade, larguras: [12, 8, 10, 22, 9], fixas: 1 }
    ];
  }

  /* ---------- XML das abas ---------- */

  const xml = s =>
    String(s)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
      .replace(/[&<>"]/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]);
  const letra = n => {
    let s = "";
    for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  };
  const TOPO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',
    NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  function folha({ linhas, larguras, fixas }) {
    const celula = ({ v, s }, x, y) =>
      v === ""
        ? ""
        : typeof v === "number"
          ? `<c r="${letra(x)}${y + 1}" s="${s}"><v>${v}</v></c>`
          : `<c r="${letra(x)}${y + 1}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    return (
      TOPO +
      `<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="${fixas}" topLeftCell="A${fixas + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join("")}</cols><sheetData>${linhas.map((l, y) => `<row r="${y + 1}">${l.map((x, i) => celula(x, i, y)).join("")}</row>`).join("")}</sheetData></worksheet>`
    );
  }
  const estilos =
    TOPO +
    `<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF8D0DA"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">` +
    [
      [0, 0, 0],
      [0, 1, 2, 1],
      [9, 0, 0],
      [0, 0, 0, 1],
      [0, 1, 0],
      [164, 0, 0],
      [2, 0, 0],
      [9, 1, 0]
    ]
      .map(
        ([n, f, p, q]) =>
          `<xf numFmtId="${n}" fontId="${f}" fillId="${p}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${q ? ' applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' : "/>"}`
      )
      .join("") +
    `</cellXfs></styleSheet>`;

  /* ---------- Zip sem compactação ---------- */

  const TABELA = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc32 = b => {
    let r = 0xffffffff;
    for (const x of b) r = TABELA[(r ^ x) & 255] ^ (r >>> 8);
    return (r ^ 0xffffffff) >>> 0;
  };
  function zip(arquivos) {
    const enc = new TextEncoder(),
      partes = [],
      indice = [];
    let pos = 0;
    const registro = (assinatura, campos) => {
      const b = new DataView(new ArrayBuffer(4 + campos.reduce((s, [t]) => s + t, 0)));
      b.setUint32(0, assinatura, true);
      let p = 4;
      for (const [t, v] of campos) {
        t === 2 ? b.setUint16(p, v, true) : b.setUint32(p, v, true);
        p += t;
      }
      return new Uint8Array(b.buffer);
    };
    for (const [nome, texto] of arquivos) {
      const n = enc.encode(nome),
        d = enc.encode(texto),
        crc = crc32(d),
        comum = [
          [2, 20],
          [2, 0x0800],
          [2, 0],
          [2, 0],
          [2, 0x21],
          [4, crc],
          [4, d.length],
          [4, d.length],
          [2, n.length],
          [2, 0]
        ];
      const local = registro(0x04034b50, comum);
      indice.push(
        registro(0x02014b50, [[2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]),
        n
      );
      partes.push(local, n, d);
      pos += local.length + n.length + d.length;
    }
    const tamanho = indice.reduce((s, b) => s + b.length, 0);
    partes.push(
      ...indice,
      registro(0x06054b50, [
        [2, 0],
        [2, 0],
        [2, arquivos.length],
        [2, arquivos.length],
        [4, tamanho],
        [4, pos],
        [2, 0]
      ])
    );
    const tudo = new Uint8Array(partes.reduce((s, b) => s + b.length, 0));
    let p = 0;
    for (const b of partes) {
      tudo.set(b, p);
      p += b.length;
    }
    return tudo;
  }

  function gerar(ctx) {
    const as = abas(ctx),
      R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      P = "http://schemas.openxmlformats.org/package/2006",
      T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    return zip([
      [
        "[Content_Types].xml",
        TOPO +
          `<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${as.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join("")}</Types>`
      ],
      [
        "_rels/.rels",
        TOPO +
          `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`
      ],
      [
        "xl/workbook.xml",
        TOPO +
          `<workbook ${NS} xmlns:r="${R}"><sheets>${as.map((a, i) => `<sheet name="${xml(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`
      ],
      [
        "xl/_rels/workbook.xml.rels",
        TOPO +
          `<Relationships xmlns="${P}/relationships">${as.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${as.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`
      ],
      ["xl/styles.xml", estilos],
      ...as.map((a, i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(a)])
    ]);
  }
  return { gerar };
})();
