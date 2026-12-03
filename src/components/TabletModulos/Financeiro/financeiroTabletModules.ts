/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-TABLET-FINANCEIRO-CATALOGO-20261202-01 — atalhos financeiros reais no painel compartilhado; ícones laranja.
 * @STATUS_APROVACAO: INCREMENTO ADITIVO AUTORIZADO PELO PROPRIETARIO.
 */
import { Archive, BarChart3, BookOpen, Calculator, FileCheck2, FileText, Landmark, ClipboardList, ShieldCheck, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type FinanceiroTabletModule = { label: string; description: string; route: string; icon: LucideIcon; accent?: 'orange'; }

export const financeiroTabletModules: readonly FinanceiroTabletModule[] = [
  { label: 'Central Financeira', description: 'Visão geral de títulos, caixa e movimentações.', route: '/pageprincipal/financeiro', icon: Landmark },
  { label: 'Fluxo de Caixa', description: 'Entradas, saídas e projeções financeiras.', route: '/pageprincipal/financeiro/fluxo-caixa', icon: BarChart3 },
  { label: 'Conciliação Bancária', description: 'Conferência de extratos e lançamentos.', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: ClipboardList, accent: 'orange' },
  { label: 'Importar Extratos', description: 'Importação e conferência de extratos bancários.', route: '/pageprincipal/financeiro/importar-extratos', icon: FileText },
  { label: 'Contas a Pagar', description: 'Títulos e parcelas de fornecedores.', route: '/pageprincipal/financeiro/contas-pagar', icon: FileText },
  { label: 'Contas a Receber', description: 'Títulos e parcelas de clientes.', route: '/pageprincipal/financeiro/contas-receber', icon: FileCheck2 },
  { label: 'Caixa', description: 'Movimentação e fechamento do caixa.', route: '/pageprincipal/financeiro/caixa', icon: Wallet },
  { label: 'Notas de Débito', description: 'Gestão de notas de débito e comprovantes.', route: '/pageprincipal/financeiro/notas-debito', icon: Archive },
  { label: 'Baixa de Título', description: 'Consulte títulos e parcelas e registre liquidações autorizadas.', route: '/pageprincipal/financeiro/baixa-titulo', icon: ClipboardList, accent: 'orange' },
  { label: 'Central de Títulos', description: 'Contas a pagar/receber, parcelas e baixas em uma carteira.', route: '/pageprincipal/financeiro/central-titulos', icon: FileText, accent: 'orange' },
  { label: 'Centro de Custos', description: 'Centros, custos fixos e custos industriais por produto.', route: '/pageprincipal/financeiro/centro-custos', icon: Calculator, accent: 'orange' },
  { label: 'DRE Gerencial', description: 'Receitas, despesas e resultado por período e centro de custo.', route: '/pageprincipal/financeiro/dre-gerencial', icon: BarChart3, accent: 'orange' },
  { label: 'Plano de Contas', description: 'Estrutura contábil e classificação financeira.', route: '/pageprincipal/financeiro/plano-contas', icon: BookOpen, accent: 'orange' },
  { label: 'Custo padrão', description: 'Parâmetros de custo padrão e análise de desvios industriais.', route: '/pageprincipal/financeiro/custo-padrao', icon: Calculator, accent: 'orange' },
  { label: 'Retificação Auditável', description: 'Correção transacional de títulos com trilha imutável.', route: '/pageprincipal/financeiro/retificacao-auditavel', icon: ShieldCheck, accent: 'orange' },
  { label: 'Regras de Comissão', description: 'Configuração das regras comerciais de comissão.', route: '/pageprincipal/comissoes/regras', icon: ClipboardList },
  { label: 'Cálculo de Comissão', description: 'Apuração e consulta dos cálculos de comissão.', route: '/pageprincipal/comissoes/calculo', icon: Calculator },
  { label: 'Perfil do Vendedor', description: 'Configuração do perfil e vínculo de vendedores.', route: '/pageprincipal/comissoes/perfil', icon: Wallet },
]
