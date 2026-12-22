import { IconeBusca } from '../components/Icones'
import { PropriedadesDisponiveis } from '../components/PropriedadesDisponiveis'

interface Props {
  abrirPropriedade: (personId: string, codigoParcela: string) => void
  novaConsulta: () => void
  creditos: number
  desbloqueadas: Set<string>
  desbloquearPropriedade: (codigo: string, custo: number) => boolean
  comprarCreditos: (quantidade: number) => void
}

export function Home({
  abrirPropriedade,
  novaConsulta,
  creditos,
  desbloqueadas,
  desbloquearPropriedade,
  comprarCreditos,
}: Props) {
  return (
    <div className="home-layout">
      <div className="home-dashboard-grid">
        <section className="tractor-card">
          <video
            className="tractor-card-video"
            src="assets/home-video.mp4"
            poster="assets/home-video-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
          />
          <div className="tractor-card-overlay" />
          <div className="tractor-card-content">
            <span className="tractor-tag">NOVA CONSULTA</span>
            <h1 className="tractor-heading">
              Consulte qualquer
              <br />
              imóvel rural agora
            </h1>
            <p className="tractor-desc">
              Pesquise por CPF, CNPJ, CAR ou NIRF e obtenha dados completos de vínculos, histórico e
              situação fundiária.
            </p>
            <button className="tractor-cta-btn" onClick={novaConsulta} aria-label="Nova Consulta">
              <IconeBusca tamanho={16} />
              <span>Nova Consulta</span>
            </button>
          </div>
        </section>
        <PropriedadesDisponiveis
          abrirPropriedade={abrirPropriedade}
          creditos={creditos}
          desbloqueadas={desbloqueadas}
          desbloquearPropriedade={desbloquearPropriedade}
          comprarCreditos={comprarCreditos}
        />
      </div>
    </div>
  )
}
