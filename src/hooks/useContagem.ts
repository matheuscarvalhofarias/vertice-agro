import { useEffect, useRef, useState } from 'react'

export function useContagem(valor: number, duracaoMs = 900): number {
  const [atual, setAtual] = useState(0)
  const anteriorRef = useRef(0)

  useEffect(() => {
    const inicio = anteriorRef.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || inicio === valor) {
      anteriorRef.current = valor
      setAtual(valor)
      return
    }
    let quadro = 0
    const comeco = performance.now()
    const passo = (agora: number) => {
      const progresso = Math.min((agora - comeco) / duracaoMs, 1)
      const suavizado = 1 - (1 - progresso) ** 3
      const corrente = inicio + (valor - inicio) * suavizado
      anteriorRef.current = corrente
      setAtual(corrente)
      if (progresso < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor, duracaoMs])

  return atual
}
