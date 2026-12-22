# Produto — ConsentGuard

Auditoria de consentimentos OAuth (Google/Microsoft/GitHub) com pontuação de risco e guia de revogação em pt-BR — somente leitura, sem credencial armazenada.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Árvore de oportunidade e solução (OST, baseline A131)

North Star registrada nesta passada a partir da métrica de sucesso
existente, como definição registrada e sem telemetria afirmada:
auditorias concluídas com os acessos esquecidos identificados e o guia
de revogação aberto, sem credencial pedida nem dado saindo da máquina.

Resultado buscado: quem autorizou dezenas de aplicativos em conta
Google, Microsoft ou GitHub descobre quais acessos continuam vivos,
quanto risco cada um carrega e como revogar, antes que um token
roubado entre sem senha e sem segundo fator.

Oportunidades, da dor documentada:

- A tela de cada provedor mostra aplicativo por aplicativo, sem
  pontuação de risco nem tradução do que o escopo permite fazer.
- Aplicativo esquecido há meses continua com token válido, e trocar a
  senha não remove esse acesso.
- Phishing de consentimento e de código de dispositivo contorna o
  segundo fator justamente pela porta do acesso autorizado.
- Ferramenta empresarial paga não atende a pessoa física nem o DPO de
  empresa pequena que precisa auditar em português simples.

Soluções comparadas:

| Solução | Veredito | Motivo |
|---|---|---|
| Inventário montado pelo usuário a partir das telas oficiais, pontuação de risco explicada em português e guia de revogação por provedor, tudo local e somente leitura (adotada) | Adotada | Audita sem pedir senha, token ou conexão com a conta, que é o que o produto quer proteger |
| Conectar direto nas contas para ler os consentimentos sozinho | Descartada | Pediria justamente o acesso amplo que a auditoria condena e criaria um alvo novo |
| Lista manual em planilha, sem pontuação | Descartada como produto principal | Registra nomes, mas não traduz escopo nem ordena o que revogar primeiro |
| Coleta assistida guiada por provedor, passo a passo dentro do painel | Adiada | Reduz o trabalho de montar o inventário, mas só vale depois de provar que montar o arquivo é onde a pessoa desiste |

Teste de suposição da próxima evolução: antes de construir a coleta
assistida, testar onde a pessoa trava ao montar o inventário.
Hipótese declarada antes de medir: pelo menos 6 de 10 participantes completam o
inventário de um provedor em até 15 minutos seguindo o formato documentado, sem ajuda. Abaixo disso, a evolução prioritária vira guiar
a coleta tela a tela, antes de qualquer regra nova de pontuação.

## Classificação de Kano (baseline A158)

Origem declarada: hipótese fundamentada no uso documentado no README,
sem amostra de usuários e sem nenhum coeficiente de satisfação ou de
insatisfação inventado. Coeficiente só entra quando o par de perguntas
funcional e disfuncional for aplicado a amostra real.

| Funcionalidade | Classe | Justificativa |
|---|---|---|
| Somente leitura: nunca pedir senha, token ou credencial e nunca conectar na conta | Obrigatória | Auditor que pede a chave vira o risco que ele denuncia |
| Escopo traduzido para linguagem simples, como lê seus e-mails | Obrigatória | Nome técnico de permissão não diz o tamanho do acesso |
| Guia de revogação passo a passo por provedor, com link oficial | Obrigatória | Descobrir o acesso sem saber revogar deixa a porta aberta |
| Pontuação de risco de 0 a 100 com o motivo de cada ponto | Desempenho | Quanto mais explicada a nota, melhor a ordem de revogação |
| Marca de esquecido por tempo sem uso ou sem registro | Desempenho | Acesso parado é o alvo mais barato para quem rouba token |
| Painel local com indicadores, filtros e detalhe por aplicativo | Atrativa | Ver a distribuição de risco de uma vez muda a percepção do tamanho do problema |
| Relatório em Markdown para arquivar e compartilhar com a equipe | Atrativa | Transforma auditoria pessoal em evidência de governança |
| Inventário de exemplo já preenchido para testar | Indiferente para a maioria | Ajuda a conhecer, mas o valor está no inventário de verdade |
| Revogação automática executada pela ferramenta | Reversa | Exigiria acesso de escrita nas contas e quebraria o somente leitura que sustenta a confiança |
| Envio do inventário para nuvem para comparar com outros usuários | Reversa | Mapa de acessos de uma pessoa é dado sensível de segurança e não pode virar base de terceiro |

Regra de lançamento: funcionalidade obrigatória incompleta reprova o
lançamento. Indiferente ou reversa não entra sem justificativa
registrada neste documento.
