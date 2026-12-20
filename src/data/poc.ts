export interface Produtor {
  id: string
  name: string
  doc: string
  city: string
  state: string
  area: number
  farms: number
  score: number
  crop: string
  revenue: number
  limit: number
}

export interface Proposta {
  id: string
  person: string
  value: number
  term: number
  purpose: string
  status: string
  opinion: string
  date: string
}

export const people: Produtor[] = [
  { id: 'DEMO-001', name: 'Agropecuária Horizonte Ltda.', doc: '00.000.000/0001-01', city: 'São Desidério', state: 'BA', area: 2480, farms: 3, score: 82, crop: 'Soja e milho', revenue: 18600000, limit: 2400000 },
  { id: 'DEMO-002', name: 'Mariana Costa Ribeiro', doc: '000.000.000-02', city: 'Sorriso', state: 'MT', area: 1360, farms: 2, score: 76, crop: 'Soja', revenue: 10200000, limit: 1600000 },
  { id: 'DEMO-003', name: 'Fazendas Vale do Sol S.A.', doc: '00.000.000/0001-03', city: 'Rio Verde', state: 'GO', area: 3200, farms: 4, score: 64, crop: 'Milho e algodão', revenue: 24800000, limit: 3100000 },
  { id: 'DEMO-004', name: 'Carlos Eduardo Silveira', doc: '000.000.000-04', city: 'Primavera do Leste', state: 'MT', area: 1850, farms: 2, score: 80, crop: 'Soja e algodão', revenue: 14200000, limit: 2100000 },
  { id: 'DEMO-005', name: 'Agrícola Terra Viva ME', doc: '00.000.000/0001-05', city: 'Luís Eduardo Magalhães', state: 'BA', area: 920, farms: 1, score: 72, crop: 'Milho', revenue: 7800000, limit: 1100000 },
  { id: 'DEMO-006', name: 'João Batista de Oliveira', doc: '000.000.000-06', city: 'Cristalina', state: 'GO', area: 1100, farms: 2, score: 79, crop: 'Soja e feijão', revenue: 9500000, limit: 1400000 },
]

export const recentProperties = [
  { id: 'prop-1', name: 'Fazenda Santa Cruz', location: 'Rondonópolis — MT', area: '1.240 ha', date: '08/04/2026', personId: 'DEMO-001', farmIndex: 0 },
  { id: 'prop-2', name: 'Sítio Boa Esperança', location: 'Ponta Grossa — PR', area: '320 ha', date: '08/04/2026', personId: 'DEMO-002', farmIndex: 0 },
  { id: 'prop-3', name: 'Fazenda Rio Verde', location: 'Barreiras — BA', area: '870 ha', date: '07/04/2026', personId: 'DEMO-003', farmIndex: 0 },
  { id: 'prop-4', name: 'Chácara Sol Nascente', location: 'Ribeirão Preto — SP', area: '45 ha', date: '07/04/2026', personId: 'DEMO-001', farmIndex: 1 },
  { id: 'prop-5', name: 'Estância Boa Vista', location: 'Campo Grande — MS', area: '2.100 ha', date: '06/04/2026', personId: 'DEMO-002', farmIndex: 1 },
  { id: 'prop-6', name: 'Fazenda São Bento', location: 'Uberlândia — MG', area: '650 ha', date: '06/04/2026', personId: 'DEMO-003', farmIndex: 1 },
]

export const recentContacts = people.map((p, i) => ({
  id: p.id,
  name: p.name,
  location: `${p.city} — ${p.state}`,
  area: `${p.area.toLocaleString('pt-BR')} ha`,
  date: ['08/04/2026', '08/04/2026', '07/04/2026', '07/04/2026', '06/04/2026', '06/04/2026'][i],
  personId: p.id,
}))

export const commodities = [
  { name: 'Milho', price: 'R$ 79.80', change: '—', type: 'flat' },
  { name: 'Feijão', price: 'R$ 300.00', change: '↑ 3.52%', type: 'up' },
  { name: 'Arroz', price: 'R$ 62.50', change: '—', type: 'flat' },
  { name: 'Soja', price: 'R$ 137.40', change: '↓ 1.20%', type: 'down' },
  { name: 'Trigo', price: 'R$ 88.00', change: '↑ 2.10%', type: 'up' },
  { name: 'Café', price: 'R$ 1420.00', change: '↑ 5.30%', type: 'up' },
  { name: 'Algodão', price: 'R$ 96.50', change: '↓ 0.80%', type: 'down' },
  { name: 'Cana', price: 'R$ 4.20', change: '↑ 0.15%', type: 'up' },
]

export const initialProposals: Proposta[] = [
  { id: 'PR-2026-001', person: 'DEMO-002', value: 1200000, term: 12, purpose: 'Custeio Safra Soja', status: 'Em análise', opinion: 'Aguardando revisão das certidões e garantias cartorárias.', date: '09/11/2026' },
  { id: 'PR-2026-002', person: 'DEMO-003', value: 1800000, term: 18, purpose: 'Aquisição de Maquinário', status: 'Aprovada', opinion: 'Parecer favorável com alienação fiduciária e seguro ativo.', date: '06/11/2026' },
  { id: 'PR-2026-003', person: 'DEMO-001', value: 2400000, term: 24, purpose: 'CPR Financeira Soja & Milho', status: 'Aprovada', opinion: 'Histórico produtivo de excelência e capacidade de amortização comprovada.', date: '03/11/2026' },
  { id: 'PR-2026-004', person: 'DEMO-004', value: 1500000, term: 12, purpose: 'Custeio Safra Algodão', status: 'Em análise', opinion: 'Em fase de conferência da apólice do seguro agrícola.', date: '28/10/2026' },
  { id: 'PR-2026-005', person: 'DEMO-006', value: 950000, term: 12, purpose: 'Insumos e Fertilizantes', status: 'Aprovada', opinion: 'Área com pivô central e excelente produtividade média.', date: '22/10/2026' },
  { id: 'PR-2026-006', person: 'DEMO-005', value: 1100000, term: 36, purpose: 'Construção de Silos e Armazém', status: 'Recusada', opinion: 'Nível de endividamento de curto prazo acima do teto de tolerância.', date: '15/10/2026' },
]

export function num(valor: number): string {
  return valor.toLocaleString('pt-BR')
}

export function money(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
}

export function iniciais(name: string): string {
  const clean = name.replace(/(Ltda|S\.A\.|ME|EPP)\.?/gi, '').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase() || 'PR'
}

export function barter(value: number, crop = 'Soja') {
  const isMilho = /milho/i.test(crop)
  const commName = isMilho ? 'Milho' : 'Soja'
  const price = isMilho ? 79.8 : 137.4
  const bags = Math.round(value / price)
  return {
    crop: commName,
    price,
    bags,
    formattedBags: `${num(bags)} sc`,
    text: `${num(bags)} sacas de ${commName.toLowerCase()} (R$ ${price.toFixed(2).replace('.', ',')}/sc 60kg)`,
  }
}
