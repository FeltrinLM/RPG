const VOCACOES = [
    {
        id: "devotado",
        nome: "Devotado",
        historia:
            "Quando tudo desabou, não foi a força nem a esperteza que te manteve vivo, foi ter alguém para proteger. Os outros corriam para se salvar, e você se pegou parando, voltando, ficando entre eles e o perigo. É isso que você é agora: aquele que não deixa ninguém para trás.",
        periciaTreinada: "Fortitude",
        habilidade: [
            "Guardião. Uma vez por turno, gastando 2 PD, você pode receber um ataque que um aliado receberia à distância média.",
        ],
    },
    {
        id: "cuidador",
        nome: "Cuidador",
        historia:
            "Tanta gente caiu na sua frente que, em algum momento, você parou de contar e passou a agir. Não é caçando nem lutando que você faz diferença, e sim mantendo os outros respirando. Cada pessoa de pé no grupo é uma vitória sua, e cada uma que se vai pesa em dobro.",
        periciaTreinada: "Sobrevivência",
        habilidade: [
            "Remédio improvisado. Por 2 PD, você pode fazer um teste de Sobrevivência para coletar recursos próximos. Se for bem-sucedido, cria um suprimento médico que cura 1d6 de quem o consumir e ocupa 1 espaço no inventário.",
        ],
    },
    {
        id: "calculista",
        nome: "Calculista",
        historia:
            "Numa luta, o que mata não é a falta de força, é a falta de plano. Você descobriu isso observando o bicho, o terreno e o grupo ao mesmo tempo, e notando que ninguém mais estava fazendo essa conta. Alguém precisa decidir quem vai por onde, e você aprendeu a ser essa pessoa.",
        periciaTreinada: "Tática",
        habilidade: [
            "Cerco. Uma vez por combate, gastando 4 PD, você aprimora um teste de Tática. O teste passa a exigir uma ação padrão em vez de uma ação de movimento. Se for bem-sucedido, os ataques de cada jogador, o seu e os dos seus companheiros, somam ao dano a Inteligência de quem está atacando. (Ex: um aliado com 0 de Inteligência não ganha nada.)",
        ],
    },
    {
        id: "perspicaz",
        nome: "Perspicaz",
        historia:
            "Você nunca vai ser o mais forte do grupo, e já aceitou isso. Em compensação, observou o bastante para aprender que todo ser vivo tem um lugar onde dói.",
        periciaTreinada: "Luta ou Pontaria",
        habilidade: [
            "Ponto fraco. Ao gastar 2 PD, você soma a sua Inteligência ao dano de um ataque. Essa soma acontece automaticamente, e de graça, se o ataque for um crítico.",
        ],
    },
    {
        id: "bruto",
        nome: "Bruto",
        historia:
            "Enquanto os outros aprendiam truques, o seu corpo te ensinou outra coisa: aguentar. Você levou pancada, ficou de pé, devolveu com tudo e viu que funcionava. No seu mundo, o melhor plano continua sendo não cair.",
        periciaTreinada: "Luta",
        habilidade: [
            "Peso do corpo. Ao gastar 2 PD, você soma a sua Vitalidade ao dano de um ataque. Uma vez por cena, pode usar esta habilidade com 1 PV.",
        ],
    },
    {
        id: "oportunista",
        nome: "Oportunista",
        historia:
            "Enfrentar um predador maior de frente é um jeito rápido de morrer, e você sempre soube disso. Então aprendeu a esperar: o instante em que o animal olha para o outro lado, o ponto que ficou sem proteção. Você não luta limpo. Luta para ganhar.",
        periciaTreinada: "Sorrateiridade",
        habilidade: [
            "Golpe de oportunidade. Quando atinge um alvo desprevenido, ou um alvo que você esteja flanqueando, você pode gastar 2 PD para adicionar 1d6 ao dano, o dano proveniente dessa habilidade é considerado letal",
        ],
    },
    {
        id: "sociavel",
        nome: "Sociável",
        historia:
            "Sozinho, ninguém dura. Você viu grupos inteiros desmoronarem por falta de comida, mas viu outros se desfazerem por falta de ânimo. Foi aí que entendeu o seu papel: ser a razão pela qual os outros ainda acreditam que dá.",
        periciaTreinada: "Social",
        habilidade: [
            "Incentivo. Por 2PD e uma  ação padrão, você consegue incentivar um aliado. Um aliado nao pode ser incentivado mais de uma vez a cada descanso curto. Um aliado incentivado terá uma vantagem direta ao gastar PD’s em habilidades que:",
            "Exijam um teste: ganham +1d6 no teste (Ex: Ao incentivar um entusiasta, ele terá +1d6 no teste de conhecimento ancestrais ao usar a habilidade estalo).",
            "Causem dano: Maximizam o dado de dano proveniente da habilidade (Ex: Ao incentivar um oportunista, ele não precisará rolar 1d6 para calcular o dano da sua habilidade, pois esse dado será automaticamente maximizado para 6)",
            "Recuperem vida: Maximizam o dado de cura proveniente da habilidade (Ex: Ao incentivar um cuidador, o suprimento criado por ele curará  6, e não 1d6)",
        ],
    },
    {
        id: "entusiasta",
        nome: "Entusiasta",
        historia:
            "Ninguém vivo viu o mundo antigo, mas você não consegue parar de querer entendê-lo. Placas desbotadas, pedaços de máquinas, histórias recontadas tantas vezes que viraram lenda: você junta tudo, como peças de um quebra-cabeça que ninguém mais se importa em montar. Um dia, uma dessas peças encaixou justamente quando era preciso e abriu uma porta que nada mais abria. Desde então, cada coisa que você aprende sobre aquele mundo é uma chance a mais de continuar vivo neste.",
        periciaTreinada: "Conhecimentos ancestrais",
        habilidade: [
            "Estalo. Ao gastar 2 PD em um teste de Conhecimentos ancestrais, você reduz a DT em 2 e aumenta a margem de ameaca do teste em 2 (ex: um teste de DT 15 passa a ser DT 13; se tirar 18 no dado, você recebe os benefícios do crítico). Além disso, ao passar nesse teste, você ganha +2 em todas as perícias de Inteligência até o fim da cena.",
        ],
    },
    {
        id: "estranho",
        nome: "Estranho",
        historia:
            "Por que os outros não se questionam o porquê de o ser humano não ter evoluído junto com os animais? Não conseguem admirar a beleza dessas criaturas? Mortais? Sim, porém foi isso que permitiu que elas dominassem o mundo. Você é estranho por invejar essa força? Por ter curiosidade de como é estar no topo da cadeia alimentar novamente? Talvez eles é que sejam os estranhos.",
        periciaTreinada: "Vontade",
        habilidade: [
            "Mordida assimiladora. Gastando 5 PD, você pode morder um alvo em distância corpo a corpo. Quem sabe o que acontece depois :)",
        ],
    },
];

let vocacaoSelecionadaId = null;
let vocacaoAbertaId = null;

const containerVocacoes = document.getElementById("lista-vocacoes");
const badgeVocacao = document.getElementById("vocacao-status-atual");

function irParaModificadorStatus() {
    const abaModificadores = document.getElementById("aba-modificadores");
    if (!abaModificadores) return;

    if (window.bootstrap?.Tab) {
        const instancia = window.bootstrap.Tab.getOrCreateInstance(abaModificadores);
        instancia.show();
    } else {
        abaModificadores.click();
    }
}

function montarBlocoHabilidade(habilidadeLinhas) {
    if (habilidadeLinhas.length <= 1) {
        return `<div class="vocacao-detalhe"><span class="vocacao-rotulo">Habilidade:</span>${habilidadeLinhas[0]}</div>`;
    }

    const [cabeca, ...subitens] = habilidadeLinhas;
    const itensHtml = subitens.map((item) => `<li>${item}</li>`).join("");

    return `
        <div class="vocacao-detalhe">
            <span class="vocacao-rotulo">Habilidade:</span>${cabeca}
            <ul class="vocacao-sublista">${itensHtml}</ul>
        </div>
    `;
}

function atualizarEstadoVocacoes() {
    if (!containerVocacoes) return;

    const cards = containerVocacoes.querySelectorAll(".card-vocacao");
    cards.forEach((card) => {
        const id = card.dataset.id;
        const estaSelecionada = id === vocacaoSelecionadaId;
        const estaAberta = id === vocacaoAbertaId;

        card.classList.toggle("selecionada", estaSelecionada);
        card.classList.toggle("aberta", estaAberta);

        const cabecalho = card.querySelector(".card-vocacao-cabecalho");
        if (cabecalho) {
            cabecalho.setAttribute("aria-expanded", String(estaAberta));
        }

        const corpo = card.querySelector(".card-vocacao-corpo");
        if (corpo) {
            corpo.hidden = !estaAberta;
        }

        const btnEscolher = card.querySelector(".btn-escolher-vocacao");
        if (btnEscolher) {
            btnEscolher.textContent = estaSelecionada ? "Escolhida" : "Escolher";
            btnEscolher.setAttribute("aria-pressed", String(estaSelecionada));
        }
    });

    if (badgeVocacao) {
        const escolhida = VOCACOES.find((v) => v.id === vocacaoSelecionadaId);
        badgeVocacao.innerHTML = escolhida
            ? `Selecionado: <strong>${escolhida.nome}</strong>`
            : `Selecionado: <strong>Nenhuma</strong>`;
    }
}

function renderizarVocacoes() {
    if (!containerVocacoes) return;

    containerVocacoes.innerHTML = "";

    VOCACOES.forEach((voc) => {
        const card = document.createElement("div");
        card.className = "card-vocacao";
        card.dataset.id = voc.id;

        card.innerHTML = `
            <div class="card-vocacao-cabecalho" role="button" tabindex="0" aria-expanded="false">
                <div class="card-vocacao-esquerda">
                    <span class="seta-vocacao" aria-hidden="true">⌄</span>
                    <h3 class="card-vocacao-nome">${voc.nome}</h3>
                </div>
                <button type="button" class="btn-escolher-vocacao">Escolher</button>
            </div>

            <div class="card-vocacao-corpo" hidden>
                <p class="vocacao-historia">${voc.historia}</p>
                <div class="vocacao-detalhe">
                    <span class="vocacao-rotulo">Perícia treinada:</span>${voc.periciaTreinada}
                </div>
                ${montarBlocoHabilidade(voc.habilidade)}
            </div>
        `;

        const alternarAbertura = (event) => {
            event.stopPropagation();
            vocacaoAbertaId = vocacaoAbertaId === voc.id ? null : voc.id;
            atualizarEstadoVocacoes();
        };

        const cabecalho = card.querySelector(".card-vocacao-cabecalho");
        cabecalho?.addEventListener("click", alternarAbertura);
        cabecalho?.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                alternarAbertura(event);
            }
        });

        const btnEscolher = card.querySelector(".btn-escolher-vocacao");
        btnEscolher?.addEventListener("click", (event) => {
            event.stopPropagation();
            vocacaoSelecionadaId = voc.id;
            atualizarEstadoVocacoes();
            irParaModificadorStatus();
        });

        containerVocacoes.appendChild(card);
    });

    atualizarEstadoVocacoes();
}

renderizarVocacoes();

export function obterVocacaoSelecionada() {
    return VOCACOES.find((v) => v.id === vocacaoSelecionadaId) || null;
}