# CONCEITO DO MAPA --- Sistema Radicular da Memória

**Data:** 23/12/2026
**Status:** DOCUMENTO HISTÓRICO / SUPERSEDUIDO. Tanto a proposta de Vazio e raízes descrita
abaixo quanto o mapa de conexões neurais que a sucedeu **foram substituídos** pela direção
atual definida pelo usuário: uma **folha velha, rasgada e manchada** (no estilo da
`moldura-amaldicoado.png`, vazia), que desliza pela lateral ao terminar uma partida e mostra
pontos clicáveis ligados por **tracejados**, no estilo de mapa convencional do Slay the Spire.

> `[VISÃO CONFIRMADA]` **Direção atual:** folha das memórias — ponto inicial 0, dicas em
> símbolo de papelzinho (uma nova dica por partida, somente se a anterior foi aberta, cada uma
> dando 1 cristal de cor aleatória), Anjo visível desde o início sem tracejado até o nível 10,
> e símbolos de cartas extintas com tracejado para recuperação. Tracejado = caminho disponível;
> ao clicar, uma luz vai do ponto 0 até o ponto escolhido e o trecho fica riscado por uma linha
> branca iluminada. O discernimento não interfere no movimento por enquanto — apenas o nível.

> **Convenção de leitura (alinhada ao `CONTEXTO_DO_JOGO.md`):**
> - `[VISÃO CONFIRMADA]` --- definida pelo usuário.
> - `[DIAGNÓSTICO]` --- observada no código atual, verificada por leitura dos arquivos.
> - `[PROPOSTA]` --- sugestão de sistema ainda **não aprovada**, aberta a revisão.
> - `[EM ABERTO]` --- decisão que depende do usuário antes de qualquer implementação.

------------------------------------------------------------------------

## 1. O núcleo da experiência

`[VISÃO CONFIRMADA]` O jogo é sobre **recuperar memórias**, não apenas sobre encontrar pares.
Encontrar uma combinação é estabelecer uma conexão, recuperar uma informação e produzir uma
nova percepção. Sacrifícios, substituições, combinações, erros e descobertas fazem parte
desse mesmo processo.

`[VISÃO CONFIRMADA]` O jogador reconstrói progressivamente uma estrutura mental que antes
estava incompleta: **"construir um mundo através do ato de lembrar"**.

`[VISÃO CONFIRMADA]` A forma das conexões **não deve parecer uma rede de neurônios**. Ao olhar
a estrutura de neurônios se conectando, o que faz sentido é **o crescimento de raízes de uma
árvore: linhas contínuas que se estendem, bifurcam, engrossam e se conectam entre si**. Essa
é a metáfora central do mapa e da navegação.

`[VISÃO CONFIRMADA]` Influências: Insight de Bloodborne (percepção que se amplia), mas com
uma diferença fundamental --- o Insight aqui **não apenas revela o que já existe**; ele
também **contribui para construir o próprio cenário**. A consciência não descobre um mundo
pronto: ela o reconstrói a partir do que lembra.

`[VISÃO CONFIRMADA]` Referências de atmosfera: dark fantasy gótica, ocultista, sombria
(Bloodborne, Dark Souls, Elden Ring, Diablo, Persona 3 Reload). Subtexto filosófico:
memória como identidade, desapego e transformação, atenção plena, libertação do ego,
fluxo e harmonia, reconstrução de uma consciência fragmentada. Transmitido pela
experiência, não por textos explicativos.

------------------------------------------------------------------------

## 2. Diagnóstico do mapa atual

`[DIAGNÓSTICO]` O mapa hoje existe como `#mapa-teia` (`index.html`), renderizado em SVG por
`desenharTeia()` em `scripts.js`. A navegação usa uma grade de pontos, 8 direções,
`expandirTeia()`, `ligacaoTeia()`, `custoPassoTeia()` e `passosTeia` (discernimento gasto
como passos). Há câmera com arrastar/zoom (`aplicarCameraTeia`, `focarJogadorTeia`,
`limitarCameraTeia`), terrenos (`raizes`, `teia`, `sangue`, `abismo`, `ponte`, `arvore`,
`caixao`, `estatua`), memórias como alvos (`mapaTeia.alvos`), assets especiais
(`bruxaMapa`, `gatoMapa`, `anjoMapa`, `olhoMapa`, `cavaleiroMapa`, `cuboMapa`) e
persistência em `localStorage["mapaTeia"]`. As curvas entre pontos são desenhadas por
`curvaNeuralTeia()` com classes `.fibra-neural`, `.brilho-neural`, `.centro-neural` ---
justamente a linguagem de neurônios que agora se mostrou inadequada.

`[DIAGNÓSTICO]` Quatro características produzem a sensação que o usuário relatou como
insatisfatória:

1. **O vazio não existe.** `desenharTeia()` preenche toda a área visível com um `pattern`
   de `imagens/cenario.png` (`#fundo-cenario-teia`). Há uma cena pronta e repetida antes
   de qualquer descoberta.
2. **O crescimento é de malha, não de memória.** `expandirTeia()` revela uma grade ao
   redor do jogador; `ligacaoTeia()` decide arestas por hash determinístico
   (`numeroTeia`) com limiar de 45%; `adicionarObstaculoPertoSimboloTeia()`,
   `posicionarMemoriaComTerrenoTeia()` e a posição de assets usam `Math.random()`.
   O resultado é imprevisível, mas sem direção artística.
3. **Os elementos parecem colados.** `desenharTerrenosComArteTeia()` agrupa células e
   desenha `<image>` em retângulos de 40 px, muitos com `preserveAspectRatio="none"`,
   sem dissolução de borda, sem unidade de luz e sem transição com o fundo.
4. **A navegação é de tabuleiro.** Pontos clicáveis com custo numérico ("2 passos"),
   alvos marcados e uma topologia de nós --- o que o usuário explicitamente não quer
   que o mapa pareça.

`[DIAGNÓSTICO]` Não é um problema de faltar assets: há 60+ imagens em `imagens/`,
inclusive `raizes.png`, `abismo.png`, `teia.png`, `sangue.png`, `ponte.png`,
`cenario.png`, `fundo.png`, `montanha.png`, `pantano.png`, `estatua1-3.png`,
`assets-*.png`. O material para uma linguagem radicular já existe em parte; o que falta
é a **gramática de crescimento e de navegação** que o organize.

------------------------------------------------------------------------

## 3. O Vazio como identidade visual

`[PROPOSTA]` O estado inicial não é tela preta nem cena repetida: é uma **superfície viva
da ausência**.

- Campo escuro com grão fino, baixo contraste e variação lenta de luminosidade
  (uma respiração quase imperceptível), sem nenhuma forma reconhecível.
- Uma textura própria, coerente com o restante do jogo, que continua presente mesmo
  depois de o mapa crescer. O vazio é **matéria-prima**, não fundo a ser coberto.
- **Regra de composição:** o vazio permanece dominando a tela. Um sistema de raízes
  favorece isso naturalmente: são linhas e massas orgânicas atravessando a escuridão,
  com grandes extensões de ausência entre elas. Nunca se preenche o mapa até ele
  desaparecer.
- A fronteira entre o que já foi reconstruído e o vazio não é uma linha dura: é uma
  **dissolução** --- grão, neblina e perda de nitidez. Nenhuma raiz termina em borda
  reta.

------------------------------------------------------------------------

## 4. Insight em dois tempos

`[PROPOSTA]` Separar duas camadas que hoje estão fundidas:

| Camada | Natureza | Papel do Insight | Estado |
|---|---|---|---|
| **Radículas latentes** | Pressentimentos contidos no vazio: o contorno de uma raiz ainda invisível, um caminho que poderia brotar | **Revelar** (percepção) | Já "ali" como possibilidade, mas imperceptível |
| **Raízes manifestadas** | Crescimentos que só existem porque o jogador recuperou uma memória | **Construir** (existência) | Criadas pelo ato de lembrar |

A sequência experiencial: **vazio → pressentimento → broto → ramificação → enxertia →
alteração**. O jogador primeiro *pressente* que algo poderia haver ali; só depois
*faz existir* ao lembrar. Isso preserva a distinção exigida: não é descobrir um mundo
pronto, nem inventar coisas do nada --- é dar forma ao que era apenas possível.

------------------------------------------------------------------------

## 5. Unidade de construção: a Raiz

`[PROPOSTA]` A unidade do mapa **não é uma imagem posicionada nem um nó de grafo**. É uma
**raiz viva**, com direção, idade e espessura:

- **Cepo / raiz-mãe** --- a origem de onde o sistema brota (a primeira memória
  reconstruída).
- **Rama** --- prolongamento contínuo da raiz. Cresce sempre a partir de uma raiz já
  existente; nunca aparece solta no vazio.
- **Bifurcação** --- ponto onde a raiz se divide em possibilidades. É o lugar de escolha,
  não um botão de destino.
- **Radícula** --- ponta fina que tateia o vazio em busca de sustância ou de outra raiz.
- **Enxertia (anastomose)** --- quando duas raízes se encontram e se fundem, formando
  um **calo/cicatriz** na junção. É a base natural para as combinações: duas memórias
  antes separadas passam a alimentar o mesmo sistema.
- **Espessura** --- memória consolidada engrossa e ganha casca; o que é pouco lembrado
  permanece fino e tênue.

`[PROPOSTA]` Regras de coerência (imprevisibilidade para o jogador, coerência para o mundo):

- **Crescimento contínuo:** toda raiz nasce de outra raiz, brotando da ponta atual
  quando o jogador escolhe um destino com significado (ver seção 6).
- **Herança visual:** direção, espessura, textura de casca, luz e grão são herdadas do
  trecho de origem, nunca sorteadas independentemente.
- **Profundidade:** raízes mais antigas e próximas ao cepo são mais espessas, mais
  nítidas e melhor iluminadas; as mais novas e distantes afinam e se desfazem na
  neblina, como lembranças antigas.
- **Orçamento de vazio:** o sistema não se espalha até cobrir tudo; grandes regiões de
  escuridão permanecem intactas entre os ramos.
- **Continuidade de borda:** as manifestações ao longo das raízes se dissolvem em grão,
  sem retângulos colados.

`[PROPOSTA]` Mapeamento entre ações do jogo e transformações radiculares:

| Ação do jogador | Transformação no sistema radicular |
|---|---|
| Par recuperado | Nova ramificação ou engrossamento de uma raiz a partir do ponto atual |
| Combinação autorizada (ex.: Armadura + Guerra) | **Enxertia** entre dois ramos antes distintos: calo na junção, seiva compartilhada |
| Substituição / sacrifício | **Corte e enxerto**: um ramo é seccionado, outro brota no lugar, deixando cicatriz visível |
| Erro / Loucura | Ramo resseca, casca racha, nó se retorce, seiva turva --- sem destruir a coerência |
| Ganho de Insight | Revelação de radículas latentes no escuro e sustentação para novos brotos |
| Revisita a um trecho já conhecido | **Revisão:** a raiz consolidada ganha nova percepção ou abre uma bifurcação antes invisível |

> `[EM ABERTO]` Qual família de forma, casca e luz pertence a cada carta ou emoção
> **não está definida aqui**. Não inventar tabela de combinações nem de correspondências
> carta → paisagem sem confirmação do usuário.

------------------------------------------------------------------------

## 6. Navegação confirmada: escolher um destino, ver a raiz crescer

`[VISÃO CONFIRMADA]` A forma atual de navegar (grade de pontos clicáveis + discernimento
gasto como passos) deve ser **abandonada**. Não existem "pontinhos aleatórios para
pisar" nem "linhas que surgem do nada".

`[VISÃO CONFIRMADA]` O jogador começa em **um ponto fixo na tela**. Ao abrir o mapa,
surge a **primeira notificação de dica/tutorial** --- as dicas de tutorial são mantidas.

`[VISÃO CONFIRMADA]` O gesto de navegar é **clicar diretamente no destino com
significado** (a dica, uma memória, um marco). A partir da posição em que o jogador
está, **a raiz cresce continuamente até aquele ponto**, como um galho que se estende e
se conecta. O caminho não existia antes: **ele é criado no momento da escolha**, pela
própria ação de ir até lá.

`[VISÃO CONFIRMADA]` **Abandonar a ideia de "passos" com discernimento.** O
deslocamento não consome discernimento.

### 6.1. Destinos com significado, não nós de grade
Os **destinos guiados** são **lugares que querem dizer algo**: a dica atual, uma
memória a recuperar, um marco, um ponto de enxertia. Não há malha de pontos nem
marcadores espalhados pelo cenário. O vazio entre um destino e outro permanece vazio
até que o jogador decida ligá-los --- ou decida tateá-lo livremente (6.4).

### 6.2. O galho cresce até o destino
Ao clicar em um destino, a raiz **brota da ponta atual e cresce aos poucos** em direção
ao alvo, com curvatura orgânica, espessura herdada do trecho anterior e dissolução
suave nas bordas. Se o galho encontrar outra raiz no caminho, pode **se enxertar**;
ao chegar, a posição do jogador passa a ser a nova ponta. A animação do crescimento
*é* o deslocamento --- não há teleporte nem linha que aparece pronta.

`[PROPOSTA]` A geometria do galho não é sorteada: ela é **traçada no momento do
crescimento** a partir da direção da ponta atual, da forma do destino e de uma
curvatura determinística, respeitando escala, luz e textura já estabelecidas.

### 6.3. O tutorial como primeiro fio
`[VISÃO CONFIRMADA]` Ao abrir o mapa, o jogador está no ponto fixo e recebe a primeira
notificação de dica. O alvo da dica aparece como **primeiro destino**; ao clicá-lo, a
primeira raiz cresce do ponto inicial até ele. As demais dicas seguem o mesmo ritmo:
cada nova dica indica um destino, e o jogador *faz o caminho existir* ao ir até lá.
O ensino acontece pelo gesto, sem precisar explicar o sistema em texto.

### 6.4. Tateio livre (exploração) e cristais ocultos
`[VISÃO CONFIRMADA]` Abandonar "passos" **não pode abandonar a exploração livre**. Os
cristais espalhados ao redor das notificações (`gerarCristaisDaDicaTeia` /
`cristaisOcultos` / `cristaisBolsa` / `receitasCristais` / `mostrarCristalTeia`) devem
continuar existindo e continuam sendo encontrados por quem desvia do caminho óbvio.

`[PROPOSTA]` Por isso existem **dois gestos**, nenhum deles com custo de passos:

| Gesto | Como funciona | Papel |
|---|---|---|
| **Ir a um destino** | Clicar na dica, memória ou marco faz a raiz crescer da ponta atual até lá | Fio condutor da experiência |
| **Tatear o vazio** | A partir da ponta atual, esticar livremente uma radícula na direção escolhida (arrastando ou apontando), sem grade nem coordenadas | Exploração livre |

`[PROPOSTA]` Os cristais ao redor das dicas deixam de ser "coordenadas de grade para
pisar" e passam a ser **vestígios latentes**: só se manifestam como um brilho tênue,
um grão que se organiza ou um pequeno broto cristalino quando a radícula se
aproxima. Ao fazer a raiz **tocá-los**, eles são colhidos e vão para a bolsa,
mantendo `cristaisBolsa`, a conversão do Cristal da Bruxa e a máquina de criação.
Quem vai direto à dica não os encontra; quem explora os arredores da notificação,
encontra --- exatamente a intenção original, agora na linguagem das raízes.

> `[PROPOSTA IMPLEMENTADA PARA TESTE]` Por enquanto, cada tateio estende a radícula
> até **130 px** da ponta atual (~3 células), sem custo de discernimento, para que o
> jogador possa alcançar os cristais ao redor da dica sem crescer infinitamente.
> `[EM ABERTO]` Se esse alcance deve virar limite de **Insight/clareza** ou território
> manifestado, ou se o tateio deve ser livre. **Não** voltar a contar passos.

### 6.5. Insight sem custo de passo
`[VISÃO CONFIRMADA]` O discernimento deixa de ser combustível de locomoção e fica
disponível para o seu papel conceitual: **Insight** --- revelar traços latentes no
vazio (inclusive os cristais quando a raiz se aproxima), sustentar a nitidez dos
galhos e permitir perceber certos destinos.

### 6.6. Retorno como consolidação
`[PROPOSTA]` Voltar a um lugar já ligado não é backtracking punitivo: a raiz já
percorrida engrossa e fica mais nítida. O sistema radicular se torna mais legível
quanto mais é lembrado. Revisitar um trecho pode disparar uma **revisão** (nova
percepção sobre estrutura já existente), ligando progresso a aprofundamento e não só
a expansão.

### 6.7. Feedback perceptivo, não numérico
`[PROPOSTA]` Sem rótulos de "2 passos", sem lista de nós, sem minimapa convencional.
O estado é lido por **espessura da raiz, textura da casca, fluidez da seiva,
luminosidade e densidade do grão**, com o discernimento visível apenas no orbe/contador
já existente. O mapa continua legível, mas lido como organismo vivo, não como planilha.

------------------------------------------------------------------------

## 7. Relação com o que já existe no projeto

`[DIAGNÓSTICO]` Elementos a **preservar** (identidade, progresso e sistemas já
funcionais):
- Arte personalizada em `imagens/` e áudio em `sons/`; não substituir por placeholders.
- Os efeitos e desbloqueios já implementados (Fogueira, Bruxa, Armadura, combinações,
  Extinção, Carta C, Visão, loja, inventário, máquina de criação, Djavu, teia de
  memórias, notificações, orbe de nível, barra de progressão).
- **Cristais e exploração:** `gerarCristaisDaDicaTeia()`, `cristaisOcultos`,
  `cristaisBolsa`, `receitasCristais`, `mostrarCristalTeia()`, conversão do Cristal da
  Bruxa e a máquina de criação --- preservar a lógica de recompensa, adaptando apenas
  a forma como o cristal é descoberto e tocado.
- Persistência em `localStorage`, sem limpar dados nem duplicar recompensas.

`[PROPOSTA]` Pontos que seriam **transformados localmente** quando a implementação for
autorizada (não reescrever o jogo):
- `#fundo-cenario-teia` / `desenharTeia()`: trocar o `pattern` infinito pela camada do
  Vazio.
- `curvaNeuralTeia()` e as classes `.fibra-neural`: trocar a linguagem de neurônios por
  curvas de raiz com espessura, casca e dissolução.
- `desenharTerrenosComArteTeia()`: trocar blocos retangulares por massas orgânicas
  ligadas às raízes.
- `expandirTeia()`, `ligacaoTeia()`, `custoPassoTeia()`, `passosTeia`: remover a grade,
  o hash de conexões e o custo numérico de passos; substituir por crescimento animado
  de um galho da ponta atual até o destino escolhido.
- `posicionarMemoriaComTerrenoTeia()` / `processarMemoriasTeiaPendentes()`: trocar
  corredor reto aleatório por transformação radicular tipificada a partir de uma raiz.
- `mapaTeia.tutorial` / `mostrarDicaTeia`: preservar as dicas e o ponto fixo inicial,
  tornando cada dica um destino que faz a primeira raiz crescer ao ser clicada.
- `gerarCristaisDaDicaTeia()` / `moverNaTeia()`: preservar os cristais ao redor das
  dicas, trocando "pisar em coordenada de grade" por "tocar com a raiz/radícula".
- Interação dos pontos em `desenharTeia()`: substituir clique em nós de grade por
  clique em destinos com significado e pelo gesto livre de tatear o vazio, com
  crescimento visível do galho.

------------------------------------------------------------------------

## 8. Decisões em aberto (antes de qualquer implementação)

1. **Limite do tateio livre:** o que limita a exploração pelo vazio (Insight/clareza,
   território manifestado, ou nenhum limite) sem voltar a contar passos de
   discernimento? E certos destinos exigem condição mínima de Insight?
2. **Enxertia:** a fusão de raízes deve ser a expressão visual das **combinações
   autorizadas** (ex.: Armadura + Guerra), ou apenas uma consequência de travessia?
3. **Forma da presença:** o jogador é um ponto luminoso que percorre a raiz, ou a
   própria seiva/brilho que percorre a linha sem figural definida?
4. **Djavu, missões, loja, criação e chefes:** como cada um se manifesta no sistema
   radicular sem voltar a virar uma lista de nós?
5. **Loucura e erros:** devem ressecar raízes, alterar o Vazio, ou turvar a percepção?
6. **Vocabulário visual:** qual linguagem de casca, espessura, luz e textura deve ser
   compartilhada por todos os assets para que pareçam manifestações de uma mesma
   realidade mental?
7. **Escala e câmera:** manter arrastar/zoom livre, ou a câmera acompanha o crescimento
   do galho com enquadramento mais cinematográfico?

------------------------------------------------------------------------

## 9. Critério de validação

Antes de escrever qualquer código desta concepção, o documento deve responder
afirmativamente a três perguntas do ponto de vista do jogador:

- O início transmite **ausência com identidade**, e não "tela vazia" nem "cena pronta"?
- Cada descoberta parece **consequência das minhas ações**, e não um objeto novo
  aparecido em um lugar qualquer?
- O vazio **continua fazendo parte da composição** mesmo depois de muitas memórias
  recuperadas?

Somente após validar estes pontos e as decisões em aberto devemos definir
arquitetura técnica e produzir/adaptar assets.
