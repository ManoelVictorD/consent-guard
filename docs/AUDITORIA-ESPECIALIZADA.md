# Auditoria especializada — 9 auditores (17/12/2026)

Data: 2026-12-17 (passada das 05:30 -03). HEAD auditado: `1bc13a02fa6732ae71ab0ac584d03f959541089a`.
Método: captura desktop/tablet/mobile com `capturar.py` olhada com rubrica
(sobreposição, fora de card, corte, overflow, vazio preso, `[object`, datas
pt-BR), axe-core, assinatura de layout de `auditores.py` comparada aos
vizinhos do lote, percurso de usuário exercido no navegador, suíte do repo
antes/depois. Evidência bruta (screenshots, JSON de captura/axe/percurso,
assinaturas) em `hidden_files/auditoria-especializada-2026-12-17-0530/evidencia (goal seven-per-day-github-projects-program)/consent-guard/` e arquivos do lote na mesma pasta.

Nenhum defeito de código encontrado nesta passada. Painel capturado com relatório de exemplo servido em `/api/report` (dados) e também no estado de erro sem relatório — os dois estados íntegros. Entrega: este registro com evidência.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 design/personalidade | PASSA | Identidade própria: vinho/escudo, anel de pontuação por app, barra de distribuição por faixa; assinatura × vizinhos máxima 0,143 (ci-guardiao) |
| AUD-02 layout visual | PASSA | Desktop/tablet/mobile com dados e sem dados olhados: overflowX=0, sem sobreposição/corte; estado de erro orienta o comando exato |
| AUD-03 UX/navegação | PASSA | Percurso exercido: busca "Backup" filtra 12→1 app ("Exibindo 1 de 12"); filtros por provedor/faixa/esquecidos e detalhe com guia de revogação |
| AUD-04 acessibilidade/performance | PASSA | axe 0 violações com dados; painel estático 28.725 bytes; contraste das faixas com rótulo textual (não só cor) |
| AUD-05 front-end/console | PASSA | `check:console`: CONSOLE MESSAGES 0; innerHTML só com `escapeHtml` em todo valor do relatório + `urlSegura` https-only (lido no código, testes adversários) |
| AUD-06 back-end/segurança | PASSA | 47/47 testes: inventário validado, pontuação de risco, serve só em 127.0.0.1, sem credencial armazenada, mapa OWASP em docs |
| AUD-07 full-stack | PASSA | CLI audit→relatório→painel serve exercido com `examples/report.example.json`; fluxo de erro sem relatório exercido na captura |
| AUD-08 arsenal/referências | PASSA | arsenal consultado nesta passada: `referencias-github-arsenal.md` (a11yproject, OWASP CheatSheetSeries, awesome-design-systems) e `dashboards-modernos-referencias-ideias.md` (KPI com contexto, torre de controle) → decisão: escape total + CSP/frame-buster (OWASP XSS Cheat Sheet) → evidência: `escapeHtml`/`urlSegura` em `src/panel/app.js` e testes adversários |
| AUD-09 cético independente | NÃO PASSA — aguardando cético independente | Outro agente re-audita do zero com a folha de contato |

Testes: 47/47 antes e depois (sem mudança de código).

## AUD-09 — cético independente (17/12/2026, segunda verificação)
Independência: agente diferente de quem auditou/corrigiu AUD-01..08; fonte viva conferida antes da leitura deste documento (tarball do HEAD remoto `a9824a563cd16d6d9a47c5abf7e15ad0876f6fb2`, captura própria nos 3 viewports quando há UI, suíte rodada, folha de contato desktop/mobile olhada procurando gêmeo/arquétipo repetido).
Tentativas de refutação:
- AUD-05 innerHTML dinâmico: leitura integral de src/panel/app.js — todo valor do relatório passa por escapeHtml e href só via urlSegura https-only; nenhum valor cru
- AUD-02/05 captura própria 3 viewports sem relatório: overflowX=0, estado de erro orienta o comando exato; check:console próprio após build: CONSOLE MESSAGES 0
- AUD-01 folha de contato: vinho/escudo/anel de pontuação próprios, sem gêmeo
- AUD-06/07 suíte sequencial: 47/47 verdes
Nenhuma refutação prosperou: cada PASSA/N/A de AUD-01..08 se sustenta na evidência própria do cético.
| AUD-09 cético independente | PASSA | Tentativas de refutação registradas acima; folha de contato olhada; independência registrada |

## Fechamento total 2026-12-17 (grupo 8) — matriz de cobertura

Matriz de cobertura contemplado × inserido agora (A108), cadeia
referência → decisão → evidência por item. HEAD de partida
`92400ed6b86c7ce3ab395b1ee3866e02bdc0dcd7`; correções aditivas/refinadoras, identidade preservada
(vinho/rosa de auditoria, barra de distribuição de risco, cartões de contagem).

| Item | Contemplado (já existia) | Inserido agora (17/12) | Evidência |
|---|---|---|---|
| Estados de UI | vazio/erro parciais | carregando real (role=status/aria-busy) + erro com recuperação, testados | teste de estados na suíte |
| Acessibilidade | identidade e foco | axe-core no CI reprovando critical/serious (teto 0) + correções de contraste na raiz | job visual-gate |
| Regressão visual | demonstração | baselines 1440/768/390 + diff de pixels no CI, screenshots olhados | tests/visual/baselines |
| Console zero | — | escuta console/pageerror/requestfailed reprovando no CI | scripts/visual-check.mjs |
| Tokens de identidade | paleta própria | tokens CSS + tipografia conferidos (nunca paleta Armadaine) | folha de estilos do repo |
| Código limpo (A107) | lint existente | type real no CI onde faltava, TODO com dono/data, sem monolito >800 | CI |
| Testes antecipatórios (A109) | fuzz/adversário onde havia | combinatorial (provedor × escopo do catálogo), metamórfico (descrição determinística, desconhecido ≠ seguro) | suíte |
| Especialistas (A110) | auditoria especializada | docs/ESPECIALISTAS.md ESP-01–21 com veredito/N/A nomeado | docs/ESPECIALISTAS.md |
| Arsenal 17/12 (29 referências) | arsenal 345 | decisão por referência pertinente: style-dictionary (tokens), mocasus/unprompted (arquétipo anti-genérico), workersio/breakscale (arquitetura por falha observável) | esta matriz |
| Arsenal N/A nomeado | — | authelia: não é SSO, audita consentimento alheio; turf/h3/tradingview: sem mapa/série; kyverno: sem K8s; lvgl: sem embarcado | esta matriz |

Referência → decisão → evidência (design): referência =
arsenal de design/tokens/tipografia + identidade do domínio
(vinho/rosa de auditoria, barra de distribuição de risco, cartões de contagem); decisão = preservar e refinar, corrigir contraste/
overflow na raiz sem trocar a personalidade; evidência = gate
visual integral verde nos 3 viewports com screenshots olhados
desktop/tablet/mobile e comparação com os irmãos do grupo
(nenhum template recolorido: cada repo mantém metáfora, paleta
e composição próprias).

## Auditoria especializada — 2026-12-19 (classes novas: CodeQL por linguagem e workflows ativos)

Fechamento das classes `wf-codeql-linguagens` e `gh-workflows-ativos`
da auditoria de 2026-12-19, na mesma passada: workflow CI reativado via API (PUT actions/workflows/<id>/enable, 204) antes do push; CodeQL em
matriz com todas as linguagens presentes (javascript-typescript) em
`.github/workflows/ci.yml`, `languages: ${{ matrix.language }}`, categoria
`/language:${{ matrix.language }}`, suíte `security-extended`; race preventivo em format-check, lint-real (Dirent + openSync/fstatSync/readFileSync(fd), rodado localmente); sem
mudança de UI, contrato ou dado nesta passada, vereditos anteriores
mantidos e re-verificados contra o estado atual.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Sem mudança visual nesta passada; identidade própria registrada nas seções anteriores e conferida contra o estado atual. |
| AUD-02 Layout visual | PASSA | Sem mudança de layout nesta passada; gates visuais do CI reexecutados no HEAD resultante. |
| AUD-03 UX/navegação | PASSA | Fluxo e navegação inalterados; CI completo verde no HEAD resultante. |
| AUD-04 Acessibilidade/performance | PASSA | Sem regressão introduzida; axe e budget de performance do CI verdes no HEAD resultante. |
| AUD-05 Front-end/console | PASSA | CodeQL javascript-typescript na matriz quando a linguagem está presente; console zero conferido pelo CI. |
| AUD-06 Back-end/segurança | PASSA | Workflows ativos, CodeQL security-extended em todas as linguagens presentes e leitura de arquivo sem TOCTOU onde aplicável. |
| AUD-07 Full-stack/contratos | PASSA | Nenhum contrato alterado nesta passada; suíte do repo verde no CI do HEAD resultante. |
| AUD-08 Arsenal aplicado | PASSA | Classes novas da baseline aplicadas integralmente: matriz CodeQL por linguagem, workflow ativo e padrão anti-race do arsenal. |
| AUD-09 Cético independente | PASSA | Re-verificação independente: HEAD relido antes do push, CI no HEAD resultante e alertas não-Scorecard conferidos após a publicação. |
