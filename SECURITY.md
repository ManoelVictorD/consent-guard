# Política de segurança — consent-guard

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para vulnerabilidades de segurança.

Reporte por e-mail para **victorduarterabelo@gmail.com** com o assunto
`[consent-guard] Relatório de segurança`, incluindo:

1. Descrição da vulnerabilidade e o impacto que você vê;
2. Passos para reproduzir (inventário mínimo, comando, versão);
3. Se houver, sugestão de correção.

Prazo de resposta: **até 5 dias úteis** para o primeiro retorno;
correção de item crítico em **até 30 dias**. Você será creditado no
`CHANGELOG` (ou anonimamente, se preferir).

## O que este projeto faz com os seus dados

- **Nada sai da sua máquina.** O CLI lê um inventário local, gera um
  relatório local e serve um painel local (`127.0.0.1`).
- **Nenhuma credencial.** O projeto nunca pede senha, token ou chave — e
  nunca se conecta a Google, Microsoft ou GitHub.
- **O relatório contém só o que você informou** (nomes de apps, escopos e
  datas do seu inventário). Não compartilhe o relatório gerado: ele
  descreve os acessos da sua conta.
- **Sem telemetria, sem analytics, sem cookie.** O painel não faz nenhuma
  requisição para fora da sua máquina.

## Escopo da política

Esta política cobre o código deste repositório (CLI, painel, CI e
documentação). Problemas nas plataformas dos provedores (Google, Microsoft,
GitHub) devem ser reportados aos programas de segurança deles.
