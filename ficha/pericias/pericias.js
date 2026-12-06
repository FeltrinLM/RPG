const CHAVE_PERICIAS_FICHA = "extincao_ficha_pericias";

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
    const total = treino + outros;
    if (treino > 0 && outros > 0) {
        return `${total}`;
    }
    return String(total);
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

    const treinadas = obterPericiasTreinadasDaVocacao(ficha);
    const valoresSalvos = lerValoresSalvosPericias();

    listaPericiasEl.innerHTML = "";

    PERICIAS_SISTEMA.forEach((pericia) => {
        const ehTreinada = treinadas.has(pericia.id);
        const salvo = valoresSalvos[pericia.id] || {};
        const bonusAtributo = Number(obterAtributo?.(ficha, pericia.atributo) ?? 0) || 0;

        const treinoPadrao = ehTreinada ? 5 : 0;
        const treino = Number.isFinite(Number(salvo.treino)) ? Number(salvo.treino) : treinoPadrao;
        const outros = Number.isFinite(Number(salvo.outros)) ? Number(salvo.outros) : bonusAtributo;

        const linha = document.createElement("div");
        linha.className = `linha-pericia${ehTreinada ? " treinada" : ""}`;
        linha.dataset.periciaId = pericia.id;

        linha.innerHTML = `
            <div class="pericia-nome-bloco" title="${pericia.nome}">
                <span class="pericia-nome">${pericia.nome}</span>
            </div>
            <span class="pericia-atributo" title="${pericia.atributo} (${bonusAtributo})">(${pericia.atributo})</span>
            <span class="pericia-bonus">${formatarBonusDisplay(treino, outros)}</span>
            <input
                type="number"
                class="input-pericia-valor input-treino"
                value="${treino}"
                aria-label="Treino de ${pericia.nome}"
            >
            <input
                type="number"
                class="input-pericia-valor input-outros"
                value="${outros}"
                aria-label="Outros de ${pericia.nome}"
            >
        `;

        const inputTreino = linha.querySelector(".input-treino");
        const inputOutros = linha.querySelector(".input-outros");
        const spanBonus = linha.querySelector(".pericia-bonus");

        const atualizarLinha = () => {
            const novoTreino = parseInt(inputTreino.value, 10) || 0;
            const novosOutros = parseInt(inputOutros.value, 10) || 0;
            spanBonus.textContent = formatarBonusDisplay(novoTreino, novosOutros);

            valoresSalvos[pericia.id] = {
                treino: novoTreino,
                outros: novosOutros,
            };
            salvarValoresPericias(valoresSalvos);
        };

        inputTreino?.addEventListener("input", atualizarLinha);
        inputOutros?.addEventListener("input", atualizarLinha);

        listaPericiasEl.appendChild(linha);
    });
}