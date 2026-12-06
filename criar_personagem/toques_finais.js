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
const btnFinalizar = document.getElementById("btn-finalizar-ficha");
const caixaPendencias = document.getElementById("pendencias-finalizar");

const toquesFinaisDados = {
    nome: "",
    aparencia: "",
    personalidade: "",
    historico: "",
    objetivo: "",
};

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

function fecharPendencias() {
    if (!caixaPendencias) return;

    caixaPendencias.hidden = true;
    caixaPendencias.innerHTML = "";
}

function renderizarPendencias(pendencias) {
    if (!caixaPendencias) return;

    if (!pendencias.length) {
        fecharPendencias();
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

    caixaPendencias.innerHTML = `
        <div class="alerta-pendencias-cabecalho">
            <div class="alerta-pendencias-titulo">Falta para finalizar</div>
            <button type="button" class="alerta-pendencias-fechar" aria-label="Fechar">×</button>
        </div>
        <ul class="alerta-pendencias-lista">${itensHtml}</ul>
    `;
    caixaPendencias.hidden = false;

    caixaPendencias.querySelector(".alerta-pendencias-fechar")?.addEventListener("click", fecharPendencias);

    caixaPendencias.querySelectorAll(".link-pendencia").forEach((btn) => {
        btn.addEventListener("click", () => {
            const alvo = pendencias[Number(btn.dataset.idx)];
            fecharPendencias();
            if (alvo) irParaPendencia(alvo);
        });
    });
}

// Com o cartão aberto, a lista acompanha o que o usuário vai preenchendo
function atualizarPendenciasAbertas() {
    if (!caixaPendencias || caixaPendencias.hidden) return;

    renderizarPendencias(validarFichaParaFinalizar().pendencias);
}

// Fecha ao apertar Esc ou clicar fora do botão e do cartão
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") fecharPendencias();
});

document.addEventListener("click", (event) => {
    if (!caixaPendencias || caixaPendencias.hidden) return;
    if (event.target.closest(".acao-finalizar")) return;

    fecharPendencias();
});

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

// Registrado depois do salvamento do rascunho, para a validação já ver o nome digitado
inputNome?.addEventListener("input", atualizarPendenciasAbertas);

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
        return;
    }

    renderizarPendencias([]);
    salvarFichaFinalNoCache(resultado.ficha);

    if (btnFinalizar) {
        btnFinalizar.disabled = true;
        btnFinalizar.textContent = "Ficha salva!";
    }

    window.location.href = URL_PAGINA_FICHA;
});

export function obterToquesFinais() {
    sincronizarRascunho();
    return { ...toquesFinaisDados };
}