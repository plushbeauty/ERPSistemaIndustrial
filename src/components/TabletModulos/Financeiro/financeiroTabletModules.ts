/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-TABLET-FINANCEIRO-CATALOGO-20261202-01 — atalhos financeiros reais no painel compartilhado; ícones laranja.
 * @STATUS_APROVACAO: INCREMENTO ADITIVO AUTORIZADO PELO PROPRIETARIO.
 */
import { Archive, BarChart3, FileCheck2, FileText, Landmark, ClipboardList, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type FinanceiroTabletModule = { label: string; description: string; route: string; icon: LucideIcon; accent: 'orange' }

export const financeiroTabletModules: readonly FinanceiroTabletModule[] = [
  { label: 'Central Financeira', description: 'Visão geral de títulos, caixa e movimentações.', route: '/pageprincipal/financeiro', icon: Landmark, accent: 'orange' },
  { label: 'Fluxo de Caixa', description: 'Entradas, saídas e projeções financeiras.', route: '/pageprincipal/financeiro/fluxo-caixa', icon: BarChart3, accent: 'orange' },
  { label: 'Conciliação Bancária', description: 'Conferência de extratos e lançamentos.', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: ClipboardList, accent: 'orange' },
  { label: 'Importar Extratos', description: 'Importação e conferência de extratos bancários.', route: '/pageprincipal/financeiro/importar-extratos', icon: FileText, accent: 'orange' },
  { label: 'Contas a Pagar', description: 'Títulos e parcelas de fornecedores.', route: '/pageprincipal/financeiro/contas-pagar', icon: FileText, accent: 'orange' },
  { label: 'Contas a Receber', description: 'Títulos e parcelas de clientes.', route: '/pageprincipal/financeiro/contas-receber', icon: FileCheck2, accent: 'orange' },
  { label: 'Caixa', description: 'Movimentação e fechamento do caixa.', route: '/pageprincipal/financeiro/caixa', icon: Wallet, accent: 'orange' },
  { label: 'Notas de Débito', description: 'Gestão de notas de débito e comprovantes.', route: '/pageprincipal/financeiro/notas-debito', icon: Archive, accent: 'orange' },
]
