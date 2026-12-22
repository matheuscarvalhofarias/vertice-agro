import type { ComparacaoChuva, HistoricoChuva, Lugar } from '../types'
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

export function variacaoChuva(atualMm: number, anteriorMm: number): number | null {
  if (!Number.isFinite(atualMm) || !Number.isFinite(anteriorMm) || anteriorMm <= 0) return null
  return ((atualMm - anteriorMm) / anteriorMm) * 100
}

function formatoPower(data: Date): string {
  return data.toISOString().slice(0, 10).replaceAll('-', '')
}

async function buscarPeriodo(lugar: Lugar, inicio: Date, fim: Date): Promise<HistoricoChuva> {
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

function periodoAtual(dias: number): { inicio: Date; fim: Date } {
  const fim = new Date()
  fim.setDate(fim.getDate() - 4)
  const inicio = new Date(fim)
  inicio.setDate(inicio.getDate() - (dias - 1))
  return { inicio, fim }
}

export async function buscarHistoricoChuva(lugar: Lugar, dias = 90): Promise<HistoricoChuva> {
  const { inicio, fim } = periodoAtual(dias)
  return buscarPeriodo(lugar, inicio, fim)
}

export async function buscarComparacaoChuva(lugar: Lugar, dias = 90): Promise<ComparacaoChuva> {
  const { inicio, fim } = periodoAtual(dias)
  const inicioAnterior = new Date(inicio)
  inicioAnterior.setFullYear(inicioAnterior.getFullYear() - 1)
  const fimAnterior = new Date(fim)
  fimAnterior.setFullYear(fimAnterior.getFullYear() - 1)
  const [atual, anterior] = await Promise.allSettled([
    buscarPeriodo(lugar, inicio, fim),
    buscarPeriodo(lugar, inicioAnterior, fimAnterior),
  ])
  if (atual.status === 'rejected') throw atual.reason
  const historicoAnterior = anterior.status === 'fulfilled' ? anterior.value : null
  return {
    atual: atual.value,
    anterior: historicoAnterior,
    variacaoPct: historicoAnterior
      ? variacaoChuva(atual.value.totalMm, historicoAnterior.totalMm)
      : null,
  }
}
