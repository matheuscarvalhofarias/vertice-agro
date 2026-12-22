import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { Lugar, ParcelaSigef, Queimadas } from '../types'
import { useAsync } from '../hooks/useAsync'
import { buscarQueimadas } from '../services/inpe'
import { camadaVisivelNaBbox, camadasGeoServer, urlTileWms } from '../services/camadas'

const TOKEN_MAPBOX = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const RAIOS_KM = [25, 50, 100, 200] as const
const ESTILOS_MAPA = [
  { id: 'escuro', nome: 'Escuro', url: 'mapbox://styles/mapbox/dark-v11' },
  { id: 'ruas', nome: 'Ruas', url: 'mapbox://styles/mapbox/streets-v12' },
  { id: 'satelite', nome: 'Satélite', url: 'mapbox://styles/mapbox/dark-v11' },
] as const
type EstiloMapa = (typeof ESTILOS_MAPA)[number]['id']

function escaparHtml(texto: string): string {
  const entidades: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return texto.replace(/[&<>"']/g, (caractere) => entidades[caractere] ?? caractere)
}

function circulo(lugar: Lugar, raioKm: number): Feature<Polygon> {
  const pontos: [number, number][] = []
  const distanciaAngular = raioKm / 6371
  const latitude = (lugar.latitude * Math.PI) / 180
  const longitude = (lugar.longitude * Math.PI) / 180
  for (let passo = 0; passo <= 96; passo++) {
    const rumo = (passo / 96) * 2 * Math.PI
    const latitudePonto = Math.asin(
      Math.sin(latitude) * Math.cos(distanciaAngular) +
        Math.cos(latitude) * Math.sin(distanciaAngular) * Math.cos(rumo),
    )
    const longitudePonto =
      longitude +
      Math.atan2(
        Math.sin(rumo) * Math.sin(distanciaAngular) * Math.cos(latitude),
        Math.cos(distanciaAngular) - Math.sin(latitude) * Math.sin(latitudePonto),
      )
    pontos.push([(longitudePonto * 180) / Math.PI, (latitudePonto * 180) / Math.PI])
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [pontos] },
  }
}

function focosGeoJson(queimadas: Queimadas): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: queimadas.focos.map((foco) => ({
      type: 'Feature',
      properties: {
        municipio: foco.municipio,
        estado: foco.estado,
        satelite: foco.satelite,
        horarioGmt: foco.horarioGmt,
        distanciaKm: foco.distanciaKm,
      },
      geometry: { type: 'Point', coordinates: [foco.longitude, foco.latitude] },
    })),
  }
}

function parcelasGeoJson(parcelas: ParcelaSigef[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: parcelas.map((parcela) => ({
      type: 'Feature',
      properties: {
        codigo: parcela.codigo,
        nome: parcela.nome,
        areaHa: parcela.areaHa,
        status: parcela.status,
        natureza: parcela.natureza,
      },
      geometry: parcela.geometria,
    })),
  }
}

function centroGeoJson(lugar: Lugar): Feature<Point> {
  return {
    type: 'Feature',
    properties: { nome: lugar.nome },
    geometry: { type: 'Point', coordinates: [lugar.longitude, lugar.latitude] },
  }
}

function enquadrar(mapa: mapboxgl.Map, lugar: Lugar, animar: boolean, raioKm: number) {
  const limites = new mapboxgl.LngLatBounds()
  for (const ponto of circulo(lugar, raioKm).geometry.coordinates[0]) {
    limites.extend(ponto as [number, number])
  }
  mapa.fitBounds(limites, { padding: 28, duration: animar ? 800 : 0 })
}

function montarCamadas(mapa: mapboxgl.Map, lugar: Lugar, queimadas: Queimadas, parcelas: ParcelaSigef[], enquadrarMapa = true) {
  if (mapa.getSource('raio')) {
    atualizar(mapa, lugar, queimadas, parcelas)
    return
  }
  mapa.addSource('raio', { type: 'geojson', data: circulo(lugar, queimadas.raioKm) })
  mapa.addSource('focos', {
    type: 'geojson',
    data: focosGeoJson(queimadas),
    cluster: true,
    clusterMaxZoom: 11,
    clusterRadius: 48,
  })
  mapa.addSource('focos-calor', { type: 'geojson', data: focosGeoJson(queimadas) })
  mapa.addSource('parcelas-cluster', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: parcelas.map((parcela) => ({
        type: 'Feature',
        properties: { codigo: parcela.codigo, nome: parcela.nome },
        geometry: { type: 'Point', coordinates: parcela.centro },
      })),
    },
    cluster: true,
    clusterMaxZoom: 10,
    clusterRadius: 44,
  })
  mapa.addSource('centro', { type: 'geojson', data: centroGeoJson(lugar) })
  mapa.addSource('parcelas', { type: 'geojson', data: parcelasGeoJson(parcelas) })
  mapa.addLayer({
    id: 'raio-preenchimento',
    type: 'fill',
    source: 'raio',
    paint: { 'fill-color': '#fafafa', 'fill-opacity': 0.08 },
  })
  mapa.addLayer({
    id: 'raio-borda',
    type: 'line',
    source: 'raio',
    paint: {
      'line-color': '#fafafa',
      'line-width': 1.5,
      'line-opacity': 0.85,
      'line-dasharray': [2, 2],
    },
  })
  mapa.addLayer({
    id: 'parcelas-preenchimento',
    type: 'fill',
    source: 'parcelas',
    paint: { 'fill-color': '#4caf50', 'fill-opacity': 0.18 },
  })
  mapa.addLayer({
    id: 'parcelas-borda',
    type: 'line',
    source: 'parcelas',
    paint: { 'line-color': '#8ee08a', 'line-width': 1.2, 'line-opacity': 0.9 },
  })
  mapa.addLayer({
    id: 'focos-heatmap',
    type: 'heatmap',
    source: 'focos-calor',
    maxzoom: 12,
    paint: {
      'heatmap-weight': 1,
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 5, 1, 11, 2.4],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 5, 22, 11, 46],
      'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.72, 12, 0],
      'heatmap-color': [
        'interpolate',
        ['linear'],
        ['heatmap-density'],
        0,
        'rgba(33,102,172,0)',
        0.2,
        'rgba(103,169,207,0.55)',
        0.4,
        'rgba(253,219,199,0.75)',
        0.6,
        'rgba(239,138,98,0.85)',
        0.8,
        'rgba(178,24,43,0.92)',
        1,
        'rgba(103,0,13,0.96)',
      ],
    },
  })
  mapa.addLayer({
    id: 'parcelas-cluster',
    type: 'circle',
    source: 'parcelas-cluster',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#18181b',
      'circle-opacity': 0.88,
      'circle-stroke-color': '#8ee08a',
      'circle-stroke-width': 2,
      'circle-radius': ['step', ['get', 'point_count'], 16, 10, 21, 50, 27, 200, 34],
    },
  })
  mapa.addLayer({
    id: 'parcelas-cluster-contagem',
    type: 'symbol',
    source: 'parcelas-cluster',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-size': 12,
      'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
    },
    paint: { 'text-color': '#ffffff' },
  })
  mapa.addLayer({
    id: 'focos-cluster',
    type: 'circle',
    source: 'focos',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': ['step', ['get', 'point_count'], '#f59e0b', 10, '#f54900', 50, '#b91c1c'],
      'circle-opacity': 0.92,
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 2,
      'circle-radius': ['step', ['get', 'point_count'], 17, 10, 23, 50, 30, 200, 38],
    },
  })
  mapa.addLayer({
    id: 'focos-cluster-contagem',
    type: 'symbol',
    source: 'focos',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-size': 13,
      'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
    },
    paint: { 'text-color': '#ffffff' },
  })
  mapa.addLayer({
    id: 'focos-brilho',
    type: 'circle',
    source: 'focos',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 9, 10, 18],
      'circle-color': '#f54900',
      'circle-opacity': 0.28,
      'circle-blur': 0.7,
    },
  })
  mapa.addLayer({
    id: 'focos',
    type: 'circle',
    source: 'focos',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3.5, 10, 7],
      'circle-color': '#f54900',
      'circle-opacity': 0.95,
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1,
    },
  })
  mapa.addLayer({
    id: 'centro',
    type: 'circle',
    source: 'centro',
    paint: {
      'circle-radius': 6,
      'circle-color': '#e4e4e7',
      'circle-stroke-color': '#171717',
      'circle-stroke-width': 2,
    },
  })
  if (enquadrarMapa) enquadrar(mapa, lugar, false, queimadas.raioKm)
}

function atualizar(mapa: mapboxgl.Map, lugar: Lugar, queimadas: Queimadas, parcelas: ParcelaSigef[]) {
  const fonteRaio = mapa.getSource('raio') as mapboxgl.GeoJSONSource | undefined
  const fonteFocos = mapa.getSource('focos') as mapboxgl.GeoJSONSource | undefined
  const fonteCentro = mapa.getSource('centro') as mapboxgl.GeoJSONSource | undefined
  const fonteParcelas = mapa.getSource('parcelas') as mapboxgl.GeoJSONSource | undefined
  if (!fonteRaio || !fonteFocos || !fonteCentro) return
  fonteRaio.setData(circulo(lugar, queimadas.raioKm))
  fonteFocos.setData(focosGeoJson(queimadas))
  ;(mapa.getSource('focos-calor') as mapboxgl.GeoJSONSource | undefined)?.setData(
    focosGeoJson(queimadas),
  )
  ;(mapa.getSource('parcelas-cluster') as mapboxgl.GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: parcelas.map((parcela) => ({
      type: 'Feature',
      properties: { codigo: parcela.codigo, nome: parcela.nome },
      geometry: { type: 'Point', coordinates: parcela.centro },
    })),
  })
  fonteCentro.setData(centroGeoJson(lugar))
  fonteParcelas?.setData(parcelasGeoJson(parcelas))
}

function destacar(mapa: mapboxgl.Map, codigo: string | null) {
  if (!mapa.getLayer('parcelas-preenchimento')) return
  mapa.setPaintProperty('parcelas-preenchimento', 'fill-opacity', [
    'case',
    ['==', ['get', 'codigo'], codigo ?? ''],
    0.45,
    0.18,
  ])
  mapa.setPaintProperty('parcelas-borda', 'line-width', [
    'case',
    ['==', ['get', 'codigo'], codigo ?? ''],
    2.5,
    1.2,
  ])
}

function montarSatelite(mapa: mapboxgl.Map) {
  if (mapa.getSource('satelite-esri')) return
  mapa.addSource('satelite-esri', {
    type: 'raster',
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    ],
    tileSize: 256,
    attribution: 'Esri, Maxar, Earthstar Geographics',
  })
  const rotulo = mapa.getStyle().layers.find((camada) => camada.type === 'symbol')
  mapa.addLayer(
    { id: 'satelite-esri', type: 'raster', source: 'satelite-esri' },
    rotulo?.id,
  )
}

function montarCamadasGeoServer(mapa: mapboxgl.Map, ativas: Set<string>) {
  for (const camada of camadasGeoServer) {
    if (mapa.getSource(`wms-${camada.id}`)) continue
    mapa.addSource(`wms-${camada.id}`, {
      type: 'raster',
      tiles: [urlTileWms(camada)],
      tileSize: 256,
    })
    mapa.addLayer(
      {
        id: `wms-${camada.id}`,
        type: 'raster',
        source: `wms-${camada.id}`,
        layout: { visibility: ativas.has(camada.id) ? 'visible' : 'none' },
        paint: { 'raster-opacity': 0.75 },
      },
      'raio-preenchimento',
    )
  }
}

function aplicarCamadasGeoServer(mapa: mapboxgl.Map, ativas: Set<string>) {
  for (const camada of camadasGeoServer) {
    if (!mapa.getLayer(`wms-${camada.id}`)) continue
    mapa.setLayoutProperty(
      `wms-${camada.id}`,
      'visibility',
      ativas.has(camada.id) ? 'visible' : 'none',
    )
  }
}

function voarParaParcela(mapa: mapboxgl.Map, parcelas: ParcelaSigef[], codigo: string | null) {
  if (!codigo) return
  const parcela = parcelas.find((item) => item.codigo === codigo)
  if (!parcela) return
  mapa.flyTo({ center: parcela.centro, zoom: 10, duration: 900 })
}

export interface LegendaMapa {
  nome: string
  detalhe?: string
  cor: string
}

export interface MapaRelatorio {
  imagem: string
  bbox: [number, number, number, number]
  zoom: number
  estilo: string
  legenda: LegendaMapa[]
}

interface PropsMapa {
  lugar: Lugar
  parcelas: ParcelaSigef[]
  destacada: string | null
  foco: string | null
  visivel?: boolean
  aoRegistrarCaptura?: (capturar: (() => Promise<MapaRelatorio | null>) | null) => void
}

export function ModuloQueimadas({ lugar, parcelas, destacada, foco, visivel = true, aoRegistrarCaptura }: PropsMapa) {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 821px)').matches)
  useEffect(() => {
    const consulta = window.matchMedia('(min-width: 821px)')
    const aoMudar = () => setDesktop(consulta.matches)
    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])
  const visivelEfetivo = visivel || desktop
  const [raioKm, setRaioKm] = useState<number>(100)
  const [estilo, setEstilo] = useState<EstiloMapa>('satelite')
  const estado = useAsync(
    () => buscarQueimadas(lugar, raioKm),
    [lugar.latitude, lugar.longitude, raioKm],
  )
  const mapaRef = useRef<HTMLDivElement>(null)
  const instanciaRef = useRef<mapboxgl.Map | null>(null)
  const observadorRef = useRef<ResizeObserver | null>(null)
  const [camadasAtivas, setCamadasAtivas] = useState<Set<string>>(new Set())
  const [camadasAbertas, setCamadasAbertas] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 821px)').matches,
  )
  const [buscaCamada, setBuscaCamada] = useState('')
  const [camadasCarregando, setCamadasCarregando] = useState<Set<string>>(new Set())
  const [erroMapa, setErroMapa] = useState('')
  const camadasRef = useRef<Set<string>>(new Set())
  const raioAplicadoRef = useRef<number>(100)
  const dadosRef = useRef<{ lugar: Lugar; queimadas: Queimadas; parcelas: ParcelaSigef[]; destacada: string | null; foco: string | null } | null>(null)

  useEffect(() => {
    if (!visivelEfetivo || estado.status !== 'pronto' || !mapaRef.current || !TOKEN_MAPBOX) return
    dadosRef.current = { lugar, queimadas: estado.dados, parcelas, destacada, foco }
    if (instanciaRef.current) {
      if (instanciaRef.current.isStyleLoaded()) {
        atualizar(instanciaRef.current, lugar, estado.dados, parcelas)
        destacar(instanciaRef.current, destacada)
        if (!foco && raioAplicadoRef.current !== estado.dados.raioKm) {
          enquadrar(instanciaRef.current, lugar, true, estado.dados.raioKm)
        }
        raioAplicadoRef.current = estado.dados.raioKm
      }
      return
    }
    mapboxgl.accessToken = TOKEN_MAPBOX
    let mapa: mapboxgl.Map
    try {
      mapa = new mapboxgl.Map({
        container: mapaRef.current,
        style: ESTILOS_MAPA.find((item) => item.id === estilo)?.url ?? ESTILOS_MAPA[0].url,
        center: [lugar.longitude, lugar.latitude],
        zoom: 7,
        scrollZoom: true,
        cooperativeGestures: false,
        preserveDrawingBuffer: true,
      })
    } catch {
      setErroMapa('Este navegador não conseguiu iniciar o mapa. Os dados do dossiê seguem disponíveis.')
      return
    }
    mapa.addControl(new mapboxgl.NavigationControl({ showCompass: true, visualizePitch: false }), 'top-right')
    mapa.addControl(new mapboxgl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left')
    instanciaRef.current = mapa
    observadorRef.current?.disconnect()
    observadorRef.current = new ResizeObserver(() => {
      mapa.resize()
      mapa.triggerRepaint()
    })
    observadorRef.current.observe(mapaRef.current)
    mapa.on('load', () => {
      if (dadosRef.current) {
        if (estilo === 'satelite') montarSatelite(mapa)
        montarCamadas(mapa, dadosRef.current.lugar, dadosRef.current.queimadas, dadosRef.current.parcelas)
        montarCamadasGeoServer(mapa, camadasRef.current)
        destacar(mapa, dadosRef.current.destacada)
        voarParaParcela(mapa, dadosRef.current.parcelas, dadosRef.current.foco)
      }
    })
    const vigiaCarregamento = window.setInterval(() => {
      setCamadasCarregando((atuais) => {
        if (atuais.size === 0) return atuais
        const restantes = new Set(
          [...atuais].filter(
            (id) => !(mapa.isSourceLoaded(`wms-${id}`) && mapa.areTilesLoaded()),
          ),
        )
        return restantes.size === atuais.size ? atuais : restantes
      })
    }, 400)
    mapa.on('remove', () => window.clearInterval(vigiaCarregamento))
    for (const [camada, fonte] of [
      ['focos-cluster', 'focos'],
      ['parcelas-cluster', 'parcelas-cluster'],
    ] as const) {
      mapa.on('click', camada, (evento) => {
        const recurso = evento.features?.[0]
        const clusterId = recurso?.properties?.cluster_id
        if (recurso?.geometry.type !== 'Point' || clusterId == null) return
        const origem = mapa.getSource(fonte) as mapboxgl.GeoJSONSource
        origem.getClusterExpansionZoom(Number(clusterId), (erro, zoom) => {
          if (erro || zoom == null) return
          mapa.easeTo({
            center: (recurso.geometry as Point).coordinates as [number, number],
            zoom,
            duration: 700,
          })
        })
      })
      mapa.on('mouseenter', camada, () => {
        mapa.getCanvas().style.cursor = 'pointer'
      })
      mapa.on('mouseleave', camada, () => {
        mapa.getCanvas().style.cursor = ''
      })
    }
    mapa.on('click', 'focos', (evento) => {
      const foco = evento.features?.[0]
      if (!foco || foco.geometry.type !== 'Point') return
      const propriedades = foco.properties ?? {}
      new mapboxgl.Popup({ offset: 12, closeButton: true, maxWidth: '280px' })
        .setLngLat(foco.geometry.coordinates as [number, number])
        .setHTML(
          `<strong>${escaparHtml(String(propriedades.municipio ?? ''))} · ${escaparHtml(String(propriedades.estado ?? ''))}</strong><br>${escaparHtml(String(propriedades.satelite ?? ''))} · ${escaparHtml(String(propriedades.horarioGmt ?? ''))} GMT<br>${Number(propriedades.distanciaKm ?? 0).toFixed(0)} km daqui`,
        )
        .addTo(mapa)
    })
    mapa.on('click', 'centro', (evento) => {
      const centro = evento.features?.[0]
      if (!centro || centro.geometry.type !== 'Point') return
      new mapboxgl.Popup({ offset: 12, closeButton: true, maxWidth: '280px' })
        .setLngLat(centro.geometry.coordinates as [number, number])
        .setHTML(
          `<strong>${escaparHtml(String(centro.properties?.nome ?? ''))}</strong>`,
        )
        .addTo(mapa)
    })
    mapa.on('click', 'parcelas-preenchimento', (evento) => {
      const parcela = evento.features?.[0]
      if (!parcela) return
      const propriedades = parcela.properties ?? {}
      const area = Number(propriedades.areaHa)
      new mapboxgl.Popup({ offset: 12, closeButton: true, maxWidth: '280px' })
        .setLngLat(evento.lngLat)
        .setHTML(
          `<strong>${escaparHtml(String(propriedades.nome ?? ''))}</strong><br>${Number.isFinite(area) && area > 0 ? `${Math.round(area).toLocaleString('pt-BR')} ha · ` : ''}${escaparHtml(String(propriedades.status ?? ''))} · ${escaparHtml(String(propriedades.natureza ?? ''))}<br>Parcela SIGEF/INCRA`,
        )
        .addTo(mapa)
    })
    for (const camada of ['focos', 'centro', 'parcelas-preenchimento']) {
      mapa.on('mouseenter', camada, () => {
        mapa.getCanvas().style.cursor = 'pointer'
      })
      mapa.on('mouseleave', camada, () => {
        mapa.getCanvas().style.cursor = ''
      })
    }
  }, [visivelEfetivo, estado, lugar, parcelas, destacada, foco])

  useEffect(() => {
    const mapa = instanciaRef.current
    if (!mapa || !foco) return
    voarParaParcela(mapa, parcelas, foco)
  }, [foco, parcelas])

  useEffect(() => {
    if (!visivelEfetivo) return
    const redesenhar = () => {
      const mapa = instanciaRef.current
      if (!mapa) return
      mapa.resize()
      mapa.triggerRepaint()
      if (foco) {
        voarParaParcela(mapa, parcelas, foco)
      } else if (mapa.isStyleLoaded()) {
        enquadrar(mapa, lugar, false, raioKm)
      }
    }
    const quadro = requestAnimationFrame(redesenhar)
    const reforco = window.setTimeout(redesenhar, 350)
    return () => {
      cancelAnimationFrame(quadro)
      window.clearTimeout(reforco)
    }
  }, [visivelEfetivo, foco, parcelas, lugar, raioKm])

  const estiloAplicadoRef = useRef<EstiloMapa>('satelite')
  useEffect(() => {
    const mapa = instanciaRef.current
    if (!mapa || estiloAplicadoRef.current === estilo) return
    estiloAplicadoRef.current = estilo
    const url = ESTILOS_MAPA.find((item) => item.id === estilo)?.url ?? ESTILOS_MAPA[0].url
    mapa.setStyle(url, { diff: false, localFontFamily: undefined, localIdeographFontFamily: undefined })
    mapa.once('style.load', () => {
      if (!dadosRef.current) return
      if (estilo === 'satelite') montarSatelite(mapa)
      montarCamadas(mapa, dadosRef.current.lugar, dadosRef.current.queimadas, dadosRef.current.parcelas, false)
      montarCamadasGeoServer(mapa, camadasRef.current)
      aplicarCamadasGeoServer(mapa, camadasRef.current)
      destacar(mapa, dadosRef.current.destacada)
      mapa.resize()
      mapa.triggerRepaint()
    })
  }, [estilo])

  useEffect(
    () => () => {
      observadorRef.current?.disconnect()
      observadorRef.current = null
      instanciaRef.current?.remove()
      instanciaRef.current = null
    },
    [],
  )

  useEffect(() => {
    if (!aoRegistrarCaptura) return
    aoRegistrarCaptura(async () => {
      const mapa = instanciaRef.current
      const limites = mapa?.getBounds()
      if (!mapa || !limites) return null
      const bbox: [number, number, number, number] = [
        limites.getWest(),
        limites.getSouth(),
        limites.getEast(),
        limites.getNorth(),
      ]
      const ativas = camadasGeoServer.filter((camada) => camadasRef.current.has(camada.id))
      const presencas = await Promise.all(
        ativas.map((camada) => camadaVisivelNaBbox(camada, bbox)),
      )
      const legenda: LegendaMapa[] = ativas
        .filter((_, indice) => presencas[indice])
        .map((camada) => ({ nome: camada.nome, detalhe: camada.fonte, cor: camada.cor }))
      return {
        imagem: mapa.getCanvas().toDataURL('image/png'),
        bbox,
        zoom: mapa.getZoom(),
        estilo: ESTILOS_MAPA.find((item) => item.id === estilo)?.nome ?? estilo,
        legenda,
      }
    })
    return () => aoRegistrarCaptura(null)
  }, [aoRegistrarCaptura, estilo, raioKm])

  function alternarCamada(id: string) {
    const novas = new Set(camadasRef.current)
    if (novas.has(id)) {
      novas.delete(id)
      setCamadasCarregando((atuais) => {
        const restantes = new Set(atuais)
        restantes.delete(id)
        return restantes
      })
    } else {
      novas.add(id)
      setCamadasCarregando((atuais) => new Set(atuais).add(id))
      window.setTimeout(() => {
        setCamadasCarregando((atuais) => {
          if (!atuais.has(id)) return atuais
          const restantes = new Set(atuais)
          restantes.delete(id)
          return restantes
        })
      }, 30000)
    }
    camadasRef.current = novas
    setCamadasAtivas(novas)
    const mapa = instanciaRef.current
    if (mapa) aplicarCamadasGeoServer(mapa, novas)
  }

  return (
    <div className="mapa-modulo">
      <h2 className="section-title left">Focos de queimada hoje · raio de {raioKm} km</h2>
      <div className="mapa-controles">
        <label>
          Raio
          <select
            aria-label="Raio dos focos de queimada"
            value={raioKm}
            onChange={(evento) => setRaioKm(Number(evento.target.value))}
          >
            {RAIOS_KM.map((raio) => (
              <option key={raio} value={raio}>
                {raio} km
              </option>
            ))}
          </select>
        </label>
        <div className="mapa-estilos" role="group" aria-label="Estilo do mapa">
          {ESTILOS_MAPA.map((item) => (
            <button
              key={item.id}
              type="button"
              className={estilo === item.id ? 'active' : ''}
              aria-pressed={estilo === item.id}
              onClick={() => setEstilo(item.id)}
            >
              {item.nome}
            </button>
          ))}
        </div>
      </div>
      {estado.status === 'carregando' && <p>Carregando focos do INPE…</p>}
      {estado.status === 'erro' && <p>Fonte indisponível agora: {estado.mensagem}</p>}
      {estado.status === 'pronto' && !TOKEN_MAPBOX && (
        <p>Mapa indisponível: defina VITE_MAPBOX_TOKEN no arquivo .env (veja .env.example).</p>
      )}
      {erroMapa && <p role="alert">{erroMapa}</p>}
      {estado.status === 'pronto' && TOKEN_MAPBOX && (
        <div className="mapa-resumo">
          <p>
            <strong>{estado.dados.focos.length} focos</strong> em{' '}
            {estado.dados.data.split('-').reverse().join('/')}
            {estado.dados.maisProximoKm != null
              ? ` · o mais próximo a ${estado.dados.maisProximoKm.toFixed(0)} km`
              : ' · nenhum no raio, boa notícia'}
          </p>
          <div className="mapa-canvas-wrap">
            <div ref={mapaRef} className="mapa-canvas" aria-label="Mapa de focos de queimada" />
            {!camadasAbertas && (
              <button
                type="button"
                className="camadas-mapa-toggle"
                onClick={() => setCamadasAbertas(true)}
                aria-expanded={false}
                aria-controls="camadas-geoserver"
              >
                Camadas{camadasAtivas.size > 0 ? ` · ${camadasAtivas.size} ativa${camadasAtivas.size > 1 ? 's' : ''}` : ''}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            )}
            <span className="mapa-toque-dica">Arraste para explorar · pinça para zoom</span>
            {camadasCarregando.size > 0 && (
              <span className="mapa-carregando" role="status">
                <span className="camada-spinner" aria-hidden="true" />
                Carregando{' '}
                {camadasGeoServer
                  .filter((camada) => camadasCarregando.has(camada.id))
                  .map((camada) => camada.nome)
                  .join(', ')}
                …
              </span>
            )}
            {camadasAbertas && (
              <section id="camadas-geoserver" className="camadas-mapa aberta" aria-label="Camadas GeoServer">
                <div className="camadas-mapa-head">
                  <strong>Camadas</strong>
                  <button
                    type="button"
                    className="camadas-mapa-minimizar"
                    onClick={() => setCamadasAbertas(false)}
                    aria-label="Minimizar menu de camadas"
                    title="Minimizar"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>
                </div>
                <input
                  type="search"
                  className="camadas-mapa-busca"
                  value={buscaCamada}
                  onChange={(evento) => setBuscaCamada(evento.target.value)}
                  placeholder="Pesquisar camada"
                  aria-label="Pesquisar camada"
                />
                <div className="camadas-mapa-lista">
                  {camadasGeoServer
                    .filter((camada) =>
                      `${camada.nome} ${camada.fonte}`
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .includes(
                          buscaCamada
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .toLowerCase()
                            .trim(),
                        ),
                    )
                    .map((camada) => (
                      <label key={camada.id} className="camadas-mapa-item">
                        <input
                          type="checkbox"
                          checked={camadasAtivas.has(camada.id)}
                          onChange={() => alternarCamada(camada.id)}
                        />
                        <span
                          className="camadas-mapa-cor"
                          style={{ background: camada.cor }}
                          aria-hidden="true"
                        />
                        <span>
                          {camada.nome}
                          <small>{camada.fonte}</small>
                        </span>
                        {camadasCarregando.has(camada.id) && (
                          <span className="camada-spinner" aria-label="Carregando camada" role="status" />
                        )}
                      </label>
                    ))}
                  {camadasGeoServer.every(
                    (camada) =>
                      !`${camada.nome} ${camada.fonte}`
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .includes(
                          buscaCamada
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .toLowerCase()
                            .trim(),
                        ),
                  ) && <p className="camadas-mapa-vazia">Nenhuma camada com esse nome</p>}
                </div>
              </section>
            )}
          </div>
          <p className="mapa-fonte">
            Fonte: INPE Queimadas (focos) · SIGEF/INCRA (polígonos verdes das parcelas) ·
            camadas WMS públicas (INPE/TerraBrasilis, ICMBio, ANM e DNIT via INDE) · mapa Mapbox
          </p>
        </div>
      )}
    </div>
  )
}
