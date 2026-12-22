import type { AlertaClima, Clima } from '../types'

export const LIMITE_SECA_RAIZ = 0.15
export const LIMITE_SECA_CRITICA_RAIZ = 0.1
export const LIMITE_GEADA_C = 3
export const LIMITE_CHUVA_FORTE_MM = 30
export const LIMITE_CHUVA_CRITICA_MM = 50

function numero(valor: number, casas = 1): string {
  return valor.toFixed(casas).replace('.', ',')
}

function dataCurta(data: string): string {
  return data.split('-').reverse().slice(0, 2).join('/')
}

export function alertasDoClima(clima: Clima): AlertaClima[] {
  const alertas: AlertaClima[] = []
  if (clima.solo.raiz < LIMITE_SECA_RAIZ) {
    alertas.push({
      tipo: 'seca',
      nivel: clima.solo.raiz < LIMITE_SECA_CRITICA_RAIZ ? 'critico' : 'atencao',
      titulo: 'Alerta de seca',
      detalhe: `Umidade do solo na raiz (9–27 cm) em ${numero(clima.solo.raiz * 100)}%, abaixo do limite de ${numero(LIMITE_SECA_RAIZ * 100, 0)}%. Superfície em ${numero(clima.solo.superficie * 100)}%.`,
    })
  }
  const diaGeada = clima.previsao
    .filter((dia) => dia.temperaturaMinima != null && dia.temperaturaMinima <= LIMITE_GEADA_C)
    .sort((a, b) => (a.temperaturaMinima ?? 99) - (b.temperaturaMinima ?? 99))[0]
  if (diaGeada?.temperaturaMinima != null) {
    alertas.push({
      tipo: 'geada',
      nivel: diaGeada.temperaturaMinima <= 0 ? 'critico' : 'atencao',
      titulo: 'Risco de geada nos próximos 7 dias',
      detalhe: `Mínima prevista de ${numero(diaGeada.temperaturaMinima)}°C em ${dataCurta(diaGeada.data)}, no limite de risco para a lavoura.`,
    })
  }
  const diaChuva = [...clima.previsao].sort((a, b) => b.chuvaMm - a.chuvaMm)[0]
  if (diaChuva && diaChuva.chuvaMm >= LIMITE_CHUVA_FORTE_MM) {
    alertas.push({
      tipo: 'chuva-forte',
      nivel: diaChuva.chuvaMm >= LIMITE_CHUVA_CRITICA_MM ? 'critico' : 'atencao',
      titulo: 'Chuva forte prevista',
      detalhe: `${numero(diaChuva.chuvaMm)} mm previstos em ${dataCurta(diaChuva.data)}${diaChuva.chanceChuva != null ? `, com ${diaChuva.chanceChuva}% de chance` : ''}.`,
    })
  }
  return alertas
}
