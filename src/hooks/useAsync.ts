import { useEffect, useState } from 'react'

export type EstadoAsync<T> =
  | { status: 'carregando' }
  | { status: 'pronto'; dados: T }
  | { status: 'erro'; mensagem: string }

export function useAsync<T>(buscar: () => Promise<T>, dependencias: unknown[]): EstadoAsync<T> {
  const [estado, setEstado] = useState<EstadoAsync<T>>({ status: 'carregando' })

  useEffect(() => {
    let ativo = true
    setEstado({ status: 'carregando' })
    buscar()
      .then((dados) => {
        if (ativo) setEstado({ status: 'pronto', dados })
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setEstado({
            status: 'erro',
            mensagem: erro instanceof Error ? erro.message : 'Fonte indisponível agora',
          })
        }
      })
    return () => {
      ativo = false
    }
  }, dependencias)

  return estado
}
