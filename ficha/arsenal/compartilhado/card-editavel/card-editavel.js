// arsenal/compartilhado/card-editavel.js
import { botaoTexto, criar } from "../cache-ficha.js";
import { aplicarDicionario } from "../dicionario/dicionario.js";

export function criarCardEditavel({
                                      dado,
                                      painel,
                                      rotuloTipo = "item",
                                      perguntaExclusao = "Excluir este registro?",
                                      obterTitulo,
                                      obterSubtitulo,
                                      obterTexto,
                                      textoVazio = "Sem descrição.",
                                      construirCamposEdicao,
                                      aoAlterar,
                                      aoExcluir,
                                  }) {
    const card = criar("article", "card-arsenal");
    let aberta = false;

    function renderizarLeitura() {
        card.replaceChildren();
        card.classList.toggle("aberta", aberta);

        const tituloTexto = typeof obterTitulo === "function" ? obterTitulo(dado) : (dado?.nome ?? "");
        const subtituloTexto = typeof obterSubtitulo === "function" ? obterSubtitulo(dado) : "";

        const cabecalho = criar("button", "card-arsenal-cabecalho");
        cabecalho.type = "button";
        cabecalho.setAttribute("aria-expanded", String(aberta));

        const infoCabecalho = criar("div", "card-arsenal-cabecalho-info");
        infoCabecalho.append(criar("span", "card-arsenal-titulo", tituloTexto));
        if (subtituloTexto) {
            infoCabecalho.append(criar("span", "card-arsenal-subtitulo", subtituloTexto));
        }

        const seta = criar("span", "card-arsenal-seta");
        seta.setAttribute("aria-hidden", "true");

        cabecalho.append(infoCabecalho, seta);
        cabecalho.addEventListener("click", () => {
            aberta = !aberta;
            renderizarLeitura();
        });

        const corpo = criar("div", "card-arsenal-corpo");
        corpo.hidden = !aberta;

        const brutoTexto = typeof obterTexto === "function" ? obterTexto(dado) : (dado?.descricao ?? "");
        const temTexto = Boolean(brutoTexto && String(brutoTexto).trim());
        const pTexto = criar(
            "p",
            temTexto ? "card-arsenal-texto" : "card-arsenal-texto vazio",
            temTexto ? brutoTexto : textoVazio,
        );

        const acoes = criar("div", "card-arsenal-acoes");

        const btnEditar = botaoTexto("Editar", "btn-card-arsenal principal", (evento) => {
            evento.stopPropagation();
            renderizarEdicao();
        });
        btnEditar.setAttribute("aria-label", `Editar ${rotuloTipo} ${tituloTexto}`);

        const btnExcluir = botaoTexto("Excluir", "btn-card-arsenal excluir", (evento) => {
            evento.stopPropagation();
            if (typeof window.confirm === "function" && !window.confirm(perguntaExclusao)) {
                return;
            }
            card.remove();
            if (typeof aoExcluir === "function") {
                aoExcluir(dado);
            }
        });
        btnExcluir.setAttribute("aria-label", `Excluir ${rotuloTipo} ${tituloTexto}`);

        acoes.append(btnEditar, btnExcluir);
        corpo.append(pTexto, acoes);

        card.append(cabecalho, corpo);
        aplicarDicionario(corpo);
    }

    function renderizarEdicao() {
        card.replaceChildren();
        card.classList.add("aberta");

        const corpo = criar("div", "card-arsenal-corpo");
        const form = criar("form", "card-arsenal-form");
        form.noValidate = true;

        const configuracao = construirCamposEdicao(dado);
        const elementos = Array.isArray(configuracao?.elementos) ? configuracao.elementos : [];
        const textareasAuto = Array.isArray(configuracao?.textareasAutoAltura)
            ? configuracao.textareasAutoAltura
            : [];

        form.append(...elementos);

        const acoes = criar("div", "card-arsenal-acoes");
        const btnCancelar = botaoTexto("Cancelar", "btn-card-arsenal", () => {
            renderizarLeitura();
        });
        const btnSalvar = criar("button", "btn-card-arsenal principal", "Salvar");
        btnSalvar.type = "submit";
        acoes.append(btnCancelar, btnSalvar);

        form.append(acoes);
        corpo.append(form);
        card.append(corpo);

        for (const ta of textareasAuto) {
            ta.style.height = "auto";
            ta.style.height = `${ta.scrollHeight}px`;
            ta.addEventListener("input", () => {
                ta.style.height = "auto";
                ta.style.height = `${ta.scrollHeight}px`;
            });
        }

        form.addEventListener("submit", (evento) => {
            evento.preventDefault();
            const resultado = configuracao.validarEExtrair();
            if (!resultado?.valido) {
                resultado?.foco?.focus();
                return;
            }

            Object.assign(dado, resultado.valores);
            if (typeof aoAlterar === "function") {
                aoAlterar(dado, painel);
            }
            renderizarLeitura();
        });

        configuracao?.campoFoco?.focus();
    }

    renderizarLeitura();
    return card;
}
