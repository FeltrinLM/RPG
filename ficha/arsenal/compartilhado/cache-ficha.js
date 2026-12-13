// arsenal/compartilhado/cache-ficha.js
export const CHAVE_FICHA_FINAL = "extincao_ficha_final";

export function lerFichaDoCache() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_FICHA_FINAL));
    } catch (erro) {
        console.warn("Não foi possível ler a ficha do cache:", erro);
        return null;
    }
}

export function salvarFichaNoCache(ficha) {
    try {
        localStorage.setItem(CHAVE_FICHA_FINAL, JSON.stringify(ficha));
    } catch (erro) {
        console.warn("Não foi possível salvar a ficha no cache:", erro);
    }
}

export function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

export function botaoTexto(rotulo, classe, aoClicar) {
    const botao = criar("button", classe, rotulo);
    botao.type = "button";
    botao.addEventListener("click", aoClicar);
    return botao;
}

export function ajustarAltura(textarea, painel) {
    if (!textarea.offsetParent || !painel) return;

    const rolagem = painel.scrollTop;
    textarea.style.height = "auto";
    const bordas = textarea.offsetHeight - textarea.clientHeight;
    textarea.style.height = `${textarea.scrollHeight + bordas}px`;
    painel.scrollTop = rolagem;
}

export function manterFimVisivel(textarea, painel) {
    if (!painel || textarea.selectionEnd !== textarea.value.length) return;

    const sobra = textarea.getBoundingClientRect().bottom - painel.getBoundingClientRect().bottom;
    if (sobra > 0) painel.scrollTop += sobra;
}