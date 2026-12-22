import type { MultiPolygon, Polygon, Position } from 'geojson'
import type { Lugar, ParcelaSigef, PropriedadeDisponivel, PropriedadesSigef } from '../types'
import { buscarJson } from './http'
import { buscarMunicipioIbge } from './ibge'

interface FeatureSigef {
  properties?: Record<string, unknown> | null
  geometry?: { type?: string; coordinates?: unknown } | null
}

interface RespostaSigef {
  numberMatched?: number
  totalFeatures?: number
  features?: FeatureSigef[]
}

function urlSigef(filtro: string, limite: number): string {
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: 'geonode:sigef_geo',
    outputFormat: 'application/json',
    count: String(limite),
    sortBy: 'area_hectares D',
    CQL_FILTER: filtro,
    propertyName:
      'nome_area,area_hectares,status,natureza,municipio_id,uf_id,parcela_codigo,geometry',
  })
  return `https://geoportal.incra.gov.br/geoserver/wfs?${parametros.toString()}`
}

export function urlParcelasSigef(municipioId: number, limite: number): string {
  return urlSigef(`municipio_id=${municipioId}`, limite)
}

export function escaparTermoCql(termo: string): string {
  return termo.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_').replaceAll("'", "''")
}

export function urlBuscaSigef(municipioId: number, termo: string, limite: number): string {
  return urlSigef(
    `municipio_id=${municipioId} AND nome_area ILIKE '%${escaparTermoCql(termo.trim())}%'`,
    limite,
  )
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

function posicoes(coordenadas: unknown, acumulado: Position[] = []): Position[] {
  if (!Array.isArray(coordenadas)) return acumulado
  if (
    coordenadas.length >= 2 &&
    typeof coordenadas[0] === 'number' &&
    typeof coordenadas[1] === 'number'
  ) {
    acumulado.push([coordenadas[0], coordenadas[1]])
    return acumulado
  }
  for (const parte of coordenadas) posicoes(parte, acumulado)
  return acumulado
}

function centroDaGeometria(geometria: Polygon | MultiPolygon): [number, number] | null {
  const pontos = posicoes(geometria.coordinates)
  if (pontos.length === 0) return null
  let minLon = Infinity
  let maxLon = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity
  for (const [lon, lat] of pontos) {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
    minLon = Math.min(minLon, lon)
    maxLon = Math.max(maxLon, lon)
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
  }
  if (!Number.isFinite(minLon)) return null
  return [(minLon + maxLon) / 2, (minLat + maxLat) / 2]
}

export function propriedadesDeGeoJson(
  resposta: RespostaSigef,
  municipio: string,
  uf: string,
): PropriedadesSigef {
  if (!Array.isArray(resposta.features)) {
    throw new Error('Resposta inesperada do SIGEF/INCRA')
  }
  const parcelas: ParcelaSigef[] = []
  resposta.features.forEach((feature, indice) => {
    const geometria = feature.geometry
    if (!geometria || (geometria.type !== 'Polygon' && geometria.type !== 'MultiPolygon')) {
      return
    }
    const poligono = geometria as Polygon | MultiPolygon
    const centro = centroDaGeometria(poligono)
    if (!centro) return
    const propriedades = feature.properties ?? {}
    const area = Number(propriedades.area_hectares)
    parcelas.push({
      codigo: texto(propriedades.parcela_codigo) || `parcela-${indice}`,
      nome: texto(propriedades.nome_area) || 'Parcela sem denominação',
      areaHa: Number.isFinite(area) && area > 0 ? area : null,
      status: texto(propriedades.status) || 'Não informado',
      natureza: texto(propriedades.natureza) || 'Não informada',
      centro,
      geometria: poligono,
    })
  })
  parcelas.sort((a, b) => (b.areaHa ?? 0) - (a.areaHa ?? 0))
  return {
    municipio,
    uf,
    totalMunicipio: resposta.numberMatched ?? resposta.totalFeatures ?? parcelas.length,
    parcelas,
  }
}

export async function buscarPropriedadesSigef(
  lugar: Pick<Lugar, 'nome' | 'uf'>,
  limite = 30,
): Promise<PropriedadesSigef> {
  const municipio = await buscarMunicipioIbge(lugar)
  const resposta = await buscarJson<RespostaSigef>(
    urlParcelasSigef(municipio.id, limite),
    60 * 60_000,
  )
  return propriedadesDeGeoJson(resposta, municipio.nome, lugar.uf)
}

export async function buscarPropriedadesSigefPorNome(
  lugar: Pick<Lugar, 'nome' | 'uf'>,
  termo: string,
  limite = 30,
): Promise<PropriedadesSigef> {
  const municipio = await buscarMunicipioIbge(lugar)
  const resposta = await buscarJson<RespostaSigef>(
    urlBuscaSigef(municipio.id, termo, limite),
    60 * 60_000,
  )
  return propriedadesDeGeoJson(resposta, municipio.nome, lugar.uf)
}

export function misturarParcelas(
  grupos: PropriedadesSigef[],
  limiteTotal: number,
): PropriedadeDisponivel[] {
  const misturadas: PropriedadeDisponivel[] = []
  const maiorGrupo = Math.max(0, ...grupos.map((grupo) => grupo.parcelas.length))
  for (let indice = 0; indice < maiorGrupo && misturadas.length < limiteTotal; indice += 1) {
    for (const grupo of grupos) {
      const parcela = grupo.parcelas[indice]
      if (!parcela || misturadas.length >= limiteTotal) continue
      misturadas.push({ municipio: grupo.municipio, uf: grupo.uf, parcela })
    }
  }
  return misturadas
}
