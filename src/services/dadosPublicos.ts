export interface HistoricoQueimadas {
  fonte: string
  atualizadoEm: string
  anos: number[]
  municipios: Record<string, Record<string, number>>
}

export interface RegistroListaSuja {
  documento: string
  empregador: string
  uf: string
  anoFiscalizacao: string
  trabalhadores: string
  inclusao: string
}

export interface ListaSuja {
  fonte: string
  atualizadoEm: string
  total: number
  registros: RegistroListaSuja[]
}

async function buscarJson<T>(arquivo: string): Promise<T> {
  const resposta = await fetch(`data/${arquivo}`)
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`)
  return (await resposta.json()) as T
}

export function buscarHistoricoQueimadas(): Promise<HistoricoQueimadas> {
  return buscarJson<HistoricoQueimadas>('queimadas-historico.json')
}

export function buscarListaSuja(): Promise<ListaSuja> {
  return buscarJson<ListaSuja>('lista-suja.json')
}

export function consultarListaSuja(
  lista: ListaSuja,
  documento: string,
): RegistroListaSuja | undefined {
  const digitos = documento.replace(/\D/g, '')
  return lista.registros.find((registro) => registro.documento === digitos)
}
