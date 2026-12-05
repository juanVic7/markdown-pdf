/* 
   config.js — valores padrão, paletas, fontes e persistência das configurações.
   Mantém a mesma chave e o mesmo formato do localStorage da versão anterior,
   então configurações já salvas continuam valendo.
 */

window.MDPDF = window.MDPDF || {};

(function (ns) {
    "use strict";

    const CHAVE_CONFIG = "markdownPDFConfig";
    const CHAVE_DOCUMENTO = "markdownPDFDocumento";

    const PADRAO = Object.freeze({
        fonte: "Inter",
        tamanhoFonte: 15,
        linha: 1.4,
        formatoPagina: "A4",
        orientacao: "portrait",
        margem: 0.7,
        tamanhoCodigo: 8.8,
        temaCodigo: "dark",
        zoom: 100,
        corPreset: "azul",
        estilo: "classico",
        zoomAjustar: true,
        guias: false,
        quebraCodigo: true
    });

    const PALETAS = {
        azul: {
            titulo: "#1e3a8a", subtitulo: "#2563eb", destaque: "#2563eb",
            suave: "#dbeafe", bloco: "#eff6ff", tabela: "#2563eb",
            tabelaAlternada: "#f8fafc", texto: "#222222", fundo: "#ffffff"
        },
        vermelho: {
            titulo: "#991b1b", subtitulo: "#dc2626", destaque: "#dc2626",
            suave: "#fee2e2", bloco: "#fef2f2", tabela: "#dc2626",
            tabelaAlternada: "#fff7f7", texto: "#222222", fundo: "#ffffff"
        },
        verde: {
            titulo: "#166534", subtitulo: "#16a34a", destaque: "#16a34a",
            suave: "#dcfce7", bloco: "#f0fdf4", tabela: "#16a34a",
            tabelaAlternada: "#f7fdf8", texto: "#222222", fundo: "#ffffff"
        },
        amarelo: {
            titulo: "#854d0e", subtitulo: "#ca8a04", destaque: "#ca8a04",
            suave: "#fef3c7", bloco: "#fffbeb", tabela: "#ca8a04",
            tabelaAlternada: "#fffdf5", texto: "#292929", fundo: "#ffffff"
        },
        roxo: {
            titulo: "#581c87", subtitulo: "#9333ea", destaque: "#9333ea",
            suave: "#f3e8ff", bloco: "#faf5ff", tabela: "#9333ea",
            tabelaAlternada: "#fcf9ff", texto: "#222222", fundo: "#ffffff"
        },
        preto: {
            titulo: "#111827", subtitulo: "#374151", destaque: "#374151",
            suave: "#e5e7eb", bloco: "#f3f4f6", tabela: "#374151",
            tabelaAlternada: "#f9fafb", texto: "#333333", fundo: "#ffffff"
        }
    };

    const ESTILOS = [
        { id: "classico",    nome: "Clássico",    desc: "Barras laterais e tabelas coloridas" },
        { id: "editorial",   nome: "Editorial",   desc: "Estilo revista, com letra capitular" },
        { id: "moderno",     nome: "Moderno",     desc: "Banner no título e seções em pílulas" },
        { id: "relatorio",   nome: "Relatório",   desc: "Números de seção em banner, visual corporativo" }
    ];

    const FONTES = {
        "Inter": "\"Inter\", Arial, sans-serif",
        "Arial": "Arial, Helvetica, sans-serif",
        "Georgia": "Georgia, \"Times New Roman\", serif",
        "Lora": "\"Lora\", Georgia, serif",
        "Verdana": "Verdana, Geneva, sans-serif",
        "system-ui": "system-ui, -apple-system, \"Segoe UI\", Roboto, Arial, sans-serif"
    };

    const PAGINAS = {
        A4: { largura: 210, altura: 297 },
        A5: { largura: 148, altura: 210 },
        Letter: { largura: 216, altura: 279 }
    };

    const PASSOS = {
        fonte:  { chave: "tamanhoFonte",  min: 10,  max: 24, passo: 1,   saida: "valorFonte",  formatar: (v) => `${v}px` },
        linha:  { chave: "linha",         min: 1,   max: 2,  passo: 0.1, saida: "valorLinha",  formatar: (v) => v.toFixed(1) },
        margem: { chave: "margem",        min: 0.3, max: 2,  passo: 0.1, saida: "valorMargem", formatar: (v) => `${v.toFixed(1)}cm` },
        codigo: { chave: "tamanhoCodigo", min: 7,   max: 16, passo: 0.5, saida: "valorCodigo", formatar: (v) => `${v.toFixed(1)}px` }
    };

    const ZOOM_MIN = 25;
    const ZOOM_MAX = 200;

    function limitar(valor, minimo, maximo) {
        return Math.min(maximo, Math.max(minimo, valor));
    }

    function arredondar(valor, casas = 1) {
        const f = 10 ** casas;
        return Math.round(valor * f) / f;
    }

    function normalizar(bruto) {
        const c = { ...PADRAO, ...(bruto && typeof bruto === "object" ? bruto : {}) };
        const num = (v, padrao) => (Number.isFinite(Number(v)) ? Number(v) : padrao);

        c.fonte = FONTES[c.fonte] ? c.fonte : PADRAO.fonte;
        c.formatoPagina = PAGINAS[c.formatoPagina] ? c.formatoPagina : PADRAO.formatoPagina;
        c.orientacao = c.orientacao === "landscape" ? "landscape" : "portrait";
        c.temaCodigo = c.temaCodigo === "light" ? "light" : "dark";
        c.corPreset = PALETAS[c.corPreset] ? c.corPreset : PADRAO.corPreset;
        c.estilo = ESTILOS.some((e) => e.id === c.estilo) ? c.estilo : PADRAO.estilo;

        Object.values(PASSOS).forEach((p) => {
            c[p.chave] = arredondar(limitar(num(c[p.chave], PADRAO[p.chave]), p.min, p.max), 1);
        });

        c.zoom = limitar(Math.round(num(c.zoom, PADRAO.zoom)), ZOOM_MIN, ZOOM_MAX);
        c.zoomAjustar = Boolean(c.zoomAjustar);
        c.guias = Boolean(c.guias);
        c.quebraCodigo = Boolean(c.quebraCodigo);
        return c;
    }

    function lerConfiguracao() {
        try {
            const salvo = localStorage.getItem(CHAVE_CONFIG);
            if (!salvo) return normalizar(null);
            const bruto = JSON.parse(salvo);
            if (bruto && !("zoomAjustar" in bruto)) bruto.zoomAjustar = false;
            return normalizar(bruto);
        } catch {
            return normalizar(null);
        }
    }

    function gravarConfiguracao(config) {
        localStorage.setItem(CHAVE_CONFIG, JSON.stringify(config));
    }

    function apagarConfiguracao() {
        localStorage.removeItem(CHAVE_CONFIG);
    }

    function lerDocumento() {
        try {
            const bruto = JSON.parse(localStorage.getItem(CHAVE_DOCUMENTO) || "null");
            if (bruto && typeof bruto.texto === "string") return bruto;
        } catch { /* ignora */ }
        return null;
    }

    function gravarDocumento(doc) {
        try {
            if (!doc || !doc.texto) {
                localStorage.removeItem(CHAVE_DOCUMENTO);
            } else if (doc.texto.length < 1500000) {
                localStorage.setItem(CHAVE_DOCUMENTO, JSON.stringify(doc));
            }
        } catch { /* armazenamento cheio ou bloqueado: segue sem persistir */ }
    }

    Object.assign(ns, {
        PADRAO, PALETAS, ESTILOS, FONTES, PAGINAS, PASSOS, ZOOM_MIN, ZOOM_MAX,
        limitar, arredondar, normalizar,
        lerConfiguracao, gravarConfiguracao, apagarConfiguracao,
        lerDocumento, gravarDocumento
    });
})(window.MDPDF);
