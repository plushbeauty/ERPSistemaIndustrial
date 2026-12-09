import { Banknote, BarChart3, Calculator, ClipboardCheck, ClipboardList, FileText, FileWarning, Landmark, RotateCcw, Settings, Wallet } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const financeiro: readonly SectorTabletItem[] = [
  { label: 'Central Financeira', description: 'Visão geral das rotinas financeiras da empresa.', route: '/pageprincipal/financeiro', icon: Landmark },
  { label: 'Fluxo de Caixa', description: 'Entradas, saídas e previsões financeiras.', route: '/pageprincipal/financeiro/fluxo-caixa', icon: Banknote },
  { label: 'Conciliação Bancária', description: 'Conferência dos lançamentos com os extratos bancários.', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: Landmark },
  { label: 'Importar Extratos', description: 'Importação de extratos para conciliação.', route: '/pageprincipal/financeiro/importar-extratos', icon: ClipboardList },
  { label: 'Retificação de Pedido', description: 'Fluxo de retificação e correção de pedido.', route: '/pageprincipal/financeiro/retificacao', icon: RotateCcw },
  { label: 'Notas de Débito', description: 'Emissão e acompanhamento de notas de débito.', route: '/pageprincipal/financeiro/notas-debito', icon: FileWarning },
  { label: 'Configurações de Notas de Débito', description: 'Parâmetros e regras das notas de débito.', route: '/pageprincipal/financeiro/notas-debito/configuracoes', icon: Settings },
  { label: 'Custo Padrão', description: 'Composição e consulta do custo padrão dos produtos.', route: '/pageprincipal/financeiro/custo-padrao', icon: Calculator },
  { label: 'Desvios de Custo', description: 'Análise dos desvios entre custo padrão e realizado.', route: '/pageprincipal/financeiro/grafico-desvios', icon: BarChart3 },
  { label: 'Contas a Pagar', description: 'Títulos, vencimentos e baixas a pagar.', route: '/pageprincipal/financeiro/contas-pagar', icon: FileText },
  { label: 'Contas a Receber', description: 'Títulos, vencimentos e recebimentos.', route: '/pageprincipal/financeiro/contas-receber', icon: FileText },
  { label: 'Caixa', description: 'Movimentação e posição do caixa.', route: '/pageprincipal/financeiro/caixa', icon: Wallet },
  { label: 'Regras de Comissão', description: 'Regras e parâmetros das comissões.', route: '/pageprincipal/comissoes/regras', icon: ClipboardList },
  { label: 'Cálculo de Comissão', description: 'Cálculo e conferência das comissões.', route: '/pageprincipal/comissoes/calculo', icon: Calculator },
  { label: 'Perfil do Vendedor', description: 'Perfis e parâmetros de vendedores.', route: '/pageprincipal/comissoes/perfil', icon: ClipboardCheck },
  { label: 'Lucratividade e Margens', description: 'Apuração de margens e lucratividade por pedido.', route: '/pageprincipal/controladoria/lucratividade', icon: BarChart3 },
  { label: 'Razão Geral', description: 'Consulta e análise do razão geral.', route: '/pageprincipal/controladoria/razao-geral', icon: Landmark },
  { label: 'Cadastro de Decimais', description: 'Configuração de casas decimais e arredondamentos.', route: '/pageprincipal/controladoria/cadastro-decimais', icon: Settings },
  { label: 'Estorno Documental', description: 'Fluxo de retificação e estorno documental.', route: '/pageprincipal/controladoria/retificacao-assistente', icon: RotateCcw },
  { label: 'Auditoria de Comissões', description: 'Conferência das regras, cálculos e estornos.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ClipboardCheck },
]
