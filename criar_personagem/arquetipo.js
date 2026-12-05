const ARQUETIPOS = [
    {
        id: "executor",
        nome: "Executor",
        classeCor: "card-arquetipo--executor",
        historia: [
            "Você não é o mais calmo, nem o mais preparado. Quando o plano dá errado, o seu começa. Cada tropeço, cada golpe que erra o alvo, cada porta que não cede vira combustível. A raiva, a teimosia e o desespero esquentam por dentro, e enquanto os outros hesitam, você já aprendeu com o erro.",
        ],
        habilidades: [
            "Ao falhar, ganha um ímpeto que permanece até ao final da cena.",
            "Você pode acumular 3 ímpetos por cena.",
            "Ao consumir um ímpeto, você ganha um bônus de 1d4 em um teste.",
            "Ao gastar 3 ímpetos, você pode ganhar um bônus de 1d4 em uma perícia que permanecerá pela cena inteira.",
            "Ao gastar 3 ímpetos, você ganha uma ação padrão extra.",
        ],
    },
    {
        id: "estrategista",
        nome: "Estrategista",
        classeCor: "card-arquetipo--estrategista",
        historia: [
            "Você não precisa agir o tempo todo, pois sabe que uma ação bem feita vale mais que dez apressadas. Então observa, respira e escolhe: o alvo, a fechadura, a pessoa que precisa ser convencida, o ponto fraco. Quando finalmente age, tudo o que você tem conta em dobro.",
        ],
        habilidades: [
            "Você pode usar uma rodada para preparar uma ação.",
            "Ao realizar uma ação previamente preparada, você soma o atributo utilizado no teste duas vezes. Caso o resultado deste teste seja dano ou cura, o atributo é somado duas vezes também.",
            "Exemplo: ao socar uma criatura, tendo 3 de força na ficha, soma 6 ao teste e ao dano se acertar.",
            "A preparação da ação deve ser específica; não é possível preparar um soco em um ambiente calmo para caso uma criatura venha, você ganhar vantagem.",
            "Ao consumir 2 de PD, você pode preparar uma ação com uma ação padrão, ao invés de uma rodada.",
            "Uma vez por cena, ao consumir 4 de PD, você pode preparar uma ação utilizando uma ação de movimento.",
        ],
    },
    {
        id: "vigilante",
        nome: "Vigilante",
        classeCor: "card-arquetipo--vigilante",
        historia: [
            "Você nunca dorme de verdade. Mesmo com o corpo parado, os ouvidos contam passos. Ninguém te pega de surpresa, nem bicho, nem gente. Quando a situação esquenta, você é o primeiro a se mexer. Ou então escolhe esperar: segura a sua ação, deixa o outro errar primeiro.",
        ],
        habilidades: [
            "Ganha vantagem em testes de iniciativa.",
            "Você pode adiar a sua ação na rodada.",
            "O primeiro teste que você faz em uma cena soma o atributo utilizado no teste duas vezes. Caso o resultado deste teste seja dano ou cura, o atributo é somado duas vezes também.",
            "Exemplo: ao socar uma criatura, tendo 3 de força na ficha, soma 6 ao teste e ao dano se acertar.",
            "Você não pode ser surpreendido.",
        ],
    },
];

let arquetipoSelecionadoId = null;
let arquetipoExpandidoId = null;

const containerArquetipos = document.getElementById("cards-arquetipos");
const badgeArquetipo = document.getElementById("arquetipo-status-atual");

function irParaAbaVocacao() {
    const abaVocacao = document.getElementById("aba-vocacao");
    if (!abaVocacao) return;

    if (window.bootstrap?.Tab) {
        const instanciaTab = window.bootstrap.Tab.getOrCreateInstance(abaVocacao);
        instanciaTab.show();
    } else {
        abaVocacao.click();
    }
}

function atualizarEstadoCards() {
    if (!containerArquetipos) return;

    const cards = containerArquetipos.querySelectorAll(".card-arquetipo");
    cards.forEach((card) => {
        const id = card.dataset.id;
        const estaSelecionado = id === arquetipoSelecionadoId;
        const estaExpandido = id === arquetipoExpandidoId;

        card.classList.toggle("selecionado", estaSelecionado);
        card.classList.toggle("expandido", estaExpandido);
        card.dataset.expandido = String(estaExpandido);
        card.setAttribute("aria-expanded", String(estaExpandido));

        const blocoHabilidades = card.querySelector(".card-arquetipo-habilidades");
        if (blocoHabilidades) {
            blocoHabilidades.hidden = !estaExpandido;
        }

        const dicaHabilidades = card.querySelector(".dica-habilidades");
        if (dicaHabilidades) {
            dicaHabilidades.textContent = estaExpandido
                ? "Clique no card para ocultar"
                : "Clique no card para ver habilidades";
        }

        const btnSelecionar = card.querySelector(".btn-selecionar-arquetipo");
        if (btnSelecionar) {
            btnSelecionar.textContent = estaSelecionado ? "Selecionado" : "Selecionar";
            btnSelecionar.setAttribute("aria-pressed", String(estaSelecionado));
        }
    });

    if (badgeArquetipo) {
        const escolhido = ARQUETIPOS.find((arq) => arq.id === arquetipoSelecionadoId);
        badgeArquetipo.innerHTML = escolhido
            ? `Selecionado: <strong>${escolhido.nome}</strong>`
            : `Selecionado: <strong>Nenhum</strong>`;
    }
}

function renderizarArquetipos() {
    if (!containerArquetipos) return;

    containerArquetipos.innerHTML = "";

    ARQUETIPOS.forEach((arq) => {
        const coluna = document.createElement("div");
        coluna.className = "col-12 md:col-4";

        const card = document.createElement("div");
        card.className = `card-arquetipo ${arq.classeCor}`;
        card.dataset.id = arq.id;
        card.dataset.expandido = "false";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-expanded", "false");

        const paragrafosHistoria = arq.historia
            .map((texto) => `<p>${texto}</p>`)
            .join("");

        const itensHabilidades = arq.habilidades
            .map((hab) => `<li>${hab}</li>`)
            .join("");

        card.innerHTML = `
            <div>
                <div class="card-arquetipo-topo">
                    <h3 class="card-arquetipo-titulo">${arq.nome}</h3>
                    <span class="card-arquetipo-indicador" aria-hidden="true"></span>
                </div>

                <div class="card-arquetipo-historia">
                    ${paragrafosHistoria}
                </div>

                <div class="card-arquetipo-habilidades" hidden>
                    <div class="habilidades-rotulo">Habilidades</div>
                    <ul class="habilidades-lista">${itensHabilidades}</ul>
                </div>
            </div>

            <div class="card-arquetipo-rodape">
                <span class="dica-habilidades">Clique no card para ver habilidades</span>
                <button type="button" class="btn-selecionar-arquetipo">Selecionar</button>
            </div>
        `;

        const alternarHabilidades = (event) => {
            event.stopPropagation();
            arquetipoExpandidoId = arquetipoExpandidoId === arq.id ? null : arq.id;
            atualizarEstadoCards();
        };

        card.addEventListener("click", alternarHabilidades);
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                alternarHabilidades(event);
            }
        });

        const btnSelecionar = card.querySelector(".btn-selecionar-arquetipo");
        btnSelecionar?.addEventListener("click", (event) => {
            event.stopPropagation();
            arquetipoSelecionadoId = arq.id;
            atualizarEstadoCards();
            irParaAbaVocacao();
        });

        coluna.appendChild(card);
        containerArquetipos.appendChild(coluna);
    });

    atualizarEstadoCards();
}

renderizarArquetipos();

export function obterArquetipoSelecionado() {
    return ARQUETIPOS.find((arq) => arq.id === arquetipoSelecionadoId) || null;
}