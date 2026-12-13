// arsenal/descricao/descricao.js
import {
    ajustarAltura,
    manterFimVisivel,
    salvarFichaNoCache,
} from "../compartilhado/cache-ficha.js";

const CAMPOS_TOQUES_FINAIS = {
    aparencia: ["aparencia"],
    personalidade: ["personalidade"],
    historico: ["historico", "historia"],
    objetivo: ["objetivo", "objetivos"],
};

export function iniciarDescricao(containerEl, ficha) {
    const painel = containerEl.querySelector("#painel-descricao");
    const campos = containerEl.querySelectorAll("[data-campo]");
    if (!painel || !campos.length) return;

    campos.forEach((textarea) => {
        const campo = textarea.dataset.campo;
        const nomes = CAMPOS_TOQUES_FINAIS[campo];

        const chave = nomes
            ? nomes.find((nome) => ficha?.toquesFinais?.[nome] !== undefined) ?? nomes[0]
            : campo;
        const origem = nomes ? ficha?.toquesFinais : ficha;
        textarea.value = origem?.[chave] ?? "";

        textarea.addEventListener("input", () => {
            ajustarAltura(textarea, painel);
            manterFimVisivel(textarea, painel);
            if (!ficha) return;

            const destino = nomes ? (ficha.toquesFinais ??= {}) : ficha;
            destino[chave] = textarea.value;
            salvarFichaNoCache(ficha);
        });
    });

    let larguraAnterior = 0;
    const lista = containerEl.querySelector(".descricao-campos");
    if (!lista) return;

    new ResizeObserver(([entrada]) => {
        const largura = entrada.contentRect.width;
        if (largura === larguraAnterior) return;
        larguraAnterior = largura;
        campos.forEach((textarea) => ajustarAltura(textarea, painel));
    }).observe(lista);
}