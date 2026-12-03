/** @AUTOR: FernandoSchu · REV-LEGACY-PAGE-REGISTRY-20261202-01 — consolida aliases antigos em telas canônicas, sem executar código legado. */
import { Navigate, useLocation } from 'react-router-dom'
import type { ComponentType } from 'react'
import LegacyControladoriaLucratividade from './Financeiro/Controladoria_Lucratividade_Margens '
import LegacyFinanceiroConciliacaoEspaco from './Financeiro/Financeiro_Conciliacao_Bancaria '
import LegacyFinanceiroConciliacao from './Financeiro/Financeiro_Conciliacao_Bancaria'
import LegacyFinanceiroCustoPadraoEspaco from './Financeiro/Financeiro_Custo_Padrao '
import LegacyFinanceiroCustoPadrao from './Financeiro/Financeiro_Custo_Padrao'
import LegacyFinanceiroDREEspaco from './Financeiro/Financeiro_DRE_Gerencial '
import LegacyFinanceiroFluxoCaixa from './Financeiro/Financeiro_Fluxo_de_Caixa'
import LegacyFinanceiroTitulosPagar from './Financeiro/Financeiro_Titulos_Pagar'
import LegacyFinanceiroTitulosReceber from './Financeiro/Financeiro_Titulos_Receber_Baixa'
import LegacyFinanceiroBaixaTitulo from './Financeiro/baixa-titulo/FinanceiroBaixaTitulo'
import LegacyFinanceiroCentroCustos from './Financeiro/centro-custos/FinanceiroCentroCustos'
import LegacyFinanceiroConciliacaoNested from './Financeiro/conciliacao-bancaria/FinanceiroConciliacaoBancaria'
import LegacyFinanceiroCustoPadraoNested from './Financeiro/custo-padrao/FinanceiroCustoPadrao'
import LegacyFinanceiroDRENested from './Financeiro/dre-gerencial/FinanceiroDREGerencial'
import LegacyFinanceiroPlanoContas from './Financeiro/plano-contas/FinanceiroPlanoContas'
import LegacyFiscalAnoFiscal from './Fiscal/Fiscal_Ano_Fiscal '
import LegacyFiscalAuditoria from './Fiscal/Fiscal_Auditoria_Documental'
import LegacyFiscalCarteiraNFe from './Fiscal/Fiscal_Carteira_NFe'
import LegacyFiscalCentral from './Fiscal/Fiscal_Central_Integrada'
import LegacyFiscalClassificacao from './Fiscal/Fiscal_Classificacao'
import LegacyFiscalEmissaoNFe from './Fiscal/Fiscal_Emissao_NFe'
import LegacyFiscalEstorno from './Fiscal/Fiscal_Estorno_Lancamentos'
import LegacyFiscalPendencias from './Fiscal/Fiscal_Pendencias_NFe'
import LegacyFiscalPrevisaoCaixa from './Fiscal/Fiscal_Previsao_Caixa'
import LegacyFiscalRazaoGeral from './Fiscal/Fiscal_Razao_Geral'
import LegacyFiscalRegrasTributarias from './Fiscal/Fiscal_Regras_Tributarias'
import LegacyFiscalValidacaoCompras from './Fiscal/Fiscal_Validacao_Compras'
import LegacyComercialPedidosFaturamento from './comercial/pedidos-faturamento/ComercialPedidosFaturamento'
import LegacyComprasPedidosRecebimento from './compras/pedidos-recebimento/ComprasPedidosRecebimento'
import LegacyPCPEngenhariaBOM from './pcp/Engenharia_Roteiro_Producao_BOM'
import LegacyEstoqueMovimentacaoSaldo from './estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo'
import LegacyPCPChaoMES from './pcp/Chao_de_Fabrica_MES'
import LegacyPCPTerminalOperador from './pcp/Chao_de_Fabrica_Terminal_Operador'
import LegacyPCPCapacidade from './pcp/PCP_Capacidade_Fabril_Carga_Maquina'
import LegacyPCPExplosaoMRP from './pcp/PCP_Explosao_MRP_Necessidade_Materiais'
import LegacyPCPIndustrial from './pcp/PCP_Industrial'
import LegacyPCPOrdens from './pcp/PCP_Ordens_de_Producao'
import LegacyPCPGantt from './pcp/PCP_Programacao_Finita_Gantt'
import LegacyPCPSetupParadas from './pcp/PCP_Setup_Paradas_Maquina'
import LegacyProducaoMoldes from './pcp/Producao_Moldes_Ferramentaria'
import LegacyPCPExplosaoMRPNested from './pcp/explosao-mrp/PCPExplosaoMRP'
import LegacyQualidadeInspecaoProcesso from './qualidade/inspecao-processo/QualidadeInspecaoProcesso'

const aliases: { path: string; Component: ComponentType }[] = [
  { path: 'financeiro/controladoria-lucratividade', Component: LegacyControladoriaLucratividade },
  { path: 'financeiro/conciliacao-bancaria-com-espaco', Component: LegacyFinanceiroConciliacaoEspaco },
  { path: 'financeiro/conciliacao-bancaria', Component: LegacyFinanceiroConciliacao },
  { path: 'financeiro/custo-padrao-com-espaco', Component: LegacyFinanceiroCustoPadraoEspaco },
  { path: 'financeiro/custo-padrao', Component: LegacyFinanceiroCustoPadrao },
  { path: 'financeiro/dre-gerencial-com-espaco', Component: LegacyFinanceiroDREEspaco },
  { path: 'financeiro/fluxo-de-caixa', Component: LegacyFinanceiroFluxoCaixa },
  { path: 'financeiro/titulos-pagar', Component: LegacyFinanceiroTitulosPagar },
  { path: 'financeiro/titulos-receber-baixa', Component: LegacyFinanceiroTitulosReceber },
  { path: 'financeiro/baixa-titulo', Component: LegacyFinanceiroBaixaTitulo },
  { path: 'financeiro/centro-custos', Component: LegacyFinanceiroCentroCustos },
  { path: 'financeiro/conciliacao-bancaria-nested', Component: LegacyFinanceiroConciliacaoNested },
  { path: 'financeiro/custo-padrao-nested', Component: LegacyFinanceiroCustoPadraoNested },
  { path: 'financeiro/dre-gerencial-nested', Component: LegacyFinanceiroDRENested },
  { path: 'financeiro/plano-contas-nested', Component: LegacyFinanceiroPlanoContas },
  { path: 'fiscal/ano-fiscal', Component: LegacyFiscalAnoFiscal },
  { path: 'fiscal/auditoria-documental', Component: LegacyFiscalAuditoria },
  { path: 'fiscal/carteira-nfe', Component: LegacyFiscalCarteiraNFe },
  { path: 'fiscal/central-integrada', Component: LegacyFiscalCentral },
  { path: 'fiscal/classificacao', Component: LegacyFiscalClassificacao },
  { path: 'fiscal/emissao-nfe', Component: LegacyFiscalEmissaoNFe },
  { path: 'fiscal/estorno-lancamentos', Component: LegacyFiscalEstorno },
  { path: 'fiscal/pendencias-nfe', Component: LegacyFiscalPendencias },
  { path: 'fiscal/previsao-caixa', Component: LegacyFiscalPrevisaoCaixa },
  { path: 'fiscal/razao-geral', Component: LegacyFiscalRazaoGeral },
  { path: 'fiscal/regras-tributarias', Component: LegacyFiscalRegrasTributarias },
  { path: 'fiscal/validacao-compras', Component: LegacyFiscalValidacaoCompras },
  { path: 'comercial/pedidos-faturamento', Component: LegacyComercialPedidosFaturamento },
  { path: 'compras/pedidos-recebimento', Component: LegacyComprasPedidosRecebimento },
  { path: 'pcp/engenharia-roteiro-bom', Component: LegacyPCPEngenhariaBOM },
  { path: 'estoque/movimentacao-saldo', Component: LegacyEstoqueMovimentacaoSaldo },
  { path: 'pcp/chao-mes', Component: LegacyPCPChaoMES },
  { path: 'pcp/terminal-operador', Component: LegacyPCPTerminalOperador },
  { path: 'pcp/capacidade-fabril', Component: LegacyPCPCapacidade },
  { path: 'pcp/explosao-mrp', Component: LegacyPCPExplosaoMRP },
  { path: 'pcp/industrial', Component: LegacyPCPIndustrial },
  { path: 'pcp/ordens-producao', Component: LegacyPCPOrdens },
  { path: 'pcp/programacao-finita-gantt', Component: LegacyPCPGantt },
  { path: 'pcp/setup-paradas-maquina', Component: LegacyPCPSetupParadas },
  { path: 'pcp/moldes-ferramentaria', Component: LegacyProducaoMoldes },
  { path: 'pcp/explosao-mrp-nested', Component: LegacyPCPExplosaoMRPNested },
  { path: 'qualidade/inspecao-processo', Component: LegacyQualidadeInspecaoProcesso },
]

export default function LegacyPageAliases() {
  const location = useLocation()
  const prefix = '/pageprincipal/legacy-pages/'
  const aliasPath = decodeURIComponent(location.pathname.startsWith(prefix) ? location.pathname.slice(prefix.length) : '')
  const match = aliases.find(alias => alias.path === aliasPath)
  if (!match) return <Navigate to="/pageprincipal" replace />
  const AliasComponent = match.Component
  return <AliasComponent />
}
