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
const INDE_ANM = 'https://geoservicos.inde.gov.br/geoserver/ANM/wms'
const INDE_DNIT = 'https://geoservicos.inde.gov.br/geoserver/DNIT/wms'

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
    cor: '#8a5f4b',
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
    cor: '#0000ff',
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
  {
    id: 'desmatamento-prodes',
    nome: 'Desmatamento anual (PRODES)',
    fonte: 'INPE/TerraBrasilis',
    cor: '#ffc300',
    servidor: INPE,
    camadas: [
      'prodes-cerrado-nb:yearly_deforestation',
      'prodes-amazon-nb:yearly_deforestation_biome',
      'prodes-caatinga-nb:yearly_deforestation',
      'prodes-mata-atlantica-nb:yearly_deforestation',
      'prodes-pantanal-nb:yearly_deforestation',
      'prodes-pampa-nb:yearly_deforestation',
    ].join(','),
  },
  {
    id: 'processos-minerarios',
    nome: 'Processos minerários ativos',
    fonte: 'ANM/INDE',
    cor: '#338dff',
    servidor: INDE_ANM,
    camadas: 'ANM:processos_minerarios_ativos',
  },
  {
    id: 'rodovias-dnit',
    nome: 'Rodovias (SNV)',
    fonte: 'DNIT/INDE',
    cor: '#ff0000',
    servidor: INDE_DNIT,
    camadas: 'DNIT:snv_202507a',
  },
  {
    id: 'autos-infracao-icmbio',
    nome: 'Autos de infração',
    fonte: 'ICMBio/INDE',
    cor: '#ad1457',
    servidor: INDE_ICMBIO,
    camadas: 'ICMBio:autos_infracao_icmbio',
  },
  {
    id: 'cavidades-naturais',
    nome: 'Cavidades naturais (cavernas)',
    fonte: 'ICMBio/INDE',
    cor: '#6d4c41',
    servidor: INDE_ICMBIO,
    camadas: 'ICMBio:canie_052026_p',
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


export async function camadaVisivelNaBbox(
  camada: CamadaGeoServer,
  bbox: [number, number, number, number],
): Promise<boolean> {
  const largura = 512
  const altura = Math.min(512, Math.max(128, Math.round((512 * (bbox[3] - bbox[1])) / (bbox[2] - bbox[0]))))
  const parametros = new URLSearchParams({
    service: 'WMS',
    version: '1.1.1',
    request: 'GetMap',
    layers: camada.camadas,
    styles: '',
    format: 'image/png',
    transparent: 'true',
    width: String(largura),
    height: String(altura),
    srs: 'EPSG:4326',
    bbox: bbox.join(','),
  })
  try {
    const resposta = await fetch(`${camada.servidor}?${parametros.toString()}`, {
      signal: AbortSignal.timeout(6000),
    })
    if (!resposta.ok) return false
    const imagem = await createImageBitmap(await resposta.blob())
    const tela = document.createElement('canvas')
    tela.width = imagem.width
    tela.height = imagem.height
    const contexto = tela.getContext('2d')
    if (!contexto) return false
    contexto.drawImage(imagem, 0, 0)
    const pixels = contexto.getImageData(0, 0, tela.width, tela.height).data
    let visiveis = 0
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 16 && ++visiveis >= 20) return true
    }
    return false
  } catch {
    return false
  }
}
