# SLO do ConsentGuard

Serviço medido: o painel local auto-hospedado (`src/serve.ts`, com
`/api/health` e `/api/report`) e a CLI de auditoria de consentimentos
OAuth. Não há instância hospedada pública: o SLO vale para a máquina
do operador que roda o painel, e é medido por sonda dele.

## Alvos (SLO)

- **Disponibilidade do painel: 99,0%** das sondas de `GET /api/health`
  a cada minuto, em janela móvel de 30 dias. O alvo é menor que o de
  serviço hospedado porque a máquina é do operador (reinício, rede
  local e energia estão fora do controle do projeto).
- **Relatório utilizável: 99,5%** das execuções de inventário com
  entrada válida terminam com relatório e guia de revogação, sem
  travar em app desconhecido. App fora do catálogo entra como risco
  não classificado, nunca some do relatório.
- **Latência do relatório:** p95 de até 5 s para inventário de até
  100 apps na máquina do operador, medido do comando ao relatório
  servido em `/api/report`.

## Error budget

99,0% em 30 dias dão um error budget de 1,0%, cerca de 7,2 h de painel
fora do ar por mês. Consumir metade em uma semana obriga registrar a
causa (máquina, rede ou defeito do painel) antes de nova release; se
for defeito da versão publicada, o passo é o procedimento de ROLLBACK
de `docs/ROLLBACK.md`: voltar à release anterior boa, subir o painel
dela e conferir `/api/health` e um relatório de exemplo. Token ou
inventário vazando em log não é item de orçamento: é incidente.

## Medição e revisão

Sem sonda do operador registrada, o SLO é declarado não comprovado no
período, nunca cumprido por ausência de reclamação. Revisão a cada
release maior; se um dia houver instância hospedada, o alvo sobe para
99,5% com sonda externa por minuto.

## Consequência do estouro do orçamento (ESP-10, 2026-12-26)

O orçamento acima já existia; faltava a consequência, que passa a
valer nesta data. Se os 1,0% de indisponibilidade do painel em 30
dias acabarem, ou se o relatório utilizável cair abaixo de 99,5% na
janela, param catálogo novo, provedor novo e mudança de pontuação:
só entra correção urgente nomeada pelo mantenedor (relatório que
some com app, guia de revogação que aponta para o lugar errado) e
correção de segurança, até sete dias seguidos dentro do alvo com
sonda registrada. Quem declara o estouro e libera a retomada é o
mantenedor, anotando a causa neste arquivo. App poderoso classificado
como baixo risco não consome orçamento: é incidente, porque a pessoa
deixa de revogar justamente o acesso perigoso.
