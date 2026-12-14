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

const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const DESLOCAMENTO_PADRAO = 4;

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
    if (sigla === "DES" || sigla === "AGI") {
        return Number(attrs.DES ?? attrs.AGI ?? 0) || 0;
    }
    if (sigla === "VIT" || sigla === "VIG") {
        return Number(attrs.VIT ?? attrs.VIG ?? 0) || 0;
    }
    if (sigla === "PRE" || sigla === "CAR") {
        return Number(attrs.PRE ?? attrs.CAR ?? 0) || 0;
    }
    return Number(attrs[sigla] ?? 0) || 0;
}

function gravarAtributoNaFicha(ficha, sigla, valor) {
    if (!ficha || typeof ficha !== "object") return;
    if (!ficha.atributos || typeof ficha.atributos !== "object") {
        ficha.atributos = {};
    }

    const num = Number(valor);
    const valorLimpo = Number.isNaN(num) ? 0 : Math.trunc(num);

    if (sigla === "DES" || sigla === "AGI") {
        ficha.atributos.DES = valorLimpo;
        ficha.atributos.AGI = valorLimpo;
        return;
    }

    if (sigla === "VIT" || sigla === "VIG") {
        ficha.atributos.VIT = valorLimpo;
        ficha.atributos.VIG = valorLimpo;
        return;
    }

    if (sigla === "PRE" || sigla === "CAR") {
        ficha.atributos.PRE = valorLimpo;
        ficha.atributos.CAR = valorLimpo;
        return;
    }

    ficha.atributos[sigla] = valorLimpo;
}

function persistirFichaAtualizada(ficha, dispararEventoAtributos = false) {
    if (!ficha || typeof ficha !== "object") return;
    try {
        const serializada = JSON.stringify(ficha);
        if (localStorage.getItem(CHAVE_FICHA_FINAL) !== null) {
            localStorage.setItem(CHAVE_FICHA_FINAL, serializada);
        } else {
            localStorage.setItem(CHAVE_RASCUNHO, serializada);
        }
    } catch (erro) {
        console.warn("Não foi possível persistir a ficha:", erro);
    }

    if (dispararEventoAtributos) {
        document.dispatchEvent(
            new CustomEvent("extincao:atributos-atualizados", {
                detail: { ficha, atributos: ficha.atributos },
            })
        );
    }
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

function extrairDeslocamento(ficha) {
    const fontes = [
        ficha,
        ficha?.status,
        ficha?.combate,
        ficha?.movimento,
        ficha?.atributosDerivados,
    ].filter(Boolean);

    for (const fonte of fontes) {
        for (const chave of ["deslocamento", "deslocamentoQuadrados", "movimento", "desloc"]) {
            const bruto = fonte[chave];
            if (bruto && typeof bruto === "object") {
                const n = Number(bruto.quadrados ?? bruto.valor ?? bruto.atual ?? NaN);
                if (Number.isFinite(n)) return Math.max(0, Math.trunc(n));
            }
            if (typeof bruto === "number" && Number.isFinite(bruto)) {
                return Math.max(0, Math.trunc(bruto));
            }
            if (typeof bruto === "string") {
                const match = bruto.match(/-?\d+/);
                if (match) {
                    const n = Number(match[0]);
                    if (Number.isFinite(n)) return Math.max(0, Math.trunc(n));
                }
            }
        }
    }

    return DESLOCAMENTO_PADRAO;
}

function extrairRecurso(ficha, chavesCandidatas, maxPadrao, atualPadrao = maxPadrao, semMaximo = false) {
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
                if (semMaximo) {
                    const atual = Number(valor.atual ?? valor.valor ?? valor.current ?? atualPadrao);
                    return {
                        atual: Number.isNaN(atual) ? 0 : Math.max(0, Math.floor(atual)),
                        semMaximo: true,
                    };
                }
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
                    if (semMaximo) {
                        return { atual: Math.max(0, Math.floor(num)), semMaximo: true };
                    }
                    const maxLimpo = Math.max(0, maxPadrao);
                    return {
                        atual: Math.max(0, Math.min(maxLimpo, num)),
                        max: maxLimpo,
                    };
                }
            }
        }
    }

    if (semMaximo) {
        return { atual: Math.max(0, Math.floor(atualPadrao)), semMaximo: true };
    }

    const maxFinal = Math.max(0, maxPadrao);
    return {
        atual: Math.max(0, Math.min(maxFinal, atualPadrao)),
        max: maxFinal,
    };
}

function atualizarBarraVisual(
    containerEl,
    tipo,
    estado,
    { sincronizarAtualInput = true, sincronizarMaxInput = true } = {}
) {
    const barraSecao = containerEl.querySelector(`.barra-recurso[data-recurso="${tipo}"]`);
    const atualInput = containerEl.querySelector(`#ficha-${tipo}-atual`);
    const maxInput = containerEl.querySelector(`#ficha-${tipo}-max`);
    const barraEl = containerEl.querySelector(`#barra-preenchimento-${tipo}`);

    if (estado.semMaximo) {
        const atualLimpo = Math.max(0, Math.floor(Number(estado.atual) || 0));
        estado.atual = atualLimpo;

        if (atualInput && sincronizarAtualInput && document.activeElement !== atualInput) {
            atualInput.value = String(atualLimpo);
        }

        const temValor = atualLimpo > 0;
        barraSecao?.classList.toggle("tem-valor", temValor);

        if (barraEl) {
            barraEl.style.width = temValor ? "100%" : "0%";
        }
        return;
    }

    const maxLimpo = Math.max(0, Math.floor(Number(estado.max) || 0));
    const atualLimpo = Math.max(0, Math.min(maxLimpo, Math.floor(Number(estado.atual) || 0)));

    estado.max = maxLimpo;
    estado.atual = atualLimpo;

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
                                                onSalvarAtributos,
                                            }) {
    if (!containerEl) return;

    const urlResolvida = new URL(htmlUrl, import.meta.url);
    const resposta = await fetch(urlResolvida);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${urlResolvida.pathname}: ${resposta.status}`);
    }
    containerEl.innerHTML = await resposta.text();

    const colunaEl = containerEl.querySelector(".coluna-atributos") || containerEl;
    const btnEditarAtributos = containerEl.querySelector("#btn-editar-atributos");

    const renderizarValoresRoda = () => {
        MAPA_RODA_FICHA.forEach(({ sigla, idValor }) => {
            const valorEl = containerEl.querySelector(`#${idValor}`);
            if (valorEl) {
                valorEl.textContent = String(obterValorAtributo(ficha, sigla));
            }
        });
    };

    renderizarValoresRoda();

    const nivelBruto = Number(ficha?.nivel ?? ficha?.status?.nivel ?? 1);
    let nivelAtual = Math.max(1, Math.min(20, Number.isNaN(nivelBruto) ? 1 : nivelBruto));

    const defesaTotalEl = containerEl.querySelector("#ficha-defesa-total");
    const defesaEquipEl = containerEl.querySelector("#ficha-defesa-equip");
    const defesaOutrosInput = containerEl.querySelector("#ficha-defesa-outros");
    const deslocamentoValorEl = containerEl.querySelector("#ficha-deslocamento-valor");
    const deslocamentoUnidadeEl = containerEl.querySelector("#ficha-deslocamento-unidade");

    const equipInicial = extrairDefesaEquipamento(ficha);
    const outrosInicial = extrairDefesaOutros(ficha);
    let defesaTotalOverride =
        typeof ficha?.defesaTotalManual === "number" && Number.isFinite(ficha.defesaTotalManual)
            ? ficha.defesaTotalManual
            : null;
    let deslocamentoAtual = extrairDeslocamento(ficha);

    if (defesaEquipEl) {
        defesaEquipEl.textContent = String(equipInicial);
    }
    if (defesaOutrosInput) {
        defesaOutrosInput.value = String(outrosInicial);
    }

    const renderizarDeslocamento = () => {
        const qtd = Math.max(0, Math.trunc(Number(deslocamentoAtual) || 0));
        deslocamentoAtual = qtd;
        if (deslocamentoValorEl) {
            deslocamentoValorEl.textContent = String(qtd);
        }
        if (deslocamentoUnidadeEl) {
            deslocamentoUnidadeEl.textContent = qtd === 1 ? "quadrado" : "quadrados";
        }
    };

    const renderizarDefesa = () => {
        const outrosValor = defesaOutrosInput ? Number(defesaOutrosInput.value) || 0 : outrosInicial;
        const calculada = calcularDefesa(ficha, equipInicial, outrosValor);
        const totalFinal = defesaTotalOverride !== null ? defesaTotalOverride : calculada.total;
        if (defesaTotalEl) {
            defesaTotalEl.textContent = String(totalFinal);
        }
    };

    renderizarDefesa();
    renderizarDeslocamento();

    if (defesaOutrosInput) {
        defesaOutrosInput.addEventListener("input", () => {
            defesaTotalOverride = null;
            if (ficha && typeof ficha === "object") {
                delete ficha.defesaTotalManual;
                ficha.defesaOutros = Number(defesaOutrosInput.value) || 0;
            }
            renderizarDefesa();
        });
    }

    const maxInicial = calcularStatusMaximo(ficha, nivelAtual);

    const recursosEstado = {
        vida: extrairRecurso(ficha, ["vida", "pv", "pontosDeVida"], maxInicial.vidaMax),
        vidaTemp: extrairRecurso(ficha, ["vidaTemporaria", "pvTemp", "vidaTemp"], 0, 0, true),
        determinacao: extrairRecurso(
            ficha,
            ["determinacao", "pd", "pontosDeDeterminacao", "esforco", "pe", "sanidade"],
            maxInicial.determinacaoMax
        ),
        determinacaoTemp: extrairRecurso(
            ficha,
            ["determinacaoTemporaria", "pdTemp", "determinacaoTemp"],
            0,
            0,
            true
        ),
    };

    const sincronizarRecursosNaFicha = () => {
        if (!ficha || typeof ficha !== "object") return;
        ficha.vida = { atual: recursosEstado.vida.atual, max: recursosEstado.vida.max };
        ficha.vidaTemporaria = recursosEstado.vidaTemp.atual;
        ficha.determinacao = {
            atual: recursosEstado.determinacao.atual,
            max: recursosEstado.determinacao.max,
        };
        ficha.determinacaoTemporaria = recursosEstado.determinacaoTemp.atual;
        ficha.deslocamento = deslocamentoAtual;
        if (defesaTotalOverride !== null) {
            ficha.defesaTotalManual = defesaTotalOverride;
        }
        persistirFichaAtualizada(ficha, false);
    };

    Object.entries(recursosEstado).forEach(([tipo, estado]) => {
        atualizarBarraVisual(containerEl, tipo, estado);

        const atualInput = containerEl.querySelector(`#ficha-${tipo}-atual`);
        const maxInput = containerEl.querySelector(`#ficha-${tipo}-max`);

        if (atualInput) {
            if (estado.semMaximo) {
                atualInput.addEventListener("input", () => {
                    if (atualInput.value === "") return;
                    estado.atual = Math.max(0, Math.floor(Number(atualInput.value) || 0));
                    atualizarBarraVisual(containerEl, tipo, estado, {
                        sincronizarAtualInput: false,
                    });
                    sincronizarRecursosNaFicha();
                });
            }

            const confirmarAtual = () => {
                estado.atual = Number(atualInput.value) || 0;
                atualizarBarraVisual(containerEl, tipo, estado);
                sincronizarRecursosNaFicha();
            };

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

        if (maxInput && !estado.semMaximo) {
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
                sincronizarRecursosNaFicha();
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
        sincronizarRecursosNaFicha();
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
                sincronizarRecursosNaFicha();
            });
        });
    });

    let editandoAtributos = false;

    const elementosValor = MAPA_RODA_FICHA.map(({ sigla, idValor }) => ({
        sigla,
        el: containerEl.querySelector(`#${idValor}`),
    })).filter(({ el }) => Boolean(el));

    const camposEditaveisExtras = [defesaTotalEl, deslocamentoValorEl].filter(Boolean);

    const ativarEditavelNumerico = (el, valorInicial) => {
        el.textContent = String(valorInicial);
        el.contentEditable = "true";
        el.setAttribute("inputmode", "numeric");
    };

    const desativarEditavelNumerico = (el) => {
        el.contentEditable = "false";
        el.removeAttribute("inputmode");
    };

    const lerInteiroEditado = (el, fallback = 0) => {
        const textoLimpo = (el?.textContent || "").replace(/[^\d-]/g, "").trim();
        if (textoLimpo === "" || textoLimpo === "-") return fallback;
        const num = Number(textoLimpo);
        return Number.isFinite(num) ? Math.trunc(num) : fallback;
    };

    const entrarModoEdicao = () => {
        editandoAtributos = true;
        colunaEl.classList.add("editando-atributos");

        if (btnEditarAtributos) {
            btnEditarAtributos.setAttribute("aria-pressed", "true");
            btnEditarAtributos.setAttribute("aria-label", "Confirmar atributos");
            btnEditarAtributos.setAttribute("title", "Confirmar atributos");
        }

        elementosValor.forEach(({ sigla, el }) => {
            ativarEditavelNumerico(el, obterValorAtributo(ficha, sigla));
        });

        const outrosValor = defesaOutrosInput ? Number(defesaOutrosInput.value) || 0 : outrosInicial;
        const defesaExibida =
            defesaTotalOverride !== null
                ? defesaTotalOverride
                : calcularDefesa(ficha, equipInicial, outrosValor).total;

        if (defesaTotalEl) {
            ativarEditavelNumerico(defesaTotalEl, defesaExibida);
        }
        if (deslocamentoValorEl) {
            ativarEditavelNumerico(deslocamentoValorEl, deslocamentoAtual);
        }

        elementosValor[0]?.el.focus();
    };

    const confirmarEdicao = () => {
        if (!editandoAtributos) return;

        elementosValor.forEach(({ sigla, el }) => {
            const valorNumerico = lerInteiroEditado(el, 0);
            gravarAtributoNaFicha(ficha, sigla, valorNumerico);
            desativarEditavelNumerico(el);
        });

        const outrosValor = defesaOutrosInput ? Number(defesaOutrosInput.value) || 0 : outrosInicial;
        const defesaCalculada = calcularDefesa(ficha, equipInicial, outrosValor).total;

        if (defesaTotalEl) {
            const defesaEditada = lerInteiroEditado(defesaTotalEl, defesaCalculada);
            desativarEditavelNumerico(defesaTotalEl);
            defesaTotalOverride = defesaEditada !== defesaCalculada ? defesaEditada : null;
        }

        if (deslocamentoValorEl) {
            deslocamentoAtual = Math.max(0, lerInteiroEditado(deslocamentoValorEl, deslocamentoAtual));
            desativarEditavelNumerico(deslocamentoValorEl);
        }

        editandoAtributos = false;
        colunaEl.classList.remove("editando-atributos");

        if (btnEditarAtributos) {
            btnEditarAtributos.setAttribute("aria-pressed", "false");
            btnEditarAtributos.setAttribute("aria-label", "Editar atributos");
            btnEditarAtributos.setAttribute("title", "Editar atributos");
        }

        if (ficha && typeof ficha === "object") {
            ficha.deslocamento = deslocamentoAtual;
            ficha.defesaOutros = outrosValor;
            if (defesaTotalOverride !== null) {
                ficha.defesaTotalManual = defesaTotalOverride;
            } else {
                delete ficha.defesaTotalManual;
            }
        }

        renderizarValoresRoda();
        renderizarDefesa();
        renderizarDeslocamento();
        aplicarNivel(nivelAtual, false);
        persistirFichaAtualizada(ficha, true);

        if (typeof onSalvarAtributos === "function") {
            onSalvarAtributos(ficha);
        }
    };

    [...elementosValor.map(({ el }) => el), ...camposEditaveisExtras].forEach((el) => {
        el.addEventListener("keydown", (e) => {
            if (!editandoAtributos) return;

            if (e.key === "Enter") {
                e.preventDefault();
                confirmarEdicao();
                return;
            }

            const teclasPermitidas = [
                "Backspace",
                "Delete",
                "ArrowLeft",
                "ArrowRight",
                "Tab",
                "Home",
                "End",
                "-",
            ];
            if (!teclasPermitidas.includes(e.key) && !/^\d$/.test(e.key)) {
                e.preventDefault();
            }
        });
    });

    btnEditarAtributos?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!editandoAtributos) {
            entrarModoEdicao();
        } else {
            confirmarEdicao();
        }
    });
}
