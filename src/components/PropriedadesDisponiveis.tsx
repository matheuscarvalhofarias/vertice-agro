import { num, people } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { buscarPropriedadesSigef, misturarParcelas } from '../services/sigef'
import { normalizar } from '../services/ibge'

const municipios = people.slice(0, 3).map((produtor) => ({
  personId: produtor.id,
  nome: produtor.city,
  uf: produtor.state,
}))

interface Props {
  abrirPropriedade: (personId: string, codigoParcela: string) => void
}

export function PropriedadesDisponiveis({ abrirPropriedade }: Props) {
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
    return {
      itens: misturarParcelas(grupos, 6),
      total: grupos.reduce((soma, grupo) => soma + grupo.totalMunicipio, 0),
      falhas: resultados.length - grupos.length,
    }
  }, [])

  return (
    <section className="disponiveis-card" aria-label="Propriedades disponíveis para consulta">
      <div className="disponiveis-header">
        <div>
          <h2 className="recent-title" style={{ fontSize: 15.2, lineHeight: '22.8px', fontWeight: 600, color: 'var(--text)' }}>
            Propriedades disponíveis para consulta
          </h2>
          <p className="recent-subtitle" style={{ fontSize: 12, color: 'var(--muted)' }}>
            Parcelas certificadas reais do SIGEF/INCRA
            {estado.status === 'pronto' &&
              ` · ${num(estado.dados.total)} nos municípios listados · clique para consultar`}
          </p>
        </div>
        <span className="badge green">Dado real</span>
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
          <div className="disponiveis-grid">
            {estado.dados.itens.map((item) => {
              const municipio = municipios.find(
                (candidato) =>
                  normalizar(candidato.nome) === normalizar(item.municipio) &&
                  candidato.uf === item.uf,
              )
              return (
                <button
                  key={item.parcela.codigo}
                  className="disponivel-item"
                  onClick={() => municipio && abrirPropriedade(municipio.personId, item.parcela.codigo)}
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
                  <span className="disponivel-item-acao">Consultar propriedade →</span>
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
    </section>
  )
}
