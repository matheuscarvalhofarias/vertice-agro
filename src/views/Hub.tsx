import { useState } from 'react'
import { IconeBusca } from '../components/Icones'
import { NumeroAnimado } from '../components/NumeroAnimado'
import { barter, iniciais, money, num, people, type Proposta } from '../data/poc'

interface Props {
  aba: 'contacts' | 'credit'
  propostas: Proposta[]
  irPara: (aba: 'contacts' | 'credit') => void
  abrirProdutor: (personId: string) => void
  novaConsulta: () => void
  novaProposta: () => void
  analisarProposta: (proposta: Proposta) => void
}

export function Hub({ aba, propostas, irPara, abrirProdutor, novaConsulta, novaProposta, analisarProposta }: Props) {
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('all')
  const isContacts = aba === 'contacts'
  const query = busca.toLowerCase().trim()
  const totalArea = people.reduce((s, p) => s + p.area, 0)
  const totalLimite = people.reduce((s, p) => s + p.limit, 0)
  const mediaLimite = Math.round(totalLimite / (people.length || 1))
  const totalVolume = propostas.reduce((s, p) => s + p.value, 0)
  const aprovadas = propostas.filter((p) => p.status === 'Aprovada').length
  const emAnalise = propostas.filter((p) => p.status === 'Em análise').length
  const contatos = people.filter(
    (p) => !query || `${p.name} ${p.doc} ${p.city} ${p.state} ${p.crop}`.toLowerCase().includes(query),
  )
  const listaPropostas = propostas.filter((pr) => {
    if (statusFiltro !== 'all' && pr.status !== statusFiltro) return false
    if (!query) return true
    const produtor = people.find((x) => x.id === pr.person)?.name ?? ''
    return `${pr.id} ${produtor} ${pr.purpose} ${pr.status}`.toLowerCase().includes(query)
  })

  function exportarCsv() {
    const linhas = isContacts
      ? [
          'Produtor;Documento;Cidade;UF;Area ha;Limite;Score',
          ...contatos.map((p) => [p.name, p.doc, p.city, p.state, p.area, p.limit, p.score].join(';')),
        ]
      : [
          'Proposta;Produtor;Finalidade;Valor;Prazo meses;Status',
          ...listaPropostas.map((p) =>
            [p.id, people.find((x) => x.id === p.person)?.name ?? '', p.purpose, p.value, p.term, p.status].join(';'),
          ),
        ]
    const url = URL.createObjectURL(new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = isContacts ? 'produtores-poc.csv' : 'propostas-poc.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="contacts-page-shell">
      <header className="contacts-page-header">
        <div>
          <div className="contacts-header-badge">
            <span className="tx-pulse-indicator" />
            <span>TECNOLOGYX · GESTÃO INTEGRADA · POC</span>
          </div>
          <h1 className="contacts-header-title">
            {isContacts ? 'Contatos e Produtores Rurais' : 'Contratos e Propostas de Crédito'}
          </h1>
          <p className="contacts-header-subtitle">
            {isContacts
              ? 'Gestão cadastral, limites de crédito, área monitorada e análise de risco dos produtores da sua carteira.'
              : 'Acompanhe da esteira de originação à formalização de contratos, CPRs e operações financeiras.'}
          </p>
        </div>
        <div className="contacts-header-actions">
          <button className="btn-action-secondary" onClick={novaConsulta} title="Buscar imóvel por CPF/CNPJ, CAR ou NIRF">
            <IconeBusca />
            <span>Nova Consulta</span>
          </button>
          <button className="btn-action-primary" onClick={novaProposta} title="Criar nova proposta de crédito">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Nova Proposta</span>
          </button>
        </div>
      </header>
      <div className="contacts-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap cyan">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div className="kpi-data">
            <span className="kpi-label">Produtores Cadastrados</span>
            <strong className="kpi-value"><NumeroAnimado valor={people.length} /> produtores</strong>
            <span className="kpi-sub">100% dossiês atualizados</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap blue">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
              <line x1="8" y1="2" x2="8" y2="18" />
              <line x1="16" y1="6" x2="16" y2="22" />
            </svg>
          </div>
          <div className="kpi-data">
            <span className="kpi-label">Área Monitorada</span>
            <strong className="kpi-value"><NumeroAnimado valor={totalArea} formatar={(v) => num(Math.round(v))} /> ha</strong>
            <span className="kpi-sub">MT, BA, GO, MS, MG, SP</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap navy">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div className="kpi-data">
            <span className="kpi-label">Limite Global Aprovado</span>
            <strong className="kpi-value"><NumeroAnimado valor={totalLimite} formatar={(v) => money(Math.round(v))} /></strong>
            <span className="kpi-sub">Média {money(mediaLimite)} / produtor</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap green">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <polyline points="9 15 11 17 15 13" />
            </svg>
          </div>
          <div className="kpi-data">
            <span className="kpi-label">Volume em Contratos</span>
            <strong className="kpi-value"><NumeroAnimado valor={totalVolume} formatar={(v) => money(Math.round(v))} /></strong>
            <span className="kpi-sub">
              {aprovadas} aprovadas · {emAnalise} em análise
            </span>
          </div>
        </div>
      </div>
      <section className="contacts-table-card">
        <div className="contacts-table-toolbar">
          <div className="contacts-tab-group" role="tablist">
            <button className={`contacts-tab-btn ${isContacts ? 'active' : ''}`} onClick={() => irPara('contacts')} role="tab" aria-selected={isContacts}>
              <span>Produtores & Contatos</span>
              <span className="contacts-count-pill">{people.length}</span>
            </button>
            <button className={`contacts-tab-btn ${!isContacts ? 'active' : ''}`} onClick={() => irPara('credit')} role="tab" aria-selected={!isContacts}>
              <span>Contratos & Propostas</span>
              <span className="contacts-count-pill">{propostas.length}</span>
            </button>
          </div>
          <div className="contacts-toolbar-right">
            {!isContacts && (
              <div className="proposals-filter-chips">
                <button className={`chip-filter ${statusFiltro === 'all' ? 'active' : ''}`} onClick={() => setStatusFiltro('all')}>
                  Todas ({propostas.length})
                </button>
                <button className={`chip-filter ${statusFiltro === 'Em análise' ? 'active' : ''}`} onClick={() => setStatusFiltro('Em análise')}>
                  Em análise ({emAnalise})
                </button>
                <button className={`chip-filter ${statusFiltro === 'Aprovada' ? 'active' : ''}`} onClick={() => setStatusFiltro('Aprovada')}>
                  Aprovadas ({aprovadas})
                </button>
                <button className={`chip-filter ${statusFiltro === 'Recusada' ? 'active' : ''}`} onClick={() => setStatusFiltro('Recusada')}>
                  Recusadas ({propostas.length - aprovadas - emAnalise})
                </button>
              </div>
            )}
            <div className="contacts-search-box">
              <IconeBusca />
              <input
                type="text"
                className="contacts-search-input"
                placeholder={isContacts ? 'Buscar por produtor, CPF/CNPJ, cultura...' : 'Buscar proposta, finalidade, status...'}
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                aria-label="Pesquisar registros"
              />
            </div>
            <button className="btn-export-csv" onClick={exportarCsv} title="Exportar dados em formato CSV">
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>
        <div className="contacts-table-scroll">
          {isContacts ? (
            contatos.length === 0 ? (
              <div className="tx-empty-state">
                <div className="empty-icon-box">🔍</div>
                <h3>Nenhum produtor encontrado</h3>
                <p>Tente buscar por outro nome, documento, município ou cultura agrícola.</p>
              </div>
            ) : (
              <table className="tx-data-table">
                <thead>
                  <tr>
                    <th>PRODUTOR & CULTURA</th>
                    <th>CPF / CNPJ</th>
                    <th>LOCALIZAÇÃO</th>
                    <th>ÁREA MONITORADA</th>
                    <th>LIMITE DE CRÉDITO</th>
                    <th>SCORE DE RISCO</th>
                    <th style={{ textAlign: 'right', paddingRight: 20 }}>AÇÕES</th>
                  </tr>
                </thead>
                <tbody>
                  {contatos.map((p) => (
                    <tr className="tx-table-row" key={p.id}>
                      <td>
                        <div className="producer-cell">
                          <div className="producer-avatar">{iniciais(p.name)}</div>
                          <div className="producer-info">
                            <span className="producer-name">{p.name}</span>
                            <span className="crop-tag">🌱 {p.crop}</span>
                          </div>
                        </div>
                      </td>
                      <td data-label="Documento">
                        <span className="doc-code">{p.doc}</span>
                      </td>
                      <td data-label="Localização">
                        <span className="location-badge">
                          📍 {p.city} / {p.state}
                        </span>
                      </td>
                      <td data-label="Área">
                        <div className="area-cell">
                          <strong>{num(p.area)} ha</strong>
                          <small>
                            {p.farms} propriedade{p.farms > 1 ? 's' : ''}
                          </small>
                        </div>
                      </td>
                      <td data-label="Limite">
                        <div className="finance-cell">
                          <span>{money(p.limit)}</span>
                          <span className="limit-sub">Fat: {money(p.revenue)}</span>
                        </div>
                      </td>
                      <td data-label="Risco">
                        {p.score >= 75 ? (
                          <span className="score-pill low-risk">
                            <span className="score-circle" />
                            {p.score}/100 · Baixo risco
                          </span>
                        ) : (
                          <span className="score-pill mod-risk">
                            <span className="score-circle" />
                            {p.score}/100 · Atenção
                          </span>
                        )}
                      </td>
                      <td data-label="Ações">
                        <button className="btn-open-dossier" onClick={() => abrirProdutor(p.id)} title="Abrir dossiê completo deste produtor">
                          <span>Abrir dossiê</span>
                          <span>→</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : listaPropostas.length === 0 ? (
            <div className="tx-empty-state">
              <div className="empty-icon-box">📋</div>
              <h3>Nenhuma proposta encontrada</h3>
              <p>Não há operações de crédito correspondentes aos filtros aplicados.</p>
            </div>
          ) : (
            <table className="tx-data-table">
              <thead>
                <tr>
                  <th>PROPOSTA / DATA</th>
                  <th>PRODUTOR VINCULADO</th>
                  <th>FINALIDADE DA OPERAÇÃO</th>
                  <th>VALOR SOLICITADO</th>
                  <th>PRAZO</th>
                  <th>STATUS</th>
                  <th style={{ textAlign: 'right', paddingRight: 20 }}>PARECER & DECISÃO</th>
                </tr>
              </thead>
              <tbody>
                {listaPropostas.map((p) => {
                  const produtor = people.find((x) => x.id === p.person)
                  const estimativa = barter(p.value, produtor?.crop ?? p.purpose)
                  const statusClass =
                    p.status === 'Aprovada' ? 'status-approved' : p.status === 'Recusada' ? 'status-rejected' : 'status-review'
                  return (
                    <tr className="tx-table-row" key={p.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="proposal-code">{p.id}</span>
                          <small style={{ fontSize: 11, color: '#a1a1aa' }}>{p.date}</small>
                        </div>
                      </td>
                      <td data-label="Produtor">
                        <div className="producer-cell">
                          <div className="producer-avatar" style={{ width: 28, height: 28, fontSize: 10 }}>
                            {iniciais(produtor?.name ?? 'Produtor')}
                          </div>
                          <div className="producer-info">
                            <span className="producer-name" style={{ fontSize: 12.5 }}>{produtor?.name ?? 'Produtor'}</span>
                            <small style={{ fontSize: 11, color: '#71717a' }}>{produtor?.doc ?? '---'}</small>
                          </div>
                        </div>
                      </td>
                      <td data-label="Finalidade">
                        <span className="purpose-pill">{p.purpose}</span>
                      </td>
                      <td data-label="Valor">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <strong className="proposal-value">{money(p.value)}</strong>
                          <small style={{ fontSize: 11, color: '#18181b', fontWeight: 600 }}>
                            🌾 {estimativa.formattedBags} {estimativa.crop.toLowerCase()}
                          </small>
                        </div>
                      </td>
                      <td data-label="Prazo">
                        <span className="term-badge">{p.term} meses</span>
                      </td>
                      <td data-label="Status">
                        <span className={`status-pill ${statusClass}`}>
                          <span className="status-dot" />
                          <span>{p.status}</span>
                        </span>
                      </td>
                      <td data-label="Decisão">
                        <button className="btn-analyze-proposal" onClick={() => analisarProposta(p)} title="Analisar proposta e emitir parecer">
                          <span>Analisar proposta</span>
                          <span>→</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
