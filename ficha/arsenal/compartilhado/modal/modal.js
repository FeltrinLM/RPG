// arsenal/compartilhado/modal.js
const HTML_URL = new URL("./modal.html", import.meta.url);
const CSS_URL = new URL("./modal.css", import.meta.url);

let instanciaPromessa = null;

function garantirCssModal() {
    if (document.querySelector(`link[rel="stylesheet"][href="${CSS_URL.href}"]`)) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS_URL.href;
    document.head.append(link);
}

async function obterInstanciaModal() {
    if (instanciaPromessa) return instanciaPromessa;

    instanciaPromessa = (async () => {
        garantirCssModal();

        let backdrop = document.querySelector("[data-modal-backdrop]");
        if (!backdrop) {
            const resposta = await fetch(HTML_URL);
            if (!resposta.ok) {
                throw new Error(`Falha ao carregar modal.html: ${resposta.status}`);
            }
            const wrapper = document.createElement("div");
            wrapper.innerHTML = (await resposta.text()).trim();
            backdrop = wrapper.firstElementChild;
            document.body.append(backdrop);
        }

        const tituloEl = backdrop.querySelector("[data-modal-titulo]");
        const corpoEl = backdrop.querySelector("[data-modal-corpo]");
        const btnFechar = backdrop.querySelector("[data-modal-fechar]");

        let elementoAnterior = null;
        let aoFecharCallback = null;
        let contextoAtual = null;

        function fechar() {
            if (backdrop.hidden) return;

            backdrop.hidden = true;
            backdrop.setAttribute("aria-hidden", "true");
            document.removeEventListener("keydown", aoPressionarTecla);

            const callback = aoFecharCallback;
            const ctx = contextoAtual;
            aoFecharCallback = null;
            contextoAtual = null;

            if (typeof callback === "function") {
                callback(ctx);
            }

            if (elementoAnterior && typeof elementoAnterior.focus === "function") {
                elementoAnterior.focus();
            }
            elementoAnterior = null;
        }

        function aoPressionarTecla(evento) {
            if (evento.key === "Escape") {
                evento.preventDefault();
                fechar();
            }
        }

        btnFechar?.addEventListener("click", fechar);

        backdrop.addEventListener("click", (evento) => {
            if (evento.target === backdrop) {
                fechar();
            }
        });

        function abrir({ titulo = "", conteudo = null, aoFechar = null, contexto = null } = {}) {
            elementoAnterior = document.activeElement;
            aoFecharCallback = aoFechar;
            contextoAtual = contexto;

            if (tituloEl) tituloEl.textContent = titulo;
            if (corpoEl) {
                corpoEl.replaceChildren();
                if (typeof conteudo === "string") {
                    corpoEl.innerHTML = conteudo;
                } else if (conteudo instanceof Node) {
                    corpoEl.append(conteudo);
                } else if (typeof conteudo === "function") {
                    const resultado = conteudo({ corpo: corpoEl, fechar, contexto });
                    if (resultado instanceof Node) {
                        corpoEl.replaceChildren(resultado);
                    }
                }
            }

            backdrop.hidden = false;
            backdrop.setAttribute("aria-hidden", "false");
            document.addEventListener("keydown", aoPressionarTecla);
            btnFechar?.focus();

            backdrop.dispatchEvent(new CustomEvent("arsenal:modal-aberto", {
                bubbles: true,
                detail: { titulo, contexto },
            }));
        }

        return { abrir, fechar, backdrop, corpoEl };
    })();

    return instanciaPromessa;
}

export async function abrirModalArsenal(config) {
    const modal = await obterInstanciaModal();
    modal.abrir(config);
    return modal;
}

export async function fecharModalArsenal() {
    const modal = await obterInstanciaModal();
    modal.fechar();
}