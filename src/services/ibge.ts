import type { AnoProducao, Lugar, Producao } from '../types'
import { buscarJson } from './http'

export const CULTURAS = [
  { id: 40124, nome: 'Soja' },
  { id: 40122, nome: 'Milho' },
  { id: 40139, nome: 'Café' },
  { id: 40106, nome: 'Cana-de-açúcar' },
  { id: 40102, nome: 'Arroz' },
  { id: 40112, nome: 'Feijão' },
  { id: 40099, nome: 'Algodão herbáceo' },
  { id: 40119, nome: 'Mandioca' },
  { id: 40151, nome: 'Laranja' },
  { id: 40127, nome: 'Trigo' },
] as const

interface MunicipioIbge {
  id: number
  nome: string
}

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function municipioCorrespondente(
  municipios: MunicipioIbge[],
  nome: string,
): MunicipioIbge | null {
  const alvo = normalizar(nome)
  return (
    municipios.find((m) => normalizar(m.nome) === alvo) ??
    (municipios.length === 1 ? municipios[0] : null)
  )
}

interface RespostaAgregado {
  id: string
  resultados: Array<{
    series: Array<{
      localidade: { nome: string }
      serie: Record<string, string>
    }>
  }>
}

function numero(valor: string | undefined): number | null {
  if (!valor || valor === '-' || valor === '...' || valor === 'X') return null
  const convertido = Number(valor)
  return Number.isFinite(convertido) ? convertido : null
}

export function producaoDeAgregados(resposta: RespostaAgregado[], cultura: string): Producao {
  const porVariavel = new Map(resposta.map((item) => [item.id, item]))
  const serieDe = (variavel: string) =>
    porVariavel.get(variavel)?.resultados[0]?.series[0]?.serie ?? {}
  const area = serieDe('8331')
  const producao = serieDe('214')
  const rendimento = serieDe('112')
  const anos = [...new Set([...Object.keys(area), ...Object.keys(producao)])]
    .sort()
    .map(
      (ano): AnoProducao => ({
        ano: Number(ano),
        areaPlantadaHa: numero(area[ano]),
        producaoT: numero(producao[ano]),
        rendimentoKgHa: numero(rendimento[ano]),
      }),
    )
  const municipio =
    resposta[0]?.resultados[0]?.series[0]?.localidade.nome.replace(/\s*\([A-Z]{2}\)$/, '') ?? ''
  return { municipio, cultura, anos }
}

export async function buscarMunicipioIbge(
  lugar: Pick<Lugar, 'nome' | 'uf'>,
): Promise<MunicipioIbge> {
  if (!lugar.uf) throw new Error('Não identifiquei a UF deste lugar')
  const municipios = await buscarJson<MunicipioIbge[]>(
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${lugar.uf}/municipios`,
    24 * 60 * 60_000,
  )
  const municipio = municipioCorrespondente(municipios, lugar.nome)
  if (!municipio) throw new Error(`${lugar.nome} não é município do IBGE`)
  return municipio
}

export async function buscarProducao(lugar: Lugar, culturaId: number): Promise<Producao> {
  const municipio = await buscarMunicipioIbge(lugar)
  const cultura = CULTURAS.find((c) => c.id === culturaId)?.nome ?? ''
  const url =
    `https://servicodados.ibge.gov.br/api/v3/agregados/5457/periodos/-10` +
    `/variaveis/8331%7C214%7C112?localidades=N6%5B${municipio.id}%5D` +
    `&classificacao=782%5B${culturaId}%5D`
  return producaoDeAgregados(await buscarJson<RespostaAgregado[]>(url, 60 * 60_000), cultura)
}
