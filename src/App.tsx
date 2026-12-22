import { useCallback, useEffect, useRef, useState } from 'react'
import { Shell, type View } from './components/Shell'
import { barter, initialProposals, money, people, type Produtor, type Proposta } from './data/poc'
import { Dossier } from './views/Dossier'
import { Home } from './views/Home'
import { Hub } from './views/Hub'
import { Login } from './views/Login'

type Modal =
  | { tipo: 'busca' }
  | { tipo: 'nova-proposta' }
  | { tipo: 'proposta'; proposta: Proposta }
  | null

function viewDoHash(autenticado: boolean): View {
  if (!autenticado) return 'login'
  const hash = window.location.hash.slice(1)
  if (hash === 'contacts' || hash === 'credit' || hash === 'dossier' || hash === 'home') return hash
  return 'home'
}

export default function App() {
  const [autenticado, setAutenticado] = useState(() => sessionStorage.getItem('agro_auth') === 'true')
  const [view, setView] = useState<View>(() => viewDoHash(sessionStorage.getItem('agro_auth') === 'true'))
  const [anterior, setAnterior] = useState<View>('home')
  const [person, setPerson] = useState<Produtor>(people[0])
  const [farm, setFarm] = useState(0)
  const [abaDossie, setAbaDossie] = useState<'overview' | 'farms'>('overview')
  const [parcelaDossie, setParcelaDossie] = useState<string | null>(null)
  const [propostas, setPropostas] = useState<Proposta[]>(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem('agro-poc-v1') ?? 'null') as { proposals?: Proposta[] } | null
      if (salvo?.proposals && salvo.proposals.length >= 4) return salvo.proposals
    } catch {
      return initialProposals
    }
    return initialProposals
  })
  const [modal, setModal] = useState<Modal>(null)
  const [creditos, setCreditos] = useState<number>(() => {
    const salvo = Number(localStorage.getItem('vertice-creditos'))
    return Number.isFinite(salvo) && localStorage.getItem('vertice-creditos') != null ? salvo : 30
  })
  const [desbloqueadas, setDesbloqueadas] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('vertice-desbloqueadas') ?? '[]') as string[])
    } catch {
      return new Set()
    }
  })

  function desbloquearPropriedade(
    codigo: string,
    custo: number,
    detalhe?: { nome: string; municipio: string; uf: string; personId: string },
  ): boolean {
    if (desbloqueadas.has(codigo)) return true
    if (creditos < custo) return false
    const novoSaldo = creditos - custo
    const novas = new Set(desbloqueadas).add(codigo)
    setCreditos(novoSaldo)
    setDesbloqueadas(novas)
    localStorage.setItem('vertice-creditos', String(novoSaldo))
    localStorage.setItem('vertice-desbloqueadas', JSON.stringify([...novas]))
    if (detalhe) {
      try {
        const atuais = JSON.parse(
          localStorage.getItem('vertice-desbloqueadas-detalhe') ?? '[]',
        ) as Array<Record<string, string>>
        const semDuplicar = atuais.filter((item) => item.codigo !== codigo)
        localStorage.setItem(
          'vertice-desbloqueadas-detalhe',
          JSON.stringify([{ codigo, ...detalhe }, ...semDuplicar]),
        )
      } catch {
        localStorage.setItem(
          'vertice-desbloqueadas-detalhe',
          JSON.stringify([{ codigo, ...detalhe }]),
        )
      }
    }
    return true
  }

  function comprarCreditos(quantidade: number) {
    const novoSaldo = creditos + quantidade
    setCreditos(novoSaldo)
    localStorage.setItem('vertice-creditos', String(novoSaldo))
  }
  const [erroBusca, setErroBusca] = useState('')
  const dialogoRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const escuro = localStorage.getItem('color-scheme') === 'dark'
    document.documentElement.classList.toggle('dark', escuro)
  }, [])

  useEffect(() => {
    const aoMudarHash = () => {
      if (sessionStorage.getItem('agro_auth') === 'true') setView(viewDoHash(true))
    }
    window.addEventListener('hashchange', aoMudarHash)
    return () => window.removeEventListener('hashchange', aoMudarHash)
  }, [])

  useEffect(() => {
    document.querySelector('#app-content')?.scrollTo({ top: 0 })
  }, [view])

  useEffect(() => {
    const dialogo = dialogoRef.current
    if (!dialogo) return
    if (modal && !dialogo.open) dialogo.showModal()
    if (!modal && dialogo.open) dialogo.close()
  }, [modal])

  const irPara = useCallback((destino: View) => {
    setView((atual) => {
      if (destino === 'dossier' && atual !== 'dossier' && atual !== 'login') setAnterior(atual)
      return destino
    })
    window.location.hash = destino
  }, [])

  function alternarTema() {
    const escuro = document.documentElement.classList.toggle('dark')
    localStorage.setItem('color-scheme', escuro ? 'dark' : 'light')
  }

  function entrar() {
    sessionStorage.setItem('agro_auth', 'true')
    setAutenticado(true)
    irPara('home')
  }

  function sair() {
    sessionStorage.removeItem('agro_auth')
    setAutenticado(false)
    setView('login')
    window.location.hash = 'login'
  }

  function abrirProdutor(personId: string, farmIndex = 0) {
    const encontrado = people.find((p) => p.id === personId)
    if (!encontrado) return
    setPerson(encontrado)
    setFarm(farmIndex)
    setAbaDossie('overview')
    setParcelaDossie(null)
    setModal(null)
    irPara('dossier')
  }

  function abrirPropriedade(personId: string, codigoParcela: string) {
    const encontrado = people.find((p) => p.id === personId)
    if (!encontrado) return
    setPerson(encontrado)
    setFarm(0)
    setAbaDossie('farms')
    setParcelaDossie(codigoParcela)
    setModal(null)
    irPara('dossier')
  }

  function salvarPropostas(novas: Proposta[]) {
    setPropostas(novas)
    localStorage.setItem('agro-poc-v1', JSON.stringify({ proposals: novas }))
  }

  function buscar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const termo = String(dados.get('query') ?? '').toLowerCase().trim()
    const produtor = people.find((p) =>
      `${p.name} ${p.doc} ${p.city} ${p.crop}`.toLowerCase().includes(termo),
    )
    if (produtor) {
      abrirProdutor(produtor.id)
      return
    }
    setErroBusca('Nenhum registro da demonstração encontrado para essa busca.')
  }

  function criarProposta(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const nova: Proposta = {
      id: `PR-2026-${String(propostas.length + 1).padStart(3, '0')}`,
      person: String(dados.get('person')),
      value: Number(dados.get('value')),
      term: Number(dados.get('term')),
      purpose: String(dados.get('purpose')),
      status: 'Em análise',
      opinion: 'Proposta registrada na POC, aguardando parecer.',
      date: new Date().toLocaleDateString('pt-BR'),
    }
    salvarPropostas([nova, ...propostas])
    setModal(null)
    irPara('credit')
  }

  function decidir(proposta: Proposta, status: string) {
    salvarPropostas(propostas.map((p) => (p.id === proposta.id ? { ...p, status } : p)))
    setModal(null)
  }

  if (!autenticado || view === 'login') {
    return <Login entrar={entrar} alternarTema={alternarTema} />
  }

  const propostaModal = modal?.tipo === 'proposta' ? modal.proposta : null
  const produtorModal = propostaModal
    ? (people.find((p) => p.id === propostaModal.person) ?? people[0])
    : null

  return (
    <Shell view={view} irPara={irPara} alternarTema={alternarTema} sair={sair}>
      {view === 'home' && (
        <Home
          abrirProdutor={abrirProdutor}
          abrirPropriedade={abrirPropriedade}
          novaConsulta={() => setModal({ tipo: 'busca' })}
          creditos={creditos}
          desbloqueadas={desbloqueadas}
          desbloquearPropriedade={desbloquearPropriedade}
          comprarCreditos={comprarCreditos}
          propostas={propostas}
          irPara={irPara}
        />
      )}
      {(view === 'contacts' || view === 'credit') && (
        <Hub
          aba={view}
          propostas={propostas}
          irPara={irPara}
          abrirProdutor={abrirProdutor}
          novaConsulta={() => setModal({ tipo: 'busca' })}
          novaProposta={() => setModal({ tipo: 'nova-proposta' })}
          analisarProposta={(proposta) => setModal({ tipo: 'proposta', proposta })}
        />
      )}
      {view === 'dossier' && (
        <Dossier
          key={`${person.id}-${parcelaDossie ?? 'geral'}`}
          person={person}
          propostas={propostas}
          farmInicial={farm}
          abaInicial={abaDossie}
          parcelaInicial={parcelaDossie}
          voltar={() => irPara(anterior)}
          novaConsulta={() => setModal({ tipo: 'busca' })}
          novaProposta={() => setModal({ tipo: 'nova-proposta' })}
          analisarProposta={(proposta) => setModal({ tipo: 'proposta', proposta })}
        />
      )}
      <dialog
        ref={dialogoRef}
        aria-labelledby="modal-title"
        onClose={() => setModal(null)}
        onClick={(evento) => {
          if (evento.target === dialogoRef.current) setModal(null)
        }}
      >
        {modal && (
          <div>
            <button className="close-modal" onClick={() => setModal(null)} aria-label="Fechar">
              ×
            </button>
            {modal.tipo === 'busca' && (
              <div>
                <h2 id="modal-title">Nova consulta</h2>
                <p className="modal-desc">Pesquise por CPF, CNPJ, CAR, NIRF ou nome do produtor.</p>
                <form onSubmit={buscar}>
                  <label>
                    Nome, CPF, CNPJ, CAR ou NIRF
                    <input name="query" autoFocus placeholder="Ex.: Fazenda Santa Cruz, Horizonte ou 00.000.000/0001-01" required />
                  </label>
                  <p className="form-error" role="alert">{erroBusca}</p>
                  <button className="primary full" type="submit">
                    Consultar dados do imóvel →
                  </button>
                </form>
                <div className="demo-examples">
                  <span>EXEMPLOS DISPONÍVEIS NA DEMONSTRAÇÃO</span>
                  {people.slice(0, 4).map((p) => (
                    <button key={p.id} type="button" onClick={() => abrirProdutor(p.id)}>
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {p.city} / {p.state} · {p.crop}
                        </small>
                      </span>
                      <span>→</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {modal.tipo === 'nova-proposta' && (
              <div>
                <h2 id="modal-title">Nova proposta de crédito</h2>
                <p className="modal-desc">Registro demonstrativo da POC, salvo só neste navegador.</p>
                <form onSubmit={criarProposta}>
                  <label>
                    Produtor
                    <select name="person" defaultValue={person.id}>
                      {people.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.city} / {p.state}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Valor solicitado (R$)
                    <input name="value" type="number" min="1000" step="1000" defaultValue="1000000" required />
                  </label>
                  <label>
                    Prazo (meses)
                    <input name="term" type="number" min="1" max="60" defaultValue="12" required />
                  </label>
                  <label>
                    Finalidade
                    <input name="purpose" defaultValue="Custeio Safra Soja" required />
                  </label>
                  <button className="primary full" type="submit">
                    Registrar proposta →
                  </button>
                </form>
              </div>
            )}
            {propostaModal && produtorModal && (
              <div>
                <h2 id="modal-title">Análise da proposta de crédito</h2>
                <p className="modal-desc">
                  {propostaModal.id} · {produtorModal.name}
                </p>
                <div className="decision-summary">
                  <div>
                    <strong style={{ fontSize: 22, color: '#0e2a5c' }}>{money(propostaModal.value)}</strong>
                    <span style={{ display: 'block', fontSize: 12, color: '#0284c7', fontWeight: 600, marginTop: 2 }}>
                      🌾 Barter: {barter(propostaModal.value, produtorModal.crop).text}
                    </span>
                  </div>
                  <span
                    className={`badge ${/Aprov/.test(propostaModal.status) ? 'green' : /Recus/.test(propostaModal.status) ? 'red' : ''}`}
                  >
                    {propostaModal.status}
                  </span>
                </div>
                <dl className="details">
                  <div>
                    <dt>Finalidade</dt>
                    <dd>{propostaModal.purpose}</dd>
                  </div>
                  <div>
                    <dt>Prazo</dt>
                    <dd>{propostaModal.term} meses</dd>
                  </div>
                  <div>
                    <dt>Limite do produtor</dt>
                    <dd>{money(produtorModal.limit)}</dd>
                  </div>
                  <div>
                    <dt>Parecer</dt>
                    <dd>{propostaModal.opinion}</dd>
                  </div>
                </dl>
                <div className="decision-actions">
                  <button className="primary" style={{ flex: 1 }} onClick={() => decidir(propostaModal, 'Aprovada')}>
                    Aprovar
                  </button>
                  <button className="outline" style={{ flex: 1 }} onClick={() => decidir(propostaModal, 'Recusada')}>
                    Recusar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </Shell>
  )
}
