import { obterModificadorSelecionado } from "./modificadores.js";
import { obterArquetipoSelecionado } from "./arquetipo.js";
import { obterVocacaoSelecionada } from "./vocacao.js";
import { obterToquesFinais } from "./toques_finais.js";

const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const PONTOS_ATRIBUTOS_INICIAIS = 8;

let estadoAtributos = {
    FOR: 0,
    AGI: 0,
    DES: 0,
    INT: 0,
    VIG: 0,
    VIT: 0,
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
    const forVal = Number(estadoAtributos.FOR) || 0;
    const agiVal = Number(estadoAtributos.AGI ?? estadoAtributos.DES) || 0;
    const intVal = Number(estadoAtributos.INT) || 0;
    const vigVal = Number(estadoAtributos.VIG ?? estadoAtributos.VIT) || 0;
    const preVal = Number(estadoAtributos.PRE) || 0;

    const totalGasto = forVal + agiVal + intVal + vigVal + preVal;
    const pontosRestantes = PONTOS_ATRIBUTOS_INICIAIS - totalGasto;

    return {
        FOR: forVal,
        AGI: agiVal,
        DES: agiVal,
        INT: intVal,
        VIG: vigVal,
        VIT: vigVal,
        PRE: preVal,
        pontosRestantes,
        pontosGastos: totalGasto,
        todosPontosGastos: totalGasto === PONTOS_ATRIBUTOS_INICIAIS && pontosRestantes === 0,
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