import type { ReactNode } from 'react'

interface Props {
  texto: string
  children: ReactNode
  classe?: string
}

export function Tooltip({ texto, children, classe }: Props) {
  return (
    <span
      className={`tooltip ${classe ?? ''}`}
      data-tooltip={texto}
      tabIndex={0}
      role="note"
      aria-label={texto}
    >
      {children}
    </span>
  )
}
