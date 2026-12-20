import type { Foco, Lugar, Queimadas } from '../types'
import { buscarTexto } from './http'

export function distanciaKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const rad = (graus: number) => (graus * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLon = rad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

export function focosDeCsv(csv: string, lugar: Lugar, raioKm: number): Foco[] {
  const linhas = csv.trim().split('\n')
  const cabecalho = linhas[0].split(',').map((coluna) => coluna.trim())
  const indice = (nome: string) => cabecalho.indexOf(nome)
  const iLat = indice('lat')
  const iLon = indice('lon')
  const iHora = indice('data_hora_gmt')
  const iSatelite = indice('satelite')
  const iMunicipio = indice('municipio')
  const iEstado = indice('estado')
  const focos: Foco[] = []
  for (const linha of linhas.slice(1)) {
    const colunas = linha.split(',')
    const latitude = Number(colunas[iLat])
    const longitude = Number(colunas[iLon])
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue
    const distancia = distanciaKm(lugar.latitude, lugar.longitude, latitude, longitude)
    if (distancia > raioKm) continue
    focos.push({
      latitude,
      longitude,
      municipio: colunas[iMunicipio]?.trim() ?? '',
      estado: colunas[iEstado]?.trim() ?? '',
      satelite: colunas[iSatelite]?.trim() ?? '',
      horarioGmt: colunas[iHora]?.trim() ?? '',
      distanciaKm: distancia,
    })
  }
  return focos.sort((a, b) => a.distanciaKm - b.distanciaKm)
}

export async function buscarQueimadas(lugar: Lugar, raioKm = 100): Promise<Queimadas> {
  for (let recuo = 0; recuo < 3; recuo++) {
    const data = new Date()
    data.setDate(data.getDate() - recuo)
    const carimbo = data.toISOString().slice(0, 10).replaceAll('-', '')
    try {
      const csv = await buscarTexto(
        `https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/focos_diario_br_${carimbo}.csv`,
      )
      const focos = focosDeCsv(csv, lugar, raioKm)
      return {
        data: data.toISOString().slice(0, 10),
        raioKm,
        focos,
        maisProximoKm: focos[0]?.distanciaKm ?? null,
      }
    } catch {
      if (recuo === 2) throw new Error('Arquivo de focos do INPE indisponível')
    }
  }
  throw new Error('Arquivo de focos do INPE indisponível')
}
