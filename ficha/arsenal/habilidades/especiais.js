// arsenal/habilidades/especiais/especiais.js
const ESPECIAIS_GERAIS = [
    {
        id: "esp-aumento-de-atributo",
        nome: "Aumento de atributo",
        descricao: "• Você pode aumentar em +1 o valor de um atributo à sua escolha.",
    },
];

const ESPECIAIS_POR_ARQUETIPO = {
    vigilante: [
        {
            id: "esp-vigilante-letalidade",
            nome: "Letalidade",
            requisito: "Arquétipo: Vigilante",
            descricao: [
                "• Prontidão: Você ganha benefícios por ser o primeiro a jogar em uma cena.",
                "• Combate: Você maximiza os dados de dano no seu primeiro teste de ataque bem-sucedido na cena.",
                "• Investigação: Você consegue pré-analisar um local intocado, garantindo uma redução de 2 na DT do primeiro teste realizado no local, que pode ser aproveitado por seus aliados.",
                "• Posicionamento estratégico: Na rodada em que você adiar a sua ação, ainda poderá usar a sua ação de movimento.",
            ].join("\n"),
        },
        {
            id: "esp-vigilante-utilitarismo",
            nome: "Utilitarismo",
            requisito: "Arquétipo: Vigilante",
            descricao: [
                "• Prontidão: Replica os bônus do primeiro teste para o segundo teste feito em uma cena, caso o primeiro tenha sido bem-sucedido.",
                "• Posicionamento estratégico: Ao adiar a sua rodada, você transfere o bônus da sua primeira ação para o aliado que jogará antes de você; caso adie para depois de um inimigo, você passa o bônus como penalidade (debuff) para ele.",
            ].join("\n"),
        },
    ],
    executor: [
        {
            id: "esp-executor-plus-ultra",
            nome: "Plus ultra",
            requisito: "Arquétipo: Executor",
            descricao: [
                "• O Ímpeto passa a conceder um bônus de 1d6.",
                "• Se o teste em que o Ímpeto for utilizado causar dano ou cura, esse mesmo valor (1d6) também é somado ao dano ou à cura.",
            ].join("\n"),
        },
        {
            id: "esp-executor-impeto-orgulhoso",
            nome: "Ímpeto orgulhoso",
            requisito: "Arquétipo: Executor",
            descricao: [
                "• O primeiro sucesso que você obtiver em uma cena também concede 1 Ímpeto.",
                "• Ao gastar 3 Ímpetos para ganhar uma ação padrão extra, você também ganha uma ação de movimento adicional.",
            ].join("\n"),
        },
    ],
    estrategista: [
        {
            id: "esp-estrategista-sempre-em-movimento",
            nome: "Sempre em movimento",
            requisito: "Arquétipo: Estrategista",
            descricao: [
                "• Você pode se deslocar normalmente mesmo que tenha gasto uma ação de movimento no turno que não tenha sido usada para deslocamento.",
                "• Exemplo: você pode usar uma ação de movimento para Mirar e ainda se movimentar no mesmo turno.",
            ].join("\n"),
        },
        {
            id: "esp-estrategista-sabe-tudo",
            nome: "Sabe tudo",
            requisito: "Arquétipo: Estrategista",
            descricao: [
                "• O bônus concedido por preparar uma ação passa a ser +5, independentemente do atributo exigido pelo teste.",
                "• Esse bônus de +5 também se aplica ao dano ou à cura caso o teste resulte neles.",
            ].join("\n"),
        },
    ],
};

const ESPECIAIS_POR_VOCACAO = {
    perspicaz: [
        {
            id: "esp-vocacao-perspicaz-ponto-fraco-aprimorado",
            nome: "Ponto fraco aprimorado",
            requisito: "Vocação: Perspicaz",
            descricao: [
                "• Você não precisa mais gastar 2 PD para somar sua Inteligência ao dano de um ataque.",
                "• Se o ataque for um acerto crítico, o bônus adicional em vez disso passa a ser (Inteligência)d4.",
                "• Exemplo: com 3 de Inteligência, um acerto crítico soma 3d4 ao dano causado.",
            ].join("\n"),
        },
    ],
    entusiasta: [
        {
            id: "esp-vocacao-entusiasta-estalo-aprimorado",
            nome: "Estalo aprimorado",
            requisito: "Vocação: Entusiasta",
            descricao: [
                "• A redução da DT (inclusive a margem de crítico) passa de 2 para 3.",
                "• O bônus concedido até o fim da cena aumenta de +2 para +3 e passa a abranger também perícias de Presença, além das de Inteligência.",
                "• Você ganha treinamento em uma perícia à sua escolha.",
            ].join("\n"),
        },
    ],
    devotado: [
        {
            id: "esp-vocacao-devotado-guardiao-aprimorado",
            nome: "Guardião aprimorado",
            requisito: "Vocação: Devotado",
            descricao: [
                "• Você pode ativar esta habilidade antes de o inimigo acertar um aliado, tentando bloquear o ataque com a sua própria Defesa (CA).",
                "• Se conseguir bloquear o ataque, você pode realizar um contra-ataque contra o inimigo na mesma rodada.",
            ].join("\n"),
        },
    ],
    cuidador: [
        {
            id: "esp-vocacao-cuidador-remedio-improvisado-aprimorado",
            nome: "Remédio improvisado aprimorado",
            requisito: "Vocação: Cuidador",
            descricao: [
                "• O suprimento médico criado passa a curar 2d6 + sua Inteligência.",
                "• Cada suprimento médico passa a ocupar apenas meio espaço (0,5) no inventário.",
                "• Essa fração de meio espaço vale exclusivamente para armazenar mais suprimentos médicos — não existem armas ocupando meio espaço no inventário (fora esta habilidade, espaços seguem apenas em valores inteiros).",
            ].join("\n"),
        },
    ],
    calculista: [
        {
            id: "esp-vocacao-calculista-cerco-aprimorado",
            nome: "Cerco aprimorado",
            requisito: "Vocação: Calculista",
            descricao: [
                "• Cerco pode ser executado como uma ação de movimento e reúne os benefícios padrão de um teste de Tática junto aos benefícios da própria habilidade.",
                "• Exemplo: você pode analisar uma criatura para ativar o bônus de Cerco e, no mesmo teste, ler o ambiente para obter uma vantagem extra.",
            ].join("\n"),
        },
    ],
    bruto: [
        {
            id: "esp-vocacao-bruto-peso-do-corpo-aprimorado",
            nome: "Peso do corpo aprimorado",
            requisito: "Vocação: Bruto",
            descricao: [
                "• Deixa de haver limite de uso trocando PD por PV: a partir do 2º uso pagando com PV na cena, o custo passa a ser 2 PV por ativação em vez de 1.",
                "• Seguindo a mesma regra de custo em PV ou PD, você pode gastar +2 (em PV ou PD) para tentar derrubar ou empurrar o alvo.",
            ].join("\n"),
        },
    ],
    oportunista: [
        {
            id: "esp-vocacao-oportunista-golpe-de-oportunidade-aprimorado",
            nome: "Golpe de oportunidade aprimorado",
            requisito: "Vocação: Oportunista",
            descricao: [
                "• Ataques feitos com Golpe de oportunidade reduzem a margem de ameaça em 1 ponto adicional e aumentam em +1x o multiplicador de acerto crítico.",
            ].join("\n"),
        },
    ],
    sociavel: [
        {
            id: "esp-vocacao-sociavel-incentivo-aprimorado",
            nome: "Incentivo aprimorado",
            requisito: "Vocação: Sociável",
            descricao: [
                "• Ao incentivar um aliado, você pode escolher um dos bônus abaixo:",
                "• Energético: O aliado incentivado não gasta PD (até o limite de 5 PD) na primeira habilidade que usar após o incentivo.",
                "• Pesado: O aliado incentivado recebe 2d6 PV temporários e +2 no próximo ataque que realizar após ser incentivado.",
            ].join("\n"),
        },
    ],
};

function normalizarTexto(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function extrairChaveArquetipo(ficha) {
    const arquetipo = ficha?.arquetipo;
    const bruto = typeof arquetipo === "string"
        ? arquetipo
        : (arquetipo?.chave ?? arquetipo?.slug ?? arquetipo?.nome ?? arquetipo?.id ?? "");

    const limpo = normalizarTexto(bruto);
    if (limpo.includes("vigil")) return "vigilante";
    if (limpo.includes("exec")) return "executor";
    if (limpo.includes("estrat")) return "estrategista";
    return limpo;
}

function extrairChaveVocacao(ficha) {
    const vocacao = ficha?.vocacao;
    const bruto = typeof vocacao === "string"
        ? vocacao
        : (vocacao?.chave ?? vocacao?.slug ?? vocacao?.id ?? vocacao?.nome ?? "");

    const limpo = normalizarTexto(bruto);
    if (limpo.includes("perspic")) return "perspicaz";
    if (limpo.includes("entusi")) return "entusiasta";
    if (limpo.includes("devot")) return "devotado";
    if (limpo.includes("cuidad")) return "cuidador";
    if (limpo.includes("calcul")) return "calculista";
    if (limpo.includes("brut")) return "bruto";
    if (limpo.includes("oportun")) return "oportunista";
    if (limpo.includes("sociav")) return "sociavel";
    if (limpo.includes("estranh")) return "estranho";
    return limpo;
}

export function obterEspeciaisDisponiveis(catalogoBase, ficha) {
    const base = Array.isArray(catalogoBase) && catalogoBase.length
        ? catalogoBase
        : ESPECIAIS_GERAIS;

    const chaveArquetipo = extrairChaveArquetipo(ficha);
    const chaveVocacao = extrairChaveVocacao(ficha);

    const condicionais = [];

    if (chaveArquetipo && ESPECIAIS_POR_ARQUETIPO[chaveArquetipo]) {
        condicionais.push(...ESPECIAIS_POR_ARQUETIPO[chaveArquetipo]);
    }

    if (chaveVocacao && ESPECIAIS_POR_VOCACAO[chaveVocacao]) {
        condicionais.push(...ESPECIAIS_POR_VOCACAO[chaveVocacao]);
    }

    return [...base, ...condicionais];
}

export async function carregarCatalogoEspeciais() {
    return ESPECIAIS_GERAIS.map((item) => ({ ...item }));
}

export function montarListaEspeciais({
                                         catalogo,
                                         ficha,
                                         criar,
                                         botaoTexto,
                                         aoSelecionarHabilidade,
                                     }) {
    const container = criar("div");
    const itensDisponiveis = obterEspeciaisDisponiveis(catalogo, ficha);

    const inputBusca = criar("input", "catalogo-hab-busca");
    inputBusca.type = "search";
    inputBusca.placeholder = "Pesquisar especiais...";
    inputBusca.setAttribute("aria-label", "Pesquisar habilidades especiais");

    const listaEl = criar("div", "catalogo-modal-lista");
    let termoBusca = "";

    function renderizar() {
        const buscaLimpa = normalizarTexto(termoBusca);

        const filtradas = buscaLimpa
            ? itensDisponiveis.filter((hab) => {
                const alvo = normalizarTexto(
                    `${hab?.nome ?? ""} ${hab?.requisito ?? ""} ${hab?.descricao ?? ""}`,
                );
                return alvo.includes(buscaLimpa);
            })
            : itensDisponiveis;

        if (!filtradas.length) {
            listaEl.replaceChildren(
                criar("p", "habilidades-vazio", "Nenhuma habilidade especial encontrada."),
            );
            return;
        }

        const cards = filtradas.map((hab) => {
            const linha = criar("div", "catalogo-modal-item");
            const info = criar("div", "catalogo-modal-info");
            info.append(criar("span", "catalogo-modal-titulo", hab.nome));

            if (hab.requisito) {
                info.append(criar("span", "catalogo-modal-meta", hab.requisito));
            }
            if (hab.descricao) {
                info.append(criar("p", "catalogo-modal-descricao", hab.descricao));
            }

            const btnAdd = botaoTexto("Adicionar", "btn-habilidade-acao destaque", () => {
                aoSelecionarHabilidade({
                    ...hab,
                    tipo: "Especiais",
                });
            });

            linha.append(info, btnAdd);
            return linha;
        });

        listaEl.replaceChildren(...cards);
    }

    inputBusca.addEventListener("input", () => {
        termoBusca = inputBusca.value;
        renderizar();
    });

    container.append(inputBusca, listaEl);
    renderizar();
    return container;
}
