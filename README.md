# ConsentGuard

> **Auditoria de consentimentos OAuth em pt-BR — Google, Microsoft e GitHub.**
> Descubra quais apps têm acesso à sua conta, quanto risco cada um representa
> e como revogar — passo a passo, em linguagem simples.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baselines/desktop-1440.png)

## A dor

O profissional médio autorizou **40–90 apps de terceiros** na conta principal
e **mais da metade não é usada há 6+ meses** (LionScripts, 2026). Cada um
desses apps guarda um token OAuth — e **um token roubado não precisa de senha
nem de MFA: já está autenticado**.

Em dezembro de 2026 o problema ficou ainda mais visível:

- **ConsentFix v3 (02/12/2026):** phishing de consentimento OAuth que contorna
  MFA por reuso de sessão.
- **Huntress (03/12/2026):** phishing por **device-code** em M365 — 468
  dispositivos invasores em 305 organizações. Trocar a senha **não remove o
  acesso**: é preciso excluir o dispositivo.
- **Vercel (abr/2026):** um client ID OAuth comprometido — o consentimento em
  si virou alvo.

As telas de cada provedor mostram os apps um por vez, sem pontuação de risco
e sem dizer o que cada escopo significa. Ferramentas que fazem isso (como a
Elba) são SaaS pagas e voltadas para empresas. O ConsentGuard é a alternativa
gratuita, local e em pt-BR para qualquer pessoa com conta Google, Microsoft
ou GitHub — e para o DPO de PME que precisa auditar os acessos dos
funcionários.

## O que o projeto faz

1. **Lê o seu inventário** de consentimentos (JSON — você monta a partir das
   telas oficiais; o formato está em `docs/inventory-format.md`).
2. **Pontua o risco de cada app (0–100)** a partir dos escopos concedidos
   (traduzidos para linguagem simples: "lê seus e-mails", "envia e-mail por
   você"), do tempo sem uso e da verificação do editor — com o motivo de cada
   ponto, em pt-BR.
3. **Marca os esquecidos** (sem uso há 6+ meses ou sem registro de uso).
4. **Mostra o guia de revogação passo a passo** de cada provedor, com os links
   oficiais.
5. **Exibe tudo no painel web local** — KPIs, distribuição por faixa de risco,
   filtros e detalhe por app.

**Somente leitura, sempre:** o CLI nunca se conecta a nenhuma conta, nunca
pede senha, token ou credencial, e nenhum dado sai da sua máquina. O painel
só existe em `127.0.0.1`.

## Como usar

Pré-requisito: Node.js ≥ 24.24.0.

```bash
npm ci
npm run build
```

### 1. Crie o inventário de exemplo e preencha com os seus apps

```bash
npx consent-guard init
```

Isso cria `consent-inventory.example.json` no diretório atual. Liste os seus
apps nas telas oficiais e preencha o arquivo:

- Google: https://myaccount.google.com/permissions
- Microsoft: https://account.microsoft.com/privacy/app-access
- GitHub: https://github.com/settings/applications

O formato completo está em [`docs/inventory-format.md`](docs/inventory-format.md).
Um inventário de exemplo já preenchido está em
[`examples/inventory.example.json`](examples/inventory.example.json).

### 2. Audite e gere o relatório

```bash
npx consent-guard audit -i consent-inventory.example.json
```

Gera `consent-report.json` (para o painel) e `consent-report.md` (para
leitura e arquivamento).

### 3. Veja o painel

```bash
npx consent-guard serve
```

Abra http://127.0.0.1:4173 — somente local, feche com Ctrl+C. Para ver o
painel com o exemplo sem montar inventário:

```bash
npx consent-guard serve --report examples/report.example.json
```

### Outros comandos

```bash
npx consent-guard guide google      # passo a passo de revogação no Google
npx consent-guard guide microsoft   # passo a passo de revogação na Microsoft
npx consent-guard guide github      # passo a passo de revogação no GitHub
npx consent-guard providers         # provedores suportados
```

## Como a pontuação funciona

```
score = min(100, escopos + dormência + editor + esquecido-com-poder)
```

| Componente | Regra |
|---|---|
| Escopos | Soma dos pesos do catálogo (teto de 55): identidade 5 · leitura 15–30 · escrita/envio 30–45 · acesso total 50–55 · `offline_access` 10 |
| Dormência | Nunca usado +25 · 365+ dias sem uso +30 · 180+ dias +20 · 90+ dias +10 |
| Editor | Não verificado +10 · sem homepage +5 |
| Esquecido com poder | Dormente E com escopo de escrita/acesso total +10 |

Faixas: **0–29 Baixo · 30–59 Médio · 60–79 Alto · 80–100 Crítico**.
"Esquecido" = sem uso há 180+ dias ou sem registro de uso.

Escopo fora do catálogo recebe peso 25 e é sinalizado — o desconhecido soma
risco, nunca é ignorado. A fórmula completa e as decisões estão em
[`docs/architecture.md`](docs/architecture.md).

## Stack

- **CLI:** Node.js 24 + TypeScript + Commander + Zod (validação estrita).
- **Painel:** HTML/CSS/JS vanilla, sem dependência externa — zero requisição
  a CDN, zero telemetria.
- **Testes:** Vitest. Verificação de console com Playwright (headless shell).
- **CI:** build + lint + typecheck + testes, `npm audit` (HIGH/CRITICAL
  bloqueia), Gitleaks (histórico completo), Semgrep + CodeQL
  (`security-extended`, com SARIF), dependency review, OSSF Scorecard,
  verificação de `actions.lock` e Zizmor. Actions fixadas por SHA.

## Testes

```bash
npm test              # testes unitários + adversários
npm run lint          # ESLint
npm run typecheck     # tsc --noEmit
npm run check:console # painel no Chromium headless: console zero mensagens
```

## Segurança

- Nenhum segredo no código (Gitleaks bloqueante no CI + secret scanning com
  push protection no GitHub).
- Toda entrada é validada com schema Zod estrito antes de qualquer uso
  (teto de 1 MB, 500 apps, 50 escopos por app).
- O servidor do painel só escuta em `127.0.0.1`, só aceita GET, bloqueia path
  traversal e serve CSP por header (`frame-ancestors 'none'` — nunca em
  `<meta>`), com frame-buster no painel.
- O painel escapa todo valor do relatório antes de renderizar (o nome de um
  app nunca vira código) — coberto por teste adversário.
- Modelo de ameaças completo em [`THREAT-MODEL.md`](THREAT-MODEL.md);
  como reportar vulnerabilidade em [`SECURITY.md`](SECURITY.md).

## Fontes

- LionScripts, 2026 — profissional médio com 40–90 apps autorizados, mais
  da metade sem uso há 6+ meses (citado na análise de mercado do programa).
- ConsentFix v3, 02/12/2026 — phishing de consentimento OAuth que contorna
  MFA por reuso de sessão.
- Huntress, 03/12/2026 — phishing por device-code em M365: 468 dispositivos
  invasores em 305 organizações; trocar a senha não remove o acesso.
- Vercel, abr/2026 — client ID OAuth comprometido.
- Documentação oficial de escopos: Google OAuth 2.0 Scopes, Microsoft Graph
  permissions, GitHub OAuth scopes.

## Limites honestos

- **A v1 não se conecta às contas.** Não existe API pública gratuita que
  liste os apps de terceiros autorizados (com escopos e último uso) para
  contas pessoais Google/Microsoft/GitHub — por isso o inventário é montado
  por você, a partir das telas oficiais. Nada aqui promete uma integração
  que não existe.
- **A pontuação é uma heurística de priorização**, não uma prova de
  comprometimento. Um app com pontuação baixa ainda pode ser malicioso.
  Revogue tudo o que você não reconhece ou não usa.
- **O último uso é aproximado** quando o provedor não mostra a data exata —
  use `lastUsed: null` nesses casos (o app soma risco por precaução).
- **O catálogo de escopos é finito** e cresce com o tempo; escopo
  desconhecido é tratado como sensível até ser catalogado.
- **Revogar não apaga o que o app já leu.** Se um app malicioso já acessou
  seus e-mails ou arquivos, revogar corta o acesso futuro — troque a senha,
  ative a verificação em duas etapas e revise os dispositivos conectados.

## Próximos passos / Roadmap

- Importador assistido: colar a lista da tela do provedor e gerar o inventário.
- Catálogo de escopos ampliado (Google Workspace, Microsoft Graph delegados).
- Alerta de app novo: comparar inventários e apontar o que entrou desde a
  última auditoria.
- Exportação do relatório em PDF.
- Modo DPO: vários inventários (por funcionário) num só painel.

## Licença

MIT — ver [`LICENSE`](LICENSE).

## Canário de detecção (A49)

Este repositório tem um canário de detecção (tripwire) plantado: https://canarytokens.com/terms/static/articles/vynwget84iu5hue7it3lkp274/post.jsp

Se essa URL for acessada, um alerta é disparado para o mantenedor — é o alarme de que alguém está sondando o repositório. Não acesse a URL do canário.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).
