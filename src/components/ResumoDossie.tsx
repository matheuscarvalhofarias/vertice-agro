import { money, num, type Produtor } from '../data/poc'
import { useAsync } from '../hooks/useAsync'
import { alertasDoClima } from '../services/alertas'
import { buscarComparacaoChuva } from '../services/nasaPower'
import { buscarClima } from '../services/openMeteo'
import type { Lugar, ParcelaSigef } from '../types'
import type { MapaRelatorio } from './MapaQueimadas'

interface Props {
  person: Produtor
  parcela: ParcelaSigef | null
  totalMunicipio: number | null
  lugar: Lugar | null
  mapa: MapaRelatorio | null
}

function decimal(valor: number, casas = 1): string {
  return valor.toFixed(casas).replace('.', ',')
}

function escalaDoMapa(bbox: [number, number, number, number]) {
  const latitudeCentro = ((bbox[1] + bbox[3]) / 2) * (Math.PI / 180)
  const larguraKm = (bbox[2] - bbox[0]) * 111.32 * Math.cos(latitudeCentro)
  const alvoKm = larguraKm / 4
  const potencia = 10 ** Math.floor(Math.log10(alvoKm))
  const segmentoKm = [1, 2, 5, 10].map((fator) => fator * potencia).reduce((melhor, atual) =>
    Math.abs(atual - alvoKm) < Math.abs(melhor - alvoKm) ? atual : melhor,
  )
  const rotulo = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${decimal(km, km % 1 === 0 ? 0 : 1)} km`)
  return {
    larguraPct: (segmentoKm / larguraKm) * 100,
    rotulos: ['0', rotulo(segmentoKm), rotulo(segmentoKm * 2)],
  }
}

function ClimaResumo({ lugar }: { lugar: Lugar }) {
  const clima = useAsync(() => buscarClima(lugar), [lugar.latitude, lugar.longitude])
  const chuva = useAsync(
    () => buscarComparacaoChuva(lugar, 90),
    [lugar.latitude, lugar.longitude],
  )
  return (
    <>
      <h2>Clima e solo · {lugar.nome} / {lugar.uf} (dado real)</h2>
      {clima.status === 'carregando' && <p>Carregando clima da Open-Meteo…</p>}
      {clima.status === 'erro' && <p>Clima indisponível agora: {clima.mensagem}</p>}
      {clima.status === 'pronto' && (
        <>
          <dl>
            <div>
              <dt>Temperatura agora</dt>
              <dd>
                {decimal(clima.dados.atual.temperatura)}°C · umidade do ar{' '}
                {clima.dados.atual.umidadeAr}%
              </dd>
            </div>
            <div>
              <dt>Umidade do solo</dt>
              <dd>
                superfície {decimal(clima.dados.solo.superficie * 100)}% · raiz (9–27 cm){' '}
                {decimal(clima.dados.solo.raiz * 100)}%
              </dd>
            </div>
            <div>
              <dt>Chuva prevista em 7 dias</dt>
              <dd>
                {decimal(
                  clima.dados.previsao.reduce((soma, dia) => soma + dia.chuvaMm, 0),
                )}{' '}
                mm no total
              </dd>
            </div>
          </dl>
          {alertasDoClima(clima.dados).map((alerta) => (
            <p key={alerta.tipo}>
              <strong>{alerta.titulo}:</strong> {alerta.detalhe}
            </p>
          ))}
        </>
      )}
      <h2>Chuva histórica · NASA POWER (dado real)</h2>
      {chuva.status === 'carregando' && <p>Carregando histórico da NASA POWER…</p>}
      {chuva.status === 'erro' && <p>Histórico indisponível agora: {chuva.mensagem}</p>}
      {chuva.status === 'pronto' && (
        <p>
          {decimal(chuva.dados.atual.totalMm)} mm nos últimos 90 dias (
          {chuva.dados.atual.inicio.split('-').reverse().join('/')} a{' '}
          {chuva.dados.atual.fim.split('-').reverse().join('/')})
          {chuva.dados.anterior
            ? `, contra ${decimal(chuva.dados.anterior.totalMm)} mm no mesmo período do ano anterior${
                chuva.dados.variacaoPct != null
                  ? ` (${chuva.dados.variacaoPct >= 0 ? '+' : ''}${decimal(chuva.dados.variacaoPct)}%)`
                  : ''
              }.`
            : '. Comparação com o ano anterior indisponível agora.'}
        </p>
      )}
    </>
  )
}

export function ResumoDossie({ person, parcela, totalMunicipio, lugar, mapa }: Props) {
  const hoje = new Date().toLocaleDateString('pt-BR')
  return (
    <section className="resumo-impressao" aria-hidden="true">
      <header>
        <h1>Vértice Agro · Dossiê do produtor</h1>
        <p>
          {person.name} · {person.city} / {person.state} · gerado em {hoje}
        </p>
        <p>
          <strong>Selo POC:</strong> produtor, score e valores financeiros são demonstrativos. As
          seções marcadas como dado real vêm de SIGEF/INCRA, Open-Meteo e NASA POWER.
        </p>
      </header>
      <h2>Produtor (POC)</h2>
      <dl>
        <div>
          <dt>Documento</dt>
          <dd>{person.doc}</dd>
        </div>
        <div>
          <dt>Cultura principal</dt>
          <dd>{person.crop}</dd>
        </div>
        <div>
          <dt>Score de risco</dt>
          <dd>
            {person.score}/100 · {person.score >= 75 ? 'Baixo risco' : 'Atenção'}
          </dd>
        </div>
        <div>
          <dt>Área total demonstrativa</dt>
          <dd>
            {num(person.area)} ha em {person.farms} propriedades
          </dd>
        </div>
        <div>
          <dt>Receita projetada</dt>
          <dd>{money(person.revenue)}</dd>
        </div>
        <div>
          <dt>Limite de referência</dt>
          <dd>{money(person.limit)}</dd>
        </div>
      </dl>
      <h2>Propriedade selecionada · SIGEF/INCRA (dado real)</h2>
      {parcela ? (
        <dl>
          <div>
            <dt>Denominação</dt>
            <dd>{parcela.nome}</dd>
          </div>
          <div>
            <dt>Município</dt>
            <dd>
              {person.city} / {person.state}
              {totalMunicipio != null
                ? ` · ${num(totalMunicipio)} parcelas certificadas no município`
                : ''}
            </dd>
          </div>
          <div>
            <dt>Área certificada</dt>
            <dd>
              {parcela.areaHa != null ? `${num(Math.round(parcela.areaHa))} ha` : 'Não informada'}
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{parcela.status}</dd>
          </div>
          <div>
            <dt>Natureza</dt>
            <dd>{parcela.natureza}</dd>
          </div>
          <div>
            <dt>Código da parcela</dt>
            <dd>{parcela.codigo}</dd>
          </div>
          <div>
            <dt>Centro aproximado</dt>
            <dd>
              {parcela.centro[1].toFixed(5)}, {parcela.centro[0].toFixed(5)}
            </dd>
          </div>
        </dl>
      ) : (
        <p>Nenhuma parcela do SIGEF selecionada ou fonte indisponível no momento da geração.</p>
      )}
      <p>
        O INCRA não publica o dono da parcela (LGPD), então a parcela acima não comprova vínculo
        com o produtor da POC.
      </p>
      <h2>Mapa da consulta · área visível no momento da geração</h2>
      {mapa ? (
        <figure className="resumo-mapa">
          <div className="resumo-mapa-quadro">
            <img src={mapa.imagem} alt="Mapa da área visível na consulta, sem os controles da tela" />
            <svg className="resumo-rosa-ventos" viewBox="0 0 44 56" aria-label="Rosa dos ventos, norte para cima" role="img">
              <polygon points="22,2 28,26 22,21 16,26" fill="#18181b" />
              <polygon points="22,54 27,32 22,36 17,32" fill="#a1a1aa" />
              <polygon points="2,28 18,24 15,28 18,32" fill="#d4d4d8" />
              <polygon points="42,28 26,24 29,28 26,32" fill="#d4d4d8" />
              <text x="22" y="14" textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff">N</text>
            </svg>
            <span className="resumo-coord resumo-coord-nw">
              {mapa.bbox[3].toFixed(4)}, {mapa.bbox[0].toFixed(4)}
            </span>
            <span className="resumo-coord resumo-coord-se">
              {mapa.bbox[1].toFixed(4)}, {mapa.bbox[2].toFixed(4)}
            </span>
            {(() => {
              const escala = escalaDoMapa(mapa.bbox)
              return (
                <div className="resumo-escala" aria-label={`Escala gráfica, segmentos de ${escala.rotulos[1]}`}>
                  <div className="resumo-escala-barra">
                    <span style={{ width: `${escala.larguraPct}%` }} />
                    <span style={{ width: `${escala.larguraPct}%` }} />
                  </div>
                  <div className="resumo-escala-rotulos">
                    <span style={{ width: `${escala.larguraPct}%` }}>{escala.rotulos[0]}</span>
                    <span style={{ width: `${escala.larguraPct}%` }}>{escala.rotulos[1]}</span>
                    <span>{escala.rotulos[2]}</span>
                  </div>
                </div>
              )
            })()}
          </div>
          <figcaption>
            Estilo {mapa.estilo} · zoom {decimal(mapa.zoom)} · bbox oeste {mapa.bbox[0].toFixed(5)},
            sul {mapa.bbox[1].toFixed(5)}, leste {mapa.bbox[2].toFixed(5)}, norte{' '}
            {mapa.bbox[3].toFixed(5)} · datum SIRGAS 2000 (WGS 84) · projeção Web Mercator ·
            norte para cima
          </figcaption>
          {mapa.legenda.length > 0 && (
            <>
              <p className="resumo-legenda-titulo">Legenda das camadas ativas</p>
              <ul className="resumo-legenda">
                {mapa.legenda.map((item) => (
                  <li key={item.nome}>
                    <span className="resumo-legenda-cor" style={{ background: item.cor }} />
                    {item.nome}
                    {item.detalhe ? ` · ${item.detalhe}` : ''}
                  </li>
                ))}
              </ul>
            </>
          )}
        </figure>
      ) : (
        <p>Mapa não capturado: ele ainda não tinha carregado no momento da geração.</p>
      )}
      {lugar ? (
        <ClimaResumo lugar={lugar} />
      ) : (
        <p>Clima do município indisponível no momento da geração.</p>
      )}
      <footer>
        Fontes: SIGEF/INCRA (parcelas), Open-Meteo (clima e solo), NASA POWER (chuva histórica).
        Documento gerado pelo Vértice Agro.
      </footer>
    </section>
  )
}
