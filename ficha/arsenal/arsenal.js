export async function montarModuloArsenal({
                                              containerEl,
                                              ficha,
                                              htmlUrl = "./arsenal.html",
                                          }) {
    if (!containerEl) return;

    const urlResolvida = new URL(htmlUrl, import.meta.url);
    const resposta = await fetch(urlResolvida);
    if (!resposta.ok) {
        throw new Error(`Falha ao carregar ${urlResolvida.pathname}: ${resposta.status}`);
    }
    containerEl.innerHTML = await resposta.text();
}