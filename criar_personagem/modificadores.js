const MODIFICADORES_STATUS = [
    {
        id: "moderado",
        nome: "Moderado",
        iniciaCom: [
            "10 pontos de vida (PV)",
            "10 pontos de determinação (PD)",
        ],
        aoSubirNivel: [
            "3 pontos de vida (PV) + vitalidade",
            "3 pontos de determinação (PD) + presença",
        ],
    },
    {
        id: "corpulento",
        nome: "Corpulento",
        iniciaCom: [
            "12 pontos de vida (PV)",
            "8 pontos de determinação (PD)",
        ],
        aoSubirNivel: [
            "4 pontos de vida (PV) + vitalidade",
            "2 pontos de determinação (PD) + presença",
        ],
    },
    {
        id: "determinado",
        nome: "Determinado",
        iniciaCom: [
            "8 pontos de vida (PV)",
            "12 pontos de determinação (PD)",
        ],
        aoSubirNivel: [
            "2 pontos de vida (PV) + vitalidade",
            "4 pontos de determinação (PD) + presença",
        ],
    },
];

let modificadorSelecionadoId = null;

const containerCards = document.getElementById("cards-modificadores");
const badgeAtual = document.getElementById("modificador-status-atual");

function irParaToquesFinais() {
    const abaToquesFinais = document.getElementById("aba-toques-finais");
    if (!abaToquesFinais) return;

    if (window.bootstrap?.Tab) {
        const instancia = window.bootstrap.Tab.getOrCreateInstance(abaToquesFinais);
        instancia.show();
    } else {
        abaToquesFinais.click();
    }
}

function atualizarSelecaoVisual() {
    if (!containerCards) return;

    const cards = containerCards.querySelectorAll(".card-modificador");
    cards.forEach((card) => {
        const selecionado = card.dataset.id === modificadorSelecionadoId;
        card.classList.toggle("ativo", selecionado);
        card.setAttribute("aria-pressed", String(selecionado));

        const rodape = card.querySelector(".card-modificador-rodape");
        if (rodape) {
            rodape.textContent = selecionado ? "Selecionado" : "Clique para selecionar";
        }
    });

    if (badgeAtual) {
        const escolhido = MODIFICADORES_STATUS.find((m) => m.id === modificadorSelecionadoId);
        badgeAtual.innerHTML = escolhido
            ? `Selecionado: <strong>${escolhido.nome}</strong>`
            : `Selecionado: <strong>Nenhum</strong>`;
    }
}

function renderizarModificadores() {
    if (!containerCards) return;

    containerCards.innerHTML = "";

    MODIFICADORES_STATUS.forEach((mod) => {
        const coluna = document.createElement("div");
        coluna.className = "col-12 md:col-4";

        const card = document.createElement("button");
        card.type = "button";
        card.className = "card-modificador w-100 text-start";
        card.dataset.id = mod.id;
        card.setAttribute("aria-pressed", "false");

        const iniciaItens = mod.iniciaCom.map((item) => `<li>${item}</li>`).join("");
        const nivelItens = mod.aoSubirNivel.map((item) => `<li>${item}</li>`).join("");

        card.innerHTML = `
            <div>
                <h3 class="card-modificador-titulo">${mod.nome}</h3>

                <div class="modificador-bloco-label">Inicia com</div>
                <ul class="modificador-lista">${iniciaItens}</ul>

                <div class="modificador-bloco-label">Ao subir de nível, ganha</div>
                <ul class="modificador-lista">${nivelItens}</ul>
            </div>

            <div class="card-modificador-rodape">Clique para selecionar</div>
        `;

        card.addEventListener("click", () => {
            const desmarcou = modificadorSelecionadoId === mod.id;
            modificadorSelecionadoId = desmarcou ? null : mod.id;
            atualizarSelecaoVisual();

            // Só avança ao selecionar; ao desmarcar, o usuário fica nesta aba
            if (!desmarcou) irParaToquesFinais();
        });

        coluna.appendChild(card);
        containerCards.appendChild(coluna);
    });

    atualizarSelecaoVisual();
}

renderizarModificadores();

export function obterModificadorSelecionado() {
    return MODIFICADORES_STATUS.find((m) => m.id === modificadorSelecionadoId) || null;
}