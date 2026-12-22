import { useState } from 'react'
import type { Produtor } from '../data/poc'
import { useAsync, type EstadoAsync } from '../hooks/useAsync'
import { CULTURAS, buscarProducao } from '../services/ibge'
import { buscarComparacaoChuva } from '../services/nasaPower'
import { alertasDoClima } from '../services/alertas'
import { buscarClima } from '../services/openMeteo'
import { buscarDolar } from '../services/ptax'
import type { Lugar } from '../types'
import { GraficoBarras } from './GraficoBarras'

function Corpo<T>({ estado, children }: { estado: EstadoAsync<T>; children: (dados: T) => React.ReactNode }) {
  if (estado.status === 'carregando') return <p>Carregando dado real…</p>
  if (estado.status === 'erro') return <p>Fonte indisponível agora: {estado.mensagem}</p>
  return <>{children(estado.dados)}</>
}

function Fonte({ texto }: { texto: string }) {
  return (
    <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
      Fonte: {texto}
    </p>
  )
}

function ClimaSolo({ lugar }: { lugar: Lugar }) {
  const estado = useAsync(() => buscarClima(lugar), [lugar.latitude, lugar.longitude])
  return (
    <div>
      <h2 className="section-title left">Clima e solo agora · {lugar.nome} / {lugar.uf}</h2>
      <Corpo estado={estado}>
        {(clima) => (
          <div>
            {alertasDoClima(clima).length > 0 ? (
              <div className="alertas-clima" role="alert">
                {alertasDoClima(clima).map((alerta) => (
                  <div key={alerta.tipo} className={`alerta-clima ${alerta.nivel}`}>
                    <strong>{alerta.titulo}</strong>
                    <span>{alerta.detalhe}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="sem-alerta-clima">
                Sem alerta de seca, geada ou chuva forte para os próximos 7 dias.
              </p>
            )}
            <div className="environment-stats">
              <div>
                <strong>{clima.atual.temperatura.toFixed(1).replace('.', ',')}°C</strong>
                <span>Temperatura · umidade do ar {clima.atual.umidadeAr}%</span>
              </div>
              <div>
                <strong>{(clima.solo.superficie * 100).toFixed(1).replace('.', ',')}%</strong>
                <span>Umidade do solo · superfície</span>
              </div>
              <div>
                <strong>{(clima.solo.raiz * 100).toFixed(1).replace('.', ',')}%</strong>
                <span>Umidade do solo · raiz (9–27 cm)</span>
              </div>
              <div>
                <strong>
                  {clima.solo.evapotranspiracaoHoje == null
                    ? '—'
                    : `${clima.solo.evapotranspiracaoHoje.toFixed(1).replace('.', ',')} mm`}
                </strong>
                <span>Evapotranspiração hoje</span>
              </div>
            </div>
            <h2 className="section-title left">Chuva prevista · próximos 7 dias</h2>
            <GraficoBarras
              pontos={clima.previsao.map((dia) => ({
                rotulo: dia.data.slice(8, 10) + '/' + dia.data.slice(5, 7),
                valor: dia.chuvaMm,
                titulo: `${dia.data.split('-').reverse().join('/')}: ${dia.chuvaMm.toFixed(1)} mm${dia.temperaturaMinima != null ? ` · mínima ${dia.temperaturaMinima.toFixed(1).replace('.', ',')}°C` : ''}`,
              }))}
            />
          </div>
        )}
      </Corpo>
      <Fonte texto="Open-Meteo · previsão e umidade do solo" />
    </div>
  )
}

function Historico({ lugar }: { lugar: Lugar }) {
  const estado = useAsync(() => buscarComparacaoChuva(lugar, 90), [lugar.latitude, lugar.longitude])
  return (
    <div>
      <h2 className="section-title left">Histórico de chuva · últimos 90 dias</h2>
      <Corpo estado={estado}>
        {({ atual, anterior, variacaoPct }) => (
          <div>
            <p>
              <strong>{atual.totalMm.toFixed(1).replace('.', ',')} mm</strong> acumulados de{' '}
              {atual.inicio.split('-').reverse().join('/')} a{' '}
              {atual.fim.split('-').reverse().join('/')}
            </p>
            {anterior ? (
              <p className="comparacao-chuva">
                Mesmo período do ano anterior:{' '}
                <strong>{anterior.totalMm.toFixed(1).replace('.', ',')} mm</strong>
                {variacaoPct != null && (
                  <>
                    {' · '}
                    <strong className={variacaoPct >= 0 ? 'chuva-mais' : 'chuva-menos'}>
                      {variacaoPct >= 0 ? '↑' : '↓'}{' '}
                      {Math.abs(variacaoPct).toFixed(1).replace('.', ',')}%
                    </strong>{' '}
                    {variacaoPct >= 0 ? 'mais chuva que no ano passado' : 'menos chuva que no ano passado'}
                  </>
                )}
              </p>
            ) : (
              <p className="comparacao-chuva">
                Comparação com o ano anterior indisponível agora na NASA POWER.
              </p>
            )}
            <GraficoBarras
              cor="#00bc7d"
              pontos={atual.dias.map((dia, i) => ({
                rotulo: i % 15 === 0 ? dia.data.slice(8, 10) + '/' + dia.data.slice(5, 7) : '',
                valor: dia.chuvaMm,
                titulo: `${dia.data.split('-').reverse().join('/')}: ${dia.chuvaMm.toFixed(1)} mm`,
              }))}
            />
          </div>
        )}
      </Corpo>
      <Fonte texto="NASA POWER · agroclima histórico" />
    </div>
  )
}

function Producao({ lugar }: { lugar: Lugar }) {
  const [culturaId, setCulturaId] = useState<number>(CULTURAS[0].id)
  const estado = useAsync(
    () => buscarProducao(lugar, culturaId),
    [lugar.nome, lugar.uf, culturaId],
  )
  return (
    <div>
      <div className="deforest-head">
        <h2>Produção agrícola · IBGE</h2>
        <select
          aria-label="Cultura"
          value={culturaId}
          onChange={(evento) => setCulturaId(Number(evento.target.value))}
        >
          {CULTURAS.map((cultura) => (
            <option key={cultura.id} value={cultura.id}>
              {cultura.nome}
            </option>
          ))}
        </select>
      </div>
      <Corpo estado={estado}>
        {(producao) => {
          const ultimo = [...producao.anos].reverse().find((ano) => ano.producaoT != null)
          return (
            <div>
              <p>
                {producao.cultura} em {producao.municipio}
                {ultimo
                  ? `: ${ultimo.producaoT?.toLocaleString('pt-BR')} t em ${ultimo.ano}`
                  : ': sem produção registrada na série'}
              </p>
              <GraficoBarras
                cor="#18181b"
                pontos={producao.anos.map((ano) => ({
                  rotulo: String(ano.ano).slice(2),
                  valor: ano.producaoT,
                  titulo: `${ano.ano}: ${ano.producaoT?.toLocaleString('pt-BR') ?? 'sem dado'} t`,
                }))}
              />
            </div>
          )
        }}
      </Corpo>
      <Fonte texto="IBGE · Produção Agrícola Municipal (PAM)" />
    </div>
  )
}

function Dolar() {
  const estado = useAsync(() => buscarDolar(), [])
  return (
    <div>
      <h2 className="section-title left">Dólar PTAX</h2>
      <Corpo estado={estado}>
        {(dolar) => (
          <p>
            <strong>R$ {dolar.venda.toFixed(4).replace('.', ',')}</strong> venda · R${' '}
            {dolar.compra.toFixed(4).replace('.', ',')} compra
            {dolar.variacaoPct != null
              ? ` · ${dolar.variacaoPct >= 0 ? '↑' : '↓'} ${Math.abs(dolar.variacaoPct).toFixed(2)}% no período`
              : ''}
          </p>
        )}
      </Corpo>
      <Fonte texto="Banco Central · PTAX" />
    </div>
  )
}

export function DadosReais({ person, lugar }: { person: Produtor; lugar: Lugar }) {
  return (
    <div>
      <div className="panel-callout">
        <h3>Dados reais do município do produtor</h3>
        <p>
          Clima, solo, chuva e produção de {person.city} / {person.state} vêm de APIs públicas
          oficiais, e os focos de queimada estão no mapa ao lado. O restante do dossiê segue como
          POC demonstrativa.
        </p>
      </div>
      <div className="dados-reais-grid">
        <ClimaSolo lugar={lugar} />
        <Historico lugar={lugar} />
        <Producao lugar={lugar} />
        <Dolar />
      </div>
    </div>
  )
}
