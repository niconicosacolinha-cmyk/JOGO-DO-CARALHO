/* ============================================================
   MENU PRINCIPAL, SAVES EM 3 SLOTS E DESAFIOS
   Este arquivo roda antes de scripts.js. Ele decide se a página
   abre no menu ou direto no jogo (quando há um save sendo iniciado
   ou recarregado) e mantém cada slot isolado no LocalStorage.
   ============================================================ */
(function () {
    "use strict";

    const TOTAL_SLOTS = 3;
    const PREFIXO_SLOT = "saveSlot";
    const CHAVE_ATIVO = "saveAtivo";
    const CHAVE_VERSAO = "saveSlotsVersao";
    const CHAVE_INICIAR = "menuIniciarJogo";
    const CHAVE_ORIGEM_SESSAO = "menuOrigemSessao";
    const CHAVE_SESSAO_JOGO = "menuSessaoJogo";
    const CHAVE_AVISO_MIGRACAO = "menuMigracaoSlot1";
    const VERSAO_SLOTS = 1;
    const CHAVES_META = new Set([
        CHAVE_ATIVO,
        CHAVE_VERSAO,
        PREFIXO_SLOT + "1",
        PREFIXO_SLOT + "2",
        PREFIXO_SLOT + "3"
    ]);

    function normalizarSlot(valor) {
        const numero = Number(valor);
        return Number.isInteger(numero) && numero >= 1 && numero <= TOTAL_SLOTS ? numero : null;
    }
    function chaveSlot(numero) {
        return PREFIXO_SLOT + numero;
    }
    function ehChaveMeta(chave) {
        return CHAVES_META.has(chave) || /^saveSlot[1-3]$/.test(chave);
    }

    function lerSlot(numero) {
        const slot = normalizarSlot(numero);
        if (!slot) return null;
        try {
            const bruto = localStorage.getItem(chaveSlot(slot));
            if (!bruto) return null;
            const snapshot = JSON.parse(bruto);
            if (!snapshot || typeof snapshot !== "object") return null;
            if (!snapshot.dados || typeof snapshot.dados !== "object" || Array.isArray(snapshot.dados)) return null;
            return snapshot;
        } catch (erro) {
            return null;
        }
    }

    function coletarDadosJogo() {
        const dados = {};
        for (let i = 0; i < localStorage.length; i++) {
            const chave = localStorage.key(i);
            if (!chave || ehChaveMeta(chave)) continue;
            const valor = localStorage.getItem(chave);
            if (valor !== null) dados[chave] = valor;
        }
        return dados;
    }

    function removerDadosJogo() {
        const chaves = [];
        for (let i = 0; i < localStorage.length; i++) {
            const chave = localStorage.key(i);
            if (chave && !ehChaveMeta(chave)) chaves.push(chave);
        }
        chaves.forEach(chave => localStorage.removeItem(chave));
    }

    function temDadosJogo() {
        for (let i = 0; i < localStorage.length; i++) {
            const chave = localStorage.key(i);
            if (chave && !ehChaveMeta(chave)) return true;
        }
        return false;
    }

    function escreverDadosJogo(dados) {
        if (!dados || typeof dados !== "object") return;
        Object.entries(dados).forEach(([chave, valor]) => {
            if (ehChaveMeta(chave) || typeof valor !== "string") return;
            localStorage.setItem(chave, valor);
        });
    }

    function inteiro(valor) {
        const numero = Number(valor);
        return Number.isFinite(numero) ? Math.trunc(numero) : 0;
    }

    function resumirDados(dados) {
        const d = dados || {};
        const vidasExtras = Math.max(0, inteiro(d.vidasExtrasCompradas ?? (d.vidaExtraComprada === "true" ? 1 : 0)));
        const vidasBonus = Math.max(0, inteiro(d.vidasBonus));
        return {
            nivel: inteiro(d.nivel),
            moedas: Math.max(0, inteiro(d.moedas)),
            vidasExtras,
            vidasBonus,
            vidasBase: 3 + vidasExtras,
            vidasTotal: 3 + vidasExtras + vidasBonus,
            vitorias: Math.max(0, inteiro(d.vitorias)),
            semLanterna: Math.max(0, inteiro(d.desafioTotalMoedas)),
            perfect: Math.max(0, inteiro(d.desafioTotalPerfect)),
            semCartaC: Math.max(0, inteiro(d.desafioTotalNiveis))
        };
    }

    function criarSnapshot(dados, anterior) {
        const agora = new Date().toISOString();
        return {
            versao: 1,
            criadoEm: (anterior && anterior.criadoEm) || agora,
            salvoEm: agora,
            resumo: resumirDados(dados),
            dados: { ...(dados || {}) }
        };
    }

    function gravarSlot(numero, snapshot) {
        const slot = normalizarSlot(numero);
        if (!slot) return;
        localStorage.setItem(chaveSlot(slot), JSON.stringify(snapshot));
    }

    function salvarSlotAtual(numero) {
        const slot = normalizarSlot(numero);
        if (!slot) return null;
        const snapshot = criarSnapshot(coletarDadosJogo(), lerSlot(slot));
        gravarSlot(slot, snapshot);
        return snapshot;
    }

    function definirInicioNoJogo(slot) {
        localStorage.setItem(CHAVE_ATIVO, String(slot));
        sessionStorage.setItem(CHAVE_INICIAR, String(slot));
        sessionStorage.setItem(CHAVE_SESSAO_JOGO, String(slot));
    }

    /* Decide, antes de scripts.js carregar, se o jogo abre ou se o menu aparece. */
    function inicializarArmazenamento() {
        const slotDoFlag = normalizarSlot(sessionStorage.getItem(CHAVE_INICIAR));
        if (slotDoFlag) {
            const snapshot = lerSlot(slotDoFlag);
            if (snapshot) {
                if (!temDadosJogo()) escreverDadosJogo(snapshot.dados);
                localStorage.setItem(CHAVE_ATIVO, String(slotDoFlag));
                localStorage.setItem(CHAVE_VERSAO, String(VERSAO_SLOTS));
                sessionStorage.setItem(CHAVE_SESSAO_JOGO, String(slotDoFlag));
                sessionStorage.removeItem(CHAVE_INICIAR);
                sessionStorage.removeItem(CHAVE_ORIGEM_SESSAO);
                return { jogoAtivo: true, slot: slotDoFlag, progressoSalvo: null };
            }
            sessionStorage.removeItem(CHAVE_INICIAR);
        }

        const versao = localStorage.getItem(CHAVE_VERSAO);
        const slotAnterior = normalizarSlot(localStorage.getItem(CHAVE_ATIVO));
        const snapshotAnterior = slotAnterior ? lerSlot(slotAnterior) : null;
        let progressoSalvo = null;

        if (slotAnterior) {
            // Recarregar a página no meio da partida mantém o jogo aberto.
            // Abrir o site numa sessão nova sempre mostra o menu inicial.
            const mesmaSessao = sessionStorage.getItem(CHAVE_SESSAO_JOGO) === String(slotAnterior);
            if (snapshotAnterior) {
                if (!temDadosJogo()) escreverDadosJogo(snapshotAnterior.dados);
                if (mesmaSessao) {
                    salvarSlotAtual(slotAnterior);
                    return { jogoAtivo: true, slot: slotAnterior, progressoSalvo: null };
                }
                salvarSlotAtual(slotAnterior);
                progressoSalvo = slotAnterior;
                sessionStorage.removeItem(CHAVE_SESSAO_JOGO);
            } else if (temDadosJogo()) {
                // O snapshot sumiu, mas o estado vivo continua íntegro: recria o save do slot.
                gravarSlot(slotAnterior, criarSnapshot(coletarDadosJogo(), null));
                if (mesmaSessao) {
                    return { jogoAtivo: true, slot: slotAnterior, progressoSalvo: null };
                }
                progressoSalvo = slotAnterior;
                sessionStorage.removeItem(CHAVE_SESSAO_JOGO);
            } else {
                sessionStorage.removeItem(CHAVE_SESSAO_JOGO);
            }
        } else if (!versao) {
            // Primeira abertura depois da atualização: preserva o progresso antigo no Save 1.
            const existeSlot = [1, 2, 3].some(numero => lerSlot(numero));
            if (!existeSlot && temDadosJogo()) {
                gravarSlot(1, criarSnapshot(coletarDadosJogo(), null));
                sessionStorage.setItem(CHAVE_AVISO_MIGRACAO, "1");
            }
        }

        localStorage.setItem(CHAVE_VERSAO, String(VERSAO_SLOTS));
        removerDadosJogo();
        localStorage.removeItem(CHAVE_ATIVO);
        return { jogoAtivo: false, slot: null, progressoSalvo };
    }

    function iniciarNovoJogo(numero) {
        const slot = normalizarSlot(numero);
        if (!slot) return false;
        sessionStorage.clear();
        removerDadosJogo();
        gravarSlot(slot, criarSnapshot({}, null));
        definirInicioNoJogo(slot);
        location.reload();
        return true;
    }

    function carregarSlot(numero) {
        const slot = normalizarSlot(numero);
        const snapshot = slot ? lerSlot(slot) : null;
        if (!slot || !snapshot) return false;
        const mesmaSessao = sessionStorage.getItem(CHAVE_ORIGEM_SESSAO) === String(slot);
        if (mesmaSessao) sessionStorage.removeItem(CHAVE_ORIGEM_SESSAO);
        else sessionStorage.clear();
        removerDadosJogo();
        escreverDadosJogo(snapshot.dados);
        definirInicioNoJogo(slot);
        location.reload();
        return true;
    }

    /* Usado por zerarJogoCompleto(): o estado recém-montado (itens do Anjo, etc.)
       vira um novo save no slot e o jogo recarrega direto nele. */
    function criarSnapshotNovoJogoComDadosAtuais(numero) {
        const slot = normalizarSlot(numero);
        if (!slot) return false;
        const dados = coletarDadosJogo();
        gravarSlot(slot, criarSnapshot(dados, lerSlot(slot)));
        removerDadosJogo();
        definirInicioNoJogo(slot);
        sessionStorage.removeItem(CHAVE_ORIGEM_SESSAO);
        location.reload();
        return true;
    }

    function marcarInicioNoJogo() {
        const slot = normalizarSlot(localStorage.getItem(CHAVE_ATIVO));
        if (!slot || !lerSlot(slot)) return false;
        sessionStorage.setItem(CHAVE_INICIAR, String(slot));
        return true;
    }

    function voltarAoMenu() {
        const slot = normalizarSlot(localStorage.getItem(CHAVE_ATIVO));
        if (slot) {
            // Não sobrescreve um snapshot válido se, por algum motivo, não houver estado vivo.
            if (temDadosJogo() || !lerSlot(slot)) {
                gravarSlot(slot, criarSnapshot(coletarDadosJogo(), lerSlot(slot)));
            }
            sessionStorage.setItem(CHAVE_ORIGEM_SESSAO, String(slot));
        }
        removerDadosJogo();
        localStorage.removeItem(CHAVE_ATIVO);
        sessionStorage.removeItem(CHAVE_INICIAR);
        sessionStorage.removeItem(CHAVE_SESSAO_JOGO);
        location.reload();
        return true;
    }

    const estadoBoot = inicializarArmazenamento();

    window.MenuSaves = {
        TOTAL_SLOTS,
        jogoAtivo: estadoBoot.jogoAtivo,
        slotInicial: estadoBoot.slot,
        slotAtivo() { return normalizarSlot(localStorage.getItem(CHAVE_ATIVO)); },
        lerSlot,
        listarSlots() { return [1, 2, 3].map(numero => ({ slot: numero, snapshot: lerSlot(numero) })); },
        coletarDadosJogo,
        removerDadosJogo,
        salvarSlotAtual,
        iniciarNovoJogo,
        carregarSlot,
        criarSnapshotNovoJogoComDadosAtuais,
        marcarInicioNoJogo,
        voltarAoMenu
    };

    /* ============================================================
       INTERFACE DO MENU
       ============================================================ */
    const menuPrincipal = document.querySelector("#menu-principal");
    if (!menuPrincipal) return;

    const opcoesMenu = document.querySelector("#menu-opcoes");
    const botaoNovoJogo = document.querySelector("#menu-novo-jogo");
    const botaoCarregar = document.querySelector("#menu-carregar");
    const botaoDesafios = document.querySelector("#menu-desafios");
    const avisoMenu = document.querySelector("#menu-aviso");
    const painelMenu = document.querySelector("#menu-painel");
    const tituloPainel = document.querySelector("#menu-painel-titulo");
    const descricaoPainel = document.querySelector("#menu-painel-descricao");
    const botaoVoltarPainel = document.querySelector("#menu-painel-voltar");
    const listaSlots = document.querySelector("#menu-slots");
    const secaoDesafios = document.querySelector("#menu-secao-desafios");
    const listaDesafios = document.querySelector("#menu-lista-desafios");
    const resumoDesafios = document.querySelector("#menu-desafios-resumo");
    const mensagemMenu = document.querySelector("#menu-mensagem");
    const dialogoSobrescrever = document.querySelector("#menu-confirmar-overwrite");
    const textoSobrescrever = document.querySelector("#menu-confirmar-texto");
    const botaoCancelarSobrescrever = document.querySelector("#menu-confirmar-cancelar");
    const botaoConfirmarSobrescrever = document.querySelector("#menu-confirmar-ok");

    let modoPainel = null;
    let slotParaSobrescrever = null;

    const DESAFIOS = [
        {
            chave: "semLanterna",
            titulo: "Sem Lanterna",
            descricao: "Ganhe o jogo sem usar a lanterna.",
            recompensa: "+1 moeda",
            detalhe: "A recompensa é entregue assim que a bruxa é queimada na fogueira.",
            icone: "imagens/visao_vazia.png",
            alt: "Lanterna apagada"
        },
        {
            chave: "perfect",
            titulo: "Perfect",
            descricao: "Ganhe o jogo sem perder nenhuma vida.",
            recompensa: "+1 vida bônus",
            detalhe: "Acumulativa em vitórias seguidas sem perder vida (3 → 4 → 5). Cada dano sofrido consome apenas 1 vida bônus; as demais continuam valendo. As vidas extras compradas continuam permanentes.",
            icone: "imagens/tentativa.png",
            alt: "Caveira da vida"
        },
        {
            chave: "semCartaC",
            titulo: "Sem a Carta C",
            descricao: "Ganhe o jogo sem usar o efeito da carta C.",
            recompensa: "+2 níveis",
            detalhe: "Não clique em “ARRISCAR TERCEIRA CARTA” durante a jornada.",
            icone: "imagens/fundo.png",
            alt: "Verso de carta"
        }
    ];

    function textoMoedas(quantidade) {
        return quantidade + (quantidade === 1 ? " moeda" : " moedas");
    }

    function formatarData(iso) {
        if (!iso) return "";
        try {
            const data = new Date(iso);
            if (Number.isNaN(data.getTime())) return "";
            return data.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        } catch (erro) {
            return "";
        }
    }

    function criarElemento(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function criarChip(texto, destaque = false) {
        return criarElemento("span", "menu-slot-chip" + (destaque ? " destaque" : ""), texto);
    }

    function resumoDoSnapshot(snapshot) {
        if (!snapshot) return null;
        if (snapshot.resumo && typeof snapshot.resumo === "object") {
            return { ...resumirDados(snapshot.dados), ...snapshot.resumo };
        }
        return resumirDados(snapshot.dados);
    }

    function criarCartaoSlot(slot, modo) {
        const snapshot = lerSlot(slot);
        const resumo = resumoDoSnapshot(snapshot);
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "menu-slot " + (snapshot ? "slot-ocupado" : "slot-vazio");
        botao.dataset.slot = String(slot);
        botao.dataset.modo = modo;

        if (modo === "carregar" && !snapshot) {
            botao.disabled = true;
            botao.classList.add("slot-indisponivel");
        }

        botao.appendChild(criarElemento("span", "menu-slot-numero", "Slot 0" + slot));
        botao.appendChild(criarElemento("span", "menu-slot-nome", "Save " + slot));

        if (snapshot && resumo) {
            const chips = criarElemento("span", "menu-slot-resumo");
            chips.appendChild(criarChip("Nível " + resumo.nivel, true));
            chips.appendChild(criarChip(textoMoedas(resumo.moedas)));
            chips.appendChild(criarChip(resumo.vidasTotal + (resumo.vidasTotal === 1 ? " vida" : " vidas")));
            botao.appendChild(chips);

            const conquistas = [];
            if (resumo.perfect > 0) conquistas.push("Perfect ×" + resumo.perfect);
            if (resumo.semLanterna > 0) conquistas.push("Sem Lanterna ×" + resumo.semLanterna);
            if (resumo.semCartaC > 0) conquistas.push("Sem Carta C ×" + resumo.semCartaC);
            if (conquistas.length) {
                botao.appendChild(criarElemento("span", "menu-slot-conquistas", conquistas.join(" · ")));
            } else {
                botao.appendChild(criarElemento("span", "menu-slot-conquistas vazio", resumo.vitorias > 0 ? "Vitórias: " + resumo.vitorias : "Jornada em andamento"));
            }

            const data = formatarData(snapshot.salvoEm);
            botao.appendChild(criarElemento("span", "menu-slot-data", data ? "Salvo em " + data : "Salvo neste navegador"));

            const acao = criarElemento("span", "menu-slot-acao");
            acao.appendChild(criarElemento("span", "", modo === "novo" ? "Sobrescrever" : "Continuar jornada"));
            acao.appendChild(criarElemento("span", "menu-slot-seta", "›"));
            botao.appendChild(acao);
        } else {
            botao.appendChild(criarElemento("span", "menu-slot-estado", "Slot vazio"));
            botao.appendChild(criarElemento("span", "menu-slot-descricao", modo === "novo"
                ? "Crie um novo save e comece sua jornada aqui."
                : "Nenhuma jornada salva neste slot."));
            const acao = criarElemento("span", "menu-slot-acao");
            acao.appendChild(criarElemento("span", "", modo === "novo" ? "Criar save e iniciar" : "Indisponível"));
            if (modo === "novo") acao.appendChild(criarElemento("span", "menu-slot-seta", "›"));
            botao.appendChild(acao);
        }

        botao.addEventListener("click", () => {
            if (modo === "novo") {
                if (lerSlot(slot)) pedirConfirmacaoSobrescrita(slot);
                else iniciarNovoJogo(slot);
            } else if (modo === "carregar") {
                carregarSlot(slot);
            }
        });
        return botao;
    }

    function renderizarSlots(modo) {
        listaSlots.replaceChildren();
        for (let slot = 1; slot <= TOTAL_SLOTS; slot++) {
            listaSlots.appendChild(criarCartaoSlot(slot, modo));
        }
    }

    function somarConquistasDosSlots() {
        const totais = { semLanterna: 0, perfect: 0, semCartaC: 0, vitorias: 0 };
        for (let slot = 1; slot <= TOTAL_SLOTS; slot++) {
            const snapshot = lerSlot(slot);
            if (!snapshot) continue;
            const resumo = resumoDoSnapshot(snapshot);
            totais.semLanterna += resumo.semLanterna || 0;
            totais.perfect += resumo.perfect || 0;
            totais.semCartaC += resumo.semCartaC || 0;
            totais.vitorias += resumo.vitorias || 0;
        }
        return totais;
    }

    function renderizarDesafios() {
        const totais = somarConquistasDosSlots();
        listaDesafios.replaceChildren();
        DESAFIOS.forEach((desafio, indice) => {
            const cartao = criarElemento("article", "menu-desafio");
            cartao.dataset.desafio = desafio.chave;

            const cabecalho = criarElemento("div", "menu-desafio-cabecalho");
            const icone = criarElemento("span", "menu-desafio-icone");
            const imagem = document.createElement("img");
            imagem.src = desafio.icone;
            imagem.alt = desafio.alt;
            icone.appendChild(imagem);
            cabecalho.appendChild(icone);
            const titulos = criarElemento("div", "menu-desafio-titulos");
            titulos.appendChild(criarElemento("span", "menu-desafio-numero", "Desafio 0" + (indice + 1)));
            titulos.appendChild(criarElemento("h3", "", desafio.titulo));
            cabecalho.appendChild(titulos);
            cartao.appendChild(cabecalho);

            cartao.appendChild(criarElemento("p", "menu-desafio-descricao", desafio.descricao));
            cartao.appendChild(criarElemento("p", "menu-desafio-recompensa", "Recompensa: " + desafio.recompensa));
            cartao.appendChild(criarElemento("p", "menu-desafio-detalhe", desafio.detalhe));
            const vezes = totais[desafio.chave] || 0;
            cartao.appendChild(criarElemento("p", "menu-desafio-progresso" + (vezes > 0 ? " conquistado" : ""),
                vezes > 0 ? "Conquistado " + vezes + "× nos seus saves" : "Ainda não conquistado"));
            listaDesafios.appendChild(cartao);
        });
        resumoDesafios.textContent = totais.vitorias > 0
            ? "Nos seus saves: " + totais.vitorias + (totais.vitorias === 1 ? " vitória" : " vitórias")
                + " · Perfect ×" + totais.perfect + " · Sem Lanterna ×" + totais.semLanterna + " · Sem Carta C ×" + totais.semCartaC + "."
            : "Os desafios são avaliados a cada vitória. As recompensas ficam guardadas no save em que foram conquistadas.";
    }

    function abrirPainel(modo) {
        modoPainel = modo;
        mensagemMenu.textContent = "";
        opcoesMenu.hidden = true;
        painelMenu.hidden = false;
        avisoMenu.hidden = true;

        if (modo === "novo") {
            tituloPainel.textContent = "Novo jogo";
            descricaoPainel.textContent = "Escolha um dos três slots para criar um novo save e começar. Slots já usados pedem confirmação antes de serem substituídos.";
            listaSlots.hidden = false;
            secaoDesafios.hidden = true;
            renderizarSlots("novo");
        } else if (modo === "carregar") {
            tituloPainel.textContent = "Carregar";
            descricaoPainel.textContent = "Escolha um save com jornada para continuar de onde parou. Slots vazios ficam indisponíveis.";
            listaSlots.hidden = false;
            secaoDesafios.hidden = true;
            renderizarSlots("carregar");
        } else {
            tituloPainel.textContent = "Desafios";
            descricaoPainel.textContent = "Vença o jogo cumprindo condições especiais para ganhar recompensas extras.";
            listaSlots.hidden = true;
            secaoDesafios.hidden = false;
            renderizarDesafios();
        }
        botaoVoltarPainel.focus({ preventScroll: true });
    }

    function mostrarRaiz() {
        modoPainel = null;
        painelMenu.hidden = true;
        opcoesMenu.hidden = false;
        mensagemMenu.textContent = "";
        botaoNovoJogo.focus({ preventScroll: true });
    }

    function pedirConfirmacaoSobrescrita(slot) {
        slotParaSobrescrever = slot;
        const resumo = resumoDoSnapshot(lerSlot(slot));
        textoSobrescrever.textContent = "O Save " + slot + " já contém uma jornada"
            + (resumo ? " (nível " + resumo.nivel + ", " + textoMoedas(resumo.moedas) + ")" : "")
            + ". Iniciar um novo jogo aqui apagará esse progresso. Deseja continuar?";
        if (dialogoSobrescrever && typeof dialogoSobrescrever.showModal === "function") {
            dialogoSobrescrever.showModal();
        } else if (window.confirm(textoSobrescrever.textContent)) {
            iniciarNovoJogo(slot);
        }
    }

    function configurarEventosMenu() {
        botaoNovoJogo.addEventListener("click", () => abrirPainel("novo"));
        botaoCarregar.addEventListener("click", () => abrirPainel("carregar"));
        botaoDesafios.addEventListener("click", () => abrirPainel("desafios"));
        botaoVoltarPainel.addEventListener("click", mostrarRaiz);

        botaoCancelarSobrescrever.addEventListener("click", () => {
            slotParaSobrescrever = null;
            dialogoSobrescrever.close("cancelar");
        });
        botaoConfirmarSobrescrever.addEventListener("click", () => {
            const slot = slotParaSobrescrever;
            slotParaSobrescrever = null;
            if (dialogoSobrescrever.open) dialogoSobrescrever.close("confirmar");
            if (slot) iniciarNovoJogo(slot);
        });
        dialogoSobrescrever.addEventListener("close", () => { slotParaSobrescrever = null; });
    }

    function mostrarMenuInicial() {
        menuPrincipal.hidden = false;
        document.body.classList.add("menu-principal-aberto");
        configurarEventosMenu();
        opcoesMenu.hidden = false;
        painelMenu.hidden = true;
        if (sessionStorage.getItem(CHAVE_AVISO_MIGRACAO) === "1" && lerSlot(1)) {
            sessionStorage.removeItem(CHAVE_AVISO_MIGRACAO);
            avisoMenu.textContent = "Seu progresso anterior foi preservado no Save 1. Use Carregar para continuar.";
            avisoMenu.hidden = false;
        } else if (estadoBoot.progressoSalvo && lerSlot(estadoBoot.progressoSalvo)) {
            avisoMenu.textContent = "Seu progresso foi salvo no Save " + estadoBoot.progressoSalvo + ". Use Carregar para continuar de onde parou.";
            avisoMenu.hidden = false;
        }
    }

    if (!estadoBoot.jogoAtivo) {
        mostrarMenuInicial();
    } else {
        menuPrincipal.hidden = true;
        document.body.classList.remove("menu-principal-aberto");
    }
})();
