import { montarModuloAtributos, obterValorAtributo } from "./atributos/atributos.js";
import { montarModuloPericias } from "./pericias/pericias.js";
import { montarModuloArsenal } from "./arsenal/arsenal.js";

const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const CHAVE_RASCUNHO = "extincao_personagem_rascunho";
const CHAVE_FOTO_FICHA = "extincao_ficha_foto";

const imgFoto = document.getElementById("foto-personagem");
const placeholderFoto = document.getElementById("retrato-placeholder");
const inputFoto = document.getElementById("input-foto-personagem");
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

const fichaAtual = lerFichaExportada();
inicializarFoto();
preencherIdentidade(fichaAtual);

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