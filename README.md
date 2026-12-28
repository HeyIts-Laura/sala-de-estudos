# Sala de estudos

Site para organizar os estudos para concurso público. Vem com o edital de Escriturário, Agente de Tecnologia, do Banco do Brasil: 7 matérias e 109 tópicos.

## O que ele faz

- **Hoje:** mostra as sessões do dia, as revisões que vencem e o que ficou para trás.
- **Matérias:** lista os tópicos do edital, com teoria, questões e duas revisões para marcar.
- **Sala:** cronômetro com duração, Pomodoro ou livre, com anotações e links de cada tópico.
- **Semana:** grade de estudos e calendário.
- **Resumo:** horas, acertos e progresso por matéria.
- **Edital:** data da prova, notas mínimas, pesos, ajustes e cópia dos dados.

## Como abrir

Abra o `index.html` no navegador. Não precisa instalar nada.

## Onde ficam os dados

Ficam no próprio navegador (localStorage) e não são enviados para lugar nenhum. Em **Edital**, dá para baixar uma cópia e restaurar em outro aparelho.

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `index.html` | O esqueleto da página |
| `estilo.css` | A aparência, no tema claro e no escuro |
| `edital.js` | As matérias, os tópicos e a grade inicial |
| `regras.js` | As contas: datas, acertos, revisões e plano do dia |
| `banco.js` | Salva, copia e restaura os dados |
| `telas.js` | O HTML de cada tela |
| `app.js` | Os cliques, o cronômetro e a atualização da tela |
| `planilha.js` | Gera a planilha do Excel |

Feito com HTML, CSS e JavaScript, sem bibliotecas.

## Para adaptar

- **Outro concurso:** troque as matérias e os tópicos em `edital.js`.
- **Outro nome:** troque `Sala de estudos` nos dois lugares em que aparece no `index.html`.
