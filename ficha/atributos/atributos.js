export const ATRIBUTOS_ORDEM = [
    { sigla: "FOR", nome: "Força" },
    { sigla: "DES", nome: "Destreza" },
    { sigla: "VIT", nome: "Vitalidade" },
    { sigla: "INT", nome: "Inteligência" },
    { sigla: "PRE", nome: "Presença" },
];

const MAPA_RODA_FICHA = [
    { chave: "agi", sigla: "DES", idValor: "ficha-valor-agi" },
    { chave: "int", sigla: "INT", idValor: "ficha-valor-int" },
    { chave: "vig", sigla: "VIT", idValor: "ficha-valor-vig" },
    { chave: "pre", sigla: "PRE", idValor: "ficha-valor-pre" },
    { chave: "for", sigla: "FOR", idValor: "ficha-valor-for" },
];

const REGRAS_MODIFICADOR_STATUS = {
    moderado: {
        vidaInicial: 10,
        determinacaoInicial: 10,
        vidaPorNivel: 3,
        determinacaoPorNivel: 3,
    },
    corpulento: {
        vidaInicial: 12,
        determinacaoInicial: 8,
        vidaPorNivel: 4,
        determinacaoPorNivel: 2,
    },
    determinado: {
        vidaInicial: 8,
        determinacaoInicial: 12,
        vidaPorNivel: 2,
        determinacaoPorNivel: 4,
    },
};

export function obterValorAtributo(ficha, sigla) {
    const attrs = ficha?.atributos || {};
    if (sigla === "DES") {
        return Number(attrs.DES ?? attrs.AGI ?? 0) || 0;
    }
    if (sigla === "VIT") {
        return Number(attrs.VIT ?? attrs.VIG ?? 0) || 0;
    }
    if (sigla === "PRE") {
        return Number(attrs.PRE ?? attrs.CAR ?? 0) || 0;
    }
    return Number(attrs[sigla] ?? 0) || 0;
}

function normalizarChaveModificador(ficha) {
    const bruto =
        ficha?.modificadorStatus?.id ??
        ficha?.modificadorStatus?.chave ??
        ficha?.modificadorStatus?.nome ??
        ficha?.modificadorStatus ??
        "moderado";

    const texto = String(bruto)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    if (texto.includes("corp")) return "corpulento";
    if (texto.includes("determ")) return "determinado";
    return "moderado";
}

export function calcularStatusMaximo(ficha, nivel = 1) {
    const nivelLimpo = Math.max(1, Math.min(20, Number(nivel) || 1));
    const niveisExtras = nivelLimpo - 1;
    const chaveMod = normalizarChaveModificador(ficha);
    const regra = REGRAS_MODIFICADOR_STATUS[chaveMod] || REGRAS_MODIFICADOR_STATUS.moderado;

    const vitalidade = obterValorAtributo(ficha, "VIT");
    const carisma = obterValorAtributo(ficha, "PRE");

    const vidaMax = regra.vidaInicial + vitalidade + niveisExtras * (regra.vidaPorNivel + vitalidade);
    const determinacaoMax =
        regra.determinacaoInicial +
        carisma +
        niveisExtras * (regra.determinacaoPorNivel + carisma);

    return {
        vidaMax: Math.max(1, vidaMax),
        determinacaoMax: Math.max(1, determinacaoMax),
    };
}

function extrairDefesaEquipamento(ficha) {
    const fontesDiretas = [
        ficha,
        ficha?.defesa,
        ficha?.status,
        ficha?.combate,
        ficha?.equipamentos,
        ficha?.arsenal,
    ].filter(Boolean);

    for (const fonte of fontesDiretas) {
        for (const chave of ["defesaEquipamento", "equipamento", "equip", "defesaEquip", "coleteDefesa"]) {
            const val = fonte[chave];
            if (typeof val === "number" && !Number.isNaN(val)) return val;
            if (typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val))) {
                return Number(val);
            }
            if (val && typeof val === "object") {
                const n = Number(val.defesa ?? val.bonus ?? val.valor ?? 0);
                if (!Number.isNaN(n) && n !== 0) return n;
            }
        }
    }

    const listasItens = [
        ficha?.equipamentos,
        ficha?.arsenal,
        ficha?.inventario,
        ficha?.itens,
    ].filter(Array.isArray);

    let somaItens = 0;
    for (const lista of listasItens) {
        for (const item of lista) {
            if (!item || typeof item !== "object") continue;
            const equipado = item.equipado !== false && item.ativo !== false;
            if (!equipado) continue;
            const bonusDef = Number(item.defesa ?? item.bonusDefesa ?? item.def ?? 0);
            if (!Number.isNaN(bonusDef)) {
                somaItens += bonusDef;
            }
        }
    }

    return somaItens;
}

function extrairDefesaOutros(ficha) {
    const fontes = [ficha, ficha?.defesa, ficha?.status, ficha?.combate].filter(Boolean);
    for (const fonte of fontes) {
        for (const chave of ["defesaOutros", "outrosDefesa", "outros"]) {
            const val = fonte[chave];
            if (typeof val === "number" && !Number.isNaN(val)) return val;
            if (typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val))) {
                return Number(val);
            }
        }
    }
    return 0;
}

export function calcularDefesa(ficha, equipBonus = 0, outrosBonus = 0) {
    const destreza = obterValorAtributo(ficha, "DES");
    const base = 10 + destreza;
    const equip = Number(equipBonus) || 0;
    const outros = Number(outrosBonus) || 0;
    return {
        base,
        equip,
        outros,
        total: base + equip + outros,
    };
}

function extrairRecurso(ficha, chavesCandidatas, maxPadrao, atualPadrao = maxPadrao) {
    const fontes = [
        ficha,
        ficha?.status,
        ficha?.recursos,
        ficha?.combate,
        ficha?.atributosDerivados,
    ].filter(Boolean);

    for (const fonte of fontes) {
        for (const chave of chavesCandidatas) {
            const valor = fonte[chave];
            if (valor && typeof valor === "object") {
                const max = Number(valor.max ?? valor.maximo ?? valor.total ?? maxPadrao);
                const maxLimpo = Number.isNaN(max) ? maxPadrao : Math.max(0, max);
                const atual = Number(valor.atual ?? valor.valor ?? valor.current ?? atualPadrao);
                const atualLimpo = Number.isNaN(atual)
                    ? maxLimpo
                    : Math.max(0, Math.min(maxLimpo, atual));
                return { atual: atualLimpo, max: maxLimpo };
            }
        }
    }

    for (const fonte of fontes) {
        for (const chave of chavesCandidatas) {
            const direto = fonte[chave];
            if (typeof direto === "number" || (typeof direto === "string" && direto.trim() !== "")) {
                const num = Number(direto);
                if (!Number.isNaN(num)) {
                    const maxLimpo = Math.max(0, maxPadrao);
                    return {
                        atual: Math.max(0, Math.min(maxLimpo, num)),
                        max: maxLimpo,
                    };
                }
            }
        }
    }

    const maxFinal = Math.max(0, maxPadrao);
    return {
        atual: Math.max(0, Math.min(maxFinal, atualPadrao)),
        max: maxFinal,
    };
}

function atualizarBarraVisual(containerEl, tipo, estado, { sincronizarAtualInput = true, sincronizarMaxInput = true } = {}) {
    const maxLimpo = Math.max(0, Math.floor(Number(estado.max) || 0));
    const atualLimpo = Math.max(0, Math.min(maxLimpo, Math.floor(Number(estado.atual) || 0)));

    estado.max = maxLimpo;
    estado.atual = atualLimpo;

    const atualInput = containerEl.querySelector(`#ficha-${tipo}-atual`);
    const maxInput = containerEl.querySelector(`#ficha-${tipo}-max`);
    const barraEl = containerEl.querySelector(`#barra-preenchimento-${tipo}`);

    if (atualInput && sincronizarAtualInput && document.activeElement !== atualInput) {
        atualInput.value = String(atualLimpo);
    }

    if (maxInput && sincronizarMaxInput && document.activeElement !== maxInput) {
        maxInput.value = String(maxLimpo);
    }

    if (barraEl) {
        const pct = maxLimpo > 0 ? (atualLimpo / maxLimpo) * 100 : 0;
        barraEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    }
}

function configurarDropdownNivel(containerEl, nivelInicial, onSelecionarNivel) {
    const dropdownEl = containerEl.querySelector("#dropdown-nivel");
    const gatilhoEl = containerEl.querySelector("#ficha-nivel-valor");
    const listaEl = containerEl.querySelector("#lista-niveis-opcoes");
    if (!dropdownEl || !gatilhoEl || !listaEl) return;

    listaEl.innerHTML = "";
    const itens = [];

    for (let nivel = 1; nivel <= 20; nivel++) {
        const li = document.createElement("li");
        li.className = "opcao-nivel";
        li.setAttribute("role", "option");
        li.dataset.nivel = String(nivel);
        li.textContent = String(nivel);
        if (nivel === nivelInicial) {
            li.classList.add("ativo");
            li.setAttribute("aria-selected", "true");
        } else {
            li.setAttribute("aria-selected", "false");
        }

        li.addEventListener("click", (e) => {
            e.stopPropagation();
            gatilhoEl.textContent = String(nivel);
            itens.forEach((item) => {
                const selecionado = Number(item.dataset.nivel) === nivel;
                item.classList.toggle("ativo", selecionado);
                item.setAttribute("aria-selected", String(selecionado));
            });
            dropdownEl.classList.remove("aberto");
            gatilhoEl.setAttribute("aria-expanded", "false");
            onSelecionarNivel(nivel);
        });

        listaEl.appendChild(li);
        itens.push(li);
    }

    gatilhoEl.textContent = String(nivelInicial);

    gatilhoEl.addEventListener("click", (e) => {
        e.stopPropagation();
        const vaiAbrir = !dropdownEl.classList.contains("aberto");
        dropdownEl.classList.toggle("aberto", vaiAbrir);
        gatilhoEl.setAttribute("aria-expanded", String(vaiAbrir));
        if (vaiAbrir) {
            const ativaEl = listaEl.querySelector(".opcao-nivel.ativo");
            ativaEl?.scrollIntoView({ block: "nearest" });
        }
    });

    document.addEventListener("click", (e) => {
        if (!dropdownEl.contains(e.target)) {
            dropdownEl.classList.remove("aberto");
            gatilhoEl.setAttribute("aria-expanded", "false");
        }
    });
}

export async function montarModuloAtributos({
                                                containerEl,
                                                ficha,
                                                htmlUrl = "./atributos.html",
                                            }) {
    if (!containerEl) return;

    const urlResolvida = new URL(htmlUrl, import.meta.url);
    const resposta = await fetch(urlResolvida);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${urlResolvida.pathname}: ${resposta.status}`);
    }
    containerEl.innerHTML = await resposta.text();

    MAPA_RODA_FICHA.forEach(({ sigla, idValor }) => {
        const valorEl = containerEl.querySelector(`#${idValor}`);
        if (valorEl) {
            valorEl.textContent = String(obterValorAtributo(ficha, sigla));
        }
    });

    const nivelBruto = Number(ficha?.nivel ?? ficha?.status?.nivel ?? 1);
    let nivelAtual = Math.max(1, Math.min(20, Number.isNaN(nivelBruto) ? 1 : nivelBruto));

    const defesaTotalEl = containerEl.querySelector("#ficha-defesa-total");
    const defesaEquipEl = containerEl.querySelector("#ficha-defesa-equip");
    const defesaOutrosInput = containerEl.querySelector("#ficha-defesa-outros");

    const equipInicial = extrairDefesaEquipamento(ficha);
    const outrosInicial = extrairDefesaOutros(ficha);

    if (defesaEquipEl) {
        defesaEquipEl.textContent = String(equipInicial);
    }
    if (defesaOutrosInput) {
        defesaOutrosInput.value = String(outrosInicial);
    }

    const renderizarDefesa = () => {
        const outrosValor = defesaOutrosInput ? Number(defesaOutrosInput.value) || 0 : outrosInicial;
        const { total } = calcularDefesa(ficha, equipInicial, outrosValor);
        if (defesaTotalEl) {
            defesaTotalEl.textContent = String(total);
        }
    };

    renderizarDefesa();

    if (defesaOutrosInput) {
        defesaOutrosInput.addEventListener("input", renderizarDefesa);
    }

    const maxInicial = calcularStatusMaximo(ficha, nivelAtual);

    const recursosEstado = {
        vida: extrairRecurso(ficha, ["vida", "pv", "pontosDeVida"], maxInicial.vidaMax),
        vidaTemp: extrairRecurso(ficha, ["vidaTemporaria", "pvTemp", "vidaTemp"], 0, 0),
        determinacao: extrairRecurso(
            ficha,
            ["determinacao", "pd", "pontosDeDeterminacao", "esforco", "pe", "sanidade"],
            maxInicial.determinacaoMax
        ),
        determinacaoTemp: extrairRecurso(
            ficha,
            ["determinacaoTemporaria", "pdTemp", "determinacaoTemp"],
            0,
            0
        ),
    };

    Object.entries(recursosEstado).forEach(([tipo, estado]) => {
        atualizarBarraVisual(containerEl, tipo, estado);

        const atualInput = containerEl.querySelector(`#ficha-${tipo}-atual`);
        const maxInput = containerEl.querySelector(`#ficha-${tipo}-max`);

        const confirmarAtual = () => {
            if (!atualInput) return;
            estado.atual = Number(atualInput.value) || 0;
            atualizarBarraVisual(containerEl, tipo, estado);
        };

        if (atualInput) {
            atualInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    confirmarAtual();
                    atualInput.blur();
                }
            });

            atualInput.addEventListener("change", confirmarAtual);
            atualInput.addEventListener("blur", confirmarAtual);
        }

        if (maxInput) {
            maxInput.addEventListener("input", () => {
                if (maxInput.value === "") return;
                estado.max = Number(maxInput.value);
                if (estado.atual > estado.max) {
                    estado.atual = estado.max;
                }
                atualizarBarraVisual(containerEl, tipo, estado, {
                    sincronizarAtualInput: true,
                    sincronizarMaxInput: false,
                });
            });

            const confirmarMax = () => {
                estado.max = Number(maxInput.value) || 0;
                if (estado.atual > estado.max) {
                    estado.atual = estado.max;
                }
                atualizarBarraVisual(containerEl, tipo, estado);
            };

            maxInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    confirmarMax();
                    maxInput.blur();
                }
            });

            maxInput.addEventListener("change", confirmarMax);
            maxInput.addEventListener("blur", confirmarMax);
        }
    });

    const aplicarNivel = (novoNivel, preencherMaxAoSubir = true) => {
        nivelAtual = Math.max(1, Math.min(20, Number(novoNivel) || 1));
        if (ficha && typeof ficha === "object") {
            ficha.nivel = nivelAtual;
        }

        const { vidaMax, determinacaoMax } = calcularStatusMaximo(ficha, nivelAtual);
        const vidaAnteriorMax = recursosEstado.vida.max;
        const detAnteriorMax = recursosEstado.determinacao.max;

        recursosEstado.vida.max = vidaMax;
        recursosEstado.determinacao.max = determinacaoMax;

        if (preencherMaxAoSubir) {
            if (vidaMax > vidaAnteriorMax) {
                recursosEstado.vida.atual += vidaMax - vidaAnteriorMax;
            }
            if (determinacaoMax > detAnteriorMax) {
                recursosEstado.determinacao.atual += determinacaoMax - detAnteriorMax;
            }
        }

        atualizarBarraVisual(containerEl, "vida", recursosEstado.vida);
        atualizarBarraVisual(containerEl, "determinacao", recursosEstado.determinacao);
    };

    configurarDropdownNivel(containerEl, nivelAtual, (novoNivel) => {
        aplicarNivel(novoNivel, true);
    });

    containerEl.querySelectorAll(".barra-recurso").forEach((barraSecao) => {
        const tipo = barraSecao.dataset.recurso;
        const estado = recursosEstado[tipo];
        if (!estado) return;

        barraSecao.querySelectorAll(".btn-recurso").forEach((btn) => {
            btn.addEventListener("click", () => {
                const delta = Number(btn.dataset.acao) || 0;
                estado.atual += delta;
                atualizarBarraVisual(containerEl, tipo, estado);
            });
        });
    });
}