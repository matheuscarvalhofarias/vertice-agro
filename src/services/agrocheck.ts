import { money, num, type Produtor } from '../data/poc'

export interface ItemAgrocheck {
  titulo: string
  resultado: string
  detalhe: string
  arquivo: string
  nivel: 'ok' | 'atencao' | 'risco'
}

function semente(texto: string): number {
  let valor = 2166136261
  for (let i = 0; i < texto.length; i++) {
    valor ^= texto.charCodeAt(i)
    valor = Math.imul(valor, 16777619)
  }
  return valor >>> 0
}

function gerador(inicial: number) {
  let estado = inicial || 1
  return () => {
    estado = Math.imul(estado ^ (estado >>> 15), 2246822507)
    estado = Math.imul(estado ^ (estado >>> 13), 3266489909)
    return ((estado ^= estado >>> 16) >>> 0) / 4294967296
  }
}

export function simularAgrocheck(person: Produtor): ItemAgrocheck[] {
  const aleatorio = gerador(semente(person.id))
  const inteiro = (minimo: number, maximo: number) =>
    minimo + Math.floor(aleatorio() * (maximo - minimo + 1))
  const risco = person.score < 75
  const processosPassivo = risco ? inteiro(1, 6) : inteiro(0, 2)
  const valorPassivo = processosPassivo * inteiro(18000, 240000)
  const processosAtivo = inteiro(0, 3)
  const dividaAtiva = risco && aleatorio() > 0.45 ? inteiro(12000, 380000) : 0
  const infracoes = risco ? inteiro(0, 3) : 0
  const embargoHa = infracoes > 0 && aleatorio() > 0.5 ? inteiro(3, 180) : 0
  const socios = inteiro(1, 5)
  const protestos = risco ? inteiro(0, 4) : 0
  const ano = inteiro(2022, 2026)
  const protocolo = () =>
    `${inteiro(1000000, 9999999)}-${inteiro(10, 99)}.${ano}.8.${inteiro(10, 27)}.${inteiro(1000, 9999)}`

  return [
    {
      titulo: 'Processos · Polo passivo',
      resultado:
        processosPassivo === 0
          ? 'Nenhuma ocorrência'
          : `${processosPassivo} ocorrência(s) · ${money(valorPassivo)} em discussão`,
      detalhe:
        processosPassivo === 0
          ? 'Nenhum processo em que o produtor figure como réu nas bases consultadas.'
          : `Execuções e cobranças em ${person.city}/${person.state} e comarcas vizinhas. Processo mais recente ${protocolo()}, distribuição em ${ano}. Valores demonstrativos.`,
      arquivo: 'check-36211.svg',
      nivel: processosPassivo >= 4 ? 'risco' : processosPassivo > 0 ? 'atencao' : 'ok',
    },
    {
      titulo: 'Processos · Polo ativo',
      resultado:
        processosAtivo === 0
          ? 'Nenhum registro'
          : `${processosAtivo} ação(ões) de cobrança movidas pelo produtor`,
      detalhe:
        processosAtivo === 0
          ? 'O produtor não figura como autor em ações de cobrança nas bases consultadas.'
          : `Ações de cobrança contra compradores e arrendatários. Processo ${protocolo()}, em andamento desde ${ano}.`,
      arquivo: 'check-b9d8e.svg',
      nivel: 'ok',
    },
    {
      titulo: 'Dívida ativa da União',
      resultado: dividaAtiva === 0 ? 'Sem pendências' : `${money(dividaAtiva)} inscritos em dívida ativa`,
      detalhe:
        dividaAtiva === 0
          ? 'Nenhuma inscrição em dívida ativa federal localizada para o documento.'
          : `Inscrição ${inteiro(100000, 999999)} junto à PGFN, natureza tributária, exigibilidade suspensa por parcelamento demonstrativo.`,
      arquivo: 'check-92d2e.svg',
      nivel: dividaAtiva > 0 ? 'risco' : 'ok',
    },
    {
      titulo: 'Situação na Receita Federal',
      resultado: 'Situação cadastral ativa',
      detalhe: `Documento ${person.doc} ativo, atividade principal de produção agrícola (${person.crop.toLowerCase()}), sem baixa ou suspensão cadastral.`,
      arquivo: 'check-df8f7.svg',
      nivel: 'ok',
    },
    {
      titulo: 'DAP / CAF',
      resultado: 'Cadastro regular',
      detalhe: `Cadastro da Agricultura Familiar válido até ${inteiro(1, 28)}/${String(inteiro(1, 12)).padStart(2, '0')}/${ano + 2}, enquadramento demonstrativo.`,
      arquivo: 'check-beb6b.svg',
      nivel: 'ok',
    },
    {
      titulo: 'Trabalho escravo',
      resultado: 'Nenhum registro encontrado',
      detalhe: 'Produtor e propriedades sem inclusão na lista de empregadores autuados por trabalho análogo ao escravo.',
      arquivo: 'check-03fac.svg',
      nivel: 'ok',
    },
    {
      titulo: 'Infrações ambientais',
      resultado:
        infracoes === 0 ? 'Nenhuma ocorrência' : `${infracoes} auto(s) de infração ambiental`,
      detalhe:
        infracoes === 0
          ? 'Sem autos de infração do IBAMA ou do órgão estadual no período consultado.'
          : `Autos lavrados entre ${ano - 2} e ${ano}, multas somando ${money(infracoes * inteiro(8000, 90000))}, em fase de defesa administrativa demonstrativa.`,
      arquivo: 'check-47800.svg',
      nivel: infracoes > 0 ? 'atencao' : 'ok',
    },
    {
      titulo: 'Embargos',
      resultado: embargoHa === 0 ? '0,00 ha embargados' : `${num(embargoHa)} ha sob embargo`,
      detalhe:
        embargoHa === 0
          ? 'Nenhuma área embargada vinculada ao produtor nas bases ambientais consultadas.'
          : `Área embargada por supressão de vegetação sem autorização, termo ${inteiro(100000, 999999)}/${ano}. Exige regularização antes de novo crédito.`,
      arquivo: 'check-6d61e.svg',
      nivel: embargoHa > 0 ? 'risco' : 'ok',
    },
    {
      titulo: 'Protestos em cartório',
      resultado: protestos === 0 ? 'Nenhum protesto' : `${protestos} título(s) protestado(s)`,
      detalhe:
        protestos === 0
          ? 'Sem títulos protestados nos cartórios consultados.'
          : `Títulos somando ${money(protestos * inteiro(6000, 70000))}, protestados em ${person.city}/${person.state} entre ${ano - 1} e ${ano}.`,
      arquivo: 'check-7d7a3.svg',
      nivel: protestos > 0 ? 'atencao' : 'ok',
    },
    {
      titulo: 'Quadro societário',
      resultado: `${socios} sócio(s) cadastrado(s)`,
      detalhe: `Participação societária demonstrativa com ${socios} sócio(s), capital social de ${money(inteiro(200000, 4000000))}, sem alterações recentes no contrato.`,
      arquivo: 'check-7d7a3.svg',
      nivel: 'ok',
    },
    {
      titulo: 'Imóveis vinculados',
      resultado: `${person.farms} imóvel(is) · ${num(person.area)} ha no total`,
      detalhe: `Imóveis rurais vinculados ao documento em ${person.city}/${person.state} e região, área total demonstrativa de ${num(person.area)} ha.`,
      arquivo: 'check-36211.svg',
      nivel: 'ok',
    },
  ]
}
