import { AlertCircle, BookOpen, CalendarDays, FileCheck2, FileText, Landmark, Receipt, RotateCcw, Scale, Settings, ShieldCheck } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const fiscal: readonly SectorTabletItem[] = [
  { label: 'Central Fiscal', description: 'Central das rotinas fiscais.', route: '/pageprincipal/fiscal', icon: Landmark },
  { label: 'Ano Fiscal', description: 'Exercício e período fiscal.', route: '/pageprincipal/fiscal/ano', icon: BookOpen },
  { label: 'Classificação Fiscal', description: 'Classificação fiscal e tributária.', route: '/pageprincipal/fiscal/classificacao', icon: Landmark },
  { label: 'Auditoria Documental', description: 'Auditoria e conferência de documentos fiscais.', route: '/pageprincipal/fiscal/auditoria-documental', icon: ShieldCheck },
  { label: 'Estorno de Lançamentos', description: 'Estorno controlado de lançamentos fiscais.', route: '/pageprincipal/fiscal/estorno', icon: RotateCcw },
  { label: 'Painel Razão Geral', description: 'Consulta e análise do razão geral.', route: '/pageprincipal/fiscal/razao', icon: Scale },
  { label: 'Emissão de NF-e', description: 'Emissão de notas fiscais eletrônicas.', route: '/pageprincipal/fiscal/emissao', icon: FileCheck2 },
  { label: 'Carteira de NF-e', description: 'Carteira e acompanhamento de NF-e.', route: '/pageprincipal/fiscal/carteira-nfe', icon: FileText },
  { label: 'NF-e de Entradas', description: 'Documentos fiscais de entrada.', route: '/pageprincipal/fiscal/nfe-entradas', icon: Receipt },
  { label: 'Previsão de Caixa', description: 'Previsão financeira vinculada ao fiscal.', route: '/pageprincipal/fiscal/previsao-caixa', icon: CalendarDays },
  { label: 'Parâmetros Fiscais', description: 'Parâmetros e regras fiscais.', route: '/pageprincipal/fiscal/parametros', icon: Settings },
  { label: 'Pendências Fiscais', description: 'Pendências e inconsistências fiscais.', route: '/pageprincipal/fiscal/pendencias', icon: AlertCircle },
  { label: 'IBS / CBS', description: 'Apuração e classificação tributária.', route: '/pageprincipal/fiscal/ibs-cbs', icon: FileText, status: 'updated' },
]
