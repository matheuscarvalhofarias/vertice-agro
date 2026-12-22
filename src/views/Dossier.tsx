import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { DadosReais } from '../components/DadosReais'
import { IconeBusca } from '../components/Icones'
import { BarraAnimada, NumeroAnimado } from '../components/NumeroAnimado'
import { ResumoDossie } from '../components/ResumoDossie'
import { Tooltip } from '../components/Tooltip'
import { simularAgrocheck } from '../services/agrocheck'
import { HistoricoQueimadas } from '../components/HistoricoQueimadas'
import { buscarListaSuja, consultarListaSuja } from '../services/dadosPublicos'
import { money, num, type Produtor, type Proposta } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { buscarLugares } from '../services/openMeteo'
import { buscarPropriedadesSigef, buscarPropriedadesSigefPorNome } from '../services/sigef'
import type { MapaRelatorio } from '../components/MapaQueimadas'

const ModuloQueimadas = lazy(() =>
  import('../components/MapaQueimadas').then((modulo) => ({ default: modulo.ModuloQueimadas })),
)

const abas = [
  { id: 'overview', label: 'Visão Geral' },
  { id: 'clima', label: 'Clima & Safra' },
  { id: 'contact', label: 'Dados Cadastrais' },
  { id: 'check', label: 'Agrocheck' },
  { id: 'farms', label: 'Propriedades' },
  { id: 'files', label: 'Arquivos' },
  { id: 'financial', label: 'Análise de Crédito' },
  { id: 'history', label: 'Histórico' },
] as const

type Aba = (typeof abas)[number]['id']

interface Props {
  person: Produtor
  propostas: Proposta[]
  farmInicial: number
  abaInicial?: Aba
  parcelaInicial?: string | null
  voltar: () => void
  novaConsulta: () => void
  novaProposta: () => void
  analisarProposta: (proposta: Proposta) => void
}

export function Dossier({ person, propostas, farmInicial, abaInicial, parcelaInicial, voltar, novaConsulta, novaProposta, analisarProposta }: Props) {
  const [aba, setAba] = useState<Aba>(abaInicial ?? 'overview')
  const [modoMobile, setModoMobile] = useState<'dados' | 'mapa'>(parcelaInicial ? 'mapa' : 'dados')
  const [selecionada, setSelecionada] = useState<string | null>(parcelaInicial ?? null)
  const sigef = useAsync(
    () => buscarPropriedadesSigef({ nome: person.city, uf: person.state }),
    [person.city, person.state],
  )
  const [termoBusca, setTermoBusca] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')
  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      setBuscaAplicada(termoBusca.trim().length >= 2 ? termoBusca.trim() : '')
    }, 600)
    return () => window.clearTimeout(temporizador)
  }, [termoBusca])
  const buscaSigef = useAsync(
    () =>
      buscaAplicada
        ? buscarPropriedadesSigefPorNome({ nome: person.city, uf: person.state }, buscaAplicada)
        : Promise.resolve(null),
    [buscaAplicada, person.city, person.state],
  )
  const parcelas = sigef.status === 'pronto' ? sigef.dados.parcelas : []
  const parcelasBusca =
    buscaAplicada && buscaSigef.status === 'pronto' ? buscaSigef.dados?.parcelas ?? [] : []
  const buscando = buscaAplicada.length > 0
  const parcelasExibidas = buscando && buscaSigef.status === 'pronto' ? parcelasBusca : parcelas
  const parcelasMapa = [
    ...parcelas,
    ...parcelasBusca.filter((parcela) => !parcelas.some((item) => item.codigo === parcela.codigo)),
  ]
  const destacada = selecionada ?? parcelas[farmInicial]?.codigo ?? null
  const parcelaDestacada = parcelasMapa.find((parcela) => parcela.codigo === destacada) ?? null
  const capturarMapaRef = useRef<(() => Promise<MapaRelatorio | null>) | null>(null)
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [mapaRelatorio, setMapaRelatorio] = useState<MapaRelatorio | null>(null)
  const registrarCapturaMapa = useCallback(
    (capturar: (() => Promise<MapaRelatorio | null>) | null) => {
      capturarMapaRef.current = capturar
    },
    [],
  )
  async function exportarPdf() {
    setGerandoPdf(true)
    try {
      setMapaRelatorio((await capturarMapaRef.current?.()) ?? null)
    } finally {
      setGerandoPdf(false)
    }
    window.setTimeout(() => window.print(), 250)
  }
  const [ano, setAno] = useState('2026')
  const [monitorando, setMonitorando] = useState(false)
  const listaSuja = useAsync(buscarListaSuja, [])
  const isGoodScore = person.score >= 75
  const lugar = useAsync(async () => {
    const lugares = await buscarLugares(person.city)
    const encontrado = lugares.find((item) => item.uf === person.state) ?? lugares[0]
    if (!encontrado) throw new Error(`Município ${person.city} não encontrado`)
    return encontrado
  }, [person.city, person.state])
  const propostasDoProdutor = propostas.filter((p) => p.person === person.id)

  useEffect(() => {
    if (!window.matchMedia('(max-width: 820px)').matches) return
    const quadro = requestAnimationFrame(() => {
      if (modoMobile === 'mapa') {
        document.querySelector('.detail-map')?.scrollIntoView({ block: 'start' })
      } else {
        document.querySelector('#app-content')?.scrollTo({ top: 0 })
      }
    })
    return () => cancelAnimationFrame(quadro)
  }, [aba, modoMobile])

  function trocarAba(novaAba: Aba) {
    setAba(novaAba)
    setModoMobile('dados')
  }

  function selecionarParcela(codigo: string) {
    setSelecionada(codigo)
    if (window.matchMedia('(max-width: 820px)').matches) setModoMobile('mapa')
  }

  return (
    <div className="dossier-shell">
      <header className="dossier-top-bar">
        <div className="dossier-header-left">
          <button className="btn-dossier-back" onClick={voltar} title="Voltar à tela anterior">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Voltar</span>
          </button>
          <span className="dossier-header-sep" />
          <div className="dossier-producer-info">
            <h1 className="dossier-producer-name">{person.name}</h1>
            <Tooltip
              classe={`badge ${isGoodScore ? 'green' : 'red'}`}
              texto={`Score de risco de crédito do produtor: ${person.score} de 100. Abaixo de 75 entra em atenção e pede análise mais cuidadosa antes de aprovar. Compõe propriedade, produtividade, bancário, legal e patrimonial. Valor demonstrativo da POC.`}
            >
              {isGoodScore ? 'Baixo risco' : 'Risco em atenção'} · score {person.score}/100
            </Tooltip>
            <span className="dossier-meta-tag">{person.doc}</span>
            <span className="dossier-meta-tag">
              📍 {person.city} / {person.state}
            </span>
            <Tooltip classe="dossier-meta-tag" texto="Prova de conceito: produtor, score e valores financeiros são demonstrativos. Parcelas SIGEF, clima, queimadas e camadas do mapa são dados reais.">POC</Tooltip>
          </div>
        </div>
        <div className="dossier-header-right">
          <button className="btn-dossier-search-highlight" onClick={novaConsulta} title="Iniciar nova consulta de produtor ou imóvel">
            <IconeBusca />
            <span>Nova Consulta</span>
          </button>
          <button className="btn-action-secondary" onClick={novaProposta} title="Criar nova proposta de crédito">
            <span>+ Nova Proposta</span>
          </button>
          <button className="btn-action-secondary btn-imprimir" onClick={exportarPdf} disabled={gerandoPdf} title="Exportar o dossiê em PDF pela janela de impressão">
            <span>{gerandoPdf ? 'Gerando…' : 'Exportar PDF'}</span>
          </button>
        </div>
      </header>
      <nav className="dossier-tabs-bar" role="tablist">
        {abas.map((item) => (
          <button
            key={item.id}
            className={`dossier-tab-btn ${aba === item.id ? 'active' : ''}`}
            onClick={() => trocarAba(item.id)}
            role="tab"
            aria-selected={aba === item.id}
          >
            <span>
              {item.label}
              {'count' in item && item.count ? ` (${person.farms})` : ''}
            </span>
          </button>
        ))}
      </nav>
      <div className="dossier-mobile-switch" role="group" aria-label="Alternar entre dados e mapa">
        <button
          className={modoMobile === 'dados' ? 'active' : ''}
          onClick={() => setModoMobile('dados')}
          aria-pressed={modoMobile === 'dados'}
        >
          Dados
        </button>
        <button
          className={modoMobile === 'mapa' ? 'active' : ''}
          onClick={() => setModoMobile('mapa')}
          aria-pressed={modoMobile === 'mapa'}
        >
          Mapa e camadas
        </button>
      </div>
      <div className={`dossier-workspace modo-${modoMobile}`}>
        <section className="dossier-panel">
          {aba === 'overview' && (
            <div>
              <div className="identity">
                <div className="identity-heading">
                  <h1>RESUMO DO PRODUTOR</h1>
                  <button className="text-link" onClick={() => trocarAba('clima')} title="Ver dados reais do município">
                    Clima & Safra →
                  </button>
                </div>
                <p>
                  <b>Cultura Principal:</b> {person.crop}
                </p>
                <p>
                  <b>Telefone:</b> (00) 00000-000{person.id.slice(-1)}
                </p>
                <p>
                  <b>Email:</b> contato{person.id.slice(-1)}@verticeagro.com.br
                </p>
                <p>
                  <b>Área total (POC):</b> {num(person.area)} ha ({person.farms} propriedades demonstrativas)
                </p>
              </div>
              <h2 className="section-title">Score de Risco</h2>
              <div className="scores">
                {(
                  [
                    ['Propriedade', 77],
                    ['Produtividade', 86],
                    ['Bancário', 71],
                    ['Legal', person.score < 75 ? 42 : 84],
                    ['Patrimonial', 71],
                  ] as Array<[string, number]>
                ).map(([titulo, valor]) => (
                  <div key={titulo}>
                    <div className="score-label">
                      <span>{titulo}</span>
                      <strong style={{ color: valor < 50 ? 'var(--red)' : valor > 85 ? 'var(--wine)' : 'var(--green)' }}>
                        <NumeroAnimado valor={valor} />% ({valor > 85 ? 'Excelente' : valor < 50 ? 'Atenção' : 'Bom'})
                      </strong>
                    </div>
                    <div className="track">
                      <BarraAnimada
                        valor={valor}
                        cor={valor < 50 ? 'var(--red)' : valor > 85 ? 'var(--wine)' : 'var(--green)'}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="deforest-head">
                <h2>Desmatamento</h2>
                <select aria-label="Ano da análise ambiental" value={ano} onChange={(evento) => setAno(evento.target.value)}>
                  <option>2026</option>
                  <option>2025</option>
                </select>
              </div>
              <div className="environment-stats">
                <div>
                  <img src="assets/dossier-5dba2.svg" alt="" />
                  <strong>{ano === '2026' ? '0,00 ha' : '1,20 ha'}</strong>
                  <Tooltip texto="Área com supressão de vegetação identificada no período selecionado. Valor demonstrativo da POC."><span>Área desmatada</span></Tooltip>
                </div>
                <div>
                  <img src="assets/dossier-afab8.png" alt="" />
                  <strong>{ano === '2026' ? 'Nenhum' : '2025'}</strong>
                  <Tooltip texto="Ano em que o desmatamento foi identificado. Nenhum significa sem registro no período."><span>Ano do desmatamento</span></Tooltip>
                </div>
                <div>
                  <img src="assets/dossier-5a32d.png" alt="" />
                  <strong>0</strong>
                  <Tooltip texto="Quantidade de propriedades vizinhas com ocorrência ambiental no entorno. Valor demonstrativo da POC."><span>Propriedades vizinhas</span></Tooltip>
                </div>
                <div>
                  <img src="assets/dossier-e8839.png" alt="" />
                  <strong>Não</strong>
                  <Tooltip texto="Indica se a supressão de vegetação segue acontecendo ano após ano, em vez de um evento isolado."><span>Desmatamento contínuo</span></Tooltip>
                </div>
              </div>
              <div className="gauge">
                <div className="gauge-head">
                  <Tooltip texto="Velocidade média da supressão de vegetação no ano selecionado, em hectares por dia. Valor demonstrativo da POC."><span>Taxa de desmatamento</span></Tooltip>
                  <span className="gauge-ano">{ano}</span>
                </div>
                <div className="gauge-arc" role="img" aria-label={`Taxa de desmatamento em ${ano}: ${ano === '2026' ? '0' : '0,003'} hectares por dia`}>
                  <svg viewBox="0 0 200 112" aria-hidden="true">
                    <path d="M 16 104 A 84 84 0 0 1 184 104" fill="none" stroke="#e9ecf1" strokeWidth="16" strokeLinecap="round" />
                    <path
                      d="M 16 104 A 84 84 0 0 1 184 104"
                      fill="none"
                      stroke="#8fca4a"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeDasharray={`${ano === '2026' ? 6 : 52} 264`}
                    />
                  </svg>
                  <strong>
                    <NumeroAnimado
                      valor={ano === '2026' ? 0 : 0.003}
                      formatar={(v) => v.toFixed(3).replace('.', ',').replace(/,?0+$/, '') || '0'}
                    />
                    <small> ha/dia</small>
                  </strong>
                </div>
                <span className="gauge-status">
                  {ano === '2026' ? 'Sem desmatamento no período' : 'Taxa baixa no período'}
                </span>
              </div>
              <HistoricoQueimadas cidade={person.city} uf={person.state} />
              <div className="panel-callout">
                <h3>Da informação à decisão</h3>
                <p>Confira os riscos e avance para a análise de crédito.</p>
                <button className="primary" onClick={() => trocarAba('financial')}>
                  Analisar crédito →
                </button>
              </div>
            </div>
          )}
          {aba === 'clima' &&
            (lugar.status === 'carregando' ? (
              <p>Localizando {person.city} / {person.state}…</p>
            ) : lugar.status === 'erro' ? (
              <p>Fonte indisponível agora: {lugar.mensagem}</p>
            ) : (
              <DadosReais person={person} lugar={lugar.dados} />
            ))}
          {aba === 'contact' && (
            <div>
              <h2 className="section-title left">Dados cadastrais</h2>
              <dl className="details">
                <div>
                  <dt>Identificador</dt>
                  <dd>{person.id}</dd>
                </div>
                <div>
                  <dt>Situação cadastral</dt>
                  <dd>Ativa (simulada)</dd>
                </div>
                <div>
                  <dt>Atividade</dt>
                  <dd>Produção agrícola</dd>
                </div>
                <div>
                  <dt>Culturas</dt>
                  <dd>{person.crop}</dd>
                </div>
                <div>
                  <dt>Área total</dt>
                  <dd>{num(person.area)} ha</dd>
                </div>
                <div>
                  <dt>Propriedades</dt>
                  <dd>{person.farms}</dd>
                </div>
              </dl>
              <button className="outline" onClick={() => setMonitorando(!monitorando)}>
                {monitorando ? 'Remover do monitoramento' : 'Monitorar produtor'}
              </button>
            </div>
          )}
          {aba === 'check' && (
            <div>
              <h2 className="agrocheck">
                ✓ AGRO<span>CHECK</span>
                <small>Verificações simuladas, exceto trabalho escravo (dado real)</small>
              </h2>
              <details className="check-row">
                <summary>
                  <img className="asset-icon" alt="" src="assets/check-03fac.svg" />
                  <span>Trabalho escravo · lista suja do MTE</span>
                  <span
                    className={`badge ${
                      listaSuja.status === 'pronto' &&
                      consultarListaSuja(listaSuja.dados, person.doc)
                        ? 'red'
                        : 'green'
                    }`}
                  >
                    {listaSuja.status === 'pronto' &&
                    consultarListaSuja(listaSuja.dados, person.doc)
                      ? 'Risco'
                      : 'Regular'}
                  </span>
                  <b>+</b>
                </summary>
                <p>
                  {listaSuja.status === 'carregando' && 'Consultando o cadastro oficial do MTE…'}
                  {listaSuja.status === 'erro' &&
                    `Cadastro indisponível agora: ${listaSuja.mensagem}`}
                  {listaSuja.status === 'pronto' &&
                    (() => {
                      const registro = consultarListaSuja(listaSuja.dados, person.doc)
                      return registro ? (
                        <>
                          <strong>Documento encontrado no cadastro.</strong> {registro.empregador},
                          fiscalização de {registro.anoFiscalizacao} em {registro.uf},{' '}
                          {registro.trabalhadores} trabalhador(es) envolvidos, inclusão em{' '}
                          {registro.inclusao}. Fonte: {listaSuja.dados.fonte}, base de{' '}
                          {listaSuja.dados.atualizadoEm.split('-').reverse().join('/')}.
                        </>
                      ) : (
                        <>
                          <strong>Nenhum registro encontrado.</strong> O documento {person.doc} não
                          consta entre os {listaSuja.dados.total} empregadores do cadastro oficial.
                          Fonte: {listaSuja.dados.fonte}, base de{' '}
                          {listaSuja.dados.atualizadoEm.split('-').reverse().join('/')}. Documento
                          demonstrativo da POC sempre retorna limpo.
                        </>
                      )
                    })()}
                </p>
              </details>
              {simularAgrocheck(person)
                .filter((item) => item.titulo !== 'Trabalho escravo')
                .map((item) => (
                <details className="check-row" key={item.titulo}>
                  <summary>
                    <img className="asset-icon" alt="" src={`assets/${item.arquivo}`} />
                    <span>{item.titulo}</span>
                    <span
                      className={`badge ${item.nivel === 'ok' ? 'green' : item.nivel === 'risco' ? 'red' : ''}`}
                    >
                      {item.nivel === 'ok' ? 'Regular' : item.nivel === 'risco' ? 'Risco' : 'Atenção'}
                    </span>
                    <b>+</b>
                  </summary>
                  <p>
                    <strong>{item.resultado}.</strong> {item.detalhe} Base simulada atualizada em
                    22/12/2026.
                  </p>
                </details>
              ))}
            </div>
          )}
          {aba === 'farms' && (
            <div>
              <h2 className="section-title left">
                Propriedades reais do município{' '}
                {sigef.status === 'pronto' && <span><NumeroAnimado valor={sigef.dados.totalMunicipio} formatar={(v) => num(Math.round(v))} /></span>}
              </h2>
              <div className="busca-sigef">
                <input
                  type="search"
                  value={termoBusca}
                  onChange={(evento) => setTermoBusca(evento.target.value)}
                  placeholder="Buscar propriedade pelo nome no SIGEF"
                  aria-label="Buscar propriedade pelo nome no SIGEF"
                />
                {termoBusca && (
                  <button type="button" className="text-link" onClick={() => setTermoBusca('')}>
                    Limpar
                  </button>
                )}
              </div>
              {sigef.status === 'carregando' && !buscando && (
                <p>Buscando parcelas certificadas no SIGEF/INCRA…</p>
              )}
              {sigef.status === 'erro' && !buscando && (
                <p>Fonte indisponível agora: {sigef.mensagem}</p>
              )}
              {buscando && buscaSigef.status === 'carregando' && (
                <p>Buscando “{buscaAplicada}” no SIGEF/INCRA…</p>
              )}
              {buscando && buscaSigef.status === 'erro' && (
                <p>Busca indisponível agora: {buscaSigef.mensagem}. Mostrando as maiores.</p>
              )}
              {buscando && buscaSigef.status === 'pronto' && parcelasBusca.length === 0 && (
                <p>
                  Nenhuma parcela com “{buscaAplicada}” no nome em {person.city} / {person.state}.
                  Confira a grafia, a busca usa o nome como está no SIGEF.
                </p>
              )}
              {!buscando && sigef.status === 'pronto' && parcelas.length === 0 && (
                <p>
                  Nenhuma parcela certificada no SIGEF/INCRA para {person.city} / {person.state}.
                </p>
              )}
              {parcelasExibidas.length > 0 && sigef.status === 'pronto' && (
                <>
                  <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
                    {buscando && buscaSigef.status === 'pronto'
                      ? `${num(buscaSigef.dados?.totalMunicipio ?? parcelasBusca.length)} parcela(s) com “${buscaAplicada}” no nome em ${sigef.dados.municipio} / ${sigef.dados.uf}, mostrando ${parcelasBusca.length}. `
                      : `Parcelas certificadas no SIGEF/INCRA em ${sigef.dados.municipio} / ${sigef.dados.uf}: ${num(sigef.dados.totalMunicipio)} no município, mostrando as ${parcelas.length} maiores. `}
                    O INCRA não publica o dono da parcela (LGPD), então elas não comprovam vínculo
                    com o produtor da POC. Clique numa parcela para ver o polígono no mapa.
                  </p>
                  {parcelasExibidas.map((parcela, indice) => (
                    <button
                      key={parcela.codigo}
                      className={`farm-card ${destacada === parcela.codigo ? 'chosen' : ''}`}
                      onClick={() => selecionarParcela(parcela.codigo)}
                    >
                      <span>
                        <strong>{parcela.nome}</strong>
                        <span
                          className={`badge ${/CERTIFICADA|REGISTRADA/.test(parcela.status) ? 'green' : ''}`}
                        >
                          {parcela.status}
                        </span>
                      </span>
                      <p>
                        {sigef.dados.municipio} / {sigef.dados.uf} · {parcela.natureza}
                      </p>
                      <dl className="details" style={{ margin: '4px 0 10px' }}>
                        <div>
                          <dt>Área certificada</dt>
                          <dd>
                            {parcela.areaHa != null ? (
                              <>
                                <NumeroAnimado
                                  valor={Math.round(parcela.areaHa)}
                                  formatar={(v) => num(Math.round(v))}
                                />{' '}
                                ha
                              </>
                            ) : (
                              'Não informada'
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>{buscando ? 'Resultado da busca' : 'Posição na lista'}</dt>
                          <dd>{buscando ? `${indice + 1}º resultado` : `${indice + 1}ª maior do município`}</dd>
                        </div>
                      </dl>
                      <small>Parcela SIGEF {parcela.codigo.slice(0, 8)}…</small>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
          {aba === 'files' && (
            <div>
              <h2 className="section-title left">Arquivos do dossiê</h2>
              {['Resumo cadastral', 'Laudo socioambiental', 'Resumo das garantias'].map((titulo) => (
                <div className="file-row" key={titulo}>
                  <img className="asset-icon" alt="" src="assets/dossier-9dd0f.svg" />
                  <div>
                    <strong>{titulo}</strong>
                    <small>Documento demonstrativo · TXT</small>
                  </div>
                  <button
                    className="text-link"
                    onClick={() => {
                      const url = URL.createObjectURL(
                        new Blob([`${titulo} — ${person.name} (documento demonstrativo da POC)`], {
                          type: 'text/plain;charset=utf-8',
                        }),
                      )
                      const link = document.createElement('a')
                      link.href = url
                      link.download = `${titulo.toLowerCase().replaceAll(' ', '-')}.txt`
                      link.click()
                      URL.revokeObjectURL(url)
                    }}
                  >
                    Baixar
                  </button>
                </div>
              ))}
            </div>
          )}
          {aba === 'financial' && (
            <div>
              <h2 className="section-title left">Análise de crédito</h2>
              <div className="financial-cards">
                <div>
                  <span>Receita projetada</span>
                  <strong><NumeroAnimado valor={person.revenue} formatar={(v) => money(Math.round(v))} /></strong>
                </div>
                <div>
                  <span>Limite de referência</span>
                  <strong><NumeroAnimado valor={person.limit} formatar={(v) => money(Math.round(v))} /></strong>
                </div>
              </div>
              <dl className="details">
                <div>
                  <dt>Classificação</dt>
                  <dd>{person.score >= 75 ? 'A · Baixo risco' : 'B · Atenção'}</dd>
                </div>
                <div>
                  <dt>Índice demonstrativo</dt>
                  <dd>{person.score}/100</dd>
                </div>
                <div>
                  <dt>Garantia sugerida</dt>
                  <dd>Imóvel rural</dd>
                </div>
                <div>
                  <dt>Finalidade</dt>
                  <dd>Custeio da próxima safra</dd>
                </div>
              </dl>
              <div className="panel-callout">
                <h3>Pronto para avançar?</h3>
                <p>Simule a operação e registre o parecer do analista.</p>
                <button className="primary" onClick={novaProposta}>
                  + Nova proposta
                </button>
              </div>
              {propostasDoProdutor.map((p) => (
                <button key={p.id} className="proposal-mini" onClick={() => analisarProposta(p)}>
                  <span>
                    {p.id}
                    <strong>{money(p.value)}</strong>
                  </span>
                  <span className={`badge ${/Aprov/.test(p.status) ? 'green' : /Recus/.test(p.status) ? 'red' : ''}`}>
                    {p.status}
                  </span>
                </button>
              ))}
            </div>
          )}
          {aba === 'history' && (
            <div>
              <h2 className="section-title left">Histórico do produtor</h2>
              <div className="timeline">
                <article>
                  <small>09/11/2026 · 09:11</small>
                  <strong>Consulta inicial concluída</strong>
                  <p>Dossiê de demonstração disponibilizado.</p>
                </article>
                {propostasDoProdutor.map((p) => (
                  <article key={p.id}>
                    <small>{p.date}</small>
                    <strong>
                      {p.id} · {p.status}
                    </strong>
                    <p>
                      {money(p.value)} · {p.opinion || 'Parecer registrado.'}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
        <section className="detail-map live-map-shell">
          {lugar.status === 'pronto' ? (
            <Suspense fallback={<div className="map-status">Carregando mapa interativo…</div>}>
              <ModuloQueimadas lugar={lugar.dados} parcelas={parcelasMapa} destacada={destacada} foco={selecionada} visivel={modoMobile === 'mapa'} aoRegistrarCaptura={registrarCapturaMapa} />
            </Suspense>
          ) : (
            <div className="map-status" role="status">
              {lugar.status === 'erro' ? `Mapa indisponível: ${lugar.mensagem}` : 'Carregando mapa interativo…'}
            </div>
          )}
          <div className="map-footer">
            <span>
              {person.city} / {person.state}
            </span>
            <span>
              {sigef.status === 'pronto'
                ? `${num(sigef.dados.totalMunicipio)} parcelas SIGEF no município`
                : 'Parcelas SIGEF/INCRA'}
            </span>
          </div>
        </section>
      </div>
      <ResumoDossie
        person={person}
        parcela={parcelaDestacada}
        totalMunicipio={sigef.status === 'pronto' ? sigef.dados.totalMunicipio : null}
        lugar={lugar.status === 'pronto' ? lugar.dados : null}
        mapa={mapaRelatorio}
      />
    </div>
  )
}
