import type { Clima, Lugar } from '../types'
import { buscarJson } from './http'

interface RespostaGeocoding {
  results?: Array<{
    name: string
    latitude: number
    longitude: number
    admin1?: string
  }>
}

const SIGLAS: Record<string, string> = {
  Acre: 'AC', Alagoas: 'AL', Amapá: 'AP', Amazonas: 'AM', Bahia: 'BA', Ceará: 'CE',
  'Distrito Federal': 'DF', 'Espírito Santo': 'ES', Goiás: 'GO', Maranhão: 'MA',
  'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS', 'Minas Gerais': 'MG', Pará: 'PA',
  Paraíba: 'PB', Paraná: 'PR', Pernambuco: 'PE', Piauí: 'PI', 'Rio de Janeiro': 'RJ',
  'Rio Grande do Norte': 'RN', 'Rio Grande do Sul': 'RS', Rondônia: 'RO', Roraima: 'RR',
  'Santa Catarina': 'SC', 'São Paulo': 'SP', Sergipe: 'SE', Tocantins: 'TO',
}

export function lugaresDeGeocoding(resposta: RespostaGeocoding): Lugar[] {
  return (resposta.results ?? []).map((item) => ({
    nome: item.name,
    estado: item.admin1 ?? '',
    uf: SIGLAS[item.admin1 ?? ''] ?? '',
    latitude: item.latitude,
    longitude: item.longitude,
  }))
}

export async function buscarLugares(termo: string): Promise<Lugar[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(termo)}&count=6&language=pt&format=json&countryCode=BR`
  return lugaresDeGeocoding(await buscarJson<RespostaGeocoding>(url))
}

interface RespostaForecast {
  current: {
    time: string
    temperature_2m: number
    relative_humidity_2m: number
    precipitation: number
    wind_speed_10m: number
  }
  hourly: {
    time: string[]
    soil_moisture_0_to_1cm: Array<number | null>
    soil_moisture_9_to_27cm: Array<number | null>
  }
  daily: {
    time: string[]
    precipitation_sum: Array<number | null>
    precipitation_probability_max: Array<number | null>
    et0_fao_evapotranspiration: Array<number | null>
    temperature_2m_min?: Array<number | null>
    temperature_2m_max?: Array<number | null>
  }
}

export function climaDeForecast(resposta: RespostaForecast): Clima {
  const horaAtual = resposta.hourly.time.findIndex((t) => t >= resposta.current.time)
  const indice = horaAtual === -1 ? resposta.hourly.time.length - 1 : horaAtual
  return {
    atual: {
      temperatura: resposta.current.temperature_2m,
      umidadeAr: resposta.current.relative_humidity_2m,
      vento: resposta.current.wind_speed_10m,
      chuvaAgora: resposta.current.precipitation,
      atualizadoEm: resposta.current.time,
    },
    previsao: resposta.daily.time.map((data, i) => ({
      data,
      chuvaMm: resposta.daily.precipitation_sum[i] ?? 0,
      chanceChuva: resposta.daily.precipitation_probability_max[i] ?? null,
      evapotranspiracao: resposta.daily.et0_fao_evapotranspiration[i] ?? null,
      temperaturaMinima: resposta.daily.temperature_2m_min?.[i] ?? null,
      temperaturaMaxima: resposta.daily.temperature_2m_max?.[i] ?? null,
    })),
    solo: {
      superficie: resposta.hourly.soil_moisture_0_to_1cm[indice] ?? 0,
      raiz: resposta.hourly.soil_moisture_9_to_27cm[indice] ?? 0,
      evapotranspiracaoHoje: resposta.daily.et0_fao_evapotranspiration[0] ?? null,
    },
  }
}

export async function buscarClima(lugar: Lugar): Promise<Clima> {
  const params = new URLSearchParams({
    latitude: String(lugar.latitude),
    longitude: String(lugar.longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m',
    hourly: 'soil_moisture_0_to_1cm,soil_moisture_9_to_27cm',
    daily:
      'precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,temperature_2m_min,temperature_2m_max',
    forecast_days: '7',
    timezone: 'America/Sao_Paulo',
  })
  return climaDeForecast(
    await buscarJson<RespostaForecast>(`https://api.open-meteo.com/v1/forecast?${params}`),
  )
}
