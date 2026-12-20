import type { HistoricoChuva, Lugar } from '../types'
import { buscarJson } from './http'

interface RespostaPower {
  properties: { parameter: { PRECTOTCORR: Record<string, number> } }
}

export function historicoDePower(resposta: RespostaPower): HistoricoChuva {
  const dias = Object.entries(resposta.properties.parameter.PRECTOTCORR)
    .filter(([, valor]) => valor >= 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, chuvaMm]) => ({
      data: `${data.slice(0, 4)}-${data.slice(4, 6)}-${data.slice(6, 8)}`,
      chuvaMm,
    }))
  return {
    dias,
    totalMm: dias.reduce((soma, dia) => soma + dia.chuvaMm, 0),
    inicio: dias[0]?.data ?? '',
    fim: dias[dias.length - 1]?.data ?? '',
  }
}

function formatoPower(data: Date): string {
  return data.toISOString().slice(0, 10).replaceAll('-', '')
}

export async function buscarHistoricoChuva(lugar: Lugar, dias = 90): Promise<HistoricoChuva> {
  const fim = new Date()
  fim.setDate(fim.getDate() - 4)
  const inicio = new Date(fim)
  inicio.setDate(inicio.getDate() - (dias - 1))
  const params = new URLSearchParams({
    parameters: 'PRECTOTCORR',
    community: 'AG',
    longitude: String(lugar.longitude),
    latitude: String(lugar.latitude),
    start: formatoPower(inicio),
    end: formatoPower(fim),
    format: 'JSON',
  })
  return historicoDePower(
    await buscarJson<RespostaPower>(
      `https://power.larc.nasa.gov/api/temporal/daily/point?${params}`,
      60 * 60_000,
    ),
  )
}
