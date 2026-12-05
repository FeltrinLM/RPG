import {
    validarFichaParaFinalizar,
    salvarFichaFinalNoCache,
    salvarRascunhoNoCache,
    carregarRascunhoDoCache,
} from "./estado_ficha.js";

const URL_PAGINA_FICHA = "../ficha/ficha.html";

const formToquesFinais = document.getElementById("form-toques-finais");
const inputNome = document.getElementById("nome-personagem");
const inputAparencia = document.getElementById("aparencia-personagem");
const inputPersonalidade = document.getElementById("personalidade-personagem");
const inputHistorico = document.getElementById("historico-personagem");
const inputObjetivo = document.getElementById("objetivo-personagem");
const erroNome = document.getElementById("erro-nome-personagem");
const statusFinalizar = document.getElementById("status-finalizar");

const toquesFinaisDados = {
    nome: "",
    aparencia: "",
    personalidade: "",
    historico: "",
    objetivo: "",
};

let caixaPendencias = document.getElementById("pendencias-finalizar");

function garantirCaixaPendencias() {
    if (caixaPendencias || !formToquesFinais) return caixaPendencias;

    caixaPendencias = document.createElement("div");
    caixaPendencias.id = "pendencias-finalizar";
    caixaPendencias.className = "alerta-pendencias mt-4";
    caixaPendencias.setAttribute("role", "alert");
    caixaPendencias.setAttribute("aria-live", "polite");
    caixaPendencias.hidden = true;

    const barra = document.getElementById("barra-finalizar-toques");
    if (barra) {
        formToquesFinais.insertBefore(caixaPendencias, barra);
    } else {
        formToquesFinais.appendChild(caixaPendencias);
    }

    return caixaPendencias;
}

function irParaPendencia(pendencia) {
    if (pendencia.abaId) {
        const aba = document.getElementById(pendencia.abaId);
        if (aba) {
            if (window.bootstrap?.Tab) {
                window.bootstrap.Tab.getOrCreateInstance(aba).show();
            } else {
                aba.click();
            }
        }
    }

    if (pendencia.campoId) {
        setTimeout(() => {
            document.getElementById(pendencia.campoId)?.focus();
        }, 120);
    }
}

function renderizarPendencias(pendencias) {
    const caixa = garantirCaixaPendencias();
    if (!caixa) return;

    if (!pendencias.length) {
        caixa.hidden = true;
        caixa.innerHTML = "";
        return;
    }

    const itensHtml = pendencias
        .map(
            (p, idx) => `
            <li>
                <button type="button" class="link-pendencia" data-idx="${idx}">
                    ${p.mensagem}
                </button>
            </li>`
        )
        .join("");

    caixa.innerHTML = `
        <div class="alerta-pendencias-titulo">Não é possível finalizar ainda. Falta:</div>
        <ul class="alerta-pendencias-lista">${itensHtml}</ul>
    `;
    caixa.hidden = false;

    caixa.querySelectorAll(".link-pendencia").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.idx);
            const alvo = pendencias[idx];
            if (alvo) irParaPendencia(alvo);
        });
    });
}

function limparErroNome() {
    if (inputNome) {
        inputNome.classList.remove("invalido");
        inputNome.removeAttribute("aria-invalid");
    }
    if (erroNome) {
        erroNome.textContent = "";
    }
}

function mostrarErroNome(mensagem) {
    if (inputNome) {
        inputNome.classList.add("invalido");
        inputNome.setAttribute("aria-invalid", "true");
    }
    if (erroNome) {
        erroNome.textContent = mensagem;
    }
}

function sincronizarRascunho() {
    toquesFinaisDados.nome = inputNome?.value.trim() ?? "";
    toquesFinaisDados.aparencia = inputAparencia?.value.trim() ?? "";
    toquesFinaisDados.personalidade = inputPersonalidade?.value.trim() ?? "";
    toquesFinaisDados.historico = inputHistorico?.value.trim() ?? "";
    toquesFinaisDados.objetivo = inputObjetivo?.value.trim() ?? "";

    if (toquesFinaisDados.nome) {
        limparErroNome();
    }

    salvarRascunhoNoCache();
}

function restaurarRascunhoToquesFinais() {
    const rascunho = carregarRascunhoDoCache();
    const tf = rascunho?.toquesFinais;
    if (!tf) return;

    if (inputNome && tf.nome) inputNome.value = tf.nome;
    if (inputAparencia && tf.aparencia) inputAparencia.value = tf.aparencia;
    if (inputPersonalidade && tf.personalidade) inputPersonalidade.value = tf.personalidade;
    if (inputHistorico && tf.historico) inputHistorico.value = tf.historico;
    if (inputObjetivo && tf.objetivo) inputObjetivo.value = tf.objetivo;

    Object.assign(toquesFinaisDados, tf);
}

restaurarRascunhoToquesFinais();

[inputNome, inputAparencia, inputPersonalidade, inputHistorico, inputObjetivo].forEach((campo) => {
    campo?.addEventListener("input", sincronizarRascunho);
});

formToquesFinais?.addEventListener("submit", (event) => {
    event.preventDefault();
    sincronizarRascunho();

    const resultado = validarFichaParaFinalizar();

    if (!toquesFinaisDados.nome) {
        mostrarErroNome("O nome do personagem é obrigatório.");
    } else {
        limparErroNome();
    }

    if (!resultado.valida) {
        renderizarPendencias(resultado.pendencias);
        if (statusFinalizar) {
            statusFinalizar.textContent = `${resultado.pendencias.length} pendência(s)`;
            statusFinalizar.classList.remove("pronto");
        }
        return;
    }

    renderizarPendencias([]);
    salvarFichaFinalNoCache(resultado.ficha);

    if (statusFinalizar) {
        statusFinalizar.textContent = "Ficha salva! Redirecionando...";
        statusFinalizar.classList.add("pronto");
    }

    window.location.href = URL_PAGINA_FICHA;
});

export function obterToquesFinais() {
    sincronizarRascunho();
    return { ...toquesFinaisDados };
}