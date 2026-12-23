# Runbook de operação: ConsentGuard

Procedimento de operação derivado do README, dos workflows em
`.github/workflows/` e de `docs/ROLLBACK.md` e `docs/SLO.md` deste
repositório. Sem endpoint, contato ou etapa inventados: o que não
existe aqui não está neste roteiro.

## Escopo

Auditoria de consentimentos OAuth em pt-BR (Google, Microsoft e GitHub): quais apps têm acesso, quanto risco representam e como revogar. Painel local auto-hospedado e CLI; não há instância hospedada pública.

## Subida local

- `npm ci` e `npm run build` compilam a CLI e copiam o painel para
  `dist/panel`.
- Painel local: `npm run serve` (equivalente a `node dist/cli.js serve`)
  e abra `http://127.0.0.1:4173`, somente local; feche com Ctrl+C.
- Verificação: `npm test`, `npm run lint`, `npm run typecheck` e
  `npm run check:console`.

## Publicação

- Publicação é release: tag no padrão `v*.*.*` dispara
  `.github/workflows/release.yml`. Não há GitHub Pages nem deploy de
  site; cada operador roda o painel na própria máquina.

## Saúde e verificação

- Sonda de saúde do painel local: `GET /api/health`, com alvo de 99,0%
  das sondas de minuto em janela de 30 dias, e relatório em
  `/api/report`, conforme `docs/SLO.md`.
- O risco de cada consentimento precisa estar em texto e na legenda,
  nunca só na cor do segmento da barra.

## Incidente

- Painel fora do ar na máquina do operador: confira o processo local e a porta 4173 antes de mexer em código; nenhum dado de consentimento sai da máquina, então incidente nunca envolve vazamento por servidor deste projeto.
- Registre o que foi observado, o commit em produção e o horário
  antes de corrigir; correção entra pelo fluxo normal, com CI verde,
  nunca por edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md` e o roteiro de
  `INCIDENT-RESPONSE.md` quando ele existir na raiz.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela (no Pages, redeploy do commit da tag; em
  serviço ou binário, a imagem ou o instalador da release), sem tocar
  dado do usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois da restauração: página ou serviço abrindo, console
  limpo e suíte verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona deste repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo de resposta que não esteja em
  `SUPPORT.md` ou `docs/SLO.md`.
