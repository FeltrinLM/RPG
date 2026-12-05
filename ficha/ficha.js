const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const CHAVE_FOTO_FICHA = "extincao_ficha_foto";
const CHAVE_PERICIAS_FICHA = "extincao_ficha_pericias";

const PERICIAS_SISTEMA = [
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
    { id: "fortitude", nome: "Fortitude", atributo: "VIG" },
];

const imgFoto = document.getElementById("foto-personagem");
const placeholderFoto = document.getElementById("retrato-placeholder");
const inputFoto = document.getElementById("input-foto-personagem");
const listaPericiasEl = document.getElementById("lista-pericias");

function lerFichaExportada() {
    const finalBruto = localStorage.getItem(CHAVE_FICHA_FINAL);
    if (finalBruto) return JSON.parse(finalBruto);

    const rascunhoBruto = localStorage.getItem(CHAVE_RASCUNHO);
    if (rascunhoBruto) return JSON.parse(rascunhoBruto);

    return null;
}

function aplicarFoto(dataUrl) {
    if (!imgFoto || !placeholderFoto) return;

    if (dataUrl) {
        imgFoto.src = dataUrl;
        imgFoto.hidden = false;
        placeholderFoto.hidden = true;
    } else {
        imgFoto.removeAttribute("src");
        imgFoto.hidden = true;
        placeholderFoto.hidden = false;
    }
}

function inicializarFoto() {
    const fotoSalva = localStorage.getItem(CHAVE_FOTO_FICHA);
    if (fotoSalva) {
        aplicarFoto(fotoSalva);
    }

    inputFoto?.addEventListener("change", (event) => {
        const arquivo = event.target.files?.[0];
        if (!arquivo) return;

        const leitor = new FileReader();
        leitor.onload = () => {
            const resultado = typeof leitor.result === "string" ? leitor.result : "";
            if (!resultado) return;
            try {
                localStorage.setItem(CHAVE_FOTO_FICHA, resultado);
            } catch {
                // Exibe na sessão atual caso exceda o limite do localStorage
            }
            aplicarFoto(resultado);
        };
        leitor.readAsDataURL(arquivo);
    });
}

function preencherIdentidade(ficha) {
    const nome = ficha?.nome || ficha?.toquesFinais?.nome || "—";
    const arquetipo = ficha?.arquetipo?.nome || "—";
    const vocacao = ficha?.vocacao?.nome || "—";
    const status = ficha?.modificadorStatus?.nome || "—";

    document.getElementById("campo-personagem").textContent = nome;
    document.getElementById("campo-arquetipo").textContent = arquetipo;
    document.getElementById("campo-vocacao").textContent = vocacao;
    document.getElementById("campo-status").textContent = status;
}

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

function obterValorAtributo(ficha, sigla) {
    const attrs = ficha?.atributos || {};
    if (sigla === "DES") {
        return Number(attrs.DES ?? attrs.AGI ?? 0) || 0;
    }
    return Number(attrs[sigla] ?? 0) || 0;
}

function renderizarPericias(ficha) {
    if (!listaPericiasEl) return;

    const treinadas = obterPericiasTreinadasDaVocacao(ficha);
    const valoresSalvos = lerValoresSalvosPericias();

    listaPericiasEl.innerHTML = "";

    PERICIAS_SISTEMA.forEach((pericia) => {
        const ehTreinada = treinadas.has(pericia.id);
        const salvo = valoresSalvos[pericia.id] || {};
        const treinoPadrao = ehTreinada ? 5 : 0;
        const treino = Number.isFinite(Number(salvo.treino)) ? Number(salvo.treino) : treinoPadrao;
        const outros = Number.isFinite(Number(salvo.outros)) ? Number(salvo.outros) : 0;
        const attrBonus = obterValorAtributo(ficha, pericia.atributo);
        const totalBonus = attrBonus + treino + outros;

        const linha = document.createElement("div");
        linha.className = `linha-pericia${ehTreinada ? " treinada" : ""}`;
        linha.dataset.periciaId = pericia.id;

        linha.innerHTML = `
            <div class="pericia-nome-bloco" title="${pericia.nome}">
                <span class="pericia-icone" aria-hidden="true">❖</span>
                <span class="pericia-nome">${pericia.nome}</span>
            </div>
            <span class="pericia-atributo">(${pericia.atributo})</span>
            <span class="pericia-bonus">${totalBonus}</span>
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
            spanBonus.textContent = String(attrBonus + novoTreino + novosOutros);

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

const fichaAtual = lerFichaExportada();
inicializarFoto();
preencherIdentidade(fichaAtual);
renderizarPericias(fichaAtual);