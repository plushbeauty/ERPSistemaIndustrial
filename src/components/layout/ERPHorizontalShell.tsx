/*
@REVISAO: REV-SHELL-HORIZONTAL-ESCOPADO-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: sino único, ajuda canônica acessível, sem cartão nativo duplicado e clique externo sem roubo de foco.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bot, CircleHelp, ChevronDown, UserRound, UserCog, ChevronRight, Home, FileText, Factory, LogOut, Search, X, ClipboardList, ShoppingCart, Settings, FilePlus2, Users, Wallet, Warehouse, Percent, Scale, ShieldCheck, BookOpen, Landmark, Calculator, RotateCcw, Archive, FileWarning, Route, Monitor, BarChart3, Boxes, Barcode, Database, Package, Wrench, Clock, Calendar, CalendarDays, ListOrdered, PauseCircle, ListChecks } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import PCPTabletMenuModal from '../PCPTabletMenuModal'
import ModuleTabletMenuModal, { type ModuleTabletKey } from './ModuleTabletMenuModal'
import ConfiguracaoEtiquetaModal from '../print/ConfiguracaoEtiquetaModal'
import NotificacoesSetorBell from './NotificacoesSetorBell'
import { fallbackPageIntro, hasNativeIntroCard } from './pageIntroCatalog'
import { resolveWorkspaceHelp } from '../../help/workspaceHelp'

type MenuItem = {
  label: string
  route: string
  icon?: LucideIcon
  action?: 'pcpTablet' | 'sgqTablet' | 'moduleTablet'
  tabletKey?: ModuleTabletKey
  minNivel?: number
  children?: MenuItem[]
}

/**
 * Carimbo embutido no bundle pelo vite.config.ts no instante do build. Ordem do proprietario em
 * 2026-11-03: "o vercel voltou com versao antiga do sistema" — sem este selo, um deploy velho e um
 * deploy novo sao visualmente identicos e ninguem percebe a troca.
 */
const carimboBuild = `${__SYNQRA_CARIMBO__.branch}/${__SYNQRA_CARIMBO__.commit.slice(0, 7)}`
const buildForaDaLinhagem = __SYNQRA_CARIMBO__.ambiente === 'production' && !__SYNQRA_CARIMBO__.branchesDeProducaoPermitidas.includes(__SYNQRA_CARIMBO__.branch)

const menus: MenuItem[] = [
  { label: 'Financeiro', route: '/pageprincipal/financeiro', icon: Landmark, children: [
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
    { label: 'Caixa', route: '/pageprincipal/financeiro/caixa' }  ] },  { label: 'Comissões', route: '/pageprincipal/comissoes', icon: Calculator, children: [
    { label: 'Regras de Comissão', route: '/pageprincipal/comissoes/regras', icon: ClipboardList },
    { label: 'Cálculo de Comissão', route: '/pageprincipal/comissoes/calculo', icon: Calculator },
    { label: 'Perfil do Vendedor', route: '/pageprincipal/comissoes/perfil', icon: UserRound },
  ] },  { label: 'Controladoria', route: '/pageprincipal/controladoria', icon: BookOpen, children: [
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
  ] },  { label: 'RH / Departamento Pessoal', route: '/pageprincipal/rh', icon: Users, children: [
    { label: 'Gestão de pessoas', route: '/pageprincipal/rh', icon: Users },
    { label: 'Funcionários', route: '/pageprincipal/rh/funcionarios', icon: UserRound },
    { label: 'Turnos e escalas', route: '/pageprincipal/rh/turnos', icon: Clock },
    { label: 'EPIs', route: '/pageprincipal/rh/epis', icon: ShieldCheck },
    { label: 'Entregas de EPI', route: '/pageprincipal/rh/epis/entregas', icon: ClipboardList },
  ] },  { label: 'Engenharia e PCP', route: '/pageprincipal/pcp', icon: Factory, children: [
    { label: 'Central PCP', route: '/pageprincipal/pcp', icon: ClipboardList },
    { label: 'Fichas de Processo · Injetados, Prensados, Acabamento e Montagem', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
    
    { label: 'Roteiro de Operações', route: '/pageprincipal/pcp/roteiros', icon: Route },
    { label: 'Carga e Capacidade', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
    { label: 'Ordens de produção', route: '/pageprincipal/pcp/ordens', icon: Factory },
    { label: 'Pedidos Pendentes', route: '/pageprincipal/pcp/pedidos-pendentes', icon: ClipboardList },
    { label: 'Programação Gantt', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays },
    { label: 'Agenda de máquinas', route: '/pageprincipal/pcp/agenda-maquinas', icon: Calendar },
    { label: 'Sequenciamento', route: '/pageprincipal/pcp/sequenciamento', icon: ListOrdered },
    { label: 'Planejamento', route: '/pageprincipal/pcp/planejamento', icon: ClipboardList },
    { label: 'MRP II', route: '/pageprincipal/pcp/mrp-ii', icon: Calculator },
    { label: 'Apontamentos', route: '/pageprincipal/pcp/apontamentos', icon: Monitor },
    { label: 'Paradas / setup', route: '/pageprincipal/pcp/paradas', icon: PauseCircle },
    { label: 'Auditoria PCP', route: '/pageprincipal/pcp/auditoria', icon: ShieldCheck },
  ] },  { label: 'Chão de Fábrica', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor, children: [
    { label: 'Apontamento de Produção', route: '/pageprincipal/operacao-industrial', icon: ClipboardList },
    { label: 'Portal do Operador', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor },
    { label: 'Apontamento · cartão de ponto', route: '/pageprincipal/chao-de-fabrica/apontamento-operador', icon: Clock },
    { label: 'Postos de Trabalho', route: '/pageprincipal/chao-de-fabrica/postos', icon: ClipboardList },
  ] },  /* Ordem do proprietario em 2026-11-03 (#108): "todos os modulos qualidade do menu vc vai alterar
     para Sistema SGQ; quando clicar vai abrir o tablet com todos os icones referentes a qualidade".
     O dropdown de Qualidade foi substituido pelo painel flutuante do SGQ; a lista completa das rotinas
     (com cada rota conferida contra o roteador desta branch) esta em components/quality/qualityTabletModules.ts. */
  { label: 'Sistema SGQ', route: '/pageprincipal/qualidade', icon: ShieldCheck, action: 'sgqTablet' },  { label: 'Compras', route: '/pageprincipal/compras', icon: ShoppingCart, children: [
    { label: 'Cadastro e Homologação de Fornecedores', route: '/pageprincipal/cadastros/fornecedores', icon: Users },
    { label: 'Central de Compras', route: '/pageprincipal/compras', icon: ShoppingCart },
    { label: 'Solicitação de Compra', route: '/pageprincipal/compras/solicitacao', icon: FilePlus2 },
    { label: 'Requisições de Compra', route: '/pageprincipal/compras/requisicoes', icon: ClipboardList },
    { label: 'Central de compras / RFQ', route: '/pageprincipal/compras/rfq' },
    { label: 'Solicitações internas', route: '/pageprincipal/compras-solicitacao' },
    { label: 'Recebimentos', route: '/pageprincipal/recebimento-materiais' },
    { label: 'Análise de preços', route: '/pageprincipal/compras/analise-precos', icon: BarChart3 },
    { label: 'Relatórios', route: '/pageprincipal/compras/relatorios' }  ] },  { label: 'Configurações', route: '/pageprincipal/administracao-configuracoes', icon: Settings },  { label: 'Configurações de Usuário', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },  { label: 'Central de Evolução', route: '/pageprincipal/administracao/central-evolucao', icon: ListChecks, minNivel: 8 },  { label: 'Fiscal', route: '/pageprincipal/fiscal', icon: FileText, children: [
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
    { label: 'Tablet Fiscal (painel flutuante)', route: '/pageprincipal/fiscal', icon: Monitor, action: 'moduleTablet', tabletKey: 'fiscal' }  ] },  { label: 'Central de Ajuda', route: '/pageprincipal/ajuda', icon: CircleHelp },  { label: 'Vendas', route: '/pageprincipal/vendas', icon: ShoppingCart, children: [
    { label: 'Dashboard comercial', route: '/pageprincipal/vendas' },
    { label: 'Status do pedido', route: '/pageprincipal/vendas/status' },
    { label: 'Novo pedido', route: '/pageprincipal/vendas/novo-pedido' },
    { label: 'PDV / venda rápida', route: '/pageprincipal/vendas/pdv' },
    { label: 'Catálogo digital', route: '/pageprincipal/vendas/catalogo-digital' },
    { label: 'Gestão do catálogo', route: '/pageprincipal/vendas/catalogo-digital/gestao' },
    { label: 'Lista de Preços por Cliente', route: '/pageprincipal/vendas/lista-precos-cliente', icon: FileText },
    { label: 'Orçamentos e análise de custos', route: '/pageprincipal/vendas/orcamentos' },
    { label: 'Metas', route: '/pageprincipal/vendas/metas' },
    { label: 'Relatórios', route: '/pageprincipal/vendas/relatorios' },
  ] },  { label: 'Estoque', route: '/pageprincipal/estoque', icon: Package, children: [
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
  ] },  { label: 'Almoxarifado', route: '/pageprincipal/almoxarifado/inventario-mestre', icon: Warehouse, children: [
    { label: 'Inventário mestre / FIFO e lotes', route: '/pageprincipal/almoxarifado/inventario-mestre' },
    { label: 'Controle e Saída de Material', route: '/pageprincipal/almoxarifado/saida-material', icon: LogOut },
  ] },  { label: 'Engenharia de Produto (BOM)', route: '/pageprincipal/engenharia', icon: Database, children: [
    { label: 'Central de Engenharia', route: '/pageprincipal/engenharia' },
    { label: 'Catálogo de itens', route: '/pageprincipal/engenharia/produtos' },
    { label: 'Estrutura BOM', route: '/pageprincipal/engenharia/bom-mestre' },
    { label: 'Roteiros de fabricação', route: '/pageprincipal/engenharia/roteiros' },
    { label: 'Revisões BOM', route: '/pageprincipal/engenharia/revisoes-bom' },
  ] },  { label: 'Manutenção', route: '/pageprincipal/manutencao', icon: Wrench, children: [
    { label: 'Central de manutenção', route: '/pageprincipal/manutencao' },
    { label: 'Ordens de manutenção', route: '/pageprincipal/manutencao/ordens' },
    { label: 'Cronograma', route: '/pageprincipal/manutencao/cronograma' },
    { label: 'Indicadores', route: '/pageprincipal/manutencao/indicadores' },
    { label: 'Tablet Manutenção (painel flutuante)', route: '/pageprincipal/manutencao', icon: Monitor, action: 'moduleTablet', tabletKey: 'manutencao' },
  ] },  { label: 'Relatórios', route: '/pageprincipal/relatorios', icon: BarChart3, children: [
    { label: 'Painel da diretoria', route: '/pageprincipal/relatorios' },
    { label: 'Vendas · gráficos', route: '/pageprincipal/vendas/dashboard-graficos' },
    { label: 'PCP · dashboard OEE', route: '/pageprincipal/pcp/dashboard-oee' },
    { label: 'Qualidade · RNC', route: '/pageprincipal/qualidade/dashboard-rnc' },
  ] }
]

/** Módulos que o perfil OPERADOR_FABRIL enxerga no menu e na barra de acesso rápido.
 *  O SGQ entra porque o paquímetro e a liberação de lote são rotinas de bancada, não de escritório. */
const MODULOS_DO_OPERADOR = new Set(['Chão de Fábrica', 'Sistema SGQ'])

// Selo laranja limitado às rotas com revisão aplicada neste lote; não é destaque global do menu.
const ROTAS_ATUALIZADAS = new Set([
  '/pageprincipal/cadastros/produtos',
  '/pageprincipal/estoque/validade',
  '/pageprincipal/vendas/novo-pedido',
  '/pageprincipal/pcp/pedidos-pendentes',
  '/pageprincipal/financeiro',
  '/pageprincipal/financeiro/fluxo-caixa',
])

export default function ERPHorizontalShell({ children, operatorName = 'Usuário ERP' }: { children: ReactNode; operatorName?: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [startMenuOpen, setStartMenuOpen] = useState(false)
  const [moduleSearch, setModuleSearch] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [labelConfigOpen, setLabelConfigOpen] = useState(false)
  const [pcpTabletOpen, setPcpTabletOpen] = useState(false)
  const [sgqTabletKey, setSgqTabletKey] = useState<ModuleTabletKey | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [sessionOperator, setSessionOperator] = useState('Usuário ERP')
  const [dataEpoch, setDataEpoch] = useState(0)
  const [sessionNivel, setSessionNivel] = useState(0)
  const [sessionPerfil, setSessionPerfil] = useState('')
  const [sessionEmpresa, setSessionEmpresa] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const helpAssistantRef = useRef<HTMLDivElement>(null)
  const helpTriggerRef = useRef<HTMLButtonElement>(null)

  const closeHelp = useCallback((restoreFocus = true) => {
    setHelpOpen(false)
    if (restoreFocus) window.requestAnimationFrame(() => helpTriggerRef.current?.focus())
  }, [])

  useEffect(() => {
    if (!helpOpen) return
    helpAssistantRef.current?.querySelector<HTMLButtonElement>('button[aria-label="Fechar ajuda"]')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeHelp()
    }
    const onPointerDown = (event: MouseEvent) => {
      if (helpAssistantRef.current && !helpAssistantRef.current.contains(event.target as Node)) closeHelp(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [closeHelp, helpOpen])

  useEffect(() => {
    if (operatorName !== 'Usuário ERP') return
    void supabase.auth.getUser().then(({ data }) => {
      const metadata = data.user?.user_metadata
      if (typeof metadata?.nome === 'string' && metadata.nome.trim()) setSessionOperator(metadata.nome.trim())
      else if (data.user?.email) setSessionOperator(data.user.email)
    })
  }, [operatorName])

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
        .select('nivel_admin,perfil')
        .eq('auth_user_id', data.user.id)
        .eq('ativo', true)
        .is('deleted_at', null)
        .maybeSingle<{ nivel_admin: number; perfil: string | null }>()
      if (!ativo) return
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
  }, [])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) { setOpenMenu(null); setStartMenuOpen(false);  }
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
  const openMenuItem = (item: Pick<MenuItem, 'route' | 'action' | 'tabletKey'>) => {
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
    if (item.action === 'moduleTablet') {
      setSgqTabletKey(item.tabletKey ?? 'sgq')
      setOpenMenu(null)
      return
    }
    go(item.route)
  }

  const workspaceHelp = resolveWorkspaceHelp(pathname)
  const contextualHelp = workspaceHelp.contextual
  const menuLeafLabel = current?.children?.find(child => child.route === pathname)?.label ?? current?.label
  const contextualPurpose = contextualHelp.title === 'Ajuda da tela atual' ? undefined : contextualHelp.purpose
  // O grupo do menu é 'Sistema SGQ' desde a ordem do proprietário (#108); no card de abertura o módulo é Qualidade.
  const introModule = current?.label === 'Sistema SGQ' ? 'Qualidade' : current?.label
  const pageIntro = hasNativeIntroCard(pathname)
    ? null
    : workspaceHelp.intro ?? fallbackPageIntro({ module: introModule, label: menuLeafLabel, purpose: contextualPurpose })
  const helpFields = [...new Set([...(workspaceHelp.intro?.help?.fill ?? []), ...contextualHelp.fields])]
  const helpSteps = [...new Set([...(workspaceHelp.intro?.help?.use ?? []), ...contextualHelp.steps])]
  const helpTips = [...new Set([workspaceHelp.intro?.help?.watch ?? '', ...(contextualHelp.tips ?? [])].filter(Boolean))]

  // Padrão de nome do link/aba, ordem do proprietário em 2026-11-04: sistema · empresa · módulo · tela.
  // O hostname da Vercel não muda pelo código — renaming do projeto é decisão do painel dele.
  const tituloDaTela = pageIntro?.title ?? menuLeafLabel ?? (contextualHelp.title === 'Ajuda da tela atual' ? '' : contextualHelp.title)
  useEffect(() => {
    document.title = ['SYSNQRA ERP', sessionEmpresa, introModule, tituloDaTela].filter(Boolean).join(' · ')
  }, [sessionEmpresa, introModule, tituloDaTela])

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  const go = (route: string) => {
    setOpenMenu(null)
    
    
    navigate(route)
  }

  return (
    <div className="erp-horizontal-shell erp-global-surface" ref={ref}>
      <header className="erp-windows-topbar">
        <div className="erp-windows-start-anchor">
          <div className="erp-windows-brand" aria-label="SYSNQRA ERP & SGQ INDUSTRIAL"><span className="erp-windows-logo" aria-hidden="true"><i /><i /><i /><i /></span><strong>SYSNQRA ERP & SGQ INDUSTRIAL</strong></div>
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
                  <div className={`erp-windows-menu-row ${current?.label === menu.label ? 'is-active' : ''} ${ROTAS_ATUALIZADAS.has(menu.route) ? 'is-updated' : ''}`}>
                    <button type="button" className="erp-windows-menu-main" onClick={() => {
                      if (menu.action) { setStartMenuOpen(false); openMenuItem(menu) }
                      else if (hasChildren) { setOpenMenu(value => value === menu.label ? null : menu.label);  }
                      else { setStartMenuOpen(false); openMenuItem(menu) }
                    }}>
                      <Icon size={16} /><span>{menu.label}</span>
                    </button>
                    {ROTAS_ATUALIZADAS.has(menu.route) && <span className="erp-windows-updated-mark">ATUALIZADO</span>}{hasChildren && <button type="button" className="erp-windows-menu-expand" aria-label={`Expandir ${menu.label}`} aria-expanded={expanded} onClick={() => { setOpenMenu(value => value === menu.label ? null : menu.label);  }}>{expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>}
                  </div>
                  {hasChildren && expanded && <div className="erp-windows-menu-children">
                    {menu.children?.filter(child => !normalizedSearch || child.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch) || menu.label.toLocaleLowerCase('pt-BR').includes(normalizedSearch)).map(child => { const ChildIcon = child.icon; const active = pathname === child.route; const updated = ROTAS_ATUALIZADAS.has(child.route); return <button type="button" key={child.label + child.route} className={`${active ? (child.route === '/pageprincipal/compras/rfq' ? 'is-active is-rfq-active' : 'is-active') : ''}`} onClick={() => { setStartMenuOpen(false); if (child.action) openMenuItem(child); else go(child.route) }}>{ChildIcon && <ChildIcon size={14} />}<span>{child.label}</span>{updated && <span className="erp-windows-updated-badge" aria-label="Tela atualizada" title="Revisão visual aplicada em 24/11/2026">ATUALIZADO</span>}</button> })}
                  </div>}
                </div>
              })}
              {searchedMenus.length === 0 && <p className="erp-windows-no-results">Nenhum módulo ou rotina encontrado.</p>}
            </div>
            <div className="erp-windows-start-footer"><UserRound size={13} /><span>{operatorName === 'Usuário ERP' ? sessionOperator : operatorName}</span><button type="button" title="Sair da sessão" onClick={() => void logout()}><LogOut size={13} /> Sair</button></div>
          </section>}
        </div>
        <label className="erp-windows-quick-search">
          <Search size={14} />
          <input value={moduleSearch} onChange={event => { setModuleSearch(event.target.value); setStartMenuOpen(true) }} onFocus={() => { if (moduleSearch) setStartMenuOpen(true) }} placeholder="Localizar módulo..." aria-label="Localizar módulo" />
          {moduleSearch && <button type="button" aria-label="Limpar pesquisa" onClick={() => setModuleSearch('')}><X size={12} /></button>}
        </label>
        <div className="erp-windows-system-title" aria-live="polite"><strong>{introModule ?? "SYSNQRA"}{tituloDaTela ? ` • ${tituloDaTela}` : ""}</strong><span>{introModule ?? "Módulos"}{tituloDaTela ? ` › ${tituloDaTela}` : ""}</span></div>
        <div className="erp-windows-session"><NotificacoesSetorBell onNavigate={go}/><div className="erp-windows-user"><UserRound size={14}/><span>{operatorName === "Usuário ERP" ? sessionOperator : operatorName}</span></div><button type="button" className="erp-windows-logout" onClick={() => void logout()} title="Sair da sessão"><LogOut size={13}/></button></div>

      </header>
      {(pathname.toLowerCase().includes('estoque') || pathname.toLowerCase().includes('almoxarifado')) && <div className="no-print flex justify-end border-b border-[#D3E3EA] bg-white px-3 py-1.5">
        <button type="button" className="erp-btn-primary" onClick={() => setLabelConfigOpen(true)}><Barcode size={14}/> Configuração de Etiqueta</button>
      </div>}
      {(buildForaDaLinhagem || __SYNQRA_CARIMBO__.commit === 'desconhecido') && <p className="erp-windows-release-alert" role="alert">
        {buildForaDaLinhagem
          ? `PRODUÇÃO SERVINDO BUILD FORA DA LINHAGEM OFICIAL: este bundle veio da branch "${__SYNQRA_CARIMBO__.branch}" (${carimboBuild}), e a produção oficial é ${__SYNQRA_CARIMBO__.branchOficial}. As telas abaixo são ANTIGAS — não lance pedido, nota ou apontamento aqui.`
          : 'BUILD SEM CARIMBO DE GIT: não é possível provar de qual commit este deploy saiu. Trate esta tela como não oficialmente publicada.'}
      </p>}
      <main key={`erp-workspace-${dataEpoch}`} className={`erp-horizontal-workspace${pathname.startsWith('/fiscal') || pathname.includes('/nfe') || pathname.startsWith('/vendas/fiscal') || pathname.includes('nota-fiscal') ? ' erp-horizontal-workspace-fiscal' : ' erp-horizontal-workspace-compact'}`}>
        {children}
      </main>
      <nav className="erp-windows-taskbar" aria-label="Barra de tarefas Windows 11">
        <div className="erp-windows-taskbar-pinned">
          <button type="button" className="erp-taskbar-app erp-taskbar-start" title="Menu principal" aria-label="Abrir menu principal" onClick={() => { setStartMenuOpen(value => !value); setOpenMenu(null) }}>
            <span className="erp-taskbar-start-mark" aria-hidden="true">S</span><span className="erp-taskbar-start-label">Menu</span>
          </button>
          <button type="button" className={'erp-taskbar-app ' + (pathname === '/pageprincipal' ? 'is-active' : '')} title="Início" aria-label="Início" onClick={() => go('/pageprincipal')}><Home size={18}/></button>
          <button type="button" className={'erp-taskbar-app ' + (pathname.startsWith('/pageprincipal/cadastros/produtos') ? 'is-active' : '')} title="Cadastro de Produtos" aria-label="Cadastro de Produtos" onClick={() => go('/pageprincipal/cadastros/produtos')}><Boxes size={18}/></button>
          <button type="button" className={'erp-taskbar-app ' + (pathname.startsWith('/pageprincipal/pcp') ? 'is-active' : '')} title="Engenharia e PCP" aria-label="Engenharia e PCP" onClick={() => go('/pageprincipal/pcp')}><Factory size={18}/></button>
          <button type="button" className={'erp-taskbar-app ' + (pathname.startsWith('/pageprincipal/pcp/pedidos-pendentes') ? 'is-active' : '')} title="Pedidos Pendentes" aria-label="Pedidos Pendentes" onClick={() => go('/pageprincipal/pcp/pedidos-pendentes')}><ClipboardList size={18}/></button>
          <button type="button" className={'erp-taskbar-app ' + (pathname.startsWith('/pageprincipal/estoque') ? 'is-active' : '')} title="Estoque" aria-label="Estoque" onClick={() => go('/pageprincipal/estoque')}><Package size={18}/></button>
          <button type="button" className={'erp-taskbar-app ' + (pathname.startsWith('/pageprincipal/vendas') ? 'is-active' : '')} title="Vendas" aria-label="Vendas" onClick={() => go('/pageprincipal/vendas')}><ShoppingCart size={18}/></button>
        </div>
        <div className="erp-windows-taskbar-status">
          <span className="erp-taskbar-company">{sessionEmpresa || 'SYSNQRA ERP'}</span>
          <time dateTime={now.toISOString()}>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(now)}</time>
        </div>
      </nav>
      <div className="erp-help-assistant" ref={helpAssistantRef}>
        {helpOpen && <section id="erp-contextual-help-panel" className="erp-help-assistant-panel" role="dialog" aria-label={`Ajuda contextual: ${pageIntro?.title ?? contextualHelp.title}`} aria-modal="false">
          <header><div className="erp-help-avatar"><Bot size={17}/></div><div><strong>Assistente SYSNQRA</strong><small>Ajuda desta tela</small></div><button type="button" aria-label="Fechar ajuda" onClick={() => closeHelp()}><X size={16}/></button></header>
          <div className="erp-help-assistant-content">
            <h2>{pageIntro?.title ?? contextualHelp.title}</h2><p>{pageIntro?.description ?? contextualHelp.purpose}</p>
            {helpSteps.length > 0 && <><strong>Como usar</strong><ol>{helpSteps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol></>}
            {helpFields.length > 0 && <><strong>Campos e preenchimento</strong><ul>{helpFields.map((field, index) => <li key={`${index}-${field}`}>{field}</li>)}</ul></>}
            {contextualHelp.buttons?.length ? <><strong>Botões e ações</strong><ul>{contextualHelp.buttons.map((button, index) => <li key={index}>{button}</li>)}</ul></> : null}
            {helpTips.length > 0 && (
              <>
                <strong>Cuidados importantes</strong>
                <ul>{helpTips.map((tip, index) => <li key={`${index}-${tip}`}>{tip}</li>)}</ul>
              </>
            )}
            <small className="erp-help-status">{workspaceHelp.verified ? 'Orientação cadastrada para esta rotina' : 'Orientação pendente de validação específica'} · {pathname}</small>
            <button className="erp-help-center-link" type="button" onClick={() => { setHelpOpen(false); navigate('/pageprincipal/ajuda') }}>Abrir Central de Ajuda</button>
          </div>
        </section>}
        <button ref={helpTriggerRef} type="button" className="erp-help-floating-button" title="Ajuda desta tela" aria-label="Abrir assistente de ajuda desta tela" aria-controls="erp-contextual-help-panel" aria-expanded={helpOpen} onClick={() => setHelpOpen(value => !value)}>
          <span className="erp-help-floating-avatar"><Bot size={20}/></span><span className="erp-help-floating-label">Ajuda</span>
        </button>
      </div>
      <PCPTabletMenuModal isOpen={pcpTabletOpen} onClose={() => setPcpTabletOpen(false)} onNavigate={(route) => { setPcpTabletOpen(false); go(route) }} />
      <ModuleTabletMenuModal moduleKey={sgqTabletKey} sessionNivel={sessionNivel} onClose={() => setSgqTabletKey(null)} onNavigate={(route) => { setSgqTabletKey(null); go(route) }} />
      {labelConfigOpen && <ConfiguracaoEtiquetaModal onClose={() => setLabelConfigOpen(false)} />}

    </div>
  )
}

