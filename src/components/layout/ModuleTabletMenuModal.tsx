/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-TABLET-MODULOS-GERAIS-20261202-01 — painéis flutuantes passam a cobrir os módulos do workspace e a abertura da página principal
 * @STATUS_APROVACAO: REVISAO AUTORIZADA PELO PROPRIETARIO EM 2026-12-02; hash oficial atualizado para impedir retorno da navegação antiga
 */
import { useEffect } from 'react'
import {
  Archive,
  BarChart3,
  BookOpen,
  Boxes,
  CalendarDays,
  Calculator,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  Factory,
  Gauge,
  Landmark,
  Monitor,
  Percent,
  Settings,
  ShieldCheck,
  UserCog,
  Warehouse,
  Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { qualityTabletModules } from '../quality/qualityTabletModules'
import '../../styles/module-tablet-panel.css'

export type ModuleTabletKey = 'principal' | 'sgq' | 'pcp' | 'fiscal' | 'estoque' | 'manutencao' | 'configuracoes' | 'financeiro' | 'comissoes' | 'controladoria' | 'cadastros' | 'rh' | 'chaoDeFabrica' | 'compras' | 'vendas' | 'almoxarifado' | 'engenharia' | 'relatorios'

type ModuleTabletItem = {
  label: string
  description: string
  route: string | null
  icon: LucideIcon
  minNivel?: number
}

type ModuleTabletPanel = {
  label: string
  description: string
  icon: LucideIcon
  items: readonly ModuleTabletItem[]
}

export const MODULE_TABLET_PANELS: Record<ModuleTabletKey, ModuleTabletPanel> = {
  principal: {
    label: 'Módulos do SYSNQRA ERP',
    description: 'Escolha o setor para abrir suas rotinas operacionais.',
    icon: Factory,
    items: [
      { label: 'Financeiro', description: 'Contas, caixa, extratos e custos.', route: '/pageprincipal/financeiro', icon: Landmark },
      { label: 'Comissões', description: 'Regras, cálculo e perfil de vendedores.', route: '/pageprincipal/comissoes', icon: Percent },
      { label: 'Controladoria', description: 'Lucratividade, razão e auditorias.', route: '/pageprincipal/controladoria', icon: BookOpen },
      { label: 'Cadastros Mestres', description: 'Produtos e cadastros centrais.', route: '/pageprincipal/cadastros/produtos', icon: Boxes },
      { label: 'RH / Departamento Pessoal', description: 'Pessoas, funcionários, turnos e EPIs.', route: '/pageprincipal/rh', icon: UserCog },
      { label: 'Engenharia e PCP', description: 'Planejamento, processos e ordens de produção.', route: '/pageprincipal/pcp', icon: Factory },
      { label: 'Chão de Fábrica', description: 'Apontamentos e portal do operador.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: ClipboardList },
      { label: 'Sistema SGQ', description: 'Qualidade, inspeções e não conformidades.', route: '/pageprincipal/qualidade', icon: ShieldCheck },
      { label: 'Compras', description: 'Solicitações, requisições e recebimentos.', route: '/pageprincipal/compras', icon: ClipboardCheck },
      { label: 'Fiscal', description: 'Documentos, classificação e emissão fiscal.', route: '/pageprincipal/fiscal', icon: FileText },
      { label: 'Vendas', description: 'Pedidos, catálogo e orçamentos.', route: '/pageprincipal/vendas', icon: Landmark },
      { label: 'Estoque & Almoxarifado', description: 'Saldos, lotes e movimentações.', route: '/pageprincipal/estoque/saldos', icon: Warehouse },
      { label: 'Engenharia de Produto (BOM)', description: 'Estrutura e roteiros de fabricação.', route: '/pageprincipal/engenharia', icon: Boxes },
      { label: 'Manutenção', description: 'Ordens, cronograma e indicadores.', route: '/pageprincipal/manutencao', icon: Wrench },
      { label: 'Relatórios', description: 'Indicadores e painéis gerenciais.', route: '/pageprincipal/relatorios', icon: BarChart3 },
      { label: 'Almoxarifado', description: 'Inventário, lotes e saída de materiais.', route: '/pageprincipal/almoxarifado/inventario-mestre', icon: Warehouse },
      { label: 'Central de Ajuda', description: 'Procedimentos e orientação das rotinas.', route: '/pageprincipal/ajuda', icon: BookOpen },
      { label: 'Configurações', description: 'Parâmetros gerais da empresa.', route: '/pageprincipal/administracao-configuracoes', icon: Settings },
      { label: 'Configurações de Usuário', description: 'Acessos e permissões administrativas.', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },
      { label: 'Central de Evolução', description: 'Acompanhamento da evolução do sistema.', route: '/pageprincipal/administracao/central-evolucao', icon: ClipboardList, minNivel: 8 },
    ],
  },
  financeiro: {
    label: 'Financeiro',
    description: 'Acesse as rotinas financeiras da empresa.',
    icon: Landmark,
    items: [
      { label: 'Central Financeira', description: 'Visão geral financeira.', route: '/pageprincipal/financeiro', icon: Landmark },
      { label: 'Fluxo de Caixa', description: 'Entradas, saídas e projeções.', route: '/pageprincipal/financeiro/fluxo-caixa', icon: BarChart3 },
      { label: 'Conciliação Bancária', description: 'Concilie extratos e lançamentos.', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: ClipboardCheck },
      { label: 'Importar Extratos', description: 'Importação e conferência de extratos.', route: '/pageprincipal/financeiro/importar-extratos', icon: FileText },
      { label: 'Retificação de Pedido', description: 'Retificação controlada de pedidos.', route: '/pageprincipal/financeiro/retificacao', icon: Archive },
      { label: 'Notas de Débito', description: 'Emissão e consulta de notas de débito.', route: '/pageprincipal/financeiro/notas-debito', icon: FileText },
      { label: 'Configurações de Notas de Débito', description: 'Parâmetros das notas de débito.', route: '/pageprincipal/financeiro/notas-debito/configuracoes', icon: Settings },
      { label: 'Contas a Pagar', description: 'Títulos e compromissos a pagar.', route: '/pageprincipal/financeiro/contas-pagar', icon: FileText },
      { label: 'Contas a Receber', description: 'Títulos e recebimentos de clientes.', route: '/pageprincipal/financeiro/contas-receber', icon: FileCheck2 },
      { label: 'Custos', description: 'Custos padrão.', route: '/pageprincipal/financeiro/custo-padrao', icon: Archive },
      { label: 'Desvios de Custo', description: 'Análise de desvios de custos.', route: '/pageprincipal/financeiro/grafico-desvios', icon: BarChart3 },
      { label: 'Caixa', description: 'Operações e consulta de caixa.', route: '/pageprincipal/financeiro/caixa', icon: Landmark },
    ],
  },
  comissoes: {
    label: 'Comissões',
    description: 'Regras, apuração e auditoria de comissões.',
    icon: Percent,
    items: [
      { label: 'Regras de Comissão', description: 'Parâmetros de comissão.', route: '/pageprincipal/comissoes/regras', icon: ClipboardList },
      { label: 'Cálculo de Comissão', description: 'Apuração por venda e período.', route: '/pageprincipal/comissoes/calculo', icon: Percent },
      { label: 'Perfil do Vendedor', description: 'Configuração de perfil.', route: '/pageprincipal/comissoes/perfil', icon: UserCog },
      { label: 'Auditoria de Comissões', description: 'Conferência e rastreabilidade.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ClipboardCheck },
    ],
  },
  controladoria: {
    label: 'Controladoria',
    description: 'Lucratividade, razão geral e controles.',
    icon: BookOpen,
    items: [
      { label: 'Lucratividade e Margens', description: 'Margem e resultado por operação.', route: '/pageprincipal/controladoria/lucratividade', icon: BarChart3 },
      { label: 'Razão Geral', description: 'Consulta de lançamentos contábeis.', route: '/pageprincipal/controladoria/razao-geral', icon: Archive },
      { label: 'Cadastro de Decimais', description: 'Parâmetros de precisão.', route: '/pageprincipal/controladoria/cadastro-decimais', icon: Settings },
      { label: 'Estorno Documental', description: 'Fluxo de retificação documental.', route: '/pageprincipal/controladoria/retificacao-assistente', icon: FileText },
      { label: 'Auditoria de Comissões', description: 'Conferência de comissões.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ClipboardCheck },
    ],
  },
  cadastros: {
    label: 'Cadastros Mestres',
    description: 'Cadastros centrais usados pelos módulos do ERP.',
    icon: Boxes,
    items: [
      { label: 'Cadastro de Produtos', description: 'Cadastro, ficha técnica e parâmetros.', route: '/pageprincipal/cadastros/produtos', icon: Boxes },
      { label: 'Cadastro Fiscal do Produto', description: 'Dados e classificação fiscal do produto.', route: '/pageprincipal/cadastros/produtos/fiscal', icon: FileText },
      { label: 'Fornecedores', description: 'Cadastro e homologação de fornecedores.', route: '/pageprincipal/cadastros/fornecedores', icon: ClipboardCheck },
    ],
  },
  rh: {
    label: 'RH / Departamento Pessoal',
    description: 'Gestão de pessoas e rotinas do departamento pessoal.',
    icon: UserCog,
    items: [
      { label: 'Gestão de Pessoas', description: 'Central de RH.', route: '/pageprincipal/rh', icon: UserCog },
      { label: 'Funcionários', description: 'Cadastro e consulta de funcionários.', route: '/pageprincipal/rh/funcionarios', icon: UserCog },
      { label: 'Turnos e Escalas', description: 'Jornadas e escalas de trabalho.', route: '/pageprincipal/rh/turnos', icon: CalendarDays },
      { label: 'EPIs', description: 'Gestão e entrega de EPIs.', route: '/pageprincipal/rh/epis', icon: ShieldCheck },
      { label: 'Entregas de EPI', description: 'Registro de entrega e devolução de EPIs.', route: '/pageprincipal/rh/epis/entregas', icon: ClipboardList },
    ],
  },
  chaoDeFabrica: {
    label: 'Chão de Fábrica',
    description: 'Apontamentos e execução industrial.',
    icon: Factory,
    items: [
      { label: 'Portal do Operador', description: 'Programação e ordens do operador.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor },
      { label: 'Apontamento por Cartão', description: 'Registro de produção pelo cartão de ponto.', route: '/pageprincipal/chao-de-fabrica/apontamento-operador', icon: ClipboardList },
      { label: 'Postos de Trabalho', description: 'Postos e recursos da fábrica.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Factory },
      { label: 'Apontamento de Produção', description: 'Apontamento industrial.', route: '/pageprincipal/operacao-industrial', icon: ClipboardCheck },
    ],
  },
  compras: {
    label: 'Compras',
    description: 'Solicitações, requisições, cotações e recebimentos.',
    icon: ClipboardCheck,
    items: [
      { label: 'Cadastro e Homologação de Fornecedores', description: 'Cadastro e homologação de fornecedores.', route: '/pageprincipal/cadastros/fornecedores', icon: UserCog },
      { label: 'Central de Compras', description: 'Visão geral e gestão de compras.', route: '/pageprincipal/compras', icon: ClipboardCheck },
      { label: 'Solicitação de Compra', description: 'Solicitar materiais e serviços.', route: '/pageprincipal/compras/solicitacao', icon: FileText },
      { label: 'Requisições de Compra', description: 'Acompanhar requisições.', route: '/pageprincipal/compras/requisicoes', icon: ClipboardList },
      { label: 'RFQ / Cotações', description: 'Cotações e análise de propostas.', route: '/pageprincipal/compras/rfq', icon: FileCheck2 },
      { label: 'Solicitações Internas', description: 'Solicitações internas.', route: '/pageprincipal/compras-solicitacao', icon: FileText },
      { label: 'Recebimentos', description: 'Recebimento de materiais.', route: '/pageprincipal/recebimento-materiais', icon: Archive },
      { label: 'Análise de Preços', description: 'Comparação de preços.', route: '/pageprincipal/compras/analise-precos', icon: BarChart3 },
      { label: 'Relatórios', description: 'Relatórios de compras.', route: '/pageprincipal/compras/relatorios', icon: BarChart3 },
    ],
  },
  vendas: {
    label: 'Vendas',
    description: 'Pedidos, catálogo, orçamentos e metas comerciais.',
    icon: Landmark,
    items: [
      { label: 'Dashboard Comercial', description: 'Visão geral comercial.', route: '/pageprincipal/vendas', icon: BarChart3 },
      { label: 'Status do Pedido', description: 'Acompanhamento de pedidos.', route: '/pageprincipal/vendas/status', icon: ClipboardList },
      { label: 'Novo Pedido', description: 'Criar pedido de venda.', route: '/pageprincipal/vendas/novo-pedido', icon: FileText },
      { label: 'PDV / Venda Rápida', description: 'Venda balcão.', route: '/pageprincipal/vendas/pdv', icon: Landmark },
      { label: 'Catálogo Digital', description: 'Catálogo de produtos.', route: '/pageprincipal/vendas/catalogo-digital', icon: Boxes },
      { label: 'Gestão do Catálogo', description: 'Gerenciar itens e apresentação do catálogo digital.', route: '/pageprincipal/vendas/catalogo-digital/gestao', icon: Settings },
      { label: 'Lista de Preços por Cliente', description: 'Preços por cliente.', route: '/pageprincipal/vendas/lista-precos-cliente', icon: FileCheck2 },
      { label: 'Orçamentos e Custos', description: 'Orçamentos e análise de custos.', route: '/pageprincipal/vendas/orcamentos', icon: Calculator },
      { label: 'Metas', description: 'Metas comerciais.', route: '/pageprincipal/vendas/metas', icon: BarChart3 },
      { label: 'Relatórios', description: 'Relatórios comerciais.', route: '/pageprincipal/vendas/relatorios', icon: Archive },
    ],
  },
  almoxarifado: {
    label: 'Almoxarifado',
    description: 'Inventário, lotes e saída de materiais.',
    icon: Warehouse,
    items: [
      { label: 'Inventário Mestre / FIFO e Lotes', description: 'Inventário e rastreabilidade.', route: '/pageprincipal/almoxarifado/inventario-mestre', icon: Archive },
      { label: 'Controle e Saída de Material', description: 'Baixa de material por setor.', route: '/pageprincipal/almoxarifado/saida-material', icon: ClipboardList },
    ],
  },
  engenharia: {
    label: 'Engenharia de Produto (BOM)',
    description: 'Estrutura de produto e roteiros de fabricação.',
    icon: Boxes,
    items: [
      { label: 'Central de Engenharia', description: 'Visão geral da engenharia.', route: '/pageprincipal/engenharia', icon: Boxes },
      { label: 'Catálogo de Itens', description: 'Produtos e componentes.', route: '/pageprincipal/engenharia/produtos', icon: Archive },
      { label: 'Estrutura BOM', description: 'Estruturas e componentes.', route: '/pageprincipal/engenharia/bom-mestre', icon: ClipboardList },
      { label: 'Roteiros de Fabricação', description: 'Roteiros e operações.', route: '/pageprincipal/engenharia/roteiros', icon: Factory },
      { label: 'Revisões BOM', description: 'Revisões da estrutura.', route: '/pageprincipal/engenharia/revisoes-bom', icon: FileCheck2 },
    ],
  },
  relatorios: {
    label: 'Relatórios',
    description: 'Indicadores e painéis de gestão.',
    icon: BarChart3,
    items: [
      { label: 'Painel da Diretoria', description: 'Visão gerencial consolidada.', route: '/pageprincipal/relatorios', icon: BarChart3 },
      { label: 'Vendas · Gráficos', description: 'Indicadores comerciais.', route: '/pageprincipal/vendas/dashboard-graficos', icon: BarChart3 },
      { label: 'PCP · Dashboard OEE', description: 'Eficiência e desempenho.', route: '/pageprincipal/pcp/dashboard-oee', icon: Gauge },
      { label: 'Qualidade · RNC', description: 'Indicadores de não conformidades.', route: '/pageprincipal/qualidade/dashboard-rnc', icon: ShieldCheck },
    ],
  },
  sgq: {
    label: 'Sistema de Gestão da Qualidade',
    description: 'Acesse as rotinas disponíveis do SGQ em um só lugar.',
    icon: ShieldCheck,
    items: qualityTabletModules,
  },
  pcp: {
    label: 'Planejamento e Controle da Produção',
    description: 'Planejamento, processos, capacidade e execução da produção.',
    icon: Factory,
    items: [
      { label: 'Central PCP', description: 'Ordens, processos, estrutura e apontamentos.', route: '/pageprincipal/pcp', icon: Gauge },
      { label: 'Fichas de processo', description: 'Consulte e mantenha fichas de produção.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
      { label: 'Roteiro de Operações', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: ClipboardList },
      { label: 'Carga e capacidade', description: 'Acompanhe capacidade e carga produtiva.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
      { label: 'Ordens de Produção', description: 'Consultar e administrar ordens de produção.', route: '/pageprincipal/pcp/ordens', icon: Factory },
      { label: 'Pedidos Pendentes', description: 'Pedidos aguardando planejamento e produção.', route: '/pageprincipal/pcp/pedidos-pendentes', icon: ClipboardList },
      { label: 'Programação Gantt', description: 'Programação visual das ordens.', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays },
      { label: 'Agenda de Máquinas', description: 'Agenda e disponibilidade dos equipamentos.', route: '/pageprincipal/pcp/agenda-maquinas', icon: CalendarDays },
      { label: 'Sequenciamento', description: 'Sequência de execução das ordens.', route: '/pageprincipal/pcp/sequenciamento', icon: ClipboardList },
      { label: 'Planejamento', description: 'Planejamento e necessidades de produção.', route: '/pageprincipal/pcp/planejamento', icon: ClipboardCheck },
      { label: 'MRP II', description: 'Planejamento de materiais e recursos.', route: '/pageprincipal/pcp/mrp-ii', icon: Calculator },
      { label: 'Apontamentos', description: 'Apontamentos reais de produção.', route: '/pageprincipal/pcp/apontamentos', icon: ClipboardList },
      { label: 'Paradas / Setup', description: 'Registro e análise de paradas e setup.', route: '/pageprincipal/pcp/paradas', icon: Archive },
      { label: 'Auditoria PCP', description: 'Auditoria do planejamento e execução.', route: '/pageprincipal/pcp/auditoria', icon: ClipboardCheck },
      { label: 'Postos de trabalho', description: 'Consulte os postos cadastrados.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Factory },
      { label: 'Portal do operador', description: 'Acesso operacional do chão de fábrica.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: ClipboardCheck },
    ],
  },
  fiscal: {
    label: 'Fiscal',
    description: 'Acesse emissão, documentos e rotinas fiscais disponíveis.',
    icon: FileText,
    items: [
      { label: 'Central Fiscal', description: 'Documentos, liberações e relatórios fiscais.', route: '/pageprincipal/fiscal', icon: Landmark },
      { label: 'Emissão de NF-e', description: 'Emita notas a partir dos pedidos autorizados.', route: '/pageprincipal/fiscal/emissao', icon: FileCheck2 },
      { label: 'Ano fiscal', description: 'Consulte e gerencie o período fiscal.', route: '/pageprincipal/fiscal/ano', icon: CalendarDays },
      { label: 'Classificação fiscal', description: 'Consulte classificações tributárias.', route: '/pageprincipal/fiscal/classificacao', icon: BookOpen },
      { label: 'Auditoria documental', description: 'Acompanhe documentos e pendências.', route: '/pageprincipal/fiscal/auditoria-documental', icon: ClipboardCheck },
      { label: 'Estorno de lançamentos', description: 'Acesse o fluxo de estorno fiscal.', route: '/pageprincipal/fiscal/estorno', icon: Percent },
      { label: 'Painel razão geral', description: 'Consulte os lançamentos do razão.', route: '/pageprincipal/fiscal/razao', icon: Archive },
      { label: 'Carteira de NF-e', description: 'Acompanhe notas fiscais emitidas e autorizadas.', route: '/pageprincipal/fiscal/carteira-nfe', icon: FileText },
      { label: 'NF-e de Entradas', description: 'Consulte documentos fiscais de entrada.', route: '/pageprincipal/fiscal/nfe-entradas', icon: FileCheck2 },
      { label: 'Previsão de Caixa', description: 'Previsão financeira vinculada ao fiscal.', route: '/pageprincipal/fiscal/previsao-caixa', icon: BarChart3 },
      { label: 'Parâmetros Fiscais', description: 'Parâmetros e configurações fiscais.', route: '/pageprincipal/fiscal/parametros', icon: Settings },
      { label: 'Pendências Fiscais', description: 'Documentos e obrigações pendentes.', route: '/pageprincipal/fiscal/pendencias', icon: ClipboardCheck },
    ],
  },
  estoque: {
    label: 'Estoque e Almoxarifado',
    description: 'Acesse as rotinas de controle de saldos e inventário.',
    icon: Warehouse,
    items: [
      { label: 'Saldo por Produto', description: 'Consulta de saldos e disponibilidade.', route: '/pageprincipal/estoque/saldos', icon: Boxes },
      { label: 'Endereços Físicos', description: 'Endereços de armazenagem.', route: '/pageprincipal/estoque/enderecos', icon: Warehouse },
      { label: 'Movimentações', description: 'Histórico de movimentos de estoque.', route: '/pageprincipal/estoque/movimentacoes', icon: Archive },
      { label: 'Ajustes', description: 'Ajustes controlados de estoque.', route: '/pageprincipal/estoque/ajustes', icon: ClipboardCheck },
      { label: 'Separação', description: 'Separação de materiais e pedidos.', route: '/pageprincipal/estoque/separacao', icon: ClipboardList },
      { label: 'Recebimento de Lotes', description: 'Recebimento e identificação de lotes.', route: '/pageprincipal/estoque/recebimento-lotes', icon: FileCheck2 },
      { label: 'Validade e FIFO / PEPS', description: 'Validade e priorização de lotes.', route: '/pageprincipal/estoque/validade', icon: CalendarDays },
      { label: 'Etiquetas e Código de Barras', description: 'Impressão e identificação de materiais.', route: '/pageprincipal/estoque/etiquetas', icon: FileText },
      { label: 'Curva ABC', description: 'Classificação e valoração do estoque.', route: '/pageprincipal/estoque/curva-abc', icon: BarChart3 },
      { label: 'Rastreabilidade de Lotes', description: 'Rastrear origem, consumo e destino dos lotes.', route: '/pageprincipal/estoque/rastreabilidade', icon: ClipboardList },
      { label: 'Auditoria de saldos', description: 'Confira saldos registrados no estoque.', route: '/pageprincipal/estoque/auditoria-saldos', icon: ClipboardCheck },
      { label: 'Balanço de estoque', description: 'Consulte e execute o balanço disponível.', route: '/pageprincipal/estoque/balanco', icon: Boxes },
      { label: 'Regras de depreciação', description: 'Consulte as regras cadastradas.', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
    ],
  },
  manutencao: {
    label: 'Manutenção',
    description: 'Ordens, cronograma preventivo e indicadores dos equipamentos.',
    icon: Wrench,
    items: [
      { label: 'Central de Manutenção', description: 'Visão geral da manutenção industrial.', route: '/pageprincipal/manutencao', icon: Wrench },
      { label: 'Ordens de Manutenção', description: 'Acompanhar ordens e intervenções.', route: '/pageprincipal/manutencao/ordens', icon: ClipboardList },
      { label: 'Cronograma Preventivo', description: 'Programação de manutenção preventiva.', route: '/pageprincipal/manutencao/cronograma', icon: CalendarDays },
      { label: 'Indicadores', description: 'Indicadores e desempenho da manutenção.', route: '/pageprincipal/manutencao/indicadores', icon: BarChart3 },
    ],
  },
  configuracoes: {
    label: 'Configurações',
    description: 'Acesse as configurações gerais e as opções autorizadas ao seu perfil.',
    icon: Settings,
    items: [
      { label: 'Configurações gerais', description: 'Parâmetros e configurações da empresa.', route: '/pageprincipal/administracao-configuracoes', icon: Settings },
      { label: 'Configurações de usuário', description: 'Acessos disponíveis para administradores.', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },
      { label: 'Central de Evolução', description: 'Acompanhamento da evolução do sistema.', route: '/pageprincipal/administracao/central-evolucao', icon: ClipboardList, minNivel: 8 },
    ],
  },
}

export default function ModuleTabletMenuModal({
  moduleKey,
  sessionNivel,
  onClose,
  onNavigate,
}: {
  moduleKey: ModuleTabletKey | null
  sessionNivel: number
  onClose: () => void
  onNavigate: (route: string) => void
}) {
  const panel = moduleKey ? MODULE_TABLET_PANELS[moduleKey] : null

  useEffect(() => {
    if (!panel) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose, panel])

  if (!panel) return null

  const PanelIcon = panel.icon
  const visibleItems = panel.items.filter(item => item.minNivel === undefined || sessionNivel >= item.minNivel)

  return (
    <div
      className="module-tablet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Painel de módulos: ${panel.label}`}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="module-tablet-panel">
        <header className="module-tablet-header">
          <img src="/logo/logo.png" alt="SYSNQRA ERP & SGQ INDUSTRIAL" className="module-tablet-logo" />
          <div className="module-tablet-heading">
            <span className="module-tablet-section-icon" aria-hidden="true"><PanelIcon size={24} /></span>
            <div>
              <p>PAINEL DE MÓDULOS</p>
              <h1>{panel.label}</h1>
              <span>{panel.description}</span>
            </div>
          </div>
          <button type="button" className="module-tablet-close" onClick={onClose} aria-label="Fechar painel de módulos">×</button>
        </header>

        {visibleItems.length > 0 ? (
          <nav className="module-tablet-grid" aria-label={`Módulos de ${panel.label}`}>
            {visibleItems.map(({ label, description, route, icon: Icon }) => (
              <button
                key={label}
                type="button"
                disabled={!route}
                className={`module-tablet-card ${route ? '' : 'module-tablet-card-disabled'}`}
                title={route ? description : `${description} Rota operacional ainda não integrada.`}
                onClick={() => route && onNavigate(route)}
              >
                <span className="module-tablet-card-icon" aria-hidden="true"><Icon size={34} strokeWidth={2} /></span>
                <strong>{label}</strong>
                <span>{route ? description : 'Rota ainda não integrada'}</span>
              </button>
            ))}
          </nav>
        ) : (
          <p className="module-tablet-empty" role="status">
            Nenhum destino operacional está disponível neste módulo no momento. O painel será preenchido quando uma tela real de Manutenção for integrada.
          </p>
        )}

        <footer className="module-tablet-footer">SYSNQRA ERP INDUSTRIAL · Acesso conforme permissões da sessão</footer>
      </section>
    </div>
  )
}
