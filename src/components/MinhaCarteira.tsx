import { useState } from 'react'
import { money, people, type Proposta } from '../data/poc'
import { NumeroAnimado } from './NumeroAnimado'

interface Desbloqueada {
  codigo: string
  nome: string
  municipio: string
  uf: string
  personId: string
}

interface Props {
  creditos: number
  desbloqueadas: Set<string>
  comprarCreditos: (quantidade: number) => void
  propostas: Proposta[]
  abrirPropriedade: (personId: string, codigoParcela: string) => void
  verPropostas: () => void
}

const pacotes = [
  { creditos: 50, preco: 49.9 },
  { creditos: 100, preco: 89.9 },
  { creditos: 250, preco: 199.9 },
]

function lerDesbloqueadas(): Desbloqueada[] {
  try {
    return JSON.parse(
      localStorage.getItem('vertice-desbloqueadas-detalhe') ?? '[]',
    ) as Desbloqueada[]
  } catch {
    return []
  }
}

export function MinhaCarteira({
  creditos,
  desbloqueadas,
  comprarCreditos,
  propostas,
  abrirPropriedade,
  verPropostas,
}: Props) {
  const [comprando, setComprando] = useState(false)
  const lista = lerDesbloqueadas().filter((item) => desbloqueadas.has(item.codigo))
  const emAnalise = propostas.filter((proposta) => proposta.status === 'Em análise')
  const volume = propostas.reduce((soma, proposta) => soma + proposta.value, 0)

  return (
    <section className="carteira-card" aria-label="Minha carteira">
      <div className="carteira-header">
        <div>
          <h2 className="recent-title" style={{ fontSize: 15.2, lineHeight: '22.8px', fontWeight: 600, color: 'var(--text)' }}>
            Minha carteira
          </h2>
          <p className="recent-subtitle" style={{ fontSize: 12, color: 'var(--muted)' }}>
            Créditos, propriedades desbloqueadas e propostas
          </p>
        </div>
        <button className="outline" onClick={() => setComprando(!comprando)}>
          {comprando ? 'Fechar' : 'Comprar créditos'}
        </button>
      </div>
      {comprando && (
        <div className="pacotes-creditos carteira-pacotes">
          {pacotes.map((pacote) => (
            <button
              key={pacote.creditos}
              className="pacote-creditos"
              onClick={() => {
                comprarCreditos(pacote.creditos)
                setComprando(false)
              }}
            >
              <strong>{pacote.creditos} créditos</strong>
              <span>{money(pacote.preco)}</span>
              <small>{money(pacote.preco / pacote.creditos)} por crédito</small>
            </button>
          ))}
        </div>
      )}
      <div className="carteira-grid">
        <div className="carteira-bloco">
          <span className="carteira-rotulo">Saldo de créditos</span>
          <strong className="carteira-numero">
            <NumeroAnimado valor={creditos} formatar={(v) => String(Math.round(v))} />
          </strong>
          <span className="carteira-nota">
            {creditos >= 10
              ? `Dá para desbloquear ${Math.floor(creditos / 10)} propriedade(s)`
              : 'Saldo abaixo do custo de um desbloqueio (10)'}
          </span>
        </div>
        <div className="carteira-bloco">
          <span className="carteira-rotulo">Propriedades desbloqueadas</span>
          <strong className="carteira-numero">
            <NumeroAnimado valor={desbloqueadas.size} formatar={(v) => String(Math.round(v))} />
          </strong>
          {lista.length === 0 ? (
            <span className="carteira-nota">
              Nenhuma ainda. Desbloqueie uma nas consultas recentes
            </span>
          ) : (
            <div className="carteira-lista">
              {lista.slice(0, 3).map((item) => (
                <button
                  key={item.codigo}
                  className="carteira-item"
                  onClick={() => abrirPropriedade(item.personId, item.codigo)}
                >
                  <span>{item.nome}</span>
                  <small>
                    {item.municipio} / {item.uf}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="carteira-bloco">
          <span className="carteira-rotulo">Propostas</span>
          <strong className="carteira-numero">
            <NumeroAnimado valor={propostas.length} formatar={(v) => String(Math.round(v))} />
          </strong>
          <span className="carteira-nota">
            {emAnalise.length} em análise · {money(volume)} em volume
          </span>
          <div className="carteira-lista">
            {propostas.slice(0, 3).map((proposta) => (
              <button key={proposta.id} className="carteira-item" onClick={verPropostas}>
                <span>
                  {people.find((pessoa) => pessoa.id === proposta.person)?.name ?? proposta.person}
                </span>
                <small>
                  {money(proposta.value)} · {proposta.status}
                </small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
