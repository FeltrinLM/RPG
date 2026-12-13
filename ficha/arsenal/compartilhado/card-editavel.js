// arsenal/compartilhado/card-editavel.js
import { ajustarAltura, botaoTexto, criar, manterFimVisivel } from "./cache-ficha.js";

let contadorCardsCompartilhados = 0;

/**
 * Cria um card expansível com leitura, edição inline (com validação, Esc e auto-resize)
 * e confirmação de exclusão inline.
 */
export function criarCardEditavel({
                                      dado,
                                      painel,
                                      rotuloTipo = "registro",
                                      perguntaExclusao = "Excluir este registro?",
                                      obterTitulo = (item) => item.nome ?? "",
                                      obterSubtitulo = () => "",
                                      obterTexto = (item) => item.descricao ?? "",
                                      textoVazio = "Sem descrição.",
                                      construirCamposEdicao,
                                      aoSalvar,
                                      aoAlterar,
                                      aoExcluir,
                                  }) {
    const idCorpo = `card-arsenal-corpo-${++contadorCardsCompartilhados}`;
    let editando = false;

    const card = criar("div", "card-arsenal");

    const cabecalho = criar("button", "card-arsenal-cabecalho");
    cabecalho.type = "button";
    cabecalho.setAttribute("aria-expanded", "false");
    cabecalho.setAttribute("aria-controls", idCorpo);

    const cabecalhoInfo = criar("span", "card-arsenal-cabecalho-info");
    const titulo = criar("span", "card-arsenal-titulo");
    const subtitulo = criar("span", "card-arsenal-subtitulo");
    cabecalhoInfo.append(titulo, subtitulo);

    const seta = criar("span", "card-arsenal-seta");
    seta.setAttribute("aria-hidden", "true");
    cabecalho.append(cabecalhoInfo, seta);

    const corpo = criar("div", "card-arsenal-corpo");
    corpo.id = idCorpo;
    corpo.hidden = true;

    function sincronizarCabecalho() {
        titulo.textContent = obterTitulo(dado);
        const textoSub = obterSubtitulo(dado);
        subtitulo.textContent = textoSub;
        subtitulo.hidden = !textoSub;
    }

    function mostrarLeitura() {
        editando = false;
        sincronizarCabecalho();

        const conteudoTexto = obterTexto(dado);
        const textoEl = conteudoTexto
            ? criar("p", "card-arsenal-texto", conteudoTexto)
            : criar("p", "card-arsenal-texto vazio", textoVazio);

        const acoes = criar("div", "card-arsenal-acoes");
        corpo.replaceChildren(textoEl, acoes);
        mostrarAcoes(acoes);
    }

    function mostrarAcoes(acoes) {
        acoes.replaceChildren(
            botaoTexto("Editar", "btn-card-arsenal", mostrarEdicao),
            botaoTexto("Excluir", "btn-card-arsenal excluir", () => pedirConfirmacao(acoes)),
        );
    }

    function pedirConfirmacao(acoes) {
        const cancelar = botaoTexto("Cancelar", "btn-card-arsenal", () => {
            mostrarAcoes(acoes);
            acoes.querySelector(".excluir")?.focus();
        });

        acoes.replaceChildren(
            criar("span", "card-arsenal-pergunta", perguntaExclusao),
            botaoTexto("Sim, excluir", "btn-card-arsenal excluir", () => {
                card.remove();
                aoExcluir?.(dado);
            }),
            cancelar,
        );
        cancelar.focus();
    }

    function mostrarEdicao() {
        editando = true;

        const form = criar("form", "card-arsenal-form");
        form.noValidate = true;

        const {
            elementos,
            campoFoco,
            textareasAutoAltura = [],
            validarEExtrair,
        } = construirCamposEdicao(dado, { painel, criar, ajustarAltura, manterFimVisivel });

        const acoes = criar("div", "card-arsenal-acoes");
        const salvar = criar("button", "btn-card-arsenal principal", "Salvar");
        salvar.type = "submit";
        acoes.append(salvar, botaoTexto("Cancelar", "btn-card-arsenal", sairDaEdicao));

        form.append(...elementos, acoes);
        corpo.replaceChildren(form);

        textareasAutoAltura.forEach((textarea) => {
            textarea.addEventListener("input", () => {
                ajustarAltura(textarea, painel);
                manterFimVisivel(textarea, painel);
            });
            ajustarAltura(textarea, painel);
        });

        form.addEventListener("keydown", (evento) => {
            if (evento.key !== "Escape") return;
            evento.stopPropagation();
            sairDaEdicao();
        });

        form.addEventListener("submit", (evento) => {
            evento.preventDefault();

            const resultado = validarEExtrair();
            if (!resultado || resultado.valido === false) {
                resultado?.foco?.focus();
                return;
            }

            if (typeof aoSalvar === "function") {
                aoSalvar(dado, resultado.valores);
            } else if (resultado.valores) {
                Object.assign(dado, resultado.valores);
            }

            aoAlterar?.(dado, rotuloTipo);
            sairDaEdicao();
        });

        (campoFoco ?? elementos[0])?.focus();
    }

    function sairDaEdicao() {
        mostrarLeitura();
        corpo.querySelector(".btn-card-arsenal")?.focus();
    }

    cabecalho.addEventListener("click", () => {
        if (editando) return;

        const abrir = corpo.hidden;
        corpo.hidden = !abrir;
        card.classList.toggle("aberta", abrir);
        cabecalho.setAttribute("aria-expanded", String(abrir));
    });

    mostrarLeitura();
    card.append(cabecalho, corpo);
    return card;
}