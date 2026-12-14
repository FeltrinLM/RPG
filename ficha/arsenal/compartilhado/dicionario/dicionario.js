// arsenal/compartilhado/dicionario/dicionario.js
const DICIONARIO_JSON_URL = new URL("./dicionario.json", import.meta.url);
const DICIONARIO_CSS_URL = new URL("./dicionario.css", import.meta.url);

const SELETORES_IGNORADOS = [
    "button",
    "input",
    "textarea",
    "select",
    "option",
    "label",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    ".termo-dicionario",
    ".balao-dicionario",
    ".card-arsenal-titulo",
    ".card-arsenal-subtitulo",
    ".card-arsenal-cabecalho-info",
    ".catalogo-modal-titulo",
    ".catalogo-modal-meta",
    ".vocacao-rotulo",
    ".card-vocacao-nome",
    "[data-dicionario-ignorar]",
].join(", ");

let cacheDicionario = null;
let promessaDicionario = null;
let balaoEl = null;
let tituloBalaoEl = null;
let descricaoBalaoEl = null;
let alvoAtual = null;
let listenersGlobaisInstalados = false;
let observerAtivo = false;
const filaPendente = new Set();
let timerFlush = null;

function garantirCssDicionario() {
    if (document.querySelector(`link[rel="stylesheet"][href="${DICIONARIO_CSS_URL.href}"]`)) {
        return;
    }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = DICIONARIO_CSS_URL.href;
    document.head.append(link);
}

function normalizarChave(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function escaparRegex(texto) {
    return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function carregarDicionario() {
    if (cacheDicionario) return cacheDicionario;
    if (promessaDicionario) return promessaDicionario;

    promessaDicionario = (async () => {
        try {
            const resposta = await fetch(DICIONARIO_JSON_URL);
            if (!resposta.ok) {
                throw new Error(`Falha ao carregar dicionario.json: ${resposta.status}`);
            }
            const dados = await resposta.json();
            const mapa = {};

            if (dados && typeof dados === "object" && !Array.isArray(dados)) {
                for (const [chave, info] of Object.entries(dados)) {
                    const chaveNorm = normalizarChave(chave);
                    if (!chaveNorm || !info?.descricao) continue;
                    mapa[chaveNorm] = {
                        titulo: String(info.titulo ?? chave).trim(),
                        descricao: String(info.descricao).trim(),
                    };
                }
            }

            cacheDicionario = mapa;
            return mapa;
        } catch (erro) {
            console.warn("[dicionario]", erro);
            cacheDicionario = {};
            return {};
        } finally {
            promessaDicionario = null;
        }
    })();

    return promessaDicionario;
}

function garantirBalaoGlobal() {
    garantirCssDicionario();

    if (!balaoEl) {
        balaoEl = document.createElement("div");
        balaoEl.className = "balao-dicionario";
        balaoEl.setAttribute("role", "tooltip");

        tituloBalaoEl = document.createElement("span");
        tituloBalaoEl.className = "balao-dicionario-titulo";

        descricaoBalaoEl = document.createElement("p");
        descricaoBalaoEl.className = "balao-dicionario-descricao";

        balaoEl.append(tituloBalaoEl, descricaoBalaoEl);
        document.body.append(balaoEl);
    }

    if (!listenersGlobaisInstalados) {
        listenersGlobaisInstalados = true;

        document.addEventListener("mouseover", (evento) => {
            const termo = evento.target.closest?.(".termo-dicionario");
            if (!termo) return;
            mostrarBalaoPara(termo);
        });

        document.addEventListener("mouseout", (evento) => {
            const termo = evento.target.closest?.(".termo-dicionario");
            if (!termo) return;
            const proximo = evento.relatedTarget?.closest?.(".termo-dicionario");
            if (proximo === termo) return;
            if (proximo) {
                mostrarBalaoPara(proximo);
            } else {
                esconderBalao();
            }
        });

        document.addEventListener("focusin", (evento) => {
            const termo = evento.target.closest?.(".termo-dicionario");
            if (!termo) return;
            mostrarBalaoPara(termo);
        });

        document.addEventListener("focusout", (evento) => {
            const termo = evento.target.closest?.(".termo-dicionario");
            if (!termo) return;
            esconderBalao();
        });

        document.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape") esconderBalao();
        });

        window.addEventListener("scroll", () => {
            if (alvoAtual) posicionarBalao(alvoAtual);
        }, true);

        window.addEventListener("resize", () => {
            if (alvoAtual) posicionarBalao(alvoAtual);
        });
    }
}

function posicionarBalao(termoEl) {
    if (!balaoEl || !termoEl) return;

    const margem = 10;
    const rectAlvo = termoEl.getBoundingClientRect();
    const rectBalao = balaoEl.getBoundingClientRect();

    let left = rectAlvo.left + (rectAlvo.width / 2) - (rectBalao.width / 2);
    left = Math.max(margem, Math.min(left, window.innerWidth - rectBalao.width - margem));

    let top = rectAlvo.top - rectBalao.height - 8;
    if (top < margem) {
        top = rectAlvo.bottom + 8;
    }
    top = Math.max(margem, Math.min(top, window.innerHeight - rectBalao.height - margem));

    balaoEl.style.left = `${Math.round(left)}px`;
    balaoEl.style.top = `${Math.round(top)}px`;
}

function mostrarBalaoPara(termoEl) {
    garantirBalaoGlobal();

    const titulo = termoEl.dataset.termoTitulo ?? "";
    const descricao = termoEl.dataset.termoDescricao ?? "";
    if (!descricao) return;

    alvoAtual = termoEl;
    tituloBalaoEl.textContent = titulo;
    tituloBalaoEl.hidden = !titulo;
    descricaoBalaoEl.textContent = descricao;

    balaoEl.classList.add("visivel");
    posicionarBalao(termoEl);
}

function esconderBalao() {
    alvoAtual = null;
    if (!balaoEl) return;
    balaoEl.classList.remove("visivel");
}

function mapearIndicesSemAcento(texto) {
    const mapa = [];
    let normalizado = "";
    let idxOriginal = 0;

    for (const ch of texto) {
        const semAcento = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        normalizado += semAcento;
        for (let i = 0; i < semAcento.length; i++) {
            mapa.push(idxOriginal);
        }
        idxOriginal += ch.length;
    }

    return { normalizado, mapa };
}

function ehTextoCorridoValido(no) {
    const pai = no.parentElement;
    if (!pai) return false;
    if (pai.closest(SELETORES_IGNORADOS)) return false;

    const texto = no.nodeValue ?? "";
    if (!texto.trim()) return false;

    // Ignora textos curtos isolados que costumam ser rótulos/badges/categorias de 1 palavra
    const palavras = texto.trim().split(/\s+/);
    if (palavras.length === 1 && pai.children.length === 0 && texto.trim().length <= 18) {
        const tag = pai.tagName;
        if (tag === "SPAN" || tag === "SMALL" || tag === "STRONG" || tag === "EM") {
            return false;
        }
    }

    return true;
}

export async function aplicarDicionario(containerEl = document.body) {
    if (!containerEl) return;

    garantirBalaoGlobal();
    const mapaDicionario = await carregarDicionario();
    const entradas = Object.entries(mapaDicionario);
    if (!entradas.length) return;

    // Termos maiores primeiro para evitar casar partes menores antes da expressão completa
    entradas.sort((a, b) => b[0].length - a[0].length);

    const walker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, {
        acceptNode(no) {
            return ehTextoCorridoValido(no)
                ? NodeFilter.FILTER_ACCEPT
                : NodeFilter.FILTER_REJECT;
        },
    });

    const nosTexto = [];
    while (walker.nextNode()) {
        nosTexto.push(walker.currentNode);
    }

    for (const no of nosTexto) {
        if (!no.isConnected) continue;

        const original = no.nodeValue;
        const { normalizado, mapa } = mapearIndicesSemAcento(original);
        const normalizadoLower = normalizado.toLowerCase();

        const matches = [];
        for (const [chave, info] of entradas) {
            const regex = new RegExp(`(?<![a-z0-9])${escaparRegex(chave)}(?![a-z0-9])`, "g");
            let match;
            while ((match = regex.exec(normalizadoLower)) !== null) {
                const inicioOrig = mapa[match.index];
                const fimBruto = match.index + match[0].length - 1;
                const fimOrig = (mapa[fimBruto] ?? inicioOrig) + 1;

                if (inicioOrig === undefined || fimOrig <= inicioOrig) continue;

                const conflita = matches.some(
                    (item) => inicioOrig < item.fim && fimOrig > item.inicio,
                );
                if (!conflita) {
                    matches.push({
                        inicio: inicioOrig,
                        fim: fimOrig,
                        titulo: info.titulo,
                        descricao: info.descricao,
                    });
                }
            }
        }

        if (!matches.length) continue;

        matches.sort((a, b) => a.inicio - b.inicio);

        const fragmento = document.createDocumentFragment();
        let cursor = 0;

        for (const m of matches) {
            if (m.inicio > cursor) {
                fragmento.append(original.slice(cursor, m.inicio));
            }

            const span = document.createElement("span");
            span.className = "termo-dicionario";
            span.tabIndex = 0;
            span.dataset.termoTitulo = m.titulo;
            span.dataset.termoDescricao = m.descricao;
            span.textContent = original.slice(m.inicio, m.fim);
            fragmento.append(span);

            cursor = m.fim;
        }

        if (cursor < original.length) {
            fragmento.append(original.slice(cursor));
        }

        no.replaceWith(fragmento);
    }
}

function agendarAplicacaoEmElemento(el) {
    if (!el || !el.isConnected) return;
    if (el.closest?.(SELETORES_IGNORADOS)) return;
    filaPendente.add(el);

    if (timerFlush) return;
    timerFlush = window.setTimeout(() => {
        timerFlush = null;
        const alvos = Array.from(filaPendente);
        filaPendente.clear();

        for (const alvo of alvos) {
            if (alvo.isConnected) {
                void aplicarDicionario(alvo);
            }
        }
    }, 40);
}

export function iniciarDicionarioGlobal() {
    if (observerAtivo) return;
    garantirBalaoGlobal();
    void carregarDicionario();

    const iniciarObservador = () => {
        if (observerAtivo || !document.body) return;
        observerAtivo = true;

        void aplicarDicionario(document.body);

        const observer = new MutationObserver((mutations) => {
            for (const mutacao of mutations) {
                if (mutacao.type === "characterData") {
                    const pai = mutacao.target?.parentElement;
                    if (pai) agendarAplicacaoEmElemento(pai);
                    continue;
                }

                for (const node of mutacao.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        agendarAplicacaoEmElemento(node);
                    } else if (node.nodeType === Node.TEXT_NODE && node.parentElement) {
                        agendarAplicacaoEmElemento(node.parentElement);
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
        });
    };

    if (document.body) {
        iniciarObservador();
    } else {
        document.addEventListener("DOMContentLoaded", iniciarObservador, { once: true });
    }
}

// Ativa o dicionário no sistema inteiro automaticamente ao importar o módulo
iniciarDicionarioGlobal();
