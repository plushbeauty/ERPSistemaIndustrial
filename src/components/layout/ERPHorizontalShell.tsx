import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bot, Bell, CircleHelp, ChevronDown, UserRound, UserCog, ChevronRight, Home, FileText, Factory, LogOut, Search, X, ClipboardList, ShoppingCart, Settings, FilePlus2, Users, Wallet, Warehouse, Percent, Scale, ShieldCheck, BookOpen, Landmark, Calculator, RotateCcw, Archive, FileWarning, Route, Monitor, BarChart3, Boxes, Barcode, Database, Package, Wrench, Clock, Calendar, CalendarDays, ListOrdered, PauseCircle, ListChecks, Truck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import PCPTabletMenuModal from '../PCPTabletMenuModal'
import ModuleTabletMenuModal, { type ModuleTabletKey } from './ModuleTabletMenuModal'
import SectorTabletModal from '../tablet/SectorTabletModal'
import type { SectorTabletKey } from '../tablet'
import { resolvePageIntro } from './pageIntroCatalog'
import { resolveContextualHelp } from '../../help/contextualHelpCatalog'

type NotificationRow = { id: string; titulo: string; mensagem: string; rota_destino: string | null; lida: boolean; created_at: string; setor_origem: string; setor_destino: string }

type MenuItem = {
  label: string
  route: string
  icon?: LucideIcon
  action?: 'pcpTablet' | 'sgqTablet' | 'moduleTablet' | 'sectorTablet'
  tabletKey?: ModuleTabletKey
  sectorKey?: SectorTabletKey
  minNivel?: number
  children?: MenuItem[]
}

/**
 * Carimbo embutido no bundle pelo vite.config.ts no instante do build. Ordem do proprietario em
 * 2026-11-03: "o vercel voltou com versao antiga do sistema" — sem este selo, um deploy velho e um
 * deploy novo sao visualmente identicos e ninguem percebe a troca.
 */
const carimboBuild = `${__SYNQRA_CARIMBO__.branch}/${__SYNQRA_CARIMBO__.commit.slice(0, 7)}`
const dataDoCommit = __SYNQRA_CARIMBO__.quando.slice(0, 10)
const buildForaDaLinhagem = __SYNQRA_CARIMBO__.ambiente === 'production' && !__SYNQRA_CARIMBO__.branchesDeProducaoPermitidas.includes(__SYNQRA_CARIMBO__.branch)

const menus: MenuItem[] = [
  { label: 'Financeiro', route: '/pageprincipal/financeiro', icon: Landmark, action: 'sectorTablet', sectorKey: 'financeiro', children: [
    { label: 'Central Financeira', route: '/pageprincipal/financeiro', icon: Wallet },
    { label: 'Fluxo de Caixa', route: '/pageprincipal/financeiro/fluxo-caixa', icon: Wallet },
    { label: 'Conciliação Bancária', route: '/pageprincipal/financeiro/conciliacao-bancaria', icon: ClipboardList },
    { label: 'Importar Extratos', route: '/pageprincipal/financeiro/importar-extratos', icon: FileText },
    { label: 'Retificação de Pedido', route: '/pageprincipal/financeiro/retificacao', icon: RotateCcw },
    { label: 'Notas de Débito', route: '/pageprincipal/financeiro/notas-debito', icon: FileWarning },
    { label: 'Configurações de Notas de Débito', route: '/pageprincipal/financeiro/notas-debito/configuracoes', icon: Settings },
    { label: 'Custo padrão', route: '/pageprincipal/financeiro/custo-padrao' },
    { label: 'Desvios de custo', route: '/pageprincipal/financeiro/grafico-desvios', icon: BarChart3 },
    { label: 'Contas a pagar', route: '/pageprincipal/financeiro/contas-pagar' },
    { label: 'Contas a receber', route: '/pageprincipal/financeiro/contas-receber' },
    { label: 'Caixa', route: '/pageprincipal/financeiro/caixa' }  ] },  { label: 'Comissões', route: '/pageprincipal/comissoes', icon: Calculator, action: 'sectorTablet', sectorKey: 'financeiro', children: [
    { label: 'Regras de Comissão', route: '/pageprincipal/comissoes/regras', icon: ClipboardList },
    { label: 'Cálculo de Comissão', route: '/pageprincipal/comissoes/calculo', icon: Calculator },
    { label: 'Perfil do Vendedor', route: '/pageprincipal/comissoes/perfil', icon: UserRound },
  ] },  { label: 'Controladoria', route: '/pageprincipal/controladoria', icon: BookOpen, action: 'sectorTablet', sectorKey: 'financeiro', children: [
    { label: 'Lucratividade e Margens', route: '/pageprincipal/controladoria/lucratividade', icon: ClipboardList },
    { label: 'Razão Geral', route: '/pageprincipal/controladoria/razao-geral', icon: Landmark },
    { label: 'Cadastro de Decimais', route: '/pageprincipal/controladoria/cadastro-decimais', icon: Settings },
    { label: 'Estorno Documental', route: '/pageprincipal/controladoria/retificacao-assistente', icon: FileText },
    { label: 'Auditoria de Comissões', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: Calculator },
  ] },  { label: 'Principal', route: '/pageprincipal', icon: Home },  { label: 'Cadastros Mestres', route: '/pageprincipal/cadastros/produtos', icon: Boxes, children: [
    // Um link por tela (ordem do proprietario em 2026-11-04): ficha técnica, etiquetas e regras de código são
    // abas do Cadastro de Produtos; a tela antiga ficou apenas como cadastro fiscal.
    { label: 'Cadastro de Produtos', route: '/pageprincipal/cadastros/produtos', icon: Boxes },
    { label: 'Cadastro Fiscal do Produto', route: '/pageprincipal/cadastros/produtos/fiscal', icon: Percent },
  ] },  { label: 'RH / Departamento Pessoal', route: '/pageprincipal/rh', icon: Users, action: 'sectorTablet', sectorKey: 'rh-diretoria', children: [
    { label: 'Gestão de pessoas', route: '/pageprincipal/rh', icon: Users },
    { label: 'Funcionários', route: '/pageprincipal/rh/funcionarios', icon: UserRound },
    { label: 'Turnos e escalas', route: '/pageprincipal/rh/turnos', icon: Clock },
    { label: 'EPIs', route: '/pageprincipal/rh/epis', icon: ShieldCheck },
    { label: 'Entregas de EPI', route: '/pageprincipal/rh/epis/entregas', icon: ClipboardList },
  ] },  { label: 'Engenharia e PCP', route: '/pageprincipal/pcp', icon: Factory, action: 'sectorTablet', sectorKey: 'pcp', children: [
    { label: 'Central PCP', route: '/pageprincipal/pcp', icon: ClipboardList },
    { label: 'Fichas de Processo · Injetados, Prensados, Acabamento e Montagem', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
    
    { label: 'Roteiro de Operações', route: '/pageprincipal/pcp/roteiros', icon: Route },
    { label: 'Carga e Capacidade', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
    { label: 'Ordens de produção', route: '/pageprincipal/pcp/ordens', icon: Factory },
    { label: 'Programação Gantt', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays },
    { label: 'Agenda de máquinas', route: '/pageprincipal/pcp/agenda-maquinas', icon: Calendar },
    { label: 'Sequenciamento', route: '/pageprincipal/pcp/sequenciamento', icon: ListOrdered },
    { label: 'Planejamento', route: '/pageprincipal/pcp/planejamento', icon: ClipboardList },
    { label: 'MRP II', route: '/pageprincipal/pcp/mrp-ii', icon: Calculator },
    { label: 'Apontamentos', route: '/pageprincipal/pcp/apontamentos', icon: Monitor },
    { label: 'Paradas / setup', route: '/pageprincipal/pcp/paradas', icon: PauseCircle },
    { label: 'Auditoria PCP', route: '/pageprincipal/pcp/auditoria', icon: ShieldCheck },
  ] },  { label: 'Chão de Fábrica', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor, action: 'sectorTablet', sectorKey: 'producao', children: [
    { label: 'Apontamento de Produção', route: '/pageprincipal/operacao-industrial', icon: ClipboardList },
    { label: 'Portal do Operador', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor },
    { label: 'Apontamento · cartão de ponto', route: '/pageprincipal/chao-de-fabrica/apontamento-operador', icon: Clock },
    { label: 'Postos de Trabalho', route: '/pageprincipal/chao-de-fabrica/postos', icon: ClipboardList },
  ] },  /* Ordem do proprietario em 2026-11-03 (#108): "todos os modulos qualidade do menu vc vai alterar
     para Sistema SGQ; quando clicar vai abrir o tablet com todos os icones referentes a qualidade".
     O dropdown de Qualidade foi substituido pelo painel flutuante do SGQ; a lista completa das rotinas
     (com cada rota conferida contra o roteador desta branch) esta em components/quality/qualityTabletModules.ts. */
  { label: 'Sistema SGQ', route: '/pageprincipal/qualidade', icon: ShieldCheck, action: 'sectorTablet', sectorKey: 'qualidade' },  { label: 'Compras', route: '/pageprincipal/compras', icon: ShoppingCart, action: 'sectorTablet', sectorKey: 'compras', children: [
    { label: 'Cadastro e Homologação de Fornecedores', route: '/pageprincipal/cadastros/fornecedores', icon: Users },
    { label: 'Central de Compras', route: '/pageprincipal/compras', icon: ShoppingCart },
    { label: 'Solicitação de Compra', route: '/pageprincipal/compras/solicitacao', icon: FilePlus2 },
    { label: 'Requisições de Compra', route: '/pageprincipal/compras/requisicoes', icon: ClipboardList },
    { label: 'Central de compras / RFQ', route: '/pageprincipal/compras/rfq' },
    { label: 'Solicitações internas', route: '/pageprincipal/compras-solicitacao' },
    { label: 'Recebimentos', route: '/pageprincipal/recebimento-materiais' },
    { label: 'Análise de preços', route: '/pageprincipal/compras/analise-precos', icon: BarChart3 },
    { label: 'Relatórios', route: '/pageprincipal/compras/relatorios' }  ] },  { label: 'Configurações', route: '/pageprincipal/administracao-configuracoes', icon: Settings, action: 'sectorTablet', sectorKey: 'rh-diretoria' },  { label: 'Configurações de Usuário', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },  { label: 'Central de Evolução', route: '/pageprincipal/administracao/central-evolucao', icon: ListChecks, minNivel: 8 },  { label: 'Fiscal', route: '/pageprincipal/fiscal', icon: FileText, action: 'sectorTablet', sectorKey: 'fiscal', children: [
    { label: 'Central Fiscal', route: '/pageprincipal/fiscal', icon: FileText },
    { label: 'Ano Fiscal', route: '/pageprincipal/fiscal/ano', icon: BookOpen },
    { label: 'Classificação Fiscal', route: '/pageprincipal/fiscal/classificacao', icon: Landmark },
    { label: 'Auditoria Documental', route: '/pageprincipal/fiscal/auditoria-documental', icon: ShieldCheck },
    { label: 'Estorno de Lançamentos', route: '/pageprincipal/fiscal/estorno', icon: RotateCcw },
    { label: 'Painel Razão Geral', route: '/pageprincipal/fiscal/razao', icon: Scale },
    { label: 'Emissão de NF-e', route: '/pageprincipal/fiscal/emissao' },
    { label: 'Carteira de NF-e', route: '/pageprincipal/fiscal/carteira-nfe' },
    { label: 'NF-e de entradas', route: '/pageprincipal/fiscal/nfe-entradas' },
    { label: 'Previsão de caixa', route: '/pageprincipal/fiscal/previsao-caixa' },
    { label: 'Parâmetros fiscais', route: '/pageprincipal/fiscal/parametros' },
    { label: 'Pendências fiscais', route: '/pageprincipal/fiscal/pendencias' },
    { label: 'Tablet Fiscal (painel flutuante)', route: '/pageprincipal/fiscal', icon: Monitor, action: 'moduleTablet', tabletKey: 'fiscal' }  ] },  { label: 'Central de Ajuda', route: '/pageprincipal/ajuda', icon: CircleHelp },  { label: 'Vendas', route: '/pageprincipal/vendas', icon: ShoppingCart, action: 'sectorTablet', sectorKey: 'vendas', children: [
    { label: 'Dashboard comercial', route: '/pageprincipal/vendas' },
    { label: 'Status do pedido', route: '/pageprincipal/vendas/status' },
    { label: 'Pedidos e faturamento', route: '/pageprincipal/vendas/pedidos-faturamento' },
    { label: 'Novo pedido', route: '/pageprincipal/vendas/novo-pedido' },
    { label: 'PDV / venda rápida', route: '/pageprincipal/vendas/pdv' },
    { label: 'Catálogo digital', route: '/pageprincipal/vendas/catalogo-digital' },
    { label: 'Gestão do catálogo', route: '/pageprincipal/vendas/catalogo-digital/gestao' },
    { label: 'Lista de Preços por Cliente', route: '/pageprincipal/vendas/lista-precos-cliente', icon: FileText },
    { label: 'Orçamentos e análise de custos', route: '/pageprincipal/vendas/orcamentos' },
    { label: 'Metas', route: '/pageprincipal/vendas/metas' },
    { label: 'Relatórios', route: '/pageprincipal/vendas/relatorios' },
  ] },  { label: 'Logística / Expedição', route: '/pageprincipal/expedicao/portaria', icon: Truck, action: 'sectorTablet', sectorKey: 'logistica' },  { label: 'Estoque', route: '/pageprincipal/estoque', icon: Package, action: 'sectorTablet', sectorKey: 'estoque', children: [
    { label: 'Saldos de estoque', route: '/pageprincipal/estoque/saldos' },
    { label: 'Endereços físicos', route: '/pageprincipal/estoque/enderecos' },
    { label: 'Movimentações', route: '/pageprincipal/estoque/movimentacoes' },
    { label: 'Ajustes', route: '/pageprincipal/estoque/ajustes' },
    { label: 'Separação', route: '/pageprincipal/estoque/separacao' },
    { label: 'Recebimento de lotes', route: '/pageprincipal/estoque/recebimento-lotes' },
    { label: 'Validade e FIFO / PEPS', route: '/pageprincipal/estoque/validade', icon: Clock },
    { label: 'Etiquetas e código de barras', route: '/pageprincipal/estoque/etiquetas', icon: Barcode },
    { label: 'Curva ABC de valorização', route: '/pageprincipal/estoque/curva-abc', icon: BarChart3 },
    { label: 'Auditoria de Saldos', route: '/pageprincipal/estoque/auditoria-saldos', icon: Scale },
    { label: 'Balanço de Estoque', route: '/pageprincipal/estoque/balanco', icon: Archive },
    { label: 'Regras de Depreciação', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
    { label: 'Rastreabilidade de Lotes', route: '/pageprincipal/estoque/rastreabilidade', icon: Search },
    { label: 'Tablet Estoque (painel flutuante)', route: '/pageprincipal/estoque', icon: Monitor, action: 'moduleTablet', tabletKey: 'estoque' },
  ] },  { label: 'Almoxarifado', route: '/pageprincipal/almoxarifado/inventario-mestre', icon: Warehouse, action: 'sectorTablet', sectorKey: 'estoque', children: [
    { label: 'Inventário mestre / FIFO e lotes', route: '/pageprincipal/almoxarifado/inventario-mestre' },
    { label: 'Controle e Saída de Material', route: '/pageprincipal/almoxarifado/saida-material', icon: LogOut },
  ] },  { label: 'Engenharia de Produto (BOM)', route: '/pageprincipal/engenharia', icon: Database, action: 'sectorTablet', sectorKey: 'engenharia', children: [
    { label: 'Central de Engenharia', route: '/pageprincipal/engenharia' },
    { label: 'Catálogo de itens', route: '/pageprincipal/engenharia/produtos' },
    { label: 'Estrutura BOM', route: '/pageprincipal/engenharia/bom-mestre' },
    { label: 'Roteiros de fabricação', route: '/pageprincipal/engenharia/roteiros' },
    { label: 'Revisões BOM', route: '/pageprincipal/engenharia/revisoes-bom' },
  ] },  { label: 'Manutenção', route: '/pageprincipal/manutencao', icon: Wrench, action: 'sectorTablet', sectorKey: 'manutencao', children: [
    { label: 'Central de manutenção', route: '/pageprincipal/manutencao' },
    { label: 'Ordens de manutenção', route: '/pageprincipal/manutencao/ordens' },
    { label: 'Cronograma', route: '/pageprincipal/manutencao/cronograma' },
    { label: 'Indicadores', route: '/pageprincipal/manutencao/indicadores' },
    { label: 'Tablet Manutenção (painel flutuante)', route: '/pageprincipal/manutencao', icon: Monitor, action: 'moduleTablet', tabletKey: 'manutencao' },
  ] },  { label: 'Relatórios', route: '/pageprincipal/relatorios', icon: BarChart3, action: 'sectorTablet', sectorKey: 'rh-diretoria', children: [
    { label: 'Painel da diretoria', route: '/pageprincipal/relatorios' },
    { label: 'Vendas · gráficos', route: '/pageprincipal/vendas/dashboard-graficos' },
    { label: 'PCP · dashboard OEE', route: '/pageprincipal/pcp/dashboard-oee' },
    { label: 'Qualidade · RNC', route: '/pageprincipal/qualidade/dashboard-rnc' },
  ] }
]

/** Módulos que o perfil OPERADOR_FABRIL enxerga no menu e na barra de acesso rápido.
 *  O SGQ entra porque o paquímetro e a liberação de lote são rotinas de bancada, não de escritório. */
const MODULOS_DO_OPERADOR = new Set(['Chão de Fábrica', 'Sistema SGQ'])

export default function ERPHorizontalShell({ children, operatorName = 'Usuário ERP' }: { children: ReactNode; operatorName?: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [startMenuOpen, setStartMenuOpen] = useState(false)
  const [moduleSearch, setModuleSearch] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [pcpTabletOpen, setPcpTabletOpen] = useState(false)
  const [sgqTabletKey, setSgqTabletKey] = useState<ModuleTabletKey | null>(null)
  const [sectorTabletKey, setSectorTabletKey] = useState<SectorTabletKey | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [sessionOperator, setSessionOperator] = useState('Usuário ERP')
  const [dataEpoch, setDataEpoch] = useState(0)
  const [sessionNivel, setSessionNivel] = useState(0)
  const [sessionPerfil, setSessionPerfil] = useState('')
  const [sessionEmpresa, setSessionEmpresa] = useState('')
  const [sessionEmpresaId, setSessionEmpresaId] = useState('')
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState('')
  const unreadNotifications = notifications.filter(item => !item.lida).length
  const ref = useRef<HTMLDivElement>(null)

  // Nível administrativo e perfil da sessão: restringem itens do menu (ex.: Configurações de Usuário, nível 8/9;
  // OPERADOR_FABRIL vê apenas o Chão de Fábrica). É apenas sinalização visual; a concessão real continua no RLS
  // e nas RPCs security definer — esconder o atalho nunca autoriza nem bloqueia dados.
  useEffect(() => {
    let ativo = true
    void (async () => {
      const { data } = await supabase.auth.getUser()
      if (!data.user) return
      const usuario = await supabase
        .from('erp_usuarios')
        .select('nome,login_nome,email,nivel_admin,perfil')
        .eq('auth_user_id', data.user.id)
        .eq('ativo', true)
        .is('deleted_at', null)
        .maybeSingle<{ nome: string | null; login_nome: string | null; email: string | null; nivel_admin: number; perfil: string | null }>()
      if (!ativo) return
      if (operatorName === 'Usuário ERP') {
        setSessionOperator(usuario.data?.nome?.trim() || usuario.data?.login_nome?.trim() || usuario.data?.email?.trim() || data.user.email || 'Usuário ERP')
      }
      setSessionNivel(Number(usuario.data?.nivel_admin ?? 0))
      setSessionPerfil(String(usuario.data?.perfil ?? '').trim().toUpperCase())
    })()
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Identidade da empresa autenticada (nome padrão do link/aba): vem do cadastro, nunca de texto fixo.
  useEffect(() => {
    let ativo = true
    void (async () => {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (typeof tenant.data !== 'string' || !tenant.data) return
      const empresa = await supabase
        .from('erp_empresas')
        .select('nome_fantasia,razao_social')
        .eq('id', tenant.data)
        .maybeSingle<{ nome_fantasia: string | null; razao_social: string | null }>()
      if (!ativo) return
      const nome = empresa.data?.nome_fantasia?.trim() || empresa.data?.razao_social?.trim() || ''
      if (nome) setSessionEmpresa(nome)
    })()
    return () => { ativo = false }
  }, [operatorName])

  useEffect(() => {
    let ativo = true
    void (async () => {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (typeof tenant.data !== 'string' || !tenant.data) return
      if (!ativo) return
      setSessionEmpresaId(tenant.data)
      const empresa = await supabase
        .from('erp_empresas')
        .select('nome_fantasia,razao_social')
        .eq('id', tenant.data)
        .maybeSingle<{ nome_fantasia: string | null; razao_social: string | null }>()
      if (!ativo) return
      const nome = empresa.data?.nome_fantasia?.trim() || empresa.data?.razao_social?.trim() || ''
      if (nome) setSessionEmpresa(nome)
    })()
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    if (!sessionEmpresaId) return
    let ativo = true
    const carregarNotificacoes = async () => {
      setNotificationsLoading(true)
      const { data, error } = await supabase
        .from('erp_notificacoes_setor')
        .select('id,titulo,mensagem,rota_destino,lida,created_at,setor_origem,setor_destino')
        .eq('empresa_id', sessionEmpresaId)
        .gt('expira_em', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(30)
      if (!ativo) return
      if (error) {
        setNotificationsError('Não foi possível consultar as notificações permitidas para este setor.')
      } else {
        setNotificationsError('')
        setNotifications(data ?? [])
      }
      setNotificationsLoading(false)
    }
    void carregarNotificacoes()
    const channel = supabase
      .channel(`erp-shell-notifications-${sessionEmpresaId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'erp_notificacoes_setor', filter: `empresa_id=eq.${sessionEmpresaId}` }, () => { void carregarNotificacoes() })
      .subscribe()
    return () => {
      ativo = false
      void supabase.removeChannel(channel)
    }
  }, [sessionEmpresaId])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) { setOpenMenu(null); setStartMenuOpen(false); setNotificationsOpen(false); setHelpOpen(false) }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  // Atualização automática por mudanças reais no banco, sem botão manual.
  // A mudança de dados remonta apenas a área de trabalho (recarrega as consultas da tela);
  // o navegador não é recarregado, para não perder a sessão nem o estado do shell.
  useEffect(() => {
    let refreshTimer: number | undefined
    // Cada montagem recebe um tópico exclusivo: evita reutilizar um canal Realtime
    // ainda inscrito durante remontagens rápidas (StrictMode/navegação).
    const channel = supabase
      .channel(`erp-global-data-refresh-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        if (document.visibilityState !== 'visible') return
        const routeIsEditing = /\/(novo|editar|cadastro|pedido|rfq|emissao|configuracoes|configuracao|form|apontamento|recebimento|transferencia|inventario|assinatura|login)([-/]|$)/i.test(window.location.pathname)
        const active = document.activeElement
        const userIsTyping = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement || (active instanceof HTMLElement && active.isContentEditable)
        if (routeIsEditing || userIsTyping) return
        if (refreshTimer !== undefined) window.clearTimeout(refreshTimer)
        refreshTimer = window.setTimeout(() => setDataEpoch(value => value + 1), 900)
      })
      .subscribe()
    return () => {
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer)
      void supabase.removeChannel(channel)
    }
  }, [])

  const moduleLabel = pathname.startsWith('/pageprincipal/cadastros') ? 'Cadastros Mestres'
    : pathname.startsWith('/pageprincipal/comissoes') || pathname.startsWith('/comissoes') ? 'Comissões'
    : pathname.startsWith('/pageprincipal/controladoria') || pathname.startsWith('/controladoria') ? 'Controladoria'
    : pathname.startsWith('/pageprincipal/pcp') || pathname.startsWith('/pcp') ? 'Engenharia e PCP'
    : pathname.startsWith('/pageprincipal/chao-de-fabrica') ? 'Chão de Fábrica'
    : pathname.startsWith('/pageprincipal/estoque') ? 'Estoque'
    : pathname.startsWith('/pageprincipal/almoxarifado') ? 'Almoxarifado'
    : pathname.startsWith('/pageprincipal/engenharia') ? 'Engenharia de Produto (BOM)'
    : pathname.startsWith('/pageprincipal/qualidade') ? 'Sistema SGQ'
    : pathname.startsWith('/pageprincipal/rh') || pathname.startsWith('/rh') ? 'RH / Departamento Pessoal'
    : pathname.startsWith('/pageprincipal/paquimetro') ? 'Sistema SGQ'
    : pathname.startsWith('/pageprincipal/compras') || pathname.startsWith('/compras') ? 'Compras'
    : pathname.startsWith('/pageprincipal/administracao/central-evolucao') ? 'Central de Evolução'
    : pathname.startsWith('/pageprincipal/administracao-configuracoes') || pathname.startsWith('/configuracoes-adm') || pathname.startsWith('/administracao-configuracoes') ? 'Configurações'
    : pathname.startsWith('/pageprincipal/financeiro') || pathname.startsWith('/financeiro') ? 'Financeiro'
    : pathname.startsWith('/pageprincipal/fiscal') || pathname.startsWith('/fiscal') ? 'Fiscal'
    : null
  const visibleMenus: MenuItem[] = menus.filter(menu => menu.minNivel === undefined || sessionNivel >= menu.minNivel)
    .filter(menu => sessionPerfil !== 'OPERADOR_FABRIL' || MODULOS_DO_OPERADOR.has(menu.label))
    .map(menu => (menu.children ? { ...menu, children: menu.children.filter(child => child.minNivel === undefined || sessionNivel >= child.minNivel) } : menu))
  const currentModuleMenu = moduleLabel
    ? visibleMenus.find(menu => menu.label === moduleLabel) ?? { label: moduleLabel, route: '/' + pathname.split('/')[1], icon: Home }
    : undefined
  const routeMenu = visibleMenus.find(menu => menu.children?.some(child => child.route === pathname))
    ?? visibleMenus.find(menu => menu.route === pathname)
    ?? visibleMenus.find(menu => pathname.startsWith(menu.route + '/'))
  const current = routeMenu ?? currentModuleMenu

  const normalizedSearch = moduleSearch.trim().toLocaleLowerCase('pt-BR')
  const searchedMenus = normalizedSearch ? visibleMenus.map(menu => ({ ...menu, children: menu.children?.filter(child => child.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch) || menu.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch)) })).filter(menu => menu.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch) || menu.route.toLocaleLowerCase('pt-BR').includes(normalizedSearch) || Boolean(menu.children?.length)) : visibleMenus
  useEffect(() => {
    setOpenMenu(null)
    setStartMenuOpen(false)
  }, [pathname])
  const openMenuItem = (item: Pick<MenuItem, 'route' | 'action' | 'tabletKey' | 'sectorKey'>) => {
    if (item.action === 'pcpTablet') {
      setPcpTabletOpen(true)
      setOpenMenu(null)
      return
    }
    // Ordem do proprietário (#108): o clique no módulo abre o tablet do SGQ em vez de navegar direto.
    if (item.action === 'sgqTablet') {
      setSgqTabletKey('sgq')
      setOpenMenu(null)
      return
    }
    // Ordem do proprietário (#104): cada módulo do menu ganha o seu painel flutuante com as rotinas do setor.
    if (item.action === 'sectorTablet' && item.sectorKey) {
      setSectorTabletKey(item.sectorKey)
      setOpenMenu(null)
      return
    }
    if (item.action === 'moduleTablet') {
      setSgqTabletKey(item.tabletKey ?? 'sgq')
      setOpenMenu(null)
      return
    }
    go(item.route)
  }

  const contextualHelp = resolveContextualHelp(pathname)
  const menuLeafLabel = current?.children?.find(child => child.route === pathname)?.label ?? current?.label
  const pageTitle = resolvePageIntro(pathname)?.title ?? menuLeafLabel ?? 'Central de Comando Industrial'
  useEffect(() => {
    document.title = ['SYSNQRA ERP', sessionEmpresa, pageTitle].filter(Boolean).join(' · ')
  }, [sessionEmpresa, pageTitle])

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  const go = (route: string) => {
    setOpenMenu(null)
    
    
    navigate(route)
  }

  return (
    <div className="erp-horizontal-shell" ref={ref}>
      <header className="erp-windows-topbar">
        <div className="erp-windows-system-brand">ERP &amp; SGQ INDUSTRIAL</div>
        <div className="erp-windows-page-title" aria-live="polite">{pageTitle}</div>
        <div className="erp-windows-session">
          <time dateTime={now.toISOString()}>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(now)} <span>·</span> {new Intl.DateTimeFormat('pt-BR', { timeStyle: 'medium' }).format(now)}</time>
          <div className="erp-windows-user"><UserRound size={14} /><span>{operatorName === 'Usuário ERP' ? sessionOperator : operatorName}</span></div>
          <button type="button" className="erp-windows-logout" onClick={() => void logout()} title="Sair da sessão" aria-label="Sair da sessão"><LogOut size={13} /></button>
        </div>
      </header>
      {(buildForaDaLinhagem || __SYNQRA_CARIMBO__.commit === 'desconhecido') && <p className="erp-windows-release-alert" role="alert">
        {buildForaDaLinhagem
          ? `PRODUÇÃO SERVINDO BUILD FORA DA LINHAGEM OFICIAL: este bundle veio da branch "${__SYNQRA_CARIMBO__.branch}" (${carimboBuild}), e a produção oficial é ${__SYNQRA_CARIMBO__.branchOficial}. As telas abaixo são ANTIGAS — não lance pedido, nota ou apontamento aqui.`
          : 'BUILD SEM CARIMBO DE GIT: não é possível provar de qual commit este deploy saiu. Trate esta tela como não oficialmente publicada.'}
      </p>}
      <main key={`erp-workspace-${dataEpoch}`} className={`erp-horizontal-workspace pb-24${pathname.startsWith('/fiscal') || pathname.includes('/nfe') || pathname.startsWith('/vendas/fiscal') || pathname.includes('nota-fiscal') ? ' erp-horizontal-workspace-fiscal' : ' erp-horizontal-workspace-compact'}`}>
        {children}
      </main>
      <div className="erp-windows-taskbar" role="navigation" aria-label="Barra inferior do SYSNQRA">
        <div className="erp-taskbar-left">
          <div className="erp-windows-start-anchor">
          <button className={`erp-windows-start-button ${startMenuOpen ? 'is-open' : ''}`} type="button" aria-label="Abrir menu principal" aria-expanded={startMenuOpen} title="Menu principal" onClick={() => { setStartMenuOpen(value => !value); setOpenMenu(null) }}>
            <span className="erp-windows-logo" aria-hidden="true"><i /><i /><i /><i /></span><span className="erp-windows-start-label">Menu</span>
          </button>
          {startMenuOpen && <section className="erp-windows-start-menu" aria-label="Menu principal do ERP">
            <div className="erp-windows-start-heading">
              <div><strong>SYSNQRA ERP & SGQ INDUSTRIAL</strong><small>Menu de módulos</small></div>
              <button type="button" aria-label="Fechar menu" onClick={() => setStartMenuOpen(false)}><X size={14} /></button>
            </div>
            <label className="erp-windows-menu-search">
              <Search size={14} />
              <input value={moduleSearch} onChange={event => setModuleSearch(event.target.value)} placeholder="Pesquisar módulo ou rotina..." aria-label="Pesquisar módulo ou rotina" />
              {moduleSearch && <button type="button" aria-label="Limpar pesquisa" onClick={() => setModuleSearch('')}><X size={12} /></button>}
            </label>
            <div className="erp-windows-menu-list">
              {searchedMenus.map(menu => {
                const Icon = menu.icon ?? Home
                const hasChildren = Boolean(menu.children?.length)
                const expanded = openMenu === menu.label || Boolean(normalizedSearch && menu.children?.length)
                return <div className="erp-windows-menu-group" key={menu.label}>
                  <div className={`erp-windows-menu-row ${current?.label === menu.label ? 'is-active' : ''}`}>
                    <button type="button" className="erp-windows-menu-main" onClick={() => {
                      if (menu.action) { setStartMenuOpen(false); openMenuItem(menu) }
                      else if (hasChildren) { setOpenMenu(value => value === menu.label ? null : menu.label);  }
                      else { setStartMenuOpen(false); openMenuItem(menu) }
                    }}>
                      <Icon size={16} /><span>{menu.label}</span>
                    </button>
                    {hasChildren && <button type="button" className="erp-windows-menu-expand" aria-label={`Expandir ${menu.label}`} aria-expanded={expanded} onClick={() => { setOpenMenu(value => value === menu.label ? null : menu.label);  }}>{expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>}
                  </div>
                  {hasChildren && expanded && <div className="erp-windows-menu-children">
                    {menu.children?.filter(child => !normalizedSearch || child.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch) || menu.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch)).map(child => { const ChildIcon = child.icon; const active = pathname === child.route; return <button type="button" key={child.label + child.route} className={`${active ? (child.route === '/pageprincipal/compras/rfq' ? 'is-active is-rfq-active' : 'is-active') : ''}`} onClick={() => { setStartMenuOpen(false); if (child.action) openMenuItem(child); else go(child.route) }}>{ChildIcon && <ChildIcon size={14} />}<span>{child.label}</span></button> })}
                  </div>}
                </div>
              })}
              {searchedMenus.length === 0 && <p className="erp-windows-no-results">Nenhum módulo ou rotina encontrado.</p>}
            </div>
            <div className="erp-windows-start-footer"><UserRound size={13} /><span>{operatorName === 'Usuário ERP' ? sessionOperator : operatorName}</span><button type="button" title="Sair da sessão" onClick={() => void logout()}><LogOut size={13} /> Sair</button></div>
          </section>}
        </div>
                  <label className="erp-taskbar-search">
          <Search size={14} />
          <input value={moduleSearch} onChange={event => { setModuleSearch(event.target.value); setStartMenuOpen(true) }} onFocus={() => setStartMenuOpen(true)} placeholder="Pesquisar módulo..." aria-label="Pesquisar módulo" />
          {moduleSearch && <button type="button" aria-label="Limpar pesquisa" onClick={() => setModuleSearch('')}><X size={12} /></button>}
        </label>
        </div>
        <div className="erp-taskbar-right">
          <div className="erp-taskbar-company" title={sessionEmpresa || 'Empresa ativa não identificada'}><Factory size={13} /><span>{sessionEmpresa || 'Empresa ativa'}</span></div>
          <time className="erp-taskbar-clock" dateTime={now.toISOString()}>{new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' }).format(now)}</time>
          <div className="erp-taskbar-notifications">
            <button type="button" className="erp-taskbar-icon" title="Notificações" aria-label={`Notificações: ${unreadNotifications} não lidas`} aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen(value => !value); setStartMenuOpen(false); setHelpOpen(false) }}>
              <Bell size={16} />{unreadNotifications > 0 && <span className="erp-taskbar-notification-count">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}
            </button>
            {notificationsOpen && <section className="erp-taskbar-notifications-panel" role="dialog" aria-label="Notificações da empresa ativa">
              <header><strong>Notificações</strong><span>{unreadNotifications} não lidas</span><button type="button" aria-label="Fechar notificações" onClick={() => setNotificationsOpen(false)}><X size={14} /></button></header>
              {notificationsLoading && <p className="erp-taskbar-notice-state">Consultando notificações…</p>}
              {notificationsError && <p className="erp-taskbar-notice-error">{notificationsError}</p>}
              {!notificationsLoading && !notificationsError && notifications.length === 0 && <p className="erp-taskbar-notice-state">Nenhuma notificação disponível para seu setor.</p>}
              <div className="erp-taskbar-notice-list">
                {notifications.map(item => <button type="button" key={item.id} className={item.lida ? 'erp-taskbar-notice is-read' : 'erp-taskbar-notice is-unread'} onClick={() => {
                  setNotificationsOpen(false)
                  if (item.rota_destino && (item.rota_destino === '/pageprincipal' || item.rota_destino.startsWith('/pageprincipal/'))) navigate(item.rota_destino)
                }}>
                  <span className="erp-taskbar-notice-title">{item.titulo}</span>
                  <span className="erp-taskbar-notice-message">{item.mensagem}</span>
                  <small>{item.setor_origem} → {item.setor_destino} · {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.created_at))}</small>
                </button>)}
              </div>
            </section>}
          </div>
          <button type="button" className="erp-taskbar-help" title="Ajuda da tela atual" aria-expanded={helpOpen} onClick={() => { setHelpOpen(value => !value); setStartMenuOpen(false); setNotificationsOpen(false) }}><Bot size={15} /><span>Ajuda</span></button>
        </div>
      </div>
      <div className="erp-help-assistant">
        {helpOpen && <section className="erp-help-assistant-panel" role="dialog" aria-label={`Ajuda contextual: ${contextualHelp.title}`} aria-modal="false">
          <header><div className="erp-help-avatar"><Bot size={17}/></div><div><strong>Assistente SYSNQRA</strong><small>Ajuda desta tela</small></div><button type="button" aria-label="Fechar ajuda" onClick={() => setHelpOpen(false)}><X size={16}/></button></header>
          <div className="erp-help-assistant-content">
            <h2>{contextualHelp.title}</h2><p>{contextualHelp.purpose}</p>
            <strong>Como usar</strong><ol>{contextualHelp.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
            <strong>Campos e preenchimento</strong><ul>{contextualHelp.fields.map((field, index) => <li key={index}>{field}</li>)}</ul>
            {contextualHelp.buttons?.length ? <><strong>Botões e ações</strong><ul>{contextualHelp.buttons.map((button, index) => <li key={index}>{button}</li>)}</ul></> : null}
            {contextualHelp.tips?.length ? <><strong>Cuidados importantes</strong><ul>{contextualHelp.tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul></> : null}
            <small className="erp-help-status">{contextualHelp.verified ? 'Orientação cadastrada para esta rotina' : 'Orientação pendente de validação específica'} · {pathname}</small>
            <button className="erp-help-center-link" type="button" onClick={() => { setHelpOpen(false); navigate('/pageprincipal/ajuda') }}>Abrir Central de Ajuda</button>
          </div>
        </section>}
      </div>
      <PCPTabletMenuModal isOpen={pcpTabletOpen} onClose={() => setPcpTabletOpen(false)} onNavigate={(route) => { setPcpTabletOpen(false); go(route) }} />
      <ModuleTabletMenuModal moduleKey={sgqTabletKey} sessionNivel={sessionNivel} onClose={() => setSgqTabletKey(null)} onNavigate={(route) => { setSgqTabletKey(null); go(route) }} />
      <SectorTabletModal sectorKey={sectorTabletKey} onClose={() => setSectorTabletKey(null)} onNavigate={(route) => { setSectorTabletKey(null); go(route) }} />

      <style>{`
        .erp-horizontal-shell{min-height:100vh;background:linear-gradient(135deg,#eaf4f8 0%,#f4f8fb 48%,#eaf2f7 100%);color:#123b50}
        .erp-windows-topbar{height:48px;min-height:48px;display:grid;grid-template-columns:auto minmax(145px,210px) minmax(220px,1fr) auto;align-items:center;gap:10px;padding:0 10px;background:#fff;border-bottom:1px solid #cbd5e1;box-sizing:border-box;position:sticky;top:0;z-index:1600;color:#111827}
        .erp-windows-start-anchor{position:relative;height:100%;display:flex;align-items:center}
        .erp-windows-start-button{min-width:76px;height:34px;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 8px;border:1px solid #d1d5db;border-radius:2px;background:#fff;cursor:pointer}
        .erp-windows-start-button:hover,.erp-windows-start-button.is-open{background:#eaf5f8;border-color:#2d8db8}
        .erp-windows-logo{width:17px;height:17px;display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(2,1fr);gap:2px;flex:0 0 17px;transform:skewY(-4deg)}.erp-windows-logo i{display:block;background:#2d8db8}.erp-windows-logo i:nth-child(2),.erp-windows-logo i:nth-child(3){background:#48b7c7}.erp-windows-start-label{font-size:11px;font-weight:700;color:#123b50}
        .erp-windows-quick-search,.erp-windows-menu-search{height:30px;display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid #cbd5e1;background:#fff;color:#475569;box-sizing:border-box}
        .erp-windows-quick-search:focus-within,.erp-windows-menu-search:focus-within{border-color:#2d8db8;box-shadow:0 0 0 1px rgba(45,141,184,.15)}
        .erp-windows-quick-search input,.erp-windows-menu-search input{width:100%;min-width:0;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;font-size:11px!important;color:#111827}
        .erp-windows-quick-search button,.erp-windows-menu-search button{border:0;background:transparent;display:flex;align-items:center;justify-content:center;padding:2px;cursor:pointer}
        .erp-windows-system-title{display:flex;min-width:0;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;text-align:center}
        .erp-windows-system-title strong{font-size:13px;font-weight:800;letter-spacing:.06em;color:#123b50;white-space:nowrap}
        .erp-windows-system-title span{font-size:9px;font-weight:600;color:#64748b;letter-spacing:.06em;white-space:nowrap}
        .erp-windows-session{display:flex;align-items:center;justify-content:flex-end;gap:9px;min-width:0;font-size:10px;color:#111827}
        .erp-windows-session time{white-space:nowrap;font-variant-numeric:tabular-nums}
        .erp-windows-session time span{color:#94a3b8;padding:0 2px}
        .erp-windows-user{display:flex;align-items:center;gap:5px;max-width:190px;min-width:0;padding-left:9px;border-left:1px solid #e2e8f0}
        .erp-windows-user span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
        .erp-windows-help,.erp-windows-logout{width:27px;height:27px;display:flex;align-items:center;justify-content:center;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:2px;cursor:pointer}
        .erp-windows-help:hover,.erp-windows-logout:hover{background:#eaf5f8;border-color:#b9d4df}
        .erp-windows-start-menu{position:absolute;top:47px;left:0;width:min(340px,calc(100vw - 16px));max-height:min(72vh,620px);display:flex;flex-direction:column;background:#fff;border:1px solid #cbd5e1;box-shadow:0 12px 32px rgba(15,23,42,.2);z-index:1800}
        .erp-windows-start-heading{height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
        .erp-windows-start-heading div{display:flex;flex-direction:column;gap:2px}.erp-windows-start-heading strong{font-size:11px;color:#123b50}.erp-windows-start-heading small{font-size:9px;color:#64748b}
        .erp-windows-start-heading>button{width:26px;height:26px;display:flex;align-items:center;justify-content:center;border:0;background:transparent;cursor:pointer}
        .erp-windows-menu-search{margin:9px 10px 7px;flex:0 0 30px}
        .erp-windows-menu-list{padding:0 6px 8px;overflow:auto;min-height:0}
        .erp-windows-menu-row{min-height:34px;display:flex;align-items:center;border:1px solid transparent}
        .erp-windows-menu-row.is-active{background:#edf6fa;border-color:#d5e8ef}
        .erp-windows-menu-main{flex:1;min-width:0;min-height:32px;display:flex;align-items:center;gap:9px;padding:0 8px;border:0;background:transparent;text-align:left;color:#1e293b;font-size:11px;cursor:pointer}
        .erp-windows-menu-main span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .erp-windows-menu-main:hover,.erp-windows-menu-expand:hover{background:#f1f5f9}
        .erp-windows-menu-expand{width:30px;align-self:stretch;display:flex;align-items:center;justify-content:center;border:0;background:transparent;cursor:pointer;color:#475569}
        .erp-windows-menu-children{margin:0 0 4px 24px;padding:2px 0 2px 8px;border-left:1px solid #cbd5e1}
        .erp-windows-menu-children button{display:flex;align-items:center;gap:8px;width:100%;min-height:29px;padding:5px 8px;border:0;background:#fff;text-align:left;color:#334155;font-size:10px;cursor:pointer}
        .erp-windows-menu-children button>svg{flex:0 0 auto}.erp-windows-menu-children button>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .erp-windows-menu-children button:hover,.erp-windows-menu-children button.is-active{background:#eaf5f8;color:#123b50}
        .erp-windows-menu-children button.is-rfq-active{background:#1d5fd1!important;border-color:#1d5fd1!important;color:#fff!important;font-weight:800;box-shadow:inset 3px 0 #0b2545}
        .erp-windows-no-results{margin:12px 8px;font-size:10px;color:#64748b}
        .erp-windows-start-footer{min-height:38px;display:flex;align-items:center;gap:6px;padding:0 10px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:10px;color:#334155}
        .erp-windows-start-footer span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .erp-windows-start-footer button{height:25px;display:flex;align-items:center;gap:4px;padding:0 7px;border:1px solid #cbd5e1;background:#fff;border-radius:2px;font-size:10px;cursor:pointer}
        .erp-windows-help-panel{position:absolute;right:40px;top:46px;z-index:1800;width:min(370px,90vw);max-height:75vh;overflow:auto;padding:10px 12px;border:1px solid #b9cbd3;background:#fff;box-shadow:0 6px 16px rgba(18,59,80,.16);font-size:10px;line-height:1.45;color:#173b4a}
        .erp-windows-help-panel p{margin:5px 0}.erp-windows-help-panel ol,.erp-windows-help-panel ul{margin:4px 0 8px;padding-left:17px}.erp-windows-help-panel li{margin-bottom:3px}.erp-windows-help-panel small{display:block;border-top:1px solid #e2e8f0;padding-top:7px;color:#647b85}
        .erp-windows-help-panel>button{margin-top:7px;height:28px;padding:0 9px;border:1px solid #2d8db8;background:#2d8db8;color:#fff;border-radius:2px;cursor:pointer}
        .erp-windows-release-alert{margin:0;padding:7px 12px;background:#7f1d1d;color:#fff;font-size:11px;font-weight:700;line-height:1.35}
        .erp-help-assistant{position:fixed;right:18px;bottom:82px;z-index:2200;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
        .erp-help-floating-button{display:flex;align-items:center;gap:7px;height:42px;padding:0 12px 0 6px;border:1px solid #1d6688;border-radius:24px;background:#123b50;color:#fff;box-shadow:0 4px 14px rgba(18,59,80,.25);cursor:pointer;transition:transform .15s,box-shadow .15s}
        .erp-help-floating-button:hover{transform:translateY(-2px);box-shadow:0 7px 18px rgba(18,59,80,.3)}
        .erp-help-floating-avatar{width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:#48b7c7;color:#123b50}
        .erp-help-floating-label{font-size:11px;font-weight:800;letter-spacing:.02em}
        .erp-help-assistant-panel{width:min(390px,calc(100vw - 28px));max-height:min(72vh,680px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #b9d4df;border-radius:12px;background:#fff;box-shadow:0 12px 36px rgba(18,59,80,.24);color:#173b4a}
        .erp-help-assistant-panel>header{display:flex;align-items:center;gap:9px;padding:12px 14px;background:#123b50;color:#fff}
        .erp-help-avatar{width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:#48b7c7;color:#123b50}
        .erp-help-assistant-panel>header>div:nth-child(2){display:flex;flex:1;flex-direction:column;gap:2px}
        .erp-help-assistant-panel>header strong{font-size:12px}.erp-help-assistant-panel>header small{font-size:10px;color:#d5eaf0}
        .erp-help-assistant-panel>header>button{width:28px;height:28px;display:grid;place-items:center;border:0;border-radius:6px;background:transparent;color:#fff;cursor:pointer}
        .erp-help-assistant-panel>header>button:hover{background:rgba(255,255,255,.14)}
        .erp-help-assistant-content{overflow:auto;padding:13px 15px;font-size:11px;line-height:1.5}
        .erp-help-assistant-content h2{margin:0 0 6px;font-size:14px;font-weight:800;color:#123b50}
        .erp-help-assistant-content p{margin:0 0 11px;color:#475569}
        .erp-help-assistant-content strong{display:block;margin:10px 0 4px;font-size:11px;color:#123b50}
        .erp-help-assistant-content ol,.erp-help-assistant-content ul{margin:4px 0 9px;padding-left:19px}
        .erp-help-assistant-content li{margin-bottom:4px;color:#334155}
        .erp-help-assistant-content .erp-help-status{display:block;margin-top:10px;padding-top:9px;border-top:1px solid #e2e8f0;color:#64748b;font-size:9px}
        .erp-help-center-link{margin-top:10px;padding:7px 10px;border:1px solid #2d8db8;border-radius:5px;background:#2d8db8;color:#fff;font-size:10px;font-weight:700;cursor:pointer}
        @media(max-width:650px){.erp-help-assistant{right:12px;bottom:76px}.erp-help-floating-button{height:40px}.erp-help-assistant-panel{max-height:68vh}}
        @media print{.erp-help-assistant{display:none!important}}
        .erp-horizontal-workspace{width:100%;max-width:100%;min-width:0;min-height:calc(100vh - 48px);padding:8px;box-sizing:border-box;background:linear-gradient(135deg,#eaf4f8 0%,#f4f8fb 48%,#eaf2f7 100%)}
        .erp-horizontal-workspace .bg-white{background-color:#f8fcfe!important}.erp-horizontal-workspace .bg-slate-50{background-color:#edf6fa!important}.erp-horizontal-workspace .bg-slate-100{background-color:#e7f1f6!important}
        .erp-horizontal-workspace .border-slate-200{border-color:#c9dde5!important}.erp-horizontal-workspace .border-slate-300{border-color:#b9d0dc!important}.erp-horizontal-workspace .text-slate-900{color:#123b50!important}.erp-horizontal-workspace .text-slate-700{color:#315466!important}
        .erp-horizontal-workspace .rounded-xl,.erp-horizontal-workspace .rounded-2xl{border-radius:4px!important}.erp-horizontal-workspace .rounded-lg{border-radius:3px!important}
        .erp-horizontal-workspace table thead th{background:#dcecf2;color:#17445a;border-bottom-color:#b9d4df}.erp-horizontal-workspace table tbody tr:nth-child(even){background-color:#f0f7fa}.erp-horizontal-workspace table tbody tr:hover{background-color:#e0f1f7}
        .erp-horizontal-workspace input:focus,.erp-horizontal-workspace select:focus,.erp-horizontal-workspace textarea:focus{border-color:#2d8db8;outline-color:#2d8db8;box-shadow:0 0 0 2px rgba(45,141,184,.12)}
        .erp-horizontal-workspace-compact h1{font-size:18px!important;line-height:1.2!important;font-weight:500!important}.erp-horizontal-workspace-compact h2{font-size:15px!important;line-height:1.25!important;font-weight:500!important}.erp-horizontal-workspace-compact h3{font-size:13px!important;line-height:1.3!important;font-weight:500!important}
        .erp-horizontal-workspace-compact p{font-size:10px!important;line-height:1.4!important}.erp-horizontal-workspace-compact table{font-size:10px!important}.erp-horizontal-workspace-compact tbody td{font-size:10px!important;line-height:1.25!important}.erp-horizontal-workspace-compact thead th{font-size:9px!important;line-height:1.2!important;font-weight:500!important}.erp-horizontal-workspace-compact button{font-size:10px}.erp-horizontal-workspace-compact label{font-size:9px}.erp-horizontal-workspace-compact input,.erp-horizontal-workspace-compact select,.erp-horizontal-workspace-compact textarea{font-size:10px}
        @media print{@page{size:A4;margin:12mm}.erp-windows-topbar,.print-hidden{display:none!important}.erp-horizontal-shell,.erp-horizontal-workspace{min-height:0!important;background:#fff!important;padding:0!important}.erp-horizontal-workspace *{box-shadow:none!important;backdrop-filter:none!important}thead{display:table-header-group}tr{break-inside:avoid}}
        @media(max-width:900px){.erp-windows-topbar{grid-template-columns:auto minmax(110px,170px) minmax(140px,1fr) auto;gap:6px;padding:0 6px}.erp-windows-session{gap:5px}.erp-windows-session time{font-size:9px}.erp-windows-user{max-width:120px;padding-left:5px}.erp-windows-system-title strong{font-size:11px}}
        @media(max-width:650px){.erp-windows-topbar{height:48px;grid-template-columns:auto minmax(0,1fr) auto;gap:6px}.erp-windows-quick-search{display:none}.erp-windows-system-title{align-items:flex-start;text-align:left}.erp-windows-system-title strong{font-size:10px;letter-spacing:0}.erp-windows-system-title span{font-size:8px}.erp-windows-session time{display:none}.erp-windows-user{max-width:90px}.erp-windows-user span{display:none}}
        @media(prefers-reduced-motion:reduce){.erp-windows-start-menu{transition:none!important}}

        /* Shell Windows 11 — topo único e barra inferior fixa aprovada em 13/12/2026. */
        .erp-horizontal-shell{padding-bottom:42px}
        .erp-windows-topbar{height:44px;min-height:44px;display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,2fr) minmax(260px,auto);gap:12px;padding:0 12px;background:#123B50;border:0;color:#fff;position:sticky;top:0;z-index:1600}
        .erp-windows-system-brand{min-width:0;color:#fff;font-size:12px;font-weight:800;letter-spacing:.04em;white-space:nowrap}
        .erp-windows-page-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;color:#fff;font-size:12px;font-weight:700}
        .erp-windows-session{gap:10px;color:#fff;font-size:10px}
        .erp-windows-session time{color:#fff}
        .erp-windows-session time span{color:#b8d7e1}
        .erp-windows-user{border-left-color:rgba(255,255,255,.24);color:#fff}
        .erp-windows-user span{color:#fff}
        .erp-windows-logout{width:28px;height:28px;border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff}
        .erp-windows-logout:hover{background:#0B6C86;border-color:#0B6C86;color:#fff}
        .erp-windows-taskbar{position:fixed;inset-inline:0;bottom:0;z-index:40;height:42px;min-height:42px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 10px;background:#123B50;color:#fff;border-top:1px solid rgba(255,255,255,.12);box-sizing:border-box}
        .erp-taskbar-left,.erp-taskbar-right{height:100%;display:flex;align-items:center;gap:8px;min-width:0}
        .erp-windows-start-anchor{position:relative;height:100%;display:flex;align-items:center}
        .erp-windows-start-button{min-width:78px;height:32px;display:inline-flex;align-items:center;justify-content:center;padding:0 14px;border:1px solid #087F9D;border-radius:2px;background:#087F9D;color:#fff;cursor:pointer}
        .erp-windows-start-button:hover,.erp-windows-start-button.is-open{background:#0B6C86;border-color:#0B6C86}
        .erp-windows-start-label{color:#fff;font-size:11px;font-weight:800}
        .erp-taskbar-search{height:30px;width:min(250px,32vw);display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid rgba(255,255,255,.28);border-radius:2px;background:rgba(255,255,255,.1);color:#fff;box-sizing:border-box}
        .erp-taskbar-search:focus-within{border-color:#70c4d4;background:rgba(255,255,255,.16)}
        .erp-taskbar-search input{width:100%;min-width:0;border:0!important;outline:0!important;background:transparent!important;color:#fff!important;font-size:11px!important}
        .erp-taskbar-search input::placeholder{color:#d6e7ec;opacity:1}
        .erp-taskbar-search button{display:flex;align-items:center;justify-content:center;padding:2px;border:0;background:transparent;color:#fff}
        .erp-windows-start-menu{position:absolute;top:auto;bottom:42px;left:0;width:min(360px,calc(100vw - 16px));max-height:min(calc(100dvh - 90px),620px);z-index:1800}
        .erp-taskbar-company{display:flex;align-items:center;gap:5px;max-width:230px;min-width:0;color:#fff;font-size:10px;font-weight:600}
        .erp-taskbar-company span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .erp-taskbar-clock{white-space:nowrap;color:#fff;font-size:10px;font-variant-numeric:tabular-nums}
        .erp-taskbar-notifications{position:relative;display:flex;align-items:center}
        .erp-taskbar-icon,.erp-taskbar-help{position:relative;height:30px;min-width:32px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;border:1px solid rgba(255,255,255,.24);border-radius:2px;background:transparent;color:#fff;cursor:pointer;font-size:10px;font-weight:700}
        .erp-taskbar-icon:hover,.erp-taskbar-help:hover{background:#0B6C86;border-color:#0B6C86}
        .erp-taskbar-notification-count{position:absolute;top:-5px;right:-5px;min-width:15px;height:15px;padding:0 3px;display:grid;place-items:center;border-radius:10px;background:#d92d20;color:#fff;font-size:8px;font-weight:800}
        .erp-taskbar-notifications-panel{position:absolute;right:0;bottom:42px;width:min(390px,calc(100vw - 20px));max-height:min(62vh,520px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #b9d4df;background:#fff;color:#123B50;box-shadow:0 10px 28px rgba(15,23,42,.22);z-index:1900}
        .erp-taskbar-notifications-panel>header{height:42px;min-height:42px;display:flex;align-items:center;gap:10px;padding:0 10px;background:#123B50;color:#fff}
        .erp-taskbar-notifications-panel>header strong{flex:1;font-size:11px}
        .erp-taskbar-notifications-panel>header span{font-size:9px;color:#d6e7ec}
        .erp-taskbar-notifications-panel>header button{width:25px;height:25px;display:grid;place-items:center;border:0;background:transparent;color:#fff}
        .erp-taskbar-notice-list{overflow:auto;padding:5px}
        .erp-taskbar-notice{width:100%;display:flex;flex-direction:column;gap:4px;padding:9px 10px;border:0;border-bottom:1px solid #e2edf1;background:#fff;color:#123B50;text-align:left;cursor:pointer}
        .erp-taskbar-notice:hover{background:#f0f8fa}
        .erp-taskbar-notice.is-unread{border-left:3px solid #087F9D;background:#f4fbfd}
        .erp-taskbar-notice-title{font-size:11px;font-weight:800}
        .erp-taskbar-notice-message{font-size:10px;line-height:1.4;overflow-wrap:anywhere}
        .erp-taskbar-notice small{font-size:9px;color:#587080}
        .erp-taskbar-notice-state,.erp-taskbar-notice-error{margin:0;padding:14px;font-size:10px;color:#587080}
        .erp-taskbar-notice-error{color:#b42318}
        .erp-help-assistant{position:fixed;right:10px;bottom:42px;z-index:50;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none}
        .erp-help-assistant-panel{pointer-events:auto;max-height:min(72vh,680px);margin-bottom:0;border-radius:3px}
        .erp-help-floating-button{display:none!important}
        .erp-horizontal-workspace{min-height:calc(100vh - 86px);padding-bottom:96px!important}
        .erp-horizontal-workspace table{max-width:100%}
        @media(max-width:900px){.erp-windows-topbar{grid-template-columns:minmax(140px,1fr) minmax(110px,1fr) minmax(220px,auto);gap:6px;padding:0 8px}.erp-windows-session{gap:6px}.erp-taskbar-company{max-width:150px}}
        @media(max-width:650px){.erp-windows-topbar{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px;padding:0 7px}.erp-windows-system-brand{font-size:10px}.erp-windows-page-title{text-align:right;font-size:10px}.erp-windows-session{grid-column:1/-1;position:absolute;right:6px;top:0;height:44px;gap:5px}.erp-windows-session time{display:none}.erp-windows-user{max-width:70px;padding-left:5px}.erp-windows-user span{font-size:9px}.erp-windows-taskbar{padding:0 5px;gap:4px}.erp-taskbar-left,.erp-taskbar-right{gap:4px}.erp-windows-start-button{min-width:58px;padding:0 8px}.erp-taskbar-search{width:min(150px,35vw)}.erp-taskbar-company{max-width:80px}.erp-taskbar-company span{font-size:8px}.erp-taskbar-clock{font-size:9px}.erp-taskbar-help{min-width:30px;padding:0 6px}.erp-taskbar-help span{display:none}}
        @media(max-width:420px){.erp-taskbar-company{display:none}.erp-taskbar-search{width:120px}.erp-taskbar-clock{display:none}}
      `}</style>
    </div>
  )
}
