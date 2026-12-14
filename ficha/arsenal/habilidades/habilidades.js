// arsenal/habilidades/habilidades.js
import { botaoTexto, criar, salvarFichaNoCache } from "../compartilhado/cache-ficha.js";
import { criarCardEditavel } from "../compartilhado/card-editavel/card-editavel.js";
import { aplicarDicionario } from "../compartilhado/dicionario/dicionario.js";
import { abrirModalArsenal } from "../compartilhado/modal/modal.js";
import {
    carregarCatalogoEspeciais,
    montarListaEspeciais,
} from "./especiais.js";

const CSS_CARD_URL = new URL("../compartilhado/card-editavel/card-editavel.css", import.meta.url);

const CATALOGO_HABILIDADES_URL = new URL("./catalogo-habilidades.json", import.meta.url);

const TIPOS_HABILIDADE = ["Habilidades", "Especiais"];

const CATEGORIAS_NAO_ESPECIAIS = [
    "Combate corpo a corpo",
    "Combate a distancia",
    "Combate geral",
    "Defesa",
    "Suporte",
    "Investigacao",
    "Social",
    "Outros",
];

const HABILIDADES_POR_ARQUETIPO = {
    executor: [
        {
            id: "arquetipo-executor-impeto",
            nome: "Ímpeto",
            descricao: [
                "• Ao falhar, ganha um ímpeto que permanece até ao final da cena.",
                "• Você pode acumular 3 ímpetos por cena.",
                "• Ao consumir um ímpeto, você ganha um bônus de 1d4 em um teste.",
                "• Ao gastar 3 ímpetos, você pode ganhar um bônus de 1d4 em uma perícia que permanecerá pela cena inteira.",
                "• Ao gastar 3 ímpetos, você ganha uma ação padrão extra.",
            ].join("\n"),
            origem: "arquetipo",
        },
    ],
    estrategista: [
        {
            id: "arquetipo-estrategista-preparar-acao",
            nome: "Preparar ação",
            descricao: [
                "• Você pode usar uma rodada para preparar uma ação.",
                "• Ao realizar uma ação previamente preparada, você soma o atributo utilizado no teste duas vezes. Caso o resultado deste teste seja dano ou cura, o atributo é somado duas vezes também.",
                "• Exemplo: ao socar uma criatura, tendo 3 de força na ficha, soma 6 ao teste e ao dano se acertar.",
                "• A preparação da ação deve ser específica; não é possível preparar um soco em um ambiente calmo para caso uma criatura venha, você ganhar vantagem.",
                "• Ao consumir 2 de PD, você pode preparar uma ação com uma ação padrão, ao invés de uma rodada.",
                "• Uma vez por cena, ao consumir 4 de PD, você pode preparar uma ação utilizando uma ação de movimento.",
            ].join("\n"),
            origem: "arquetipo",
        },
    ],
    vigilante: [
        {
            id: "arquetipo-vigilante-iniciativa-aprimorada",
            nome: "Iniciativa aprimorada",
            descricao: "• Ganha vantagem em testes de iniciativa.",
            origem: "arquetipo",
        },
        {
            id: "arquetipo-vigilante-timing-estrategico",
            nome: "Timing estratégico",
            descricao: "• Você pode adiar a sua ação na rodada.",
            origem: "arquetipo",
        },
        {
            id: "arquetipo-vigilante-sempre-em-alerta",
            nome: "Sempre em alerta",
            descricao: "• Você não pode ser surpreendido.",
            origem: "arquetipo",
        },
        {
            id: "arquetipo-vigilante-inicio-promissor",
            nome: "Início promissor",
            descricao: [
                "• O primeiro teste que você faz em uma cena soma o atributo utilizado no teste duas vezes. Caso o resultado deste teste seja dano ou cura, o atributo é somado duas vezes também.",
                "• Exemplo: ao socar uma criatura, tendo 3 de força na ficha, soma 6 ao teste e ao dano se acertar.",
            ].join("\n"),
            origem: "arquetipo",
        },
    ],
};

let contadorCards = 0;

function garantirCssCardCompartilhado() {
    if (document.querySelector(`link[rel="stylesheet"][href="${CSS_CARD_URL.href}"]`)) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS_CARD_URL.href;
    document.head.append(link);
}

async function carregarCatalogoHabilidades() {
    const resposta = await fetch(CATALOGO_HABILIDADES_URL);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar catalogo-habilidades.json: ${resposta.status}`);
    }
    const dados = await resposta.json();
    return Array.isArray(dados) ? dados : [];
}

function normalizarTexto(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function normalizarChaveArquetipo(arquetipo) {
    const bruto = typeof arquetipo === "string"
        ? arquetipo
        : (arquetipo?.chave ?? arquetipo?.slug ?? arquetipo?.nome ?? arquetipo?.id ?? "");

    return normalizarTexto(bruto);
}

function criarHabilidadesDeVocacao(vocacao) {
    const linhas = vocacao?.habilidade ?? vocacao?.poder;
    if (!Array.isArray(linhas) || !linhas.length) return [];

    const [primeira, ...subitens] = linhas;
    const corte = primeira.indexOf(". ");
    const abertura = corte > 0 ? primeira.slice(corte + 2) : primeira;

    return [{
        id: `vocacao-${vocacao.id ?? "habilidade"}`,
        nome: corte > 0 ? primeira.slice(0, corte) : (vocacao.nome ?? "Habilidade"),
        descricao: [abertura, ...subitens.map((subitem) => `• ${subitem}`)].join("\n"),
        origem: "vocacao",
    }];
}

function criarHabilidadesDeArquetipo(arquetipo) {
    const chave = normalizarChaveArquetipo(arquetipo);
    const modelo = HABILIDADES_POR_ARQUETIPO[chave];
    if (!modelo) return [];

    return modelo.map((item) => ({ ...item }));
}

function criarHabilidadesIniciais(ficha) {
    return [
        ...criarHabilidadesDeVocacao(ficha?.vocacao),
        ...criarHabilidadesDeArquetipo(ficha?.arquetipo),
    ];
}

function montarCatalogoHabilidadesModal({
                                            ficha,
                                            catalogoHabilidades,
                                            catalogoEspeciais,
                                            aoSelecionarHabilidade,
                                        }) {
    const container = criar("div");

    let tipoAtivo = "Habilidades";
    let categoriaAtiva = CATEGORIAS_NAO_ESPECIAIS[0];
    let termoBusca = "";

    const grupoFiltros = criar("div", "catalogo-hab-filtros-grupo");
    const linhaCategoriaWrap = criar("div");
    const areaConteudo = criar("div");

    function criarLinhaBotoes(rotulo, opcoes, valorAtual, aoMudar) {
        const linha = criar("div", "catalogo-hab-linha-filtro");
        linha.append(criar("span", "catalogo-hab-rotulo-filtro", rotulo));

        const botoes = [];
        opcoes.forEach((opcao) => {
            const ativa = normalizarTexto(opcao) === normalizarTexto(valorAtual);
            const btn = botaoTexto(
                opcao,
                ativa ? "btn-filtro-hab ativa" : "btn-filtro-hab",
                () => {
                    botoes.forEach(({ botao, valor }) => {
                        const selecionado = normalizarTexto(valor) === normalizarTexto(opcao);
                        botao.classList.toggle("ativa", selecionado);
                        botao.setAttribute("aria-pressed", String(selecionado));
                    });
                    aoMudar(opcao);
                },
            );
            btn.setAttribute("aria-pressed", String(ativa));
            botoes.push({ botao: btn, valor: opcao });
            linha.append(btn);
        });

        return linha;
    }

    function renderizarHabilidadesComuns() {
        linhaCategoriaWrap.hidden = false;
        linhaCategoriaWrap.replaceChildren(
            criarLinhaBotoes(
                "Categoria",
                CATEGORIAS_NAO_ESPECIAIS,
                categoriaAtiva,
                (novaCategoria) => {
                    categoriaAtiva = novaCategoria;
                    renderizarArea();
                },
            ),
        );

        const wrapComum = criar("div");
        const inputBusca = criar("input", "catalogo-hab-busca");
        inputBusca.type = "search";
        inputBusca.value = termoBusca;
        inputBusca.placeholder = `Pesquisar em ${categoriaAtiva}...`;
        inputBusca.setAttribute("aria-label", "Pesquisar habilidades na categoria selecionada");

        const listaEl = criar("div", "catalogo-modal-lista");

        function atualizarLista() {
            const buscaLimpa = normalizarTexto(termoBusca);

            const filtradas = catalogoHabilidades.filter((hab) => {
                const catItem = normalizarTexto(hab?.categoria);
                if (catItem !== normalizarTexto(categoriaAtiva)) return false;

                if (!buscaLimpa) return true;
                const alvo = normalizarTexto(
                    `${hab?.nome ?? ""} ${hab?.categoria ?? ""} ${hab?.descricao ?? ""}`,
                );
                return alvo.includes(buscaLimpa);
            });

            if (!filtradas.length) {
                listaEl.replaceChildren(
                    criar("p", "habilidades-vazio", "Nenhuma habilidade encontrada nessa categoria."),
                );
                return;
            }

            const cards = filtradas.map((hab) => {
                const linha = criar("div", "catalogo-modal-item");
                const info = criar("div", "catalogo-modal-info");
                info.append(criar("span", "catalogo-modal-titulo", hab.nome));

                if (hab.categoria) {
                    info.append(criar("span", "catalogo-modal-meta", hab.categoria));
                }
                if (hab.descricao) {
                    info.append(criar("p", "catalogo-modal-descricao", hab.descricao));
                }

                const btnAdd = botaoTexto("Adicionar", "btn-habilidade-acao destaque", () => {
                    aoSelecionarHabilidade({
                        ...hab,
                        tipo: "Habilidades",
                    });
                });

                linha.append(info, btnAdd);
                return linha;
            });

            listaEl.replaceChildren(...cards);
            aplicarDicionario(listaEl);
        }

        inputBusca.addEventListener("input", () => {
            termoBusca = inputBusca.value;
            atualizarLista();
        });

        wrapComum.append(inputBusca, listaEl);
        areaConteudo.replaceChildren(wrapComum);
        atualizarLista();
    }

    function renderizarArea() {
        if (tipoAtivo === "Especiais") {
            linhaCategoriaWrap.hidden = true;
            linhaCategoriaWrap.replaceChildren();

            const listaEsp = montarListaEspeciais({
                catalogo: catalogoEspeciais,
                ficha,
                criar,
                botaoTexto,
                aoSelecionarHabilidade,
            });
            areaConteudo.replaceChildren(listaEsp);
            aplicarDicionario(listaEsp);
            return;
        }

        renderizarHabilidadesComuns();
    }

    const linhaTipo = criarLinhaBotoes("Tipo", TIPOS_HABILIDADE, tipoAtivo, (novoTipo) => {
        tipoAtivo = novoTipo;
        termoBusca = "";
        renderizarArea();
    });

    grupoFiltros.append(linhaTipo, linhaCategoriaWrap);
    container.append(grupoFiltros, areaConteudo);

    renderizarArea();
    return container;
}

function montarFormularioCriarHabilidade({ aoConfirmar, aoCancelar }) {
    const form = criar("form", "card-arsenal-form");
    form.noValidate = true;

    const campoNome = criar("input", "campo-arsenal");
    campoNome.type = "text";
    campoNome.maxLength = 60;
    campoNome.placeholder = "Nome da habilidade";
    campoNome.setAttribute("aria-label", "Nome da habilidade");

    const selectCategoria = criar("select", "campo-arsenal");
    selectCategoria.setAttribute("aria-label", "Categoria da habilidade");
    CATEGORIAS_NAO_ESPECIAIS.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        selectCategoria.append(opt);
    });

    const campoDescricao = criar("textarea", "campo-arsenal");
    campoDescricao.rows = 4;
    campoDescricao.placeholder = "O que a habilidade faz?";
    campoDescricao.setAttribute("aria-label", "Descrição da habilidade");

    const acoes = criar("div", "card-arsenal-acoes");
    const btnCancelar = botaoTexto("Cancelar", "btn-habilidade-acao discreto", aoCancelar);
    const btnSalvar = criar("button", "btn-habilidade-acao destaque", "Salvar habilidade");
    btnSalvar.type = "submit";
    acoes.append(btnCancelar, btnSalvar);

    form.append(campoNome, selectCategoria, campoDescricao, acoes);

    campoNome.addEventListener("input", () => campoNome.classList.remove("invalido"));

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const nome = campoNome.value.trim();
        if (!nome) {
            campoNome.classList.add("invalido");
            campoNome.focus();
            return;
        }

        aoConfirmar({
            nome,
            categoria: selectCategoria.value,
            descricao: campoDescricao.value.trim(),
            origem: "criada",
        });
    });

    return { form, focoInicial: campoNome };
}

export function iniciarHabilidades(containerEl, ficha) {
    const lista = containerEl.querySelector("#lista-habilidades");
    const painel = containerEl.querySelector("#painel-habilidades");
    if (!lista || !painel) return;

    garantirCssCardCompartilhado();
    aplicarDicionario(containerEl);

    const habilidades = Array.isArray(ficha?.habilidades)
        ? ficha.habilidades
        : criarHabilidadesIniciais(ficha);
    if (ficha) ficha.habilidades = habilidades;

    const vazio = criar("p", "habilidades-vazio", "Nenhuma habilidade ainda.");
    lista.append(vazio);

    const atualizarVazio = () => {
        vazio.hidden = habilidades.length > 0;
    };

    const callbacks = {
        painel,
        aoAlterar: () => {
            if (ficha) salvarFichaNoCache(ficha);
        },
        aoExcluir: (habilidade) => {
            const posicao = habilidades.indexOf(habilidade);
            if (posicao >= 0) habilidades.splice(posicao, 1);
            if (ficha) salvarFichaNoCache(ficha);
            atualizarVazio();
            containerEl.querySelector("[data-acao='adicionar']")?.focus();
        },
    };

    const adicionarHabilidadeNaFicha = (modelo) => {
        const nova = {
            id: modelo.id
                ? `${modelo.id}-${Date.now()}-${++contadorCards}`
                : `habilidade-${Date.now()}-${++contadorCards}`,
            nome: modelo.nome,
            tipo: modelo.tipo ?? "Habilidades",
            categoria: modelo.categoria ?? "",
            descricao: modelo.descricao ?? "",
            origem: modelo.origem ?? "catalogo",
        };
        habilidades.push(nova);
        if (ficha) salvarFichaNoCache(ficha);
        lista.append(criarCardHabilidade(nova, callbacks));
        atualizarVazio();
    };

    habilidades.forEach((habilidade) => {
        lista.append(criarCardHabilidade(habilidade, callbacks));
    });
    atualizarVazio();

    painel.querySelectorAll("[data-acao]").forEach((botao) => {
        botao.addEventListener("click", async () => {
            const acao = botao.dataset.acao;
            const ehAdicionar = acao === "adicionar";

            if (ehAdicionar) {
                const [catalogoHabilidades, catalogoEspeciais] = await Promise.all([
                    carregarCatalogoHabilidades(),
                    carregarCatalogoEspeciais(),
                ]);

                await abrirModalArsenal({
                    titulo: "Adicionar Habilidade",
                    contexto: { secao: "habilidades", acao, ficha, habilidades },
                    conteudo: ({ corpo, fechar }) => {
                        corpo.append(
                            montarCatalogoHabilidadesModal({
                                ficha,
                                catalogoHabilidades,
                                catalogoEspeciais,
                                aoSelecionarHabilidade: (hab) => {
                                    adicionarHabilidadeNaFicha(hab);
                                    fechar();
                                },
                            }),
                        );
                    },
                });
                return;
            }

            await abrirModalArsenal({
                titulo: "Criar Nova Habilidade",
                contexto: { secao: "habilidades", acao, ficha, habilidades, atualizarVazio },
                conteudo: ({ corpo, fechar }) => {
                    const { form, focoInicial } = montarFormularioCriarHabilidade({
                        aoCancelar: fechar,
                        aoConfirmar: (novaHabilidade) => {
                            adicionarHabilidadeNaFicha(novaHabilidade);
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

function criarCardHabilidade(habilidade, callbacks) {
    return criarCardEditavel({
        dado: habilidade,
        painel: callbacks.painel,
        rotuloTipo: "habilidade",
        perguntaExclusao: "Excluir esta habilidade?",
        obterTitulo: (dado) => dado.nome,
        obterSubtitulo: (dado) => dado.categoria ?? "",
        obterTexto: (dado) => dado.descricao ?? "",
        textoVazio: "Sem descrição.",
        construirCamposEdicao: (dado) => {
            const campoNome = criar("input", "campo-arsenal");
            campoNome.type = "text";
            campoNome.maxLength = 60;
            campoNome.value = dado.nome ?? "";
            campoNome.placeholder = "Nome da habilidade";
            campoNome.setAttribute("aria-label", "Nome da habilidade");

            const selectCategoria = criar("select", "campo-arsenal");
            selectCategoria.setAttribute("aria-label", "Categoria da habilidade");
            CATEGORIAS_NAO_ESPECIAIS.forEach((cat) => {
                const opt = document.createElement("option");
                opt.value = cat;
                opt.textContent = cat;
                if (normalizarTexto(cat) === normalizarTexto(dado.categoria)) {
                    opt.selected = true;
                }
                selectCategoria.append(opt);
            });

            const campoDescricao = criar("textarea", "campo-arsenal");
            campoDescricao.rows = 3;
            campoDescricao.value = dado.descricao ?? "";
            campoDescricao.placeholder = "O que a habilidade faz?";
            campoDescricao.setAttribute("aria-label", "Descrição da habilidade");

            campoNome.addEventListener("input", () => campoNome.classList.remove("invalido"));

            return {
                elementos: [campoNome, selectCategoria, campoDescricao],
                campoFoco: campoNome,
                textareasAutoAltura: [campoDescricao],
                validarEExtrair: () => {
                    const nome = campoNome.value.trim();
                    if (!nome) {
                        campoNome.classList.add("invalido");
                        return { valido: false, foco: campoNome };
                    }
                    return {
                        valido: true,
                        valores: {
                            nome,
                            categoria: selectCategoria.value,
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
