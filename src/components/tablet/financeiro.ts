import { Banknote, BarChart3, Calculator, ClipboardCheck, ClipboardList, FileText, FileWarning, Landmark, RotateCcw, Wallet } from 'lucide-react'
import type { SectorTabletItem } from './types'

/** Catálogo financeiro alinhado às rotas operacionais já expostas no menu do ERP. */
export const financeiro: readonly SectorTabletItem[] = [
  { label: 'Central Financeira', description: 'Visão geral das rotinas financeiras da empresa.', route: '/pageprincipal/financeiro', icon: Landmark },
  { label: 'Fluxo de Caixa', description: 'Entradas, saídas e previsões financeiras.', route: '/pageprincipal/financeiro/fluxo-caixa', icon: Banknote },
  { label: 'Caixa', description: 'Movimentação e posição do caixa.', route: '/pageprincipal/financeiro/caixa', icon: Wallet },
  { label: 'Contas a Pagar', description: 'Títulos, vencimentos e baixas a pagar.', route: '/pageprincipal/financeiro/contas-pagar', icon: FileText },
  { label: 'Contas a Receber', description: 'Títulos, vencimentos e recebimentos.', route: '/pageprincipal/financeiro/contas-receber', icon: FileText },
  { label: 'Conciliação Bancária', description: 'Conferência dos lançamentos com os extratos bancários.', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: Landmark },
  { label: 'Importar Extratos', description: 'Importação de extratos para conciliação.', route: '/pageprincipal/financeiro/importar-extratos', icon: ClipboardList },
  { label: 'Retificação de Pedido', description: 'Fluxo de retificação e correção de pedido.', route: '/pageprincipal/financeiro/retificacao', icon: RotateCcw },
  { label: 'Notas de Débito', description: 'Emissão e acompanhamento de notas de débito.', route: '/pageprincipal/financeiro/notas-debito', icon: FileWarning },
  { label: 'Configurações de Notas de Débito', description: 'Parâmetros e regras das notas de débito.', route: '/pageprincipal/financeiro/notas-debito/configuracoes', icon: Calculator },
  { label: 'Custo Padrão', description: 'Composição e consulta do custo padrão dos produtos.', route: '/pageprincipal/financeiro/custo-padrao', icon: Calculator },
  { label: 'Custo por OP', description: 'Apuração do custo por ordem de produção.', route: '/pageprincipal/financeiro/custo-op', icon: Calculator },
  { label: 'Desvios de Custo', description: 'Análise dos desvios entre custo padrão e realizado.', route: '/pageprincipal/financeiro/grafico-desvios', icon: BarChart3 },
  { label: 'DRE / Lucratividade', description: 'Resultado, margens e lucratividade.', route: '/pageprincipal/controladoria/lucratividade', icon: BarChart3 },
  { label: 'Centros de Custos', description: 'Centros de custos e rateios industriais.', route: '/pageprincipal/central-custos-industrial', icon: Calculator },
  { label: 'Plano de Contas', description: 'Estrutura contábil financeira.', route: '/pageprincipal/financeiro/plano-contas', icon: FileText },
  { label: 'Auditoria de Comissões', description: 'Conferência das regras, cálculos e estornos.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ClipboardCheck },
]
