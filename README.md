# Vértice Agro — TecnologyX Agro

Inteligência de crédito rural em **React + TypeScript**, reconstruída a partir do layout
original da POC (sidebar, ticker de safras, hero, consultas recentes, dossiê do produtor)
com dado real de APIs públicas entrando junto dos dados demonstrativos.

![Home no layout original](docs/screenshot.png)

![Aba Clima & Safra com dado real e mapa de queimadas](docs/screenshot-clima-safra.png)

![Aba Propriedades com parcelas reais do SIGEF/INCRA e polígonos no mapa](docs/screenshot-sigef.png)

![Camadas GeoServer ligadas no mapa do dossiê](docs/screenshot-camadas.png)

## Experiência mobile

Até 820px o dashboard vira um app de bolso, sem mudar a identidade nem o desktop:
topo compacto com marca, tema e conta; ticker de safras em chips deslizáveis; navegação
inferior fixa com Início, Produtores e Propostas. Na home, a ordem é ação primeiro
(Nova Consulta), retomar trabalho (consultas recentes) e explorar dado real
(propriedades SIGEF). Produtores e propostas deixam de ser tabelas e viram cards com
rótulo e valor, KPIs em grade 2×2. No dossiê, as abas deslizam na horizontal e um
alternador **Dados | Mapa e camadas** evita a página infinita: o mapa ganha a tela,
com camadas GeoServer recolhidas atrás de um botão, zoom grande para o toque e
arrastar com um dedo. Alvos de toque de 44px para cima e campos a 16px para o
Safari não dar zoom sozinho.

![Home mobile com navegação inferior](docs/screenshot-mobile-home.png)
![Propriedades reais do SIGEF em cards no mobile](docs/screenshot-mobile-propriedades-reais.png)
![Produtores em cards no mobile](docs/screenshot-mobile-produtores.png)
![Dossiê mobile com alternador Dados e Mapa](docs/screenshot-mobile-dossie.png)
![Mapa mobile com parcelas SIGEF e raio de queimadas](docs/screenshot-mobile-mapa.png)
![Camadas GeoServer recolhíveis no mobile](docs/screenshot-mobile-camadas.png)

## O que é POC e o que é real

**POC demonstrativa** (marcada como POC na tela): produtores, contatos, propostas de
crédito, score, Agrocheck e a faixa de commodities do ticker — os mesmos dados mockados
do projeto original.

**Dado real**, direto do navegador, sem backend:

- **Propriedades disponíveis para consulta (home)** — parcelas certificadas reais do
  SIGEF/INCRA de São Desidério/BA, Sorriso/MT e Rio Verde/GO misturadas; clicar abre o
  dossiê já na aba Propriedades, com a parcela selecionada e o mapa voando até ela.
- **Dólar PTAX no ticker** — cotação oficial do Banco Central ao lado das commodities.
- **Aba Clima & Safra do dossiê** — para o município do produtor: clima agora, umidade
  do solo e evapotranspiração (Open-Meteo), com alerta de seca quando a umidade na raiz
  cai abaixo de 15% e alerta de geada (mínima de até 3°C) ou chuva forte (30 mm ou mais
  num dia) na previsão de 7 dias; chuva dos últimos 90 dias comparada com o mesmo período
  do ano anterior (NASA POWER); produção agrícola com série de 10 anos e seletor de
  cultura (IBGE PAM) e dólar PTAX.
- **Mapa do dossiê** — focos de queimada de hoje em raio ajustável de 25, 50, 100 ou
  200 km do município (INPE Queimadas) sobre Mapbox GL com estilos escuro, ruas e
  satélite, popup por foco, e seletor de camadas
  GeoServer WMS públicas testadas ao vivo: terras indígenas e unidades de conservação
  (INPE/PRODES), alertas de desmatamento DETER (INPE/TerraBrasilis), embargos
  ambientais (ICMBio/INDE) e hidrografia (INPE/PRODES), com legenda e fonte.
- **Aba Propriedades** — parcelas rurais certificadas reais do município do produtor
  (SIGEF/INCRA via WFS público): denominação, área, status e polígono desenhado no
  mapa, com as 30 maiores do município e busca pelo nome da denominação direto no WFS.
  O INCRA não publica nome/CPF do dono (LGPD),
  então a tela deixa claro que as parcelas não comprovam vínculo com o produtor da POC.

- **Exportar PDF do dossiê** — resumo imprimível com a parcela selecionada do SIGEF,
  clima, solo, alertas e chuva histórica reais, e o produtor/valores rotulados como POC.

Cada fonte carrega e falha sozinha, com mensagem honesta em vez de número inventado.

## Fontes e limites

| Fonte | Dado | Limite conhecido |
|---|---|---|
| Open-Meteo | Clima, previsão, solo, geocoding do município | Modelo meteorológico, não estação no local |
| NASA POWER | Chuva histórica diária | Alguns dias de atraso; grade de satélite/reanálise |
| IBGE (PAM) | Produção por município e cultura | Anual |
| INPE Queimadas | Focos de calor do dia (CSV) | Detecção por satélite; nuvem esconde foco |
| BCB PTAX | Dólar oficial | Só dias úteis; fim de semana mostra a última cotação |
| SIGEF/INCRA (WFS) | Parcelas certificadas: denominação, área, status, polígono | Sem dono (LGPD); só imóveis georreferenciados certificados, não todos os rurais |
| INPE/TerraBrasilis (WMS) | Terras indígenas, unidades de conservação, DETER, hidrografia | Camada raster por bioma; DETER cobre Amazônia e Cerrado |
| ICMBio/INDE (WMS) | Embargos ambientais federais | Só embargos do ICMBio, não estaduais/IBAMA |

Preço de commodity ao vivo (CEPEA) continua fora: não existe API oficial, só scraping —
por isso a faixa de commodities segue demonstrativa e rotulada como POC.

## Tecnologias

React 19, TypeScript, Vite, Tailwind CSS 4, Mapbox GL JS, gráficos em SVG próprio,
Vitest. O visual vem do CSS e dos assets originais da POC (`src/original.css` e
`public/assets`), portados para componentes React com as mesmas classes.

## Como rodar

```bash
npm install
cp .env.example .env   # preencha VITE_MAPBOX_TOKEN com o token público do Mapbox
npm run dev
```

Abre em http://localhost:5173 — tela de login da POC (qualquer credencial entra),
depois home, contatos, propostas e dossiê. As APIs são públicas e liberam CORS.

```bash
npm test        # testes dos parsers
npm run build   # typecheck + build estático em dist/
```

## Estrutura

```
src/
  data/        dados demonstrativos da POC (produtores, propostas, commodities)
  views/       Login, Home, Hub (contatos/propostas), Dossier
  components/  Shell (sidebar + ticker), DadosReais, MapaQueimadas, gráfico SVG
  services/    uma fonte por arquivo: http, openMeteo, nasaPower, ibge, inpe, ptax, sigef
  hooks/       useAsync (carregando / pronto / erro por módulo)
  original.css CSS original da POC
  mobile.css   experiência mobile até 820px (navegação inferior, cards, dossiê)
public/assets  logos, ícones e imagens originais
tests/         parsers: clima, histórico, IBGE, CSV do INPE, PTAX, SIGEF
```
