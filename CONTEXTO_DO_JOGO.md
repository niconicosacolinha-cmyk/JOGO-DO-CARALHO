# CONTEXTO_DO_JOGO --- Documento Mestre

**Última atualização:** 17/12/2026\
**Objetivo:** fornecer ao Codex uma referência confiável sobre a visão,
as regras conhecidas, a estrutura e o estado de desenvolvimento do jogo.

> **Regra fundamental para o Codex:** este documento descreve o contexto
> e as decisões conhecidas, mas não substitui a inspeção do código
> atual. Não presuma que uma mecânica está implementada só porque
> aparece aqui. Diferencie sempre: (1) regra confirmada, (2)
> implementação encontrada no código, (3) ideia futura e (4) informação
> ainda não confirmada.

------------------------------------------------------------------------

# 1. Visão do projeto

O projeto começou como um jogo da memória para um Projeto Integrado da
faculdade, mas a intenção é expandi-lo para um jogo com elementos de
roguelike, estratégia, progressão, habilidades de cartas, sacrifícios,
desbloqueios, chefes e combinações.

O jogador não deve apenas encontrar pares: deve administrar recursos,
lidar com consequências e desbloquear novas possibilidades.

## Identidade visual e referências

-   Atmosfera dark fantasy, gótica, ocultista e sombria.
-   Referências estéticas: Bloodborne, Dark Souls, Elden Ring, Diablo e
    Persona 3 Reload.
-   Interface limpa e legível, sem excesso de elementos.
-   Imagens próprias para cartas, molduras, ícones e elementos da
    interface.
-   Não substituir arte personalizada por emojis, ícones genéricos ou
    placeholders sem autorização.

O objetivo é construir um jogo próprio, com identidade, mecânicas
interligadas e espaço para expansão.

# 2. Tecnologias e estrutura

Tecnologias utilizadas: - HTML - CSS - JavaScript - LocalStorage

Arquivos principais conhecidos: - `index.html` - `styles.css` -
`script.js` ou `scripts.js` --- **confirmar o nome real no HTML e na
pasta do projeto antes de editar**.

Pastas conhecidas: - `imagens/` - `sons/`

O projeto é desenvolvido no Visual Studio Code. O Codex deve trabalhar
diretamente na pasta aberta do projeto, quando tiver permissão.

# 3. Regras de trabalho obrigatórias para o Codex

O maior problema no desenvolvimento até agora foi o ciclo de alterações
contraditórias, correções em sequência, reescritas desnecessárias e
funcionalidades quebradas por mudanças em outros pontos.

Por isso:

1.  Antes de editar, leia os arquivos relevantes e rastreie como a
    funcionalidade funciona de ponta a ponta.
2.  Não peça ao usuário para copiar trechos de código que você consegue
    ler diretamente na pasta do projeto.
3.  Não invente nomes de variáveis, funções, IDs, arquivos ou regras.
    Confira se existem.
4.  Não reescreva uma função ou sistema inteiro quando uma alteração
    localizada resolver.
5.  Não remova funcionalidades existentes para simplificar o código.
6.  Não misture mecânicas diferentes. Exemplo: Substituição e Extinção
    são conceitos independentes.
7.  Antes de adicionar uma habilidade, procure todos os pontos em que
    ela pode interagir: virar carta, comparar pares, errar, acertar,
    substituir, atualizar recursos, encerrar partida e salvar estado.
8.  Verifique se um efeito pode ser acionado duas vezes pelo mesmo
    evento.
9.  Depois de editar, verifique erros de sintaxe, referências
    inexistentes e possíveis conflitos.
10. Não diga que algo está pronto ou funcionando sem ter verificado.
11. Se uma regra deste documento entrar em conflito com o comportamento
    do código, explique a diferença antes de fazer uma mudança que
    altere o funcionamento.
12. Se faltar uma regra essencial, faça uma pergunta objetiva. Não
    preencha lacunas inventando.
13. Preserve a arte, os nomes, a identidade visual e os efeitos sonoros
    existentes.
14. Faça alterações pequenas e coerentes, mas implemente a solução
    completa quando a tarefa exigir integração entre arquivos.
15. Antes de mudanças grandes, recomende ou crie um ponto de
    restauração/backup.

## Fluxo de trabalho esperado

Para cada tarefa: 1. Diagnosticar o estado atual. 2. Identificar
arquivos, funções, variáveis e eventos envolvidos. 3. Explicar
brevemente o plano e possíveis riscos. 4. Implementar diretamente nos
arquivos, se houver acesso e permissão. 5. Verificar sintaxe e
referências. 6. Testar o que for possível automaticamente. 7. Informar
exatamente o que foi alterado e o que ainda precisa ser testado
manualmente no navegador.

Não comece uma refatoração geral sem autorização. A prioridade é
estabilidade e preservação do que já funciona.

# 4. Mecânica principal: jogo da memória

A base é encontrar pares de cartas iguais.

O tabuleiro original tinha 12 cartas, formando 6 pares. Cada carta usa
uma imagem própria.

Elementos conhecidos da lógica: - Seleção/virada de cartas. - Comparação
de pares. - Cartas encontradas (`matched`). - Bloqueio durante animações
ou resolução de jogadas. - Contagem de erros. - Embaralhamento e
montagem do tabuleiro. - Efeitos específicos associados a determinadas
cartas.

O jogo deve continuar funcionando como jogo da memória mesmo com a
expansão das habilidades.

# 5. Recursos e progressão

## Discernimento / nível

O sistema de progressão foi concebido para variar conforme acertos,
erros e bônus:

**Variação = acertos + bônus aplicáveis − erros.**

A implementação real deve ser conferida, pois valores e regras foram
alterados ao longo do desenvolvimento.

O jogador pode progredir em níveis positivos ou negativos. A intenção é
que os dois caminhos tenham consequências e desbloqueios.

## Loucura

Recurso associado a consequências negativas e a habilidades específicas.
A Bruxa, por exemplo, tem uma habilidade planejada/definida de aumentar
a loucura quando ocorre um erro envolvendo sua carta.

## Moedas

Existe um sistema de moedas em desenvolvimento. Uma regra discutida é
conceder moedas conforme o resultado da partida, incluindo recompensas
adicionais em algumas habilidades. Conferir o código e as decisões mais
recentes antes de afirmar os valores atuais.

# 6. Desbloqueios e progressão

## Fogueira --- nível +10

A Fogueira é desbloqueada ao alcançar nível +10. Ela introduz uma
mecânica de substituição de cartas e possui habilidades próprias.

## Bruxa --- nível -10

A Bruxa é desbloqueada ao alcançar nível -10. A ideia
implementada/discutida inclui adicionar duas cartas da Bruxa ao
tabuleiro, aumentando a quantidade total de cartas.

## Faixas futuras

Há intenção de expandir a progressão para +10 até +20 e -10 até -20, com
novos desbloqueios e consequências. Não presumir que essas faixas já
estejam implementadas.

# 7. Fogueira

A Fogueira tem uma mecânica de substituição.

Com a Fogueira desbloqueada, o jogador deve escolher visualmente uma
carta do tabuleiro para sacrificar/substituir. A seleção deve ser feita
clicando na própria carta, e não escolhendo um nome em uma lista de
botões.

Elementos e nomes já utilizados: - `fogueiraDesbloqueada` -
`simboloSacrificado` - `bonusFogueira`

Regras/intenções registradas: - O símbolo sacrificado é registrado. - O
par correspondente é substituído pela Fogueira, mantendo a consistência
do tabuleiro. - A Fogueira possui o efeito **Discernimento ++**: ao
acertar a combinação da Fogueira, concede +2 de discernimento. - A
Fogueira possui a habilidade **Substituição**, mas a mecânica genérica
de substituição não deve ser confundida com outros efeitos que reagem a
uma substituição.

**Atenção:** houve versões em que `bonusFogueira` aparecia incrementando
+1, enquanto a intenção descrita era +2 de discernimento. Conferir o
código e não somar bônus duplicados. O valor final deve seguir a regra
confirmada pelo usuário.

# 8. Bruxa

A Bruxa é desbloqueada no nível -10.

A ideia é adicionar duas cartas da Bruxa ao campo, elevando a quantidade
de cartas.

Habilidades definidas: - **Loucura ++:** quando ocorre erro envolvendo a
Bruxa, o jogador recebe +2 de loucura. - **Adição ++:** aumenta o número
de cartas no campo.

Foi discutida uma estrutura genérica de efeitos, em vez de criar
condicionais isoladas para cada carta. Uma estrutura conceitual
mencionada foi `efeitosCartas`, com dados como efeitos associados e
quantidade de cartas. Verificar o código atual antes de reutilizar ou
modificar essa estrutura.

# 9. Substituição e Extinção --- não confundir

Esta distinção é uma decisão explícita do projeto.

## Substituição

É uma mecânica/evento em que uma carta do tabuleiro é substituída por
outra. Pode ser iniciada por uma habilidade, como a da Fogueira, ou por
outros sistemas futuros.

## Extinção

A Extinção é um efeito independente que deve ser ativado quando uma
carta qualquer for substituída, conforme suas condições.

A Extinção **não é a mecânica de substituição da Fogueira** e não deve
ser implementada como se fosse uma habilidade exclusiva dela.

Arquiteturalmente, a intenção é: 1. Algum sistema realiza uma
substituição. 2. O jogo reconhece que ocorreu um evento de substituição.
3. O sistema de Extinção verifica suas condições e ativa o efeito
correspondente.

O Codex deve recuperar a implementação e as regras exatas já presentes
nos arquivos e nas instruções recentes do usuário. Não inventar o efeito
final da Extinção caso não esteja claro no código/documentação.

# 10. Sistema de efeitos genéricos das cartas

A intenção é permitir que cartas tenham uma ou mais habilidades, sem
criar um sistema completamente independente para cada carta.

Nomes de efeitos já discutidos: - `adicao` - `substituicao` -
`erroDuplo` - efeitos de discernimento - `extincao`

Exemplos de associações já discutidas: - Bruxa: `adicao` e
`erroDuplo`. - Fogueira: `substituicao` e bônus de discernimento.

Esses nomes são referências de design; conferir a nomenclatura e a
estrutura efetivamente implementadas antes de editar.

O sistema deve evitar: - Aplicar o mesmo efeito duas vezes por um único
evento. - Aplicar efeitos de uma carta quando ela não participa da
jogada. - Misturar a habilidade da carta com o evento genérico que ela
provoca. - Criar dependências rígidas entre efeitos que deveriam ser
independentes.

# 11. Terceira carta / Carta C

Existe uma mecânica de terceira carta, com referências no código a: -
`cartaCAtiva` - `usarTerceiraCarta()` - `botaoCartaC`

A mecânica altera a resolução normal de uma jogada de duas cartas. Há
regras específicas para situações em que não existe uma terceira carta
disponível e para a contabilização de erros.

O usuário já relatou preocupação com erros sendo contabilizados em
duplicidade. Ao alterar essa área, rastrear cuidadosamente cada caminho
de execução: erro automático, comparação normal, uso da Carta C,
atualização do contador, perda de vida e atualização de combo.

Não alterar o comportamento sem ler a implementação completa.

# 12. Visão / lanterna

Existe uma habilidade de Visão que revela temporariamente as cartas.

Nomes/elementos já utilizados: - `#visao` - `visaoAtiva` - `usosVisao`

A duração mencionada em versões do código variou; conferir o valor
atual. A intenção futura inclui melhorias como: - Mais utilizações. -
Maior duração. - Alterações visuais na lanterna, representando níveis de
melhoria.

Existem imagens personalizadas para a lanterna, incluindo versões vazia
e com diferentes quantidades de olhos.

# 13. Cartas conhecidas e efeitos específicos

Cartas da base inicial: - Guerra. - Luxúria. - Riqueza. - Morte. -
Natureza. - Sabedoria.

Outras cartas ou entidades já mencionadas: - Fogueira. - Bruxa. -
Morning Star. - Armadura.

**Morning Star é associada à carta Guerra** no contexto discutido.
Confirmar como o nome aparece no código e na interface.

Há regras específicas de substituição discutidas: - Substituir Sabedoria
pode conceder +2 de discernimento. - Substituir Natureza pode resultar
em -2 níveis.

Essas regras são distintas do bônus de acertar um par e devem ser
conferidas na implementação atual antes de alterações.

Não inventar uma tabela de combinações entre cartas. Só registrar
combinações depois de o usuário confirmar suas regras.

# 14. Armadura --- próxima mecânica planejada

A Armadura foi mencionada como um desbloqueio futuro associado ao nível
40.

Há referência a uma habilidade chamada **Substituição**, mas o
funcionamento exato da Substituição da Armadura ainda precisa ser
confirmado pelo usuário e/ou recuperado de documentação/código anterior.

**Não assumir que a Armadura funciona igual à Fogueira. Não inventar
custos, alvos, condições, recompensas ou combinações.**

Antes de implementar: 1. Examinar se já existe imagem/arquivo da
Armadura. 2. Procurar referências a `armadura` no projeto. 3.
Identificar qualquer código parcial. 4. Perguntar ao usuário pelas
regras que ainda não estiverem documentadas. 5. Registrar as regras
confirmadas neste documento antes de implementar.

Não considerar como confirmada qualquer tabela de combinações ou
recompensa mencionada sem confirmação explícita do usuário.

# 15. Interface e identidade visual

Elementos de interface já desenvolvidos ou discutidos: - Fundo de
mesa. - Verso personalizado das cartas. - Barra de progressão
vertical. - Orbe de nível. - Contadores de recursos. - Botão de Visão. -
Molduras de desbloqueio. - Imagens personalizadas. - Efeitos visuais e
sonoros.

## Orbe de nível

IDs utilizados: - `#orbe-nivel` - `#valor-nivel`

O nível deve aparecer no orbe, na parte inferior esquerda.

## Barra de progressão

IDs: - `#barra-nivel` - `#progresso`

A intenção visual é representar progresso positivo em dourado e negativo
em vermelho. Uma fórmula já discutida usava
`Math.min(Math.abs(nivel) * 3.5, 35)` para a porcentagem, mas o código
atual deve ser conferido antes de reutilizar essa fórmula.

## Notificações de desbloqueio

IDs utilizados: - `#notificacao-nivel` - `#moldura-nivel` -
`#carta-desbloqueada` - `#efeito-desbloqueio` - `#fechar-notificacao`

A notificação deve mostrar a carta desbloqueada e seus efeitos dentro de
uma moldura temática, em vez de usar `alert()` genérico do navegador.

A moldura mencionada em versões recentes é `moldura-amaldicoado.png`.
Conferir os arquivos atuais.

## Cartas

As cartas devem manter suas imagens personalizadas e podem ter animações
de hover. A grade original usava quatro colunas de 160 px, mas a
expansão do tabuleiro exige verificar o layout atual. Existe uma ideia
futura de permitir que o jogador escolha quantas cartas ficam por linha;
não é prioridade até o sistema principal estar estável.

# 16. Áudio

Arquivos de som mencionados: - `sons/Virar.mp3` - `sons/guardar.mp3` -
`sons/quebrou.mp3` - `sons/ganhou.mp3`

Preservar os sons e suas associações com ações. Não remover ou renomear
sem verificar todas as referências.

# 17. LocalStorage e persistência

Chaves conhecidas: - `nivel` - `fogueiraDesbloqueada` -
`bruxaDesbloqueada` - `simboloSacrificado`

Outros estados podem estar salvos. O Codex deve fazer inventário de
todas as leituras e gravações no LocalStorage.

Preservar progresso e desbloqueios. Evitar: - Sobrescrever dados
válidos. - Criar estados incompatíveis. - Repetir recompensas após
recarregar. - Perder desbloqueios. - Aplicar efeitos novamente ao
restaurar o estado.

Não limpar o LocalStorage durante testes sem autorização ou sem explicar
claramente o impacto.

# 18. Conteúdo futuro

Ideias de expansão ainda não necessariamente implementadas: - Nível 30:
chefe de esqueletos. - Nível 40: Armadura. - Nível 50: chefe Súcubo. -
Novas cartas e habilidades. - Combinações entre cartas. - Artefatos e
maldições. - Moedas e melhorias. - Progressão em faixas positivas e
negativas. - Mais opções estratégicas e variedade entre partidas.

Essas ideias não devem ser tratadas como funcionalidades prontas.

# 19. Estado de desenvolvimento e problemas recentes

O projeto já possui uma base funcional e vários sistemas adicionais, mas
houve dificuldades de integração durante tentativas de implementação com
assistentes de programação.

Problemas relatados: - Alterações que não produziam o efeito esperado. -
Uma correção quebrando outra funcionalidade. - Contagem duplicada de
erros. - Código reescrito repetidamente sem diagnóstico completo. -
Notificações que ficavam presas na tela. - Dificuldades com a execução
pelo Live Server.

Erro mais recente relatado em 17/12/2026:
`Uncaught SyntaxError: Unexpected end of input`

O erro foi apontado na linha 1248 do JavaScript. A suspeita era uma
chave de fechamento ausente, mas a causa precisa ser determinada
examinando o arquivo atual, não presumida.

O estado real do projeto muda conforme as alterações feitas no
computador. O Codex deve sempre priorizar os arquivos atuais.

# 20. Próximas prioridades

Prioridade recomendada: 1. Abrir e auditar o projeto real. 2. Confirmar
qual arquivo JavaScript está sendo carregado pelo HTML. 3. Verificar
erros de sintaxe e console. 4. Mapear os sistemas existentes e seus
pontos de integração. 5. Testar o fluxo principal do jogo. 6. Corrigir
problemas de estabilidade sem remover funcionalidades. 7. Documentar as
regras exatas das mecânicas já definidas. 8. Implementar a próxima
mecânica somente depois de confirmar suas regras.

A próxima mecânica que o usuário pretende desenvolver é a **Armadura**,
associada ao nível 40. Seu comportamento detalhado ainda precisa ser
confirmado.

# 21. Objetivo final

Quero construir um roguelike próprio, com jogo da memória como base,
progressão, recursos, habilidades interligadas, escolhas estratégicas,
atmosfera gótica e conteúdo expansível.

O foco do usuário é criar mecânicas, experimentar ideias e vê-las
funcionando no jogo. O trabalho repetitivo de copiar e colar código,
corrigir contradições e reescrever sistemas inteiros tem sido frustrante
e deve ser reduzido ao máximo.

O papel do Codex é atuar como agente de desenvolvimento: compreender o
projeto, editar diretamente os arquivos quando autorizado, testar o que
puder e preservar o trabalho já feito.

**Primeiro entenda. Depois planeje. Então implemente com cuidado. Nunca
invente regras nem declare sucesso sem verificar.**
