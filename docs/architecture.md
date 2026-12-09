# Arquitetura — consent-guard

> Stack: Node ≥ 24.22.3 + TypeScript (CLI) + painel web estático (HTML/CSS/JS
> vanilla, sem dependência externa). Somente leitura: nenhum dado sai da
> máquina, nenhuma credencial é pedida ou armazenada.

## Visão geral

```
inventário JSON (do usuário)
        │
        ▼
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  inventory.ts    │────▶│  scoring.ts      │────▶│  report.ts       │
│  schema Zod      │     │  catálogo +      │     │  JSON + Markdown │
│  (validação)     │     │  fórmula de risco│     │  (resumo)        │
└──────────────────┘     └──────────────────┘     └──────┬───────────┘
                                                          │
                                                          ▼
                                               ┌──────────────────┐
                                               │  serve.ts        │
                                               │  HTTP local      │
                                               │  127.0.0.1 + CSP │
                                               └──────┬───────────┘
                                                      │
                                                      ▼
                                               ┌──────────────────┐
                                               │  src/panel/      │
                                               │  index.html      │
                                               │  styles.css      │
                                               │  app.js          │
                                               └──────────────────┘
```

O `cli.ts` (commander) orquestra os comandos `init`, `audit`, `serve`,
`guide` e `providers`. O `catalog.ts` é a fonte única dos escopos conhecidos
por provedor (Google, Microsoft, GitHub). O `guide.ts` é a fonte única dos
passos de revogação.

## Fluxo de dados

1. O usuário lista os apps nas telas oficiais de cada provedor e monta o
   inventário JSON (ver `docs/inventory-format.md`). O comando `init` cria
   um modelo a partir de `examples/inventory.example.json`.
2. `audit` lê o arquivo (teto de 1 MB), valida com o schema Zod estrito e
   pontua cada app. Entrada inválida é rejeitada com mensagem clara — nunca
   com stack trace nem crash (A8/A10).
3. `audit` escreve `consent-report.json` (consumido pelo painel) e
   `consent-report.md` (leitura/arquivamento).
4. `serve` sobe um servidor HTTP **só em 127.0.0.1** que serve o painel e o
   relatório em `/api/report`, com headers de segurança em todas as
   respostas (CSP por header, `frame-ancestors 'none'`, `nosniff`, etc.).
5. O painel busca `/api/report` e renderiza KPIs, distribuição por faixa,
   filtros e o detalhe de cada app com o guia de revogação. Toda renderização
   passa por `escapeHtml` — o nome de um app nunca vira código.

## Fórmula de risco (documentada, determinística)

```
score = min(100, escopos + dormência + editor + esquecido-com-poder)
```

| Componente | Regra |
|---|---|
| escopos | soma dos pesos do catálogo, com teto de 55 |
| dormência | nunca usado +25 · 365+ dias +30 · 180+ dias +20 · 90+ dias +10 |
| editor | não verificado +10 · sem homepage +5 |
| esquecido-com-poder | dormente (180+ dias ou nunca) E com escopo de escrita/acesso total +10 |

Faixas: 0–29 Baixo · 30–59 Médio · 60–79 Alto · 80–100 Crítico.
"Esquecido" = sem uso há 180+ dias ou sem registro de uso.

Pesos dos escopos: identidade básica 5 · leitura de dado pessoal 15–30 ·
escrita/envio 30–45 · acesso total 50–55 · persistência (`offline_access`) 10.
Escopo fora do catálogo recebe peso 25 e é sinalizado como desconhecido
(fail-closed: o desconhecido soma risco, nunca é ignorado).

A pontuação é uma **heurística de priorização**, não uma prova de
comprometimento — ver README.md ("Limites honestos").

## Decisões

- **Sem conexão com os provedores (v1).** Não existe API pública gratuita
  que liste "apps de terceiros autorizados" com escopos e último uso para
  Google/Microsoft/GitHub pessoais. A v1 lê um inventário local montado
  pelo usuário a partir das telas oficiais — honesto, sem credencial e sem
  prometer uma integração que não existe.
- **Sem dependência externa no painel.** HTML/CSS/JS vanilla: zero
  requisição a CDN, zero fonte externa, zero telemetria. A CSP pode ser
  `default-src 'none'` com `script-src 'self'` — e o console fica silencioso.
- **Servidor local, nunca na rede.** O `serve` vincula só `127.0.0.1`. O
  painel não é publicado: o relatório contém os nomes dos seus apps.
- **Catálogo versionado no código.** Escopos novos entram no `catalog.ts`
  com peso e descrição em pt-BR; o desconhecido é tratado com cautela até
  ser catalogado.
- **Erros genéricos.** Nenhuma mensagem de erro expõe caminho interno,
  stack trace ou conteúdo do inventário (A8).

## Mapa OWASP (A30)

| Achado / controle | OWASP Top 10:2025 |
|---|---|
| Path traversal no `serve` (resolução + prefixo) | A01 Broken Access Control |
| CSP por header + frame-buster + escape de saída | A05 Injection (XSS) |
| Dependências pinadas, lockfile, CI bloqueante | A03 Supply Chain Failures |
| Sem segredo no código; Gitleaks + secret scanning | A04 Cryptographic Failures |
| Validação Zod estrita de toda entrada | A05 Injection / A10 Exceptional Conditions |
| Erro genérico, sem stack trace | A10 Mishandling of Exceptional Conditions |
| Logs sem dado sensível (o CLI não loga conteúdo) | A09 Logging and Alerting Failures |
| Configuração segura por padrão (localhost, headers) | A02 Security Misconfiguration |

Teste adversário (A21): ver `tests/adversarial.test.ts` e o THREAT-MODEL.md.

## Testes

`npm test` (Vitest): pontuação (fórmula e faixas), validação do inventário,
guias de revogação, relatório, servidor (headers, traversal, métodos) e
adversário (XSS via nome de app, `__proto__`, arquivo gigante).
`npm run check:console` abre o painel no Chromium headless e exige console
zero mensagens (regra 24 / A39).
