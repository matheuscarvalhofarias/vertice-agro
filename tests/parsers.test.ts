import { describe, expect, it } from 'vitest'
import { climaDeForecast, lugaresDeGeocoding } from '../src/services/openMeteo'
import { historicoDePower } from '../src/services/nasaPower'
import { municipioCorrespondente, normalizar, producaoDeAgregados } from '../src/services/ibge'
import { distanciaKm, focosDeCsv } from '../src/services/inpe'
import { dolarDePtax } from '../src/services/ptax'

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
      },
    })
    expect(clima.atual.temperatura).toBe(24.4)
    expect(clima.solo.raiz).toBe(0.36)
    expect(clima.previsao[1].chuvaMm).toBe(0)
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
