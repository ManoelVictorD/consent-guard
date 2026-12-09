# Plano de resposta a incidente — consent-guard

> Documento curto (baseline A26): quem age, como conter, prazo, como
> comunicar e como registrar. Vale para vulnerabilidade encontrada no código,
> segredo vazado ou dependência comprometida.

## 1. Quem age

- **Responsável:** Manoel Victor Duarte (mantenedor do repositório).
- **Canal de reporte:** e-mail victorduarterabelo@gmail.com — ver
  `SECURITY.md` (nunca issue pública para vulnerabilidade).

## 2. Como conter (por tipo)

| Cenário | Contenção imediata |
|---|---|
| Segredo commitado | Revogar/rotacionar o segredo **antes** de apagar do histórico; reescrever o histórico se necessário; verificar o secret scanning |
| Dependência vulnerável (HIGH/CRITICAL) | Fixar versão corrigida no `package.json`/`package-lock.json`; se não houver correção, remover ou substituir a dependência; nunca "aceitar e seguir" sem registro no THREAT-MODEL |
| Pacote malicioso (MAL-*) no lockfile | Travar a versão anterior ao incidente; auditar o que o pacote tocou; rotacionar credenciais da máquina que instalou |
| XSS/bypass no painel | Corrigir o escape, adicionar caso ao `tests/adversarial.test.ts`, re-verificar o console com `npm run check:console` |
| Action de CI comprometida | Travar o SHA anterior; revisar os runs afetados; rotacionar segredos do repo se houve exfiltração |

## 3. Prazos

- **Crítico (exploração ativa ou segredo vazado):** contenção em até 24 h.
- **Alto:** correção em até 7 dias.
- **Médio/Baixo:** próximo ciclo, com registro no THREAT-MODEL.

## 4. Como comunicar

- Usuários do projeto: issue/Release notes no GitHub com o que aconteceu, o
  que foi feito e o que cada usuário deve fazer (ex.: atualizar, revogar).
- Sem dado pessoal envolvido no projeto (ferramenta local) — não há
  comunicação à ANPD nem a titulares decorrente deste repositório.

## 5. Como registrar

- Post-mortem curto no repositório (ou no workspace) com: o que aconteceu,
  causa raiz, correção aplicada, teste que impede a regressão e lição para a
  baseline. O THREAT-MODEL.md é atualizado na mesma passada (baseline viva).
