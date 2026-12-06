# MarkdownPDF

Aplicação web estática para escrever, visualizar e converter documentos **Markdown** em **PDF** estilizado diretamente no navegador, sem necessidade de backend ou etapa de build.

🔗 **Acesse online:** [Markdown PDF](https://juanvic7.github.io/markdown-pdf/)

---

## Funcionalidades

- **Editor e pré-visualização em tempo real:** escreva diretamente no editor, abra arquivos locais (`.md`, `.markdown`, `.mdown`, `.txt`) ou arraste e solte na tela. No desktop, conta com modo dividido (*split view*).
- **Modelos de estilo:** 4 layouts prontos para o documento:
  - **Clássico:** barras laterais e tabelas coloridas.
  - **Editorial:** estilo revista com letra capitular e citações destacadas.
  - **Moderno:** banner no título e seções em pílulas.
  - **Relatório:** visual corporativo com numeração destacada nas seções.
- **Personalização visual:** 6 paletas de cores, escolha de fontes (`Inter`, `Lora`, `Georgia`, `Arial`, `Verdana`, `System UI`), tamanho do texto e espaçamento entre linhas.
- **Configuração de página:** suporte aos formatos `A4`, `A5` e `Letter`, orientação retrato ou paisagem, margens ajustáveis e guias visuais de quebra de página.
- **Blocos de código:** destaque de sintaxe com temas claro e escuro, ajuste de tamanho e quebra automática de linhas longas para evitar cortes no PDF.
- **Estimativa de páginas e zoom:** cálculo aproximado de páginas em tempo real e controle de zoom (incluindo gesto de pinça no mobile e `Ctrl + Scroll` no desktop).
- **Persistência local:** salva automaticamente o documento e as preferências no `localStorage` do navegador.

---

## Tecnologias utilizadas

- **HTML5, CSS3 e JavaScript (Vanilla)** — arquitetura modular sem dependências de build.
- **[Marked](https://marked.js.org/)** — conversão de Markdown para HTML (com suporte a GFM).
- **[DOMPurify](https://github.com/cure53/DOMPurify)** — sanitização do HTML gerado.
- **[highlight.js](https://highlightjs.org/)** — coloração de sintaxe para blocos de código.
- **Google Fonts** — tipografias `Inter`, `Lora` e `JetBrains Mono`.

---

## Estrutura do projeto

```text
.
├── index.html          # Estrutura principal e carregamento de dependências
├── css/
│   ├── document.css    # Estilos da folha de documento e regras @media print
│   ├── estilos.css     # Variações visuais dos modelos (Editorial, Moderno, Relatório)
│   └── ui.css          # Interface do aplicativo (mobile-first e desktop)
└── js/
    ├── config.js       # Padrões, paletas, fontes e persistência no localStorage
    ├── render.js       # Conversão Markdown → HTML, @page dinâmico e estimativa de páginas
    ├── ui.js           # Toasts, abas, bottom sheet, zoom e leitura de arquivos
    └── app.js          # Estado da aplicação e integração entre interface e PDF
```

---

## Como usar

1. Acesse a aplicação pelo link do GitHub Pages.
2. Escreva seu texto no editor, abra um arquivo `.md` ou arraste-o para a tela.
3. Ajuste o modelo, cores, fonte e configurações de página no painel de **Ajustes**.
4. Clique em **Gerar PDF** e selecione **Salvar como PDF** na janela de impressão do navegador.

---

Desenvolvido por [@juanVic7](https://github.com/juanVic7).