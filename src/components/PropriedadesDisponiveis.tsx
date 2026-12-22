import { useState } from 'react'
import { money, num, people } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { buscarPropriedadesSigef, misturarParcelas } from '../services/sigef'
import type { ParcelaSigef } from '../types'
import { normalizar } from '../services/ibge'

const municipios = people.slice(0, 3).map((produtor) => ({
  personId: produtor.id,
  nome: produtor.city,
  uf: produtor.state,
}))

export const CUSTO_DESBLOQUEIO = 10

const pacotes = [
  { creditos: 50, preco: 49.9 },
  { creditos: 100, preco: 89.9 },
  { creditos: 250, preco: 199.9 },
]

interface Item {
  parcela: ParcelaSigef
  municipio: string
  uf: string
  personId: string
}

interface Props {
  abrirPropriedade: (personId: string, codigoParcela: string) => void
  creditos: number
  desbloqueadas: Set<string>
  desbloquearPropriedade: (codigo: string, custo: number, detalhe?: { nome: string; municipio: string; uf: string; personId: string }) => boolean
  comprarCreditos: (quantidade: number) => void
  embutido?: boolean
  filtro?: string
}

export function PropriedadesDisponiveis({
  abrirPropriedade,
  creditos,
  desbloqueadas,
  desbloquearPropriedade,
  comprarCreditos,
  embutido = false,
  filtro = '',
}: Props) {
  const [pendente, setPendente] = useState<Item | null>(null)
  const [comprando, setComprando] = useState(false)
  const estado = useAsync(async () => {
    const resultados = await Promise.allSettled(
      municipios.map((municipio) =>
        buscarPropriedadesSigef({ nome: municipio.nome, uf: municipio.uf }, 4),
      ),
    )
    const grupos = resultados.flatMap((resultado) =>
      resultado.status === 'fulfilled' ? [resultado.value] : [],
    )
    if (grupos.length === 0) {
      throw new Error('SIGEF/INCRA não respondeu agora')
    }
    const itens: Item[] = misturarParcelas(grupos, 6).map((item) => ({
      ...item,
      personId:
        municipios.find(
          (candidato) =>
            normalizar(candidato.nome) === normalizar(item.municipio) && candidato.uf === item.uf,
        )?.personId ?? people[0].id,
    }))
    return {
      itens,
      total: grupos.reduce((soma, grupo) => soma + grupo.totalMunicipio, 0),
      falhas: resultados.length - grupos.length,
    }
  }, [])

  function clicar(item: Item) {
    if (desbloqueadas.has(item.parcela.codigo)) {
      abrirPropriedade(item.personId, item.parcela.codigo)
    } else {
      setComprando(false)
      setPendente(item)
    }
  }

  function confirmarDesbloqueio() {
    if (!pendente) return
    if (desbloquearPropriedade(pendente.parcela.codigo, CUSTO_DESBLOQUEIO, { nome: pendente.parcela.nome, municipio: pendente.municipio, uf: pendente.uf, personId: pendente.personId })) {
      const item = pendente
      setPendente(null)
      abrirPropriedade(item.personId, item.parcela.codigo)
    }
  }

  return (
    <section
      className={embutido ? 'disponiveis-embutido' : 'disponiveis-card'}
      aria-label="Propriedades disponíveis para consulta"
    >
      <div className="disponiveis-header">
        <div>
          {!embutido && (
            <h2 className="recent-title" style={{ fontSize: 15.2, lineHeight: '22.8px', fontWeight: 600, color: 'var(--text)' }}>
              Propriedades disponíveis para consulta
            </h2>
          )}
          <p className="recent-subtitle" style={{ fontSize: 12, color: 'var(--muted)' }}>
            Parcelas certificadas reais do SIGEF/INCRA
            {estado.status === 'pronto' &&
              ` · ${num(estado.dados.total)} nos municípios listados`}
          </p>
        </div>
        <div className="creditos-saldo" title="Saldo de créditos para desbloquear dados completos">
          <strong>{creditos}</strong>
          <small>créditos</small>
        </div>
      </div>
      {estado.status === 'carregando' && (
        <p className="disponiveis-estado">Buscando parcelas certificadas no SIGEF/INCRA…</p>
      )}
      {estado.status === 'erro' && (
        <p className="disponiveis-estado">Fonte indisponível agora: {estado.mensagem}</p>
      )}
      {estado.status === 'pronto' && estado.dados.itens.length === 0 && (
        <p className="disponiveis-estado">
          Nenhuma parcela certificada encontrada nos municípios listados.
        </p>
      )}
      {estado.status === 'pronto' && estado.dados.itens.length > 0 && (
        <>
          <div className="disponiveis-grid disponiveis-grid-coluna">
            {estado.dados.itens
              .filter((item) =>
                `${item.parcela.nome} ${item.municipio} ${item.uf}`
                  .toLowerCase()
                  .includes(filtro.toLowerCase().trim()),
              )
              .map((item) => {
              const liberada = desbloqueadas.has(item.parcela.codigo)
              return (
                <button
                  key={item.parcela.codigo}
                  className="disponivel-item"
                  onClick={() => clicar(item)}
                >
                  <span className="disponivel-item-topo">
                    <strong className="recent-item-name" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>
                      {item.parcela.nome}
                    </strong>
                    <span
                      className={`badge ${/CERTIFICADA|REGISTRADA/.test(item.parcela.status) ? 'green' : ''}`}
                    >
                      {item.parcela.status}
                    </span>
                  </span>
                  <span className="recent-item-meta" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {item.municipio} / {item.uf} ·{' '}
                    {item.parcela.areaHa != null
                      ? `${num(Math.round(item.parcela.areaHa))} ha`
                      : 'área não informada'}{' '}
                    · {item.parcela.natureza}
                  </span>
                  <span className="disponivel-item-acao">
                    {liberada
                      ? 'Consultar propriedade →'
                      : `🔒 Dados completos bloqueados · desbloquear por ${CUSTO_DESBLOQUEIO} créditos`}
                  </span>
                </button>
              )
            })}
          </div>
          {estado.dados.falhas > 0 && (
            <p className="disponiveis-estado">
              {estado.dados.falhas} município(s) não responderam agora; mostrando os demais.
            </p>
          )}
        </>
      )}
      {pendente && (
        <div className="desbloqueio-fundo" role="dialog" aria-modal="true" aria-label="Desbloquear dados completos">
          <div className="desbloqueio-card">
            <button
              className="close-modal"
              onClick={() => setPendente(null)}
              aria-label="Fechar"
            >
              ×
            </button>
            <span className="badge green">Dado real · SIGEF/INCRA</span>
            <h3>{pendente.parcela.nome}</h3>
            <p className="desbloqueio-meta">
              {pendente.municipio} / {pendente.uf}
              {pendente.parcela.areaHa != null &&
                ` · ${num(Math.round(pendente.parcela.areaHa))} ha`}{' '}
              · {pendente.parcela.natureza} · {pendente.parcela.status}
            </p>
            <p className="desbloqueio-texto">
              Os dados públicos você já viu. Desbloquear libera o dossiê completo da propriedade:
              titularidade e vínculos, CAR e matrícula, histórico fundiário, restrições e
              análise de crédito. Nesta demonstração, o conteúdo liberado é ilustrativo.
            </p>
            {!comprando ? (
              <>
                <div className="desbloqueio-saldos">
                  <span>
                    Seu saldo <strong>{creditos} créditos</strong>
                  </span>
                  <span>
                    Custo <strong>{CUSTO_DESBLOQUEIO} créditos</strong>
                  </span>
                  <span>
                    Saldo depois{' '}
                    <strong>{Math.max(creditos - CUSTO_DESBLOQUEIO, 0)} créditos</strong>
                  </span>
                </div>
                {creditos >= CUSTO_DESBLOQUEIO ? (
                  <button className="primary full" onClick={confirmarDesbloqueio}>
                    Desbloquear por {CUSTO_DESBLOQUEIO} créditos
                  </button>
                ) : (
                  <button className="primary full" onClick={() => setComprando(true)}>
                    Saldo insuficiente · comprar créditos
                  </button>
                )}
                <button className="desbloqueio-secundario" onClick={() => setComprando(true)}>
                  Comprar mais créditos
                </button>
              </>
            ) : (
              <>
                <div className="pacotes-creditos">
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
                <p className="desbloqueio-texto">
                  Compra demonstrativa: nenhum pagamento real é feito e os créditos entram na
                  hora, salvos só neste navegador.
                </p>
                <button className="desbloqueio-secundario" onClick={() => setComprando(false)}>
                  Voltar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
