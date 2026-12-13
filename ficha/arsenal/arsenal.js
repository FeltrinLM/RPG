// arsenal/arsenal.js
import { lerFichaDoCache } from "./compartilhado/cache-ficha.js";
import { iniciarHabilidades } from "./habilidades/habilidades.js";
import { iniciarInventario } from "./inventario/inventario.js";
import { iniciarDescricao } from "./descricao/descricao.js";

const SUBMODULOS = [
    {
        nome: "habilidades",
        html: "./habilidades/habilidades.html",
        css: "./habilidades/habilidades.css",
        iniciar: iniciarHabilidades,
    },
    {
        nome: "inventario",
        html: "./inventario/inventario.html",
        css: "./inventario/inventario.css",
        iniciar: iniciarInventario,
    },
    {
        nome: "descricao",
        html: "./descricao/descricao.html",
        css: "./descricao/descricao.css",
        iniciar: iniciarDescricao,
    },
];

async function carregarFragmentoHtml(caminhoRelativo) {
    const url = new URL(caminhoRelativo, import.meta.url);
    const resposta = await fetch(url);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${url.pathname}: ${resposta.status}`);
    }
    return resposta.text();
}

function garantirEstilos(caminhosCss) {
    caminhosCss.forEach((caminho) => {
        const href = new URL(caminho, import.meta.url).href;
        if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) return;

        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        document.head.append(link);
    });
}

export async function montarModuloArsenal({
                                              containerEl,
                                              ficha,
                                              htmlUrl = "./arsenal.html",
                                              cssUrl = "./arsenal.css",
                                          }) {
    if (!containerEl) return;

    garantirEstilos([cssUrl, ...SUBMODULOS.map((mod) => mod.css)]);

    containerEl.innerHTML = await carregarFragmentoHtml(htmlUrl);

    const fichaAtual = ficha ?? lerFichaDoCache();

    await Promise.all(
        SUBMODULOS.map(async (modulo) => {
            const alvo = containerEl.querySelector(`[data-slot="${modulo.nome}"]`);
            if (!alvo) return;
            alvo.innerHTML = await carregarFragmentoHtml(modulo.html);
        }),
    );

    iniciarAbas(containerEl);
    iniciarHabilidades(containerEl, fichaAtual);
    iniciarInventario(containerEl, fichaAtual);
    iniciarDescricao(containerEl, fichaAtual);
}

function iniciarAbas(containerEl) {
    const abas = [...containerEl.querySelectorAll(".aba-arsenal")];
    const paineis = containerEl.querySelectorAll("[data-painel]");

    function selecionar(abaSelecionada) {
        abas.forEach((aba) => {
            const ativa = aba === abaSelecionada;
            aba.classList.toggle("ativa", ativa);
            aba.setAttribute("aria-selected", String(ativa));
            aba.tabIndex = ativa ? 0 : -1;
        });

        paineis.forEach((painel) => {
            painel.hidden = painel.dataset.painel !== abaSelecionada.dataset.secao;
        });
    }

    abas.forEach((aba, indice) => {
        aba.addEventListener("click", () => selecionar(aba));

        aba.addEventListener("keydown", (evento) => {
            const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
            if (!passo) return;

            evento.preventDefault();
            const proxima = abas[(indice + passo + abas.length) % abas.length];
            selecionar(proxima);
            proxima.focus();
        });
    });
}