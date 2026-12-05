/* 
   app.js — estado da aplicação e ligação entre interface, Markdown e PDF.
 */

(function (ns) {
    "use strict";

    const $ = (id) => document.getElementById(id);


    let config = ns.lerConfiguracao();
    const documento = { nome: "", texto: "" };

    const conteudo = $("conteudo");
    const editor = $("editor");
    const entrada = $("arquivoMarkdown");

    const temporizadores = {};
    function adiar(chave, ms, fn) {
        clearTimeout(temporizadores[chave]);
        temporizadores[chave] = setTimeout(fn, ms);
    }


    function renderizarDocumento() {
        clearTimeout(temporizadores.render);
        const vazio = !documento.texto.trim();
        $("estadoVazio").hidden = !vazio;
        $("paperStage").hidden = vazio;
        document.querySelector(".zoom-bar").hidden = vazio;
        if (vazio) {
            conteudo.innerHTML = "";
        } else {
            conteudo.innerHTML = ns.markdownParaHtml(documento.texto);
            ns.destacarCodigo(conteudo);
            ns.destacarNumeracao(conteudo);
        }
        atualizarEstatisticas();
        ns.aplicarZoom(config);
    }

    function agendarRenderizacao() {
        adiar("render", 220, renderizarDocumento);
    }

    function atualizarEstatisticas() {
        $("contagemEditor").textContent = `${ns.contarPalavras(documento.texto)} palavras`;
        $("nomeArquivo").textContent = documento.nome || "Nenhum arquivo";
        atualizarPaginas();
    }

    function atualizarPaginas() {
        clearTimeout(temporizadores.paginas);
        const paginas = ns.estimarPaginas(config, conteudo);
        const orient = config.orientacao === "portrait" ? "retrato" : "paisagem";
        const texto = paginas === 1 ? "1 página" : `${paginas} páginas`;
        $("metaDocumento").textContent = `${config.formatoPagina} · ${orient} · ${texto}`;
        $("badgePaginas").textContent = String(paginas);
    }

    function definirDocumento(texto, nome) {
        documento.texto = texto;
        documento.nome = nome || "";
        editor.value = texto;
        ns.gravarDocumento(texto ? documento : null);
        renderizarDocumento();
    }

    async function abrirArquivo(arquivo) {
        if (arquivo.size > 5 * 1024 * 1024) {
            ns.mostrarToast("Arquivo muito grande (máximo 5 MB).", "erro");
            return;
        }
        try {
            const texto = await ns.lerArquivoTexto(arquivo);
            definirDocumento(texto, arquivo.name);
            ns.definirVisao("preview");
            $("previewContainer").scrollTo({ top: 0, left: 0 });
            ns.mostrarToast(`“${arquivo.name}” carregado`);
        } catch {
            ns.mostrarToast("Não foi possível ler o arquivo.", "erro");
        }
    }


    function aplicarTudo() {
        ns.aplicarConfiguracao(config);
        ns.sincronizarControles(config);
        ns.aplicarZoom(config);
        adiar("paginas", 120, atualizarPaginas);
    }

    function ajustarPasso(nome, direcao) {
        const p = ns.PASSOS[nome];
        config[p.chave] = ns.arredondar(
            ns.limitar(config[p.chave] + direcao * p.passo, p.min, p.max), 1
        );
        aplicarTudo();
    }

    function salvarConfiguracao() {
        try {
            ns.gravarConfiguracao(config);
            ns.mostrarToast("Configuração salva neste dispositivo");
        } catch {
            ns.mostrarToast("Não foi possível salvar (armazenamento bloqueado).", "erro");
        }
    }

    function restaurarPadrao() {
        ns.apagarConfiguracao();
        config = ns.normalizar(null);
        aplicarTudo();
        ns.mostrarToast("Configurações restauradas", "info");
    }


    let tituloOriginal = document.title;

    function restaurarTitulo() {
        if (document.title !== tituloOriginal) document.title = tituloOriginal;
    }

    async function gerarPdf() {
        if (!documento.texto.trim()) {
            ns.mostrarToast("Abra ou escreva um documento primeiro.", "erro");
            return;
        }
        const botoes = document.querySelectorAll('[data-acao="pdf"]');
        botoes.forEach((b) => b.setAttribute("aria-busy", "true"));

        try {
            ns.fecharAjustes();
            renderizarDocumento();                 
            ns.aplicarConfiguracao(config);        
            if (document.fonts && document.fonts.ready) {
                await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
            }
            const base = (documento.nome || "documento").replace(/\.(md|markdown|mdown|txt)$/i, "");
            tituloOriginal = tituloOriginal || "MarkdownPDF";
            document.title = base;
            if (!ns.ehDesktop()) {
                ns.mostrarToast("Na janela de impressão, escolha “Salvar como PDF”.", "info", 3200);
            }
            await new Promise((r) => setTimeout(r, ns.ehDesktop() ? 30 : 450));
            window.print();
        } finally {
            botoes.forEach((b) => b.removeAttribute("aria-busy"));
            setTimeout(restaurarTitulo, 4000);
        }
    }

    window.addEventListener("beforeprint", () => {
        ns.aplicarConfiguracao(config);
    });
    window.addEventListener("afterprint", restaurarTitulo);


    const ACOES = {
        abrir: () => entrada.click(),
        ajustes: (alvo) => ns.abrirAjustes(alvo),
        fechar: () => ns.fecharAjustes(),
        pdf: () => gerarPdf(),
        escrever: () => {
            ns.definirVisao("edit");
            editor.focus();
        },
        exemplo: () => {
            definirDocumento(ns.TEXTO_EXEMPLO, "exemplo.md");
            ns.definirVisao("preview");
        }
    };

    document.addEventListener("click", (e) => {
        const alvo = e.target.closest("[data-acao]");
        if (!alvo) return;
        const acao = ACOES[alvo.dataset.acao];
        if (acao) acao(alvo);
    });

    function ligarEventos() {
        entrada.addEventListener("change", () => {
            const arquivo = entrada.files[0];
            if (arquivo) abrirArquivo(arquivo);
            entrada.value = "";                    
        });

        editor.addEventListener("input", () => {
            documento.texto = editor.value;
            $("contagemEditor").textContent = `${ns.contarPalavras(documento.texto)} palavras`;
            agendarRenderizacao();
            adiar("persistir", 600, () => ns.gravarDocumento(documento.texto ? documento : null));
        });

        $("limparTexto").addEventListener("click", () => {
            if (!documento.texto) return;
            definirDocumento("", "");
            editor.focus();
            ns.mostrarToast("Documento limpo", "info");
        });

        document.querySelectorAll(".view-switch [data-view]").forEach((b) => {
            b.addEventListener("click", () => {
                ns.definirVisao(b.dataset.view);
                ns.aplicarZoom(config);
            });
        });

        document.addEventListener("click", (e) => {
            const b = e.target.closest("[data-passo]");
            if (b) ajustarPasso(b.dataset.passo, Number(b.dataset.dir));
        });

        ns.construirModelos((id) => {
            config.estilo = id;
            aplicarTudo();
        });

        $("paletas").addEventListener("click", (e) => {
            const b = e.target.closest("[data-cor]");
            if (!b) return;
            config.corPreset = b.dataset.cor;
            aplicarTudo();
        });

        $("fonte").addEventListener("change", (e) => { config.fonte = e.target.value; aplicarTudo(); });
        $("formatoPagina").addEventListener("change", (e) => { config.formatoPagina = e.target.value; aplicarTudo(); });
        $("orientacao").addEventListener("change", (e) => { config.orientacao = e.target.value; aplicarTudo(); });
        $("guiasPagina").addEventListener("change", (e) => { config.guias = e.target.checked; aplicarTudo(); });
        $("quebraCodigo").addEventListener("change", (e) => { config.quebraCodigo = e.target.checked; aplicarTudo(); });

        $("temaCodigo").addEventListener("click", (e) => {
            const b = e.target.closest("[data-tema]");
            if (!b) return;
            config.temaCodigo = b.dataset.tema;
            aplicarTudo();
        });

        $("salvarConfiguracao").addEventListener("click", salvarConfiguracao);
        $("restaurarPadrao").addEventListener("click", restaurarPadrao);
        $("sheetBackdrop").addEventListener("click", ns.fecharAjustes);

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") ns.fecharAjustes();
        });

        window.matchMedia("(min-width: 960px)").addEventListener("change", () => {
            if ($("app").dataset.view === "split" && !ns.ehDesktop()) ns.definirVisao("preview");
            ns.fecharAjustes();
            ns.aplicarZoom(config);
        });
    }


    function iniciar() {
        ns.iniciarAbas();
        ns.iniciarGestoSheet();
        ns.iniciarArrastarESoltar(abrirArquivo);
        ns.iniciarZoom(() => config, () => {});
        ligarEventos();

        const salvo = ns.lerDocumento();
        if (salvo) {
            documento.texto = salvo.texto;
            documento.nome = salvo.nome || "";
            editor.value = salvo.texto;
        }

        aplicarTudo();
        renderizarDocumento();
    }

    iniciar();

    ns.debug = { obterConfig: () => config, documento };
})(window.MDPDF);
