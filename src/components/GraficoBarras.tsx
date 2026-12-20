interface Ponto {
  rotulo: string
  valor: number | null
  titulo: string
}

export function GraficoBarras({
  pontos,
  cor = '#2f7bff',
  altura = 72,
}: {
  pontos: Ponto[]
  cor?: string
  altura?: number
}) {
  const maximo = Math.max(...pontos.map((p) => p.valor ?? 0), 0.01)
  const larguraBarra = 100 / Math.max(pontos.length, 1)
  return (
    <div>
      <svg
        viewBox={`0 0 100 ${altura}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: altura }}
        role="img"
        aria-label="Gráfico de barras"
      >
        {pontos.map((ponto, i) => {
          const alturaBarra = ((ponto.valor ?? 0) / maximo) * (altura - 4)
          return (
            <rect
              key={i}
              x={i * larguraBarra + larguraBarra * 0.15}
              y={altura - alturaBarra}
              width={larguraBarra * 0.7}
              height={Math.max(alturaBarra, ponto.valor ? 1 : 0)}
              rx={0.6}
              fill={cor}
            >
              <title>{ponto.titulo}</title>
            </rect>
          )
        })}
      </svg>
      <div className="flex text-[10px] text-neutral-400">
        {pontos.map((ponto, i) => (
          <span key={i} className="relative h-4 flex-1">
            {ponto.rotulo && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                {ponto.rotulo}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
