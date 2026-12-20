export interface CamadaGeoServer {
  id: string
  nome: string
  fonte: string
  cor: string
  servidor: string
  camadas: string
}

const INPE = 'https://terrabrasilis.dpi.inpe.br/geoserver/wms'
const INDE_ICMBIO = 'https://geoservicos.inde.gov.br/geoserver/ICMBio/wms'

export const camadasGeoServer: CamadaGeoServer[] = [
  {
    id: 'terras-indigenas',
    nome: 'Terras indígenas',
    fonte: 'INPE/PRODES',
    cor: '#a011aa',
    servidor: INPE,
    camadas: [
      'prodes-cerrado-nb:indigenous_area_cerrado_biome',
      'prodes-amazon-nb:indigenous_area_amazon_biome',
      'prodes-caatinga-nb:indigenous_area_caatinga_biome',
      'prodes-mata-atlantica-nb:indigenous_area_mata_atlantica_biome',
      'prodes-pampa-nb:indigenous_area_pampa_biome',
      'prodes-pantanal-nb:indigenous_area_pantanal_biome',
    ].join(','),
  },
  {
    id: 'unidades-conservacao',
    nome: 'Unidades de conservação',
    fonte: 'INPE/PRODES',
    cor: '#0011ff',
    servidor: INPE,
    camadas: [
      'prodes-cerrado-nb:conservation_units_cerrado_biome',
      'prodes-amazon-nb:conservation_units_amazon_biome',
      'prodes-caatinga-nb:conservation_units_caatinga_biome',
      'prodes-mata-atlantica-nb:conservation_units_mata_atlantica_biome',
      'prodes-pampa-nb:conservation_units_pampa_biome',
      'prodes-pantanal-nb:conservation_units_pantanal_biome',
    ].join(','),
  },
  {
    id: 'desmatamento-deter',
    nome: 'Alertas de desmatamento (DETER)',
    fonte: 'INPE/TerraBrasilis',
    cor: '#e07b39',
    servidor: INPE,
    camadas: 'deter-cerrado-nb:deter_cerrado,deter-amz:deter_amz',
  },
  {
    id: 'embargos-icmbio',
    nome: 'Embargos ambientais',
    fonte: 'ICMBio/INDE',
    cor: '#388036',
    servidor: INDE_ICMBIO,
    camadas: 'ICMBio:embargos_icmbio',
  },
  {
    id: 'hidrografia',
    nome: 'Hidrografia',
    fonte: 'INPE/PRODES',
    cor: '#3388ff',
    servidor: INPE,
    camadas: [
      'prodes-cerrado-nb:hydrography',
      'prodes-amazon-nb:hydrography_biome',
      'prodes-caatinga-nb:hydrography',
      'prodes-mata-atlantica-nb:hydrography',
      'prodes-pampa-nb:hydrography',
      'prodes-pantanal-nb:hydrography',
    ].join(','),
  },
]

export function urlTileWms(camada: CamadaGeoServer): string {
  const parametros = new URLSearchParams({
    service: 'WMS',
    version: '1.1.1',
    request: 'GetMap',
    layers: camada.camadas,
    styles: '',
    format: 'image/png',
    transparent: 'true',
    width: '256',
    height: '256',
    srs: 'EPSG:3857',
  })
  return `${camada.servidor}?${parametros.toString()}&bbox={bbox-epsg-3857}`
}
