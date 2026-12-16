# Matriz de camadas de testes — consent-guard (baseline A65, regra 36)

Auditoria quíntupla 14/12/2026. Todas as camadas da matriz canônica
(`matriz-camadas-testes.md`) consideradas: evidência automatizada, ou N/A
justificado por superfície inexistente (nunca por improbabilidade), ou GAP
nomeado com dono e prazo. Camada com GAP não é conformidade declarada.

| Camada | Estado | Evidência / motivo do N/A / GAP |
|---|---|---|
| Unidade | evidência | suíte em tests/adversarial.test.ts (+5 arquivos) rodando no CI |
| Componente | evidência | testes de componente/módulo na suíte do CI |
| Integração | evidência | testes de integração/fluxo na suíte do CI |
| Contrato/API | evidência | schema/validação de entrada testados na suíte |
| Sistema | evidência | fluxo completo exercitado pela suíte |
| E2E/UI | evidência | navegador real no CI (console silencioso A39/E2E) |
| Acessibilidade | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Visual/regressão | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Performance | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Carga | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Estresse | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Soak | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Spike | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Segurança SAST | evidência | CodeQL/Semgrep bloqueante no CI (A3/A19) |
| Segurança DAST | N/A | sem site publicado |
| Segurança IAST | N/A | sem runtime instrumentável em produção (sem servidor hospedado próprio) |
| SCA | evidência | SCA + Dependabot + SBOM no CI (A2/A25) |
| Secret scan | evidência | Gitleaks + TruffleHog bloqueantes (A1/A42/A51) |
| Fuzz | evidência | fuzz de parsers/entradas no CI (A46) |
| Pentest | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Mutação | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Property-based | evidência | property-based na suíte |
| Snapshot | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Compatibilidade | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Dispositivo | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Responsivo | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Offline/PWA | N/A | sem PWA nem site publicado |
| Migração/dados | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Backup/restore | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Caos/resiliência | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Observabilidade | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23); evidência genérica removida na auditoria quíntupla 15/12/2026 (A65) |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |

GAPs abertos nesta data (dono Pôti, prazo 2026-12-21): Acessibilidade, Visual/regressão, Performance, Carga, Estresse, Soak, Spike, Pentest, Mutação, Snapshot, Compatibilidade, Dispositivo, Responsivo, Migração/dados, Backup/restore, Caos/resiliência, Observabilidade, Smoke/sanidade, i18n.

## Elevação onda 5 — piso A81–A90 (baseline v2.28, regra 46, 16/12/2026)

Ferramenta real com comando que reprova, não menção. Ratchet medido:
threshold no valor atual medido (piso inteiro) ou acima; meta de subida
registrada (coverage linhas/funções ≥90, branches ≥85; mutação high=90),
próxima subida na passada seguinte sem descer o já alcançado.

| Camada | Ferramenta real + comando |
|---|---|
| Coverage threshold (A82) | vitest coverage-v8 thresholds 97/98/96/97 (statements/branches/functions/lines) (medido 97.63/98.27/96.66/97.43); roda no CI de push (`npm run test:coverage`) |
| Mutação (A83) | Stryker src/scoring.ts (vitest runner), score medido 95.93, break=90 em stryker.conf.json; workflow agendado `elevacao.yml` |
| Axe/a11y (A84) | AGUARDANDO pausa de design 16/12 10:26 — sem mudança de interface nesta passada; dono Pôti, retomar na liberação |
| Regressão visual (A85) | AGUARDANDO pausa de design 16/12 10:26 — baseline não gerada nesta passada; dono Pôti, retomar na liberação |
| Performance (A86) | AGUARDANDO pausa de design 16/12 10:26 (budget era medido no script de UI); dono Pôti, retomar na liberação |
| Frescor (A87) | N/A: sem arquivos de dados (catálogo/guia no código, sem dataset) — superfície de dados inexistente |
| innerHTML (A88) | 6 atribuições innerHTML confirmadas escapadas (esc()/escapeHtml em todo valor do relatório; payload <img onerror> provado em tests/adversarial.test.ts) |
| Monolito UI (A89) | nenhum arquivo de UI >800 linhas (conferido na onda 5) |
| Snapshot local (A90) | trabalho a partir do HEAD remoto confirmado via API; push com parent = HEAD da hora; snapshot local sincronizado após o push |
