import { obterModificadorSelecionado } from "./modificadores.js";
import { obterArquetipoSelecionado } from "./arquetipo.js";
import { obterVocacaoSelecionada } from "./vocacao.js";
import { obterToquesFinais } from "./toques_finais.js";

const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const PONTOS_ATRIBUTOS_INICIAIS = 8;

// Caso atributos.js ainda não exporte uma função de leitura, este helper lê os valores do DOM
// ou sincroniza via evento customizado "extincao:atributos-alterados"
let estadoAtributos = {
    FOR: 0,
    AGI: 0,
    INT: 0,
    VIG: 0,
    PRE: 0,
    pontosRestantes: PONTOS_ATRIBUTOS_INICIAIS,
};

export function atualizarEstadoAtributos(novoEstado) {
    estadoAtributos = {
        ...estadoAtributos,
        ...novoEstado,
    };
    salvarRascunhoNoCache();
}

export function obterEstadoAtributos() {
    // Tenta ler contadores visuais caso existam na tela de atributos
    const lerNumero = (id, fallback) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        const valor = parseInt(el.textContent, 10);
        return Number.isNaN(valor) ? fallback : valor;
    };

    const pontosRestantesDom = lerNumero("pontos-restantes", estadoAtributos.pontosRestantes);
    const totalGasto = Math.max(0, PONTOS_ATRIBUTOS_INICIAIS - pontosRestantesDom);

    return {
        ...estadoAtributos,
        pontosRestantes: pontosRestantesDom,
        pontosGastos: totalGasto,
        todosPontosGastos: pontosRestantesDom === 0 && totalGasto === PONTOS_ATRIBUTOS_INICIAIS,
    };
}

export function construirFichaCompleta() {
    const atributos = obterEstadoAtributos();
    const modificador = obterModificadorSelecionado();
    const arquetipo = obterArquetipoSelecionado();
    const vocacao = obterVocacaoSelecionada();
    const toquesFinais = obterToquesFinais();

    return {
        criadoEm: new Date().toISOString(),
        nome: toquesFinais?.nome?.trim() || "",
        atributos,
        modificadorStatus: modificador,
        arquetipo,
        vocacao,
        toquesFinais,
    };
}

export function salvarRascunhoNoCache() {
    try {
        const rascunho = construirFichaCompleta();
        localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(rascunho));
    } catch (erro) {
        console.warn("Não foi possível salvar o rascunho no cache:", erro);
    }
}

export function carregarRascunhoDoCache() {
    try {
        const bruto = localStorage.getItem(CHAVE_RASCUNHO);
        return bruto ? JSON.parse(bruto) : null;
    } catch (erro) {
        console.warn("Não foi possível ler o rascunho do cache:", erro);
        return null;
    }
}

export function salvarFichaFinalNoCache(ficha) {
    localStorage.setItem(CHAVE_FICHA_FINAL, JSON.stringify(ficha));
    localStorage.removeItem(CHAVE_RASCUNHO);
}

export function obterFichaFinalDoCache() {
    try {
        const bruto = localStorage.getItem(CHAVE_FICHA_FINAL);
        return bruto ? JSON.parse(bruto) : null;
    } catch (erro) {
        console.warn("Não foi possível ler a ficha final do cache:", erro);
        return null;
    }
}

export function validarFichaParaFinalizar() {
    const pendencias = [];
    const ficha = construirFichaCompleta();

    if (!ficha.atributos.todosPontosGastos) {
        const faltam = ficha.atributos.pontosRestantes;
        pendencias.push({
            mensagem: `Gaste todos os pontos de atributos (restam ${faltam})`,
            abaId: "aba-atributos",
        });
    }

    if (!ficha.arquetipo) {
        pendencias.push({
            mensagem: "Escolha um arquétipo",
            abaId: "aba-arquetipo",
        });
    }

    if (!ficha.vocacao) {
        pendencias.push({
            mensagem: "Escolha uma vocação",
            abaId: "aba-vocacao",
        });
    }

    if (!ficha.modificadorStatus) {
        pendencias.push({
            mensagem: "Escolha um modificador de status",
            abaId: "aba-modificadores",
        });
    }

    if (!ficha.nome) {
        pendencias.push({
            mensagem: "Preencha o nome do personagem",
            abaId: "aba-toques-finais",
            campoId: "nome-personagem",
        });
    }

    return {
        valida: pendencias.length === 0,
        pendencias,
        ficha,
    };
}