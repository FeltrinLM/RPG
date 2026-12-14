// arsenal/inventario/inventario.js
import { botaoTexto, criar, salvarFichaNoCache } from "../compartilhado/cache-ficha.js";
import { criarCardEditavel } from "../compartilhado/card-editavel/card-editavel.js";
import { aplicarDicionario } from "../compartilhado/dicionario/dicionario.js";
import { abrirModalArsenal } from "../compartilhado/modal/modal.js";

const CATALOGO_ITENS_URL = new URL("./catalogo-itens.json", import.meta.url);
const CSS_CARD_URL = new URL("../compartilhado/card-editavel.css", import.meta.url);

const BASE_ESPACOS = 5;
const ESPACOS_POR_FORCA = 5;
const MARGEM_MAXIMA_SLOTS = 120;

let contadorItens = 0;

function garantirCssCardCompartilhado() {
    if (document.querySelector(`link[rel="stylesheet"][href="${CSS_CARD_URL.href}"]`)) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS_CARD_URL.href;
    document.head.append(link);
}

async function carregarCatalogoItens() {
    const resposta = await fetch(CATALOGO_ITENS_URL);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar catalogo-itens.json: ${resposta.status}`);
    }
    const dados = await resposta.json();
    return Array.isArray(dados) ? dados : [];
}

function normalizarTextoBusca(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function extrairCategoriasCatalogo(catalogo) {
    const vistas = new Set();
    const categorias = [];

    for (const item of catalogo) {
        const cat = typeof item?.categoria === "string" ? item.categoria.trim() : "";
        if (!cat) continue;
        const chave = normalizarTextoBusca(cat);
        if (vistas.has(chave)) continue;
        vistas.add(chave);
        categorias.push(cat);
    }

    return categorias;
}

function obterForca(ficha) {
    const attrs = ficha?.atributos || {};
    const bruto = attrs.FOR ?? attrs.for ?? 0;
    const numero = Number(bruto);
    return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

function obterLimiteEspacos(ficha, opcoes) {
    if (typeof opcoes?.limiteEspacos === "number" && Number.isFinite(opcoes.limiteEspacos)) {
        return Math.min(Math.max(0, Math.floor(opcoes.limiteEspacos)), MARGEM_MAXIMA_SLOTS);
    }

    const forca = obterForca(ficha);
    const total = BASE_ESPACOS + (ESPACOS_POR_FORCA * forca);
    return Math.min(Math.max(0, Math.floor(total)), MARGEM_MAXIMA_SLOTS);
}

function calcularEspacosOcupados(itens) {
    return itens.reduce((total, item) => {
        const espacos = Number(item?.espacos ?? 0);
        const quantidade = Number(item?.quantidade ?? 1);
        const pesoUnitario = Number.isFinite(espacos) && espacos > 0 ? espacos : 0;
        const qtd = Number.isFinite(quantidade) && quantidade > 0 ? quantidade : 1;
        return total + (pesoUnitario * qtd);
    }, 0);
}

function formatarNumeroEspacos(valor) {
    return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",");
}

function formatarMetaItem(item) {
    const partes = [];
    if (item.categoria) partes.push(item.categoria);
    if (item.espacos !== undefined && item.espacos !== "") {
        partes.push(`${item.espacos} esp.`);
    }
    if (item.quantidade !== undefined && item.quantidade !== "") {
        partes.push(`x${item.quantidade}`);
    }
    return partes.join(" • ");
}

function criarCardItem(item, callbacks) {
    return criarCardEditavel({
        dado: item,
        painel: callbacks.painel,
        rotuloTipo: "item",
        perguntaExclusao: "Excluir este item?",
        obterTitulo: (dado) => dado.nome,
        obterSubtitulo: formatarMetaItem,
        obterTexto: (dado) => dado.descricao ?? "",
        textoVazio: "Sem descrição.",
        construirCamposEdicao: (dado) => {
            const campoNome = criar("input", "campo-arsenal");
            campoNome.type = "text";
            campoNome.maxLength = 60;
            campoNome.value = dado.nome ?? "";
            campoNome.placeholder = "Nome do item";
            campoNome.setAttribute("aria-label", "Nome do item");

            const campoCategoria = criar("input", "campo-arsenal");
            campoCategoria.type = "text";
            campoCategoria.maxLength = 30;
            campoCategoria.value = dado.categoria ?? "";
            campoCategoria.placeholder = "Categoria";
            campoCategoria.setAttribute("aria-label", "Categoria do item");

            const campoEspacos = criar("input", "campo-arsenal");
            campoEspacos.type = "number";
            campoEspacos.min = "0";
            campoEspacos.step = "0.5";
            campoEspacos.value = dado.espacos ?? 1;
            campoEspacos.placeholder = "Espaços";
            campoEspacos.setAttribute("aria-label", "Espaços ocupados");

            const campoQuantidade = criar("input", "campo-arsenal");
            campoQuantidade.type = "number";
            campoQuantidade.min = "0";
            campoQuantidade.step = "1";
            campoQuantidade.value = dado.quantidade ?? 1;
            campoQuantidade.placeholder = "Qtd.";
            campoQuantidade.setAttribute("aria-label", "Quantidade");

            const linhaMeta = criar("div", "card-arsenal-linha-campos");
            linhaMeta.append(campoCategoria, campoEspacos, campoQuantidade);

            const campoDescricao = criar("textarea", "campo-arsenal");
            campoDescricao.rows = 3;
            campoDescricao.value = dado.descricao ?? "";
            campoDescricao.placeholder = "O que o item faz ou contém?";
            campoDescricao.setAttribute("aria-label", "Descrição do item");

            campoNome.addEventListener("input", () => campoNome.classList.remove("invalido"));

            return {
                elementos: [campoNome, linhaMeta, campoDescricao],
                campoFoco: campoNome,
                textareasAutoAltura: [campoDescricao],
                validarEExtrair: () => {
                    const nome = campoNome.value.trim();
                    if (!nome) {
                        campoNome.classList.add("invalido");
                        return { valido: false, foco: campoNome };
                    }

                    const espacosNum = Number(campoEspacos.value);
                    const qtdNum = Number(campoQuantidade.value);

                    return {
                        valido: true,
                        valores: {
                            nome,
                            categoria: campoCategoria.value.trim(),
                            espacos: Number.isFinite(espacosNum) && espacosNum >= 0 ? espacosNum : 0,
                            quantidade: Number.isFinite(qtdNum) && qtdNum >= 0 ? qtdNum : 1,
                            descricao: campoDescricao.value.trim(),
                        },
                    };
                },
            };
        },
        aoAlterar: callbacks.aoAlterar,
        aoExcluir: callbacks.aoExcluir,
    });
}

function montarCatalogoComCategorias({ catalogo, categorias, aoSelecionarItem }) {
    const container = criar("div");
    const barraFiltros = criar("div", "catalogo-modal-filtros");
    barraFiltros.setAttribute("role", "tablist");
    barraFiltros.setAttribute("aria-label", "Filtrar itens por categoria");

    const buscaWrap = criar("div", "catalogo-modal-busca-wrap");
    const inputBusca = criar("input", "catalogo-modal-busca");
    inputBusca.type = "search";
    inputBusca.placeholder = "Pesquisar na categoria: Todas...";
    inputBusca.setAttribute("aria-label", "Pesquisar itens na categoria atual");
    buscaWrap.append(inputBusca);

    const listaItensEl = criar("div", "catalogo-modal-lista");

    const opcoesFiltro = ["Todas", ...categorias];
    let categoriaAtiva = "Todas";
    let termoBusca = "";
    const botoesFiltro = [];

    function atualizarPlaceholderBusca() {
        inputBusca.placeholder = `Pesquisar em "${categoriaAtiva}"...`;
    }

    function renderizarItens() {
        const itensDaCategoria = categoriaAtiva === "Todas"
            ? catalogo
            : catalogo.filter(
                (item) => normalizarTextoBusca(item?.categoria) === normalizarTextoBusca(categoriaAtiva),
            );

        const buscaLimpa = normalizarTextoBusca(termoBusca);
        const filtrados = buscaLimpa
            ? itensDaCategoria.filter((item) => {
                const alvo = normalizarTextoBusca(
                    `${item?.nome ?? ""} ${item?.categoria ?? ""} ${item?.descricao ?? ""}`,
                );
                return alvo.includes(buscaLimpa);
            })
            : itensDaCategoria;

        if (!filtrados.length) {
            const mensagemVazio = buscaLimpa
                ? `Nenhum item encontrado para "${termoBusca.trim()}" em ${categoriaAtiva}.`
                : "Nenhum item nesta categoria.";
            listaItensEl.replaceChildren(
                criar("p", "inventario-vazio", mensagemVazio),
            );
            return;
        }

        const cards = filtrados.map((item) => {
            const linha = criar("div", "catalogo-modal-item");
            const info = criar("div", "catalogo-modal-info");
            info.append(criar("span", "catalogo-modal-titulo", item.nome));

            const meta = [];
            if (item.categoria) meta.push(item.categoria);
            if (item.espacos !== undefined) meta.push(`${item.espacos} esp.`);
            if (meta.length) {
                info.append(criar("span", "catalogo-modal-meta", meta.join(" • ")));
            }
            if (item.descricao) {
                info.append(criar("p", "catalogo-modal-descricao", item.descricao));
            }

            const btnAdd = botaoTexto("Adicionar", "btn-inventario-acao destaque", () => {
                aoSelecionarItem(item);
            });

            linha.append(info, btnAdd);
            return linha;
        });

        listaItensEl.replaceChildren(...cards);
        aplicarDicionario(listaItensEl);
    }

    opcoesFiltro.forEach((rotulo) => {
        const ativa = rotulo === categoriaAtiva;
        const btn = botaoTexto(
            rotulo,
            ativa ? "btn-filtro-categoria ativa" : "btn-filtro-categoria",
            () => {
                categoriaAtiva = rotulo;
                botoesFiltro.forEach(({ botao, categoria }) => {
                    const estaAtiva = categoria === categoriaAtiva;
                    botao.classList.toggle("ativa", estaAtiva);
                    botao.setAttribute("aria-selected", String(estaAtiva));
                });
                atualizarPlaceholderBusca();
                renderizarItens();
            },
        );
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(ativa));
        botoesFiltro.push({ botao: btn, categoria: rotulo });
        barraFiltros.append(btn);
    });

    inputBusca.addEventListener("input", () => {
        termoBusca = inputBusca.value;
        renderizarItens();
    });

    container.append(barraFiltros, buscaWrap, listaItensEl);
    atualizarPlaceholderBusca();
    renderizarItens();
    return container;
}

function montarFormularioCriarItem({ categorias, aoConfirmar, aoCancelar }) {
    const form = criar("form", "form-criar-item");
    form.noValidate = true;

    const grupoNome = criar("div", "form-criar-item-campo");
    const labelNome = criar("label", "", "Nome do item");
    labelNome.htmlFor = "novo-item-nome";
    const inputNome = criar("input", "campo-arsenal");
    inputNome.id = "novo-item-nome";
    inputNome.type = "text";
    inputNome.maxLength = 60;
    inputNome.placeholder = "Ex.: Granada de fumaça";
    grupoNome.append(labelNome, inputNome);

    const grupoCategoria = criar("div", "form-criar-item-campo");
    const labelCategoria = criar("label", "", "Categoria");
    labelCategoria.htmlFor = "novo-item-categoria";
    const selectCategoria = criar("select", "campo-arsenal");
    selectCategoria.id = "novo-item-categoria";

    if (categorias.length) {
        categorias.forEach((cat) => {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            selectCategoria.append(opt);
        });
    } else {
        const opt = document.createElement("option");
        opt.value = "Equipamento";
        opt.textContent = "Equipamento";
        selectCategoria.append(opt);
    }

    const optOutra = document.createElement("option");
    optOutra.value = "__outra__";
    optOutra.textContent = "Outra categoria...";
    selectCategoria.append(optOutra);

    const inputCategoriaCustom = criar("input", "campo-arsenal");
    inputCategoriaCustom.type = "text";
    inputCategoriaCustom.maxLength = 30;
    inputCategoriaCustom.placeholder = "Digite a categoria";
    inputCategoriaCustom.hidden = true;

    selectCategoria.addEventListener("change", () => {
        const ehOutra = selectCategoria.value === "__outra__";
        inputCategoriaCustom.hidden = !ehOutra;
        if (ehOutra) inputCategoriaCustom.focus();
    });

    grupoCategoria.append(labelCategoria, selectCategoria, inputCategoriaCustom);

    const linhaNumeros = criar("div", "card-arsenal-linha-campos");

    const grupoEspacos = criar("div", "form-criar-item-campo");
    const labelEspacos = criar("label", "", "Espaços");
    labelEspacos.htmlFor = "novo-item-espacos";
    const inputEspacos = criar("input", "campo-arsenal");
    inputEspacos.id = "novo-item-espacos";
    inputEspacos.type = "number";
    inputEspacos.min = "0";
    inputEspacos.step = "0.5";
    inputEspacos.value = "1";
    grupoEspacos.append(labelEspacos, inputEspacos);

    const grupoQuantidade = criar("div", "form-criar-item-campo");
    const labelQuantidade = criar("label", "", "Quantidade");
    labelQuantidade.htmlFor = "novo-item-quantidade";
    const inputQuantidade = criar("input", "campo-arsenal");
    inputQuantidade.id = "novo-item-quantidade";
    inputQuantidade.type = "number";
    inputQuantidade.min = "1";
    inputQuantidade.step = "1";
    inputQuantidade.value = "1";
    grupoQuantidade.append(labelQuantidade, inputQuantidade);

    linhaNumeros.append(grupoEspacos, grupoQuantidade);

    const grupoDescricao = criar("div", "form-criar-item-campo");
    const labelDescricao = criar("label", "", "Descrição");
    labelDescricao.htmlFor = "novo-item-descricao";
    const textareaDescricao = criar("textarea", "campo-arsenal");
    textareaDescricao.id = "novo-item-descricao";
    textareaDescricao.rows = 3;
    textareaDescricao.placeholder = "Efeito, peso tático ou observações...";
    grupoDescricao.append(labelDescricao, textareaDescricao);

    const rodape = criar("div", "form-criar-item-rodape");
    const btnCancelar = botaoTexto("Cancelar", "btn-inventario-acao discreto", aoCancelar);
    const btnSalvar = criar("button", "btn-inventario-acao destaque", "Salvar no inventário");
    btnSalvar.type = "submit";
    rodape.append(btnCancelar, btnSalvar);

    form.append(grupoNome, grupoCategoria, linhaNumeros, grupoDescricao, rodape);

    inputNome.addEventListener("input", () => inputNome.classList.remove("invalido"));
    inputCategoriaCustom.addEventListener("input", () => {
        inputCategoriaCustom.classList.remove("invalido");
    });

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const nome = inputNome.value.trim();
        if (!nome) {
            inputNome.classList.add("invalido");
            inputNome.focus();
            return;
        }

        let categoria = selectCategoria.value;
        if (categoria === "__outra__") {
            categoria = inputCategoriaCustom.value.trim();
            if (!categoria) {
                inputCategoriaCustom.classList.add("invalido");
                inputCategoriaCustom.focus();
                return;
            }
        }

        const espacosNum = Number(inputEspacos.value);
        const qtdNum = Number(inputQuantidade.value);

        aoConfirmar({
            nome,
            categoria,
            espacos: Number.isFinite(espacosNum) && espacosNum >= 0 ? espacosNum : 0,
            quantidade: Number.isFinite(qtdNum) && qtdNum > 0 ? qtdNum : 1,
            descricao: textareaDescricao.value.trim(),
            origem: "criado",
        });
    });

    return { form, focoInicial: inputNome };
}

export function iniciarInventario(containerEl, ficha, opcoes = {}) {
    const lista = containerEl.querySelector("#lista-inventario");
    const painel = containerEl.querySelector("#painel-inventario");
    const gradeEspacos = containerEl.querySelector("[data-inventario-grade]");
    const contadorEspacos = containerEl.querySelector("[data-inventario-contador]");
    if (!lista || !painel) return;

    garantirCssCardCompartilhado();
    aplicarDicionario(containerEl);

    let fichaAtiva = ficha;
    const itens = Array.isArray(fichaAtiva?.inventario) ? fichaAtiva.inventario : [];
    if (fichaAtiva) fichaAtiva.inventario = itens;

    const vazio = criar("p", "inventario-vazio", "Nenhum item no inventário ainda.");
    lista.append(vazio);

    const atualizarVazio = () => {
        vazio.hidden = itens.length > 0;
    };

    const atualizarEspacos = () => {
        const limite = obterLimiteEspacos(fichaAtiva, opcoes);
        const ocupado = calcularEspacosOcupados(itens);
        const slotsPreenchidos = Math.floor(ocupado);
        const excedido = ocupado > limite;

        if (contadorEspacos) {
            contadorEspacos.textContent = `${formatarNumeroEspacos(ocupado)} / ${limite}`;
            contadorEspacos.classList.toggle("excedido", excedido);
        }

        if (!gradeEspacos) return;

        const totalQuadradinhos = Math.min(Math.max(limite, slotsPreenchidos), MARGEM_MAXIMA_SLOTS);
        const slots = [];

        for (let i = 0; i < totalQuadradinhos; i++) {
            const slot = criar("span", "slot-inventario");
            if (i < slotsPreenchidos) {
                slot.classList.add(i >= limite ? "excedente" : "preenchido");
                slot.title = i >= limite ? "Espaço excedente" : "Espaço ocupado";
            } else {
                slot.title = "Espaço disponível";
            }
            slots.push(slot);
        }

        gradeEspacos.replaceChildren(...slots);
    };

    const notificarAlteracao = () => {
        atualizarVazio();
        atualizarEspacos();
        if (fichaAtiva) salvarFichaNoCache(fichaAtiva);
    };

    const callbacks = {
        painel,
        aoAlterar: () => {
            atualizarEspacos();
            if (fichaAtiva) salvarFichaNoCache(fichaAtiva);
        },
        aoExcluir: (item) => {
            const posicao = itens.indexOf(item);
            if (posicao >= 0) itens.splice(posicao, 1);
            notificarAlteracao();
            containerEl.querySelector("[data-acao-inventario='adicionar']")?.focus();
        },
    };

    const adicionarItemNaFicha = (modelo) => {
        const novoItem = {
            id: modelo.id
                ? `${modelo.id}-${Date.now()}-${++contadorItens}`
                : `item-${Date.now()}-${++contadorItens}`,
            nome: modelo.nome,
            categoria: modelo.categoria ?? "",
            espacos: modelo.espacos ?? 1,
            quantidade: modelo.quantidade ?? 1,
            descricao: modelo.descricao ?? "",
            origem: modelo.origem ?? "catalogo",
        };
        itens.push(novoItem);
        lista.append(criarCardItem(novoItem, callbacks));
        notificarAlteracao();
    };

    itens.forEach((item) => {
        lista.append(criarCardItem(item, callbacks));
    });
    atualizarVazio();
    atualizarEspacos();

    if (!painel.dataset.listenerAtributos) {
        painel.dataset.listenerAtributos = "true";
        document.addEventListener("extincao:atributos-atualizados", ({ detail }) => {
            if (detail?.ficha) {
                fichaAtiva = detail.ficha;
            }
            atualizarEspacos();
        });
    }

    painel.querySelectorAll("[data-acao-inventario]").forEach((botao) => {
        botao.addEventListener("click", async () => {
            const acao = botao.dataset.acaoInventario;
            const ehAdicionar = acao === "adicionar";
            const detalhe = { acao, ficha: fichaAtiva, itens, atualizar: notificarAlteracao, lista };

            if (acao === "adicionar" && typeof opcoes.aoAdicionar === "function") {
                opcoes.aoAdicionar(detalhe);
            } else if (acao === "criar" && typeof opcoes.aoCriar === "function") {
                opcoes.aoCriar(detalhe);
            }

            painel.dispatchEvent(new CustomEvent("arsenal:inventario-acao", {
                bubbles: true,
                detail: detalhe,
            }));

            const catalogo = await carregarCatalogoItens();
            const categorias = extrairCategoriasCatalogo(catalogo);

            if (ehAdicionar) {
                await abrirModalArsenal({
                    titulo: "Adicionar Item",
                    contexto: { secao: "inventario", ...detalhe },
                    conteudo: ({ corpo, fechar }) => {
                        if (!catalogo.length) {
                            corpo.append(criar(
                                "p",
                                "inventario-vazio",
                                "Nenhum item cadastrado no catálogo.",
                            ));
                            return;
                        }

                        const viewCatalogo = montarCatalogoComCategorias({
                            catalogo,
                            categorias,
                            aoSelecionarItem: (item) => {
                                adicionarItemNaFicha(item);
                                fechar();
                            },
                        });
                        corpo.append(viewCatalogo);
                    },
                });
                return;
            }

            await abrirModalArsenal({
                titulo: "Criar Novo Item",
                contexto: { secao: "inventario", ...detalhe },
                conteudo: ({ corpo, fechar }) => {
                    const { form, focoInicial } = montarFormularioCriarItem({
                        categorias,
                        aoCancelar: fechar,
                        aoConfirmar: (novoModelo) => {
                            adicionarItemNaFicha(novoModelo);
                            fechar();
                        },
                    });
                    corpo.append(form);
                    focoInicial?.focus();
                },
            });
        });
    });
}
