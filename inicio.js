const CHAVE_FICHA_FINAL = "extincao_ficha_final";
const CHAVE_RASCUNHO = "extincao_personagem_rascunho";

const btnImportar = document.getElementById("btn-exportar-personagem");
const inputImportar = document.getElementById("input-importar-personagem");

btnImportar?.addEventListener("click", () => {
    inputImportar?.click();
});

inputImportar?.addEventListener("change", async (event) => {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;

    try {
        const texto = await arquivo.text();
        const dadosFicha = JSON.parse(texto);

        if (!dadosFicha || typeof dadosFicha !== "object") {
            throw new Error("Formato de ficha inválido.");
        }

        // Grava a ficha pronta e pula a criação
        localStorage.setItem(CHAVE_FICHA_FINAL, JSON.stringify(dadosFicha));
        localStorage.removeItem(CHAVE_RASCUNHO);

        window.location.href = "ficha/ficha.html";
    } catch (erro) {
        console.error("Erro ao importar personagem:", erro);
        alert("Não foi possível importar a ficha. Verifique se o arquivo é um JSON válido exportado pelo sistema.");
    } finally {
        inputImportar.value = "";
    }
});
