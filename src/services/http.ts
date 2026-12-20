const cache = new Map<string, { expira: number; dados: unknown }>()

export async function buscarJson<T>(url: string, cacheMs = 5 * 60_000): Promise<T> {
  const guardado = cache.get(url)
  if (guardado && guardado.expira > Date.now()) return guardado.dados as T
  const resposta = await buscar(url)
  const dados = (await resposta.json()) as T
  cache.set(url, { expira: Date.now() + cacheMs, dados })
  return dados
}

export async function buscarTexto(url: string, cacheMs = 30 * 60_000): Promise<string> {
  const guardado = cache.get(url)
  if (guardado && guardado.expira > Date.now()) return guardado.dados as string
  const resposta = await buscar(url)
  const dados = await resposta.text()
  cache.set(url, { expira: Date.now() + cacheMs, dados })
  return dados
}

async function buscar(url: string): Promise<Response> {
  const controle = new AbortController()
  const temporizador = setTimeout(() => controle.abort(), 15_000)
  try {
    const resposta = await fetch(url, { signal: controle.signal })
    if (!resposta.ok) throw new Error(`Fonte respondeu ${resposta.status}`)
    return resposta
  } finally {
    clearTimeout(temporizador)
  }
}
