import type { MultiPolygon, Polygon } from 'geojson'

export interface Lugar {
  nome: string
  uf: string
  estado: string
  latitude: number
  longitude: number
}

export interface ClimaAtual {
  temperatura: number
  umidadeAr: number
  vento: number
  chuvaAgora: number
  atualizadoEm: string
}

export interface DiaPrevisao {
  data: string
  chuvaMm: number
  chanceChuva: number | null
  evapotranspiracao: number | null
  temperaturaMinima: number | null
  temperaturaMaxima: number | null
}

export interface AlertaClima {
  tipo: 'seca' | 'geada' | 'chuva-forte'
  nivel: 'atencao' | 'critico'
  titulo: string
  detalhe: string
}

export interface Solo {
  superficie: number
  raiz: number
  evapotranspiracaoHoje: number | null
}

export interface Clima {
  atual: ClimaAtual
  previsao: DiaPrevisao[]
  solo: Solo
}

export interface DiaChuva {
  data: string
  chuvaMm: number
}

export interface HistoricoChuva {
  dias: DiaChuva[]
  totalMm: number
  inicio: string
  fim: string
}

export interface ComparacaoChuva {
  atual: HistoricoChuva
  anterior: HistoricoChuva | null
  variacaoPct: number | null
}

export interface AnoProducao {
  ano: number
  areaPlantadaHa: number | null
  producaoT: number | null
  rendimentoKgHa: number | null
}

export interface Producao {
  municipio: string
  cultura: string
  anos: AnoProducao[]
}

export interface Foco {
  latitude: number
  longitude: number
  municipio: string
  estado: string
  satelite: string
  horarioGmt: string
  distanciaKm: number
}

export interface Queimadas {
  data: string
  raioKm: number
  focos: Foco[]
  maisProximoKm: number | null
}

export interface Dolar {
  compra: number
  venda: number
  variacaoPct: number | null
  dataHora: string
}

export interface ParcelaSigef {
  codigo: string
  nome: string
  areaHa: number | null
  status: string
  natureza: string
  centro: [number, number]
  geometria: Polygon | MultiPolygon
}

export interface PropriedadesSigef {
  municipio: string
  uf: string
  totalMunicipio: number
  parcelas: ParcelaSigef[]
}

export interface PropriedadeDisponivel {
  municipio: string
  uf: string
  parcela: ParcelaSigef
}
