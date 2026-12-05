/* 
   ui.js — componentes de interface: toasts, bottom sheet, abas, zoom/pinça
   e carregamento de arquivos. Não conhece Markdown nem regras do PDF.
*/

(function (ns) {
    "use strict";

    const $ = (id) => document.getElementById(id);
    const mq = (consulta) => window.matchMedia(consulta);
    const ehDesktop = () => mq("(min-width: 960px)").matches;


    const ICONES_TOAST = { ok: "i-check", erro: "i-alert", info: "i-info" };

    function mostrarToast(mensagem, tipo = "ok", duracao = 2800) {
        const area = $("toasts");
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.dataset.tipo = tipo;
        toast.innerHTML = `<svg class="icon"><use href="#${ICONES_TOAST[tipo] || ICONES_TOAST.info}"/></svg><span></span>`;
        toast.querySelector("span").textContent = mensagem;

        while (area.children.length >= 2) area.firstElementChild.remove();
        area.appendChild(toast);

        setTimeout(() => {
            toast.dataset.saindo = "";
            setTimeout(() => toast.remove(), 220);
        }, duracao);
    }


    let ultimoGatilho = null;

    function abrirAjustes(gatilho) {
        if (ehDesktop()) return;
        ultimoGatilho = gatilho || document.activeElement;
        $("app").dataset.sheet = "open";
        const aba = document.querySelector('.tabs [aria-selected="true"]');
        if (aba) aba.focus({ preventScroll: true });
    }

    function fecharAjustes() {
        if ($("app").dataset.sheet !== "open") return;
        $("app").dataset.sheet = "closed";
        if (ultimoGatilho && ultimoGatilho.focus) ultimoGatilho.focus({ preventScroll: true });
    }

    function iniciarGestoSheet() {
        const sheet = $("sheet");
        let inicioY = null;
        let delta = 0;

        const mover = (e) => {
            if (inicioY === null) return;
            delta = Math.max(0, e.clientY - inicioY);
            sheet.style.transform = `translateY(${delta}px)`;
        };
        const soltar = () => {
            if (inicioY === null) return;
            window.removeEventListener("pointermove", mover);
            window.removeEventListener("pointerup", soltar);
            window.removeEventListener("pointercancel", soltar);
            sheet.style.transition = "";
            sheet.style.transform = "";
            if (delta > 90) fecharAjustes();
            inicioY = null;
            delta = 0;
        };

        const faixa = sheet.querySelector(".sheet-grip").parentElement;
        const iniciar = (e) => {
            if (ehDesktop() || e.target.closest("button")) return;
            const topo = sheet.getBoundingClientRect().top;
            if (e.clientY - topo > 56) return;
            inicioY = e.clientY;
            sheet.style.transition = "none";
            window.addEventListener("pointermove", mover);
            window.addEventListener("pointerup", soltar);
            window.addEventListener("pointercancel", soltar);
        };
        faixa.addEventListener("pointerdown", iniciar);
    }


    const DURACAO_SAIDA = 110;      
    const DURACAO_ALTURA = 300;     
    let temporizadoresAba = [];

    const reduzirMovimento = () => mq("(prefers-reduced-motion: reduce)").matches;
    const abasDoPainel = () => [...document.querySelectorAll(".tabs [data-tab]")];

    function moverMarcador(semAnimacao) {
        const marcador = document.querySelector(".tab-indicator");
        const ativa = document.querySelector('.tabs [aria-selected="true"]');
        if (!marcador || !ativa || !ativa.offsetWidth) return;
        if (semAnimacao) marcador.dataset.semAnim = "";
        marcador.style.width = `${ativa.offsetWidth}px`;
        marcador.style.height = `${ativa.offsetHeight}px`;
        marcador.style.transform = `translate(${ativa.offsetLeft}px, ${ativa.offsetTop}px)`;
        if (semAnimacao) {
            void marcador.offsetWidth;           
            delete marcador.dataset.semAnim;
        }
        ativa.scrollIntoView({ inline: "nearest", block: "nearest", behavior: semAnimacao ? "auto" : "smooth" });
    }

    function limparTrocaAba() {
        temporizadoresAba.forEach(clearTimeout);
        temporizadoresAba = [];
        const corpo = $("sheet").querySelector(".sheet-body");
        corpo.style.height = "";
        corpo.style.overflow = "";
        corpo.style.transition = "";
        document.querySelectorAll(".tab-panel").forEach((p) => {
            p.removeAttribute("data-saindo");
            p.removeAttribute("data-entrando");
        });
    }

    function selecionarAba(nome, animar = true) {
        const abas = abasDoPainel();
        const anterior = abas.findIndex((b) => b.getAttribute("aria-selected") === "true");
        const novo = abas.findIndex((b) => b.dataset.tab === nome);
        if (novo < 0) return;

        limparTrocaAba();
        abas.forEach((b, i) => {
            b.setAttribute("aria-selected", String(i === novo));
            b.tabIndex = i === novo ? 0 : -1;
        });
        moverMarcador(!animar || anterior < 0);

        const painelNovo = document.querySelector(`.tab-panel[data-panel="${nome}"]`);
        const paineis = [...document.querySelectorAll(".tab-panel")];
        const painelAtual = paineis.find((p) => p.dataset.active === "true");
        const corpo = $("sheet").querySelector(".sheet-body");

        const trocarAgora = () => {
            paineis.forEach((p) => { p.dataset.active = String(p === painelNovo); });
            corpo.scrollTop = 0;
        };

        if (!animar || ehDesktop() || reduzirMovimento() || !painelAtual || painelAtual === painelNovo) {
            trocarAgora();
            return;
        }

        corpo.style.setProperty("--dir", novo > anterior ? "1" : "-1");
        const alturaAntes = corpo.offsetHeight;
        painelAtual.dataset.saindo = "";

        temporizadoresAba.push(setTimeout(() => {
            painelAtual.removeAttribute("data-saindo");
            trocarAgora();
            painelNovo.dataset.entrando = "";

            const alturaDepois = corpo.offsetHeight;
            if (Math.abs(alturaDepois - alturaAntes) > 2) {
                corpo.style.overflow = "hidden";
                corpo.style.height = `${alturaAntes}px`;
                void corpo.offsetHeight;
                corpo.style.transition = `height ${DURACAO_ALTURA}ms cubic-bezier(.2, .8, .2, 1)`;
                corpo.style.height = `${alturaDepois}px`;
            }
            temporizadoresAba.push(setTimeout(limparTrocaAba, DURACAO_ALTURA + 20));
        }, DURACAO_SAIDA));
    }

    function iniciarAbas() {
        const lista = document.querySelector(".tabs");
        lista.addEventListener("click", (e) => {
            const b = e.target.closest("[data-tab]");
            if (b) selecionarAba(b.dataset.tab);
        });
        lista.addEventListener("keydown", (e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const abas = abasDoPainel();
            const i = abas.findIndex((b) => b.getAttribute("aria-selected") === "true");
            const prox = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length];
            selecionarAba(prox.dataset.tab);
            prox.focus();
        });

        const realinhar = () => moverMarcador(true);
        if (typeof ResizeObserver !== "undefined") new ResizeObserver(realinhar).observe(lista);
        else window.addEventListener("resize", realinhar);
        requestAnimationFrame(realinhar);
    }


    function definirVisao(visao) {
        if (visao === "split" && !ehDesktop()) visao = "preview";
        $("app").dataset.view = visao;
        document.querySelectorAll(".view-switch [data-view]").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.view === visao));
        });
    }


    function larguraDisponivel() {
        const c = $("previewContainer");
        const estilo = getComputedStyle(c);
        return c.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
    }

    function zoomParaAjustar() {
        const paper = $("paper");
        const larguraFolha = paper.offsetWidth || 1;
        return ns.limitar(larguraDisponivel() / larguraFolha, ns.ZOOM_MIN / 100, 1);
    }

    function zoomEfetivo(config) {
        return config.zoomAjustar ? zoomParaAjustar() : config.zoom / 100;
    }

    function aplicarZoom(config) {
        const paper = $("paper");
        const palco = $("paperStage");
        const z = zoomEfetivo(config);

        document.documentElement.style.setProperty("--zoom", String(z));
        palco.style.width = `${paper.offsetWidth * z}px`;
        palco.style.height = `${paper.offsetHeight * z}px`;

        $("valorZoom").textContent = `${Math.round(z * 100)}%`;
        $("ajustarZoom").setAttribute("aria-pressed", String(config.zoomAjustar));
        return z;
    }

    function iniciarZoom(obterConfig, aoMudar) {
        const container = $("previewContainer");
        const paper = $("paper");

        const definir = (porcento, ancora) => {
            const config = obterConfig();
            const antes = zoomEfetivo(config);
            config.zoom = ns.limitar(Math.round(porcento), ns.ZOOM_MIN, ns.ZOOM_MAX);
            config.zoomAjustar = false;
            const palco = $("paperStage");
            const rAntes = palco.getBoundingClientRect();
            const px = ancora ? (ancora.x - rAntes.left) / antes : 0;
            const py = ancora ? (ancora.y - rAntes.top) / antes : 0;
            const depois = aplicarZoom(config);

            if (ancora) {
                const rDepois = palco.getBoundingClientRect();
                container.scrollLeft += rDepois.left + px * depois - ancora.x;
                container.scrollTop += rDepois.top + py * depois - ancora.y;
            }
            aoMudar();
        };

        const passo = (dir) => {
            const atual = Math.round((zoomEfetivo(obterConfig()) * 100) / 10) * 10;
            definir(atual + dir * 10);
        };

        $("menosZoom").addEventListener("click", () => passo(-1));
        $("maisZoom").addEventListener("click", () => passo(1));
        $("ajustarZoom").addEventListener("click", () => {
            const config = obterConfig();
            config.zoomAjustar = !config.zoomAjustar;
            if (!config.zoomAjustar) config.zoom = Math.round(zoomParaAjustar() * 100);
            aplicarZoom(config);
            aoMudar();
        });

        let pinca = null;
        const distancia = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

        container.addEventListener("touchstart", (e) => {
            if (e.touches.length === 2) {
                pinca = { d0: distancia(e.touches), z0: zoomEfetivo(obterConfig()) * 100 };
            }
        }, { passive: true });

        container.addEventListener("touchmove", (e) => {
            if (!pinca || e.touches.length !== 2) return;
            e.preventDefault();
            const t = e.touches;
            definir(pinca.z0 * (distancia(t) / pinca.d0), {
                x: (t[0].clientX + t[1].clientX) / 2,
                y: (t[0].clientY + t[1].clientY) / 2
            });
        }, { passive: false });

        const fimPinca = (e) => { if (e.touches.length < 2) pinca = null; };
        container.addEventListener("touchend", fimPinca, { passive: true });
        container.addEventListener("touchcancel", fimPinca, { passive: true });

        container.addEventListener("wheel", (e) => {
            if (!e.ctrlKey) return;
            e.preventDefault();
            const atual = zoomEfetivo(obterConfig()) * 100;
            definir(atual * (e.deltaY < 0 ? 1.1 : 1 / 1.1), { x: e.clientX, y: e.clientY });
        }, { passive: false });

        const reajustar = () => { aplicarZoom(obterConfig()); };
        if (typeof ResizeObserver !== "undefined") {
            new ResizeObserver(reajustar).observe(paper);
            new ResizeObserver(reajustar).observe(container);
        } else {
            window.addEventListener("resize", reajustar);
        }
    }


    function lerArquivoTexto(arquivo) {
        return new Promise((resolve, reject) => {
            const leitor = new FileReader();
            leitor.onload = () => resolve(String(leitor.result));
            leitor.onerror = () => reject(leitor.error);
            leitor.readAsText(arquivo, "UTF-8");
        });
    }

    function iniciarArrastarESoltar(aoReceber) {
        const app = $("app");
        let contador = 0;
        const temArquivo = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files");

        window.addEventListener("dragenter", (e) => {
            if (!temArquivo(e)) return;
            contador++;
            app.dataset.dragging = "true";
        });
        window.addEventListener("dragleave", (e) => {
            if (!temArquivo(e)) return;
            contador = Math.max(0, contador - 1);
            if (!contador) app.dataset.dragging = "false";
        });
        window.addEventListener("dragover", (e) => {
            if (temArquivo(e)) e.preventDefault();
        });
        window.addEventListener("drop", (e) => {
            if (!temArquivo(e)) return;
            e.preventDefault();
            contador = 0;
            app.dataset.dragging = "false";
            const arquivo = e.dataTransfer.files[0];
            if (arquivo) aoReceber(arquivo);
        });
    }


    const LARGURA_MINIATURA = 320;   
    const HTML_MINIATURA =
        "<h1>Título</h1>" +
        "<p>Texto com <strong>destaque</strong>, <a>link</a> e <code>código</code>.</p>" +
        "<h2>1. Seção</h2>" +
        "<blockquote><p>Uma citação curta.</p></blockquote>" +
        "<table><thead><tr><th>Item</th><th>Valor</th></tr></thead>" +
        "<tbody><tr><td>Alfa</td><td>10</td></tr><tr><td>Beta</td><td>20</td></tr></tbody></table>";

    function construirModelos(aoEscolher) {
        const grade = $("modelos");
        grade.innerHTML = ns.ESTILOS.map((e) => `
            <button type="button" class="modelo-card" data-estilo="${e.id}" aria-pressed="false">
                <span class="modelo-thumb" aria-hidden="true">
                    <div class="paper thumb-paper" data-estilo="${e.id}">
                        <div class="md">${HTML_MINIATURA}</div>
                    </div>
                </span>
                <span class="modelo-nome">${e.nome}</span>
                <span class="modelo-desc">${e.desc}</span>
            </button>`).join("");

        ns.destacarNumeracao(grade);

        grade.addEventListener("click", (ev) => {
            const card = ev.target.closest("[data-estilo]");
            if (card) aoEscolher(card.dataset.estilo);
        });

        const ajustar = () => {
            const thumb = grade.querySelector(".modelo-thumb");
            if (thumb && thumb.clientWidth) {
                grade.style.setProperty("--esc", String(thumb.clientWidth / LARGURA_MINIATURA));
            }
        };
        if (typeof ResizeObserver !== "undefined") new ResizeObserver(ajustar).observe(grade);
        else window.addEventListener("resize", ajustar);
        ajustar();
    }


    function sincronizarControles(config) {
        $("fonte").value = config.fonte;
        $("formatoPagina").value = config.formatoPagina;
        $("orientacao").value = config.orientacao;
        $("guiasPagina").checked = config.guias;
        $("quebraCodigo").checked = config.quebraCodigo;

        Object.values(ns.PASSOS).forEach((p) => {
            const valor = config[p.chave];
            $(p.saida).textContent = p.formatar(valor);
        });
        document.querySelectorAll("[data-passo]").forEach((b) => {
            const p = ns.PASSOS[b.dataset.passo];
            const valor = config[p.chave];
            const dir = Number(b.dataset.dir);
            b.disabled = dir < 0 ? valor <= p.min : valor >= p.max;
        });

        document.querySelectorAll(".modelo-card").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.estilo === config.estilo));
        });
        document.querySelectorAll(".swatch").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.cor === config.corPreset));
        });
        document.querySelectorAll("#temaCodigo [data-tema]").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.tema === config.temaCodigo));
        });
    }

    Object.assign(ns, {
        ehDesktop, mostrarToast,
        abrirAjustes, fecharAjustes, iniciarGestoSheet,
        selecionarAba, iniciarAbas, definirVisao,
        aplicarZoom, iniciarZoom,
        lerArquivoTexto, iniciarArrastarESoltar,
        construirModelos, sincronizarControles
    });
})(window.MDPDF);
