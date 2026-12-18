import { montarModuloAtributos, obterValorAtributo } from "./atributos/atributos.js";
import { montarModuloPericias } from "./pericias/pericias.js";
import { montarModuloArsenal } from "./arsenal/arsenal.js";

const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const CHAVE_FOTO_FICHA = "extincao_ficha_foto";

const imgFoto = document.getElementById("foto-personagem");
const placeholderFoto = document.getElementById("retrato-placeholder");
const inputFoto = document.getElementById("input-foto-personagem");
const blocoArquetipoEl = document.getElementById("bloco-arquetipo-ficha");
const slotAtributosEl = document.getElementById("slot-atributos");
const slotPericiasEl = document.getElementById("slot-pericias");
const slotArsenalEl = document.getElementById("slot-arsenal");

function lerFichaExportada() {
    const finalBruto = localStorage.getItem(CHAVE_FICHA_FINAL);
    if (finalBruto) return JSON.parse(finalBruto);

    const rascunhoBruto = localStorage.getItem(CHAVE_RASCUNHO);
    if (rascunhoBruto) return JSON.parse(rascunhoBruto);

    return null;
}

function salvarFichaNoStorage(ficha) {
    if (!ficha || typeof ficha !== "object") return;
    try {
        const serializada = JSON.stringify(ficha);
        if (localStorage.getItem(CHAVE_FICHA_FINAL) !== null) {
            localStorage.setItem(CHAVE_FICHA_FINAL, serializada);
        } else {
            localStorage.setItem(CHAVE_RASCUNHO, serializada);
        }
    } catch {
        // Ignora caso exceda o limite do localStorage
    }
}

function notificarMecanicaArquetipo(ficha) {
    document.dispatchEvent(
        new CustomEvent("extincao:mecanica-arquetipo-alterada", {
            detail: {
                ficha,
                mecanicaArquetipo: ficha.mecanicaArquetipo,
            },
        })
    );
}

function normalizarIdArquetipo(ficha) {
    const bruto =
        ficha?.arquetipo?.id ??
        ficha?.arquetipo?.chave ??
        ficha?.arquetipo?.nome ??
        ficha?.arquetipo ??
        "";

    const limpo = String(bruto)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    if (limpo.includes("exec")) return "executor";
    if (limpo.includes("estrat")) return "estrategista";
    if (limpo.includes("vigil")) return "vigilante";
    return "";
}

function configurarMecanicaArquetipo(ficha) {
    if (!blocoArquetipoEl) return;

    const arqId = normalizarIdArquetipo(ficha);
    blocoArquetipoEl.classList.remove(
        "arquetipo-executor",
        "arquetipo-estrategista",
        "arquetipo-vigilante"
    );

    if (!arqId) {
        blocoArquetipoEl.hidden = true;
        blocoArquetipoEl.innerHTML = "";
        return;
    }

    blocoArquetipoEl.hidden = false;
    blocoArquetipoEl.classList.add(`arquetipo-${arqId}`);

    if (!ficha.mecanicaArquetipo || typeof ficha.mecanicaArquetipo !== "object") {
        ficha.mecanicaArquetipo = {
            impetos: 0,
            acaoPreparada: false,
            primeiraAcao: false,
        };
    }

    if (arqId === "executor") {
        let impetos = Math.max(0, Math.min(3, Number(ficha.mecanicaArquetipo.impetos) || 0));

        blocoArquetipoEl.innerHTML = `
            <span class="arquetipo-mecanica-rotulo">Ímpeto</span>
            <div class="arquetipo-bolinhas" role="group" aria-label="Ímpetos na cena">
                ${[1, 2, 3]
            .map(
                (indice) => `
                    <button
                        type="button"
                        class="bolinha-mecanica ${indice <= impetos ? "ativa" : ""}"
                        data-indice="${indice}"
                        aria-pressed="${indice <= impetos}"
                        aria-label="Ímpeto ${indice}"
                        title="Ímpeto ${indice}"
                    ></button>
                `
            )
            .join("")}
            </div>
        `;

        const botoes = blocoArquetipoEl.querySelectorAll(".bolinha-mecanica");
        const sincronizarBolinhas = () => {
            botoes.forEach((btn) => {
                const idx = Number(btn.dataset.indice);
                const ativa = idx <= impetos;
                btn.classList.toggle("ativa", ativa);
                btn.setAttribute("aria-pressed", String(ativa));
            });
            ficha.mecanicaArquetipo.impetos = impetos;
            salvarFichaNoStorage(ficha);
        };

        botoes.forEach((btn) => {
            btn.addEventListener("click", () => {
                const idx = Number(btn.dataset.indice);
                impetos = idx === impetos ? idx - 1 : idx;
                sincronizarBolinhas();
            });
        });

        return;
    }

    const ehEstrategista = arqId === "estrategista";
    const chaveEstado = ehEstrategista ? "acaoPreparada" : "primeiraAcao";
    const rotulo = ehEstrategista ? "Ação preparada" : "Primeira ação";
    let ativa = Boolean(ficha.mecanicaArquetipo[chaveEstado]);

    blocoArquetipoEl.innerHTML = `
        <span class="arquetipo-mecanica-rotulo">${rotulo}</span>
        <div class="arquetipo-bolinhas">
            <button
                type="button"
                class="bolinha-mecanica ${ativa ? "ativa" : ""}"
                aria-pressed="${ativa}"
                aria-label="${rotulo}"
                title="${rotulo}"
            ></button>
        </div>
    `;

    const botao = blocoArquetipoEl.querySelector(".bolinha-mecanica");
    botao?.addEventListener("click", () => {
        ativa = !ativa;
        botao.classList.toggle("ativa", ativa);
        botao.setAttribute("aria-pressed", String(ativa));
        ficha.mecanicaArquetipo[chaveEstado] = ativa;
        salvarFichaNoStorage(ficha);
        notificarMecanicaArquetipo(ficha);
    });
}

function aplicarFoto(dataUrl) {
    if (!imgFoto || !placeholderFoto) return;

    if (dataUrl) {
        imgFoto.src = dataUrl;
        imgFoto.hidden = false;
        placeholderFoto.hidden = true;
    } else {
        imgFoto.removeAttribute("src");
        imgFoto.hidden = true;
        placeholderFoto.hidden = false;
    }
}

function inicializarFoto() {
    const fotoSalva = localStorage.getItem(CHAVE_FOTO_FICHA);
    if (fotoSalva) {
        aplicarFoto(fotoSalva);
    }

    inputFoto?.addEventListener("change", (event) => {
        const arquivo = event.target.files?.[0];
        if (!arquivo) return;

        const leitor = new FileReader();
        leitor.onload = () => {
            const resultado = typeof leitor.result === "string" ? leitor.result : "";
            if (!resultado) return;
            try {
                localStorage.setItem(CHAVE_FOTO_FICHA, resultado);
            } catch {
                // Exibe na sessão atual caso exceda o limite do localStorage
            }
            aplicarFoto(resultado);
        };
        leitor.readAsDataURL(arquivo);
    });
}

function preencherIdentidade(ficha) {
    const nome = ficha?.nome || ficha?.toquesFinais?.nome || "—";
    const arquetipo = ficha?.arquetipo?.nome || "—";
    const vocacao = ficha?.vocacao?.nome || "—";
    const status = ficha?.modificadorStatus?.nome || "—";

    document.getElementById("campo-personagem").textContent = nome;
    document.getElementById("campo-arquetipo").textContent = arquetipo;
    document.getElementById("campo-vocacao").textContent = vocacao;
    document.getElementById("campo-status").textContent = status;
}

let fichaAtual = lerFichaExportada();
inicializarFoto();
preencherIdentidade(fichaAtual);
configurarMecanicaArquetipo(fichaAtual);

montarModuloAtributos({
    containerEl: slotAtributosEl,
    ficha: fichaAtual,
    htmlUrl: "./atributos.html",
});

montarModuloPericias({
    containerEl: slotPericiasEl,
    ficha: fichaAtual,
    obterAtributo: obterValorAtributo,
    htmlUrl: "./pericias.html",
});

montarModuloArsenal({
    containerEl: slotArsenalEl,
    ficha: fichaAtual,
    htmlUrl: "./arsenal.html",
});

document.addEventListener("extincao:atributos-atualizados", ({ detail }) => {
    if (detail?.ficha) {
        fichaAtual = detail.ficha;
    }
    montarModuloPericias({
        containerEl: slotPericiasEl,
        ficha: fichaAtual,
        obterAtributo: obterValorAtributo,
        htmlUrl: "./pericias.html",
    });
});

function obterFichaParaExportar() {
    let ficha = null;
    try {
        ficha = lerFichaExportada();
    } catch {
        ficha = null;
    }

    const base = ficha && typeof ficha === "object" ? ficha : fichaAtual;
    if (!base || typeof base !== "object") return null;

    const foto = localStorage.getItem(CHAVE_FOTO_FICHA);
    return foto ? { ...base, foto } : { ...base };
}

function sanitizarNomeArquivo(nome) {
    return (
        String(nome || "personagem")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "personagem"
    );
}

export function exportarFichaJson() {
    const ficha = obterFichaParaExportar();
    if (!ficha) {
        alert("Nenhuma ficha encontrada para exportar.");
        return;
    }

    const nomePersonagem =
        ficha?.nome || ficha?.toquesFinais?.nome || ficha?.identidade?.nome || "personagem";
    const nomeArquivo = `ficha-${sanitizarNomeArquivo(nomePersonagem)}.json`;
    const conteudo = JSON.stringify(ficha, null, 2);

    const blob = new Blob([conteudo], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

export function inicializarBotaoExportar() {
    if (document.getElementById("btn-exportar-ficha")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-exportar-ficha";
    btn.className = "btn-exportar-ficha";
    btn.setAttribute("aria-label", "Exportar ficha");
    btn.title = "Exportar ficha (.json)";
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" class="icone-exportar" aria-hidden="true">
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                  fill="none" stroke="currentColor" stroke-width="2"
                  stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>Exportar ficha</span>
    `;

    btn.addEventListener("click", exportarFichaJson);
    document.body.appendChild(btn);
}

inicializarBotaoExportar();
