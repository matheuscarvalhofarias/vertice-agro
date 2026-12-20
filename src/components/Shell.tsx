import type { ReactNode } from 'react'
import { commodities } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { buscarDolar } from '../services/ptax'
import { IconeLua, IconeSol } from './Icones'

export type View = 'login' | 'home' | 'contacts' | 'credit' | 'dossier'

interface Props {
  view: View
  irPara: (view: View) => void
  alternarTema: () => void
  sair: () => void
  children: ReactNode
}

function Ticker() {
  const dolar = useAsync(() => buscarDolar(), [])
  const itens = [
    ...commodities,
    ...(dolar.status === 'pronto'
      ? [
          {
            name: 'Dólar PTAX',
            price: `R$ ${dolar.dados.venda.toFixed(4).replace('.', ',')}`,
            change:
              dolar.dados.variacaoPct == null
                ? '—'
                : `${dolar.dados.variacaoPct >= 0 ? '↑' : '↓'} ${Math.abs(dolar.dados.variacaoPct).toFixed(2)}%`,
            type:
              dolar.dados.variacaoPct == null
                ? 'flat'
                : dolar.dados.variacaoPct >= 0
                  ? 'up'
                  : 'down',
          },
        ]
      : []),
  ]
  const grupo = (oculto: boolean) => (
    <div className="ticker-track-group" aria-hidden={oculto || undefined}>
      {itens.map((c) => (
        <div className="ticker-quote" key={c.name}>
          <span className="quote-name">{c.name}</span>
          <span className="quote-price">{c.price}</span>
          <span className={`quote-change ${c.type}`}>{c.change}</span>
        </div>
      ))}
    </div>
  )
  return (
    <header className="ticker-bar">
      <div className="ticker-label">
        <img src="/assets/figma_3732_6938.svg" alt="" style={{ width: 14, height: 14 }} />
        <span>Safras</span>
      </div>
      <div className="ticker-track-wrap">
        <div className="ticker-track">
          {grupo(false)}
          {grupo(true)}
        </div>
      </div>
      <div className="ticker-live">
        <span className="pulse-dot" />
        <span>Ao vivo</span>
      </div>
    </header>
  )
}

export function Shell({ view, irPara, alternarTema, sair, children }: Props) {
  return (
    <div className="app-shell">
      <aside className="app-sidebar" style={{ width: 80 }}>
        <div className="sidebar-top">
          <button className="sidebar-logo-btn" onClick={() => irPara('home')} aria-label="Página inicial" title="TecnologyX">
            <img src="/assets/tx-logo-mark.svg" alt="TecnologyX" className="sidebar-logo-img" />
          </button>
          <nav className="sidebar-nav">
            <button className={`sidebar-nav-btn ${view === 'home' ? 'active' : ''}`} onClick={() => irPara('home')} data-tip="Início" aria-label="Início" style={{ width: 55, height: 44 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" /></svg>
            </button>
            <button className={`sidebar-nav-btn ${view === 'contacts' ? 'active' : ''}`} onClick={() => irPara('contacts')} data-tip="Contatos & Produtores" aria-label="Contatos e Produtores" style={{ width: 55, height: 44 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </button>
            <button className={`sidebar-nav-btn ${view === 'credit' ? 'active' : ''}`} onClick={() => irPara('credit')} data-tip="Contratos & Propostas" aria-label="Contratos e Propostas" style={{ width: 55, height: 44 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </button>
          </nav>
        </div>
        <div className="sidebar-bottom">
          <button className="sidebar-theme-btn" onClick={alternarTema} title="Alternar tema claro/escuro" aria-label="Alternar modo escuro ou claro">
            <IconeSol />
            <IconeLua />
          </button>
          <button className="sidebar-avatar-btn" onClick={sair} title="Usuário analista (Clique para sair ou voltar ao login)">
            <span>U</span>
          </button>
        </div>
      </aside>
      <div className="app-main">
        <Ticker />
        <div id="app-content">{children}</div>
      </div>
    </div>
  )
}
