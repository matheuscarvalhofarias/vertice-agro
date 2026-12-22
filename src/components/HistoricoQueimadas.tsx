import { num } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { buscarHistoricoQueimadas } from '../services/dadosPublicos'
import { Tooltip } from './Tooltip'

interface Props {
  cidade: string
  uf: string
}

export function HistoricoQueimadas({ cidade, uf }: Props) {
  const estado = useAsync(buscarHistoricoQueimadas, [])
  const serie =
    estado.status === 'pronto' ? estado.dados.municipios[`${cidade}/${uf}`] : undefined
  const anos = estado.status === 'pronto' ? estado.dados.anos : []
  const maximo = serie ? Math.max(...anos.map((ano) => serie[String(ano)] ?? 0), 1) : 1

  return (
    <div className="queimadas-historico">
      <div className="gauge-head">
        <Tooltip texto="Focos de calor detectados pelo satélite de referência do INPE no município inteiro, por ano. Foco é pixel quente, não área queimada. Dado real do BDQueimadas.">
          <span>Histórico de queimadas · {cidade}/{uf}</span>
        </Tooltip>
        <span className="badge green">Dado real</span>
      </div>
      {estado.status === 'carregando' && <p className="disponiveis-estado">Carregando histórico do INPE…</p>}
      {estado.status === 'erro' && (
        <p className="disponiveis-estado">Histórico indisponível agora: {estado.mensagem}</p>
      )}
      {estado.status === 'pronto' && !serie && (
        <p className="disponiveis-estado">Município fora da base pré-processada.</p>
      )}
      {serie && (
        <>
          <div className="queimadas-barras" role="img" aria-label={`Focos de queimada por ano em ${cidade}: ${anos.map((ano) => `${ano} ${serie[String(ano)] ?? 0}`).join(', ')}`}>
            {anos.map((ano) => {
              const valor = serie[String(ano)] ?? 0
              return (
                <div className="queimadas-ano" key={ano}>
                  <strong>{num(valor)}</strong>
                  <div className="queimadas-trilho">
                    <div
                      className="queimadas-barra"
                      style={{ height: `${Math.max((valor / maximo) * 100, 3)}%` }}
                    />
                  </div>
                  <span>{ano}</span>
                </div>
              )
            })}
          </div>
          <p className="queimadas-fonte">
            Focos no município por ano · {estado.status === 'pronto' ? estado.dados.fonte : ''}
          </p>
        </>
      )}
    </div>
  )
}
