import { useState } from 'react'
import { IconeBusca } from '../components/Icones'
import { PropriedadesDisponiveis } from '../components/PropriedadesDisponiveis'
import { recentContacts, recentProperties } from '../data/poc'

interface Props {
  abrirProdutor: (personId: string, farmIndex?: number) => void
  abrirPropriedade: (personId: string, codigoParcela: string) => void
  novaConsulta: () => void
}

export function Home({ abrirProdutor, abrirPropriedade, novaConsulta }: Props) {
  const [aba, setAba] = useState<'properties' | 'contacts'>('properties')
  const [filtro, setFiltro] = useState('')
  const termo = filtro.toLowerCase().trim()
  const propriedades = recentProperties.filter(
    (p) => !termo || `${p.name} ${p.location} ${p.area}`.toLowerCase().includes(termo),
  )
  const contatos = recentContacts.filter(
    (c) => !termo || `${c.name} ${c.location} ${c.area}`.toLowerCase().includes(termo),
  )
  const isProps = aba === 'properties'
  return (
    <div className="home-layout">
    <div className="home-dashboard-grid">
      <section className="tractor-card">
        <video
          className="tractor-card-video"
          src="assets/home-video.mp4"
          poster="assets/home-video-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
        <div className="tractor-card-overlay" />
        <div className="tractor-card-content">
          <span className="tractor-tag">NOVA CONSULTA</span>
          <h1 className="tractor-heading">
            Consulte qualquer
            <br />
            imóvel rural agora
          </h1>
          <p className="tractor-desc">
            Pesquise por CPF, CNPJ, CAR ou NIRF e obtenha dados completos de vínculos, histórico e
            situação fundiária.
          </p>
          <button className="tractor-cta-btn" onClick={novaConsulta} aria-label="Nova Consulta">
            <IconeBusca tamanho={16} />
            <span>Nova Consulta</span>
          </button>
        </div>
      </section>
      <section className="recent-card">
        <div className="recent-header">
          <h2 className="recent-title" style={{ fontSize: 15.2, lineHeight: '22.8px', fontWeight: 600, color: 'var(--text)' }}>
            Consultas recentes
          </h2>
          <p className="recent-subtitle" style={{ fontSize: 12, color: 'var(--muted)' }}>
            Últimas consultas realizadas · dados de demonstração (POC)
          </p>
        </div>
        <div className="recent-search-wrap">
          <span className="recent-search-icon">
            <img src="assets/figma_3732_7109.svg" alt="" style={{ width: 16, height: 16 }} />
          </span>
          <input
            type="text"
            className="recent-search-input"
            placeholder="Buscar..."
            value={filtro}
            onChange={(evento) => setFiltro(evento.target.value)}
            aria-label="Buscar nas consultas recentes"
            style={{ borderRadius: 14, fontSize: 14 }}
          />
        </div>
        <div className="recent-tabs" role="tablist">
          <button className={`recent-tab ${isProps ? 'active' : ''}`} onClick={() => setAba('properties')} role="tab" aria-selected={isProps}>
            <img src="assets/figma_3732_7114.svg" alt="" style={{ width: 16, height: 16 }} />
            <span>Propriedades</span>
            <span
              className="tab-badge"
              style={
                isProps
                  ? { background: '#e8f7ff', color: '#0284c7', border: '1px solid rgba(0, 200, 248, 0.25)' }
                  : { background: 'var(--surface-muted)', color: 'var(--muted)' }
              }
            >
              {recentProperties.length}
            </span>
          </button>
          <button className={`recent-tab ${!isProps ? 'active' : ''}`} onClick={() => setAba('contacts')} role="tab" aria-selected={!isProps}>
            <img src="assets/figma_3732_7121.svg" alt="" style={{ width: 16, height: 16 }} />
            <span>Contatos</span>
            <span
              className="tab-badge"
              style={
                !isProps
                  ? { background: '#e8f7ff', color: '#0284c7', border: '1px solid rgba(0, 200, 248, 0.25)' }
                  : { background: 'var(--surface-muted)', color: 'var(--muted)' }
              }
            >
              {recentContacts.length}
            </span>
          </button>
        </div>
        <div className="recent-list">
          {isProps &&
            (propriedades.length === 0 ? (
              <div className="recent-empty">Nenhuma propriedade encontrada para a busca.</div>
            ) : (
              propriedades.map((p) => (
                <button key={p.id} className="recent-item-btn" onClick={() => abrirProdutor(p.personId, p.farmIndex)}>
                  <div className="recent-item-left">
                    <div className="recent-item-icon-box" style={{ background: '#e8f7ff', border: '1px solid rgba(0, 200, 248, 0.2)', borderRadius: 8 }}>
                      <img src="assets/figma_3732_7131.svg" alt="" style={{ width: 16, height: 16 }} />
                    </div>
                    <div className="recent-item-info">
                      <strong className="recent-item-name" style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{p.name}</strong>
                      <span className="recent-item-meta" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {p.location} · {p.area}
                      </span>
                    </div>
                  </div>
                  <span className="recent-item-date" style={{ fontSize: 12, color: 'var(--muted)' }}>{p.date}</span>
                </button>
              ))
            ))}
          {!isProps &&
            (contatos.length === 0 ? (
              <div className="recent-empty">Nenhum contato encontrado para a busca.</div>
            ) : (
              contatos.map((c) => (
                <button key={c.id} className="recent-item-btn" onClick={() => abrirProdutor(c.personId)}>
                  <div className="recent-item-left">
                    <div className="recent-item-icon-box" style={{ background: '#e8f7ff', border: '1px solid rgba(0, 200, 248, 0.2)', borderRadius: 8 }}>
                      <img src="assets/figma_3732_7121.svg" alt="" style={{ width: 16, height: 16 }} />
                    </div>
                    <div className="recent-item-info">
                      <strong className="recent-item-name" style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{c.name}</strong>
                      <span className="recent-item-meta" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {c.location} · {c.area}
                      </span>
                    </div>
                  </div>
                  <span className="recent-item-date" style={{ fontSize: 12, color: 'var(--muted)' }}>{c.date}</span>
                </button>
              ))
            ))}
        </div>
      </section>
    </div>
    <PropriedadesDisponiveis abrirPropriedade={abrirPropriedade} />
    </div>
  )
}
