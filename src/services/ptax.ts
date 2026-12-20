import type { Dolar } from '../types'
import { buscarJson } from './http'

interface RespostaPtax {
  value: Array<{
    cotacaoCompra: number
    cotacaoVenda: number
    dataHoraCotacao: string
  }>
}

export function dolarDePtax(resposta: RespostaPtax): Dolar {
  const cotacoes = [...resposta.value].sort((a, b) =>
    a.dataHoraCotacao.localeCompare(b.dataHoraCotacao),
  )
  const ultima = cotacoes[cotacoes.length - 1]
  if (!ultima) throw new Error('Sem cotação PTAX no período')
  const anterior = cotacoes[cotacoes.length - 2]
  return {
    compra: ultima.cotacaoCompra,
    venda: ultima.cotacaoVenda,
    variacaoPct: anterior
      ? ((ultima.cotacaoVenda - anterior.cotacaoVenda) / anterior.cotacaoVenda) * 100
      : null,
    dataHora: ultima.dataHoraCotacao,
  }
}

function formatoBcb(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${mes}-${dia}-${data.getFullYear()}`
}

export async function buscarDolar(): Promise<Dolar> {
  const fim = new Date()
  const inicio = new Date(fim)
  inicio.setDate(inicio.getDate() - 10)
  const url =
    `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/` +
    `CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)` +
    `?@dataInicial='${formatoBcb(inicio)}'&@dataFinalCotacao='${formatoBcb(fim)}'` +
    `&$top=20&$format=json`
  return dolarDePtax(await buscarJson<RespostaPtax>(url))
}
