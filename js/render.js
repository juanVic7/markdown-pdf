/* 
   render.js — Markdown → HTML, aplicação das configurações no documento
   (variáveis CSS, @page) e estimativa de páginas.
   Só mexe no DOCUMENTO; nada de interface aqui.
*/

(function (ns) {
    "use strict";

    const PX_POR_MM = 96 / 25.4;

    const TEXTO_EXEMPLO = `# Relatório de exemplo

Este é um documento de demonstração do **MarkdownPDF**. Use o menu *Ajustes* para mudar cores, fonte, página e código — a prévia acompanha em tempo real.

## Listas

- Itens simples com **negrito**, *itálico* e \`código inline\`
- Links como [exemplo](https://example.com)
- Tarefas:
  - [x] Abrir um arquivo \`.md\`
  - [ ] Gerar o PDF

1. Primeiro passo
2. Segundo passo
3. Terceiro passo

## Tabela

| Recurso | Status | Observação |
|---|:---:|---|
| Presets de página | ✔ | A4, A5 e Letter |
| Orientação | ✔ | Retrato ou paisagem |
| Temas de código | ✔ | Claro e escuro |

## Código

\`\`\`javascript
function saudacao(nome) {
    const mensagem = \`Olá, \${nome}! Esta é uma linha de código bem longa para mostrar a quebra automática no PDF.\`;
    return mensagem;
}
\`\`\`

> Dica: toque em **Editar** para alterar este texto e ver a prévia atualizar na hora.

---

### Fim

Quando estiver pronto, toque em **PDF** e escolha *Salvar como PDF* na janela de impressão.
`;


    function escaparHtml(texto) {
        return texto.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
    }

    function markdownParaHtml(texto) {
        let html;
        if (typeof marked === "undefined") {
            html = `<pre><code>${escaparHtml(texto)}</code></pre>`;
        } else {
            html = marked.parse(texto, { gfm: true, breaks: false });
        }
        if (typeof DOMPurify !== "undefined") {
            html = DOMPurify.sanitize(html);
        }
        return html;
    }

    
    function destacarNumeracao(raiz) {
        raiz.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((titulo) => {
            const texto = titulo.firstChild;
            if (!texto || texto.nodeType !== Node.TEXT_NODE) return;
            const m = texto.nodeValue.match(/^(\s*)(\d{1,3}(?:\.\d{1,3})*)([.)]?)(\s+|$)/);
            if (!m) return;

            const numero = document.createElement("span");
            numero.className = `num ${m[2].includes(".") ? "num-sub" : "num-top"}`;
            numero.textContent = m[2];

            const resto = m[4] + texto.nodeValue.slice(m[0].length);
            if (m[1]) titulo.insertBefore(document.createTextNode(m[1]), texto);
            titulo.insertBefore(numero, texto);
            if (m[3]) {
                const separador = document.createElement("span");
                separador.className = "num-sep";
                separador.textContent = m[3];
                titulo.insertBefore(separador, texto);
            }
            if (resto) texto.nodeValue = resto;
            else texto.remove();
        });
    }

    function destacarCodigo(raiz) {
        if (typeof hljs === "undefined") return;
        raiz.querySelectorAll("pre code").forEach((bloco) => {
            if (!bloco.dataset.highlighted) hljs.highlightElement(bloco);
        });
    }


    function dimensoesPagina(config) {
        const base = ns.PAGINAS[config.formatoPagina] || ns.PAGINAS.A4;
        return config.orientacao === "landscape"
            ? { largura: base.altura, altura: base.largura }
            : { largura: base.largura, altura: base.altura };
    }

    function aplicarPaleta(nome) {
        const p = ns.PALETAS[nome];
        if (!p) return;
        const raiz = document.documentElement.style;
        raiz.setProperty("--cor-titulo", p.titulo);
        raiz.setProperty("--cor-subtitulo", p.subtitulo);
        raiz.setProperty("--cor-destaque", p.destaque);
        raiz.setProperty("--cor-suave", p.suave);
        raiz.setProperty("--cor-bloco", p.bloco);
        raiz.setProperty("--cor-tabela", p.tabela);
        raiz.setProperty("--cor-tabela-alternada", p.tabelaAlternada);
        raiz.setProperty("--cor-texto", p.texto);
        raiz.setProperty("--cor-fundo", p.fundo);
    }

    function aplicarTemaCodigo(tema) {
        const claro = tema === "light";
        const raiz = document.documentElement.style;
        document.getElementById("temaHighlightEscuro").disabled = claro;
        document.getElementById("temaHighlightClaro").disabled = !claro;
        raiz.setProperty("--codigo-fundo", claro ? "#f8fafc" : "#1e293b");
        raiz.setProperty("--codigo-texto", claro ? "#1f2937" : "#e2e8f0");
    }

    function atualizarRegraPagina(config) {
        let regra = document.getElementById("regraPagina");
        if (!regra) {
            regra = document.createElement("style");
            regra.id = "regraPagina";
            document.head.appendChild(regra);
        }
        const orientacao = config.orientacao === "landscape" ? "landscape" : "portrait";
        regra.textContent = `
        @media print {
            @page {
                size: ${config.formatoPagina} ${orientacao};
                margin: 0.5cm ${config.margem}cm 0.5cm ${config.margem}cm;
            }
        }`;
    }

    function aplicarConfiguracao(config) {
        const raiz = document.documentElement.style;
        const paper = document.getElementById("paper");
        const dim = dimensoesPagina(config);

        raiz.setProperty("--fonte", ns.FONTES[config.fonte] || ns.FONTES.Inter);
        raiz.setProperty("--tamanho-fonte", `${config.tamanhoFonte}px`);
        raiz.setProperty("--linha", String(config.linha));
        raiz.setProperty("--margem", `${config.margem}cm`);
        raiz.setProperty("--tamanho-codigo", `${config.tamanhoCodigo}px`);
        raiz.setProperty("--guia-altura", `${dim.altura - 10}mm`);

        aplicarPaleta(config.corPreset);
        aplicarTemaCodigo(config.temaCodigo);
        atualizarRegraPagina(config);

        paper.dataset.formato = config.formatoPagina;
        paper.dataset.orientacao = config.orientacao;
        paper.dataset.estilo = config.estilo;
        paper.dataset.guias = config.guias ? "on" : "off";
        paper.dataset.quebraCodigo = config.quebraCodigo ? "on" : "off";
    }



    function estimarPaginas(config, conteudo) {
        if (!conteudo.children.length) return 0;

        const dim = dimensoesPagina(config);
        const larguraUtil = dim.largura - config.margem * 20;      
        const alturaPagina = (dim.altura - 10) * PX_POR_MM;        

        const medidor = document.createElement("div");
        medidor.className = "paper";
        medidor.setAttribute("aria-hidden", "true");
        medidor.dataset.quebraCodigo = config.quebraCodigo ? "on" : "off";
        medidor.dataset.estilo = config.estilo;            
        medidor.style.cssText =
            `position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;` +
            `padding:0;min-height:0;transform:none;box-shadow:none;width:${larguraUtil}mm;`;

        const copia = conteudo.cloneNode(true);
        medidor.appendChild(copia);
        document.body.appendChild(medidor);

        try {
            const base = copia.getBoundingClientRect().top;
            let deslocamento = 0;
            let fim = 0;

            const unidades = [];
            Array.from(copia.children).forEach((bloco) => {
                if (bloco.tagName === "TABLE") {
                    bloco.querySelectorAll("tr").forEach((linha) => unidades.push({ el: linha, indivisivel: true }));
                } else {
                    unidades.push({ el: bloco, indivisivel: /^(PRE|BLOCKQUOTE|IMG|FIGURE)$/.test(bloco.tagName) });
                }
            });

            unidades.forEach(({ el, indivisivel }) => {
                const r = el.getBoundingClientRect();
                const altura = r.height;
                if (!altura) return;
                let topo = r.top - base + deslocamento;

                const restante = alturaPagina - (topo % alturaPagina);
                if (indivisivel && altura <= alturaPagina && altura > restante) {
                    deslocamento += restante;
                    topo += restante;
                } else if (el.tagName === "P" && altura > restante) {
                    const estilo = getComputedStyle(el);
                    const linha = parseFloat(estilo.lineHeight) || parseFloat(estilo.fontSize) * 1.4;
                    const linhas = Math.round(altura / linha);
                    const cabem = Math.floor(restante / linha);
                    if (linhas >= 4 && cabem < 2) {
                        deslocamento += restante;
                        topo += restante;
                    } else if (linhas >= 4 && linhas - cabem < 2) {
                        deslocamento += linha;
                        topo += linha;
                    }
                }
                fim = Math.max(fim, topo + altura);
            });

            return Math.max(1, Math.ceil((fim - 1) / alturaPagina));
        } finally {
            medidor.remove();
        }
    }

    function contarPalavras(texto) {
        const m = texto.trim().match(/\S+/g);
        return m ? m.length : 0;
    }

    Object.assign(ns, {
        TEXTO_EXEMPLO, PX_POR_MM,
        markdownParaHtml, destacarCodigo, destacarNumeracao,
        dimensoesPagina, aplicarConfiguracao, estimarPaginas, contarPalavras
    });
})(window.MDPDF);
