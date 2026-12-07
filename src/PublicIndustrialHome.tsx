/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-07
 * @REVISAO: REV-HOME-MODULOS-COMPLETOS-20261207-01
 * @FINALIDADE: Exibir a arte institucional única, abrir detalhes flutuantes dos módulos e login central.
 * @STATUS_APROVACAO: APROVADA PELO PROPRIETÁRIO EM 2026-12-07; home preservada e catálogo completo de rotinas reais registrado no modal flutuante.
 * @REGISTRO_MUDANCAS: Hotspots e login central preservados; detalhes flutuantes passaram a listar todos os itens dos catálogos setoriais reais; nenhum conteúdo genérico de fallback.
 *
 * A abertura usa exclusivamente /images/ImagemPrincipal/principal.png.
 * Não há rotação automática, temporizador, indicadores ou slides alternados.
 * A navegação, os módulos, as telas demonstrativas, os planos e os fluxos abaixo
 * permanecem preservados.
 */
import { ArrowRight, BarChart3, Boxes, Bot, ChevronDown, ClipboardCheck, Factory, FileText, PackageCheck, Receipt, Settings, ShieldCheck, Truck, Users, Wrench, X } from 'lucide-react'
import IndustrialLoginDirect from './IndustrialLoginDirect'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { telasVitrine, TelaVitrineReplica, type TelaVitrine } from './components/marketing/TelaVitrine'
import './styles/public-home-premium-20261101.css'
import './styles/home-module-hotspots-20261204.css'
import './styles/industrial-login-modal.css'

type Module = { key: string; title: string; description: string; Icon: LucideIcon }
type Screen = { key: TelaVitrine['key']; eyebrow: string; title: string; description: string; highlights: string[] }

const screens: Screen[] = [
  {
    key: 'pcp', eyebrow: 'PCP E PRODUÇÃO',
    title: 'Dashboard do PCP: a fábrica programada em uma tela só',
    description: 'A programação por máquina no calendário, as ordens abertas com avanço real e a carga de cada equipamento juntos. O planejador vê o dia, a semana e o mês sem abrir cinco relatórios, e clica na ordem para ver as peças boas, o refugo e as paradas daquele lote.',
    highlights: ['Gantt por máquina', 'Ordens e avanço', 'Eficiência e refugo', 'Carga de capacidade'],
  },
  {
    key: 'qualidade', eyebrow: 'QUALIDADE E SGQ',
    title: 'Qualidade com evidência: da não conformidade ao plano de ação',
    description: 'A abertura da RPNC registra a ocorrência, a causa raiz com Ishikawa e 5 Porquês, e o plano de ação CAPA com responsável e prazo. O sistema alerta quando a mesma peça ou lote volta a falhar e o relatório sai pronto para a auditoria.',
    highlights: ['RPNC e triagem', 'Causa raiz', 'CAPA com prazo', 'Auditorias e evidências'],
  },
  {
    key: 'estoque', eyebrow: 'ESTOQUE E ALMOXARIFADO',
    title: 'Almoxarifado: saldo, lote e endereço no mesmo lançamento',
    description: 'Cada item aparece com o lote, o endereço de armazenagem, o que está reservado e o que está realmente disponível. O mapa de endereços mostra onde o material está, e o leitor de código de barras registra a movimentação sem digitar nada.',
    highlights: ['Posição de estoque', 'Reservado × disponível', 'Mapa de endereços', 'Coleta por código'],
  },
  {
    key: 'chao-de-fabrica', eyebrow: 'CHÃO DE FÁBRICA',
    title: 'Posto de apontamento que o operador usa com luva',
    description: 'Botão grande, contador de peças e status da máquina na tela do tablet ao lado do equipamento. O operador inicia a produção, registra parada com motivo, marca refugo e setup — e o apontamento entra na ordem na hora, com usuário e turno.',
    highlights: ['Contador de produção', 'Parada com motivo', 'Refugo e setup', 'Turno e operador'],
  },
]


const modules: Module[] = [
  { key: 'pcp', title: 'PCP e Produção', description: 'Planejamento, ordens, sequenciamento e acompanhamento do chão de fábrica.', Icon: Factory },
  { key: 'estoque', title: 'Estoque e Materiais', description: 'Saldos, movimentações, lotes, endereços e rastreabilidade.', Icon: Boxes },
  { key: 'recebimento', title: 'Recebimento de Materiais', description: 'NF-e XML, conferência, lotes e entrada rastreável.', Icon: PackageCheck },
  { key: 'qualidade', title: 'Qualidade e SGQ', description: 'RPNC, auditorias, CAPA, documentos e evidências.', Icon: ClipboardCheck },
  { key: 'manutencao', title: 'Manutenção', description: 'Máquinas, planos preventivos, corretivas e histórico.', Icon: Wrench },
  { key: 'fiscal', title: 'Fiscal', description: 'Apuração, documentos fiscais e obrigações acessórias.', Icon: Receipt },
  { key: 'financeiro', title: 'Financeiro e Controladoria', description: 'Conciliação, contas, margens, custo industrial e resultado.', Icon: BarChart3 },
  { key: 'compras', title: 'Compras e Fornecedores', description: 'Solicitações, requisições, cotações e pedidos.', Icon: Truck },
  { key: 'vendas', title: 'Vendas', description: 'Clientes, pedidos, orçamentos e acompanhamento comercial.', Icon: BarChart3 },
  { key: 'comissoes', title: 'Comissões', description: 'Regras, cálculo, perfil do vendedor e auditoria.', Icon: ClipboardCheck },
  { key: 'rh', title: 'RH e Departamento Pessoal', description: 'Colaboradores, jornada, custo de hora e competências.', Icon: Users },
  { key: 'engenharia', title: 'Engenharia e BOM', description: 'Fichas de processo, roteiros, estruturas e revisões.', Icon: FileText },
  { key: 'chao-fabrica', title: 'Chão de Fábrica', description: 'Apontamentos, paradas, refugo e rastreabilidade por lote.', Icon: Factory },
  { key: 'metrologia', title: 'Metrologia', description: 'Paquímetro digital, instrumentos, calibração e validade.', Icon: ShieldCheck },
  { key: 'documentos', title: 'Documentos Controlados', description: 'GED do SGQ: procedimentos, instruções e revisões.', Icon: FileText },
  { key: 'expedicao', title: 'Expedição', description: 'Separação, conferência, embalagem, romaneio e entrega.', Icon: Truck },
  { key: 'indicadores', title: 'Indicadores', description: 'Produção, qualidade, estoque, custos e performance.', Icon: BarChart3 },
]

const plans = [
  { key: 'start', name: 'Start', monthly: 199, tag: 'Plano de entrada', description: 'Cadastros, materiais e rotinas essenciais para organizar a operação e sair da planilha.' },
  { key: 'industrial', name: 'Industrial', monthly: 349, tag: 'Mais escolhido', description: 'PCP, chão de fábrica, qualidade com SGQ, estoque e indicadores integrados na mesma base.' },
  { key: 'enterprise', name: 'Enterprise', monthly: null, tag: 'Operação avançada', description: 'Escopo personalizado, múltiplas unidades, integrações e governança conforme a sua operação.' },
] as const

const productMenuModules: Module[] = modules.slice(0, 9)

// Destinos confirmados no roteador atual (src/AppEntryV2.tsx). Não usar caminhos de protótipos antigos.
const moduleRoutes: Record<string, string> = {
  pcp: '/pcp',
  qualidade: '/qualidade',
  estoque: '/estoque',
  compras: '/compras',
  vendas: '/vendas',
  expedicao: '/expedicao/portaria',
  rh: '/rh',
  indicadores: '/relatorios',
  financeiro: '/financeiro',
  fiscal: '/fiscal',
  recebimento: '/compras/pedidos-recebimento',
  metrologia: '/qualidade/metrologia',
  documentos: '/qualidade/documentos',
  'chao-fabrica': '/pcp/tablet-operador',
  comissoes: '/financeiro/comissoes',
}

const imageHotspots = [
  { key: 'pcp', left: 2, top: 57.7 },
  { key: 'qualidade', left: 26.1, top: 57.7 },
  { key: 'estoque', left: 50.4, top: 57.7 },
  { key: 'compras', left: 74.7, top: 57.7 },
  { key: 'vendas', left: 2, top: 74.3 },
  { key: 'expedicao', left: 26.1, top: 74.3 },
  { key: 'rh', left: 50.4, top: 74.3 },
  { key: 'indicadores', left: 74.7, top: 74.3 },
] as const

type ModuleDetail = { items: string[]; flow: string[]; results: string[] }

/**
 * Conteúdo conferido com os catálogos setoriais de TabletModulos e com as rotas do AppEntryV2.
 * Cada item abaixo corresponde a uma rotina/tela real; não usar resumo genérico como substituto.
 */
const moduleDetails: Record<string, ModuleDetail> = {
  pcp: {
    items: [
      'Central PCP', 'Ordens de Produção (OP)', 'Cadastro de Moldes / Ferramentaria',
      'Troca de Molde / Setup', 'Controle de Moagem & Mistura', 'Fichas de processo',
      'Roteiro de operações', 'Carga e capacidade', 'Programação Finita · Gantt',
      'Agenda de Máquinas', 'Sequenciamento', 'Planejamento Industrial', 'MRP II',
      'Apontamentos de Produção', 'Paradas e Setup', 'Execução Industrial',
      'Dashboard OEE', 'Auditoria PCP',
    ],
    flow: ['Planejamento industrial', 'Carga e capacidade', 'Programação Gantt', 'Sequenciamento', 'Execução da OP', 'Apontamentos e auditoria'],
    results: ['Ordens e materiais planejados', 'Ocupação e agenda das máquinas', 'Peças produzidas e refugadas', 'Paradas, setup e OEE'],
  },
  estoque: {
    items: [
      'Auditoria de saldos', 'Balanço de estoque', 'Regras de depreciação',
      'Movimentações de Estoque', 'Recebimento de Materiais', 'Saldos',
      'Ajustes', 'Separação', 'Etiquetas', 'Endereços', 'Validade e Lotes',
      'Rastreabilidade', 'Curva ABC',
    ],
    flow: ['Receber material', 'Identificar lote e endereço', 'Movimentar ou transferir', 'Separar para pedido/OP', 'Inventariar e auditar'],
    results: ['Saldo por produto, lote e endereço', 'Entradas, saídas e ajustes', 'Materiais separados e disponíveis', 'Validade, rastreabilidade e curva ABC'],
  },
  recebimento: {
    items: ['Recebimentos', 'Recebimento de Materiais', 'NF-e de entradas'],
    flow: ['Receber documento fiscal', 'Conferir material e quantidades', 'Identificar lotes', 'Registrar entrada no estoque'],
    results: ['Recebimentos registrados', 'Divergências de conferência', 'Lotes recebidos', 'Entradas vinculadas ao documento fiscal'],
  },
  qualidade: {
    items: [
      'Visão geral do SGQ', 'Certificado de Qualidade', 'RPNC · formulário único por abas',
      'Painel de não conformidades', 'Acompanhamento de RNC', 'Metodologia 8D',
      'FMEA (AIAG) · matriz de risco', 'Plano de Controle (CPP)', 'Mapa de Processo',
      'CEP / cartas de controle', 'Inspeções de lotes', 'Inspeção em processo',
      'Templates de inspeção', 'Especificações técnicas', 'Liberação de lotes',
      'Quarentena de lotes', 'Genealogia de lotes', 'Fichas de processo',
      'Controle de Alteração de Documentos', 'GED · Documentos da Qualidade',
      'Editor de Documentos do SGQ', 'Procedimentos e PDFs', 'Lista mestra de documentos',
      'Instruções de trabalho', 'Assinatura de instruções', 'Auditorias da Qualidade',
      'Auditorias internas da planta', 'Auditoria 5S', 'Equipamentos de medição',
      'Calibração de instrumentos', 'Cadastro de instrumentos', 'Central de Metrologia',
      'Análise de refugos e perdas', 'Gráficos de refugo', 'Relatórios do SGQ',
      'Qualidade Industrial',
    ],
    flow: ['Registrar inspeção ou RPNC', 'Classificar e investigar a ocorrência', 'Analisar causa com 8D/FMEA', 'Definir ações CAPA', 'Verificar eficácia', 'Liberar ou manter lote em quarentena'],
    results: ['RPNCs por situação, responsável e prazo', 'Riscos FMEA e controles CPP', 'Inspeções, CEP e certificados', 'Lotes liberados, bloqueados e rastreados', 'Calibrações e instrumentos válidos', 'Auditorias e documentos vigentes'],
  },
  manutencao: {
    items: ['Central de Manutenção', 'Ordens de Serviço', 'Cronograma Preventivo', 'Indicadores'],
    flow: ['Cadastrar/selecionar ativo', 'Programar preventiva', 'Abrir ordem de serviço', 'Executar intervenção', 'Registrar encerramento'],
    results: ['Ordens abertas e encerradas', 'Preventivas previstas e pendentes', 'Histórico de intervenções', 'Indicadores de manutenção'],
  },
  fiscal: {
    items: [
      'Central Fiscal', 'IBS/CBS · NT 2026.005', 'Emissão de NF-e', 'Ano fiscal',
      'Classificação fiscal', 'Auditoria documental', 'Estorno de lançamentos',
      'Painel razão geral', 'Carteira NF-e', 'Pendências NF-e',
      'Previsão de Caixa Fiscal', 'Regras e Impostos', 'Validação de Compras',
    ],
    flow: ['Classificar operação e imposto', 'Validar documento', 'Emitir ou receber NF-e', 'Conferir IBS/CBS e pendências', 'Apurar e auditar'],
    results: ['NF-e emitidas e recebidas', 'Pendências e rejeições', 'Classificação e parâmetros tributários', 'Apuração por período', 'Razão e estornos auditáveis'],
  },
  financeiro: {
    items: [
      'Central Financeira', 'Fluxo de Caixa', 'Conciliação Bancária', 'Importar Extratos',
      'Contas a Pagar', 'Contas a Receber', 'Caixa', 'Notas de Débito',
      'Central de Títulos', 'Centro de Custos', 'DRE Gerencial', 'Plano de Contas',
      'Retificação Auditável', 'Lucratividade', 'Razão Geral',
      'Auditoria de Comissões', 'Cadastro de Decimais',
    ],
    flow: ['Registrar títulos e lançamentos', 'Importar e conciliar extratos', 'Controlar caixa e vencimentos', 'Apurar custos e resultado', 'Auditar e retificar'],
    results: ['Contas a pagar e receber', 'Saldo e projeção de caixa', 'Diferenças de conciliação', 'Custos, margens e DRE', 'Razão e trilha de auditoria'],
  },
  compras: {
    items: [
      'Central de Compras', 'Solicitação de Compra', 'Requisições',
      'Análise de Preços', 'RFQ / Cotações', 'Suprimentos',
      'Recebimento de Materiais', 'Fornecedores', 'Relatórios',
    ],
    flow: ['Solicitar material', 'Gerar requisição', 'Cotar fornecedores', 'Analisar preços e aprovar', 'Acompanhar pedido e recebimento'],
    results: ['Solicitações e requisições', 'Cotações comparadas', 'Fornecedores homologados', 'Pedidos e prazos', 'Relatórios de compras'],
  },
  vendas: {
    items: [
      'Dashboard Comercial', 'Novo Pedido', 'Status do Pedido', 'PDV / Venda Rápida',
      'Clientes', 'Lista de Preços', 'Orçamentos', 'Expedição', 'Relatórios',
    ],
    flow: ['Consultar cliente e preço', 'Preparar orçamento', 'Registrar pedido', 'Acompanhar status', 'Encaminhar para expedição'],
    results: ['Pedidos e carteira comercial', 'Orçamentos e análise de custos', 'Preços por cliente', 'Metas e relatórios de vendas', 'Situação dos pedidos'],
  },
  comissoes: {
    items: ['Regras de Comissão', 'Cálculo de Comissão', 'Perfil do Vendedor', 'Auditoria de Comissões'],
    flow: ['Configurar regra', 'Vincular perfil do vendedor', 'Calcular comissão', 'Conferir auditoria'],
    results: ['Regras vigentes', 'Base e cálculo por vendedor', 'Comissões apuradas', 'Divergências auditadas'],
  },
  rh: {
    items: [
      'Gestão de Pessoas', 'Funcionários', 'Turnos e Escalas', 'Ponto e Presença',
      'Treinamentos', 'Avaliações', 'Ausências', 'EPIs',
    ],
    flow: ['Cadastrar colaborador', 'Definir turno e escala', 'Registrar presença e ausências', 'Controlar treinamentos', 'Registrar entrega de EPI'],
    results: ['Cadastro de funcionários', 'Jornadas e presença', 'Treinamentos e avaliações', 'Ausências', 'EPIs entregues'],
  },
  engenharia: {
    items: [
      'Central de Engenharia', 'Catálogo de Itens', 'BOM Mestre', 'Roteiros',
      'Revisões BOM', 'Ficha de Engenharia', 'Fichas de Processo',
    ],
    flow: ['Cadastrar item', 'Estruturar BOM', 'Definir roteiro', 'Emitir ficha técnica', 'Controlar revisão'],
    results: ['Catálogo de itens', 'Estruturas e componentes', 'Roteiros de fabricação', 'Fichas e revisões de engenharia'],
  },
  'chao-fabrica': {
    items: [
      'MES · Chão de Fábrica', 'Terminal da Máquina', 'Portal do Operador',
      'Apontamento · Cartão de Ponto', 'Postos de Trabalho',
    ],
    flow: ['Selecionar máquina/posto', 'Identificar operador e OP', 'Iniciar produção', 'Apontar peças boas e refugo', 'Registrar parada e encerrar'],
    results: ['Produção por máquina e OP', 'Apontamentos por operador e turno', 'Paradas e motivos', 'Refugo e desempenho do posto'],
  },
  metrologia: {
    items: ['Equipamentos de medição', 'Calibração de instrumentos', 'Cadastro de instrumentos', 'Central de Metrologia'],
    flow: ['Cadastrar instrumento', 'Definir faixa e resolução', 'Programar calibração', 'Registrar medição e certificado'],
    results: ['Instrumentos cadastrados', 'Validade de calibração', 'Certificados e registros', 'Medições e desvios'],
  },
  documentos: {
    items: [
      'Controle de Alteração de Documentos', 'GED · Documentos da Qualidade',
      'Editor de Documentos do SGQ', 'Procedimentos e PDFs',
      'Lista mestra de documentos', 'Instruções de trabalho', 'Assinatura de instruções',
    ],
    flow: ['Elaborar documento', 'Controlar revisão', 'Submeter à aprovação', 'Publicar versão vigente', 'Registrar ciência de leitura'],
    results: ['Documentos e revisões', 'Lista mestra', 'Procedimentos e instruções vigentes', 'Assinaturas e histórico de distribuição'],
  },
  expedicao: {
    items: ['Expedição / Portaria', 'Roteirização de Expedição', 'Expedição NF-e', 'Romaneio de Carga', 'Impressão de Etiquetas'],
    flow: ['Separar pedido', 'Conferir volumes', 'Emitir documentação', 'Montar romaneio e rota', 'Registrar saída/entrega'],
    results: ['Pedidos expedidos', 'Volumes e etiquetas', 'Romaneios e rotas', 'Documentos fiscais de expedição'],
  },
  indicadores: {
    items: ['Painel da Diretoria', 'Vendas · gráficos', 'PCP · Dashboard OEE', 'Qualidade · RNC'],
    flow: ['Consolidar dados dos setores', 'Analisar indicadores por período', 'Identificar desvios', 'Acompanhar ações'],
    results: ['Indicadores executivos', 'OEE e desempenho da produção', 'Gráficos comerciais', 'RNCs e alertas de qualidade'],
  },
}

/**
 * Capturas reais do sistema publicado. Enquanto a foto não existe, a moldura do navegador
 * mostra a réplica DOM montada com o vocabulário visual do próprio ERP (TelaVitrine), que e a
 * unica tela que de fato existe hoje. Quando o proprietario enviar o print do sistema, o arquivo
 * entra em public/images/telas/<chave>.png e e registrado abaixo: a replica dessa tela para de ser
 * desenhada e a foto ocupa o mesmo lugar dentro da mesma moldura.
 */
const capturasReais: Partial<Record<TelaVitrine['key'], string>> = {}

function ScreenShot({ screen, compacta = false }: { screen: Screen; compacta?: boolean }) {
  const tela = telasVitrine[screen.key]
  const captura = capturasReais[screen.key]
  return (
    <div className="ph-shot ph-shot--hero">
      <div className="ph-shot-bar" aria-hidden="true"><i /><i /><i /><span>sysnqra.app{tela.rota}</span></div>
      {captura ? (
        <img
          src={captura}
          alt={`Tela real do SYSNQRA — ${screen.title}`}
          className="ph-shot-foto"
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <TelaVitrineReplica tela={tela} compacta={compacta} />
      )}
    </div>
  )
}

function StaticHeroImage({ onSelectModule }: { onSelectModule: (module: Module) => void }) {
  return (
    <section id="inicio" className="ph-static-hero" aria-label="SYSNQRA ERP Industrial">
      <img
        src="/images/ImagemPrincipal/principal.png"
        alt="SYSNQRA ERP Industrial — apresentação dos módulos e recursos do sistema"
        className="ph-static-hero-image"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
      />
      <div className="ph-home-hotspots" aria-label="Áreas clicáveis dos módulos na imagem principal">
        {imageHotspots.map(hotspot => {
          const module = modules.find(item => item.key === hotspot.key)
          if (!module) return null
          return (
            <button
              key={hotspot.key}
              className="ph-home-hotspot"
              type="button"
              style={{ left: `${hotspot.left}%`, top: `${hotspot.top}%` }}
              aria-label={`Abrir detalhes do módulo ${module.title}`}
              title={`Abrir ${module.title}`}
              onClick={() => onSelectModule(module)}
            />
          )
        })}
      </div>
    </section>
  )
}

export default function PublicIndustrialHome() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(() => window.location.pathname === '/login')
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly')
  const moduleDialogCloseRef = useRef<HTMLButtonElement>(null)
  const loginCloseRef = useRef<HTMLButtonElement>(null)
  const loginDialogRef = useRef<HTMLElement>(null)
  const loginParams = new URLSearchParams(window.location.search)
  const loginReturnTo = loginParams.get('returnTo') || undefined
  const loginMasterMode = loginParams.get('mode') === 'master'

  useEffect(() => {
    if (!moduleDialogOpen) return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    moduleDialogCloseRef.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModuleDialogOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [moduleDialogOpen])

  const openModule = (m: Module) => {
    setSelectedModule(m)
    setMenuOpen(false)
    setModuleDialogOpen(true)
  }

  const closeLogin = () => {
    setLoginOpen(false)
    if (window.location.pathname === '/login') window.history.replaceState(window.history.state, '', '/')
  }

  useEffect(() => {
    if (!loginOpen) return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    loginCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLoginOpen(false)
        if (window.location.pathname === '/login') window.history.replaceState(window.history.state, '', '/')
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(loginDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      ) ?? []).filter(element => element.getAttribute('aria-hidden') !== 'true')
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [loginOpen])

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
        <a className="ph-nav-link" href="#telas">Telas</a>
        <a className="ph-nav-link" href="#planos">Planos</a>
        <a className="ph-nav-link" href="/blog">Blog</a>
        <a className="ph-nav-link" href="/contato">Contato</a>
      </nav>
      <div className="ph-nav-actions">
        <a className="ph-icon-link" href="/cadastro-master" title="Cadastro do proprietário Master" aria-label="Cadastro do proprietário Master"><Settings size={17} /></a>
        <a className="ph-ghost" href="/tela-teste-cadastro-produto">Tela de Teste</a>
        <button className="ph-ghost" type="button" onClick={() => setLoginOpen(true)}>Entrar</button>
        <a className="ph-solid" href="/cadastro-empresa">Teste grátis 15 dias</a>
      </div>
    </header>

    <StaticHeroImage onSelectModule={openModule} />

    <section id="telas" className="ph-section ph-section--tint">
      <div className="ph-wrap">
        <div className="ph-head">
          <span>As telas do sistema</span>
          <h2>Não é promessa de brochure: é a tela que o seu time abre na segunda-feira.</h2>
          <p>Cada rotina abaixo é uma tela real do SYSNQRA, com o que ela resolve no dia a dia da indústria.</p>
        </div>
        <div className="ph-screens">
          {screens.map(screen => <article key={screen.key} className="ph-screen">
            <ScreenShot screen={screen} compacta />
            <div className="ph-screen-copy">
              <span>{screen.eyebrow}</span>
              <h3>{screen.title}</h3>
              <p>{screen.description}</p>
              <ul className="ph-screen-list">{screen.highlights.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          </article>)}
        </div>
      </div>
    </section>

    <section id="modulos" className="ph-section">
      <div className="ph-wrap">
        <div className="ph-head">
          <span>Módulos do ERP</span>
          <h2>Cada módulo tem uma função clara dentro da operação.</h2>
          <p>Clique em um módulo para ver o que ele contempla, como trabalha e o que você acompanha.</p>
        </div>
        <div className="ph-modules">{modules.map(m => { const Icon = m.Icon; return <button key={m.key} type="button" className="ph-module" aria-pressed={selectedModule?.key === m.key} onClick={() => openModule(m)}>
          <span className="ph-module-icon"><Icon size={20} /></span>
          <h3>{m.title}</h3>
          <p>{m.description}</p>
        </button> })}</div>
        <div id="modulo-detalhe" className="ph-module-detail" aria-live="polite">
          {selectedModule ? (() => {
            const m = selectedModule
            const Icon = m.Icon
            const d = moduleDetails[m.key]
            return <>
              <div className="ph-detail-head">
                <span className="ph-module-icon"><Icon size={22} /></span>
                <div><h3>{m.title}</h3><p>{m.description}</p></div>
                <a className="ph-detail-back" href="#inicio">Voltar ao início ↑</a>
              </div>
              <div className="ph-detail-grid">
                <article><h4>O que este módulo contempla</h4><ul>{d.items.map(item => <li key={item}>{item}</li>)}</ul></article>
                <article><h4>Fluxo de trabalho</h4><ol>{d.flow.map((item, i) => <li key={item}><b>{String(i + 1).padStart(2, '0')}</b>{item}</li>)}</ol></article>
                <article><h4>O que você acompanha</h4><ul>{d.results.map(item => <li key={item}>{item}</li>)}</ul></article>
              </div>
              <p className="ph-detail-security">Esta é a apresentação pública do módulo. Para ver dados e executar operações reais, entre no sistema com o usuário da sua empresa.</p>
            </>
          })() : <p className="ph-detail-security" style={{ marginTop: 0 }}>Escolha um módulo acima para abrir o detalhamento da rotina.</p>}
        </div>
      </div>
    </section>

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
        <div><strong>SYSNQRA</strong><br />ERP &amp; SGQ Industrial · FernandoSch_System</div>
      </div>
      <div><a href="/contato">Contato</a> · <a href="/blog">Blog</a> · <a href="/planos">Planos</a> · <button className="ph-footer-login" type="button" onClick={() => setLoginOpen(true)}>Entrar</button></div>
    </footer>

    <button className="ph-help-fab" type="button" aria-label="Abrir ajuda" title="Ajuda" aria-expanded={helpOpen} onClick={() => setHelpOpen(value => !value)}><Bot size={22} /></button>
    {helpOpen && <div className="ph-help-panel">
      <button type="button" aria-label="Fechar ajuda" onClick={() => setHelpOpen(false)} style={{ float: 'right', border: 0, background: 'transparent', cursor: 'pointer' }}><X size={16} /></button>
      <h3>Como posso ajudar?</h3>
      <p>Veja as telas do sistema e entenda cada módulo, ou fale com o atendimento.</p>
      <a href="#telas">Ver as telas</a>
      <a href="#modulos">Ver módulos</a>
      <a href="#planos">Ver planos</a>
      <a href="/contato">Falar com atendimento</a>
    </div>}

    {loginOpen && (
      <div
        className="login-modal-backdrop"
        role="presentation"
        onMouseDown={event => {
          if (event.target === event.currentTarget) closeLogin()
        }}
      >
        <section ref={loginDialogRef} className="login-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
          <div className="login-modal-topline">
            <div className="login-modal-brand">
              <span className="login-modal-mark" aria-hidden="true">S</span>
              <span><strong>SYSNQRA</strong><small>ERP INDUSTRIAL</small></span>
            </div>
            <button ref={loginCloseRef} className="login-modal-close" type="button" aria-label="Fechar login" onClick={closeLogin}><X size={18} /></button>
          </div>
          <h2 id="login-modal-title" className="login-modal-title">Acesse seu ambiente</h2>
          <p className="login-modal-subtitle">Entre com suas credenciais para continuar no SYSNQRA ERP Industrial.</p>
          <IndustrialLoginDirect returnTo={loginReturnTo} masterMode={loginMasterMode} />
          <div className="login-modal-bottom"><ShieldCheck size={14} /> Autenticação segura · Acesso conforme perfil e empresa</div>
        </section>
      </div>
    )}

    {moduleDialogOpen && selectedModule && (() => {
      const m = selectedModule
      const Icon = m.Icon
      const detail = moduleDetails[m.key]
      const route = moduleRoutes[m.key]
      return (
        <div
          className="ph-module-modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setModuleDialogOpen(false)
          }}
        >
          <section className="ph-module-modal" role="dialog" aria-modal="true" aria-labelledby="ph-module-modal-title">
            <header className="ph-module-modal-header">
              <span className="ph-module-icon"><Icon size={22} aria-hidden="true" /></span>
              <div>
                <span className="ph-module-modal-eyebrow">MÓDULO DO SYSNQRA ERP INDUSTRIAL</span>
                <h2 id="ph-module-modal-title">{m.title}</h2>
              </div>
              <button ref={moduleDialogCloseRef} className="ph-module-modal-close" type="button" aria-label="Fechar detalhes do módulo" onClick={() => setModuleDialogOpen(false)}><X size={19} /></button>
            </header>
            <p className="ph-module-modal-summary">{m.description}</p>
            <div className="ph-module-modal-grid">
              <article>
                <h3>O que este módulo contempla</h3>
                <ul>{detail.items.map(item => <li key={item}>{item}</li>)}</ul>
              </article>
              <article>
                <h3>Fluxo de trabalho</h3>
                <ol>{detail.flow.map((item, index) => <li key={item}><b>{String(index + 1).padStart(2, '0')}</b>{item}</li>)}</ol>
              </article>
              <article>
                <h3>O que você acompanha</h3>
                <ul>{detail.results.map(item => <li key={item}>{item}</li>)}</ul>
              </article>
            </div>
            <footer className="ph-module-modal-footer">
              <span>Apresentação do módulo · Operações reais exigem autenticação e permissão da empresa.</span>
              {route
                ? <a href={`/login?returnTo=${encodeURIComponent(route)}`}>Acessar módulo <ArrowRight size={15} /></a>
                : <span className="ph-module-modal-unavailable">Acesso disponível pelo menu após entrar no ERP</span>}
            </footer>
          </section>
        </div>
      )
    })()}
  </main>
}
