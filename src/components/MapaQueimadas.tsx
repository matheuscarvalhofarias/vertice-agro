import { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { Lugar, Queimadas } from '../types'
import { useAsync } from '../hooks/useAsync'
import { buscarQueimadas } from '../services/inpe'

const TOKEN_MAPBOX = import.meta.env.VITE_MAPBOX_TOKEN ?? ''
const RAIO_KM = 100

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

function centroGeoJson(lugar: Lugar): Feature<Point> {
  return {
    type: 'Feature',
    properties: { nome: lugar.nome },
    geometry: { type: 'Point', coordinates: [lugar.longitude, lugar.latitude] },
  }
}

function enquadrar(mapa: mapboxgl.Map, lugar: Lugar, animar: boolean) {
  const limites = new mapboxgl.LngLatBounds()
  for (const ponto of circulo(lugar, RAIO_KM).geometry.coordinates[0]) {
    limites.extend(ponto as [number, number])
  }
  mapa.fitBounds(limites, { padding: 28, duration: animar ? 800 : 0 })
}

function montarCamadas(mapa: mapboxgl.Map, lugar: Lugar, queimadas: Queimadas) {
  mapa.addSource('raio', { type: 'geojson', data: circulo(lugar, RAIO_KM) })
  mapa.addSource('focos', { type: 'geojson', data: focosGeoJson(queimadas) })
  mapa.addSource('centro', { type: 'geojson', data: centroGeoJson(lugar) })
  mapa.addLayer({
    id: 'raio-preenchimento',
    type: 'fill',
    source: 'raio',
    paint: { 'fill-color': '#2f7bff', 'fill-opacity': 0.08 },
  })
  mapa.addLayer({
    id: 'raio-borda',
    type: 'line',
    source: 'raio',
    paint: {
      'line-color': '#2f7bff',
      'line-width': 1.5,
      'line-opacity': 0.85,
      'line-dasharray': [2, 2],
    },
  })
  mapa.addLayer({
    id: 'focos-brilho',
    type: 'circle',
    source: 'focos',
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
      'circle-color': '#00c8f8',
      'circle-stroke-color': '#171717',
      'circle-stroke-width': 2,
    },
  })
  enquadrar(mapa, lugar, false)
}

function atualizar(mapa: mapboxgl.Map, lugar: Lugar, queimadas: Queimadas) {
  const fonteRaio = mapa.getSource('raio') as mapboxgl.GeoJSONSource | undefined
  const fonteFocos = mapa.getSource('focos') as mapboxgl.GeoJSONSource | undefined
  const fonteCentro = mapa.getSource('centro') as mapboxgl.GeoJSONSource | undefined
  if (!fonteRaio || !fonteFocos || !fonteCentro) return
  fonteRaio.setData(circulo(lugar, RAIO_KM))
  fonteFocos.setData(focosGeoJson(queimadas))
  fonteCentro.setData(centroGeoJson(lugar))
  enquadrar(mapa, lugar, true)
}

export function ModuloQueimadas({ lugar }: { lugar: Lugar }) {
  const estado = useAsync(
    () => buscarQueimadas(lugar, RAIO_KM),
    [lugar.latitude, lugar.longitude],
  )
  const mapaRef = useRef<HTMLDivElement>(null)
  const instanciaRef = useRef<mapboxgl.Map | null>(null)
  const dadosRef = useRef<{ lugar: Lugar; queimadas: Queimadas } | null>(null)

  useEffect(() => {
    if (estado.status !== 'pronto' || !mapaRef.current) return
    dadosRef.current = { lugar, queimadas: estado.dados }
    if (instanciaRef.current) {
      if (instanciaRef.current.isStyleLoaded()) {
        atualizar(instanciaRef.current, lugar, estado.dados)
      }
      return
    }
    mapboxgl.accessToken = TOKEN_MAPBOX
    const mapa = new mapboxgl.Map({
      container: mapaRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [lugar.longitude, lugar.latitude],
      zoom: 7,
      scrollZoom: false,
    })
    mapa.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
    instanciaRef.current = mapa
    mapa.on('load', () => {
      if (dadosRef.current) {
        montarCamadas(mapa, dadosRef.current.lugar, dadosRef.current.queimadas)
      }
    })
    mapa.on('click', 'focos', (evento) => {
      const foco = evento.features?.[0]
      if (!foco || foco.geometry.type !== 'Point') return
      const propriedades = foco.properties ?? {}
      new mapboxgl.Popup({ offset: 12, closeButton: false })
        .setLngLat(foco.geometry.coordinates as [number, number])
        .setHTML(
          `<strong>${escaparHtml(String(propriedades.municipio ?? ''))} · ${escaparHtml(String(propriedades.estado ?? ''))}</strong><br>${escaparHtml(String(propriedades.satelite ?? ''))} · ${escaparHtml(String(propriedades.horarioGmt ?? ''))} GMT<br>${Number(propriedades.distanciaKm ?? 0).toFixed(0)} km daqui`,
        )
        .addTo(mapa)
    })
    mapa.on('click', 'centro', (evento) => {
      const centro = evento.features?.[0]
      if (!centro || centro.geometry.type !== 'Point') return
      new mapboxgl.Popup({ offset: 12, closeButton: false })
        .setLngLat(centro.geometry.coordinates as [number, number])
        .setHTML(
          `<strong>${escaparHtml(String(centro.properties?.nome ?? ''))}</strong>`,
        )
        .addTo(mapa)
    })
    for (const camada of ['focos', 'centro']) {
      mapa.on('mouseenter', camada, () => {
        mapa.getCanvas().style.cursor = 'pointer'
      })
      mapa.on('mouseleave', camada, () => {
        mapa.getCanvas().style.cursor = ''
      })
    }
  }, [estado, lugar])

  useEffect(
    () => () => {
      instanciaRef.current?.remove()
      instanciaRef.current = null
    },
    [],
  )

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '16px 16px 52px', background: '#ffffff', boxSizing: 'border-box' }}>
      <h2 className="section-title left">Focos de queimada hoje · raio de 100 km</h2>
      {estado.status === 'carregando' && <p>Carregando focos do INPE…</p>}
      {estado.status === 'erro' && <p>Fonte indisponível agora: {estado.mensagem}</p>}
      {estado.status === 'pronto' && (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <p>
            <strong>{estado.dados.focos.length} focos</strong> em{' '}
            {estado.dados.data.split('-').reverse().join('/')}
            {estado.dados.maisProximoKm != null
              ? ` · o mais próximo a ${estado.dados.maisProximoKm.toFixed(0)} km`
              : ' · nenhum no raio, boa notícia'}
          </p>
          <div
            ref={mapaRef}
            style={{ flex: 1, minHeight: 280, width: '100%', borderRadius: 12, overflow: 'hidden', marginTop: 8 }}
            aria-label="Mapa de focos de queimada"
          />
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
            Fonte: INPE Queimadas · arquivo diário de focos de calor · mapa Mapbox dark
          </p>
        </div>
      )}
    </div>
  )
}
