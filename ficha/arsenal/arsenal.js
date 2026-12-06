// Mesma chave usada no arquivo que salva a ficha final
const CHAVE_FICHA_FINAL = "extincao_ficha_final";

// Nomes possíveis de cada campo dentro de ficha.toquesFinais (o primeiro é o padrão)
const CAMPOS_TOQUES_FINAIS = {
    aparencia: ["aparencia"],
    personalidade: ["personalidade"],
    historico: ["historico", "historia"],
    objetivo: ["objetivo", "objetivos"],
};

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

export async function montarModuloArsenal({
                                              containerEl,
                                              ficha,
                                              htmlUrl = "./arsenal.html",
                                          }) {
    if (!containerEl) return;

    const urlResolvida = new URL(htmlUrl, import.meta.url);
    const resposta = await fetch(urlResolvida);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${urlResolvida.pathname}: ${resposta.status}`);
    }
    containerEl.innerHTML = await resposta.text();

    const fichaAtual = ficha ?? lerFichaDoCache();

    iniciarAbas(containerEl);
    iniciarHabilidades(containerEl, fichaAtual);
    iniciarDescricao(containerEl, fichaAtual);
}

let contadorCards = 0;

function normalizarChaveArquetipo(arquetipo) {
    const bruto = typeof arquetipo === "string"
        ? arquetipo
        : (arquetipo?.chave ?? arquetipo?.slug ?? arquetipo?.nome ?? arquetipo?.id ?? "");

    return String(bruto)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

// A habilidade da vocação vem como linhas de texto: "Nome. Descrição...", seguida de subitens opcionais
function criarHabilidadesDeVocacao(vocacao) {
    // "poder" é o nome antigo do campo, ainda presente em fichas salvas antes da renomeação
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

function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function botaoTexto(rotulo, classe, aoClicar) {
    const botao = criar("button", classe, rotulo);
    botao.type = "button";
    botao.addEventListener("click", aoClicar);
    return botao;
}

function iniciarHabilidades(containerEl, ficha) {
    const lista = containerEl.querySelector("#lista-habilidades");
    const painel = containerEl.querySelector("#painel-habilidades");
    if (!lista || !painel) return;

    // Na primeira vez parte das habilidades da vocação e do arquétipo;
    // depois a lista da ficha manda (inclusive vazia, se o usuário excluiu tudo)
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

    habilidades.forEach((habilidade) => {
        lista.append(criarCardHabilidade(habilidade, callbacks));
    });
    atualizarVazio();
}

function criarCardHabilidade(habilidade, { painel, aoAlterar, aoExcluir }) {
    const idCorpo = `habilidade-corpo-${++contadorCards}`;
    let editando = false;

    const card = criar("div", "card-habilidade");

    const cabecalho = criar("button", "card-habilidade-cabecalho");
    cabecalho.type = "button";
    cabecalho.setAttribute("aria-expanded", "false");
    cabecalho.setAttribute("aria-controls", idCorpo);

    const titulo = criar("span", "card-habilidade-nome");
    const seta = criar("span", "card-habilidade-seta");
    seta.setAttribute("aria-hidden", "true");
    cabecalho.append(titulo, seta);

    const corpo = criar("div", "card-habilidade-corpo");
    corpo.id = idCorpo;
    corpo.hidden = true;

    function mostrarLeitura() {
        editando = false;
        titulo.textContent = habilidade.nome;

        const texto = habilidade.descricao
            ? criar("p", "card-habilidade-texto", habilidade.descricao)
            : criar("p", "card-habilidade-texto vazio", "Sem descrição.");
        const acoes = criar("div", "card-habilidade-acoes");

        corpo.replaceChildren(texto, acoes);
        mostrarAcoes(acoes);
    }

    function mostrarAcoes(acoes) {
        acoes.replaceChildren(
            botaoTexto("Editar", "btn-card-habilidade", mostrarEdicao),
            botaoTexto("Excluir", "btn-card-habilidade excluir", () => pedirConfirmacao(acoes)),
        );
    }

    // Excluir pede uma confirmação ali mesmo, para não apagar por um clique sem querer
    function pedirConfirmacao(acoes) {
        const cancelar = botaoTexto("Cancelar", "btn-card-habilidade", () => {
            mostrarAcoes(acoes);
            acoes.querySelector(".excluir")?.focus();
        });

        acoes.replaceChildren(
            criar("span", "card-habilidade-pergunta", "Excluir esta habilidade?"),
            botaoTexto("Sim, excluir", "btn-card-habilidade excluir", () => {
                card.remove();
                aoExcluir(habilidade);
            }),
            cancelar,
        );
        cancelar.focus();
    }

    function mostrarEdicao() {
        editando = true;

        const form = criar("form", "card-habilidade-form");
        form.noValidate = true;

        const campoNome = criar("input", "campo-habilidade");
        campoNome.type = "text";
        campoNome.maxLength = 60;
        campoNome.value = habilidade.nome;
        campoNome.placeholder = "Nome da habilidade";
        campoNome.setAttribute("aria-label", "Nome da habilidade");

        const campoDescricao = criar("textarea", "campo-habilidade");
        campoDescricao.rows = 3;
        campoDescricao.value = habilidade.descricao ?? "";
        campoDescricao.placeholder = "O que a habilidade faz?";
        campoDescricao.setAttribute("aria-label", "Descrição da habilidade");

        const acoes = criar("div", "card-habilidade-acoes");
        const salvar = criar("button", "btn-card-habilidade principal", "Salvar");
        salvar.type = "submit";
        acoes.append(salvar, botaoTexto("Cancelar", "btn-card-habilidade", sairDaEdicao));

        form.append(campoNome, campoDescricao, acoes);
        corpo.replaceChildren(form);

        campoNome.addEventListener("input", () => campoNome.classList.remove("invalido"));
        campoDescricao.addEventListener("input", () => {
            ajustarAltura(campoDescricao, painel);
            manterFimVisivel(campoDescricao, painel);
        });

        form.addEventListener("keydown", (evento) => {
            if (evento.key !== "Escape") return;
            evento.stopPropagation();
            sairDaEdicao();
        });

        form.addEventListener("submit", (evento) => {
            evento.preventDefault();

            const nome = campoNome.value.trim();
            if (!nome) {
                campoNome.classList.add("invalido");
                campoNome.focus();
                return;
            }

            habilidade.nome = nome;
            habilidade.descricao = campoDescricao.value.trim();
            aoAlterar();
            sairDaEdicao();
        });

        ajustarAltura(campoDescricao, painel);
        campoNome.focus();
    }

    function sairDaEdicao() {
        mostrarLeitura();
        corpo.querySelector(".btn-card-habilidade")?.focus();
    }

    cabecalho.addEventListener("click", () => {
        if (editando) return; // não fecha o card no meio da edição

        const abrir = corpo.hidden;
        corpo.hidden = !abrir;
        card.classList.toggle("aberta", abrir);
        cabecalho.setAttribute("aria-expanded", String(abrir));
    });

    mostrarLeitura();
    card.append(cabecalho, corpo);
    return card;
}

function lerFichaDoCache() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_FICHA_FINAL));
    } catch (erro) {
        console.warn("Não foi possível ler a ficha do cache:", erro);
        return null;
    }
}

function salvarFichaNoCache(ficha) {
    try {
        localStorage.setItem(CHAVE_FICHA_FINAL, JSON.stringify(ficha));
    } catch (erro) {
        console.warn("Não foi possível salvar a descrição:", erro);
    }
}

function iniciarDescricao(containerEl, ficha) {
    const painel = containerEl.querySelector("#painel-descricao");
    const campos = containerEl.querySelectorAll("[data-campo]");

    campos.forEach((textarea) => {
        const campo = textarea.dataset.campo;
        const nomes = CAMPOS_TOQUES_FINAIS[campo];

        // Anotações fica direto na ficha; os demais vêm dos toques finais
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

    // Recalcula as alturas quando a aba é aberta ou a largura muda
    let larguraAnterior = 0;
    const lista = containerEl.querySelector(".descricao-campos");
    new ResizeObserver(([entrada]) => {
        const largura = entrada.contentRect.width;
        if (largura === larguraAnterior) return;
        larguraAnterior = largura;
        campos.forEach((textarea) => ajustarAltura(textarea, painel));
    }).observe(lista);
}

function ajustarAltura(textarea, painel) {
    if (!textarea.offsetParent) return; // aba escondida

    const rolagem = painel.scrollTop;
    textarea.style.height = "auto";
    const bordas = textarea.offsetHeight - textarea.clientHeight;
    textarea.style.height = `${textarea.scrollHeight + bordas}px`;
    painel.scrollTop = rolagem;
}

// Ao escrever no final do texto, a rolagem acompanha o cursor
function manterFimVisivel(textarea, painel) {
    if (textarea.selectionEnd !== textarea.value.length) return;

    const sobra = textarea.getBoundingClientRect().bottom - painel.getBoundingClientRect().bottom;
    if (sobra > 0) painel.scrollTop += sobra;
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

        // Navegação pelas setas do teclado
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