# Privacidade — ConsentGuard

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.

## Registro das operações de tratamento (art. 37 da LGPD, 2026-12-26)

Quem trata é a própria pessoa, na própria máquina. Operação: ler o
inventário de consentimentos OAuth que ela exporta do Google,
Microsoft ou GitHub (nome do app, provedor, escopos concedidos, datas
de concessão e último uso) para pontuar risco e montar o guia de
revogação. Finalidade: auditoria dos acessos da própria conta. Base
legal: legítimo interesse da pessoa em proteger a própria conta,
com o arquivo fornecido por ela. Compartilhamento: nenhum; o painel
local escuta só em 127.0.0.1, o relatório fica em arquivo local e
nenhum token é pedido, guardado ou enviado. Retenção: o inventário e
o relatório vivem onde a pessoa salvou e ela apaga quando quiser.
Medidas: servidor só local, cabeçalho Host restrito contra DNS
rebinding, limites de tamanho na leitura do inventário.
