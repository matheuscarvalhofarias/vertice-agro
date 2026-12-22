import { useContagem } from '../hooks/useContagem'

interface Props {
  valor: number
  formatar?: (valor: number) => string
  duracaoMs?: number
}

export function NumeroAnimado({ valor, formatar, duracaoMs }: Props) {
  const atual = useContagem(valor, duracaoMs)
  return <>{formatar ? formatar(atual) : Math.round(atual).toLocaleString('pt-BR')}</>
}

export function BarraAnimada({ valor, cor }: { valor: number; cor: string }) {
  const atual = useContagem(valor)
  return <i style={{ width: `${atual}%`, background: cor }} />
}
