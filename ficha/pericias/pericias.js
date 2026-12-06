const CHAVE_PERICIAS_FICHA = "extincao_ficha_pericias";

export const ATRIBUTOS_SISTEMA = ["FOR", "DES", "VIT", "INT", "PRE"];

export const PERICIAS_SISTEMA = [
    { id: "ciencias", nome: "Ciências", atributo: "INT" },
    { id: "investigacao", nome: "Investigação", atributo: "INT" },
    { id: "medicina", nome: "Medicina", atributo: "INT" },
    { id: "sobrevivencia", nome: "Sobrevivência", atributo: "INT" },
    { id: "tatica", nome: "Tática", atributo: "INT" },
    { id: "conhecimentos_ancestrais", nome: "Conhecimentos ancestrais", atributo: "INT" },
    { id: "social", nome: "Social", atributo: "PRE" },
    { id: "intuicao", nome: "Intuição", atributo: "PRE" },
    { id: "vontade", nome: "Vontade", atributo: "PRE" },
    { id: "sorrateiridade", nome: "Sorrateiridade", atributo: "PRE" },
    { id: "iniciativa", nome: "Iniciativa", atributo: "DES" },
    { id: "pilotagem", nome: "Pilotagem", atributo: "DES" },
    { id: "pontaria", nome: "Pontaria", atributo: "DES" },
    { id: "reflexos", nome: "Reflexos", atributo: "DES" },
    { id: "luta", nome: "Luta", atributo: "FOR" },
    { id: "capacidade_fisica", nome: "Capacidade física", atributo: "FOR" },
    { id: "fortitude", nome: "Fortitude", atributo: "VIT" },
];

function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function normalizarTreino(valor) {
    return Number(valor) === 5 ? 5 : 0;
}

function normalizarAtributo(valor, fallback = "INT") {
    const candidato = String(valor ?? "").toUpperCase().trim();
    if (candidato === "AGI") return "DES";
    if (candidato === "VIG") return "VIT";
    return ATRIBUTOS_SISTEMA.includes(candidato) ? candidato : fallback;
}

function obterHabilidadeAtivaArquetipo(ficha) {
    const arqId = normalizarTexto(
        ficha?.arquetipo?.id ?? ficha?.arquetipo?.chave ?? ficha?.arquetipo?.nome ?? ""
    );
    const mec = ficha?.mecanicaArquetipo || {};

    if (arqId.includes("estrat") && Boolean(mec.acaoPreparada)) {
        return "acaoPreparada";
    }
    if (arqId.includes("vigil") && Boolean(mec.primeiraAcao)) {
        return "primeiraAcao";
    }
    return null;
}

function obterPericiasTreinadasDaVocacao(ficha) {
    const textoTreino = normalizarTexto(
        ficha?.vocacao?.periciaTreinada || ficha?.vocacao?.pericia || ""
    );
    const treinadas = new Set();

    if (!textoTreino) return treinadas;

    PERICIAS_SISTEMA.forEach((p) => {
        if (textoTreino.includes(normalizarTexto(p.nome))) {
            treinadas.add(p.id);
        }
    });

    return treinadas;
}

function lerValoresSalvosPericias() {
    try {
        const bruto = localStorage.getItem(CHAVE_PERICIAS_FICHA);
        return bruto ? JSON.parse(bruto) : {};
    } catch {
        return {};
    }
}

function salvarValoresPericias(valores) {
    try {
        localStorage.setItem(CHAVE_PERICIAS_FICHA, JSON.stringify(valores));
    } catch {
        // Ignora erro de armazenamento se indisponível
    }
}

function formatarBonusDisplay(treino, outros) {
    return String((Number(treino) || 0) + (Number(outros) || 0));
}

function montarOpcoesAtributo(atributoSelecionado) {
    return ATRIBUTOS_SISTEMA.map(
        (attr) => `<option value="${attr}" ${attr === atributoSelecionado ? "selected" : ""}>${attr}</option>`
    ).join("");
}

export async function montarModuloPericias({
                                               containerEl,
                                               ficha,
                                               obterAtributo,
                                               htmlUrl = "./pericias.html",
                                           }) {
    if (!containerEl) return;

    const urlResolvida = new URL(htmlUrl, import.meta.url);
    const resposta = await fetch(urlResolvida);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${urlResolvida.pathname}: ${resposta.status}`);
    }
    containerEl.innerHTML = await resposta.text();

    const listaPericiasEl = containerEl.querySelector("#lista-pericias");
    if (!listaPericiasEl) return;

    const treinadasVocacao = obterPericiasTreinadasDaVocacao(ficha);
    const valoresSalvos = lerValoresSalvosPericias();

    listaPericiasEl.innerHTML = "";

    const controladores = [];
    let estadoHabilidadeAplicada = false;

    PERICIAS_SISTEMA.forEach((pericia) => {
        const ehTreinadaVocacao = treinadasVocacao.has(pericia.id);
        const salvo = valoresSalvos[pericia.id] || {};
        const atributoAtual = normalizarAtributo(salvo.atributo, pericia.atributo);
        const bonusAtributoInicial = Number(obterAtributo?.(ficha, atributoAtual) ?? 0) || 0;

        const treinoPadrao = ehTreinadaVocacao ? 5 : 0;
        const treino =
            salvo.treino !== undefined && salvo.treino !== null
                ? normalizarTreino(salvo.treino)
                : treinoPadrao;
        const outrosBase = Number.isFinite(Number(salvo.outros))
            ? Number(salvo.outros)
            : bonusAtributoInicial;

        const temDestaqueTreino = treino === 5;

        const linha = document.createElement("div");
        linha.className = `linha-pericia${temDestaqueTreino ? " treinada" : ""}`;
        linha.dataset.periciaId = pericia.id;

        linha.innerHTML = `
            <div class="pericia-nome-bloco" title="${pericia.nome}">
                <span class="pericia-nome">${pericia.nome}</span>
            </div>
            <div class="pericia-atributo-bloco" title="${atributoAtual} (${bonusAtributoInicial})">
                <select
                    class="select-atributo"
                    aria-label="Atributo de ${pericia.nome}"
                >
                    ${montarOpcoesAtributo(atributoAtual)}
                </select>
            </div>
            <span class="pericia-bonus">${formatarBonusDisplay(treino, outrosBase)}</span>
            <select
                class="select-treino"
                aria-label="Treino de ${pericia.nome}"
            >
                <option value="0" ${treino === 0 ? "selected" : ""}>0</option>
                <option value="5" ${treino === 5 ? "selected" : ""}>5</option>
            </select>
            <input
                type="number"
                class="input-pericia-valor input-outros"
                value="${outrosBase}"
                aria-label="Outros de ${pericia.nome}"
            >
        `;

        const selectAtributo = linha.querySelector(".select-atributo");
        const blocoAtributo = linha.querySelector(".pericia-atributo-bloco");
        const selectTreino = linha.querySelector(".select-treino");
        const inputOutros = linha.querySelector(".input-outros");
        const spanBonus = linha.querySelector(".pericia-bonus");

        const getAtributoAtual = () => normalizarAtributo(selectAtributo?.value, pericia.atributo);
        const getBonusAtributoAtual = () => Number(obterAtributo?.(ficha, getAtributoAtual()) ?? 0) || 0;

        const controlador = {
            pericia,
            linha,
            selectAtributo,
            blocoAtributo,
            selectTreino,
            inputOutros,
            spanBonus,
            bonusAtributoAplicado: bonusAtributoInicial,
            bonusExtraAplicado: 0,
            getAtributoAtual,
            getBonusAtributoAtual,
        };

        const atualizarTituloAtributo = () => {
            if (!blocoAtributo) return;
            const attr = getAtributoAtual();
            const valorAttr = getBonusAtributoAtual();
            blocoAtributo.title = `${attr} (${valorAttr})`;
        };

        const atualizarDisplayESalvarBase = () => {
            const novoTreino = normalizarTreino(selectTreino.value);
            const outrosVisivel = parseInt(inputOutros.value, 10) || 0;
            const atributoSelecionado = getAtributoAtual();

            spanBonus.textContent = formatarBonusDisplay(novoTreino, outrosVisivel);
            linha.classList.toggle("treinada", novoTreino === 5);

            const outrosSemExtra = outrosVisivel - controlador.bonusExtraAplicado;

            valoresSalvos[pericia.id] = {
                treino: novoTreino,
                outros: outrosSemExtra,
                atributo: atributoSelecionado,
            };
            salvarValoresPericias(valoresSalvos);
            atualizarTituloAtributo();
        };

        selectAtributo?.addEventListener("change", () => {
            const novoBonusAttr = getBonusAtributoAtual();
            const diferencaAttr = novoBonusAttr - controlador.bonusAtributoAplicado;
            controlador.bonusAtributoAplicado = novoBonusAttr;

            let outrosAtual = (parseInt(inputOutros.value, 10) || 0) + diferencaAttr;

            if (estadoHabilidadeAplicada) {
                const outrosSemExtra = outrosAtual - controlador.bonusExtraAplicado;
                controlador.bonusExtraAplicado = novoBonusAttr;
                outrosAtual = outrosSemExtra + novoBonusAttr;
                linha.classList.toggle("bonus-habilidade-ativo", novoBonusAttr !== 0);
            }

            inputOutros.value = String(outrosAtual);
            atualizarDisplayESalvarBase();
        });

        selectTreino?.addEventListener("change", atualizarDisplayESalvarBase);
        inputOutros?.addEventListener("input", () => {
            controlador.bonusExtraAplicado = 0;
            linha.classList.remove("bonus-habilidade-ativo");
            atualizarDisplayESalvarBase();
        });

        controladores.push(controlador);
        listaPericiasEl.appendChild(linha);
    });

    const sincronizarTodasPericias = () => {
        const deveAplicar = Boolean(obterHabilidadeAtivaArquetipo(ficha));

        if (deveAplicar && !estadoHabilidadeAplicada) {
            controladores.forEach((ctrl) => {
                const attrBonus = ctrl.getBonusAtributoAtual();
                const treinoAtual = normalizarTreino(ctrl.selectTreino.value);
                const outrosAtual = parseInt(ctrl.inputOutros.value, 10) || 0;

                const novoOutros = outrosAtual + attrBonus;
                ctrl.bonusExtraAplicado = attrBonus;
                ctrl.inputOutros.value = String(novoOutros);
                ctrl.spanBonus.textContent = formatarBonusDisplay(treinoAtual, novoOutros);
                ctrl.linha.classList.toggle("bonus-habilidade-ativo", attrBonus !== 0);
            });
            estadoHabilidadeAplicada = true;
            return;
        }

        if (!deveAplicar && estadoHabilidadeAplicada) {
            controladores.forEach((ctrl) => {
                const treinoAtual = normalizarTreino(ctrl.selectTreino.value);
                const outrosAtual = parseInt(ctrl.inputOutros.value, 10) || 0;
                const outrosSemExtra = outrosAtual - ctrl.bonusExtraAplicado;

                ctrl.bonusExtraAplicado = 0;
                ctrl.inputOutros.value = String(outrosSemExtra);
                ctrl.spanBonus.textContent = formatarBonusDisplay(treinoAtual, outrosSemExtra);
                ctrl.linha.classList.remove("bonus-habilidade-ativo");
            });
            estadoHabilidadeAplicada = false;
        }
    };

    sincronizarTodasPericias();

    if (!containerEl.__extincaoListenerMecanica) {
        containerEl.__extincaoListenerMecanica = true;
        document.addEventListener("extincao:mecanica-arquetipo-alterada", (event) => {
            if (event.detail?.ficha) {
                ficha = event.detail.ficha;
            }
            sincronizarTodasPericias();
        });
    }
}