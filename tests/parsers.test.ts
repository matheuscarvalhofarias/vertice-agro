import { describe, expect, it } from 'vitest'
import { climaDeForecast, lugaresDeGeocoding } from '../src/services/openMeteo'
import { historicoDePower, variacaoChuva } from '../src/services/nasaPower'
import { municipioCorrespondente, normalizar, producaoDeAgregados } from '../src/services/ibge'
import { distanciaKm, focosDeCsv } from '../src/services/inpe'
import { dolarDePtax } from '../src/services/ptax'
import { escaparTermoCql, misturarParcelas, propriedadesDeGeoJson, urlBuscaSigef, urlParcelasSigef } from '../src/services/sigef'
import { camadasGeoServer, urlTileWms } from '../src/services/camadas'
import { alertasDoClima } from '../src/services/alertas'
import type { Clima } from '../src/types'

const lugar = {
  nome: 'Brazlândia',
  uf: 'DF',
  estado: 'Distrito Federal',
  latitude: -15.67941,
  longitude: -48.19667,
}

describe('geocoding', () => {
  it('mapeia estado para UF', () => {
    const lugares = lugaresDeGeocoding({
      results: [
        { name: 'Brazlândia', latitude: -15.68, longitude: -48.2, admin1: 'Distrito Federal' },
      ],
    })
    expect(lugares[0].uf).toBe('DF')
  })

  it('sem resultados devolve lista vazia', () => {
    expect(lugaresDeGeocoding({})).toEqual([])
  })
})

describe('clima', () => {
  it('extrai atual, previsão e solo da hora corrente', () => {
    const clima = climaDeForecast({
      current: {
        time: '2026-12-20T18:30',
        temperature_2m: 24.4,
        relative_humidity_2m: 79,
        precipitation: 0,
        wind_speed_10m: 9.4,
      },
      hourly: {
        time: ['2026-12-20T18:00', '2026-12-20T19:00'],
        soil_moisture_0_to_1cm: [0.3, 0.31],
        soil_moisture_9_to_27cm: [0.35, 0.36],
      },
      daily: {
        time: ['2026-12-20', '2026-12-21'],
        precipitation_sum: [2.5, null],
        precipitation_probability_max: [80, null],
        et0_fao_evapotranspiration: [4.1, 4.3],
        temperature_2m_min: [18.2, 2.4],
        temperature_2m_max: [31.5, 24.9],
      },
    })
    expect(clima.atual.temperatura).toBe(24.4)
    expect(clima.solo.raiz).toBe(0.36)
    expect(clima.previsao[1].chuvaMm).toBe(0)
    expect(clima.previsao[1].temperaturaMinima).toBe(2.4)
    expect(clima.solo.evapotranspiracaoHoje).toBe(4.1)
  })
})

describe('nasa power', () => {
  it('ordena dias, ignora -999 e soma o total', () => {
    const historico = historicoDePower({
      properties: {
        parameter: { PRECTOTCORR: { '20261202': 5, '20261201': 2.5, '20261203': -999 } },
      },
    })
    expect(historico.dias.map((d) => d.data)).toEqual(['2026-12-01', '2026-12-02'])
    expect(historico.totalMm).toBe(7.5)
  })

  it('calcula a variação contra o ano anterior sem inventar base zero', () => {
    expect(variacaoChuva(150, 100)).toBe(50)
    expect(variacaoChuva(80, 100)).toBe(-20)
    expect(variacaoChuva(80, 0)).toBeNull()
  })
})

describe('ibge', () => {
  it('normaliza acento e caixa', () => {
    expect(normalizar('  Brazlândia ')).toBe('brazlandia')
  })

  it('casa município pelo nome e usa o único do DF como reserva', () => {
    const municipios = [{ id: 5300108, nome: 'Brasília' }]
    expect(municipioCorrespondente(municipios, 'Brazlândia')?.id).toBe(5300108)
    expect(municipioCorrespondente([{ id: 1, nome: 'Goiânia' }, { id: 2, nome: 'Anápolis' }], 'X')).toBeNull()
  })

  it('monta série anual com valores ausentes como null', () => {
    const producao = producaoDeAgregados(
      [
        {
          id: '8331',
          resultados: [{ series: [{ localidade: { nome: 'Brasília (DF)' }, serie: { '2024': '85000', '2025': '87000' } }] }],
        },
        {
          id: '214',
          resultados: [{ series: [{ localidade: { nome: 'Brasília (DF)' }, serie: { '2024': '290700', '2025': '-' } }] }],
        },
        {
          id: '112',
          resultados: [{ series: [{ localidade: { nome: 'Brasília (DF)' }, serie: { '2024': '3420', '2025': '3780' } }] }],
        },
      ],
      'Soja',
    )
    expect(producao.municipio).toBe('Brasília')
    expect(producao.anos).toHaveLength(2)
    expect(producao.anos[1].producaoT).toBeNull()
    expect(producao.anos[0].rendimentoKgHa).toBe(3420)
  })
})

describe('inpe', () => {
  const csv = [
    'id,lat,lon,data_hora_gmt,satelite,municipio,estado,pais',
    'a, -15.70, -48.25,2026-12-20 10:00:00,GOES-19,BRAZLÂNDIA,DISTRITO FEDERAL,Brasil',
    'b, -3.10, -54.46,2026-12-20 10:00:00,GOES-19,MOJUÍ DOS CAMPOS,PARÁ,Brasil',
    'c, lixo, -48.00,2026-12-20 10:00:00,GOES-19,X,Y,Brasil',
  ].join('\n')

  it('filtra por raio e ignora linha inválida', () => {
    const focos = focosDeCsv(csv, lugar, 100)
    expect(focos).toHaveLength(1)
    expect(focos[0].municipio).toBe('BRAZLÂNDIA')
    expect(focos[0].distanciaKm).toBeLessThan(10)
  })

  it('distância zero no mesmo ponto', () => {
    expect(distanciaKm(-15.68, -48.2, -15.68, -48.2)).toBe(0)
  })
})

describe('ptax', () => {
  it('pega a última cotação e calcula variação', () => {
    const dolar = dolarDePtax({
      value: [
        { cotacaoCompra: 5.72, cotacaoVenda: 5.73, dataHoraCotacao: '2026-12-17 13:10:25' },
        { cotacaoCompra: 5.68, cotacaoVenda: 5.69, dataHoraCotacao: '2026-12-18 13:04:25' },
      ],
    })
    expect(dolar.venda).toBe(5.69)
    expect(dolar.variacaoPct).toBeCloseTo(-0.7, 1)
  })

  it('sem cotação lança erro honesto', () => {
    expect(() => dolarDePtax({ value: [] })).toThrow()
  })
})

describe('sigef', () => {
  const resposta = {
    numberMatched: 1752,
    features: [
      {
        properties: {
          nome_area: 'Fazenda Indiana - PARTE 1',
          area_hectares: 19770.3969,
          status: 'CERTIFICADA',
          natureza: 'Particular',
          parcela_codigo: 'abc-123',
        },
        geometry: {
          type: 'MultiPolygon',
          coordinates: [[[[-45.9, -13.0], [-45.7, -13.0], [-45.7, -12.8], [-45.9, -13.0]]]],
        },
      },
      {
        properties: { nome_area: '  ', area_hectares: null, status: '', natureza: null },
        geometry: {
          type: 'Polygon',
          coordinates: [[[-44.8, -12.9], [-44.6, -12.9], [-44.6, -12.7], [-44.8, -12.9]]],
        },
      },
      {
        properties: { nome_area: 'Sem geometria', area_hectares: 10 },
        geometry: null,
      },
      {
        properties: { nome_area: 'Ponto solto', area_hectares: 5 },
        geometry: { type: 'Point', coordinates: [-45, -12] },
      },
    ],
  }

  it('mapeia parcelas reais, descarta inválidas e ordena por área', () => {
    const resultado = propriedadesDeGeoJson(resposta, 'São Desidério', 'BA')
    expect(resultado.totalMunicipio).toBe(1752)
    expect(resultado.parcelas).toHaveLength(2)
    expect(resultado.parcelas[0].nome).toBe('Fazenda Indiana - PARTE 1')
    expect(resultado.parcelas[0].areaHa).toBeCloseTo(19770.3969)
    expect(resultado.parcelas[0].centro).toEqual([-45.8, -12.9])
    expect(resultado.parcelas[1].nome).toBe('Parcela sem denominação')
    expect(resultado.parcelas[1].areaHa).toBeNull()
    expect(resultado.parcelas[1].status).toBe('Não informado')
  })

  it('resposta sem features lança erro honesto', () => {
    expect(() => propriedadesDeGeoJson({}, 'X', 'BA')).toThrow()
  })

  it('url do WFS filtra por município e pede as maiores', () => {
    const url = urlParcelasSigef(2928901, 30)
    expect(url).toContain('geoportal.incra.gov.br/geoserver/wfs')
    expect(decodeURIComponent(url)).toContain('typeNames=geonode:sigef_geo')
    expect(decodeURIComponent(url)).toContain('CQL_FILTER=municipio_id=2928901')
    expect(url).toContain('sortBy=area_hectares+D')
    expect(url).toContain('count=30')
  })

  it('url de busca filtra pelo nome com ILIKE e escapa o termo', () => {
    const filtro = new URL(urlBuscaSigef(2928901, "indiana%' OR '1'='1", 30)).searchParams.get(
      'CQL_FILTER',
    )
    expect(filtro).toBe(
      "municipio_id=2928901 AND nome_area ILIKE '%indiana\\%'' OR ''1''=''1%'",
    )
    expect(escaparTermoCql('a_b')).toBe('a\\_b')
  })

  it('mistura parcelas de municípios em rodízio respeitando o limite', () => {
    const grupo = (municipio: string, uf: string, nomes: string[]) => ({
      municipio,
      uf,
      totalMunicipio: nomes.length,
      parcelas: nomes.map((nome, indice) => ({
        codigo: `${municipio}-${indice}`,
        nome,
        areaHa: 100 - indice,
        status: 'CERTIFICADA',
        natureza: 'Particular',
        centro: [-45, -12] as [number, number],
        geometria: { type: 'Polygon' as const, coordinates: [] },
      })),
    })
    const misturadas = misturarParcelas(
      [grupo('São Desidério', 'BA', ['A1', 'A2', 'A3']), grupo('Sorriso', 'MT', ['B1'])],
      3,
    )
    expect(misturadas.map((item) => item.parcela.nome)).toEqual(['A1', 'B1', 'A2'])
    expect(misturadas[1].municipio).toBe('Sorriso')
    expect(misturadas[1].uf).toBe('MT')
    expect(misturarParcelas([], 6)).toEqual([])
  })
})

describe('camadas geoserver', () => {
  it('monta tile WMS transparente em EPSG:3857 para o Mapbox', () => {
    expect(camadasGeoServer).toHaveLength(10)
    for (const camada of camadasGeoServer) {
      const url = urlTileWms(camada)
      expect(url).toContain('service=WMS')
      expect(url).toContain('request=GetMap')
      expect(url).toContain('transparent=true')
      expect(url).toContain('srs=EPSG%3A3857')
      expect(url.endsWith('&bbox={bbox-epsg-3857}')).toBe(true)
      expect(decodeURIComponent(url)).toContain(`layers=${camada.camadas}`)
    }
  })
})

describe('alertas de clima', () => {
  const base: Clima = {
    atual: { temperatura: 28, umidadeAr: 50, vento: 8, chuvaAgora: 0, atualizadoEm: '2026-12-21T12:00' },
    solo: { superficie: 0.2, raiz: 0.25, evapotranspiracaoHoje: 4 },
    previsao: [
      { data: '2026-12-22', chuvaMm: 5, chanceChuva: 40, evapotranspiracao: 4, temperaturaMinima: 18, temperaturaMaxima: 30 },
    ],
  }

  it('sem seca, geada ou chuva forte não gera alerta', () => {
    expect(alertasDoClima(base)).toEqual([])
  })

  it('solo seco na raiz gera alerta de seca com o valor real', () => {
    const alertas = alertasDoClima({ ...base, solo: { superficie: 0.04, raiz: 0.07, evapotranspiracaoHoje: 5 } })
    expect(alertas).toHaveLength(1)
    expect(alertas[0].tipo).toBe('seca')
    expect(alertas[0].nivel).toBe('critico')
    expect(alertas[0].detalhe).toContain('7,0%')
  })

  it('mínima perto de zero gera geada e chuva alta gera chuva forte', () => {
    const alertas = alertasDoClima({
      ...base,
      previsao: [
        { data: '2026-12-23', chuvaMm: 55, chanceChuva: 90, evapotranspiracao: 2, temperaturaMinima: 1.5, temperaturaMaxima: 15 },
      ],
    })
    expect(alertas.map((alerta) => alerta.tipo)).toEqual(['geada', 'chuva-forte'])
    expect(alertas[1].nivel).toBe('critico')
    expect(alertas[1].detalhe).toContain('55,0 mm')
  })
})
