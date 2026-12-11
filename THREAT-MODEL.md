# Modelo de ameaças — consent-guard

> Categoria do projeto (baseline §3): **site estático / ferramenta local sem
> dados de usuário persistidos em servidor**. Vale a seção 1 da baseline
> (A1–A39) com as adaptações da seção 3. Não há back-end com dados de
> usuário (seção 2 — B1–B32 — N/A, ver tabela abaixo), não há upload, login,
> pagamento ou banco de dados.

## Ativos (o que precisa ser protegido)

| Ativo | Por que vale |
|---|---|
| O inventário do usuário | Lista os apps com acesso às contas dele — revela a superfície de ataque da conta. |
| O relatório gerado | Descreve os acessos e as fragilidades da conta do usuário. |
| A integridade do CLI | Se o CLI for comprometido, a pontuação mente (app perigoso parece seguro). |
| A cadeia de suprimentos | Dependências e Actions de CI com privilégio de escrita no repo. |

## Ameaças e controles

| # | Ameaça | Controle | Teste |
|---|---|---|---|
| T1 | Inventário malicioso (nome de app com HTML/JS) executa código no painel | `escapeHtml` em todo valor do relatório antes de renderizar; CSP `script-src 'self'` | `tests/adversarial.test.ts` — `<img onerror>` e `<script>` saem como texto |
| T2 | Path traversal no servidor do painel lê arquivo fora da pasta (`/api/../`) | Resolução do caminho + checagem de prefixo; só `.html/.css/.js` servidos; 404 genérico | `tests/serve.test.ts` — traversal codificado e direto bloqueados |
| T3 | Inventário gigante ou malformado trava o CLI (DoS local) | Teto de 1 MB; máx. 500 apps e 50 escopos/app; JSON inválido rejeitado com erro claro | `tests/inventory.test.ts` — arquivo > 1 MB, 501 apps, escopo gigante |
| T4 | Inventário inconsistente (data impossível, id duplicado) gera relatório errado | Schema Zod estrito (sem campo extra); `lastUsed >= grantedAt`; ids únicos | `tests/inventory.test.ts` |
| T5 | Escopo desconhecido é ignorado e o app parece seguro | Fail-closed: peso 25 + sinalização de "não catalogado" | `tests/scoring.test.ts` |
| T6 | Clickjacking do painel (o relatório é exibido dentro de outro site) | CSP `frame-ancestors 'none'` **por header** + `X-Frame-Options: DENY` + frame-buster em JS | `tests/serve.test.ts` — headers presentes; `check:console` |
| T7 | Segredo commitado por engano | Gitleaks bloqueante (histórico completo) + secret scanning + push protection | CI |
| T8 | Dependência vulnerável ou maliciosa (MAL-*) | `npm audit --audit-level=high` bloqueante; Dependabot alerts; `npm ci` com lockfile; checagem A36 (nenhuma versão comprometida conhecida no lockfile — verificado na criação) | CI |
| T9 | Action de CI comprometida por tag mutável | Actions fixadas por SHA + `actions.lock` verificado no CI + Zizmor | CI |
| T10 | Texto não confiável em workflow alimenta shell/agente com token | Nenhum workflow usa `pull_request_target` nem interpola evento em `run:`; checkout com `persist-credentials: false` | CI (Zizmor) |
| T11 | Usuário confia na pontuação e não revoga app malicioso de pontuação baixa | "Limites honestos" no README, no painel e no Markdown: a pontuação é heurística; revogar tudo o que não se reconhece | Revisão de conteúdo |
| T12 | Relatório compartilhado por engano expõe os acessos da conta | Aviso no README/SECURITY.md; painel só local (127.0.0.1); relatório nunca é enviado | Revisão de conteúdo |

## Teste adversário (A21) — 09/12/2026, antes da publicação

Vetores tentados (todos no próprio projeto, em ambiente local):

1. Nome de app `<img src=x onerror=alert(1)>` → renderizado como texto, sem
   execução. **Bloqueado.**
2. Nome de app `<script>alert(1)</script>` no card e no detalhe → escapado.
   **Bloqueado.**
3. Escopo com `x" onmouseover="alert(1)` no detalhe → escapado.
   **Bloqueado.**
4. `GET /..%2f..%2fetc%2fpasswd` e variantes → 404, sem conteúdo.
   **Bloqueado.**
5. `POST /` com body → 405. **Bloqueado.**
6. Inventário com `__proto__` injetado → rejeitado pelo schema estrito; sem
   poluição de protótipo. **Bloqueado.**
7. Inventário com 501 apps / arquivo > 1 MB → rejeitado com erro claro.
   **Bloqueado.**
8. Escopo desconhecido (`algum.escopo.novo`) → peso 25 + sinalização, nunca
   zero. **Bloqueado (fail-closed).**

Nenhum vetor burlado. Evidência: `tests/adversarial.test.ts`,
`tests/serve.test.ts`, `tests/inventory.test.ts`.

## Itens da baseline — aplicabilidade

| Item | Status | Motivo / evidência |
|---|---|---|
| A1 Gitleaks | PASSA | Job no CI, `fetch-depth: 0`, `.gitleaks.toml` sem allowlist |
| A2 npm audit high | PASSA | Job no CI, sem `|| true` |
| A3 SAST | PASSA | Semgrep (ERROR bloqueia, instalado com hashes pinados) + CodeQL `security-extended` |
| A4 Dependabot | PASSA | `dependabot.yml` + alerts/security updates habilitados no repo; major do typescript ignorado (ver "Decisões documentadas") |
| A5 Secret scanning + push protection | PASSA | Habilitados no repo |
| A6 HTTPS | PASSA | Nenhuma URL `http://` fora localhost no código/docs |
| A7 Headers | PASSA | Servidor local envia CSP por header + demais headers (teste de headers) |
| A8 Erro sem vazar informação | PASSA | Erros genéricos no CLI e no servidor; sem stack trace |
| A9 Validação de entrada | PASSA | Zod estrito em todo o inventário; path traversal travado |
| A10 Resiliência | PASSA | Dado ausente/nulo/malformado rejeitado ou degradado com erro claro |
| A11 Logs sem dado sensível | PASSA | CLI não loga conteúdo do inventário; sem log de credencial |
| A12 CI verde no main | PASSA | Verificado após o push (ver relatório de publicação) |
| A13 README + SECURITY.md | PASSA | Ambos na raiz; SECURITY.md com canal de reporte |
| A14 Sem dependência EOL | PASSA | Node ≥ 24.24.0 pinado; dependências atuais em 09/12/2026 |
| A15 Branch protection | PASSA | Status checks exigidos no `main`, sem exigir PR |
| A16 Dependency review | PASSA | Job em PRs, falha em HIGH |
| A17 Actions por SHA | PASSA | Todas as Actions fixadas por SHA; `actions.lock` verificado |
| A18 OSSF Scorecard | PASSA | Workflow `scorecard.yml` + job no CI |
| A19 SARIF enviado | PASSA | Semgrep e CodeQL enviam SARIF ao code scanning |
| A20 Timeout / limite de payload | PASSA | Servidor com timeout 30 s; inventário com teto de 1 MB |
| A21 Teste adversário | PASSA | Seção acima; 8 vetores, 0 burlados |
| A22 Resiliência / previsibilidade | PASSA | Erro estruturado; ambiente reproduzível (`npm ci` + Node pinado) |
| A23 Permissões mínimas do CI | PASSA | `contents: read` global; `security-events: write` só onde precisa |
| A24 Container | N/A | Sem Docker neste projeto |
| A25 SBOM | PASSA | `npm sbom` (CycloneDX) gerado no CI e publicado como artefato |
| A26 Plano de resposta a incidente | PASSA | `INCIDENT-RESPONSE.md` |
| A27 Segurança de domínio | N/A | Sem domínio próprio neste projeto |
| A28 Monitoramento | N/A | Ferramenta local, sem serviço em produção; alertas do GitHub cobrem o repo |
| A29 PWA / service worker | N/A | Não é PWA; sem service worker |
| A30 Mapa OWASP | PASSA | Tabela em `docs/architecture.md` |
| A31 Security Advisor | N/A | Sem Supabase/banco neste projeto |
| A32 Runtime com patch vigente | PASSA | Node ≥ 24.24.0 pinado em `engines` e conferido no CI |
| A33 Descompactação segura | N/A | O projeto não extrai arquivos compactados |
| A34 Texto não confiável no CI | PASSA | Sem `pull_request_target`; sem interpolação de evento; `actions.lock` + Zizmor |
| A35 Contas de bot | N/A | Nenhum bot/App com escrita além do fluxo padrão do GitHub |
| A36 Pacotes maliciosos (MAL-*) | PASSA | Lockfile sem as versões comprometidas conhecidas (ChainDrop/Shai-Hulud e MAL-* de 07–08/12/2026); Dependabot alerts habilitados; `npm ci` no CI |
| A37 Gate de RLS | N/A | Sem Supabase neste projeto |
| A38 Ferramentas de acesso remoto | N/A | Estação de trabalho, fora do escopo do repo |
| A39 Console silencioso | PASSA | `npm run check:console` — leitura real do console no Chromium headless: zero mensagens |
| B1–B32 | N/A | Sem back-end, login, banco, pagamento ou dado de usuário persistido em servidor — CLI local + painel estático local (baseline §3) |
| M1–M7 / D1–D5 | N/A | Não é servidor MCP nem app desktop |

## Exceções

**Nenhuma.** Nenhum item obrigatório está em NÃO PASSA. (Registrar exceção
não é cumprir — por definição do Manoel, 08/12/2026 — e nenhuma exceção foi
pedida ou autorizada para este projeto.)

## Decisões documentadas (não são gaps)

- **Semgrep com hashes pinados (09/12/2026):** o sub-item "pipCommand not
  pinned by hash" do Scorecard (alerta #2) foi corrigido — o Semgrep 1.188.0
  agora é instalado com `pip install --require-hashes -r
  .github/semgrep-hashes.txt` (hashes gerados por `pip-compile
  --generate-hashes`). O arquivo não se chama "requirements" para o
  Dependabot pip não varrê-lo: o mcp==1.29.0 exigido pelo semgrep tem alerta
  HIGH e não pode ser subido sem trocar o semgrep. O CI continua bloqueante
  em ERROR e o SARIF continua sendo enviado.
- **TypeScript 6.0.3 + major ignorado no Dependabot (09/12/2026):** o
  Dependabot falhava em todo run tentando subir typescript 5.9.3 -> 7.0.2
  ("Error while updating peer dependency") porque o peer do
  typescript-eslint é `<6.1.0`. O projeto subiu para TypeScript 6.0.3 com
  typescript-eslint 8.75.0 (peer `>=4.8.4 <6.1.0`) e o `dependabot.yml`
  ignora só o major do typescript até o typescript-eslint suportar o TS 7.
  Minor/patch do 6.x continuam sendo propostos. O TS 6 nativo não inclui
  `@types` automaticamente, por isso o `tsconfig.json` declara
  `"types": ["node"]` explicitamente.
- **TOCTOU no `init` (09/12/2026):** o CodeQL `js/file-system-race`
  (alerta #7) foi corrigido — o comando `init` cria o arquivo com flag
  exclusiva `wx` (o SO recusa com EEXIST se já existir) em vez de verificar
  a existência antes de escrever.

## Canary token (A49) — plantado 11/12/2026

- **URL:** https://canarytokens.com/terms/static/articles/vynwget84iu5hue7it3lkp274/post.jsp — alerta para victorduarterabelo@gmail.com. Tipo URL (nunca credencial): se a URL for acessada, um alerta vai para o e-mail de monitoramento.
- **Nunca canary do tipo credencial:** tripularia o A1 (Gitleaks) e enfraqueceria a detecção de segredos reais.
