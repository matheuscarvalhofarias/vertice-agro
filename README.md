# TecnologyX Agro

POC estática de inteligência de crédito rural — originação, análise de risco, compliance socioambiental (ESG) e visualização geoespacial (CAR/talhões).

![TecnologyX Agro — tela de login](docs/screenshot.png)

## Demo

Acesse a aplicação publicada no GitHub Pages:

👉 https://matheuscarvalhofarias.github.io/vertice-agro/

## Stack

- **Frontend:** HTML5, CSS3 e JavaScript estático (sem bundler ou dependências de build)
- **Mapas:** Mapbox GL JS (`dist/assets/mapbox-gl.js` e `dist/assets/mapbox-gl.css`)
- **Servidor local:** Node.js nativo (`server.js`, sem dependências externas)
- **Deploy:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`), publicando a pasta `dist/` a cada push na `main`

## Estrutura de pastas

```text
vertice-agro/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Workflow de deploy da pasta dist/ no GitHub Pages
├── dist/                       # Aplicação estática servida no GitHub Pages
│   ├── index.html
│   ├── app.js
│   ├── style.css
│   ├── maps.js
│   ├── maps.css
│   ├── map-config.js
│   └── assets/                 # Ícones, imagens e Mapbox GL referenciados pela POC
├── docs/
│   └── casos-de-uso-e-fluxos.md
├── index.html                  # Redirecionamento da raiz para dist/
├── server.js                   # Servidor HTTP estático local (Node.js puro)
├── package.json
├── .gitignore
└── README.md
```

## Como rodar localmente

Não é necessário instalar dependências (`npm install`). Basta ter o Node.js instalado e iniciar o servidor estático:

```bash
node server.js
```

Ou via script npm:

```bash
npm start
```

A aplicação ficará disponível em `http://localhost:3000` (ou na próxima porta livre, caso a 3000 esteja ocupada).

Alternativamente, você pode servir a pasta `dist/` diretamente com qualquer servidor HTTP estático (ex.: `python -m http.server --directory dist 3000`).
