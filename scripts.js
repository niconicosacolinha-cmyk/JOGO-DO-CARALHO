   const JOGO_EM_ANDAMENTO = !window.MenuSaves || window.MenuSaves.jogoAtivo === true;
   let fogueiraDesbloqueada = localStorage.getItem("fogueiraDesbloqueada") === "true";
   let simboloSacrificado = localStorage.getItem("simboloSacrificado");
    let simboloSacrificadoArmadura = localStorage.getItem("simboloSacrificadoArmadura");
function obterSubstituicoesCartas() {
    let lista = [];
    try {
        const salvas = JSON.parse(localStorage.getItem("substituicoesCartas") || "[]");
        if (Array.isArray(salvas)) lista = salvas.filter(item => item && item.alvo && item.novaCarta);
    } catch (erro) {}
    if (simboloSacrificado && !lista.some(item => item.novaCarta === "fogueira"))
        lista.push({ alvo: simboloSacrificado, novaCarta: "fogueira" });
    if (simboloSacrificadoArmadura && !lista.some(item => item.novaCarta === "armadura"))
        lista.push({ alvo: simboloSacrificadoArmadura, novaCarta: "armadura" });
    return lista;
}
function salvarSubstituicaoCarta(alvo, novaCarta) {
    const lista = obterSubstituicoesCartas();
    if (!lista.some(item => item.novaCarta === novaCarta)) lista.push({ alvo, novaCarta });
    localStorage.setItem("substituicoesCartas", JSON.stringify(lista));
}
    let armaduraDesbloqueada = localStorage.getItem("armaduraDesbloqueada") === "true";
    let gnomoDesbloqueado = localStorage.getItem("gnomoDesbloqueado") === "true";
    let morteGuardadaDesbloqueada = localStorage.getItem("morteGuardadaDesbloqueada") === "true";
   let bruxaDesbloqueada = localStorage.getItem("bruxaDesbloqueada") === "true";
   let gatoDesbloqueado = localStorage.getItem("gatoDesbloqueado") === "true";
   let piramideDesbloqueada = localStorage.getItem("piramideDesbloqueada") === "true";
   let guilhotinaAberta = false;
   let desbloqueouBruxaAgora = false;
   let desbloqueouVisaoAgora = false;
   let filaNotificacoes = [];
   let vidasExtrasCompradas = Math.max(0, Math.trunc(Number(localStorage.getItem("vidasExtrasCompradas") ?? (localStorage.getItem("vidaExtraComprada") === "true" ? 1 : 0)) || 0));
   let vidasBonus = Math.max(0, Math.trunc(Number(localStorage.getItem("vidasBonus")) || 0));
   let infantariaDesbloqueada = localStorage.getItem("infantariaDesbloqueada") === "true";
let desbloqueouInfantariaAgora = false;
 let desbloqueouArmaduraAgora = false;
 let desbloqueouGnomoAgora = false;
 let desbloqueouMorteGuardadaAgora = false;
 let teiaInicializada = false;
 let desbloqueouRetornoAgora = false;
 const regrasRetorno = { luxuria: { nivel: 50, quantidade: 2 } };
 let retornosCartas = {};
 try { retornosCartas = JSON.parse(localStorage.getItem("retornosCartas") || "{}"); } catch (erro) {}
 function retornoAtivo(carta) { return retornosCartas[carta]?.retornou === true; }
   // SISTEMA DE VIDA
// Vidas base (3 + compradas) são permanentes; vidas bônus vêm do desafio Perfect
// e cada dano sofrido consome apenas uma delas (as restantes continuam valendo).
const sistemaVida = {
    vidaBase: 3 + vidasExtrasCompradas,
    vidaMaxima: 3 + vidasExtrasCompradas + vidasBonus,
    vidas: 3 + vidasExtrasCompradas + vidasBonus
};
// Fica true depois que o estado da lâmpada (usosVisao etc.) já foi inicializado.
let dicaLampadaPronta = false;

// Dica de vida baixa: com exatamente 1 vida e a lâmpada ainda disponível,
// a lâmpada chacoalha, brilha por trás e a nota abaixo dela fica visível.
function atualizarDicaLampada() {
    const botao = document.querySelector("#visao");
    const dica = document.querySelector("#dica-lampada");
    if (!botao || !dica) return;
    const mostrar = dicaLampadaPronta && sistemaVida.vidas === 1 && usosVisao > 0 && visaoDesbloqueada && !previaInicialAtiva;
    dica.hidden = !mostrar;
    botao.classList.toggle("dica-vida-baixa", mostrar);
    if (document.body) document.body.classList.toggle("dica-lampada-ativa", mostrar);
    if (mostrar) botao.setAttribute("aria-describedby", "dica-lampada");
    else botao.removeAttribute("aria-describedby");
}

function animarMudanca(elemento, classe) {
    if (!elemento) return;

    elemento.classList.remove(classe);
    void elemento.offsetWidth;
    elemento.classList.add(classe);
}

const temporizadoresImpacto = new WeakMap();

function animarImpacto(elemento, tipo) {
    if (!elemento) return;
    clearTimeout(temporizadoresImpacto.get(elemento));
    elemento.classList.remove("impacto-contador", "impacto-ganho", "impacto-perda", "impacto-moeda");
    void elemento.offsetWidth;
    elemento.classList.add("impacto-contador", tipo);
    temporizadoresImpacto.set(elemento, setTimeout(() => {
        elemento.classList.remove("impacto-contador", tipo);
    }, 750));
}

function atualizarNumeroComImpacto(elemento, valor, categoria, icone = null) {
    const anterior = Number(elemento.textContent);
    elemento.textContent = valor;
    const diferenca = Number(valor) - anterior;
    if (!Number.isFinite(diferenca) || Math.abs(diferenca) <= 1) return;
    const tipo = categoria === "erros"
        ? (diferenca > 0 ? "impacto-perda" : "impacto-ganho")
        : diferenca < 0 ? "impacto-perda" : categoria === "moedas" ? "impacto-moeda" : "impacto-ganho";
    animarImpacto(elemento, tipo);
    animarImpacto(icone, tipo);
}

function atualizarContadorDiscernimento(valor) {
    const numero = contador.querySelector("span");
    atualizarNumeroComImpacto(numero, valor, "discernimento", numero.previousElementSibling);
}

function perderVida() {
    if (sistemaVida.vidas <= 0) return;

    vidaPerdidaNaPartida = true;
    registrarVidaPerdidaNaJornada();

    if (vidasBonus > 0) {
        // Uma vida bônus absorve o dano; se houver outras acumuladas, elas continuam valendo.
        vidasBonus -= 1;
        localStorage.setItem("vidasBonus", String(vidasBonus));
        sistemaVida.vidaBase = 3 + vidasExtrasCompradas;
        sistemaVida.vidaMaxima = sistemaVida.vidaBase + vidasBonus;
        sistemaVida.vidas = Math.min(Math.max(0, sistemaVida.vidas - 1), sistemaVida.vidaMaxima);
        atualizarVidas(false);
        animarMudanca(document.querySelector("#painel-vidas"), "bonus-consumida");
        return;
    }

    sistemaVida.vidas--;

    atualizarVidas(true);

    if (sistemaVida.vidas <= 0) {
        partidaEncerrada = true;
        setTimeout(() => {
            alert("Suas vidas acabaram!");
            zerarJogoCompleto();
        }, 300);
    }
}

function registrarVidaPerdidaNaJornada() {
    try { localStorage.setItem("desafioVidaPerdida", "true"); } catch (erro) {}
}

// Zera todo o progresso (discernimento, moedas, cartas, mapa e loja) e reinicia o jogo.
// Se houver itens guardados nos slots do Anjo, eles são entregues nesta nova run e os slots esvaziam.
// Os outros slots de save são preservados; o slot atual recomeça com a nova run.
function zerarJogoCompleto() {
    const slotsAnjo = lerSlotsAnjo();
    const slotAlvo = (window.MenuSaves && (window.MenuSaves.slotAtivo() || 1)) || 1;
    nivel = 0;
    if (contador && contador.querySelector("span")) contador.querySelector("span").textContent = "0";
    if (window.MenuSaves) window.MenuSaves.removerDadosJogo();
    else localStorage.clear();
    sessionStorage.clear();
    if (slotsAnjo.length) {
        try { entregarItensAnjoNaNovaRun(slotsAnjo); } catch (erro) { console.error("Falha ao entregar itens do Anjo:", erro); }
    }
    if (window.MenuSaves) window.MenuSaves.criarSnapshotNovoJogoComDadosAtuais(slotAlvo);
    else location.reload();
}

const habilidadeCartaC = {
    disponivel: true
};



function atualizarCombo(acertou) {
    if (acertou) {
        combo++;
        if (combo >= 5) bonusMoedaCombo = true;

        if (combo >= 2) {
            valorCombo.textContent = combo + "x";
            painelCombo.style.display = "flex";
            const coresCombo = [
                "#f0c96a", "#ffad42", "#ff843d", "#ff5b4d",
                "#f04472", "#d84de0", "#a45cff", "#6c75ff",
                "#49a9ff", "#46dfc2"
            ];
            const intensidade = Math.min(combo - 2, coresCombo.length - 1);
            painelCombo.style.setProperty("--combo-cor", coresCombo[intensidade]);
            painelCombo.style.setProperty("--combo-brilho", `${14 + Math.min(combo - 2, 12) * 2}px`);
            painelCombo.style.setProperty("--combo-tamanho", `${48 + Math.min(combo - 2, 12) * 4}px`);
            animarMudanca(painelCombo, "combo-pulso");
        }
    } else {
        combo = 0;
        painelCombo.style.display = "none";
        painelCombo.style.removeProperty("--combo-cor");
        painelCombo.style.removeProperty("--combo-brilho");
        painelCombo.style.removeProperty("--combo-tamanho");
    }
}
function verificarFimDePartida() {
    const quantidadeInfantaria = simbolos.filter(simbolo => simbolo === "infantaria").length;
    const totalConjuntos = (simbolos.length - quantidadeInfantaria) / 2 +
        (quantidadeInfantaria === 3 ? 1 : 0);

    return paresEncontrados === totalConjuntos;
}

function recarregarCartaC() {
    habilidadeCartaC.disponivel = true;
}

function verificarTrioInfantaria(cartas) {
    return cartas.length === 3 &&
        cartas.every(carta => carta.dataset.simbolo === "infantaria");
}

function usarCartaC() {
    if (!habilidadeCartaC.disponivel) return false;

    habilidadeCartaC.disponivel = false;
    try { localStorage.setItem("desafioCartaCUsada", "true"); } catch (erro) {}

    return true;
}

let cartaCAtiva = false;
let cartaOriginalA = null;
let cartaOriginalB = null;
let aguardandoQuartaCarta = false;
let cartaTerceira = null;

function atualizarVidas(animarPerda = false) {
    const painel = document.querySelector("#painel-vidas");
    if (!painel) return;
    const vidaBase = Math.max(0, Math.trunc(Number(sistemaVida.vidaBase) || 0));
    const total = Math.max(vidaBase, Math.max(0, Math.trunc(Number(sistemaVida.vidaMaxima) || 0)));
    while (painel.children.length < total) {
        const indice = painel.children.length;
        const caveira = document.createElement("img");
        const ehBonus = indice >= vidaBase;
        caveira.className = ehBonus ? "caveira caveira-vida-bonus" : "caveira";
        caveira.src = "imagens/tentativa.png";
        caveira.alt = ehBonus ? "Vida bônus" : "Vida";
        if (ehBonus) caveira.title = "Vida bônus (Perfect) — dura até você perder uma vida";
        painel.appendChild(caveira);
    }
    while (painel.children.length > total) painel.lastElementChild.remove();
    const caveiras = painel.querySelectorAll(".caveira");
    caveiras.forEach((caveira, indice) => {
        const ehBonus = indice >= vidaBase;
        caveira.classList.toggle("caveira-vida-bonus", ehBonus);
        caveira.alt = ehBonus ? "Vida bônus" : "Vida";
        if (ehBonus) caveira.title = "Vida bônus (Perfect) — dura até você perder uma vida";
        else caveira.removeAttribute("title");
        if (indice < sistemaVida.vidas) caveira.classList.remove("caveira-perdida");
        caveira.style.display = "block";
        caveira.style.opacity = indice < sistemaVida.vidas ? "1" : "0.2";
    });
    if (animarPerda && caveiras[sistemaVida.vidas]) {
        animarMudanca(caveiras[sistemaVida.vidas], "caveira-perdida");
    }
    atualizarDicaLampada();
}

function reiniciarSistemaVida() {
    sistemaVida.vidaBase = 3 + vidasExtrasCompradas;
    sistemaVida.vidaMaxima = sistemaVida.vidaBase + vidasBonus;
    sistemaVida.vidas = sistemaVida.vidaMaxima;
    atualizarVidas();
}

atualizarVidas();

const listaColecao = document.querySelector("#lista-colecao");
const contadorColecao = document.querySelector("#contador-colecao");

// Cadastro das cartas colecionáveis: apenas cartas novas que podem ser desbloqueadas.
// Cartas com retorno (Luxúria) ou guardadas (Morte no nível 80) não entram na coleção.
const chavesDesbloqueioColecao = {
    fogueira: "fogueiraDesbloqueada",
    bruxa: "bruxaDesbloqueada",
    gato: "gatoDesbloqueado",
    piramide: "piramideDesbloqueada",
    infantaria: "infantariaDesbloqueada",
    armadura: "armaduraDesbloqueada",
    gnomo: "gnomoDesbloqueado"
};
const cartasColecionaveis = [
    {
        nome: "Fogueira",
        simbolo: "fogueira",
        imagem: "imagens/fogueira.png",
        desbloqueada: fogueiraDesbloqueada
    },
    {
        nome: "Bruxa",
        simbolo: "bruxa",
        imagem: "imagens/bruxa.png",
        desbloqueada: bruxaDesbloqueada
    },
    {
        nome: "Gato",
        simbolo: "gato",
        imagem: "imagens/gato.png",
        desbloqueada: gatoDesbloqueado
    },
    {
        nome: "Pirâmide",
        simbolo: "piramide",
        imagem: "imagens/piramide.png",
        desbloqueada: piramideDesbloqueada
    },
    {
        nome: "Infantaria",
        simbolo: "infantaria",
        imagem: "imagens/infantaria.png",
        desbloqueada: infantariaDesbloqueada
    },
    {
        nome: "Armadura",
        simbolo: "armadura",
        imagem: "imagens/armadura.png",
        desbloqueada: armaduraDesbloqueada
    },
    {
        nome: "Gnomo",
        simbolo: "gnomo",
        imagem: "imagens/gnomo.png",
        desbloqueada: gnomoDesbloqueado
    }
];

function cartaColecionavelDesbloqueada(carta) {
    const chave = chavesDesbloqueioColecao[carta.simbolo];
    return Boolean(carta.desbloqueada) || (!!chave && localStorage.getItem(chave) === "true");
}

function atualizarColecao() {
    if (!listaColecao || !contadorColecao) return;
    listaColecao.innerHTML = "";

    let quantidadeDesbloqueada = 0;

    cartasColecionaveis.forEach(carta => {
        const elemento = document.createElement("div");
        elemento.classList.add("carta-colecao");

        const imagem = document.createElement("img");
        const desbloqueada = cartaColecionavelDesbloqueada(carta);

        if (desbloqueada) {
            imagem.src = carta.imagem;
            elemento.classList.add("desbloqueada");
            quantidadeDesbloqueada++;
        } else {
            imagem.src = "imagens/visao_vazia.png";
            elemento.classList.add("bloqueada");
        }

        imagem.alt = carta.nome;
        elemento.title = carta.nome + (desbloqueada ? " — desbloqueada" : " — bloqueada");
        elemento.appendChild(imagem);
        listaColecao.appendChild(elemento);
    });

    contadorColecao.textContent =
        `${quantidadeDesbloqueada}/${cartasColecionaveis.length}`;
}

atualizarColecao();

   

   let cartas = document.querySelectorAll(".card");
const simbolos = [
    "guerra", "guerra",
    "luxuria", "luxuria",
    "riqueza", "riqueza",
    "morte", "morte",
    "natureza", "natureza",
    "sabedoria", "sabedoria"
];
const SIMBOLOS_INICIAIS = [...simbolos];

const combinacoesCartas = [
    { cartas: ["piramide", "riqueza"], recompensa: { discernimento: 0, moedas: 2 } },
    { cartas: ["piramide", "piramide"], recompensa: { discernimento: 1 } },
    { cartas: ["gato", "bruxa"], recompensa: { discernimento: 0 } },
    { cartas: ["gato", "gato"], recompensa: { discernimento: 1 } },
    { cartas: ["armadura", "armadura"], recompensa: { discernimento: 1 } },
    { cartas: ["guerra", "guerra"], recompensa: { discernimento: 1 } },
    { cartas: ["armadura", "guerra"], recompensa: { discernimento: 2 } },
    { cartas: ["gnomo", "natureza"], recompensa: { discernimento: 3 } },
    { cartas: ["gnomo", "floresta"], recompensa: { discernimento: 3 } },
    { cartas: ["gnomo", "gnomo"], recompensa: { discernimento: 1 } }
];
function obterCombinacao(a, b) {
    const chave = [a, b].sort().join("|");
    return combinacoesCartas.find(x => x.cartas.slice().sort().join("|") === chave) || null;
}
function parValido(a, b) {
    return a === b || Boolean(obterCombinacao(a, b));
}
const coresCombinacao = {
    "gnomo|natureza": "#55ff91",
    "floresta|gnomo": "#55ff91",
    "armadura|guerra": "#d6e4ff",
    "bruxa|gato": "#c788ff",
    "piramide|riqueza": "#ffd45c"
};

const temporizadoresBrilhoCombinacao = new WeakMap();

function brilharCartasCombinacao(a, b, cartasCombinadas) {
    if (a === b || !cartasCombinadas) return;
    const chave = [a, b].sort().join("|");
    const cor = coresCombinacao[chave] || "#b8a0ff";
    cartasCombinadas.forEach(carta => {
        if (!carta) return;
        clearTimeout(temporizadoresBrilhoCombinacao.get(carta));
        carta.classList.remove("brilho-combinacao");
        void carta.offsetWidth;
        carta.style.setProperty("--cor-combinacao", cor);
        carta.classList.add("brilho-combinacao");
        temporizadoresBrilhoCombinacao.set(carta, setTimeout(() => {
            carta.classList.remove("brilho-combinacao");
            carta.style.removeProperty("--cor-combinacao");
        }, 950));
    });
}

function registrarRecompensaCombinacao(a, b, cartasCombinadas) {
    const combinacao = obterCombinacao(a, b);
    if (combinacao) {
        brilharCartasCombinacao(a, b, cartasCombinadas);
        bonusCombinacao += combinacao.recompensa.discernimento - 1;
        if (combinacao.recompensa.moedas) alterarRiqueza(combinacao.recompensa.moedas);
    }
}

function registrarErro(cartas) {
    const nomes = cartas.filter(Boolean).map(carta => carta.dataset.simbolo);
    const temPiramide = nomes.includes("piramide");
    const erroLuxuria = !temPiramide && retornoAtivo("luxuria") && nomes.includes("luxuria");
    erros += temPiramide ? 1 : erroLuxuria || nomes.includes("gnomo") || nomes.includes("gato") ? 3 : nomes.includes("bruxa") ? 2 : 1;
    tocarSomQuebrou();
    atualizarNumeroComImpacto(contadorErros, erros, "erros", contadorErros.previousElementSibling);
    animarMudanca(contadorErros, "contador-pulso");
    if (erroLuxuria) {
        if (moedas > 0) alterarRiqueza(-1);
        mostrarEfeitoEsconder();
    }
}

function tocarSomQuebrou() {
    try {
        somQuebrou.currentTime = 0;
        const reproducao = somQuebrou.play();
        if (reproducao && typeof reproducao.catch === "function") reproducao.catch(() => {});
    } catch (erro) {}
}

function registrarErroGnomoSeNecessario(cartas) {
    if (!cartas.some(carta => carta && (carta.dataset.simbolo === "gnomo" || carta.dataset.simbolo === "gato" || carta.dataset.simbolo === "piramide" ||
        (carta.dataset.simbolo === "luxuria" && retornoAtivo("luxuria"))))) return;
    registrarErro(cartas);
    atualizarCombo(false);
}

 const efeitosCartas = {
    piramide: {
        desbloqueada: piramideDesbloqueada,
        efeitos: ["substituicao", "extincao"],
        armazenamento: "simboloSacrificadoPiramide",
        painel: "#escolha-armadura",
        opcoes: "#opcoes-armadura"
    },
    gato: {
        desbloqueada: gatoDesbloqueado,
        efeitos: ["adicao", "erroTriplo", "extincao"],
        quantidade: 2
    },
    bruxa: {
        desbloqueada: bruxaDesbloqueada,
        efeitos: ["adicao", "erroDuplo"],
        quantidade: 2
    },

    infantaria: {
        desbloqueada: localStorage.getItem("infantariaDesbloqueada") === "true",
        efeitos: ["adicao"],
        quantidade: 3
    },

    fogueira: {
        desbloqueada: fogueiraDesbloqueada,
        efeitos: ["substituicao"],
        armazenamento: "simboloSacrificado",
        painel: "#escolha-fogueira",
        opcoes: "#opcoes-fogueira",
        cartaVitoria: "bruxa"
    },

    armadura: {
        desbloqueada: armaduraDesbloqueada,
        efeitos: ["substituicao"],
        armazenamento: "simboloSacrificadoArmadura",
        painel: "#escolha-armadura",
        opcoes: "#opcoes-armadura"
    },

    gnomo: {
        desbloqueada: gnomoDesbloqueado,
        efeitos: ["adicao", "erroTriplo", "extincao"],
        quantidade: 2
    },

    luxuria: {
        desbloqueada: retornoAtivo("luxuria"),
        efeitos: ["retorno", "adicao", "erroTriplo", "esconder"],
        quantidade: 2
    }
};

Object.entries(efeitosCartas).forEach(([nomeCarta, dados]) => {
    if (!dados.efeitos.includes("adicao")) return;
    if (!dados.desbloqueada) return;

    const quantidade = dados.quantidade || 2;

    for (let i = 0; i < quantidade; i++) {
        simbolos.push(nomeCarta);
    }

    const tabuleiro = document.querySelector("#game-board");

    for (let i = 0; i < quantidade; i++) {
        const novaCarta = document.createElement("div");
        novaCarta.classList.add("card");
        tabuleiro.appendChild(novaCarta);
    }
});

cartas = document.querySelectorAll(".card");


obterSubstituicoesCartas().forEach(sub => {
    const posicoes = [];
    simbolos.forEach((simbolo, indice) => { if (simbolo === sub.alvo) posicoes.push(indice); });
    const pode = posicoes.length >= 2;
    if (pode) posicoes.slice(0, 2).forEach(indice => { simbolos[indice] = sub.novaCarta; });
});

// Cada grupo mantém sua identidade mesmo quando há mais de um par de Morte.
const chaveInventario = "estadoInventarioCartas";
function lerInventarioSalvo() {
    try {
        const estado = JSON.parse(localStorage.getItem(chaveInventario) || "null");
        return estado && Array.isArray(estado.campo) && Array.isArray(estado.bolsa) &&
            Array.isArray(estado.comGuardar) && Array.isArray(estado.adicoesAplicadas) ? estado : null;
    } catch (erro) { return null; }
}
function agruparSimbolos(lista) {
    const grupos = [];
    const contagem = {};
    lista.forEach(simbolo => { contagem[simbolo] = (contagem[simbolo] || 0) + 1; });
    Object.entries(contagem).forEach(([simbolo, total]) => {
        const tamanho = simbolo === "infantaria" ? 3 : 2;
        for (let i = 0; i < total; i += tamanho) {
            grupos.push({ id: `base-${simbolo}-${i / tamanho}`, simbolo, quantidade: Math.min(tamanho, total - i) });
        }
    });
    return grupos;
}
const inventarioSalvo = lerInventarioSalvo();
let gruposCampo = inventarioSalvo ? inventarioSalvo.campo : agruparSimbolos(simbolos);
let bolsaCartas = inventarioSalvo ? inventarioSalvo.bolsa : [];
let cartasComGuardar = new Set(inventarioSalvo ? inventarioSalvo.comGuardar : []);
const adicoesAtuais = Object.entries(efeitosCartas).filter(([, dados]) =>
    dados.desbloqueada && dados.efeitos.includes("adicao")).map(([nome]) => nome);
let adicoesAplicadas = inventarioSalvo ? inventarioSalvo.adicoesAplicadas : adicoesAtuais;
if (inventarioSalvo) {
    adicoesAtuais.filter(nome => !adicoesAplicadas.includes(nome)).forEach(nome => {
        gruposCampo.push({ id: `adicao-${nome}`, simbolo: nome, quantidade: efeitosCartas[nome].quantidade || 2 });
        adicoesAplicadas.push(nome);
    });
}
function sincronizarSimbolos() {
    simbolos.splice(0, simbolos.length, ...gruposCampo.flatMap(grupo => Array(grupo.quantidade).fill(grupo.simbolo)));
}
function salvarInventario() {
    if (!JOGO_EM_ANDAMENTO) return;
    localStorage.setItem(chaveInventario, JSON.stringify({
        campo: gruposCampo, bolsa: bolsaCartas, comGuardar: [...cartasComGuardar], adicoesAplicadas
    }));
}

function verificarRetornos() {
    Object.entries(regrasRetorno).forEach(([simbolo, regra]) => {
        const estado = retornosCartas[simbolo];
        if (!estado?.extinta || estado.retornou || nivel < regra.nivel) return;
        estado.retornou = true;
        localStorage.setItem("retornosCartas", JSON.stringify(retornosCartas));
        efeitosCartas[simbolo].desbloqueada = true;
        if (!adicoesAplicadas.includes(simbolo)) {
            gruposCampo.push({ id: `adicao-${simbolo}`, simbolo, quantidade: regra.quantidade });
            adicoesAplicadas.push(simbolo);
            sincronizarSimbolos();
            for (let i = 0; i < regra.quantidade; i++) {
                const carta = document.createElement("div");
                carta.className = "card";
                tabuleiroInventario.appendChild(carta);
            }
            cartas = document.querySelectorAll(".card");
            salvarInventario();
        }
        desbloqueouRetornoAgora = true;
        const cartaColecionavel = cartasColecionaveis.find(carta => carta.nome === "Luxúria");
        if (cartaColecionavel) cartaColecionavel.desbloqueada = true;
        atualizarColecao();
        filaNotificacoes.unshift({
            imagem: `imagens/${simbolo}.png`,
            texto: "Luxúria retornou — Adição, erro triplo e Esconder.", html: false
        });
    });
}

function mostrarEfeitoEsconder() {
    const bordas = document.createElement("div");
    bordas.className = "bordas-esconder";
    document.body.appendChild(bordas);
    setTimeout(() => bordas.remove(), 650);
    const som = new Audio("sons/risada.mp3");
    const reproducao = som.play();
    if (reproducao?.catch) reproducao.catch(() => {});
}

const posicoesEsconderPendentes = new WeakSet();
function esconderLuxuria(luxuriasReveladas, cartasReveladas) {
    if (!retornoAtivo("luxuria")) return;
    luxuriasReveladas.forEach(carta => {
        if (carta.dataset.simbolo !== "luxuria" || carta.querySelector("img")) return;
        const alternativas = [...cartas].filter(outra => outra !== carta &&
            !cartasReveladas.includes(outra) && !posicoesEsconderPendentes.has(outra) &&
            outra.dataset.simbolo !== "luxuria" && !outra.querySelector("img"));
        if (!alternativas.length) return;
        const destino = alternativas[Math.floor(Math.random() * alternativas.length)];
        [carta.dataset.simbolo, destino.dataset.simbolo] = [destino.dataset.simbolo, carta.dataset.simbolo];
        [carta.dataset.grupo, destino.dataset.grupo] = [destino.dataset.grupo, carta.dataset.grupo];
        posicoesEsconderPendentes.add(carta);
    });
}
sincronizarSimbolos();
const tabuleiroInventario = document.querySelector("#game-board");
while (tabuleiroInventario.children.length > simbolos.length) tabuleiroInventario.lastElementChild.remove();
while (tabuleiroInventario.children.length < simbolos.length) {
    const carta = document.createElement("div");
    carta.className = "card";
    tabuleiroInventario.appendChild(carta);
}
cartas = document.querySelectorAll(".card");
salvarInventario();
 
    let indice = 0;
    let primeiraCarta = null;
    let segundaCarta = null;
    let cartasInfantariaReveladas = [];
    let bloqueio = false;
    let paresEncontrados = 0;
    let combo = 0;
    let erros = 0;
    let vidaPerdidaNaPartida = false;
    let bonusFogueira = 0;
    let bonusCombinacao = 0;
    const acertosRegistrados = [];
    function animarParticulasAcerto(cartasAcertadas, sequencia) {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const olho = document.querySelector("#contador img");
        if (!olho) return;
        const destino = olho.getBoundingClientRect();
        const alvoX = destino.left + destino.width / 2;
        const alvoY = destino.top + destino.height / 2;
        const nivelEfeito = Math.min(sequencia, 10);
        const cores = ["#ffe19a", "#ffd05b", "#ffaf4d", "#ff8258", "#ff6596", "#d68cff", "#9caaff", "#70dfff", "#80ffcf", "#fff2ae"];
        const cor = cores[nivelEfeito - 1];

        cartasAcertadas.forEach(carta => {
            if (!carta) return;
            const caixa = carta.getBoundingClientRect();
            if (!caixa.width || !caixa.height) return;
            carta.style.setProperty("--cor-acerto", cor);
            carta.classList.remove("acerto-impacto");
            void carta.offsetWidth;
            carta.classList.add("acerto-impacto");
            setTimeout(() => carta.classList.remove("acerto-impacto"), 500);

            for (let i = 0; i < 4 + nivelEfeito * 2; i++) {
                const part = document.createElement("span");
                part.className = "particula-acerto";
                part.style.setProperty("--cor-acerto", cor);
                const tamanho = 4 + Math.random() * (3 + nivelEfeito * 0.45);
                part.style.width = tamanho + "px";
                part.style.height = tamanho + "px";
                const lado = Math.random() < 0.5 ? -1 : 1;
                const origemX = lado < 0 ? caixa.left + 4 : caixa.right - 4;
                const origemY = caixa.top + Math.random() * caixa.height;
                const impulsoX = lado * (12 + Math.random() * (18 + nivelEfeito * 2));
                const impulsoY = (Math.random() - 0.65) * 55;
                const dx = alvoX - origemX;
                const dy = alvoY - origemY;
                part.style.left = origemX + "px";
                part.style.top = origemY + "px";
                document.body.appendChild(part);
                const voo = part.animate([
                    { transform: "translate(0, 0) scale(0.4)", opacity: 0 },
                    { transform: `translate(${impulsoX}px, ${impulsoY}px) scale(1.25)`, opacity: 1, offset: 0.23 },
                    { transform: `translate(${dx * 0.65 + impulsoX}px, ${dy * 0.65 + impulsoY}px) scale(0.9)`, opacity: 1, offset: 0.7 },
                    { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0 }
                ], { duration: 580 + Math.random() * 180, delay: Math.random() * 110, easing: "cubic-bezier(.22,.65,.32,1)", fill: "both" });
                voo.onfinish = () => part.remove();
                voo.oncancel = () => part.remove();
            }
        });
        if (typeof olho.animate === "function") {
            olho.animate([
                { scale: "1", filter: "brightness(1)" },
                { scale: `1.25`, filter: `brightness(1.8) drop-shadow(0 0 8px ${cor})`, offset: 0.55 },
                { scale: "1", filter: "brightness(1)" }
            ], { duration: 360, delay: 430, easing: "ease-out" });
        }
    }
    const timersDicaPar = new WeakMap();
    function vibrarParesProximos(cartasDoGrupo) {
        if (cartasDoGrupo.length !== 2) return;
        const [a, b] = cartasDoGrupo;
        const simbolo = a.dataset.simbolo;
        if (!simbolo || b.dataset.simbolo !== simbolo) return;
        const resolvidas = new Set([...acertosRegistrados.flatMap(acerto => acerto.cartas), ...cartasDoGrupo]);
        const restantes = [...document.querySelectorAll("#game-board .card")].filter(carta =>
            carta.dataset.simbolo === simbolo && !resolvidas.has(carta));
        if (restantes.length < 2) return;
        const vizinha = (carta, referencia) => {
            const dx = Math.abs(carta.offsetLeft - referencia.offsetLeft);
            const dy = Math.abs(carta.offsetTop - referencia.offsetTop);
            const largura = referencia.offsetWidth, altura = referencia.offsetHeight;
            return (dy < altura * 0.25 && dx > largura * 0.5 && dx <= largura * 1.3) ||
                (dx < largura * 0.25 && dy > altura * 0.5 && dy <= altura * 1.3);
        };
        restantes.forEach(carta => {
            if (carta.querySelector("img") || !cartasDoGrupo.some(ref => vizinha(carta, ref))) return;
            clearTimeout(timersDicaPar.get(carta));
            carta.classList.remove("dica-par-proximo");
            void carta.offsetWidth;
            carta.classList.add("dica-par-proximo");
            timersDicaPar.set(carta, setTimeout(() => carta.classList.remove("dica-par-proximo"), 650));
        });
    }
    function registrarGrupoResolvido(cartasDoGrupo, bonusDaFogueira = 0) {
        vibrarParesProximos(cartasDoGrupo);
        animarParticulasAcerto(cartasDoGrupo, combo + 1);
        const combinacao = cartasDoGrupo.length === 2
            ? obterCombinacao(cartasDoGrupo[0].dataset.simbolo, cartasDoGrupo[1].dataset.simbolo) : null;
        acertosRegistrados.push({
            cartas: cartasDoGrupo,
            bonus: combinacao ? combinacao.recompensa.discernimento - 1 : 0,
            moedas: combinacao?.recompensa.moedas || 0,
            fogueira: bonusDaFogueira
        });
    }
    let nivel = Number(localStorage.getItem("nivel")) || 0;
    let partidaEncerrada = false;
    let ganhoDiscernimentoPartida = 0;
const finalVitoria = document.querySelector("#final-vitoria");

if (JOGO_EM_ANDAMENTO && localStorage.getItem("vitoriaFinal") === "true") {
    finalVitoria.style.display = "flex";
    setTimeout(apresentarRecompensasVitoriaPendentes, 300);
}
document.querySelector("#continuar-vitoria").addEventListener("click", () => {
    esconderRecompensasVitoria();
    localStorage.removeItem("vitoriaFinal");
    localStorage.removeItem("recompensasVitoriaAplicadas");
    if (window.MenuSaves) window.MenuSaves.marcarInicioNoJogo();
    location.reload();
});

    let visaoDesbloqueada = localStorage.getItem("visaoDesbloqueada") === "true";
    let visaoCompleta = localStorage.getItem("visaoCompleta") === "true";

    visaoDesbloqueada = true;
    const textoMissao = document.querySelector("#texto-missao");

function atualizarMissao() {
    if (visaoDesbloqueada) {
        textoMissao.textContent =
            "USE O PODER DA VISÃO PARA SUBIR DE NÍVEL ATÉ A FOGUEIRA";
    } else if (bruxaDesbloqueada) {
        textoMissao.textContent =
            "LEVE A BRUXA ATÉ A FOGUEIRA";
    } else {
        textoMissao.textContent = "LEVE A BRUXA ATÉ A FOGUEIRA";
    }
}

atualizarMissao();
    let usosVisao = 1;
    let visaoAtiva = false;
    let previaInicialAtiva = true;
    let moedas = Number(localStorage.getItem("moedas")) || 0;
    let visaoUsadaNaPartida = false;
    let bonusMoedaCombo = false;

const somVirar = new Audio("sons/Virar.mp3");
const somGuardar = new Audio("sons/guardar.mp3");
const somQuebrou = new Audio("sons/quebrou.mp3");
const somDiscernimento = new Audio("sons/ganhou.mp3");
    const contadorErros = document.querySelector("#erros");
    const valorMoedas = document.querySelector("#valor-moedas");

    valorMoedas.textContent = moedas;


// ============================================================
// SISTEMA !RIQUEZA
// ============================================================

function alterarRiqueza(quantidade) {
    moedas += quantidade;

    localStorage.setItem("moedas", moedas);
    atualizarNumeroComImpacto(valorMoedas, moedas, "moedas", valorMoedas.previousElementSibling);
    animarMudanca(valorMoedas, "contador-pulso");
}


// ============================================================
// SISTEMA !DISCERNIMENTO
// ============================================================

function alterarDiscernimento(quantidade) {
    nivel += quantidade;

    localStorage.setItem("nivel", nivel);
    verificarRetornos();
    atualizarBarra();
   
}


// ============================================================
// CADASTRO DE HABILIDADES !EXTINÇÃO
// ============================================================

const habilidadesExtincao = {
    piramide: () => alterarRiqueza(-moedas),
    gato: () => localStorage.setItem("guilhotinaPendente", "true"),
    riqueza: () => alterarRiqueza(2),

    sabedoria: () => alterarDiscernimento(2),

    natureza: () => alterarDiscernimento(-2),

    gnomo: () => alterarDiscernimento(-3),

    luxuria: () => {
        retornosCartas.luxuria = { ...retornosCartas.luxuria, extinta: true };
        localStorage.setItem("retornosCartas", JSON.stringify(retornosCartas));
        verificarRetornos();
    },

    morte: () => {
        localStorage.setItem("morteExtinta", "true");
    }
};

// ============================================================
// SISTEMA GENÉRICO !EXTINÇÃO
// ============================================================

function executarExtincao(cartaRemovida, idEvento, quantidade) {
    registrarMemoriaExtinta(cartaRemovida, idEvento, quantidade);
    const habilidade = habilidadesExtincao[cartaRemovida];

    if (typeof habilidade !== "function") {
        return;
    }

    habilidade();
}


// Registra qual carta foi removida pela substituição.
function registrarSubstituicao(cartaRemovida, quantidade) {
    const evento = {
        id: `${Date.now()}-${Math.random()}`,
        carta: cartaRemovida,
        quantidade
    };

    localStorage.setItem(
        "extincaoPendente",
        JSON.stringify(evento)
    );
}


// Executa a extinção pendente uma única vez.
function processarExtincaoPendente() {
    const dados = localStorage.getItem("extincaoPendente");

    if (!dados) return;

    let evento;

    try {
        evento = JSON.parse(dados);
    } catch (erro) {
        localStorage.removeItem("extincaoPendente");
        return;
    }

    if (!evento || !evento.id || !evento.carta) {
        localStorage.removeItem("extincaoPendente");
        return;
    }

    const ultimaExtincao = localStorage.getItem(
        "ultimaExtincaoExecutada"
    );

    if (ultimaExtincao === evento.id) {
        localStorage.removeItem("extincaoPendente");
        return;
    }

    localStorage.setItem("ultimaExtincaoExecutada", evento.id);
    localStorage.removeItem("extincaoPendente");

    executarExtincao(evento.carta, evento.id, evento.quantidade);
}

const textosExtincao = {
    piramide: "Todas as suas moedas foram zeradas.",
    gato: "Guilhotina — você pode extinguir outra carta do campo.",
    sabedoria: "Você ganhou +2 níveis.",
    natureza: "Você perdeu 2 níveis.",
    morte: "Você será amaldiçoado.",
    riqueza: "Você ganhou +2 moedas.",
    luxuria: "Você será amaldiçoado.",
    guerra: "Nada aconteceu.",
    gnomo: "Você perdeu 3 níveis."
};
function enfileirarAvisoSubstituicao() {
    const salvo = sessionStorage.getItem("avisoSubstituicao");
    if (!salvo) return;
    sessionStorage.removeItem("avisoSubstituicao");
    try {
        const aviso = JSON.parse(salvo);
        if (!aviso.carta) return;
        filaNotificacoes.unshift({
            imagem: "imagens/" + aviso.carta + ".png",
            texto: aviso.guardada ? "Carta guardada no inventário." : (textosExtincao[aviso.carta] || "Nada aconteceu."),
            html: false
        });
    } catch (erro) {}
}
function mostrarAvisoCartaGuardada() {
    const dialogo = document.createElement("dialog");
    dialogo.style.cssText = "max-width: min(420px, 85vw); padding: 24px; background: #302419; color: #f1dfb7; border: 1px solid #94713b; border-radius: 8px;";
    const texto = document.createElement("p");
    texto.textContent = "Carta guardada no inventário.";
    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.textContent = "Fechar";
    fechar.addEventListener("click", () => dialogo.close());
    dialogo.append(texto, fechar);
    document.body.appendChild(dialogo);
    dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
    dialogo.showModal();
}

// Guilhotina comprada na loja: remove uma carta do campo e ativa seu efeito de extinção.
let guilhotinaCompradaAberta = false;
function usarGuilhotinaComprada() {
    if (guilhotinaCompradaAberta || quantidadeGuilhotina <= 0) return;
    if (!gruposCampo.length) return;
    if (bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
        instrucaoInventario.textContent = "Termine a ação atual antes de usar a Guilhotina.";
        return;
    }
    guilhotinaCompradaAberta = true;
    let extinguiu = false;
    let cartaExtinta = null;
    const dialogo = document.createElement("dialog");
    dialogo.style.cssText = "max-width: min(720px, 90vw); max-height: 80vh; overflow: auto; padding: 24px; background: #302419; color: #f1dfb7; border: 1px solid #94713b; border-radius: 8px; text-align: center;";
    const titulo = document.createElement("h2");
    titulo.textContent = "Guilhotina";
    const texto = document.createElement("p");
    texto.textContent = "Escolha uma carta do campo para extinguir.";
    const opcoes = document.createElement("div");
    opcoes.style.cssText = "display: flex; flex-wrap: wrap; justify-content: center; gap: 10px;";
    gruposCampo.forEach(grupo => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.title = nomeDaCarta(grupo.simbolo);
        const imagem = document.createElement("img");
        imagem.src = "imagens/" + grupo.simbolo + ".png";
        imagem.alt = nomeDaCarta(grupo.simbolo);
        imagem.style.cssText = "width: 68px; height: 84px; object-fit: contain;";
        botao.appendChild(imagem);
        botao.addEventListener("click", () => {
            const indice = gruposCampo.findIndex(item => item.id === grupo.id);
            if (indice < 0) return;
            gruposCampo.splice(indice, 1);
            cartasComGuardar.delete(grupo.id);
            registrarSubstituicao(grupo.simbolo, grupo.quantidade);
            sessionStorage.setItem("avisoSubstituicao", JSON.stringify({ carta: grupo.simbolo, guardada: false }));
            quantidadeGuilhotina--;
            localStorage.setItem("quantidadeGuilhotina", quantidadeGuilhotina);
            salvarInventario();
            cartaExtinta = grupo.simbolo;
            extinguiu = true;
            dialogo.close();
        });
        opcoes.appendChild(botao);
    });
    const cancelar = document.createElement("button");
    cancelar.type = "button";
    cancelar.textContent = "Cancelar";
    cancelar.addEventListener("click", () => dialogo.close());
    dialogo.append(titulo, texto, opcoes, cancelar);
    document.body.appendChild(dialogo);
    dialogo.addEventListener("close", () => {
        dialogo.remove();
        guilhotinaCompradaAberta = false;
        if (!extinguiu) return;
        painelInventario.hidden = true;
        processarExtincaoPendente();
        enfileirarAvisoSubstituicao();
        const aviso = filaNotificacoes.shift();
        const finalizar = () => {
            if (localStorage.getItem("guilhotinaPendente") === "true" && fluxoPartida) {
                fluxoPartida.concluir();
                return;
            }
            if (filaNotificacoes.length) {
                const proxima = filaNotificacoes.shift();
                molduraNivel.src = "imagens/moldura-amaldicoado.png";
                cartaDesbloqueada.src = proxima.imagem;
                if (proxima.html) efeitoDesbloqueio.innerHTML = proxima.texto;
                else efeitoDesbloqueio.textContent = proxima.texto;
                notificacaoNivel.style.display = "flex";
                return;
            }
            reiniciarTabuleiroSemRecarga();
        };
        if (aviso) mostrarDialogoAssetTeia("Guilhotina", "imagens/" + cartaExtinta + ".png", aviso.texto, finalizar);
        else finalizar();
    }, { once: true });
    dialogo.showModal();
}

    const botaoCartaC = document.querySelector("#botao-carta-c");
    const botaoAceitarErro = document.querySelector("#botao-aceitar-erro");
    const painelCombo = document.querySelector("#painel-combo");
    const valorCombo = document.querySelector("#valor-combo");
    botaoCartaC.addEventListener("click", () => {
    if (!usarCartaC()) return;

    cartaCAtiva = true;
    botaoCartaC.style.display = "none";
botaoAceitarErro.style.display = "none";
    bloqueio = false;
});
botaoAceitarErro.addEventListener("click", () => {
   const cartasDoErro = [
    ...(cartaOriginalA && cartaOriginalB
        ? [cartaOriginalA, cartaOriginalB]
        : cartasInfantariaReveladas.length > 0
            ? cartasInfantariaReveladas
            : [primeiraCarta, segundaCarta]),
    ...(cartaTerceira ? [cartaTerceira] : [])
].filter(Boolean);
    registrarErro(cartasDoErro);

    
    
    perderVida();
    atualizarCombo(false);

    botaoCartaC.style.display = "none";
    botaoAceitarErro.style.display = "none";
    bloqueio = true;

    setTimeout(() => {
        cartasDoErro.forEach(carta => {
            if (carta) {
                carta.textContent = "";
                carta.addEventListener("click", virarCarta);
            }
        });

        cartasInfantariaReveladas.forEach(carta => {
            carta.textContent = "";
            carta.addEventListener("click", virarCarta);
        });
if (cartaTerceira) {
    cartaTerceira.textContent = "";
    cartaTerceira.addEventListener("click", virarCarta);
}
        cartasInfantariaReveladas = [];
        primeiraCarta = null;
        segundaCarta = null;
        cartaOriginalA = null;
        cartaOriginalB = null;
        cartaTerceira = null;
        aguardandoQuartaCarta = false;
        cartaCAtiva = false;
        bloqueio = false;
    }, 1500);
});

    const contador = document.querySelector("#contador");
    const botaoReiniciar = document.querySelector("#reiniciar");
    const progresso = document.querySelector("#progresso");
    const valorNivel = document.querySelector("#valor-nivel");
    const orbeNivel = document.querySelector("#orbe-nivel");
    const botaoVisao = document.querySelector("#visao");
    const botaoLoja = document.querySelector("#botao-loja");
const painelLoja = document.querySelector("#painel-loja");
const fecharLoja = document.querySelector("#fechar-loja");

botaoLoja.addEventListener("click", () => {
    painelLoja.style.display = "block";
});

fecharLoja.addEventListener("click", () => {
    painelLoja.style.display = "none";
    
});
// CADASTRO DOS ITENS DA LOJA
let quantidadeDjavu = Math.max(0, Number(localStorage.getItem("quantidadeDjavu")) || 0);
let quantidadeCafe = Math.max(0, Number(localStorage.getItem("quantidadeCafe")) || 0);
let quantidadeGuilhotina = Math.max(0, Number(localStorage.getItem("quantidadeGuilhotina")) || 0);
let quantidadeLivroAntigo = Math.max(0, Number(localStorage.getItem("quantidadeLivroAntigo")) || 0);
let quantidadeCogumelo = Math.max(0, Number(localStorage.getItem("quantidadeCogumelo")) || 0);
let quantidadeEspadaAntiga = Math.max(0, Number(localStorage.getItem("quantidadeEspadaAntiga")) || 0);
let quantidadeChapeuAluminio = Math.max(0, Number(localStorage.getItem("quantidadeChapeuAluminio")) || 0);
const ITENS_MAPA_INVENTARIO = {
    livroAntigo: { chave: "quantidadeLivroAntigo", nome: "Livro antigo", imagem: "imagens/assets2 (7).png", botao: "Usar" },
    cogumelo: { chave: "quantidadeCogumelo", nome: "Pequeno cogumelo", imagem: "imagens/assets2 (6).png", botao: "Usar" },
    espadaAntiga: { chave: "quantidadeEspadaAntiga", nome: "Antiga espada", imagem: "imagens/espada-antiga.svg", botao: "Vender" }
};
function obterQuantidadeItemMapa(item) {
    const def = ITENS_MAPA_INVENTARIO[item];
    if (!def) return 0;
    if (item === "livroAntigo") return quantidadeLivroAntigo;
    if (item === "cogumelo") return quantidadeCogumelo;
    return quantidadeEspadaAntiga;
}
function definirQuantidadeItemMapa(item, valor) {
    const def = ITENS_MAPA_INVENTARIO[item];
    if (!def) return;
    const novo = Math.max(0, valor);
    if (item === "livroAntigo") quantidadeLivroAntigo = novo;
    else if (item === "cogumelo") quantidadeCogumelo = novo;
    else quantidadeEspadaAntiga = novo;
    localStorage.setItem(def.chave, novo);
}
function adicionarItemInventario(item) {
    if (!ITENS_MAPA_INVENTARIO[item]) return;
    definirQuantidadeItemMapa(item, obterQuantidadeItemMapa(item) + 1);
}
let cafePendente = localStorage.getItem("cafePendente") === "true";
const receitasCristais = [
    { cor: "vermelho", nome: "Vermelho", hex: "#e54848", carta: "luxuria", titulo: "Luxúria" },
    { cor: "azul", nome: "Azul", hex: "#4598f0", carta: "sabedoria", titulo: "Sabedoria" },
    { cor: "verde", nome: "Verde", hex: "#54ba72", carta: "natureza", titulo: "Natureza" },
    { cor: "preto", nome: "Preto", hex: "#45404d", carta: "morte", titulo: "Morte" },
    { cor: "branco", nome: "Branco", hex: "#ecebf2", carta: "guerra", titulo: "Guerra" },
    { cor: "amarelo", nome: "Amarelo", hex: "#efc84e", carta: "riqueza", titulo: "Riqueza" }
];
let quantidadeCristalBruxa = Math.max(0, Math.trunc(Number(localStorage.getItem("quantidadeCristalBruxa")) || 0));
let cristaisBolsa = {};
try { cristaisBolsa = JSON.parse(localStorage.getItem("cristaisBolsa") || "{}") || {}; } catch (erro) {}
receitasCristais.forEach(({ cor }) => {
    cristaisBolsa[cor] = Math.max(0, Math.trunc(Number(cristaisBolsa[cor]) || 0));
});
function salvarCristais() {
    localStorage.setItem("cristaisBolsa", JSON.stringify(cristaisBolsa));
}
function criarIconeCristal(receita) {
    const icone = elementoSvgTeia("svg", { viewBox: "0 0 32 32", class: "icone-cristal", "aria-hidden": "true" });
    icone.style.color = receita.hex;
    icone.appendChild(elementoSvgTeia("path", { d: "M10 3h12l7 9-13 18L3 12Z M3 12h26M10 3l3 9 3 18 3-18 3-9" }));
    return icone;
}
const painelCriacao = document.querySelector("#painel-criacao");
const listaCriacao = document.querySelector("#receitas-criacao");
const mensagemCriacao = document.querySelector("#mensagem-criacao");
function mostrarCriacao() {
    painelInventario.hidden = true;
    painelCriacao.hidden = false;
    mensagemCriacao.textContent = "";
    atualizarReceitasCristais();
}
function atualizarReceitasCristais() {
    listaCriacao.replaceChildren();
    receitasCristais.forEach(receita => {
        const item = document.createElement("div");
        item.className = "receita-cristal";
        const imagem = document.createElement("img");
        imagem.src = "imagens/" + receita.carta + ".png";
        imagem.alt = receita.titulo;
        const titulo = document.createElement("strong");
        titulo.textContent = receita.titulo;
        const custo = document.createElement("span");
        custo.append(criarIconeCristal(receita), document.createTextNode(cristaisBolsa[receita.cor] + "/6 cristais " + receita.nome.toLowerCase()));
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = "Criar";
        botao.disabled = cristaisBolsa[receita.cor] < 6;
        botao.addEventListener("click", () => criarCartaCristal(receita));
        item.append(imagem, titulo, custo, botao);
        if (quantidadeCristalBruxa > 0) {
            const converter = document.createElement("button");
            converter.type = "button";
            converter.textContent = "Converter cristal especial em 6";
            converter.addEventListener("click", () => converterCristalBruxa(receita));
            item.appendChild(converter);
        }
        listaCriacao.appendChild(item);
    });
}
function converterCristalBruxa(receita) {
    if (!receitasCristais.includes(receita) || quantidadeCristalBruxa < 1) return;
    quantidadeCristalBruxa--;
    cristaisBolsa[receita.cor] += 6;
    localStorage.setItem("quantidadeCristalBruxa", quantidadeCristalBruxa);
    salvarCristais();
    mostrarCriacao();
    mensagemCriacao.textContent = "Cristal especial convertido em 6 cristais da cor " + receita.nome.toLowerCase() + ".";
}
function criarCartaCristal(receita) {
    if (!receitasCristais.includes(receita) || cristaisBolsa[receita.cor] < 6) return;
    cristaisBolsa[receita.cor] -= 6;
    const grupo = { id: "criada-" + Date.now() + "-" + Math.random().toString(36).slice(2), simbolo: receita.carta, quantidade: 2 };
    bolsaCartas.push(grupo);
    cartasComGuardar.add(grupo.id);
    salvarInventario();
    salvarCristais();
    atualizarReceitasCristais();
    mensagemCriacao.textContent = receita.titulo + " foi criada e guardada na bolsa.";
}
document.querySelector("#botao-criacao").addEventListener("click", mostrarCriacao);
document.querySelector("#fechar-criacao").addEventListener("click", () => { painelCriacao.hidden = true; });
const itensLoja = {
    guilhotina: {
        preco: 15,
        consumivel: true,
        comprado: () => false,
        efeito: () => {
            quantidadeGuilhotina++;
            localStorage.setItem("quantidadeGuilhotina", quantidadeGuilhotina);
        },
        mensagem: "Guilhotina guardada na bolsa!"
    },
    djavu: {
        preco: 5,
        consumivel: true,
        comprado: () => false,
        efeito: () => {
            quantidadeDjavu++;
            localStorage.setItem("quantidadeDjavu", quantidadeDjavu);
        },
        mensagem: "Djavu guardado na bolsa!"
    },
    segundoOlho: {
        preco: 10,
        armazenamento: "visaoCompleta",
        comprado: () => visaoCompleta,
        efeito: () => {
            visaoCompleta = true;
            atualizarIconeVisao();
        },
        mensagem: "Segundo Olho desbloqueado!"
    },

    vidaExtra: {
        get preco() { return 5 * (vidasExtrasCompradas + 1); },
        consumivel: true,
        comprado: () => false,
        efeito: () => {
            vidasExtrasCompradas++;
            localStorage.setItem("vidasExtrasCompradas", vidasExtrasCompradas);
            // Vida comprada é permanente e entra na base; não mexe nas vidas bônus do Perfect.
            sistemaVida.vidaBase = 3 + vidasExtrasCompradas;
            sistemaVida.vidaMaxima = sistemaVida.vidaBase + vidasBonus;
            sistemaVida.vidas++;
            atualizarVidas();
        },
        mensagem: "Vida extra comprada!"
    }
};

// ATUALIZA O ESTADO VISUAL DOS ITENS
function atualizarLoja() {
    Object.entries(itensLoja).forEach(([nome, item]) => {
        const botao = painelLoja.querySelector(`[data-item="${nome}"]`);

        if (!botao) return;
        if (nome === "vidaExtra") {
            const precoVida = document.querySelector("#comprar-vida p");
            if (precoVida) precoVida.textContent = item.preco + " moedas";
        }

        if (item.comprado()) {
            botao.textContent = "Comprado";
            botao.disabled = true;
        } else {
            botao.textContent = "Comprar";
            botao.disabled = false;
        }
    });
}

atualizarLoja();

// SISTEMA ÚNICO DE COMPRA
function comprarItem(nomeItem) {
    const item = itensLoja[nomeItem];

    if (!item) return;

    if (item.comprado()) {
        alert("Você já comprou este item!");
        return;
    }

    if (moedas < item.preco) {
        alert("Moedas insuficientes!");
        return;
    }

    moedas -= item.preco;

    localStorage.setItem("moedas", moedas);
    if (!item.consumivel) localStorage.setItem(item.armazenamento, "true");

    item.efeito();
atualizarLoja();
    atualizarNumeroComImpacto(valorMoedas, moedas, "moedas", valorMoedas.previousElementSibling);
    animarMudanca(valorMoedas, "contador-pulso");
    painelLoja.style.display = "none";

    alert(item.mensagem);
}

// UM ÚNICO EVENTO PARA TODOS OS BOTÕES DE COMPRA
painelLoja.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-item]");

    if (!botao) return;

    comprarItem(botao.dataset.item);
});
function atualizarIconeVisao() {
    const imagem = botaoVisao.querySelector("img");
    if (!imagem) return;
    if (!visaoDesbloqueada || usosVisao <= 0) {
        imagem.src = "imagens/visao_vazia.png";
    } else {
        imagem.src = visaoCompleta ? "imagens/visao_2.png" : "imagens/visao_1.png";
    }
    atualizarDicaLampada();
}
dicaLampadaPronta = true;
atualizarDicaLampada();
atualizarIconeVisao();
    
    const notificacaoNivel = document.querySelector("#notificacao-nivel");
const molduraNivel = document.querySelector("#moldura-nivel");
const cartaDesbloqueada = document.querySelector("#carta-desbloqueada");
const efeitoDesbloqueio = document.querySelector("#efeito-desbloqueio");
const fecharNotificacao = document.querySelector("#fechar-notificacao");

fecharNotificacao.addEventListener("click", () => {

    if (filaNotificacoes.length > 0) {
        const notificacao = filaNotificacoes.shift();

        molduraNivel.src = "imagens/moldura-amaldicoado.png";
        cartaDesbloqueada.src = notificacao.imagem;

        if (notificacao.html) {
            efeitoDesbloqueio.innerHTML = notificacao.texto;
        } else {
            efeitoDesbloqueio.textContent = notificacao.texto;
        }

    } else {
        notificacaoNivel.style.display = "none";
        if (partidaEncerrada) concluirFluxoPartida();
    }

});
    
    
    
    
    let barraInicializada = false;

function atualizarBarra() {
    const valorAnterior = valorNivel.textContent;
    if (barraInicializada) atualizarNumeroComImpacto(valorNivel, nivel, "discernimento", orbeNivel);
    else valorNivel.textContent = nivel;
    if (barraInicializada && valorAnterior !== String(nivel)) {
        animarMudanca(valorNivel, "contador-pulso");
    }
    orbeNivel.classList.toggle("positivo", nivel > 0);
    orbeNivel.classList.toggle("negativo", nivel < 0);

    const atual = Math.max(0, Math.floor(nivel));
    const anterior = Math.max(0, Math.floor(Number(valorAnterior) || 0));
    const percentual = (atual % 10) * 10;
    const percentualAnterior = (anterior % 10) * 10;
    const alturaUtilBarra = 70.8;
    const alturaAtual = percentual * alturaUtilBarra / 100;
    const alturaAnterior = percentualAnterior * alturaUtilBarra / 100;
    const intensidadeVermelho = proporcao =>
        `brightness(${0.62 + 0.63 * proporcao}) saturate(${0.85 + 0.65 * proporcao})`;
    progresso.style.height = alturaAtual + "%";
    progresso.style.filter = intensidadeVermelho(percentual / 100);
    if (atualizarBarra.animacao) {
        atualizarBarra.animacao.cancel();
        atualizarBarra.animacao = null;
    }
    if (barraInicializada && atual !== anterior && progresso.animate &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const cruzouSubindo = Math.floor(atual / 10) > Math.floor(anterior / 10);
        const cruzouDescendo = Math.floor(atual / 10) < Math.floor(anterior / 10);
        const inicio = { height: alturaAnterior + "%", filter: intensidadeVermelho(percentualAnterior / 100) };
        const fim = { height: alturaAtual + "%", filter: intensidadeVermelho(percentual / 100) };
        const topo = { height: alturaUtilBarra + "%", filter: intensidadeVermelho(1) };
        const base = { height: "0%", filter: intensidadeVermelho(0) };
        const quadros = cruzouSubindo
            ? [inicio, { ...topo, offset: 0.45 }, { ...topo, offset: 0.50 }, { ...base, offset: 0.53 }, fim]
            : cruzouDescendo
                ? [inicio, { ...base, offset: 0.48 }, { ...topo, offset: 0.50 }, fim]
                : [inicio, fim];
        atualizarBarra.animacao = progresso.animate(quadros, {
            duration: cruzouSubindo || cruzouDescendo ? 600 : 400,
            easing: "ease-in-out"
        });
    }
    barraInicializada = true;
}


if (JOGO_EM_ANDAMENTO) {
    processarExtincaoPendente();
    enfileirarAvisoSubstituicao();
    verificarRetornos();
    atualizarBarra();
}

    botaoVisao.addEventListener("click", () => {
      if (previaInicialAtiva || usosVisao <= 0 || visaoAtiva) return;

    visaoAtiva = true;
    usosVisao--;
    visaoUsadaNaPartida = true;
    try { localStorage.setItem("desafioLanternaUsada", "true"); } catch (erro) {}

  const cartasDisponiveis = [...cartas].filter((carta) => {
    return !carta.querySelector("img");
});

cartasDisponiveis.sort(() => Math.random() - 0.5);

const quantidadeVisao = visaoCompleta
    ? cartasDisponiveis.length
    : Math.ceil(cartasDisponiveis.length / 2);

  const cartasReveladasPelaVisao = cartasDisponiveis.slice(0, quantidadeVisao);
  const luxuriasReveladasPelaVisao = cartasReveladasPelaVisao.filter(carta => carta.dataset.simbolo === "luxuria");
  cartasReveladasPelaVisao.forEach((carta) => {
    const imagem = document.createElement("img");
    imagem.src = `imagens/${carta.dataset.simbolo}.png`;
    imagem.classList.add("visao-preview");

    carta.appendChild(imagem);
});
    atualizarIconeVisao();

    setTimeout(() => {
        document.querySelectorAll(".visao-preview").forEach((imagem) => {
            imagem.remove();
        });

        esconderLuxuria(luxuriasReveladasPelaVisao, cartasReveladasPelaVisao);

        visaoAtiva = false;
    }, 2000);
});
document.querySelector("#dica-lampada")?.addEventListener("click", () => botaoVisao.click());

    const distribuicao = gruposCampo.flatMap(grupo =>
        Array.from({ length: grupo.quantidade }, () => grupo));
    distribuicao.sort(() => Math.random() - 0.5);
    cartas.forEach((carta) => {
    carta.dataset.simbolo = distribuicao[indice].simbolo;
    carta.dataset.grupo = distribuicao[indice].id;
    carta.textContent = "";
    indice++;
});


cartas.forEach((carta) => {
    carta.addEventListener("click", virarCarta);
});



function virarCarta() {
    if (previaInicialAtiva || bloqueio || partidaEncerrada) return;

    if (this === primeiraCarta) return;

    if (posicoesEsconderPendentes.has(this)) {
        posicoesEsconderPendentes.delete(this);
        mostrarEfeitoEsconder();
    }




if (cartaCAtiva) {
    if (this === cartaOriginalA || this === cartaOriginalB) return;

    this.innerHTML = `<img src="imagens/${this.dataset.simbolo}.png">`;

    somVirar.currentTime = 0;
    somVirar.play();

    botaoCartaC.style.display = "none";
    botaoAceitarErro.style.display = "none";

    // QUARTA CARTA: já existe uma terceira carta revelada.
    if (aguardandoQuartaCarta) {
        const cartaD = this;

        // A quarta carta completa o trio de Infantaria.
        if (cartaD.dataset.simbolo === "infantaria") {
            cartasInfantariaReveladas.push(cartaD);

            paresEncontrados++;
            registrarGrupoResolvido([...cartasInfantariaReveladas]);
            if (verificarFimDePartida()) {
    finalizarPartida();
}
            atualizarCombo(true);
            recarregarCartaC();

            cartasInfantariaReveladas.forEach(carta => {
                carta.removeEventListener("click", virarCarta);
            });

            cartasInfantariaReveladas = [];

            if (cartaTerceira) cartaTerceira.textContent = "";

            atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);

            aguardandoQuartaCarta = false;
            cartaTerceira = null;
            cartaCAtiva = false;
            cartaOriginalA = null;
            cartaOriginalB = null;
            primeiraCarta = null;
            segundaCarta = null;
            bloqueio = false;
            return;
        }

        // A quarta carta forma um par com a terceira.
        if (parValido(cartaD.dataset.simbolo, cartaTerceira.dataset.simbolo)) {
            registrarRecompensaCombinacao(cartaD.dataset.simbolo, cartaTerceira.dataset.simbolo, [cartaD, cartaTerceira]);
            paresEncontrados++;
            registrarGrupoResolvido([cartaD, cartaTerceira]);
            atualizarCombo(true);
            recarregarCartaC();

            cartaTerceira.removeEventListener("click", virarCarta);
            cartaD.removeEventListener("click", virarCarta);

            atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);

            // As duas Infantarias continuam reveladas.
            aguardandoQuartaCarta = false;
            cartaTerceira = null;
            cartaCAtiva = false;
            cartaOriginalA = null;
            cartaOriginalB = null;
            primeiraCarta = null;
            segundaCarta = null;
                       bloqueio = false;

            if (verificarFimDePartida()) {
                finalizarPartida();
            }

            return;
        }

        registrarErroGnomoSeNecessario([cartaOriginalA, cartaOriginalB, cartaTerceira, cartaD]);
        perderVida();

        setTimeout(() => {
            cartaOriginalA.textContent = "";
            cartaOriginalB.textContent = "";
            cartaTerceira.textContent = "";
            cartaD.textContent = "";

            cartaOriginalA.addEventListener("click", virarCarta);
            cartaOriginalB.addEventListener("click", virarCarta);

            cartasInfantariaReveladas = [];

            aguardandoQuartaCarta = false;
            cartaTerceira = null;
            cartaCAtiva = false;
            cartaOriginalA = null;
            cartaOriginalB = null;
            primeiraCarta = null;
            segundaCarta = null;
            bloqueio = false;
        }, 1500);

        return;
    }

    // TERCEIRA CARTA.
    const cartaC = this;

    // Duas Infantarias aguardam a terceira.
    if (
        cartaOriginalA.dataset.simbolo === "infantaria" &&
        cartaOriginalB.dataset.simbolo === "infantaria"
    ) {
        if (cartaC.dataset.simbolo === "infantaria") {
            cartasInfantariaReveladas = [
                cartaOriginalA,
                cartaOriginalB,
                cartaC
            ];

            paresEncontrados++;
            registrarGrupoResolvido([cartaOriginalA, cartaOriginalB, cartaC]);
            atualizarCombo(true);
            recarregarCartaC();

            cartasInfantariaReveladas.forEach(carta => {
                carta.removeEventListener("click", virarCarta);
            });

            cartasInfantariaReveladas = [];

            atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);

            cartaCAtiva = false;
                       cartaOriginalA = null;
            cartaOriginalB = null;
            primeiraCarta = null;
            segundaCarta = null;
            bloqueio = false;

            if (verificarFimDePartida()) {
                finalizarPartida();
            }

            return;
        }

        // A terceira carta fica aguardando uma quarta.
        cartaTerceira = cartaC;
        aguardandoQuartaCarta = true;
        bloqueio = false;
        return;
    }

    // A terceira carta pode combinar com qualquer uma das duas originais.
    let cartaPar = null;
    let cartaErrada = null;

    if (parValido(cartaC.dataset.simbolo, cartaOriginalA.dataset.simbolo)) {
        cartaPar = cartaOriginalA;
        cartaErrada = cartaOriginalB;
    } else if (parValido(cartaC.dataset.simbolo, cartaOriginalB.dataset.simbolo)) {
        cartaPar = cartaOriginalB;
        cartaErrada = cartaOriginalA;
    }

      if (cartaPar) {
    

        cartaErrada.textContent = "";

        if (cartaPar.dataset.simbolo === "infantaria") {
            cartasInfantariaReveladas = [
                cartaPar,
                cartaC
            ];

            cartaPar.removeEventListener("click", virarCarta);
            cartaC.removeEventListener("click", virarCarta);

        } else {
            registrarRecompensaCombinacao(cartaPar.dataset.simbolo, cartaC.dataset.simbolo, [cartaPar, cartaC]);
            paresEncontrados++;
            registrarGrupoResolvido([cartaPar, cartaC]);
            atualizarCombo(true);

            cartaPar.removeEventListener("click", virarCarta);
            cartaC.removeEventListener("click", virarCarta);

            atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);
        }

        cartaCAtiva = false;
        cartaOriginalA = null;
        cartaOriginalB = null;
        primeiraCarta = null;
        segundaCarta = null;
        bloqueio = false;

        if (verificarFimDePartida()) {
            finalizarPartida();
        }
} else {
    registrarErroGnomoSeNecessario([cartaOriginalA, cartaOriginalB, cartaC]);
    perderVida();

    setTimeout(() => {
        cartaOriginalA.textContent = "";
        cartaOriginalB.textContent = "";
        cartaC.textContent = "";

        cartasInfantariaReveladas.forEach(carta => {
            carta.textContent = "";
            carta.addEventListener("click", virarCarta);
        });

        cartasInfantariaReveladas = [];

        cartaCAtiva = false;
        cartaOriginalA = null;
        cartaOriginalB = null;
        primeiraCarta = null;
        segundaCarta = null;
        bloqueio = false;
    }, 1500);
}

return;
}

    this.innerHTML = `<img src="imagens/${this.dataset.simbolo}.png">`;
somVirar.currentTime = 0;
somVirar.play();


if (
    cartasInfantariaReveladas.length === 2 &&
    primeiraCarta === null &&
    segundaCarta === null
) {
    const cartaTerceiraInfantaria = this;

    bloqueio = true;

    if (this.dataset.simbolo === "infantaria") {
        cartasInfantariaReveladas.push(this);

        paresEncontrados++;
        registrarGrupoResolvido([...cartasInfantariaReveladas]);
        atualizarCombo(true);
        recarregarCartaC();

        somDiscernimento.currentTime = 0;
        somDiscernimento.play();

        cartasInfantariaReveladas.forEach(carta => {
            carta.removeEventListener("click", virarCarta);
        });

        cartasInfantariaReveladas = [];

        atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);

        bloqueio = false;

        if (verificarFimDePartida()) {
            finalizarPartida();
        }

        return;
    }
 cartaTerceira = this;
aguardandoQuartaCarta = true;

if (habilidadeCartaC.disponivel) {
    // Ainda pode usar a Carta C.

    botaoCartaC.style.display = "block";
    botaoAceitarErro.style.display = "block";
    bloqueio = true;
} else {
    // Carta C já foi usada: derrota automática.
    botaoCartaC.style.display = "none";
    botaoAceitarErro.style.display = "none";
    botaoAceitarErro.click();
}

return;
}
    if (primeiraCarta === null) {
        primeiraCarta = this;
    } else {
        segundaCarta = this;
        bloqueio = true;


if (
    primeiraCarta.dataset.simbolo === "infantaria" &&
    segundaCarta.dataset.simbolo === "infantaria"
) {
    cartasInfantariaReveladas = [primeiraCarta, segundaCarta];

    primeiraCarta.removeEventListener("click", virarCarta);
    segundaCarta.removeEventListener("click", virarCarta);

    cartaOriginalA = primeiraCarta;
    cartaOriginalB = segundaCarta;

    primeiraCarta = null;
    segundaCarta = null;
    bloqueio = false;

    botaoAceitarErro.style.display = "none";

    botaoCartaC.style.display = "none";
    botaoAceitarErro.style.display = "none";

    return;
}
        if (parValido(primeiraCarta.dataset.simbolo, segundaCarta.dataset.simbolo)) {
somDiscernimento.currentTime = 0;
somDiscernimento.play();
            registrarRecompensaCombinacao(primeiraCarta.dataset.simbolo, segundaCarta.dataset.simbolo, [primeiraCarta, segundaCarta]);
            paresEncontrados++;
            registrarGrupoResolvido([primeiraCarta, segundaCarta], primeiraCarta.dataset.simbolo === "fogueira" ? 1 : 0);
recarregarCartaC();
atualizarCombo(true);

            if (primeiraCarta.dataset.simbolo === "fogueira") {
            bonusFogueira += 1;
}
            atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);

            const totalConjuntos = infantariaDesbloqueada
    ? (simbolos.length - 3) / 2 + 1
    : simbolos.length / 2;


            primeiraCarta.removeEventListener("click", virarCarta);
            segundaCarta.removeEventListener("click", virarCarta);
            
            primeiraCarta = null;
            segundaCarta = null;
            bloqueio = false;

 if (verificarFimDePartida()) {
                finalizarPartida();
            }

        } else {
    
    // O som de erro só toca quando os pontos de erro forem contabilizados (registrarErro).
    cartaOriginalA = primeiraCarta;
cartaOriginalB = segundaCarta;



if (habilidadeCartaC.disponivel) {

    // Apenas apresenta as opções.
    // Nenhum erro é contabilizado ainda.
    botaoCartaC.style.display = "block";
    botaoAceitarErro.style.display = "block";

} else {

    // Sem Carta C disponível, o erro é automático.
    registrarErro([primeiraCarta, segundaCarta]);

    perderVida();
    atualizarCombo(false);

    setTimeout(() => {
        somGuardar.currentTime = 0;
        somGuardar.play();

        primeiraCarta.textContent = "";
        segundaCarta.textContent = "";

        primeiraCarta = null;
        segundaCarta = null;
        bloqueio = false;
    }, 1500);
}
    

 }   
}

}

async function finalizarPartida() {
    if (partidaEncerrada) return;
    partidaEncerrada = true;
    let limiteDissolucao;
    try {
        await Promise.race([
            Promise.resolve().then(dissolverTabuleiro),
            new Promise(resolve => { limiteDissolucao = setTimeout(resolve, 1500); })
        ]);
    } catch (erro) {
        console.warn("A animação do tabuleiro foi interrompida.", erro);
    } finally {
        clearTimeout(limiteDissolucao);
        document.querySelectorAll(".canvas-dissolucao").forEach(canvas => canvas.remove());
        document.querySelectorAll("#game-board .card").forEach(carta => carta.classList.add("carta-em-dissolucao"));
    }
    // Partida perfeita: nenhum erro contabilizado e nenhuma vida perdida nesta partida.
    concederPerfectPartida();
                if (!visaoUsadaNaPartida) {
    moedas += 1 + (bonusMoedaCombo ? 1 : 0);
    localStorage.setItem("moedas", moedas);
    atualizarNumeroComImpacto(valorMoedas, moedas, "moedas", valorMoedas.previousElementSibling);
    animarMudanca(valorMoedas, "contador-pulso");
}
                 const saldoPartida = paresEncontrados + bonusFogueira + bonusCombinacao - erros;
                 ganhoDiscernimentoPartida = Math.max(0, saldoPartida);
                 nivel += saldoPartida;
                 localStorage.setItem("nivel", nivel);
                 verificarRetornos();
                 if (
    nivel >= 20 &&
    localStorage.getItem("morteExtinta") === "true" &&
    !infantariaDesbloqueada
) {
    infantariaDesbloqueada = true;
    efeitosCartas.infantaria.desbloqueada = true;
    localStorage.setItem("infantariaDesbloqueada", "true");

    desbloqueouInfantariaAgora = true;

    const cartaInfantaria = cartasColecionaveis.find(
        carta => carta.nome === "Infantaria"
    );

    if (cartaInfantaria) {
        cartaInfantaria.desbloqueada = true;
    }

    atualizarColecao();

    filaNotificacoes.unshift({
        imagem: "imagens/infantaria.png",
        texto: "ADIÇÃO — Três cartas de Infantaria entram no campo.",
        html: false
    });
}
    if (nivel <= -12 && !visaoDesbloqueada) {
    visaoDesbloqueada = true;
    localStorage.setItem("visaoDesbloqueada", "true");
    atualizarMissao();

    desbloqueouVisaoAgora = true;

    molduraNivel.src = "imagens/moldura-amaldicoado.png";
    cartaDesbloqueada.src = "imagens/visao_1.png";

    efeitoDesbloqueio.textContent =
        "Visão desbloqueada! A lanterna despertou e agora você pode enxergar o oculto.";

    notificacaoNivel.style.display = "flex";
}
                 if (nivel >= 40 && !armaduraDesbloqueada) {
    armaduraDesbloqueada = true;
    efeitosCartas.armadura.desbloqueada = true;
    localStorage.setItem("armaduraDesbloqueada", "true");
    desbloqueouArmaduraAgora = true;
    const cartaArmadura = cartasColecionaveis.find(carta => carta.nome === "Armadura");
    if (cartaArmadura) cartaArmadura.desbloqueada = true;
    atualizarColecao();
    filaNotificacoes.unshift({
        imagem: "imagens/armadura.png",
        texto: "Substituição — escolha um par no tabuleiro. Combinação Armadura + Guerra: +2 de discernimento.",
        html: false
    });
}
                 if (nivel >= 60 && !gnomoDesbloqueado) {
    gnomoDesbloqueado = true;
    efeitosCartas.gnomo.desbloqueada = true;
    localStorage.setItem("gnomoDesbloqueado", "true");
    desbloqueouGnomoAgora = true;
    const cartaGnomo = cartasColecionaveis.find(carta => carta.nome === "Gnomo");
    if (cartaGnomo) cartaGnomo.desbloqueada = true;
    atualizarColecao();
    filaNotificacoes.unshift({
        imagem: "imagens/gnomo.png",
        texto: "Adição — duas cartas de Gnomo entram no campo. Combinação: Gnomo + Natureza concede +3 de discernimento; Gnomo + Gnomo concede +1. Erro triplo. Extinção: -3 de discernimento.",
        html: false
    });
}
                 if (nivel >= 80 && !morteGuardadaDesbloqueada) {
    morteGuardadaDesbloqueada = true;
    desbloqueouMorteGuardadaAgora = true;
    localStorage.setItem("morteGuardadaDesbloqueada", "true");
    const grupoMorte = { id: "morte-nivel-80", simbolo: "morte", quantidade: 2 };
    bolsaCartas.push(grupoMorte);
    cartasComGuardar.add(grupoMorte.id);
    gruposCampo.filter(grupo => grupo.simbolo === "morte").forEach(grupo => cartasComGuardar.add(grupo.id));
    salvarInventario();
    const cartaMorte = cartasColecionaveis.find(carta => carta.nome === "Morte");
    if (cartaMorte) cartaMorte.desbloqueada = true;
    atualizarColecao();
    filaNotificacoes.unshift({
        imagem: "imagens/morte.png",
        texto: "Morte desbloqueada — Guardar. A Morte foi enviada para a bolsa.",
        html: false
    });
}
                 if (nivel >= 110 && !piramideDesbloqueada) {
    piramideDesbloqueada = true;
    efeitosCartas.piramide.desbloqueada = true;
    localStorage.setItem("piramideDesbloqueada", "true");
    const cartaPiramide = cartasColecionaveis.find(carta => carta.nome === "Pirâmide");
    if (cartaPiramide) cartaPiramide.desbloqueada = true;
    atualizarColecao();
    filaNotificacoes.unshift({
        imagem: "imagens/piramide.png",
        texto: "Substituição — escolha um par para a Pirâmide. Pirâmide + Riqueza: +2 moedas e 0 discernimento, mesmo com a lanterna. Extinção: suas moedas são zeradas.",
        html: false
    });
}
                 if (nivel >= 10 && !fogueiraDesbloqueada) {
    fogueiraDesbloqueada = true;
    efeitosCartas.fogueira.desbloqueada = true;
    localStorage.setItem("fogueiraDesbloqueada", "true");
    cartasColecionaveis.find(carta => carta.nome === "Fogueira").desbloqueada = true;
atualizarColecao();
   molduraNivel.src = "imagens/moldura-amaldicoado.png";
cartaDesbloqueada.src = "imagens/fogueira.png";
efeitoDesbloqueio.innerHTML =
    "Substituição (substitui qualquer carta no campo)<br>" +
    "Discernimento ++ (ao acertar você recebe +2 de discernimento)";

notificacaoNivel.style.display = "flex";


}
                atualizarBarra();

 if (notificacaoNivel.style.display !== "flex") {
 
    if (filaNotificacoes.length > 0) {
        const notificacao = filaNotificacoes.shift();

        molduraNivel.src = "imagens/moldura-amaldicoado.png";
        cartaDesbloqueada.src = notificacao.imagem;

        if (notificacao.html) {
            efeitoDesbloqueio.innerHTML = notificacao.texto;
        } else {
            efeitoDesbloqueio.textContent = notificacao.texto;
        }

        notificacaoNivel.style.display = "flex";
    } else {
        setTimeout(() => {
            concluirFluxoPartida();
        }, 300);
    }
}

}
    const escolhaFogueira = document.querySelector("#escolha-fogueira");
    const opcoesFogueira = document.querySelector("#opcoes-fogueira");
    const escolhaArmadura = document.querySelector("#escolha-armadura");
    const opcoesArmadura = document.querySelector("#opcoes-armadura");

    const painelInventario = document.querySelector("#painel-inventario");
    const tituloInventario = document.querySelector("#titulo-inventario");
    const listaInventario = document.querySelector("#cartas-inventario");
    const instrucaoInventario = document.querySelector("#instrucao-inventario");
    const colecaoInventario = document.querySelector("#colecao-inventario");
    const abrirColecao = document.querySelector("#abrir-colecao");
    const voltarInventario = document.querySelector("#voltar-inventario");
    let grupoEscolhidoInventario = null;

    function nomeDaCarta(simbolo) {
        return simbolo.charAt(0).toUpperCase() + simbolo.slice(1);
    }

    function limparSelecaoParaInventario() {
        const resolvidas = new Set(acertosRegistrados.flatMap(acerto => acerto.cartas));
        cartas.forEach(carta => {
            if (!resolvidas.has(carta)) {
                carta.textContent = "";
                carta.addEventListener("click", virarCarta);
            }
        });
        primeiraCarta = segundaCarta = cartaOriginalA = cartaOriginalB = cartaTerceira = null;
        cartasInfantariaReveladas = [];
        aguardandoQuartaCarta = cartaCAtiva = false;
        botaoCartaC.style.display = botaoAceitarErro.style.display = "none";
    }

    function trocarGrupoDaBolsa(idBolsa, idCampo) {
        if (bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
            instrucaoInventario.textContent = "Termine a jogada atual para trocar as cartas.";
            return;
        }
        const indiceBolsa = bolsaCartas.findIndex(grupo => grupo.id === idBolsa);
        const indiceCampo = gruposCampo.findIndex(grupo => grupo.id === idCampo);
        if (indiceBolsa < 0 || indiceCampo < 0) return;
        const entrada = bolsaCartas[indiceBolsa];
        const saida = gruposCampo[indiceCampo];

        // Um acerto que usou uma carta retirada volta a ficar disponível no campo.
        for (let i = acertosRegistrados.length - 1; i >= 0; i--) {
            const acerto = acertosRegistrados[i];
            if (!acerto.cartas.some(carta => carta.dataset.grupo === saida.id)) continue;
            paresEncontrados--;
            bonusCombinacao -= acerto.bonus;
            bonusFogueira -= acerto.fogueira;
            if (acerto.moedas) alterarRiqueza(-Math.min(moedas, acerto.moedas));
            acerto.cartas.forEach(carta => {
                carta.textContent = "";
                carta.addEventListener("click", virarCarta);
            });
            acertosRegistrados.splice(i, 1);
            atualizarCombo(false);
        }
        limparSelecaoParaInventario();
        const antigas = [...cartas].filter(carta => carta.dataset.grupo === saida.id);
        for (let i = 0; i < entrada.quantidade; i++) {
            const nova = document.createElement("div");
            nova.className = "card";
            nova.dataset.simbolo = entrada.simbolo;
            nova.dataset.grupo = entrada.id;
            nova.addEventListener("click", virarCarta);
            if (antigas[i]) antigas[i].replaceWith(nova);
            else tabuleiroInventario.appendChild(nova);
        }
        antigas.slice(entrada.quantidade).forEach(carta => carta.remove());
        gruposCampo[indiceCampo] = entrada;
        bolsaCartas.splice(indiceBolsa, 1, saida);
        cartasComGuardar.add(saida.id);
        cartasComGuardar.add(entrada.id);
        sincronizarSimbolos();
        cartas = document.querySelectorAll(".card");
        atualizarContadorDiscernimento(paresEncontrados + bonusFogueira + bonusCombinacao);
        salvarInventario();
        painelInventario.hidden = true;
        mostrarAvisoCartaGuardada();
    }

    function adicionarGrupoDaBolsa(idBolsa) {
        if (bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
            instrucaoInventario.textContent = "Termine a jogada atual para colocar a carta no campo.";
            return;
        }
        const indiceBolsa = bolsaCartas.findIndex(grupo => grupo.id === idBolsa);
        if (indiceBolsa < 0) return;
        const [grupo] = bolsaCartas.splice(indiceBolsa, 1);
        limparSelecaoParaInventario();
        gruposCampo.push(grupo);
        for (let i = 0; i < grupo.quantidade; i++) {
            const carta = document.createElement("div");
            carta.className = "card";
            carta.dataset.simbolo = grupo.simbolo;
            carta.dataset.grupo = grupo.id;
            carta.addEventListener("click", virarCarta);
            tabuleiroInventario.appendChild(carta);
        }
        sincronizarSimbolos();
        cartas = document.querySelectorAll(".card");
        salvarInventario();
        painelInventario.hidden = true;
    }

    function mostrarInventario(escolherCampo = false) {
        painelInventario.hidden = false;
        tituloInventario.textContent = "Bolsa";
        listaInventario.hidden = false;
        colecaoInventario.hidden = true;
        abrirColecao.hidden = escolherCampo;
        voltarInventario.hidden = !escolherCampo;
        voltarInventario.textContent = "Voltar";
        listaInventario.innerHTML = "";
        instrucaoInventario.textContent = escolherCampo
            ? "Escolha a carta do campo que será guardada." : "Escolha uma carta da bolsa para colocar no campo.";
        if (escolherCampo) {
            const adicionar = document.createElement("button");
            adicionar.type = "button";
            adicionar.className = "adicionar-sem-troca";
            adicionar.textContent = "Colocar sem trocar";
            adicionar.addEventListener("click", () => adicionarGrupoDaBolsa(grupoEscolhidoInventario));
            listaInventario.appendChild(adicionar);
        }
        const grupos = escolherCampo ? gruposCampo : bolsaCartas;
        const temCristais = receitasCristais.some(receita => cristaisBolsa[receita.cor] > 0);
        if (!grupos.length && (escolherCampo || (!quantidadeDjavu && !quantidadeCafe && !quantidadeGuilhotina && !quantidadeChapeuAluminio && !temCristais))) instrucaoInventario.textContent = "A bolsa está vazia.";
        const gruposVisiveis = escolherCampo ? grupos : grupos.filter((grupo, indice) =>
            grupos.findIndex(outro => outro.simbolo === grupo.simbolo) === indice);
        gruposVisiveis.forEach(grupo => {
            const botao = document.createElement("button");
            botao.type = "button";
            const imagem = document.createElement("img");
            imagem.src = `imagens/${grupo.simbolo}.png`;
            imagem.alt = nomeDaCarta(grupo.simbolo);
            const legenda = document.createElement("span");
            const iguais = grupos.filter(item => item.simbolo === grupo.simbolo);
            const numero = iguais.indexOf(grupo) + 1;
            const total = iguais.reduce((soma, item) => soma + item.quantidade, 0);
            legenda.textContent = nomeDaCarta(grupo.simbolo) + (escolherCampo
                ? (iguais.length > 1 ? ` (${numero}/${iguais.length})` : "")
                : ` ×${total}`);
            botao.append(imagem, legenda);
            botao.addEventListener("click", () => {
                if (escolherCampo) trocarGrupoDaBolsa(grupoEscolhidoInventario, grupo.id);
                else {
                    grupoEscolhidoInventario = grupo.id;
                    mostrarInventario(true);
                }
            });
            listaInventario.appendChild(botao);
        });
        if (!escolherCampo && quantidadeDjavu > 0) {
            const botao = document.createElement("button");
            botao.type = "button";
            const icone = elementoSvgTeia("svg", { viewBox: "0 0 32 32", class: "icone-djavu", "aria-hidden": "true" });
            icone.appendChild(elementoSvgTeia("circle", { cx: 16, cy: 16, r: 12 }));
            icone.appendChild(elementoSvgTeia("path", { d: "M16 7v9l6 4M16 4v3m0 18v3M4 16h3m18 0h3" }));
            const legenda = document.createElement("span");
            legenda.textContent = "Usar Djavu ×" + quantidadeDjavu;
            botao.append(icone, legenda);
            botao.addEventListener("click", abrirDjavu);
            listaInventario.appendChild(botao);
        }
        if (!escolherCampo && quantidadeCafe > 0) {
            const botao = document.createElement("button");
            botao.type = "button";
            const icone = elementoSvgTeia("svg", { viewBox: "0 0 32 32", class: "icone-cafe", "aria-hidden": "true" });
            icone.appendChild(elementoSvgTeia("path", { d: "M5 12h18v6a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7Zm18 2h3a3 3 0 0 1 0 6h-4M3 28h23M10 9c-3-3 3-4 0-7m7 7c-3-3 3-4 0-7" }));
            const legenda = document.createElement("span");
            legenda.textContent = "Usar Café ×" + quantidadeCafe;
            botao.append(icone, legenda);
            botao.addEventListener("click", usarCafe);
            listaInventario.appendChild(botao);
        }
        if (!escolherCampo && quantidadeGuilhotina > 0) {
            const botao = document.createElement("button");
            botao.type = "button";
            const icone = elementoSvgTeia("svg", { viewBox: "0 0 32 32", class: "icone-guilhotina", "aria-hidden": "true" });
            icone.appendChild(elementoSvgTeia("path", { d: "M6 4h20v3H6ZM15 7h2v13h-2ZM8 20h16v3H8ZM6 27h20v2H6ZM11 10h10l-2 8h-6Z" }));
            const legenda = document.createElement("span");
            legenda.textContent = "Usar Guilhotina ×" + quantidadeGuilhotina;
            botao.append(icone, legenda);
            botao.addEventListener("click", usarGuilhotinaComprada);
            listaInventario.appendChild(botao);
        }
        if (!escolherCampo) Object.entries(ITENS_MAPA_INVENTARIO).forEach(([item, def]) => {
            const quantidade = obterQuantidadeItemMapa(item);
            if (quantidade <= 0) return;
            const bloco = document.createElement("div");
            bloco.className = "item-inventario-mapa";
            const imagem = document.createElement("img");
            imagem.src = def.imagem;
            imagem.alt = def.nome;
            const legenda = document.createElement("span");
            legenda.textContent = def.nome + " ×" + quantidade;
            const acao = document.createElement("button");
            acao.type = "button";
            acao.className = "acao-item-mapa";
            acao.textContent = def.botao;
            acao.addEventListener("click", () => {
                if (item === "livroAntigo") usarLivroAntigo();
                else if (item === "cogumelo") usarCogumelo();
                else venderEspadaAntiga();
            });
            bloco.append(imagem, legenda, acao);
            listaInventario.appendChild(bloco);
        });
        if (!escolherCampo && quantidadeChapeuAluminio > 0) {
            const bloco = document.createElement("div");
            bloco.className = "item-inventario-mapa item-inventario-chapeu";
            const imagem = document.createElement("img");
            imagem.src = "imagens/chapeu-de-aluminio.svg";
            imagem.alt = "Chapéu de alumínio";
            const legenda = document.createElement("span");
            legenda.textContent = "Chapéu de alumínio ×" + quantidadeChapeuAluminio;
            bloco.append(imagem, legenda);
            listaInventario.appendChild(bloco);
        }
        if (!escolherCampo && quantidadeCristalBruxa > 0) {
            const item = document.createElement("div");
            item.className = "cristal-bolsa";
            const legenda = document.createElement("span");
            legenda.textContent = "Cristal da Bruxa ×" + quantidadeCristalBruxa + " · converte em 6 cristais de qualquer cor";
            item.append(criarIconeCristal({ hex: "#db89ff" }), legenda);
            listaInventario.appendChild(item);
        }
        if (!escolherCampo) receitasCristais.filter(receita => cristaisBolsa[receita.cor] > 0).forEach(receita => {
            const item = document.createElement("div");
            item.className = "cristal-bolsa";
            const legenda = document.createElement("span");
            legenda.textContent = "Cristal " + receita.nome.toLowerCase() + " ×" + cristaisBolsa[receita.cor];
            item.append(criarIconeCristal(receita), legenda);
            listaInventario.appendChild(item);
        });
    }
    function mostrarColecaoInventario() {
        painelInventario.hidden = false;
        tituloInventario.textContent = "Coleção";
        listaInventario.hidden = true;
        colecaoInventario.hidden = false;
        abrirColecao.hidden = true;
        voltarInventario.hidden = false;
        voltarInventario.textContent = "Voltar";
        instrucaoInventario.textContent = "Cartas colecionáveis — as cartas escuras ainda podem ser desbloqueadas.";
        atualizarColecao();
    }
    document.querySelector("#botao-inventario").addEventListener("click", () => mostrarInventario());
    abrirColecao.addEventListener("click", mostrarColecaoInventario);
    voltarInventario.addEventListener("click", () => mostrarInventario());
    document.querySelector("#fechar-inventario").addEventListener("click", () => { painelInventario.hidden = true; });

    // ============================================================
    // DESAFIOS — recompensas concedidas ao ganhar o jogo
    // ============================================================
    const CHAVE_DESAFIO_LANTERNA = "desafioLanternaUsada";
    const CHAVE_DESAFIO_VIDA_PERDIDA = "desafioVidaPerdida";
    const CHAVE_DESAFIO_CARTA_C = "desafioCartaCUsada";
    const CHAVE_PENDENTE_RECOMPENSAS = "desafiosVitoriaPendente";
    let temporizadorRecompensasVitoria = null;
    let temporizadorFimRecompensasVitoria = null;
    let resultadoPerfectPartidaPendente = null;
    let temporizadorPerfectPartida = null;
    let temporizadorFimPerfectPartida = null;

    function concederRecompensasDesafiosVitoria() {
        if (localStorage.getItem("vitoriaFinal") !== "true") return null;
        if (localStorage.getItem("recompensasVitoriaAplicadas") === "true") return null;
        sessionStorage.removeItem(CHAVE_PENDENTE_RECOMPENSAS);

        const semLanterna = localStorage.getItem(CHAVE_DESAFIO_LANTERNA) !== "true";
        const semDano = localStorage.getItem(CHAVE_DESAFIO_VIDA_PERDIDA) !== "true";
        const semCartaC = localStorage.getItem(CHAVE_DESAFIO_CARTA_C) !== "true";
        const resultado = {
            semLanterna,
            semDano,
            semCartaC,
            moedas: semLanterna ? 1 : 0,
            vidaBonus: semDano ? 1 : 0,
            niveis: semCartaC ? 2 : 0,
            vidasBonusTotal: vidasBonus
        };

        const vitoriasAnteriores = Math.max(0, Math.trunc(Number(localStorage.getItem("vitorias")) || 0));
        localStorage.setItem("vitorias", String(vitoriasAnteriores + 1));

        if (semLanterna) {
            moedas += 1;
            localStorage.setItem("moedas", moedas);
            atualizarNumeroComImpacto(valorMoedas, moedas, "moedas", valorMoedas.previousElementSibling);
            animarMudanca(valorMoedas, "contador-pulso");
            const total = Math.max(0, Math.trunc(Number(localStorage.getItem("desafioTotalMoedas")) || 0)) + 1;
            localStorage.setItem("desafioTotalMoedas", String(total));
        }

        if (semDano) {
            vidasBonus += 1;
            localStorage.setItem("vidasBonus", String(vidasBonus));
            sistemaVida.vidaBase = 3 + vidasExtrasCompradas;
            sistemaVida.vidaMaxima = sistemaVida.vidaBase + vidasBonus;
            sistemaVida.vidas = sistemaVida.vidaMaxima;
            atualizarVidas();
            resultado.vidasBonusTotal = vidasBonus;
            const total = Math.max(0, Math.trunc(Number(localStorage.getItem("desafioTotalPerfect")) || 0)) + 1;
            localStorage.setItem("desafioTotalPerfect", String(total));
        }

        if (semCartaC) {
            nivel += 2;
            localStorage.setItem("nivel", nivel);
            verificarRetornos();
            atualizarBarra();
            const total = Math.max(0, Math.trunc(Number(localStorage.getItem("desafioTotalNiveis")) || 0)) + 1;
            localStorage.setItem("desafioTotalNiveis", String(total));
        }

        // A jornada terminou: a próxima começa sem marcadores de uso.
        localStorage.removeItem(CHAVE_DESAFIO_LANTERNA);
        localStorage.removeItem(CHAVE_DESAFIO_VIDA_PERDIDA);
        localStorage.removeItem(CHAVE_DESAFIO_CARTA_C);
        localStorage.setItem("recompensasVitoriaAplicadas", "true");

        if (semLanterna || semDano || semCartaC) {
            try { sessionStorage.setItem(CHAVE_PENDENTE_RECOMPENSAS, JSON.stringify(resultado)); } catch (erro) {}
        }
        return resultado;
    }

    function mostrarTelaVitoriaFinal() {
        if (!finalVitoria) return;
        finalVitoria.style.display = "flex";
        clearTimeout(temporizadorRecompensasVitoria);
        clearTimeout(temporizadorPerfectPartida);
        clearTimeout(temporizadorFimPerfectPartida);
        resultadoPerfectPartidaPendente = null;
        temporizadorRecompensasVitoria = setTimeout(apresentarRecompensasVitoriaPendentes, 320);
    }

    function esconderRecompensasVitoria() {
        clearTimeout(temporizadorRecompensasVitoria);
        clearTimeout(temporizadorFimRecompensasVitoria);
        sessionStorage.removeItem(CHAVE_PENDENTE_RECOMPENSAS);
        const overlay = document.querySelector("#perfect-overlay");
        if (overlay) {
            overlay.hidden = true;
            overlay.classList.remove("perfect", "desafios", "saindo");
        }
        const painel = document.querySelector("#painel-vidas");
        if (painel) painel.classList.remove("destaque-perfect");
    }

    function animarVidaBonusSurgindo() {
        const painel = document.querySelector("#painel-vidas");
        if (!painel) return;
        const bonus = [...painel.querySelectorAll(".caveira-vida-bonus")];
        const ultima = bonus[bonus.length - 1];
        if (!ultima) return;
        ultima.classList.remove("vida-bonus-surgindo");
        void ultima.offsetWidth;
        ultima.classList.add("vida-bonus-surgindo");
        setTimeout(() => ultima.classList.remove("vida-bonus-surgindo"), 2500);
    }

    // Perfect por partida: completar o tabuleiro sem erros e sem perder vida concede +1 vida bônus.
    function concederPerfectPartida() {
        if (erros !== 0 || vidaPerdidaNaPartida) return null;
        vidasBonus += 1;
        localStorage.setItem("vidasBonus", String(vidasBonus));
        sistemaVida.vidaBase = 3 + vidasExtrasCompradas;
        sistemaVida.vidaMaxima = sistemaVida.vidaBase + vidasBonus;
        sistemaVida.vidas = sistemaVida.vidaMaxima;
        atualizarVidas();
        resultadoPerfectPartidaPendente = {
            semDano: true,
            semErros: true,
            vidaBonus: 1,
            vidasBonusTotal: vidasBonus,
            partida: true
        };
        return resultadoPerfectPartidaPendente;
    }

    function esconderPerfectPartida() {
        clearTimeout(temporizadorPerfectPartida);
        clearTimeout(temporizadorFimPerfectPartida);
        const overlay = document.querySelector("#perfect-overlay");
        if (overlay) {
            overlay.hidden = true;
            overlay.classList.remove("perfect", "desafios", "saindo");
        }
        const painel = document.querySelector("#painel-vidas");
        if (painel) painel.classList.remove("destaque-perfect");
    }

    function apresentarPerfectPartidaPendente() {
        const resultado = resultadoPerfectPartidaPendente;
        resultadoPerfectPartidaPendente = null;
        if (!resultado) return;
        const overlay = document.querySelector("#perfect-overlay");
        if (!overlay) return;
        const titulo = overlay.querySelector("#perfect-titulo");
        const subtitulo = overlay.querySelector("#perfect-subtitulo");
        const lista = overlay.querySelector("#perfect-recompensas");
        const painelVidas = document.querySelector("#painel-vidas");

        clearTimeout(temporizadorRecompensasVitoria);
        clearTimeout(temporizadorFimRecompensasVitoria);
        clearTimeout(temporizadorPerfectPartida);
        clearTimeout(temporizadorFimPerfectPartida);

        overlay.classList.remove("perfect", "desafios", "saindo");
        overlay.classList.add("perfect");
        titulo.textContent = "PERFECT";
        subtitulo.textContent = "Parabéns! Você completou a partida sem erros e sem perder nenhuma vida.";
        lista.replaceChildren();
        const item = document.createElement("li");
        item.textContent = "+1 vida bônus — Perfect! Vidas bônus acumuladas: " + (resultado.vidasBonusTotal ?? vidasBonus);
        lista.appendChild(item);

        overlay.hidden = false;
        if (painelVidas) painelVidas.classList.add("destaque-perfect");
        animarVidaBonusSurgindo();

        temporizadorPerfectPartida = setTimeout(() => {
            overlay.classList.add("saindo");
            temporizadorFimPerfectPartida = setTimeout(esconderPerfectPartida, 600);
        }, 4400);
    }

    function apresentarRecompensasVitoriaPendentes() {
        const overlay = document.querySelector("#perfect-overlay");
        if (!overlay) return;
        let resultado = null;
        try { resultado = JSON.parse(sessionStorage.getItem(CHAVE_PENDENTE_RECOMPENSAS) || "null"); } catch (erro) { resultado = null; }
        if (!resultado) return;
        sessionStorage.removeItem(CHAVE_PENDENTE_RECOMPENSAS);

        const titulo = overlay.querySelector("#perfect-titulo");
        const subtitulo = overlay.querySelector("#perfect-subtitulo");
        const lista = overlay.querySelector("#perfect-recompensas");
        const painelVidas = document.querySelector("#painel-vidas");
        const ehPerfect = resultado.semDano === true;

        overlay.classList.remove("perfect", "desafios", "saindo");
        overlay.classList.add(ehPerfect ? "perfect" : "desafios");
        titulo.textContent = ehPerfect ? "PERFECT" : "DESAFIOS CONCLUÍDOS";
        subtitulo.textContent = ehPerfect
            ? "Parabéns! Você venceu sem perder nenhuma vida."
            : "Você venceu e cumpriu desafios nesta jornada.";
        lista.replaceChildren();
        const adicionar = texto => {
            const item = document.createElement("li");
            item.textContent = texto;
            lista.appendChild(item);
        };
        if (resultado.semLanterna) adicionar("+1 moeda — sem usar a lanterna");
        if (resultado.semDano) adicionar("+1 vida bônus — Perfect! Vidas bônus acumuladas: " + (resultado.vidasBonusTotal ?? vidasBonus));
        if (resultado.semCartaC) adicionar("+2 níveis — sem usar o efeito da carta C");

        overlay.hidden = false;
        if (painelVidas) painelVidas.classList.add("destaque-perfect");
        if (ehPerfect) animarVidaBonusSurgindo();

        clearTimeout(temporizadorRecompensasVitoria);
        clearTimeout(temporizadorFimRecompensasVitoria);
        clearTimeout(temporizadorPerfectPartida);
        clearTimeout(temporizadorFimPerfectPartida);
        temporizadorRecompensasVitoria = setTimeout(() => {
            overlay.classList.add("saindo");
            temporizadorFimRecompensasVitoria = setTimeout(esconderRecompensasVitoria, 600);
        }, 4400);
    }

    function confirmarSubstituicao(alvo, novaCarta, dados) {
        const guardada = cartasComGuardar.has(alvo.id);
        sessionStorage.setItem("avisoSubstituicao", JSON.stringify({ carta: alvo.simbolo, guardada }));
        if (guardada) {
            bolsaCartas.push(alvo);
        } else {
            registrarSubstituicao(alvo.simbolo, alvo.quantidade);
        }
        localStorage.setItem(dados.armazenamento, alvo.simbolo);

        if (novaCarta === "fogueira") {
            simboloSacrificado = alvo;
            if (alvo.simbolo === dados.cartaVitoria) {
                localStorage.setItem("vitoriaFinal", "true");
                concederRecompensasDesafiosVitoria();
            } else {
                localStorage.removeItem("vitoriaFinal");
            }
        } else if (novaCarta === "armadura") {
            simboloSacrificadoArmadura = alvo.simbolo;
        }

        salvarSubstituicaoCarta(alvo.simbolo, novaCarta);
        gruposCampo.splice(gruposCampo.indexOf(alvo), 1, { id: `sub-${novaCarta}`, simbolo: novaCarta, quantidade: 2 });
        sincronizarSimbolos();
        salvarInventario();
        document.querySelector(dados.painel).style.display = "none";
        continuarAposMudancaCampo();
    }

    function renderizarOpcoesSubstituicao(novaCarta, dados) {
        const painel = document.querySelector(dados.painel);
        const lista = document.querySelector(dados.opcoes);
        if (!painel || !lista) return;
        if (novaCarta === "piramide") painel.querySelector("h2").textContent = "A Pirâmide despertou";
        if (novaCarta === "armadura") painel.querySelector("h2").textContent = "A Armadura despertou";

        painel.style.display = "block";
        lista.innerHTML = "";
        painel.querySelector(".previa-substituicao")?.remove();

        gruposCampo.forEach(grupo => {
            const simbolo = grupo.simbolo;

            const opcao = document.createElement("button");
            opcao.type = "button";
            opcao.dataset.simbolo = simbolo;

            const imagem = document.createElement("img");
            imagem.src = "imagens/" + simbolo + ".png";
            imagem.alt = simbolo;
            opcao.appendChild(imagem);

            opcao.addEventListener("click", () => {
                confirmarSubstituicao(grupo, novaCarta, dados);
            });
            lista.appendChild(opcao);
        });

        const previa = document.createElement("div");
        previa.className = "previa-substituicao";
        const legenda = document.createElement("p");
        legenda.textContent = "será colocada no lugar:";
        const imagemNova = document.createElement("img");
        imagemNova.src = "imagens/" + novaCarta + ".png";
        imagemNova.alt = nomeDaCarta(novaCarta);
        previa.append(legenda, imagemNova);
        painel.appendChild(previa);
    }

    function obterSubstituicaoPendente() {
        return Object.entries(efeitosCartas).find(([, dados]) =>
            dados.efeitos.includes("substituicao") && dados.desbloqueada &&
            !localStorage.getItem(dados.armazenamento));
    }
    function mostrarGuilhotina() {
        if (guilhotinaAberta) return;
        if (!gruposCampo.length) {
            localStorage.removeItem("guilhotinaPendente");
            concluirFluxoPartida();
            return;
        }
        guilhotinaAberta = true;
        let extincaoEscolhida = false;
        const dialogo = document.createElement("dialog");
        dialogo.style.cssText = "max-width: min(720px, 90vw); max-height: 80vh; overflow: auto; padding: 24px; background: #302419; color: #f1dfb7; border: 1px solid #94713b; border-radius: 8px; text-align: center;";
        const titulo = document.createElement("h2");
        titulo.textContent = "Guilhotina";
        const texto = document.createElement("p");
        texto.textContent = "Escolha outra carta do campo para extinguir.";
        const opcoes = document.createElement("div");
        opcoes.style.cssText = "display: flex; flex-wrap: wrap; justify-content: center; gap: 10px;";
        gruposCampo.forEach(grupo => {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.title = nomeDaCarta(grupo.simbolo);
            const imagem = document.createElement("img");
            imagem.src = "imagens/" + grupo.simbolo + ".png";
            imagem.alt = nomeDaCarta(grupo.simbolo);
            imagem.style.cssText = "width: 68px; height: 84px; object-fit: contain;";
            botao.appendChild(imagem);
            botao.addEventListener("click", () => {
                const indice = gruposCampo.findIndex(item => item.id === grupo.id);
                if (indice < 0) return;
                gruposCampo.splice(indice, 1);
                cartasComGuardar.delete(grupo.id);
                registrarSubstituicao(grupo.simbolo, grupo.quantidade);
                sessionStorage.setItem("avisoSubstituicao", JSON.stringify({ carta: grupo.simbolo, guardada: false }));
                localStorage.removeItem("guilhotinaPendente");
                sincronizarSimbolos();
                salvarInventario();
                extincaoEscolhida = true;
                dialogo.close();
            });
            opcoes.appendChild(botao);
        });
        const pular = document.createElement("button");
        pular.type = "button";
        pular.textContent = "Não extinguir outra carta";
        pular.addEventListener("click", () => dialogo.close());
        dialogo.append(titulo, texto, opcoes, pular);
        document.body.appendChild(dialogo);
        dialogo.addEventListener("close", () => {
            dialogo.remove();
            guilhotinaAberta = false;
            localStorage.removeItem("guilhotinaPendente");
            if (extincaoEscolhida) continuarAposMudancaCampo();
            else concluirFluxoPartida();
        }, { once: true });
        dialogo.showModal();
    }
    function continuarAposMudancaCampo() {
        processarExtincaoPendente();
        enfileirarAvisoSubstituicao();
        if (localStorage.getItem("vitoriaFinal") === "true") {
            mostrarTelaVitoriaFinal();
            return;
        }
        if (filaNotificacoes.length) {
            const notificacao = filaNotificacoes.shift();
            molduraNivel.src = "imagens/moldura-amaldicoado.png";
            cartaDesbloqueada.src = notificacao.imagem;
            if (notificacao.html) efeitoDesbloqueio.innerHTML = notificacao.texto;
            else efeitoDesbloqueio.textContent = notificacao.texto;
            notificacaoNivel.style.display = "flex";
        } else concluirFluxoPartida();
    }
    function concluirFluxoPartida() {
        if (localStorage.getItem("guilhotinaPendente") === "true") {
            mostrarGuilhotina();
            return;
        }
        const substituicao = obterSubstituicaoPendente();
        if (substituicao) renderizarOpcoesSubstituicao(...substituicao);
        else {
            sessionStorage.removeItem("mapaAposSubstituicao");
            abrirMapaExploracao();
        }
    }
    const fluxoPartida = { concluir: concluirFluxoPartida };
    const substituicaoPendente = obterSubstituicaoPendente();
    if (substituicaoPendente) renderizarOpcoesSubstituicao(...substituicaoPendente);
botaoReiniciar.addEventListener("click", () => {
    if (window.MenuSaves) window.MenuSaves.voltarAoMenu();
    else location.reload();
});

// ============================================================
// FOLHA DAS MEMÓRIAS — mapa de pontos ligados por tracejado
// ============================================================
const painelTeia = document.querySelector("#mapa-teia");
const desenhoTeia = document.querySelector("#desenho-teia");
const textoNivelTeia = document.querySelector("#nivel-teia");
const mensagemTeia = document.querySelector("#mensagem-teia");
const continuarTeia = document.querySelector("#continuar-teia");
const fecharDjavu = document.querySelector("#fechar-djavu");

const desenhosMemoriaTeia = {
    caveira: "M5 11a7 7 0 1 1 14 0c0 3-1 5-3 6v4H8v-4c-2-1-3-3-3-6ZM8 11a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm5 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM10 18v3m4-3v3",
    demonio: "M5 3l4 5m10-5-4 5M5 13c0-5 3-8 7-8s7 3 7 8-3 8-7 8-7-3-7-8ZM8 12l3 2m5-2-3 2m-4 3q3 3 6 0",
    bau: "M3 11V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2M3 11h18v9H3Zm0 3h7m4 0h7m-9-1h2v4h-4v-4Z",
    arvore: "M12 21v-8m0 4-4-3m4 1 4-3M6 15a4 4 0 0 1-1-8 5 5 0 0 1 9-3 4 4 0 0 1 5 4 4 4 0 0 1-1 7M7 21h10",
    santuario: "M3 9 12 3l9 6ZM5 10v8m5-8v8m4-8v8m5-8v8M3 19h18v2H3Z",
    chapeu: "M3 18q9-4 18 0v2q-9 3-18 0Zm4-2 4-9 4-4 2 4-2 2 3 7M8 13q4 2 8 0",
    livro: "M12 7v13M3 5q5-2 9 2 4-4 9-2v13q-5-2-9 2-4-4-9-2ZM6 9l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1",
    olho: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm10-3.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z",
    moeda: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM12 7v10m2.5-7.5c0-1.1-1.1-1.8-2.5-1.8s-2.5.7-2.5 1.8 1 1.5 2.5 1.9 2.5.8 2.5 2-1.1 1.9-2.5 1.9-2.5-.8-2.5-1.9",
    espada: "M19 3 21 5 10 16l-2-2L19 3ZM7 13l4 4-2 2-4-4 2-2ZM3 21l3-3 2 2-3 3-2-2Z",
    cristalBruxa: "M8 2h8l6 8-10 13L2 10Z M2 10h20 M8 2l2 8 2 13 2-13 2-8",
    chama: "M12 2c2 5-1 6 2 9 1-2 3-3 3-5 6 7 5 15-5 16C3 21 2 14 7 9c0 4 3 5 3 5-1-5 1-8 2-12Z"
};
// Função aparte: associa símbolo/carta do mapa a um asset2 clicável e ao texto gravado nele.
// Para conectar novos assets no futuro, basta adicionar uma entrada neste mapa.
const ASSETS2_POR_SIMBOLO = {
    luxuria: {
        id: "asset2-luxuria",
        imagem: "imagens/assets2 (2).png",
        nome: "Rocha antiga",
        largura: 150,
        altura: 100,
        mensagem: "Há uma gravura escrita na rocha: A felicidade esta em se entregar ao extinto primitivo, todos nós somos um, e o objetivo da carne é retornar ao um, a fusão de carnes cria o amor e só o amor poderá salvar o mundo, conforte-se."
    },
    sabedoria: {
        id: "asset2-sabedoria",
        imagem: "imagens/assets2 (7).png",
        nome: "Conhecimento antigo",
        largura: 62,
        altura: 61,
        mensagem: "Aqui jás todo conhecimento da humanidade,só o conhecimento liberta o homem ,aquele que se mostrar capaz de compreender a magntude será abençoado",
        posMensagem: {
            titulo: "Livro antigo",
            imagem: "imagens/assets2 (7).png",
            texto: "Você achou um livro antigo, foi para seu inventário.",
            item: "livroAntigo",
            sumir: true,
            umaVez: true
        }
    },
    natureza: {
        id: "asset2-natureza",
        imagem: "imagens/assets2 (4).png",
        nome: "Árvore antiga",
        largura: 118,
        altura: 142,
        mensagem: "escrito no pé da arvrore: a humanidade é incapaz de alcançar a inteligencia infinita,para isso existe a natureza, ela lhe dará o insight",
        posMensagem: {
            titulo: "Pequeno cogumelo",
            imagem: "imagens/assets2 (6).png",
            texto: "vc achou um pequeno cogumelo no chão que foi para o seu inventario",
            item: "cogumelo",
            trocarImagem: "imagens/assets2 (5)-recorte.png",
            umaVez: true
        }
    },
    riqueza: {
        id: "asset2-riqueza",
        imagem: "imagens/assets2 (1)-recorte.png",
        nome: "Baú antigo",
        largura: 62,
        altura: 57,
        mensagem: "há quem diga que a moeda é apenas um objeto sem valor, mas não há como fugir das regras do jogo, a elite deste mundo escolheu  esse pedaço  redondo de metal como a coisa mais valiosa e quem tiver abundancia terá prosperidade",
        posMensagem: {
            titulo: "Moedas",
            imagem: "imagens/moeda-recorte.png",
            texto: "voce ganhou 2 moedas",
            moedas: 2,
            umaVez: true
        }
    },
    morte: {
        id: "asset2-morte",
        imagem: "imagens/assets2 (3).png",
        nome: "Lápide",
        largura: 112,
        altura: 118,
        mensagem: "há uma gravura escrita na lapide: \"tudo é temporario, o deus do tempo nos levará desse sofrimento, nao há porque lutar  se o mundo material é um inferno\""
    },
    guerra: {
        id: "asset2-guerra",
        imagem: "imagens/espada-antiga-fincada.svg",
        nome: "Espada antiga",
        largura: 86,
        altura: 129,
        mensagem: "o paraíso está aqui,gloria dentro de sua cabeça,torne-se absoluto, sobreviva e mostre do q é capaz",
        posMensagem: {
            titulo: "Antiga espada",
            imagem: "imagens/espada-antiga.svg",
            texto: "vc adquiriu uma antiga espada, voce pode vende-la em troca de 5 moedas",
            item: "espadaAntiga",
            umaVez: true
        }
    },
    bruxa: {
        id: "asset2-bruxa",
        imagem: "imagens/assets-casa-bruxa.svg",
        nome: "Casa da bruxa",
        largura: 74,
        altura: 74,
        clicavel: false
    }
};


const memoriasDasCartas = {
    cristalBruxa: { nome: "Cristal da Bruxa", icone: "cristalBruxa" },
    piramide: { nome: "Pirâmide", icone: "bau" },
    morte: { nome: "Morte", icone: "caveira" },
    gato: { nome: "Gato", icone: "chapeu" },
    infantaria: { nome: "Infantaria", icone: "caveira" },
    luxuria: { nome: "Luxúria", icone: "demonio" },
    riqueza: { nome: "Riqueza", icone: "moeda" },
    natureza: { nome: "Natureza", icone: "arvore" },
    gnomo: { nome: "Gnomo", icone: "arvore" },
    guerra: { nome: "Guerra", icone: "espada" },
    armadura: { nome: "Armadura", icone: "santuario" },
    bruxa: { nome: "Bruxa", icone: "chapeu" },
    sabedoria: { nome: "Sabedoria", icone: "olho" },
    fogueira: { nome: "Fogueira", icone: "chama" }
};
const dicasTeia = [
    "Após errar, você pode escolher ativar a CARTA C e ter mais uma chance de acertar um par com uma das duas cartas que foram viradas.",
    "Usar a lanterna lhe permite olhar as cartas mais uma vez, mas você não ganhará moeda neste turno.",
    "Ao extinguir uma carta, ela te dará recompensas ou maldições. Escolha com sabedoria qual irá substituir.",
    "Você poderá recuperar a carta que substituiu ao ir para o símbolo marcado no mapa. Ela irá diretamente para o seu inventário.",
    "Junte moedas para comprar melhorias na loja, como vida extra ou uma melhoria no uso da lanterna.",
    "Algumas cartas também formam pares com outras cartas de mesma cor.",
    "O discernimento adquirido ao acertar um par é usado para caminhar sobre suas memórias pelo mapa.",
    "Ao atingir o combo x5, você ganha +1 moeda na rodada, exceto se tiver usado a lâmpada."
];

const posicoesDicas = [
    { x: 250, y: 600 }, { x: 440, y: 515 }, { x: 330, y: 415 }, { x: 540, y: 325 },
    { x: 410, y: 225 }, { x: 625, y: 155 }, { x: 500, y: 90 }, { x: 710, y: 85 }
];
const cartasNivelMapa = [
    { carta: "bruxa", nivel: 20, id: "carta-bruxa" },
    { carta: "gato", nivel: 50, id: "carta-gato" }
];
const CAVALEIRO_MAPA = {
    id: "cavaleiro",
    nivel: 40,
    imagem: "imagens/assets-cavaleiro.svg",
    nome: "Cavaleiro",
    mensagem: "minha armadura feita de aluminio me protege das ondas cerebrais da elite"
};
const FLORESTA_GNOMO_MAPA = {
    id: "floresta-gnomo",
    nivel: 60,
    imagem: "imagens/assets2 (4).png",
    nome: "Floresta do Gnomo",
    largura: 141,
    altura: 170,
    mensagem: "eu sou o gnomo que vive nesta floresta antiga, onde a natureza guarda seus segredos."
};
const UNIVERSIDADE_MAPA = {
    id: "universidade-antiga",
    nivel: 70,
    imagem: "imagens/cenario (2).png",
    nome: "Universidade antiga",
    largura: 168,
    altura: 183,
    mensagem: "essa é uma antiga universidade,criada com o principio da evolução humana através do conhecimento",
    livro: {
        titulo: "Livro antigo",
        imagem: "imagens/assets2 (7).png",
        texto: "vc adquiriu um livro antigo",
        item: "livroAntigo"
    }
};
const DESLOCAMENTO_UNIVERSIDADE_MAPA = { x: 2580, y: -330 };
const desenhosCartasMapa = {
    bruxa: "M3 18q9-4 18 0v2q-9 3-18 0Zm4-2 4-9 4-4 2 4-2 2 3 7M8 13q4 2 8 0",
    gato: "M5 10V3l5 4a9 9 0 0 1 4 0l5-4v7c0 6-3 10-7 10s-7-4-7-10Zm3 3h2m4 0h2m-6 3q2 2 4 0M3 13l4 1m10-1 4 1"
};

function elementoSvgTeia(nome, atributos) {
    const elemento = document.createElementNS("http://www.w3.org/2000/svg", nome);
    Object.entries(atributos).forEach(([chave, valor]) => elemento.setAttribute(chave, valor));
    return elemento;
}
function chaveLigacaoMapa(a, b) { return [a, b].sort().join("|"); }
function posicaoLivreMapa(nos) {
    let melhor = { x: 450, y: 390 }, melhorDistancia = -1;
    for (let x = 90; x <= 830; x += 50) {
        for (let y = 90; y <= 680; y += 45) {
            const distancia = Math.min(...nos.map(no => Math.hypot(no.x - x, no.y - y)));
            if (distancia > melhorDistancia) {
                melhorDistancia = distancia;
                melhor = { x, y };
            }
        }
    }
    return { x: melhor.x + Math.round((Math.random() - 0.5) * 10), y: melhor.y + Math.round((Math.random() - 0.5) * 10) };
}
function posicaoProximaMapa(nos, origem) {
    // Sempre nasce ao redor do ponto atual (origem), nunca longe dele.
    // No mapa base mantém os limites antigos; em pontos distantes (floresta/universidade) expande ao redor da origem.
    const origemNoMapaBase = origem.x >= 70 && origem.x <= 830 && origem.y >= 75 && origem.y <= 700;
    const minX = origemNoMapaBase ? 70 : origem.x - 420;
    const maxX = origemNoMapaBase ? 830 : origem.x + 420;
    const minY = origemNoMapaBase ? 75 : origem.y - 420;
    const maxY = origemNoMapaBase ? 700 : origem.y + 420;
    let melhorGlobal = null, melhorPontuacao = -Infinity;
    for (const raio of [95, 125, 155, 185, 220, 260, 305, 350, 400]) {
        let melhor = null, melhorDistancia = -1;
        for (let i = 0; i < 20; i++) {
            const angulo = (i / 20) * Math.PI * 2 + (raio % 60 ? Math.PI / 20 : 0);
            const x = Math.round(origem.x + Math.cos(angulo) * raio);
            const y = Math.round(origem.y + Math.sin(angulo) * raio);
            if (x < minX || x > maxX || y < minY || y > maxY) continue;
            const distancia = Math.min(...nos.map(no => Math.hypot(no.x - x, no.y - y)));
            if (distancia > melhorDistancia) { melhorDistancia = distancia; melhor = { x, y }; }
            const pontuacao = distancia - raio * 0.22;
            if (pontuacao > melhorPontuacao) { melhorPontuacao = pontuacao; melhorGlobal = { x, y }; }
        }
        if (melhor && melhorDistancia >= 68) return melhor;
        if (melhor && raio >= 220 && melhorDistancia >= 48) return melhor;
    }
    return melhorGlobal || { x: origem.x, y: origem.y };
}

let mapaTeia = null;
let modoDjavu = false;
let djavuConcluido = false;
let animandoCaminho = false;

const BASE_MAPA = { x: 0, y: 0, w: 900, h: 780 };
const ZOOM_INICIAL_MAPA = 1.9;
let visaoMapa = { ...BASE_MAPA };
let animacaoFocoMapa = 0;
let arrasteMapa = null;
let cliqueBloqueadoMapa = false;
let tourMapaToken = 0;
let simbolosNovosMapa = [];

function aplicarVisaoMapa() {
    desenhoTeia.setAttribute("viewBox", visaoMapa.x + " " + visaoMapa.y + " " + visaoMapa.w + " " + visaoMapa.h);
}
function raioVisualNoMapa(no) {
    if (!no) return 0;
    if (no.tipo === "floresta") return Math.max(FLORESTA_GNOMO_MAPA.largura, FLORESTA_GNOMO_MAPA.altura) / 2;
    if (no.tipo === "universidade") return Math.max(UNIVERSIDADE_MAPA.largura, UNIVERSIDADE_MAPA.altura) / 2;
    return 80;
}
function limitesMapa() {
    let minX = BASE_MAPA.x, minY = BASE_MAPA.y, maxX = BASE_MAPA.x + BASE_MAPA.w, maxY = BASE_MAPA.y + BASE_MAPA.h;
    if (mapaTeia && Array.isArray(mapaTeia.nos)) {
        mapaTeia.nos.forEach(no => {
            const x = Number(no?.x), y = Number(no?.y);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            if (x >= BASE_MAPA.x && x <= BASE_MAPA.x + BASE_MAPA.w && y >= BASE_MAPA.y && y <= BASE_MAPA.y + BASE_MAPA.h) return;
            const raio = raioVisualNoMapa(no);
            minX = Math.min(minX, x - raio);
            minY = Math.min(minY, y - raio);
            maxX = Math.max(maxX, x + raio);
            maxY = Math.max(maxY, y + raio);
        });
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
function larguraMaximaVisaoMapa() {
    const lim = limitesMapa();
    return Math.max(BASE_MAPA.w * 1.15, lim.w + 180);
}
function limitarVisaoMapa(v) {
    const margem = 90;
    const lim = limitesMapa();
    const minX = lim.x - margem, maxX = lim.x + lim.w + margem - v.w;
    v.x = minX > maxX ? (lim.x + lim.w - v.w) / 2 : Math.max(minX, Math.min(maxX, v.x));
    const minY = lim.y - margem, maxY = lim.y + lim.h + margem - v.h;
    v.y = minY > maxY ? (lim.y + lim.h - v.h) / 2 : Math.max(minY, Math.min(maxY, v.y));
    return v;
}
function areaFocoMapa(no, zoom) {
    const w = Math.max(BASE_MAPA.w / 3.6, Math.min(BASE_MAPA.w * 1.15, BASE_MAPA.w / zoom));
    const h = w * BASE_MAPA.h / BASE_MAPA.w;
    return limitarVisaoMapa({ x: no.x - w / 2, y: no.y - h / 2, w, h });
}
function animarFocoDestino(no, zoom, duracao, token) {
    return new Promise(resolve => {
        if (!no || token !== tourMapaToken) { resolve(false); return; }
        cancelAnimationFrame(animacaoFocoMapa);
        const destino = areaFocoMapa(no, zoom);
        if (!duracao || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            visaoMapa = destino;
            aplicarVisaoMapa();
            resolve(true);
            return;
        }
        const origem = { ...visaoMapa };
        const inicio = performance.now();
        const passo = agora => {
            if (token !== tourMapaToken) { resolve(false); return; }
            const t = Math.min(1, (agora - inicio) / duracao);
            const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            visaoMapa = {
                x: origem.x + (destino.x - origem.x) * e,
                y: origem.y + (destino.y - origem.y) * e,
                w: origem.w + (destino.w - origem.w) * e,
                h: origem.h + (destino.h - origem.h) * e
            };
            aplicarVisaoMapa();
            if (t < 1) animacaoFocoMapa = requestAnimationFrame(passo);
            else resolve(true);
        };
        animacaoFocoMapa = requestAnimationFrame(passo);
    });
}
function focarMapa(no, suave = false) {
    if (!no) return;
    const token = ++tourMapaToken;
    animarFocoDestino(no, ZOOM_INICIAL_MAPA, suave ? 460 : 0, token);
}
function esperarMapa(ms, token) {
    return new Promise(resolve => setTimeout(() => resolve(token === tourMapaToken), ms));
}
function revelarSimbolosPendentes() {
    desenhoTeia.querySelectorAll(".no-pendente").forEach(grupo => {
        grupo.classList.remove("no-pendente");
        grupo.classList.add("no-surgindo");
        setTimeout(() => grupo.classList.remove("no-surgindo"), 900);
    });
}
function cancelarTourMapa() {
    tourMapaToken++;
    cancelAnimationFrame(animacaoFocoMapa);
    revelarSimbolosPendentes();
    simbolosNovosMapa = [];
}
function animarSurgimentoSimbolo(no) {
    desenhoTeia.querySelectorAll('[data-no-id="' + no.id + '"]').forEach(grupo => {
        grupo.classList.remove("no-pendente");
        grupo.classList.add("no-surgindo");
        setTimeout(() => grupo.classList.remove("no-surgindo"), 950);
    });
    const anel = elementoSvgTeia("circle", {
        cx: no.x, cy: no.y, r: 6, class: "anel-surgimento", "pointer-events": "none"
    });
    const crescer = elementoSvgTeia("animate", { attributeName: "r", from: "6", to: "36", dur: "0.9s", fill: "freeze" });
    const sumir = elementoSvgTeia("animate", { attributeName: "opacity", from: "0.95", to: "0", dur: "0.9s", fill: "freeze" });
    anel.append(crescer, sumir);
    desenhoTeia.appendChild(anel);
    setTimeout(() => anel.remove(), 1000);
    try { crescer.beginElement(); sumir.beginElement(); } catch (erro) {}
}
function pontoSvgMapa(evento) {
    const ponto = desenhoTeia.createSVGPoint();
    ponto.x = evento.clientX;
    ponto.y = evento.clientY;
    const matriz = desenhoTeia.getScreenCTM();
    return matriz ? ponto.matrixTransform(matriz.inverse()) : { x: visaoMapa.x + visaoMapa.w / 2, y: visaoMapa.y + visaoMapa.h / 2 };
}
desenhoTeia.addEventListener("wheel", evento => {
    if (painelTeia.hidden) return;
    evento.preventDefault();
    cancelarTourMapa();
    const delta = evento.deltaMode === 1 ? evento.deltaY * 16 : evento.deltaMode === 2 ? evento.deltaY * 400 : evento.deltaY;
    const fator = Math.exp(-delta * 0.0016);
    const novoW = Math.max(BASE_MAPA.w / 3.6, Math.min(larguraMaximaVisaoMapa(), visaoMapa.w * fator));
    const razao = novoW / visaoMapa.w;
    const ponto = pontoSvgMapa(evento);
    visaoMapa = limitarVisaoMapa({
        x: ponto.x - (ponto.x - visaoMapa.x) * razao,
        y: ponto.y - (ponto.y - visaoMapa.y) * razao,
        w: novoW,
        h: visaoMapa.h * razao
    });
    aplicarVisaoMapa();
}, { passive: false });
desenhoTeia.addEventListener("pointerdown", evento => {
    if (evento.button !== 0 || painelTeia.hidden) return;
    cancelarTourMapa();
    arrasteMapa = {
        id: evento.pointerId,
        clienteX: evento.clientX, clienteY: evento.clientY,
        origemX: visaoMapa.x, origemY: visaoMapa.y,
        movido: false
    };
});
window.addEventListener("pointermove", evento => {
    if (!arrasteMapa || evento.pointerId !== arrasteMapa.id) return;
    const dx = evento.clientX - arrasteMapa.clienteX;
    const dy = evento.clientY - arrasteMapa.clienteY;
    if (!arrasteMapa.movido && Math.hypot(dx, dy) < 5) return;
    arrasteMapa.movido = true;
    const matriz = desenhoTeia.getScreenCTM();
    const escalaX = matriz ? matriz.a : 1;
    const escalaY = matriz ? matriz.d : 1;
    visaoMapa = limitarVisaoMapa({ ...visaoMapa, x: arrasteMapa.origemX - dx / escalaX, y: arrasteMapa.origemY - dy / escalaY });
    aplicarVisaoMapa();
    desenhoTeia.classList.add("arrastando-teia");
});
function encerrarArrasteMapa(evento) {
    if (!arrasteMapa || evento.pointerId !== arrasteMapa.id) return;
    if (arrasteMapa.movido) {
        cliqueBloqueadoMapa = true;
        setTimeout(() => { cliqueBloqueadoMapa = false; }, 30);
    }
    arrasteMapa = null;
    desenhoTeia.classList.remove("arrastando-teia");
}
window.addEventListener("pointerup", encerrarArrasteMapa);
window.addEventListener("pointercancel", encerrarArrasteMapa);
desenhoTeia.addEventListener("click", evento => {
    if (cliqueBloqueadoMapa) {
        evento.stopPropagation();
        evento.preventDefault();
    }
}, true);

// ============================================================
// ANJO — save entre runs em slots (quadradinhos)
// ============================================================
const CHAVE_SLOTS_ANJO = "anjoSlotsSave";
const CHAVE_AVISO_ANJO = "anjoEntregaAviso";
const MENSAGEM_SALVO_ANJO = "esse item será salvo, quando suas vidas acabarem ele estará em seu inventario";
const ITENS_ANJO = {
    livroAntigo: { chave: "quantidadeLivroAntigo", nome: "Livro antigo", imagem: "imagens/assets2 (7).png" },
    cogumelo: { chave: "quantidadeCogumelo", nome: "Pequeno cogumelo", imagem: "imagens/assets2 (6).png" },
    espadaAntiga: { chave: "quantidadeEspadaAntiga", nome: "Antiga espada", imagem: "imagens/espada-antiga.svg" },
    chapeuAluminio: { chave: "quantidadeChapeuAluminio", nome: "Chapéu de alumínio", imagem: "imagens/chapeu-de-aluminio.svg" },
    djavu: { chave: "quantidadeDjavu", nome: "Djavu", icone: "djavu" },
    guilhotina: { chave: "quantidadeGuilhotina", nome: "Guilhotina", icone: "guilhotina" },
    cafe: { chave: "quantidadeCafe", nome: "Café", icone: "cafe" }
};
const painelAnjo = document.querySelector("#painel-anjo");
const listaSlotsAnjo = document.querySelector("#anjo-slots");
const listaItensAnjo = document.querySelector("#anjo-itens");
const infoSlotsAnjo = document.querySelector("#anjo-slots-info");
const mensagemAnjo = document.querySelector("#anjo-mensagem");
const botaoFecharAnjo = document.querySelector("#fechar-anjo");

function lerSlotsAnjo() {
    try {
        const lista = JSON.parse(localStorage.getItem(CHAVE_SLOTS_ANJO) || "[]");
        return Array.isArray(lista) ? lista.filter(slot => slot && typeof slot === "object" && slot.tipo) : [];
    } catch (erro) { return []; }
}
function salvarSlotsAnjo(slots) {
    if (Array.isArray(slots) && slots.length) localStorage.setItem(CHAVE_SLOTS_ANJO, JSON.stringify(slots));
    else localStorage.removeItem(CHAVE_SLOTS_ANJO);
}
function totalSlotsAnjo() {
    // 1 slot no nível 0; ganha +1 slot a cada 100 níveis.
    return 1 + Math.floor(Math.max(0, Math.floor(Number(nivel) || 0)) / 100);
}
function obterQuantidadeItemAnjo(item) {
    if (item === "livroAntigo") return quantidadeLivroAntigo;
    if (item === "cogumelo") return quantidadeCogumelo;
    if (item === "espadaAntiga") return quantidadeEspadaAntiga;
    if (item === "chapeuAluminio") return quantidadeChapeuAluminio;
    if (item === "djavu") return quantidadeDjavu;
    if (item === "guilhotina") return quantidadeGuilhotina;
    if (item === "cafe") return quantidadeCafe;
    return 0;
}
function definirQuantidadeItemAnjo(item, valor) {
    const def = ITENS_ANJO[item];
    if (!def) return;
    const novo = Math.max(0, Math.trunc(Number(valor) || 0));
    if (item === "livroAntigo") quantidadeLivroAntigo = novo;
    else if (item === "cogumelo") quantidadeCogumelo = novo;
    else if (item === "espadaAntiga") quantidadeEspadaAntiga = novo;
    else if (item === "chapeuAluminio") quantidadeChapeuAluminio = novo;
    else if (item === "djavu") quantidadeDjavu = novo;
    else if (item === "guilhotina") quantidadeGuilhotina = novo;
    else if (item === "cafe") quantidadeCafe = novo;
    localStorage.setItem(def.chave, novo);
}
function descreverSlotAnjo(slot) {
    if (!slot) return "";
    const quantidade = Math.max(0, Math.trunc(Number(slot.quantidade) || 0));
    const sufixo = quantidade > 1 ? " ×" + quantidade : "";
    if (slot.tipo === "moedas") return quantidade + (quantidade === 1 ? " moeda" : " moedas");
    if (slot.tipo === "item") return (ITENS_ANJO[slot.item]?.nome || "Item") + sufixo;
    if (slot.tipo === "carta") return nomeDaCarta(slot.simbolo) + sufixo;
    if (slot.tipo === "cristal") {
        const receita = receitasCristais.find(r => r.cor === slot.cor);
        return "Cristal " + (receita ? receita.nome.toLowerCase() : String(slot.cor || "")) + sufixo;
    }
    if (slot.tipo === "cristalBruxa") return "Cristal da Bruxa" + sufixo;
    return "Item";
}
function criarIconeItemAnjo(tipo) {
    const svg = elementoSvgTeia("svg", { viewBox: "0 0 32 32", class: "icone-anjo", "aria-hidden": "true" });
    if (tipo === "djavu") {
        svg.appendChild(elementoSvgTeia("circle", { cx: 16, cy: 16, r: 12 }));
        svg.appendChild(elementoSvgTeia("path", { d: "M16 7v9l6 4M16 4v3m0 18v3M4 16h3m18 0h3" }));
    } else if (tipo === "guilhotina") {
        svg.appendChild(elementoSvgTeia("path", { d: "M6 4h20v3H6ZM15 7h2v13h-2ZM8 20h16v3H8ZM6 27h20v2H6ZM11 10h10l-2 8h-6Z" }));
    } else if (tipo === "cafe") {
        svg.appendChild(elementoSvgTeia("path", { d: "M5 12h18v6a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7Zm18 2h3a3 3 0 0 1 0 6h-4M3 28h23M10 9c-3-3 3-4 0-7m7 7c-3-3 3-4 0-7" }));
    }
    return svg;
}
function criarIconeAnjoSlot(slot) {
    if (slot.tipo === "moedas") {
        const imagem = document.createElement("img");
        imagem.src = "imagens/moeda-recorte.png";
        imagem.alt = "Moedas";
        return imagem;
    }
    if (slot.tipo === "item") {
        const def = ITENS_ANJO[slot.item];
        if (def?.imagem) {
            const imagem = document.createElement("img");
            imagem.src = def.imagem;
            imagem.alt = def.nome;
            return imagem;
        }
        return criarIconeItemAnjo(def?.icone);
    }
    if (slot.tipo === "carta") {
        const imagem = document.createElement("img");
        imagem.src = "imagens/" + slot.simbolo + ".png";
        imagem.alt = nomeDaCarta(slot.simbolo);
        return imagem;
    }
    if (slot.tipo === "cristal") {
        const receita = receitasCristais.find(r => r.cor === slot.cor);
        return criarIconeCristal(receita || { hex: "#db89ff" });
    }
    if (slot.tipo === "cristalBruxa") return criarIconeCristal({ hex: "#db89ff" });
    return document.createElement("span");
}
function mostrarMensagemAnjo(texto) {
    if (mensagemAnjo) mensagemAnjo.textContent = texto || "";
}
function fecharPainelAnjo() {
    if (painelAnjo) painelAnjo.hidden = true;
}
async function abrirAnjoMapa() {
    if (!await confirmarCafe("Rezar ? SIM/NÃO")) return;
    abrirPainelAnjo();
}
function abrirPainelAnjo() {
    if (!painelAnjo) return;
    painelAnjo.hidden = false;
    mostrarMensagemAnjo("");
    renderizarPainelAnjo();
}
function mensagemRetiradaSlotAnjo(slot) {
    if (!slot) return "";
    if (slot.tipo === "carta") return "Carta retirada do slot. Ela continua na sua run.";
    if (slot.tipo === "moedas") return "Moedas retiradas do slot. Elas continuam com você.";
    if (slot.tipo === "cristal" || slot.tipo === "cristalBruxa") return "Cristal retirado do slot. Ele continua no seu inventário.";
    return "Item retirado do slot. Ele continua no seu inventário.";
}
function retirarSlotAnjo(indice) {
    const slots = lerSlotsAnjo();
    const slot = slots[indice];
    if (!slot) return;
    // Salvar no slot do Anjo nunca retira nada da run; retirar do slot só libera o espaço.
    const quantidade = Math.max(0, Math.trunc(Number(slot.quantidade) || 0));
    const valido = quantidade > 0 && (
        (slot.tipo === "carta" && !!slot.simbolo) ||
        (slot.tipo === "item" && !!ITENS_ANJO[slot.item]) ||
        slot.tipo === "moedas" ||
        slot.tipo === "cristalBruxa" ||
        (slot.tipo === "cristal" && receitasCristais.some(r => r.cor === slot.cor))
    );
    if (!valido) return;
    slots.splice(indice, 1);
    salvarSlotsAnjo(slots);
    renderizarPainelAnjo();
    mostrarMensagemAnjo(mensagemRetiradaSlotAnjo(slot));
}
function renderizarPainelAnjo() {
    if (!painelAnjo || !listaSlotsAnjo || !listaItensAnjo) return;
    const slots = lerSlotsAnjo();
    const capacidade = Math.max(totalSlotsAnjo(), slots.length);
    if (infoSlotsAnjo) {
        infoSlotsAnjo.textContent = "Slots: " + slots.length + "/" + capacidade + " · você ganha +1 slot a cada 100 níveis.";
    }
    listaSlotsAnjo.replaceChildren();
    for (let i = 0; i < capacidade; i++) {
        const slot = slots[i] || null;
        const botao = document.createElement("button");
        botao.type = "button";
        botao.dataset.slot = String(i);
        if (!slot) {
            botao.className = "anjo-slot vazio";
            botao.disabled = true;
            botao.textContent = "Slot vazio";
        } else {
            botao.className = "anjo-slot preenchido";
            const descricao = descreverSlotAnjo(slot);
            botao.title = "Clique para retirar " + descricao + " do slot";
            botao.appendChild(criarIconeAnjoSlot(slot));
            const nome = document.createElement("span");
            nome.className = "anjo-slot-nome";
            nome.textContent = descricao;
            botao.appendChild(nome);
            botao.addEventListener("click", () => retirarSlotAnjo(i));
        }
        listaSlotsAnjo.appendChild(botao);
    }
    listaItensAnjo.replaceChildren();
    const adicionarEntrada = (dados, aoClicar) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "anjo-item" + (dados.bloqueado ? " anjo-item-bloqueado" : "");
        botao.dataset.anjoItem = dados.chave || "";
        botao.appendChild(dados.icone);
        const legenda = document.createElement("span");
        legenda.textContent = dados.rotulo;
        botao.appendChild(legenda);
        if (dados.bloqueado) {
            botao.disabled = true;
            botao.title = dados.dica || "Este item não pode ser salvo.";
        } else if (aoClicar) {
            botao.addEventListener("click", aoClicar);
        }
        listaItensAnjo.appendChild(botao);
    };
    // Salvar no slot apenas guarda uma cópia para a próxima run: NADA é removido do
    // inventário/run (moedas, itens, cristais e cartas continuam iguais). O que já está
    // guardado em um slot fica marcado e bloqueado até ser retirado do slot.
    const salvarNoSlot = (slot) => {
        const atuais = lerSlotsAnjo();
        if (atuais.length >= capacidade) {
            mostrarMensagemAnjo("Todos os slots do anjo estão ocupados.");
            return;
        }
        atuais.push(slot);
        salvarSlotsAnjo(atuais);
        renderizarPainelAnjo();
        mostrarMensagemAnjo(MENSAGEM_SALVO_ANJO);
    };
    const cartasSalvas = new Set(slots.filter(s => s.tipo === "carta").map(s => s.simbolo));
    const itensSalvos = new Set(slots.filter(s => s.tipo === "item").map(s => s.item));
    const moedasSalvas = slots.some(s => s.tipo === "moedas");
    const cristalBruxaSalvo = slots.some(s => s.tipo === "cristalBruxa");
    const cristaisSalvos = new Set(slots.filter(s => s.tipo === "cristal").map(s => s.cor));

    // Moedas adquiridas
    const moedasAtuais = Math.max(0, Math.trunc(moedas));
    if (moedasAtuais > 0) {
        const icone = document.createElement("img");
        icone.src = "imagens/moeda-recorte.png";
        icone.alt = "Moedas";
        adicionarEntrada({
            chave: "moedas",
            rotulo: "Moedas ×" + moedasAtuais + (moedasSalvas ? " (já salvas no slot)" : ""),
            icone,
            bloqueado: moedasSalvas,
            dica: "Estas moedas já estão guardadas em um slot do Anjo."
        }, () => {
            const quantidade = Math.max(0, Math.trunc(moedas));
            if (quantidade <= 0) return;
            salvarNoSlot({ tipo: "moedas", quantidade });
        });
    }

    // Itens do inventário
    Object.entries(ITENS_ANJO).forEach(([item, def]) => {
        const quantidade = obterQuantidadeItemAnjo(item);
        if (quantidade <= 0) return;
        let icone;
        if (def.imagem) {
            icone = document.createElement("img");
            icone.src = def.imagem;
            icone.alt = def.nome;
        } else {
            icone = criarIconeItemAnjo(def.icone);
        }
        const jaSalvo = itensSalvos.has(item);
        adicionarEntrada({
            chave: "item-" + item,
            rotulo: def.nome + " ×" + quantidade + (jaSalvo ? " (já salvo no slot)" : ""),
            icone,
            bloqueado: jaSalvo,
            dica: "Este item já está guardado em um slot do Anjo."
        }, () => {
            const quantidadeAtual = obterQuantidadeItemAnjo(item);
            if (quantidadeAtual <= 0) return;
            salvarNoSlot({ tipo: "item", item, quantidade: quantidadeAtual });
        });
    });

    // Cristais achados pelo jogo
    if (quantidadeCristalBruxa > 0) {
        const quantidade = quantidadeCristalBruxa;
        adicionarEntrada({
            chave: "cristal-bruxa",
            rotulo: "Cristal da Bruxa ×" + quantidade + (cristalBruxaSalvo ? " (já salvo no slot)" : ""),
            icone: criarIconeCristal({ hex: "#db89ff" }),
            bloqueado: cristalBruxaSalvo,
            dica: "Este cristal já está guardado em um slot do Anjo."
        }, () => {
            const quantidadeAtual = Math.max(0, Math.trunc(quantidadeCristalBruxa));
            if (quantidadeAtual <= 0) return;
            salvarNoSlot({ tipo: "cristalBruxa", quantidade: quantidadeAtual });
        });
    }
    receitasCristais.forEach(receita => {
        const quantidade = Math.max(0, Math.trunc(cristaisBolsa[receita.cor] || 0));
        if (quantidade <= 0) return;
        const jaSalvo = cristaisSalvos.has(receita.cor);
        adicionarEntrada({
            chave: "cristal-" + receita.cor,
            rotulo: "Cristal " + receita.nome.toLowerCase() + " ×" + quantidade + (jaSalvo ? " (já salvo no slot)" : ""),
            icone: criarIconeCristal(receita),
            bloqueado: jaSalvo,
            dica: "Este cristal já está guardado em um slot do Anjo."
        }, () => {
            const quantidadeAtual = Math.max(0, Math.trunc(cristaisBolsa[receita.cor] || 0));
            if (quantidadeAtual <= 0) return;
            salvarNoSlot({ tipo: "cristal", cor: receita.cor, quantidade: quantidadeAtual });
        });
    });

    // Cartas: salvar no slot NÃO remove a carta da run (campo ou bolsa continuam iguais).
    // Ela só é entregue no inventário da próxima run quando as vidas acabarem.

    // Cartas que foram para o inventário (bolsa)
    bolsaCartas.filter(grupo => !String(grupo.id).startsWith("adicao-")).forEach(grupo => {
        const icone = document.createElement("img");
        icone.src = "imagens/" + grupo.simbolo + ".png";
        icone.alt = nomeDaCarta(grupo.simbolo);
        const jaSalva = cartasSalvas.has(grupo.simbolo);
        adicionarEntrada({
            chave: "carta-bolsa-" + grupo.id,
            rotulo: nomeDaCarta(grupo.simbolo) + " ×" + grupo.quantidade + (jaSalva ? " (já salva no slot)" : ""),
            icone,
            bloqueado: jaSalva,
            dica: "Esta carta já está guardada em um slot do Anjo."
        }, () => {
            salvarNoSlot({ tipo: "carta", simbolo: grupo.simbolo, quantidade: grupo.quantidade });
        });
    });

    // Cartas de substituição (Fogueira, Armadura, Pirâmide...) usadas no campo
    gruposCampo.filter(grupo => String(grupo.id).startsWith("sub-")).forEach(grupo => {
        const icone = document.createElement("img");
        icone.src = "imagens/" + grupo.simbolo + ".png";
        icone.alt = nomeDaCarta(grupo.simbolo);
        const jaSalva = cartasSalvas.has(grupo.simbolo);
        adicionarEntrada({
            chave: "carta-sub-" + grupo.id,
            rotulo: nomeDaCarta(grupo.simbolo) + " (substituição) ×" + grupo.quantidade + (jaSalva ? " (já salva no slot)" : ""),
            icone,
            bloqueado: jaSalva,
            dica: "Esta carta já está guardada em um slot do Anjo."
        }, () => {
            salvarNoSlot({ tipo: "carta", simbolo: grupo.simbolo, quantidade: grupo.quantidade });
        });
    });

    // Cartas que entraram por adição: aparecem, mas não podem ser salvas.
    const adicaoBloqueadas = [];
    Object.entries(efeitosCartas).forEach(([nome, dados]) => {
        if (dados.efeitos.includes("adicao") && dados.desbloqueada) adicaoBloqueadas.push(nome);
    });
    bolsaCartas.forEach(grupo => {
        if (String(grupo.id).startsWith("adicao-") && !adicaoBloqueadas.includes(grupo.simbolo)) adicaoBloqueadas.push(grupo.simbolo);
    });
    adicaoBloqueadas.forEach(simbolo => {
        const icone = document.createElement("img");
        icone.src = "imagens/" + simbolo + ".png";
        icone.alt = nomeDaCarta(simbolo);
        adicionarEntrada({
            chave: "carta-adicao-" + simbolo,
            rotulo: nomeDaCarta(simbolo) + " (adição — não pode ser salva)",
            icone,
            bloqueado: true,
            dica: "Cartas que entraram no jogo por adição não podem ser salvas."
        });
    });
}
if (botaoFecharAnjo) botaoFecharAnjo.addEventListener("click", fecharPainelAnjo);

function entregarItensAnjoNaNovaRun(slots) {
    if (!Array.isArray(slots) || !slots.length) return;
    const entregues = [];
    const itens = {};
    let moedasGanhas = 0;
    const cristais = {};
    let cristalBruxa = 0;
    const cartas = [];
    slots.forEach(slot => {
        if (!slot || !slot.tipo) return;
        const quantidade = Math.max(0, Math.trunc(Number(slot.quantidade) || 0));
        if (slot.tipo === "moedas" && quantidade > 0) {
            moedasGanhas += quantidade;
            entregues.push(quantidade + (quantidade === 1 ? " moeda" : " moedas"));
        } else if (slot.tipo === "item" && ITENS_ANJO[slot.item] && quantidade > 0) {
            itens[slot.item] = (itens[slot.item] || 0) + quantidade;
            entregues.push(ITENS_ANJO[slot.item].nome + (quantidade > 1 ? " ×" + quantidade : ""));
        } else if (slot.tipo === "cristal" && quantidade > 0 && receitasCristais.some(r => r.cor === slot.cor)) {
            cristais[slot.cor] = (cristais[slot.cor] || 0) + quantidade;
            const receita = receitasCristais.find(r => r.cor === slot.cor);
            entregues.push("Cristal " + receita.nome.toLowerCase() + (quantidade > 1 ? " ×" + quantidade : ""));
        } else if (slot.tipo === "cristalBruxa" && quantidade > 0) {
            cristalBruxa += quantidade;
            entregues.push("Cristal da Bruxa" + (quantidade > 1 ? " ×" + quantidade : ""));
        } else if (slot.tipo === "carta" && slot.simbolo && quantidade > 0) {
            cartas.push({ simbolo: slot.simbolo, quantidade });
            entregues.push(nomeDaCarta(slot.simbolo) + (quantidade > 1 ? " ×" + quantidade : ""));
        }
    });
    if (moedasGanhas > 0) localStorage.setItem("moedas", String(moedasGanhas));
    Object.entries(itens).forEach(([item, quantidade]) => localStorage.setItem(ITENS_ANJO[item].chave, String(quantidade)));
    if (cristalBruxa > 0) localStorage.setItem("quantidadeCristalBruxa", String(cristalBruxa));
    if (Object.keys(cristais).length) localStorage.setItem("cristaisBolsa", JSON.stringify(cristais));
    if (cartas.length) {
        const campoInicial = agruparSimbolos(SIMBOLOS_INICIAIS);
        const bolsaInicial = cartas.map((carta, indice) => ({
            id: "anjo-salva-" + indice + "-" + Date.now(),
            simbolo: carta.simbolo,
            quantidade: carta.quantidade
        }));
        localStorage.setItem(chaveInventario, JSON.stringify({
            campo: campoInicial,
            bolsa: bolsaInicial,
            comGuardar: bolsaInicial.map(grupo => grupo.id),
            adicoesAplicadas: []
        }));
    }
    if (entregues.length) {
        try { sessionStorage.setItem(CHAVE_AVISO_ANJO, JSON.stringify(entregues)); } catch (erro) {}
    }
}

function criarMapaInicial() {
    return {
        versao: 4,
        posicao: "inicio",
        nos: [
            { id: "inicio", tipo: "inicio", x: 120, y: 690 },
            { id: "anjo", tipo: "anjo", x: 235, y: 725 },
            { id: "dica-1", tipo: "dica", indice: 0, x: posicoesDicas[0].x, y: posicoesDicas[0].y, lida: false }
        ],
        ligacoes: [{ de: "inicio", para: "dica-1" }, { de: "inicio", para: "anjo" }],
        percorridas: [],
        dicasAbertas: 0,
        vistos: ["inicio", "anjo", "dica-1"]
    };
}
function salvarMapa(mapa = mapaTeia) {
    if (!mapa) return;
    localStorage.setItem("mapaTeia", JSON.stringify(mapa));
}
function migrarMapaAntigo(salva) {
    const mapa = criarMapaInicial();
    const abertas = Math.max(0, Math.min(dicasTeia.length, Math.trunc(Number(salva.tutorial?.proxima) || 0)));
    mapa.dicasAbertas = abertas;
    mapa.nos = [
        { id: "inicio", tipo: "inicio", x: 120, y: 690 },
        { id: "anjo", tipo: "anjo", x: 235, y: 725 }
    ];
    mapa.ligacoes = [{ de: "inicio", para: "anjo" }];
    let anterior = "inicio";
    for (let i = 0; i < Math.min(dicasTeia.length, abertas + 1); i++) {
        const id = "dica-" + (i + 1);
        mapa.nos.push({ id, tipo: "dica", indice: i, x: posicoesDicas[i].x, y: posicoesDicas[i].y, lida: i < abertas });
        mapa.ligacoes.push({ de: anterior, para: id });
        anterior = id;
    }
    const alvos = Array.isArray(salva.alvos) ? salva.alvos : [];
    alvos.forEach(alvo => {
        if (!alvo || !alvo.id || !alvo.carta || !memoriasDasCartas[alvo.carta]) return;
        const atual = mapa.nos.find(no => no.id === anterior) || mapa.nos[0];
        const pos = posicaoProximaMapa(mapa.nos, atual);
        mapa.nos.push({
            id: alvo.id, tipo: "memoria", carta: alvo.carta, quantidade: alvo.quantidade,
            recuperada: !!alvo.recuperada, restaurada: !!alvo.restaurada, x: pos.x, y: pos.y
        });
        mapa.ligacoes.push({ de: atual.id, para: alvo.id });
        if (alvo.recuperada) mapa.percorridas.push(chaveLigacaoMapa(atual.id, alvo.id));
        anterior = alvo.id;
    });
    mapa.vistos = mapa.nos.map(no => no.id);
    salvarMapa(mapa);
    return mapa;
}
function carregarTeia() {
    try {
        const salva = JSON.parse(localStorage.getItem("mapaTeia") || "null");
        if (salva && (salva.versao === 4 || salva.versao === 3) && Array.isArray(salva.nos) && salva.nos.some(no => no.id === "inicio")) {
            salva.ligacoes ||= [];
            salva.percorridas ||= [];
            salva.dicasAbertas ||= 0;
            if (salva.versao === 3) {
                salva.nos.forEach(no => { no.x = Math.round(no.x * 1.5); });
                salva.versao = 4;
                salvarMapa(salva);
            }
            // O asset anjo fica disponível desde o início: garante o nó em mapas salvos antigos.
            if (!salva.nos.some(no => no.tipo === "anjo" || no.id === "anjo")) {
                salva.nos.push({ id: "anjo", tipo: "anjo", x: 235, y: 725 });
                if (!salva.ligacoes.some(l => chaveLigacaoMapa(l.de, l.para) === chaveLigacaoMapa("inicio", "anjo"))) {
                    salva.ligacoes.push({ de: "inicio", para: "anjo" });
                }
                if (Array.isArray(salva.vistos) && !salva.vistos.includes("anjo")) salva.vistos.push("anjo");
                salvarMapa(salva);
            }
            if (!salva.nos.some(no => no.id === salva.posicao)) salva.posicao = "inicio";
            if (!Array.isArray(salva.vistos)) {
                salva.vistos = salva.nos.map(no => no.id);
                salvarMapa(salva);
            }
            // O mapa é livre: remove resquícios do antigo limite de passos, se existirem no save.
            if ("visitados" in salva || "movimentoUsado" in salva) {
                delete salva.visitados;
                delete salva.movimentoUsado;
                salvarMapa(salva);
            }
            return salva;
        }
        if (salva) return migrarMapaAntigo(salva);
    } catch (erro) {}
    return criarMapaInicial();
}
function avancarDicaMapa() {
    const proxima = mapaTeia.dicasAbertas;
    if (proxima <= 0 || proxima >= dicasTeia.length) return;
    const id = "dica-" + (proxima + 1);
    if (mapaTeia.nos.some(no => no.id === id)) return;
    const atual = mapaTeia.nos.find(no => no.id === mapaTeia.posicao) || mapaTeia.nos.find(no => no.id === "inicio");
    if (!atual) return;
    const pos = posicaoProximaMapa(mapaTeia.nos, atual);
    mapaTeia.nos.push({ id, tipo: "dica", indice: proxima, x: pos.x, y: pos.y, lida: false });
    mapaTeia.ligacoes.push({ de: atual.id, para: id });
    salvarMapa();
}
function verificarCavaleiroMapa() {
    if (nivel < CAVALEIRO_MAPA.nivel || mapaTeia.nos.some(no => no.id === CAVALEIRO_MAPA.id)) return false;
    const atual = mapaTeia.nos.find(no => no.id === mapaTeia.posicao) || mapaTeia.nos.find(no => no.id === "inicio");
    if (!atual) return false;
    const pos = posicaoProximaMapa(mapaTeia.nos, atual);
    mapaTeia.nos.push({ id: CAVALEIRO_MAPA.id, tipo: "cavaleiro", x: pos.x, y: pos.y, entregue: false });
    mapaTeia.ligacoes.push({ de: atual.id, para: CAVALEIRO_MAPA.id });
    salvarMapa();
    return true;
}
function posicaoInicioMapa() {
    const inicio = mapaTeia?.nos.find(no => no.id === "inicio");
    return { x: inicio ? inicio.x : 120, y: inicio ? inicio.y : 690 };
}
function posicaoUniversidadeMapa() {
    const inicio = posicaoInicioMapa();
    return {
        x: Math.round(inicio.x + DESLOCAMENTO_UNIVERSIDADE_MAPA.x),
        y: Math.round(inicio.y + DESLOCAMENTO_UNIVERSIDADE_MAPA.y)
    };
}
function posicaoFlorestaGnomoMapa() {
    const inicio = posicaoInicioMapa();
    const universidade = posicaoUniversidadeMapa();
    // A floresta do Gnomo fica exatamente na metade do caminho entre o início e a universidade.
    return { x: Math.round((inicio.x + universidade.x) / 2), y: Math.round((inicio.y + universidade.y) / 2) };
}
function adicionarLigacaoMapa(de, para) {
    if (!mapaTeia.ligacoes.some(l => chaveLigacaoMapa(l.de, l.para) === chaveLigacaoMapa(de, para))) {
        mapaTeia.ligacoes.push({ de, para });
    }
}
function verificarFlorestaGnomoMapa() {
    if (!mapaTeia) return false;
    if (nivel < FLORESTA_GNOMO_MAPA.nivel || mapaTeia.nos.some(no => no.id === FLORESTA_GNOMO_MAPA.id)) return false;
    const pos = posicaoFlorestaGnomoMapa();
    mapaTeia.nos.push({ id: FLORESTA_GNOMO_MAPA.id, tipo: "floresta", x: pos.x, y: pos.y });
    if (mapaTeia.nos.some(no => no.id === "inicio")) adicionarLigacaoMapa("inicio", FLORESTA_GNOMO_MAPA.id);
    salvarMapa();
    return true;
}
function verificarUniversidadeMapa() {
    if (!mapaTeia) return false;
    if (nivel < UNIVERSIDADE_MAPA.nivel) return false;
    if (!mapaTeia.nos.some(no => no.id === FLORESTA_GNOMO_MAPA.id)) verificarFlorestaGnomoMapa();
    if (mapaTeia.nos.some(no => no.id === UNIVERSIDADE_MAPA.id)) return false;
    const pos = posicaoUniversidadeMapa();
    mapaTeia.nos.push({ id: UNIVERSIDADE_MAPA.id, tipo: "universidade", x: pos.x, y: pos.y, livroAdquirido: false });
    const floresta = mapaTeia.nos.find(no => no.id === FLORESTA_GNOMO_MAPA.id);
    if (floresta) adicionarLigacaoMapa(floresta.id, UNIVERSIDADE_MAPA.id);
    else adicionarLigacaoMapa("inicio", UNIVERSIDADE_MAPA.id);
    salvarMapa();
    return true;
}
function verificarCartasNivelMapa() {
    let criou = false;
    cartasNivelMapa.forEach(item => {
        if (nivel < item.nivel || mapaTeia.nos.some(no => no.id === item.id)) return;
        const atual = mapaTeia.nos.find(no => no.id === mapaTeia.posicao) || mapaTeia.nos.find(no => no.id === "inicio");
        if (!atual) return;
        const pos = posicaoProximaMapa(mapaTeia.nos, atual);
        mapaTeia.nos.push({ id: item.id, tipo: "carta", carta: item.carta, x: pos.x, y: pos.y, coletada: false });
        mapaTeia.ligacoes.push({ de: atual.id, para: item.id });
        criou = true;
    });
    if (criou) salvarMapa();
    return criou;
}
function adquirirCartaMapa(no) {
    if (!no || no.tipo !== "carta" || no.coletada) return;
    const carta = no.carta;
    const dados = efeitosCartas[carta];
    if (!dados) return;
    const chave = carta === "gato" ? "gatoDesbloqueado" : carta + "Desbloqueada";
    if (localStorage.getItem(chave) !== "true") {
        localStorage.setItem(chave, "true");
        dados.desbloqueada = true;
        if (carta === "bruxa") bruxaDesbloqueada = true;
        if (carta === "gato") gatoDesbloqueado = true;
        const colecionavel = cartasColecionaveis.find(item => item.simbolo === carta);
        if (colecionavel) colecionavel.desbloqueada = true;
        atualizarColecao();
    }
    if (!adicoesAplicadas.includes(carta)) {
        gruposCampo.push({ id: `adicao-${carta}`, simbolo: carta, quantidade: dados.quantidade || 2 });
        adicoesAplicadas.push(carta);
        sincronizarSimbolos();
        salvarInventario();
    }
    no.coletada = true;
    salvarMapa();
    mensagemTeia.textContent = "Você adquiriu a carta " + nomeDaCarta(carta) + "! Ela foi adicionada ao seu campo.";
    desenharTeia();
    mostrarDialogoAssetTeia(
        nomeDaCarta(carta),
        "imagens/" + carta + ".png",
        "Você adquiriu a carta " + nomeDaCarta(carta) + "! Ela foi adicionada ao seu campo."
    );
}
function processarMemoriasTeiaPendentes() {
    let pendentes = [];
    try { pendentes = JSON.parse(localStorage.getItem("memoriasTeiaPendentes") || "[]"); } catch (erro) {}
    if (!Array.isArray(pendentes) || !pendentes.length) return;
    if (!mapaTeia) mapaTeia = carregarTeia();
    const atual = mapaTeia.nos.find(no => no.id === mapaTeia.posicao) || mapaTeia.nos.find(no => no.id === "inicio");
    if (!atual) return;
    pendentes.forEach(memoria => {
        if (!memoria || !memoria.id || !memoria.carta || !memoriasDasCartas[memoria.carta]) return;
        if (mapaTeia.nos.some(no => no.id === memoria.id)) return;
        // Novas memórias nascem ao redor do ponto atual e ligadas a ele.
        const pos = posicaoProximaMapa(mapaTeia.nos, atual);
        mapaTeia.nos.push({
            id: memoria.id, tipo: "memoria", carta: memoria.carta, quantidade: memoria.quantidade,
            recuperada: false, x: pos.x, y: pos.y
        });
        mapaTeia.ligacoes.push({ de: atual.id, para: memoria.id });
        if (memoria.carta === "bruxa") {
            const idCristal = memoria.id + "-cristal-bruxa";
            if (!mapaTeia.nos.some(no => no.id === idCristal)) {
                const noBruxa = mapaTeia.nos.find(no => no.id === memoria.id) || atual;
                const posCristal = posicaoProximaMapa(mapaTeia.nos, noBruxa);
                mapaTeia.nos.push({
                    id: idCristal, tipo: "memoria", carta: "cristalBruxa", quantidade: 1,
                    recuperada: false, x: posCristal.x, y: posCristal.y
                });
                mapaTeia.ligacoes.push({ de: noBruxa.id, para: idCristal });
            }
        }
    });
    salvarMapa();
    localStorage.removeItem("memoriasTeiaPendentes");
}
function registrarMemoriaExtinta(carta, idEvento, quantidade) {
    if (!carta) return;
    const id = "memoria-" + (idEvento || Date.now() + "-" + Math.random());
    let pendentes = [];
    try { pendentes = JSON.parse(localStorage.getItem("memoriasTeiaPendentes") || "[]"); } catch (erro) {}
    if (!Array.isArray(pendentes)) pendentes = [];
    if (!pendentes.some(item => item.id === id)) {
        pendentes.push({ id, carta, quantidade: quantidade || (carta === "infantaria" ? 3 : 2) });
        localStorage.setItem("memoriasTeiaPendentes", JSON.stringify(pendentes));
    }
    if (teiaInicializada) {
        processarMemoriasTeiaPendentes();
        if (!painelTeia.hidden) desenharTeia();
    }
}
function recuperarMemoriaTeia(no) {
    if (!no || no.recuperada) return false;
    if (no.carta === "cristalBruxa") {
        quantidadeCristalBruxa++;
        localStorage.setItem("quantidadeCristalBruxa", quantidadeCristalBruxa);
        no.recuperada = true;
        return true;
    }
    const id = "recuperada-" + no.id + (no.restaurada ? "-djavu" : "");
    if (![...gruposCampo, ...bolsaCartas].some(grupo => grupo.id === id)) {
        bolsaCartas.push({ id, simbolo: no.carta, quantidade: no.quantidade || (no.carta === "infantaria" ? 3 : 2) });
        cartasComGuardar.add(id);
        salvarInventario();
    }
    no.recuperada = true;
    return true;
}
function caminhoAteMapa(destino, origem = mapaTeia?.posicao || "inicio") {
    if (!mapaTeia || !mapaTeia.nos.some(no => no.id === origem)) return null;
    const fila = [[origem]];
    const vistos = new Set([origem]);
    while (fila.length) {
        const caminho = fila.shift();
        const atual = caminho[caminho.length - 1];
        if (atual === destino) return caminho;
        mapaTeia.ligacoes.forEach(({ de, para }) => {
            const proximo = de === atual ? para : para === atual ? de : null;
            if (!proximo || vistos.has(proximo)) return;
            vistos.add(proximo);
            fila.push([...caminho, proximo]);
        });
    }
    return null;
}
function alturaMarcadorMapa(no) {
    if (!no) return 30;
    if (no.tipo === "anjo") return 58;
    if (no.tipo === "cavaleiro") return 68;
    if (no.tipo === "floresta") return Math.round(FLORESTA_GNOMO_MAPA.altura / 2) + 14;
    if (no.tipo === "universidade") return Math.round(UNIVERSIDADE_MAPA.altura / 2) + 14;
    if (no.tipo === "carta") return 40;
    if (no.tipo === "dica") return 38;
    if (no.tipo === "memoria") return 36;
    return 30;
}
function posicaoMarcadorMapa(no) {
    return { x: no.x, y: no.y - alturaMarcadorMapa(no) };
}
function criarMarcadorLocalizacao(no) {
    const pos = posicaoMarcadorMapa(no);
    const grupo = elementoSvgTeia("g", {
        class: "marcador-localizacao",
        transform: "translate(" + pos.x + " " + pos.y + ")",
        "pointer-events": "none"
    });
    grupo.appendChild(elementoSvgTeia("circle", { cx: 0, cy: 0, r: 13, class: "marcador-halo" }));
    grupo.appendChild(elementoSvgTeia("path", { d: "M0 -11 L7 0 L0 9 L-7 0 Z", class: "marcador-diamante" }));
    grupo.appendChild(elementoSvgTeia("path", { d: "M-4 9 L4 9 L0 15 Z", class: "marcador-seta" }));
    grupo.appendChild(elementoSvgTeia("circle", { cx: 0, cy: 0, r: 2.2, class: "marcador-nucleo" }));
    return grupo;
}
function desenharLigacoesMapa() {
    const nos = Object.fromEntries(mapaTeia.nos.map(no => [no.id, no]));
    mapaTeia.ligacoes.forEach(({ de, para }) => {
        const a = nos[de], b = nos[para];
        if (!a || !b) return;
        const percorrida = mapaTeia.percorridas.includes(chaveLigacaoMapa(de, para));
        desenhoTeia.appendChild(elementoSvgTeia("path", {
            d: "M " + a.x + " " + a.y + " L " + b.x + " " + b.y,
            class: percorrida ? "traco-percorrido" : "traco-possivel"
        }));
    });
}
function mostrarDialogoAssetTeia(tituloTexto, imagemSrc, mensagemTexto, aoFechar = null) {
    const dialogo = document.createElement("dialog");
    dialogo.className = "dialogo-asset-teia";
    const titulo = document.createElement("h2");
    titulo.textContent = tituloTexto;
    const texto = document.createElement("p");
    texto.textContent = mensagemTexto;
    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.textContent = "Continuar";
    fechar.addEventListener("click", () => dialogo.close());
    dialogo.append(titulo);
    if (imagemSrc) {
        const imagem = document.createElement("img");
        imagem.src = imagemSrc;
        imagem.alt = tituloTexto;
        dialogo.appendChild(imagem);
    }
    dialogo.append(texto, fechar);
    document.body.appendChild(dialogo);
    dialogo.addEventListener("close", () => {
        dialogo.remove();
        if (aoFechar) aoFechar();
    }, { once: true });
    dialogo.showModal();
}
function abrirAsset2Mapa(no) {
    if (!no) return;
    const cfg = ASSETS2_POR_SIMBOLO[no.carta];
    if (!cfg || cfg.clicavel === false) return;
    const pos = cfg.posMensagem;
    const mostrarPos = pos && !(no.asset2Visitado && pos.umaVez);
    mostrarDialogoAssetTeia(cfg.nome, null, cfg.mensagem, () => {
        if (!mostrarPos) return;
        no.asset2Visitado = true;
        if (pos.item) adicionarItemInventario(pos.item);
        if (pos.moedas) alterarRiqueza(pos.moedas);
        if (pos.trocarImagem) no.asset2Imagem = pos.trocarImagem;
        salvarMapa();
        desenharTeia();
        mostrarDialogoAssetTeia(pos.titulo, pos.imagem, pos.texto);
    });
}
function abrirCavaleiroMapa(no) {
    if (!no || no.tipo !== "cavaleiro") return;
    mostrarDialogoAssetTeia(CAVALEIRO_MAPA.nome, CAVALEIRO_MAPA.imagem, CAVALEIRO_MAPA.mensagem, async () => {
        if (no.entregue || quantidadeEspadaAntiga <= 0) return;
        if (!await confirmarCafe("Entregar espada? SIM/NÃO")) return;
        definirQuantidadeItemMapa("espadaAntiga", quantidadeEspadaAntiga - 1);
        no.entregue = true;
        salvarMapa();
        mostrarDialogoAssetTeia(
            CAVALEIRO_MAPA.nome,
            null,
            "vejo que tbm tem olhos dentro da sua cabeça,eles ainda nao destruiram sua glandula pineal, aqui pegue isso para se proteger",
            () => {
                quantidadeChapeuAluminio++;
                localStorage.setItem("quantidadeChapeuAluminio", quantidadeChapeuAluminio);
                mostrarDialogoAssetTeia(
                    "Chapéu de alumínio",
                    "imagens/chapeu-de-aluminio.svg",
                    "o item chapeu de aluminio foi para seu inventario"
                );
            }
        );
    });
}
function abrirFlorestaGnomoMapa(no) {
    if (!no || no.tipo !== "floresta") return;
    mostrarDialogoAssetTeia(FLORESTA_GNOMO_MAPA.nome, "imagens/gnomo.png", FLORESTA_GNOMO_MAPA.mensagem);
}
function abrirUniversidadeMapa(no) {
    if (!no || no.tipo !== "universidade") return;
    const livro = UNIVERSIDADE_MAPA.livro;
    mostrarDialogoAssetTeia(UNIVERSIDADE_MAPA.nome, null, UNIVERSIDADE_MAPA.mensagem, () => {
        if (no.livroAdquirido) return;
        no.livroAdquirido = true;
        adicionarItemInventario(livro.item);
        salvarMapa();
        desenharTeia();
        mostrarDialogoAssetTeia(livro.titulo, livro.imagem, livro.texto);
    });
}
function abrirDicaMapa(no) {
    if (!no || no.tipo !== "dica") return;
    let cristal = null;
    if (!no.lida) {
        no.lida = true;
        mapaTeia.dicasAbertas = Math.max(mapaTeia.dicasAbertas, no.indice + 1);
        cristal = receitasCristais[Math.floor(Math.random() * receitasCristais.length)];
        cristaisBolsa[cristal.cor]++;
        salvarCristais();
        salvarMapa();
    }
    const dialogo = document.createElement("dialog");
    dialogo.className = "dialogo-asset-teia";
    const titulo = document.createElement("h2");
    titulo.textContent = "Dica " + (no.indice + 1);
    const texto = document.createElement("p");
    texto.textContent = dicasTeia[no.indice] || "";
    dialogo.append(titulo, texto);
    if (cristal) {
        const ganho = document.createElement("p");
        ganho.className = "ganho-cristal";
        ganho.append(criarIconeCristal(cristal), document.createTextNode("Você recebeu 1 cristal " + cristal.nome.toLowerCase() + "."));
        dialogo.appendChild(ganho);
    }
    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.textContent = "Fechar";
    fechar.addEventListener("click", () => dialogo.close());
    dialogo.appendChild(fechar);
    document.body.appendChild(dialogo);
    dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
    dialogo.showModal();
}
// ============================================================
// CASA DA BRUXA — passar por perto já adquire a carta Bruxa.
// O mapa é livre: qualquer ponto ligado pode ser acessado a qualquer momento.
// ============================================================
const RAIO_CASA_BRUXA = 70;

function ehCasaBruxaMapa(no) {
    return !!no && no.carta === "bruxa" && (no.tipo === "carta" || no.tipo === "memoria");
}
function casaBruxaPendente(no) {
    return ehCasaBruxaMapa(no) && (no.tipo === "carta" ? !no.coletada : !no.recuperada);
}
function distanciaPontoSegmentoMapa(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const tamanho = dx * dx + dy * dy;
    let t = tamanho ? ((px - ax) * dx + (py - ay) * dy) / tamanho : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function casasBruxasNoCaminhoMapa(nos, caminho) {
    if (!Array.isArray(caminho) || caminho.length < 2) return [];
    const pontos = caminho.map(id => nos[id]).filter(Boolean);
    if (pontos.length < 2) return [];
    return mapaTeia.nos.filter(no => casaBruxaPendente(no) && pontos.some((ponto, indice) => {
        if (indice === 0) return false;
        const anterior = pontos[indice - 1];
        return distanciaPontoSegmentoMapa(no.x, no.y, anterior.x, anterior.y, ponto.x, ponto.y) <= RAIO_CASA_BRUXA;
    }));
}
function adquirirCasaBruxaMapa(no) {
    if (!mapaTeia || !casaBruxaPendente(no)) return false;
    if (no.tipo === "carta") {
        // Só de passar perto da casa a carta Bruxa já é adquirida automaticamente.
        adquirirCartaMapa(no);
        return true;
    }
    if (!recuperarMemoriaTeia(no)) return false;
    salvarMapa();
    desenharTeia();
    mensagemTeia.textContent = "Você passou pela Casa da Bruxa e recuperou a carta Bruxa!";
    mostrarDialogoAssetTeia(
        "Memória recuperada",
        "imagens/bruxa.png",
        "A carta Bruxa foi para o seu inventário.",
        () => abrirAsset2Mapa(no)
    );
    return true;
}
function viajarMapa(idDestino, aoChegar) {
    if (modoDjavu || animandoCaminho || !mapaTeia) return;
    const origem = mapaTeia.posicao;
    const caminho = caminhoAteMapa(idDestino, origem);
    if (!caminho) return;
    const nos = Object.fromEntries(mapaTeia.nos.map(no => [no.id, no]));
    if (caminho.length === 1) {
        if (aoChegar) aoChegar();
        else mensagemTeia.textContent = origem === "inicio"
            ? "Você está no ponto inicial 0."
            : "Você já está neste ponto.";
        return;
    }
    const registrarChegada = () => {
        for (let i = 0; i < caminho.length - 1; i++) {
            const chave = chaveLigacaoMapa(caminho[i], caminho[i + 1]);
            if (!mapaTeia.percorridas.includes(chave)) mapaTeia.percorridas.push(chave);
        }
        mapaTeia.posicao = idDestino;
        salvarMapa();
        desenharTeia();
        for (let i = 0; i < caminho.length - 1; i++) {
            const no = nos[caminho[i]];
            if (no?.tipo === "carta" && !no.coletada) adquirirCartaMapa(no);
        }
        // Casa da Bruxa: passar por perto já adquire a carta, sem precisar clicar nela.
        casasBruxasNoCaminhoMapa(nos, caminho).forEach(no => adquirirCasaBruxaMapa(no));
        focarMapa(nos[idDestino], true);
        if (aoChegar) aoChegar();
    };
    const marcador = desenhoTeia.querySelector(".marcador-localizacao");
    if (!marcador) {
        registrarChegada();
        return;
    }
    animandoCaminho = true;
    const passos = caminho.length - 1;
    const duracao = Math.min(1.2, 0.32 * passos);
    const valores = caminho.map(id => {
        const pos = posicaoMarcadorMapa(nos[id]);
        return pos.x + " " + pos.y;
    }).join("; ");
    const movimento = elementoSvgTeia("animateTransform", {
        attributeName: "transform",
        type: "translate",
        values: valores,
        keyTimes: caminho.map((_, indice) => (indice / passos).toFixed(3)).join("; "),
        dur: duracao + "s",
        fill: "freeze",
        calcMode: "linear"
    });
    marcador.appendChild(movimento);
    let concluido = false;
    const finalizar = () => {
        if (concluido) return;
        concluido = true;
        animandoCaminho = false;
        registrarChegada();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !movimento.beginElement) {
        finalizar();
        return;
    }
    movimento.addEventListener("endEvent", finalizar);
    setTimeout(finalizar, duracao * 1000 + 300);
    try { movimento.beginElement(); } catch (erro) { finalizar(); }
}
function desenharTeia(simbolosPendentes = []) {
    if (!mapaTeia) return;
    desenhoTeia.replaceChildren();
    textoNivelTeia.textContent = "Nível " + nivel;
    desenharLigacoesMapa();
    const nos = Object.fromEntries(mapaTeia.nos.map(no => [no.id, no]));
    const criarGrupo = (classe, rotulo, interativo, idNo) => {
        const pendente = simbolosPendentes.includes(idNo);
        const grupo = elementoSvgTeia("g", { class: classe + (pendente ? " no-pendente" : "") });
        if (idNo) grupo.setAttribute("data-no-id", idNo);
        const titulo = elementoSvgTeia("title", {});
        titulo.textContent = rotulo;
        grupo.appendChild(titulo);
        if (interativo) {
            grupo.setAttribute("tabindex", "0");
            grupo.setAttribute("role", "button");
            grupo.setAttribute("aria-label", rotulo);
        }
        return grupo;
    };
    const registrarClique = (grupo, acao) => {
        const executar = () => { cancelarTourMapa(); acao(); };
        grupo.addEventListener("click", executar);
        grupo.addEventListener("keydown", evento => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                executar();
            }
        });
    };
    // O asset2 nasce no mesmo ponto do símbolo (um único caminho), por trás dele.
    // Depois que o símbolo é recolhido, o asset permanece no lugar para ser clicado.
    const desenharAsset2Acompanhante = (no, simboloRecuperado) => {
        const cfg = ASSETS2_POR_SIMBOLO[no.carta];
        if (!cfg) return;
        const pendenteCasaBruxa = casaBruxaPendente(no);
        const clicavelLeitura = cfg.clicavel !== false && simboloRecuperado && !pendenteCasaBruxa;
        const alcancavelCasa = pendenteCasaBruxa && !modoDjavu && !!caminhoAteMapa(no.id);
        const clicavel = clicavelLeitura || alcancavelCasa;
        const rotulo = pendenteCasaBruxa
            ? cfg.nome + " · passe por perto para adquirir a carta Bruxa" + (alcancavelCasa ? " (ou clique)" : "")
            : cfg.nome + (clicavelLeitura ? " · clique para ler" : "");
        const grupo = criarGrupo("no-asset2" + (clicavel ? " no-clicavel" : "") + (pendenteCasaBruxa ? " no-casa-bruxa" : ""),
            rotulo, clicavel, no.id);
        grupo.setAttribute("transform", "translate(" + (no.x - cfg.largura / 2) + " " + (no.y - cfg.altura / 2) + ")");
        grupo.appendChild(elementoSvgTeia("image", {
            href: no.asset2Imagem || cfg.imagem,
            x: 0, y: 0, width: cfg.largura, height: cfg.altura,
            preserveAspectRatio: "xMidYMid meet"
        }));
        if (clicavelLeitura) registrarClique(grupo, () => abrirAsset2Mapa(no));
        else if (alcancavelCasa) {
            // Área de clique generosa ao redor da casa: não precisa acertar exatamente nela.
            grupo.appendChild(elementoSvgTeia("circle", {
                cx: cfg.largura / 2, cy: cfg.altura / 2,
                r: Math.max(cfg.largura, cfg.altura) * 0.7, fill: "transparent"
            }));
            registrarClique(grupo, () => viajarMapa(no.id));
        }
        desenhoTeia.appendChild(grupo);
    };
    mapaTeia.nos.forEach(no => {
        const alcancavel = !modoDjavu && no.id !== "inicio" && !!caminhoAteMapa(no.id);
        if (no.tipo === "inicio") {
            const grupo = criarGrupo("no-inicio" + (!modoDjavu ? " no-clicavel" : ""), "Ponto inicial 0 · voltar ao início", !modoDjavu, no.id);
            grupo.appendChild(elementoSvgTeia("circle", { cx: no.x, cy: no.y, r: 10, class: "ponto-inicial" }));
            const rotulo = elementoSvgTeia("text", { x: no.x, y: no.y + 4, class: "rotulo-inicial" });
            rotulo.textContent = "0";
            grupo.appendChild(rotulo);
            registrarClique(grupo, () => viajarMapa("inicio"));
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "dica") {
            const grupo = criarGrupo("no-dica" + (no.lida ? " no-lida" : "") + (alcancavel ? " no-clicavel" : ""),
                "Dica " + (no.indice + 1) + (no.lida ? " (já aberta)" : " · clique para abrir"), alcancavel, no.id);
            grupo.setAttribute("transform", "translate(" + (no.x - 14) + " " + (no.y - 14) + ")");
            grupo.appendChild(elementoSvgTeia("path", {
                d: "M4 3 15 2 21 8 19 20 12 22 3 19 5 13 2 8Z",
                fill: "#e6d2a2", stroke: "#8a693c", "stroke-width": "1.4", "stroke-linejoin": "round"
            }));
            grupo.appendChild(elementoSvgTeia("path", {
                d: "M15 2 14 8 21 8 M6 8l6 1 M7 12l10 1 M6 16l9 1 M3 19l5-2",
                fill: "none", stroke: "#8a693c", "stroke-width": "1.2", "stroke-linecap": "round"
            }));
            grupo.appendChild(elementoSvgTeia("circle", { cx: 12, cy: 12, r: 20, fill: "transparent" }));
            if (alcancavel) registrarClique(grupo, () => viajarMapa(no.id, () => abrirDicaMapa(no)));
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "anjo") {
            const grupo = criarGrupo("no-anjo" + (alcancavel ? " no-clicavel no-disponivel" : " no-bloqueado"),
                alcancavel ? "Anjo · clique para rezar" : "Anjo · indisponível agora", alcancavel, no.id);
            grupo.appendChild(elementoSvgTeia("image", {
                href: "imagens/assets-anjo.svg",
                x: no.x - 33, y: no.y - 45, width: 66, height: 90,
                preserveAspectRatio: "xMidYMid meet"
            }));
            if (alcancavel) {
                grupo.appendChild(elementoSvgTeia("circle", { cx: no.x, cy: no.y, r: 36, fill: "transparent" }));
                registrarClique(grupo, () => viajarMapa(no.id, abrirAnjoMapa));
            }
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "cavaleiro") {
            const grupo = criarGrupo("no-cavaleiro" + (alcancavel ? " no-clicavel no-disponivel" : " no-bloqueado"),
                alcancavel ? "Cavaleiro · clique para ir até ele" : "Cavaleiro · ainda não alcançável", alcancavel, no.id);
            grupo.appendChild(elementoSvgTeia("image", {
                href: CAVALEIRO_MAPA.imagem,
                x: no.x - 15.5, y: no.y - 55, width: 31, height: 75,
                preserveAspectRatio: "xMidYMid meet"
            }));
            if (alcancavel) {
                grupo.appendChild(elementoSvgTeia("rect", { x: no.x - 19, y: no.y - 58, width: 38, height: 81, fill: "transparent" }));
                registrarClique(grupo, () => viajarMapa(no.id, () => abrirCavaleiroMapa(no)));
            }
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "floresta") {
            const cfg = FLORESTA_GNOMO_MAPA;
            const grupo = criarGrupo("no-floresta" + (alcancavel ? " no-clicavel no-disponivel" : " no-bloqueado"),
                alcancavel ? cfg.nome + " · clique para ir até a floresta" : cfg.nome + " · ainda não alcançável", alcancavel, no.id);
            grupo.appendChild(elementoSvgTeia("image", {
                href: cfg.imagem,
                x: no.x - cfg.largura / 2, y: no.y - cfg.altura / 2, width: cfg.largura, height: cfg.altura,
                preserveAspectRatio: "xMidYMid meet"
            }));
            if (alcancavel) {
                grupo.appendChild(elementoSvgTeia("rect", {
                    x: no.x - cfg.largura / 2, y: no.y - cfg.altura / 2, width: cfg.largura, height: cfg.altura, fill: "transparent"
                }));
                registrarClique(grupo, () => viajarMapa(no.id, () => abrirFlorestaGnomoMapa(no)));
            }
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "universidade") {
            const cfg = UNIVERSIDADE_MAPA;
            const grupo = criarGrupo("no-universidade" + (alcancavel ? " no-clicavel no-disponivel" : " no-bloqueado"),
                alcancavel ? cfg.nome + " · clique para ir até a universidade" : cfg.nome + " · ainda não alcançável", alcancavel, no.id);
            grupo.appendChild(elementoSvgTeia("image", {
                href: cfg.imagem,
                x: no.x - cfg.largura / 2, y: no.y - cfg.altura / 2, width: cfg.largura, height: cfg.altura,
                preserveAspectRatio: "xMidYMid meet"
            }));
            if (alcancavel) {
                grupo.appendChild(elementoSvgTeia("rect", {
                    x: no.x - cfg.largura / 2, y: no.y - cfg.altura / 2, width: cfg.largura, height: cfg.altura, fill: "transparent"
                }));
                registrarClique(grupo, () => viajarMapa(no.id, () => abrirUniversidadeMapa(no)));
            }
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "carta") {
            const desenho = desenhosCartasMapa[no.carta];
            if (!desenho) return;
            desenharAsset2Acompanhante(no, no.coletada);
            const nomeCarta = nomeDaCarta(no.carta);
            const grupo = criarGrupo("no-carta" + (no.coletada ? " carta-coletada" : "") + (alcancavel && !no.coletada ? " no-clicavel" : ""),
                nomeCarta + (no.coletada ? " (carta já adquirida)" : " · clique para adquirir a carta"), alcancavel && !no.coletada, no.id);
            grupo.setAttribute("transform", "translate(" + (no.x - 18) + " " + (no.y - 18) + ") scale(1.5)");
            grupo.appendChild(elementoSvgTeia("path", { d: desenho }));
            grupo.appendChild(elementoSvgTeia("circle", { cx: 12, cy: 12, r: 18, fill: "transparent" }));
            if (alcancavel && !no.coletada) registrarClique(grupo, () => viajarMapa(no.id, () => adquirirCartaMapa(no)));
            desenhoTeia.appendChild(grupo);
            return;
        }
        if (no.tipo === "memoria") {
            const memoria = memoriasDasCartas[no.carta];
            if (!memoria || !desenhosMemoriaTeia[memoria.icone]) return;
            desenharAsset2Acompanhante(no, no.recuperada);
            const restauravel = modoDjavu && !djavuConcluido && no.carta !== "cristalBruxa" && no.recuperada && !no.restaurada;
            // Ao recuperar a carta, o símbolo some e deixa apenas o asset2 no lugar.
            if (no.recuperada && !restauravel) return;
            const grupo = criarGrupo("no-memoria" + (no.recuperada ? " memoria-recuperada" : "") +
                (restauravel ? " memoria-selecionavel" : alcancavel && !no.recuperada ? " no-clicavel" : ""),
                "Memória de " + memoria.nome + (no.recuperada ? " (recuperada)" : " · clique para recuperar"),
                restauravel || (alcancavel && !no.recuperada), no.id);
            grupo.setAttribute("transform", "translate(" + (no.x - 18) + " " + (no.y - 18) + ") scale(1.5)");
            grupo.appendChild(elementoSvgTeia("path", { d: desenhosMemoriaTeia[memoria.icone] }));
            grupo.appendChild(elementoSvgTeia("circle", { cx: 12, cy: 12, r: 18, fill: "transparent" }));
            if (restauravel) registrarClique(grupo, () => restaurarMemoriaDjavu(no));
            else if (alcancavel && !no.recuperada) registrarClique(grupo, () => viajarMapa(no.id, () => {
                if (recuperarMemoriaTeia(no)) {
                    if (no.carta === "cristalBruxa") {
                        mensagemTeia.textContent = "Você encontrou o Cristal da Bruxa! Ele pode virar 6 cristais de qualquer cor.";
                    } else {
                        mostrarDialogoAssetTeia(
                            "Memória recuperada",
                            "imagens/" + no.carta + ".png",
                            "A carta " + memoria.nome + " foi para o seu inventário.",
                            () => abrirAsset2Mapa(no)
                        );
                    }
                }
            }));
            desenhoTeia.appendChild(grupo);
        }
    });
    const atual = nos[mapaTeia.posicao];
    if (atual) desenhoTeia.appendChild(criarMarcadorLocalizacao(atual));
    continuarTeia.hidden = modoDjavu;
    fecharDjavu.hidden = !modoDjavu;
}
const mascaraRasgoUrl = "imagens/rasgo-folha.png?v=7";
function aplicarMascaraFolhaMapa() {
    const folha = document.querySelector(".folha-mapa");
    if (!folha) return;
    const ativar = () => {
        folha.style.removeProperty("mask-image");
        folha.style.removeProperty("-webkit-mask-image");
        folha.classList.add("mascara-rasgada");
    };
    const desativar = () => {
        folha.classList.remove("mascara-rasgada");
        folha.style.maskImage = "none";
        folha.style.webkitMaskImage = "none";
    };
    // Nunca aplica máscara sem confirmar que o centro é opaco e a borda tem rasgos.
    // Assim um PNG em cache corrompido ou vazio não pode apagar a folha inteira.
    if (!folha.dataset.mascaraTentada) {
        folha.dataset.mascaraTentada = "1";
        const img = new Image();
        img.onload = () => {
            try {
                const tela = document.createElement("canvas");
                tela.width = 200;
                tela.height = 200;
                const ctx = tela.getContext("2d");
                ctx.drawImage(img, 0, 0, 200, 200);
                const centro = ctx.getImageData(100, 100, 1, 1).data[3];
                const canto = ctx.getImageData(0, 0, 1, 1).data[3];
                if (centro > 200 && canto < 180) {
                    folha.dataset.mascaraPronta = "1";
                    ativar();
                } else {
                    folha.dataset.mascaraPronta = "erro";
                    desativar();
                }
            } catch (erro) {
                folha.dataset.mascaraPronta = "erro";
                desativar();
            }
        };
        img.onerror = () => {
            folha.dataset.mascaraPronta = "erro";
            desativar();
        };
        img.src = mascaraRasgoUrl;
        desativar();
        return;
    }
    if (folha.dataset.mascaraPronta === "1") ativar();
    else desativar();
}
function prepararAberturaMapa() {
    try {
        aplicarMascaraFolhaMapa();
        // Remove modais residuais sem chamar close(): assim não disparam
        // handlers de "close" que reabririam o fluxo da partida em recursion.
        document.querySelectorAll("dialog[open]").forEach(dialogo => {
            try { dialogo.remove(); } catch (e) {}
        });
        // Se a guilhotina estivesse aberta, libera o estado para não travar a próxima partida.
        guilhotinaAberta = false;
        localStorage.removeItem("guilhotinaPendente");
        // Loja e máquina de criação pertencem ao mapa: sempre fechadas ao abrir.
        if (painelLoja) painelLoja.style.display = "none";
        if (painelCriacao) painelCriacao.hidden = true;
        if (painelAnjo) painelAnjo.hidden = true;
        if (notificacaoNivel) notificacaoNivel.style.display = "none";
        if (finalVitoria) finalVitoria.style.display = "none";
        painelTeia.hidden = true;
        void painelTeia.offsetWidth;
        painelTeia.hidden = false;
        const folha = document.querySelector(".folha-mapa-sombra");
        const mapa = document.querySelector(".folha-mapa");
        if (mapa) {
            // Garantia absoluta: nunca deixar a folha invisível por máscara/cache.
            if (!mapa.classList.contains("mascara-rasgada")) {
                mapa.style.maskImage = "none";
                mapa.style.webkitMaskImage = "none";
            }
        }
        if (!folha) return;
        folha.classList.remove("entrando");
        folha.style.animation = "none";
        // Cancela animações anteriores para que nunca fiquem acumuladas fora da tela.
        if (folha.getAnimations) folha.getAnimations().forEach(animacao => {
            try { animacao.cancel(); } catch (e) {}
        });
        folha.style.opacity = "1";
        folha.style.transform = "none";
        // Animação segura via JS: a folha permanece sempre visível (opacidade 1).
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && folha.animate) {
            try {
                const anim = folha.animate([
                    { transform: "translateX(5%) scaleX(0.95) rotate(0.35deg)", opacity: 1 },
                    { transform: "translateX(-0.4%) scaleX(1.005) rotate(-0.1deg)", opacity: 1, offset: 0.72 },
                    { transform: "translateX(0) scaleX(1) rotate(0)", opacity: 1 }
                ], { duration: 520, easing: "cubic-bezier(0.18, 0.72, 0.22, 1)", fill: "none" });
                anim.onfinish = () => {
                    folha.style.opacity = "1";
                    folha.style.transform = "none";
                };
                anim.oncancel = () => {
                    folha.style.opacity = "1";
                    folha.style.transform = "none";
                };
            } catch (e) {
                folha.style.opacity = "1";
                folha.style.transform = "none";
            }
        }
    } catch (erro) {
        console.error("Falha ao preparar o mapa:", erro);
        painelTeia.hidden = false;
        const folha = document.querySelector(".folha-mapa-sombra");
        if (folha) { folha.style.opacity = "1"; folha.style.transform = "none"; folha.style.animation = "none"; }
    }
}
async function abrirMapaExploracao(resumindo = false) {
    prepararAberturaMapa();
    apresentarPerfectPartidaPendente();
    let token = 0;
    modoDjavu = false;
    djavuConcluido = false;
    try {
        cancelarTourMapa();
        token = tourMapaToken;
        mapaTeia = carregarTeia();
        processarMemoriasTeiaPendentes();
        if (!resumindo) avancarDicaMapa();
        verificarCartasNivelMapa();
        verificarCavaleiroMapa();
        verificarFlorestaGnomoMapa();
        verificarUniversidadeMapa();
        const vistos = Array.isArray(mapaTeia.vistos) ? mapaTeia.vistos : [];
        const novosIds = mapaTeia.nos.filter(no => !vistos.includes(no.id)).map(no => no.id);
        mapaTeia.vistos = mapaTeia.nos.map(no => no.id);
        simbolosNovosMapa = novosIds;
        sessionStorage.setItem("exploracaoPendente", JSON.stringify({ versao: 4 }));
        mensagemTeia.textContent = "Clique em um ponto ligado por tracejado · arraste para mover · roda do mouse para aproximar.";
        desenharTeia(novosIds);
        const nos = Object.fromEntries(mapaTeia.nos.map(no => [no.id, no]));
        const atual = nos[mapaTeia.posicao] || nos.inicio;
        visaoMapa = areaFocoMapa(atual, ZOOM_INICIAL_MAPA);
        aplicarVisaoMapa();
        salvarMapa();
        // Segurança extra: garante que a folha apareça mesmo se algo visual falhar.
        const folhaSegura = document.querySelector(".folha-mapa-sombra");
        const mapaSeguro = document.querySelector(".folha-mapa");
        if (folhaSegura) { folhaSegura.style.opacity = "1"; folhaSegura.style.transform = "none"; }
        if (mapaSeguro && !mapaSeguro.classList.contains("mascara-rasgada")) { mapaSeguro.style.maskImage = "none"; mapaSeguro.style.webkitMaskImage = "none"; }
        if (!novosIds.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            revelarSimbolosPendentes();
            return;
        }
        if (!await esperarMapa(760, token)) return;
        for (const id of novosIds) {
            const no = nos[id];
            if (!no) continue;
            if (!await animarFocoDestino(no, 3.1, 440, token)) return;
            if (!await esperarMapa(120, token)) return;
            animarSurgimentoSimbolo(no);
            if (!await esperarMapa(680, token)) return;
        }
        await animarFocoDestino(atual, ZOOM_INICIAL_MAPA, 520, token);
    } catch (erro) {
        console.error("Não foi possível preparar a folha das memórias:", erro);
        try {
            mapaTeia = mapaTeia && Array.isArray(mapaTeia.nos) && mapaTeia.nos.length ? mapaTeia : criarMapaInicial();
            if (!mapaTeia.nos.some(no => no.id === "inicio")) mapaTeia = criarMapaInicial();
            if (!mapaTeia.posicao) mapaTeia.posicao = "inicio";
            painelTeia.hidden = false;
            desenharTeia();
            const atual = mapaTeia.nos.find(no => no.id === mapaTeia.posicao) || mapaTeia.nos[0];
            visaoMapa = areaFocoMapa(atual, ZOOM_INICIAL_MAPA);
            aplicarVisaoMapa();
            mensagemTeia.textContent = "O mapa abriu em modo seguro. Clique em um ponto ligado por tracejado para continuar.";
            const folhaSegura = document.querySelector(".folha-mapa-sombra");
            const mapaSeguro = document.querySelector(".folha-mapa");
            if (folhaSegura) { folhaSegura.classList.remove("entrando"); folhaSegura.style.animation = "none"; folhaSegura.style.opacity = "1"; folhaSegura.style.transform = "none"; }
            if (mapaSeguro) { mapaSeguro.classList.remove("mascara-rasgada"); mapaSeguro.style.maskImage = "none"; mapaSeguro.style.webkitMaskImage = "none"; }
        } catch (erroInterno) {
            console.error(erroInterno);
            painelTeia.hidden = false;
            mensagemTeia.textContent = "Não foi possível carregar o mapa. Recarregue a página (Ctrl+F5).";
        }
    }
}
function confirmarCafe(texto) {
    return new Promise(resolve => {
        const dialogo = document.createElement("dialog");
        dialogo.className = "confirmacao-cafe";
        const mensagem = document.createElement("p");
        mensagem.textContent = texto;
        const botoes = document.createElement("div");
        ["Sim", "Não"].forEach((opcao, indice) => {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = opcao;
            botao.addEventListener("click", () => dialogo.close(indice === 0 ? "sim" : "nao"));
            botoes.appendChild(botao);
        });
        dialogo.append(mensagem, botoes);
        document.body.appendChild(dialogo);
        dialogo.addEventListener("close", () => {
            const confirmado = dialogo.returnValue === "sim";
            dialogo.remove();
            resolve(confirmado);
        }, { once: true });
        dialogo.showModal();
    });
}
function podeUsarItemMapa(nomeItem) {
    if (bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
        instrucaoInventario.textContent = "Termine a ação atual antes de usar " + nomeItem + ".";
        return false;
    }
    return true;
}
async function usarLivroAntigo() {
    if (quantidadeLivroAntigo <= 0 || !podeUsarItemMapa("o Livro antigo")) return;
    if (!await confirmarCafe("consumir item?   SIM/  NÃO   ganha +2Niveis")) return;
    definirQuantidadeItemMapa("livroAntigo", quantidadeLivroAntigo - 1);
    alterarDiscernimento(2);
    painelInventario.hidden = true;
}
async function usarCogumelo() {
    if (quantidadeCogumelo <= 0 || !podeUsarItemMapa("o Pequeno cogumelo")) return;
    if (!await confirmarCafe("consumir esse item? SIM/ NÃO , +10 niveis")) return;
    definirQuantidadeItemMapa("cogumelo", quantidadeCogumelo - 1);
    alterarDiscernimento(10);
    painelInventario.hidden = true;
}
async function venderEspadaAntiga() {
    if (quantidadeEspadaAntiga <= 0 || !podeUsarItemMapa("a Antiga espada")) return;
    if (!await confirmarCafe("tem certeza q deseja vender este item? SIM/NÃO ganha +5 moedas")) return;
    definirQuantidadeItemMapa("espadaAntiga", quantidadeEspadaAntiga - 1);
    alterarRiqueza(5);
    painelInventario.hidden = true;
}
async function usarCafe() {
    if (!quantidadeCafe) return;
    if (partidaEncerrada || bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
        instrucaoInventario.textContent = "Termine a ação atual antes de usar o Café.";
        return;
    }
    if (cafePendente) {
        instrucaoInventario.textContent = "Já existe um Café preparado para a próxima exploração.";
        return;
    }
    if (!await confirmarCafe("Preparar um Café para a próxima rodada? Consumir?")) return;
    quantidadeCafe--;
    cafePendente = true;
    localStorage.setItem("quantidadeCafe", quantidadeCafe);
    localStorage.setItem("cafePendente", "true");
    painelInventario.hidden = true;
}
function abrirDjavu() {
    if (!quantidadeDjavu) return;
    cancelarTourMapa();
    if (partidaEncerrada || bloqueio || cartaCAtiva || aguardandoQuartaCarta || visaoAtiva) {
        instrucaoInventario.textContent = "Termine a ação atual antes de usar o Djavu.";
        return;
    }
    mapaTeia = carregarTeia();
    modoDjavu = true;
    djavuConcluido = false;
    painelInventario.hidden = true;
    painelTeia.hidden = true;
    void painelTeia.offsetWidth;
    painelTeia.hidden = false;
    desenharTeia();
    const nos = Object.fromEntries(mapaTeia.nos.map(no => [no.id, no]));
    focarMapa(nos[mapaTeia.posicao] || nos.inicio);
    mensagemTeia.textContent = mapaTeia.nos.some(no => no.tipo === "memoria" && no.carta !== "cristalBruxa" && no.recuperada && !no.restaurada)
        ? "Escolha uma memória já recuperada para restaurá-la."
        : "Não há memórias recuperadas disponíveis para restaurar.";
}
function restaurarMemoriaDjavu(no) {
    if (!modoDjavu || djavuConcluido || !quantidadeDjavu || no.carta === "cristalBruxa" || !no.recuperada || no.restaurada) return;
    no.restaurada = true;
    no.recuperada = false;
    quantidadeDjavu--;
    localStorage.setItem("quantidadeDjavu", quantidadeDjavu);
    salvarMapa();
    djavuConcluido = true;
    desenharTeia();
    mensagemTeia.textContent = "Memória de " + memoriasDasCartas[no.carta].nome + " restaurada. Visite o símbolo para recuperá-la novamente.";
}
continuarTeia.addEventListener("click", () => {
    if (modoDjavu) return;
    cancelarTourMapa();
    painelTeia.hidden = true;
    sessionStorage.removeItem("exploracaoPendente");
    reiniciarTabuleiroSemRecarga();
});
fecharDjavu.addEventListener("click", () => {
    if (!modoDjavu) return;
    cancelarTourMapa();
    modoDjavu = false;
    painelTeia.hidden = true;
});
teiaInicializada = true;
if (JOGO_EM_ANDAMENTO) {
    processarMemoriasTeiaPendentes();
    try {
        const fluxoSubstituicao = JSON.parse(sessionStorage.getItem("mapaAposSubstituicao") || "null");
        if (fluxoSubstituicao && Number.isFinite(fluxoSubstituicao.passos)) {
            partidaEncerrada = true;
            if (filaNotificacoes.length > 0) {
                const notificacao = filaNotificacoes.shift();
                molduraNivel.src = "imagens/moldura-amaldicoado.png";
                cartaDesbloqueada.src = notificacao.imagem;
                if (notificacao.html) efeitoDesbloqueio.innerHTML = notificacao.texto;
                else efeitoDesbloqueio.textContent = notificacao.texto;
                notificacaoNivel.style.display = "flex";
            } else if (!obterSubstituicaoPendente()) concluirFluxoPartida();
        }
    } catch (erro) { sessionStorage.removeItem("mapaAposSubstituicao"); }
    try {
        const exploracaoSalva = JSON.parse(sessionStorage.getItem("exploracaoPendente") || "null");
        if (exploracaoSalva?.versao === 4 || exploracaoSalva?.versao === 3) {
            partidaEncerrada = true;
            if (painelTeia.hidden) abrirMapaExploracao(true);
        } else if (exploracaoSalva) sessionStorage.removeItem("exploracaoPendente");
    } catch (erro) { sessionStorage.removeItem("exploracaoPendente"); }
}

let transicaoTabuleiroAtiva = false;

async function animarEntradaTabuleiro() {
    const tabuleiro = document.querySelector("#game-board");
    const cartasEntrada = [...tabuleiro.querySelectorAll(".card")];
    tabuleiro.classList.remove("tabuleiro-aguardando");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !cartasEntrada[0]?.animate) return;
    transicaoTabuleiroAtiva = true;
    previaInicialAtiva = true;
    const linhas = [...new Set(cartasEntrada.map(carta => carta.offsetTop))].sort((a, b) => a - b);
    const animacoes = cartasEntrada.map(carta => {
        const linha = linhas.indexOf(carta.offsetTop);
        const direcao = linha % 2 === 0 ? -1 : 1;
        const coluna = [...tabuleiro.children].indexOf(carta) % Math.max(1, Math.round(cartasEntrada.length / linhas.length));
        return carta.animate([
            { transform: `translateX(${direcao * Math.min(innerWidth * 0.8, 850)}px) rotate(${direcao * 8}deg)`, opacity: 0 },
            { transform: `translateX(${-direcao * 9}px) rotate(${-direcao * 1}deg)`, opacity: 1, offset: 0.78 },
            { transform: "translateX(0) rotate(0)", opacity: 1 }
        ], { duration: 440, delay: Math.min(240, linha * 38 + coluna * 16), easing: "cubic-bezier(.18,.72,.25,1)", fill: "both" });
    });
    await Promise.all(animacoes.map(animacao => animacao.finished.catch(() => {})));
    animacoes.forEach(animacao => animacao.cancel());
    transicaoTabuleiroAtiva = false;
}

function dissolverTabuleiro() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (painelCombo) painelCombo.classList.remove("combo-em-dissolucao");
        atualizarCombo(false);
        return Promise.resolve();
    }
    const cartasAtuais = [...document.querySelectorAll("#game-board .card")];
    const fragmentos = [];
    cartasAtuais.forEach((carta, indice) => {
        const caixa = carta.getBoundingClientRect();
        if (!caixa.width || !caixa.height || caixa.right < 0 || caixa.left > innerWidth || caixa.bottom < 0 || caixa.top > innerHeight) return;
        const imagem = carta.querySelector("img");
        let x = caixa.left, y = caixa.top, w = caixa.width, h = caixa.height;
        if (imagem?.complete && imagem.naturalWidth) {
            const proporcao = Math.min(w / imagem.naturalWidth, h / imagem.naturalHeight);
            const largura = imagem.naturalWidth * proporcao, altura = imagem.naturalHeight * proporcao;
            x += (w - largura) / 2; y += (h - altura) / 2; w = largura; h = altura;
        }
        for (let linha = 0; linha < 7; linha++) for (let coluna = 0; coluna < 5; coluna++) {
            fragmentos.push({ carta, imagem: imagem?.complete && imagem.naturalWidth ? imagem : null,
                x: x + coluna * w / 5, y: y + linha * h / 7, w: w / 5, h: h / 7,
                sx: coluna / 5, sy: linha / 7, sw: 1 / 5, sh: 1 / 7,
                vx: (Math.random() - 0.5) * 95, vy: -20 - Math.random() * 85,
                giro: (Math.random() - 0.5) * 2, atraso: Math.random() * 0.24 + (indice % 6) * 0.012 });
        }
    });

    // O combo também se desintegra junto com as cartas; quanto maior o combo, mais brilho e faíscas.
    const fragmentosCombo = [];
    const faiscasCombo = [];
    let infoCombo = null;
    const comboFinal = combo;
    if (painelCombo && comboFinal >= 2 && getComputedStyle(painelCombo).display !== "none") {
        const caixa = painelCombo.getBoundingClientRect();
        if (caixa.width > 0 && caixa.height > 0) {
            const estilo = getComputedStyle(painelCombo);
            const cor = (estilo.getPropertyValue("--combo-cor") || "").trim() || "#f0c96a";
            const intensidade = Math.min(Math.max(comboFinal - 2, 0), 12);
            const brilho = 14 + intensidade * 2;
            const olho = painelCombo.querySelector("img");
            const caixaOlho = olho?.getBoundingClientRect();
            const caixaTexto = valorCombo.getBoundingClientRect();
            infoCombo = {
                x: caixa.left, y: caixa.top, w: caixa.width, h: caixa.height,
                cor, combo: comboFinal, intensidade, brilho,
                fontSize: parseFloat(estilo.fontSize) || 48,
                fontFamily: estilo.fontFamily || "Georgia, serif",
                fontWeight: estilo.fontWeight || "900",
                texto: valorCombo.textContent || (comboFinal + "x"),
                olho: olho?.complete && olho.naturalWidth ? olho : null,
                olhoX: (caixaOlho?.left ?? caixa.left) - caixa.left,
                olhoY: (caixaOlho?.top ?? caixa.top) - caixa.top,
                olhoW: caixaOlho?.width ?? 0,
                olhoH: caixaOlho?.height ?? 0,
                textoX: (caixaTexto?.left ?? caixa.left) - caixa.left,
                textoY: (caixaTexto?.top ?? caixa.top) - caixa.top,
                textoH: caixaTexto?.height ?? caixa.height
            };
            const colunas = 6, linhas = 3;
            for (let linha = 0; linha < linhas; linha++) for (let coluna = 0; coluna < colunas; coluna++) {
                fragmentosCombo.push({
                    x: caixa.left + coluna * caixa.width / colunas,
                    y: caixa.top + linha * caixa.height / linhas,
                    w: caixa.width / colunas, h: caixa.height / linhas,
                    vx: (Math.random() - 0.5) * (70 + intensidade * 10),
                    vy: -32 - Math.random() * (70 + intensidade * 9),
                    giro: (Math.random() - 0.5) * 1.8,
                    atraso: Math.random() * 0.18
                });
            }
            const quantidadeFaiscas = 8 + intensidade * 3;
            for (let i = 0; i < quantidadeFaiscas; i++) {
                const angulo = -Math.PI * (0.08 + Math.random() * 0.84);
                const velocidade = 45 + Math.random() * (75 + intensidade * 12);
                const lado = Math.random() < 0.5 ? -1 : 1;
                faiscasCombo.push({
                    x: caixa.left + Math.random() * caixa.width,
                    y: caixa.top + Math.random() * caixa.height,
                    vx: Math.cos(angulo) * velocidade * lado,
                    vy: Math.sin(angulo) * velocidade - 18,
                    raio: 1.2 + Math.random() * (1.8 + intensidade * 0.2),
                    atraso: Math.random() * 0.2,
                    cor: Math.random() < 0.35 ? "#fff3c9" : cor
                });
            }
        }
    }
    if (!fragmentos.length && !fragmentosCombo.length) {
        atualizarCombo(false);
        return Promise.resolve();
    }
    const canvas = document.createElement("canvas");
    canvas.className = "canvas-dissolucao";
    if (infoCombo) {
        canvas.dataset.combo = String(infoCombo.combo);
        canvas.dataset.comboBrilho = String(infoCombo.brilho);
        canvas.dataset.comboCor = infoCombo.cor;
        canvas.dataset.comboFragmentos = String(fragmentosCombo.length);
        canvas.dataset.comboFaiscas = String(faiscasCombo.length);
    }
    const escala = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * escala); canvas.height = Math.round(innerHeight * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) { atualizarCombo(false); return Promise.resolve(); }
    ctx.scale(escala, escala);
    document.body.appendChild(canvas);
    if (infoCombo && painelCombo) painelCombo.classList.add("combo-em-dissolucao");
    const corComAlfa = (cor, alfa) => {
        const hex = /^#([0-9a-f]{6})$/i.exec(String(cor || "").trim());
        if (!hex) return `rgba(240, 201, 106, ${alfa})`;
        const n = parseInt(hex[1], 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
    };
    return new Promise(resolve => {
        let inicio;
        function quadro(agora) {
            if (!canvas.isConnected) { resolve(); return; }
            if (inicio === undefined) inicio = agora;
            const tempo = Math.min(1, (agora - inicio) / 830);
            ctx.clearRect(0, 0, innerWidth, innerHeight);
            fragmentos.forEach(p => {
                const t = Math.max(0, Math.min(1, (tempo - p.atraso) / (1 - p.atraso)));
                if (t >= 1) return;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - t * 1.15);
                ctx.translate(p.x + p.w / 2 + p.vx * t, p.y + p.h / 2 + p.vy * t);
                ctx.rotate(p.giro * t);
                const w = p.w * (1 - t * 0.65), h = p.h * (1 - t * 0.65);
                if (p.imagem) {
                    const iw = p.imagem.naturalWidth, ih = p.imagem.naturalHeight;
                    ctx.drawImage(p.imagem, p.sx * iw, p.sy * ih, p.sw * iw, p.sh * ih, -w / 2, -h / 2, w, h);
                } else {
                    ctx.fillStyle = "#444"; ctx.fillRect(-w / 2, -h / 2, w, h);
                }
                if (t > 0.05 && t < 0.8) {
                    ctx.globalAlpha = Math.sin(t / 0.8 * Math.PI) * 0.7;
                    ctx.fillStyle = "#ff9c36";
                    ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h * 0.12));
                }
                ctx.restore();
            });

            if (infoCombo) {
                // Halo central: cresce e fica mais intenso conforme o combo.
                const tHalo = Math.min(1, tempo / 0.6);
                if (tHalo < 1) {
                    const cx = infoCombo.x + infoCombo.w / 2;
                    const cy = infoCombo.y + infoCombo.h / 2;
                    const raioBase = Math.max(infoCombo.w, infoCombo.h) * 0.62;
                    const raio = raioBase * (0.9 + infoCombo.intensidade * 0.06) * (1 + tHalo * 0.95);
                    const alfa = (1 - tHalo) * (0.26 + infoCombo.intensidade * 0.035);
                    const gradiente = ctx.createRadialGradient(cx, cy, 0, cx, cy, raio);
                    gradiente.addColorStop(0, corComAlfa(infoCombo.cor, alfa));
                    gradiente.addColorStop(0.45, corComAlfa(infoCombo.cor, alfa * 0.5));
                    gradiente.addColorStop(1, corComAlfa(infoCombo.cor, 0));
                    ctx.save();
                    ctx.globalCompositeOperation = "lighter";
                    ctx.fillStyle = gradiente;
                    ctx.fillRect(cx - raio, cy - raio, raio * 2, raio * 2);
                    ctx.restore();
                }
                // Faíscas do combo.
                const brilhoFaisca = infoCombo.brilho + 6;
                faiscasCombo.forEach(f => {
                    const t = Math.max(0, Math.min(1, (tempo - f.atraso) / (1 - f.atraso)));
                    if (t >= 1) return;
                    ctx.save();
                    ctx.globalCompositeOperation = "lighter";
                    ctx.globalAlpha = Math.max(0, 1 - t) * (0.55 + infoCombo.intensidade * 0.035);
                    ctx.fillStyle = f.cor;
                    ctx.shadowColor = f.cor;
                    ctx.shadowBlur = brilhoFaisca * (1 - t * 0.4);
                    ctx.beginPath();
                    ctx.arc(f.x + f.vx * t, f.y + f.vy * t - 18 * t * t, f.raio * (1 - t * 0.55), 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                });
                // Fragmentos do combo (ícone + texto) sobre o mesmo canvas das cartas.
                fragmentosCombo.forEach(p => {
                    const t = Math.max(0, Math.min(1, (tempo - p.atraso) / (1 - p.atraso)));
                    if (t >= 1) return;
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, 1 - t * 1.08);
                    ctx.translate(p.x + p.w / 2 + p.vx * t, p.y + p.h / 2 + p.vy * t);
                    ctx.rotate(p.giro * t);
                    const w = p.w * (1 - t * 0.55), h = p.h * (1 - t * 0.55);
                    ctx.beginPath();
                    ctx.rect(-w / 2, -h / 2, w, h);
                    ctx.clip();
                    ctx.translate(-p.w / 2, -p.h / 2);
                    ctx.translate(-(p.x - infoCombo.x), -(p.y - infoCombo.y));
                    const brilhoFragmento = infoCombo.brilho * (1.25 + infoCombo.intensidade * 0.08) * (1 - t * 0.3);
                    if (infoCombo.olho) {
                        ctx.shadowColor = infoCombo.cor;
                        ctx.shadowBlur = brilhoFragmento;
                        ctx.drawImage(infoCombo.olho, infoCombo.olhoX, infoCombo.olhoY, infoCombo.olhoW, infoCombo.olhoH);
                        ctx.shadowBlur = 0;
                    }
                    ctx.font = `${infoCombo.fontWeight} ${infoCombo.fontSize}px ${infoCombo.fontFamily}`;
                    ctx.textAlign = "left";
                    ctx.textBaseline = "middle";
                    ctx.fillStyle = infoCombo.cor;
                    ctx.shadowColor = infoCombo.cor;
                    ctx.shadowBlur = brilhoFragmento;
                    ctx.fillText(infoCombo.texto, infoCombo.textoX, infoCombo.textoY + infoCombo.textoH / 2);
                    ctx.restore();
                });
            }
            if (tempo < 1) requestAnimationFrame(quadro);
            else {
                canvas.remove();
                if (painelCombo) painelCombo.classList.remove("combo-em-dissolucao");
                atualizarCombo(false);
                resolve();
            }
        }
        requestAnimationFrame(quadro);
        cartasAtuais.forEach(carta => carta.classList.add("carta-em-dissolucao"));
    });
}

function reiniciarTabuleiroSemRecarga() {
    const tabuleiro = document.querySelector("#game-board");
    tabuleiro.classList.add("tabuleiro-aguardando");
    painelTeia.hidden = true;
    sessionStorage.removeItem("mapaAposSubstituicao");
    previaInicialAtiva = true;
    partidaEncerrada = false;
    bloqueio = false;
    primeiraCarta = segundaCarta = cartaOriginalA = cartaOriginalB = cartaTerceira = null;
    cartasInfantariaReveladas = [];
    cartaCAtiva = aguardandoQuartaCarta = false;
    paresEncontrados = erros = bonusFogueira = bonusCombinacao = 0;
    vidaPerdidaNaPartida = false;
    ganhoDiscernimentoPartida = 0;
    acertosRegistrados.length = 0;
    visaoAtiva = visaoUsadaNaPartida = bonusMoedaCombo = false;
    usosVisao = 1;
    atualizarIconeVisao();
    habilidadeCartaC.disponivel = true;
    botaoCartaC.style.display = botaoAceitarErro.style.display = "none";
    painelLoja.style.display = "none";
    contador.querySelector("span").textContent = "0";
    contadorErros.textContent = "0";
    atualizarCombo(false);
    reiniciarSistemaVida();
    Object.entries(efeitosCartas).forEach(([nome, dados]) => {
        if (!dados.desbloqueada || !dados.efeitos.includes("adicao") || adicoesAplicadas.includes(nome)) return;
        gruposCampo.push({ id: `adicao-${nome}`, simbolo: nome, quantidade: dados.quantidade || 2 });
        adicoesAplicadas.push(nome);
    });
    sincronizarSimbolos();
    salvarInventario();
    const distribuicao = gruposCampo.flatMap(grupo => Array(grupo.quantidade).fill(grupo));
    for (let i = distribuicao.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [distribuicao[i], distribuicao[j]] = [distribuicao[j], distribuicao[i]];
    }
    tabuleiro.replaceChildren(...distribuicao.map(grupo => {
        const carta = document.createElement("div");
        carta.className = "card";
        carta.dataset.simbolo = grupo.simbolo;
        carta.dataset.grupo = grupo.id;
        carta.addEventListener("click", virarCarta);
        return carta;
    }));
    cartas = document.querySelectorAll("#game-board .card");
    animarEntradaTabuleiro().then(mostrarPreviaInicial);
}

function mostrarPreviaInicial() {
    if (partidaEncerrada || !cartas.length) {
        previaInicialAtiva = false;
        atualizarDicaLampada();
        return;
    }
    const imagensPrevia = [...cartas].map(carta => {
        const imagem = document.createElement("img");
        imagem.src = "imagens/" + carta.dataset.simbolo + ".png";
        imagem.className = "visao-preview";
        imagem.style.opacity = "1";
        imagem.style.animation = "none";
        carta.appendChild(imagem);
        return imagem;
    });
    Promise.all(imagensPrevia.map(imagem => imagem.decode ? imagem.decode().catch(() => {}) : Promise.resolve()))
        .then(() => requestAnimationFrame(() => {
            setTimeout(() => {
                imagensPrevia.forEach(imagem => {
                    imagem.style.removeProperty("animation");
                    imagem.classList.add("fechar-previa-inicial");
                });
                const duracaoFechamento = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260;
                setTimeout(() => {
                    imagensPrevia.forEach(imagem => imagem.remove());
                    previaInicialAtiva = false;
                    atualizarDicaLampada();
                }, duracaoFechamento);
            }, 2000);
        }));
}
window.addEventListener("load", () => {
    if (JOGO_EM_ANDAMENTO && !partidaEncerrada) animarEntradaTabuleiro().then(mostrarPreviaInicial);
}, { once: true });
// Aviso único ao voltar de uma run com itens entregues pelo Anjo.
if (JOGO_EM_ANDAMENTO) try {
    const avisoAnjo = JSON.parse(sessionStorage.getItem(CHAVE_AVISO_ANJO) || "null");
    if (Array.isArray(avisoAnjo) && avisoAnjo.length) {
        sessionStorage.removeItem(CHAVE_AVISO_ANJO);
        mostrarDialogoAssetTeia(
            "Anjo",
            "imagens/assets-anjo.svg",
            "O Anjo cumpriu a promessa. Chegou com você: " + avisoAnjo.join(", ") + "."
        );
    }
} catch (erro) { sessionStorage.removeItem(CHAVE_AVISO_ANJO); }
alert("Eles estão de olho em você");
