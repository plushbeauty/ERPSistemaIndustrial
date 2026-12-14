/**
 * @AUTOR: SYSNQRA Engineering
 * @DATA_REVISAO_APROVACAO: 2026-12-14
 * @REVISAO: REV-HOME-IMAGEM-UNICA-FULLBLEED-20261214-01
 * @STATUS: ajuste autorizado pelo proprietário
 * Home pública com arte principal única em tela cheia e hotspots acessíveis
 * para abrir os painéis flutuantes dos módulos.
 */
import { ArrowRight, BarChart3, Boxes, Bot, ChevronDown, ClipboardCheck, Factory, FileText, PackageCheck, Receipt, Settings, ShieldCheck, Truck, Users, Wrench, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import './styles/public-home-premium-20261101.css'
import './styles/public-home-full-bleed-override.css'

type Module = { key: string; title: string; description: string; Icon: LucideIcon }

const modules: Module[] = [
  { key: 'pcp', title: 'PCP e Produção', description: 'Planejamento, ordens, sequenciamento e acompanhamento do chão de fábrica.', Icon: Factory },
  { key: 'estoque', title: 'Estoque e Materiais', description: 'Saldos, movimentações, lotes, endereços e rastreabilidade.', Icon: Boxes },
  { key: 'recebimento', title: 'Recebimento de Materiais', description: 'NF-e XML, conferência, lotes e entrada rastreável.', Icon: PackageCheck },
  { key: 'qualidade', title: 'Qualidade e SGQ', description: 'RPNC, auditorias, CAPA, documentos e evidências.', Icon: ClipboardCheck },
  { key: 'manutencao', title: 'Manutenção', description: 'Máquinas, planos preventivos, corretivas e histórico.', Icon: Wrench },
  { key: 'fiscal', title: 'Fiscal', description: 'Apuração, documentos fiscais e obrigações acessórias.', Icon: Receipt },
  { key: 'financeiro', title: 'Financeiro e Controladoria', description: 'Conciliação, contas, margens, custo industrial e resultado.', Icon: BarChart3 },
  { key: 'compras', title: 'Compras e Fornecedores', description: 'Solicitações, requisições, cotações e pedidos.', Icon: Truck },
  { key: 'comissoes', title: 'Comissões', description: 'Regras, cálculo, perfil do vendedor e auditoria.', Icon: ClipboardCheck },
  { key: 'rh', title: 'RH e Departamento Pessoal', description: 'Colaboradores, jornada, custo de hora e competências.', Icon: Users },
  { key: 'engenharia', title: 'Engenharia e BOM', description: 'Fichas de processo, roteiros, estruturas e revisões.', Icon: FileText },
  { key: 'chao-fabrica', title: 'Chão de Fábrica', description: 'Apontamentos, paradas, refugo e rastreabilidade por lote.', Icon: Factory },
  { key: 'metrologia', title: 'Metrologia', description: 'Paquímetro digital, instrumentos, calibração e validade.', Icon: ShieldCheck },
  { key: 'documentos', title: 'Documentos Controlados', description: 'GED do SGQ: procedimentos, instruções e revisões.', Icon: FileText },
  { key: 'expedicao', title: 'Expedição', description: 'Separação, conferência, embalagem, romaneio e entrega.', Icon: Truck },
  { key: 'indicadores', title: 'Indicadores', description: 'Produção, qualidade, estoque, custos e performance.', Icon: BarChart3 },
]

const heroHotspots = [
  { key: 'pcp', title: 'Produção e PCP', module: modules.find(m => m.key === 'pcp')!, left: '2%', top: '49.2%', width: '23.2%', height: '12.7%' },
  { key: 'qualidade', title: 'Qualidade', module: modules.find(m => m.key === 'qualidade')!, left: '26.3%', top: '49.2%', width: '23.2%', height: '12.7%' },
  { key: 'estoque', title: 'Estoque e Almoxarifado', module: modules.find(m => m.key === 'estoque')!, left: '50.5%', top: '49.2%', width: '23.2%', height: '12.7%' },
  { key: 'compras', title: 'Compras', module: modules.find(m => m.key === 'compras')!, left: '74.8%', top: '49.2%', width: '23.2%', height: '12.7%' },
  { key: 'vendas', title: 'Vendas', module: { key: 'vendas', title: 'Vendas', description: 'Gestão de pedidos, clientes, faturamento e acompanhamento comercial.', Icon: BarChart3 }, left: '2%', top: '63.7%', width: '23.2%', height: '12.4%' },
  { key: 'expedicao', title: 'Expedição', module: modules.find(m => m.key === 'expedicao')!, left: '26.3%', top: '63.7%', width: '23.2%', height: '12.4%' },
  { key: 'rh', title: 'RH', module: modules.find(m => m.key === 'rh')!, left: '50.5%', top: '63.7%', width: '23.2%', height: '12.4%' },
  { key: 'indicadores', title: 'Relatórios e BI', module: modules.find(m => m.key === 'indicadores')!, left: '74.8%', top: '63.7%', width: '23.2%', height: '12.4%' },
] as const

const moduleRoutes: Record<string, { label: string; path: string }[]> = {
  recebimento: [{ label: 'Recebimento de materiais', path: '/pageprincipal/recebimento-materiais' }, { label: 'Recebimento e lotes', path: '/pageprincipal/estoque/recebimento' }, { label: 'Pedidos recebidos', path: '/pageprincipal/compras/pedidos-recebimento' }],
  manutencao: [{ label: 'Central de Manutenção', path: '/pageprincipal/manutencao' }, { label: 'Cronograma preventivo', path: '/pageprincipal/manutencao/cronograma' }, { label: 'Ordens', path: '/pageprincipal/manutencao/ordens' }, { label: 'Indicadores', path: '/pageprincipal/manutencao/indicadores' }],
  fiscal: [{ label: 'Central Fiscal', path: '/pageprincipal/fiscal' }, { label: 'Emissão', path: '/pageprincipal/fiscal/emissao' }, { label: 'IBS e CBS', path: '/pageprincipal/fiscal/ibs-cbs' }, { label: 'Ano fiscal', path: '/pageprincipal/fiscal/ano' }, { label: 'Classificação', path: '/pageprincipal/fiscal/classificacao' }, { label: 'Auditoria documental', path: '/pageprincipal/fiscal/auditoria-documental' }, { label: 'Razão fiscal', path: '/pageprincipal/fiscal/razao' }],
  financeiro: [{ label: 'Central Financeira', path: '/pageprincipal/financeiro' }, { label: 'Fluxo de caixa', path: '/pageprincipal/financeiro/fluxo-caixa' }, { label: 'Contas a pagar', path: '/pageprincipal/financeiro/contas-pagar' }, { label: 'Contas a receber', path: '/pageprincipal/financeiro/contas-receber' }, { label: 'Conciliação', path: '/pageprincipal/financeiro/conciliacao-bancaria' }, { label: 'DRE gerencial', path: '/pageprincipal/financeiro/dre-gerencial' }, { label: 'Centro de custos', path: '/pageprincipal/financeiro/centro-custos' }, { label: 'Lucratividade', path: '/pageprincipal/controladoria/lucratividade' }],
  comissoes: [{ label: 'Central de Comissões', path: '/pageprincipal/comissoes' }, { label: 'Regras', path: '/pageprincipal/comissoes/regras' }, { label: 'Apuração', path: '/pageprincipal/comissoes/calculo' }, { label: 'Perfil', path: '/pageprincipal/comissoes/perfil' }, { label: 'Auditoria', path: '/pageprincipal/comissoes/auditoria' }],
  engenharia: [{ label: 'Engenharia', path: '/pageprincipal/engenharia' }, { label: 'Produtos', path: '/pageprincipal/engenharia/produtos' }, { label: 'BOM', path: '/pageprincipal/engenharia/bom' }, { label: 'Roteiros', path: '/pageprincipal/engenharia/roteiros' }, { label: 'Fichas de processo', path: '/pageprincipal/engenharia/fichas-processo' }, { label: 'Revisões BOM', path: '/pageprincipal/engenharia/revisoes-bom' }],
  'chao-fabrica': [{ label: 'Postos de trabalho', path: '/pageprincipal/chao-de-fabrica/postos' }, { label: 'Portal do operador', path: '/pageprincipal/chao-de-fabrica/portal-operador' }, { label: 'Apontamento', path: '/pageprincipal/chao-de-fabrica/apontamento-operador' }, { label: 'MES', path: '/pageprincipal/producao/chao-fabrica-mes' }, { label: 'Terminal de máquina', path: '/pageprincipal/producao/terminal-maquina' }, { label: 'Ordens de produção', path: '/pageprincipal/pcp/ordens-producao' }],
  metrologia: [{ label: 'Paquímetro digital', path: '/pageprincipal/paquimetro' }, { label: 'Metrologia', path: '/pageprincipal/qualidade/metrologia' }, { label: 'Instrumentos', path: '/pageprincipal/qualidade/instrumentos' }, { label: 'Calibração', path: '/pageprincipal/qualidade/calibracao' }],
  documentos: [{ label: 'GED', path: '/pageprincipal/qualidade/ged' }, { label: 'Documentos controlados', path: '/pageprincipal/qualidade/ged-documentos' }, { label: 'Lista Mestra', path: '/pageprincipal/qualidade/lista-mestre' }, { label: 'Editor de IT', path: '/pageprincipal/qualidade/editor-it' }, { label: 'Documentos da Qualidade', path: '/pageprincipal/qualidade/documentos' }],
  pcp: [{ label: 'Central PCP', path: '/pageprincipal/pcp' }, { label: 'Planejamento', path: '/pageprincipal/pcp/planejamento' }, { label: 'Programação Gantt', path: '/pageprincipal/pcp/programacao-gantt' }, { label: 'Agenda de máquinas', path: '/pageprincipal/pcp/agenda-maquinas' }, { label: 'Ordens', path: '/pageprincipal/pcp/ordens' }, { label: 'Fichas de processo', path: '/pageprincipal/pcp/fichas-processo' }, { label: 'Roteiros e capacidade', path: '/pageprincipal/pcp/roteiros' }, { label: 'Apontamentos e paradas', path: '/pageprincipal/pcp/apontamentos' }, { label: 'MRP II e OEE', path: '/pageprincipal/pcp/mrp-ii' }],
  qualidade: [{ label: 'Painel da Qualidade', path: '/pageprincipal/qualidade' }, { label: 'RPNC', path: '/pageprincipal/qualidade/rpnc' }, { label: 'Auditorias', path: '/pageprincipal/qualidade/auditorias' }, { label: 'Ishikawa e CAPA', path: '/pageprincipal/qualidade/ishikawa' }, { label: 'FMEA e Plano de Controle', path: '/pageprincipal/qualidade/fmea' }, { label: 'Inspeções', path: '/pageprincipal/qualidade/inspecoes' }, { label: 'GED', path: '/pageprincipal/qualidade/ged-documentos' }, { label: 'Lista Mestra e IT', path: '/pageprincipal/qualidade/lista-mestre' }, { label: 'Metrologia', path: '/pageprincipal/qualidade/metrologia' }, { label: 'Tablet', path: '/pageprincipal/qualidade/tablet' }],
  estoque: [{ label: 'Estoque e saldos', path: '/pageprincipal/estoque' }, { label: 'Movimentações', path: '/pageprincipal/estoque/movimentacoes' }, { label: 'Endereços', path: '/pageprincipal/estoque/enderecos' }, { label: 'Auditoria de saldos', path: '/pageprincipal/estoque/auditoria-saldos' }, { label: 'Balanço', path: '/pageprincipal/estoque/balanco' }, { label: 'Recebimento', path: '/pageprincipal/estoque/recebimento' }, { label: 'Rastreabilidade', path: '/pageprincipal/estoque/rastreabilidade' }, { label: 'Curva ABC', path: '/pageprincipal/estoque/curva-abc' }, { label: 'Saída de material', path: '/pageprincipal/almoxarifado/saida-material' }],
  compras: [{ label: 'Central de Compras', path: '/pageprincipal/compras' }, { label: 'Solicitações', path: '/pageprincipal/compras/solicitacao' }, { label: 'Requisições', path: '/pageprincipal/compras/requisicoes' }, { label: 'Cotações RFQ', path: '/pageprincipal/compras/rfq' }, { label: 'Pedidos e recebimentos', path: '/pageprincipal/compras/pedidos-recebimento' }, { label: 'Análise de preços', path: '/pageprincipal/compras/analise-precos' }, { label: 'Fornecedores', path: '/pageprincipal/fornecedores' }],
  vendas: [{ label: 'Painel de Vendas', path: '/pageprincipal/vendas' }, { label: 'Dashboard', path: '/pageprincipal/vendas/dashboard' }, { label: 'Novo pedido', path: '/pageprincipal/vendas/novo-pedido' }, { label: 'Orçamentos', path: '/pageprincipal/vendas/orcamentos' }, { label: 'Clientes', path: '/pageprincipal/vendas/clientes' }, { label: 'Pedidos e faturamento', path: '/pageprincipal/vendas/pedidos-faturamento' }, { label: 'Catálogo digital', path: '/pageprincipal/vendas/catalogo-digital' }, { label: 'Metas', path: '/pageprincipal/vendas/metas' }, { label: 'Análise de custos', path: '/pageprincipal/vendas/analise-custos' }],
  expedicao: [{ label: 'Expedição de pedidos', path: '/pageprincipal/vendas/expedicao' }, { label: 'Roteirização', path: '/pageprincipal/expedicao/roteirizacao' }, { label: 'Portaria', path: '/pageprincipal/expedicao/portaria' }, { label: 'NF-e de expedição', path: '/pageprincipal/logistica/expedicao-nfe' }, { label: 'Romaneio de carga', path: '/pageprincipal/logistica/romaneio-carga' }, { label: 'Etiquetas de volumes', path: '/pageprincipal/logistica/impressao-etiquetas' }],
  rh: [{ label: 'Gestão de pessoas', path: '/pageprincipal/rh' }, { label: 'Funcionários', path: '/pageprincipal/rh/funcionarios' }, { label: 'Ponto e presença', path: '/pageprincipal/rh/ponto-presenca' }, { label: 'Turnos e escalas', path: '/pageprincipal/rh/turnos' }, { label: 'Treinamentos', path: '/pageprincipal/rh/treinamentos' }, { label: 'EPIs', path: '/pageprincipal/rh/epis' }, { label: 'Ausências e acidentes', path: '/pageprincipal/rh/ausencias' }, { label: 'Documentos RH', path: '/pageprincipal/rh/documentos' }],
  indicadores: [{ label: 'Painel executivo', path: '/pageprincipal/diretoria/painel-executivo' }, { label: 'Relatórios', path: '/pageprincipal/relatorios' }, { label: 'OEE', path: '/pageprincipal/pcp/dashboard-oee' }, { label: 'DRE', path: '/pageprincipal/financeiro/dre-gerencial' }, { label: 'Lucratividade', path: '/pageprincipal/controladoria/lucratividade' }, { label: 'Desvios financeiros', path: '/pageprincipal/financeiro/grafico-desvios' }, { label: 'Curva ABC', path: '/pageprincipal/estoque/curva-abc' }, { label: 'Indicadores RNC', path: '/pageprincipal/qualidade/dashboard-rnc' }],
}

const plans = [
  { key: 'start', name: 'Start', monthly: 199, tag: 'Plano de entrada', description: 'Cadastros, materiais e rotinas essenciais para organizar a operação e sair da planilha.' },
  { key: 'industrial', name: 'Industrial', monthly: 349, tag: 'Mais escolhido', description: 'PCP, chão de fábrica, qualidade com SGQ, estoque e indicadores integrados na mesma base.' },
  { key: 'enterprise', name: 'Enterprise', monthly: null, tag: 'Operação avançada', description: 'Escopo personalizado, múltiplas unidades, integrações e governança conforme a sua operação.' },
] as const

const productMenuModules: Module[] = modules.slice(0, 9)

type ModuleDetail = { items: string[]; flow: string[]; results: string[] }

const moduleDetails: Record<string, ModuleDetail> = {
  vendas: { items: ['Cadastro e relacionamento com clientes', 'Orçamentos, pedidos e condições comerciais', 'Catálogo digital, metas e análise de custos', 'Acompanhamento de faturamento e carteira'], flow: ['Cadastrar cliente', 'Orçar', 'Aprovar pedido', 'Acompanhar', 'Faturar'], results: ['Pedidos em aberto', 'Carteira e faturamento', 'Metas comerciais', 'Margem e custos'] },
  expedicao: { items: ['Separação e conferência dos pedidos', 'Roteirização e portaria de expedição', 'Romaneio, volumes e etiquetas', 'Emissão e conferência de documentos de saída'], flow: ['Liberar pedido', 'Separar', 'Conferir', 'Embalar', 'Expedir'], results: ['Pedidos para expedir', 'Volumes e cargas', 'Rotas e entregas', 'Documentos de saída'] },
  pcp: { items: ['Planejamento e programação das ordens de produção', 'Capacidade de máquinas, turnos e recursos', 'Apontamentos, paradas, setup e perdas', 'Rastreabilidade e fechamento da produção'], flow: ['Planejar', 'Programar', 'Produzir', 'Apontar', 'Inspecionar', 'Fechar'], results: ['Ordens e quantidades produzidas', 'Eficiência e paradas', 'Perdas e refugo', 'Integração com estoque e qualidade'] },
  estoque: { items: ['Consulta de saldo por item, lote e localização', 'Entradas, saídas e ajustes controlados', 'Inventário e acurácia de saldos', 'Materiais críticos e necessidade de reposição'], flow: ['Necessidade', 'Receber', 'Armazenar', 'Consumir', 'Inventariar'], results: ['Saldos disponíveis', 'Movimentações', 'Itens críticos', 'Histórico por lote'] },
  qualidade: { items: ['Registro de não conformidade (RPNC) e triagem', 'Causa raiz com Ishikawa e plano de ação CAPA', 'Auditorias internas com evidências', 'Documentos controlados e revisões'], flow: ['Registrar', 'Triar', 'Analisar causa', 'Agir', 'Verificar eficácia'], results: ['Não conformidades abertas', 'Ações com prazo e responsável', 'Recorrência por peça e lote', 'Documentos vigentes'] },
  recebimento: { items: ['Conferência de NF-e XML e itens', 'Validação de quantidades recebidas', 'Identificação e controle de lotes', 'Encaminhamento rastreável ao estoque'], flow: ['NF-e', 'Conferir', 'Identificar lotes', 'Registrar', 'Armazenar'], results: ['Recebimentos pendentes', 'Divergências', 'Lotes recebidos', 'Entrada rastreável'] },
  compras: { items: ['Solicitações e requisições de compra', 'Cotação e acompanhamento de fornecedores', 'Pedidos, aprovações e prazos', 'Vínculo com recebimento e financeiro'], flow: ['Solicitar', 'Cotar', 'Aprovar', 'Comprar', 'Receber'], results: ['Pedidos abertos', 'Prazos de entrega', 'Fornecedores', 'Compras do período'] },
  manutencao: { items: ['Cadastro e histórico de equipamentos', 'Planos preventivos e ordens corretivas', 'Registro de intervenções e paradas', 'Integração com máquinas e produção'], flow: ['Ativo', 'Planejar', 'Abrir ordem', 'Executar', 'Registrar'], results: ['Ordens abertas', 'Preventivas pendentes', 'Paradas', 'Disponibilidade'] },
  fiscal: { items: ['Apuração e conferência de documentos fiscais', 'Classificação fiscal com base oficial', 'Emissão de NF-e e eventos', 'Obrigações acessórias por período'], flow: ['Operação', 'Documento', 'Validar', 'Apurar', 'Entregar'], results: ['Pendências fiscais', 'Documentos processados', 'Apuração do período', 'Razão e lançamentos'] },
  financeiro: { items: ['Contas a pagar e a receber por empresa', 'Conciliação bancária com extrato importado', 'Custo industrial, margem e lucratividade', 'Auditoria de comissões e estornos'], flow: ['Lançar', 'Conciliar', 'Apurar', 'Analisar', 'Decidir'], results: ['Saldo e previsões', 'Diferenças de conciliação', 'Margem por produto e cliente', 'Resultado do período'] },
  rh: { items: ['Colaboradores, cargos e jornada', 'Custo de hora por função e setor', 'Treinamentos e competências', 'Permissões por setor e posto de trabalho'], flow: ['Cadastrar', 'Escalar', 'Alocar', 'Apontar', 'Custear'], results: ['Quadro e turno', 'Custo de hora', 'Treinamentos válidos', 'Acessos por posto'] },
  engenharia: { items: ['Fichas de processo do injetado ao montado', 'Roteiro de operações com tempos padrão', 'Estrutura de produto (BOM) e versões', 'Parâmetros de código e part number'], flow: ['Projetar', 'Estruturar', 'Rotear', 'Padronizar', 'Revisar'], results: ['Tempo padrão por operação', 'Estruturas e versões', 'Ficha técnica imprimível', 'Histórico de revisão'] },
  'chao-fabrica': { items: ['Terminal de apontamento por posto', 'Contador de peças boas e refugo', 'Parada com motivo e tempo', 'Lote, operador e turno registrados'], flow: ['Selecionar máquina', 'Iniciar', 'Apontar', 'Registrar parada', 'Encerrar turno'], results: ['Produção em tempo real', 'Paradas e motivos', 'Refugo por operação', 'Avanço da ordem'] },
  metrologia: { items: ['Medição dimensional com paquímetro digital', 'Tolerâncias e critérios de aceitação', 'Instrumentos, certificados e validade', 'Evidência vinculada ao lote'], flow: ['Medir', 'Comparar', 'Julgar', 'Registrar', 'Calibrar'], results: ['Medições e desvios', 'Instrumentos vencidos', 'Histórico por item', 'Evidência de inspeção'] },
  documentos: { items: ['Repositório controlado de documentos do SGQ', 'Procedimentos, instruções de trabalho e registros', 'Revisões, vigência e obsoletos', 'Trilha de acesso por empresa'], flow: ['Elaborar', 'Aprovar', 'Publicar', 'Revisar', 'Tornar obsoleto'], results: ['Documentos vigentes', 'Revisões pendentes', 'Obsoletos arquivados', 'Acessos e evidências'] },
  expedicao: { items: ['Separação e conferência de pedidos', 'Embalagem, romaneio e etiquetagem', 'Roteirização de carga e entrega', 'Comprovante de entrega (POD)'], flow: ['Separar', 'Conferir', 'Embalhar', 'Carregar', 'Entregar'], results: ['Pedidos prontos', 'Cargas e rotas', 'Volumes e cubagem', 'Entregas confirmadas'] },
  indicadores: { items: ['Índices de produção, qualidade e estoque', 'Custo, margem e resultado por período', 'Painéis por setor, máquina e produto', 'Base para a reunião de resultados'], flow: ['Coletar', 'Consolidar', 'Comparar', 'Decidir'], results: ['Eficiência e OEE', 'Refugo e retrabalho', 'Acurácia de estoque', 'Margem industrial'] },
  comissoes: { items: ['Regras por vendedor, produto e período', 'Cálculo sobre faturamento e metas', 'Perfil do vendedor e custo de hora', 'Auditoria antes do pagamento'], flow: ['Regra', 'Faturar', 'Calcular', 'Auditar', 'Pagar'], results: ['Base de cálculo', 'Comissão apurada', 'Divergências', 'Histórico de pagamento'] },
}

const genericDetail = (m: Module): ModuleDetail => ({
  items: [m.description, 'Cadastros e consultas do processo', 'Acompanhamento de etapas e pendências', 'Integração com as áreas conectadas do ERP'],
  flow: ['Cadastrar', 'Planejar', 'Executar', 'Conferir', 'Acompanhar'],
  results: ['Status do processo', 'Pendências', 'Histórico', 'Integrações relacionadas'],
})

export default function PublicIndustrialHome({ loginContent, initialLoginOpen = false }: { loginContent?: ReactNode; initialLoginOpen?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(initialLoginOpen)
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly')

  useEffect(() => {
    if (!moduleDialogOpen && !loginOpen) return
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setModuleDialogOpen(false); setLoginOpen(false) }
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', closeOnEscape) }
  }, [moduleDialogOpen, loginOpen])

  const openModule = (module: Module) => {
    setSelectedModule(module)
    setModuleDialogOpen(true)
    setMenuOpen(false)
  }

  return <main className="sgq-public-home">
    <header className="ph-nav">
      <a href="/" className="ph-brand" aria-label="SYSNQRA ERP & SGQ INDUSTRIAL">
        <span className="ph-brand-text"><strong>SYSNQRA</strong><span>ERP &amp; SGQ Industrial</span></span>
      </a>
      <nav className="ph-nav-links" aria-label="Navegação principal">
        <a className="ph-nav-link" href="#inicio">Início</a>
        <div className="ph-product" onMouseEnter={() => setMenuOpen(true)} onMouseLeave={() => setMenuOpen(false)}>
          <button className="ph-product-button" type="button" aria-expanded={menuOpen} aria-haspopup="true" onClick={() => setMenuOpen(value => !value)}>Produtos do sistema <ChevronDown size={15} /></button>
          {menuOpen && <div className="ph-product-menu">{productMenuModules.map(m => { const Icon = m.Icon; return <a key={m.key} href="#modulo-detalhe" onClick={() => openModule(m)}><Icon size={17} /><span><strong>{m.title}</strong><small>{m.description}</small></span></a> })}</div>}
        </div>
        <a className="ph-nav-link" href="#planos">Planos</a>
        <a className="ph-nav-link" href="/blog">Blog</a>
        <a className="ph-nav-link" href="/contato">Contato</a>
      </nav>
      <div className="ph-nav-actions">
        <a className="ph-icon-link" href="/cadastro-master" title="Cadastro do proprietário Master" aria-label="Cadastro do proprietário Master"><Settings size={17} /></a>
        <button className="ph-ghost" type="button" aria-haspopup="dialog" onClick={() => setLoginOpen(true)}>Entrar</button>
        <a className="ph-solid" href="/cadastro-empresa">Teste grátis 15 dias</a>
      </div>
    </header>

    <section id="inicio" className="ph-hero ph-hero--principal" aria-label="SYSNQRA ERP Industrial — imagem principal e acesso aos módulos">
      <img
        src="/images/principal.png"
        alt="SYSNQRA ERP Industrial: produção, qualidade, estoque, compras, vendas, expedição, RH e relatórios integrados."
        className="ph-principal-image"
        width={1365}
        height={900}
        fetchPriority="high"
        decoding="async"
      />
      <div className="ph-principal-hotspots" aria-label="Abrir detalhes dos módulos">
        {heroHotspots.map(item => (
          <button
            key={item.key}
            type="button"
            className="ph-principal-hotspot"
            style={{ left: item.left, top: item.top, width: item.width, height: item.height }}
            aria-label={`Abrir módulo ${item.title}`}
            title={item.title}
            onClick={() => openModule(item.module)}
          />
        ))}
      </div>
    </section>

    {moduleDialogOpen && selectedModule && (() => {
      const module = selectedModule
      const Icon = module.Icon
      const detail = moduleDetails[module.key] ?? genericDetail(module)
      const routes = moduleRoutes[module.key] ?? []
      return (
        <div className="ph-module-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setModuleDialogOpen(false) }}>
          <section className="ph-module-dialog" role="dialog" aria-modal="true" aria-labelledby="ph-module-dialog-title">
            <button type="button" className="ph-module-dialog-close" onClick={() => setModuleDialogOpen(false)} aria-label="Fechar apresentação do módulo">×</button>
            <header className="ph-module-dialog-head"><span className="ph-module-icon"><Icon size={24} /></span><div><span>SYSNQRA ERP INDUSTRIAL</span><h2 id="ph-module-dialog-title">{module.title}</h2><p>{module.description}</p></div></header>
            <div className="ph-module-dialog-grid">
              <article><h3>Funcionalidades do módulo</h3><ul>{detail.items.map(item => <li key={item}>{item}</li>)}</ul></article>
              <article><h3>Fluxo de trabalho</h3><ol>{detail.flow.map((item, index) => <li key={item}><b>{String(index + 1).padStart(2, '0')}</b>{item}</li>)}</ol></article>
              <article><h3>O que a gestão acompanha</h3><ul>{detail.results.map(item => <li key={item}>{item}</li>)}</ul></article>
            </div>
            {routes.length > 0 && <section className="ph-module-routes" aria-label="Telas disponíveis neste módulo"><h3>Telas e rotinas disponíveis no sistema</h3><div>{routes.map(route => <a key={route.path} href={route.path}>{route.label}<ArrowRight size={13} /></a>)}</div></section>}
            <p className="ph-module-dialog-note">Os dados e as operações são carregados no ambiente autenticado da sua empresa, respeitando os perfis de acesso e as permissões configuradas.</p>
          </section>
        </div>
      )
    })()}

    {loginOpen && loginContent && (
      <div className="ph-login-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setLoginOpen(false) }}>
        <section className="ph-login-modal" role="dialog" aria-modal="true" aria-label="Entrar no SYSNQRA ERP Industrial">
          <button type="button" className="ph-login-modal-close" onClick={() => setLoginOpen(false)} aria-label="Fechar login">×</button>
          {loginContent}
        </section>
      </div>
    )}


    <section id="planos" className="ph-section ph-section--tint">
      <div className="ph-wrap">
        <div className="ph-head">
          <span>Planos</span>
          <h2>Comece pelo nível que a sua operação aguenta hoje.</h2>
          <p>Todos os planos incluem ativação em 3 etapas, armazenamento das evidências e isolamento dos dados por empresa.</p>
        </div>
        <div className="ph-billing" role="group" aria-label="Periodicidade de cobrança">
          <button type="button" aria-pressed={billingPeriod === 'monthly'} onClick={() => setBillingPeriod('monthly')}>Mensal</button>
          <button type="button" aria-pressed={billingPeriod === 'annual'} onClick={() => setBillingPeriod('annual')}>Anual</button>
          <span>15% de desconto no anual</span>
        </div>
        <div className="ph-plans">{plans.map(plan => {
          const annualPrice = plan.monthly === null ? null : Math.round(plan.monthly * 0.85 * 100) / 100
          const shown = plan.monthly === null ? 'Sob consulta' : (billingPeriod === 'annual' ? annualPrice! : plan.monthly).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
          const annualTotal = annualPrice === null ? null : annualPrice * 12
          return <article key={plan.key} className={plan.key === 'industrial' ? 'ph-plan is-featured' : 'ph-plan'}>
            <small>{plan.tag}</small>
            <h3>{plan.name}</h3>
            <span className="ph-plan-price">{shown}</span>
            {plan.monthly !== null && <span className="ph-plan-period">{billingPeriod === 'annual' ? 'por mês, cobrado anualmente' : 'por mês'}</span>}
            {billingPeriod === 'annual' && annualTotal !== null && <span className="ph-plan-period">Total anual: {annualTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>}
            <p>{plan.description}</p>
            <a href="/planos">{plan.monthly === null ? 'Falar sobre o Enterprise' : 'Ver o que este plano inclui'} <ArrowRight size={14} /></a>
          </article>
        })}</div>
        <div className="ph-plans-link"><a className="ph-ghost" href="/planos">Comparar os módulos de cada plano <ArrowRight size={16} /></a></div>
      </div>
    </section>

    <section id="fluxo" className="ph-section">
      <div className="ph-wrap">
        <div className="ph-head">
          <span>Como o ERP se conecta</span>
          <h2>Da matéria-prima ao resultado.</h2>
          <p>Os módulos compartilham a mesma base, então o dado entra uma vez e vale para todas as áreas.</p>
        </div>
        <div className="ph-flow">
          <article><b>01 · PLANEJAR</b><h3>Engenharia + PCP + MRP</h3><p>Estrutura, roteiro, capacidade, necessidade de material e programação antes de a máquina girar.</p></article>
          <article><b>02 · EXECUTAR</b><h3>Produção + Estoque + Qualidade</h3><p>Apontamentos, consumo de material, inspeções, lotes, refugo e evidência registrada no momento certo.</p></article>
          <article><b>03 · GERIR</b><h3>Custos + Fiscal + Indicadores</h3><p>O que foi executado vira custo real, documento fiscal e indicador de resultado no fechamento.</p></article>
        </div>
      </div>
    </section>

    <footer className="ph-footer">
      <div className="ph-footer-brand">
        <img src="/logo/logo-marca.png" alt="" aria-hidden="true" />
        <div><strong>SYSNQRA</strong><br />ERP &amp; SGQ Industrial</div>
      </div>
      <div><a href="/contato">Contato</a> · <a href="/blog">Blog</a> · <a href="/planos">Planos</a> · <button type="button" onClick={() => setLoginOpen(true)}>Entrar</button></div>
    </footer>

    <button className="ph-help-fab" type="button" aria-label="Abrir ajuda" title="Ajuda" aria-expanded={helpOpen} onClick={() => setHelpOpen(value => !value)}><Bot size={22} /></button>
    {helpOpen && <div className="ph-help-panel">
      <button type="button" aria-label="Fechar ajuda" onClick={() => setHelpOpen(false)} style={{ float: 'right', border: 0, background: 'transparent', cursor: 'pointer' }}><X size={16} /></button>
      <h3>Como posso ajudar?</h3>
      <p>Escolha um setor na imagem principal para abrir o detalhamento do módulo, ou fale com o atendimento.</p>
      <a href="#planos">Ver planos</a>
      <a href="/contato">Falar com atendimento</a>
    </div>}
  </main>
}
