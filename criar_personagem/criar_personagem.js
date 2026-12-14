import "./atributos.js";
import "./modificadores.js";
import "./arquetipo.js";
import "./vocacao.js";
import "./toques_finais.js";
import "../../ficha/arsenal/compartilhado/dicionario/dicionario.js";
import { salvarRascunhoNoCache } from "./estado_ficha.js";

document.addEventListener("click", (event) => {
    if (event.target.closest("button, [role='tab'], a")) {
        setTimeout(salvarRascunhoNoCache, 0);
    }
});

const PONTOS_TOTAIS = 8;
const MIN_ATRIBUTO = 0;
const MAX_ATRIBUTO = 3;

const atributos = {
    agi: 0,
    int: 0,
    vig: 0,
    pre: 0,
    for: 0,
};

const pontosRestantesEl = document.getElementById("pontos-restantes");
const cardsAtributo = document.querySelectorAll(".atributo[data-atributo]");

function calcularPontosGastos() {
    return Object.values(atributos).reduce((soma, valor) => soma + valor, 0);
}

function calcularPontosRestantes() {
    return PONTOS_TOTAIS - calcularPontosGastos();
}

function atualizarInterface() {
    const restantes = calcularPontosRestantes();

    if (pontosRestantesEl) {
        pontosRestantesEl.textContent = restantes;
        pontosRestantesEl.classList.toggle("sem-pontos", restantes === 0);
    }

    cardsAtributo.forEach((card) => {
        const chave = card.dataset.atributo;
        const valorAtual = atributos[chave];

        const valorEl = card.querySelector(".atributo-valor");
        const btnMenos = card.querySelector(".btn-menos");
        const btnMais = card.querySelector(".btn-mais");

        if (valorEl) {
            valorEl.textContent = valorAtual;
        }

        if (btnMenos) {
            btnMenos.disabled = valorAtual <= MIN_ATRIBUTO;
        }

        if (btnMais) {
            btnMais.disabled = valorAtual >= MAX_ATRIBUTO || restantes <= 0;
        }
    });
}

function alterarAtributo(chave, delta) {
    if (!(chave in atributos)) return;

    const valorAtual = atributos[chave];
    const restantes = calcularPontosRestantes();

    if (delta > 0) {
        if (valorAtual >= MAX_ATRIBUTO || restantes <= 0) return;
        atributos[chave] = valorAtual + 1;
    } else if (delta < 0) {
        if (valorAtual <= MIN_ATRIBUTO) return;
        atributos[chave] = valorAtual - 1;
    }

    atualizarInterface();
}

cardsAtributo.forEach((card) => {
    const chave = card.dataset.atributo;
    const btnMenos = card.querySelector(".btn-menos");
    const btnMais = card.querySelector(".btn-mais");

    btnMenos?.addEventListener("click", () => alterarAtributo(chave, -1));
    btnMais?.addEventListener("click", () => alterarAtributo(chave, 1));
});

// Inicializa valores e estados dos botões ao carregar a página
atualizarInterface();
