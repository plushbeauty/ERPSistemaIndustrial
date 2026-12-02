/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-03
 * @REVISAO: REV-TABLET-CARIMBO-20261103-01 — cabecalho de autoria/aprovacao adicionado; nenhuma linha de logica ou visual foi tocada
 * @STATUS_APROVACAO: APROVADO PELO PROPRIETARIO (ordem de 2026-11-03: "todas as telas novas vao ter revisao, aprovacao e travamento para o vercel nao pegar mais telas antigas")
 */
import { useEffect } from 'react'
import {
  Archive,
  BarChart3,
  BookOpen,
  Boxes,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  Factory,
  Gauge,
  Landmark,
  Percent,
  Settings,
  ShieldCheck,
  UserCog,
  Warehouse,
  Wallet,
  Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { qualityTabletModules } from './Qualidade/qualityTabletModules'
import { financeiroTabletModules } from './Financeiro/financeiroTabletModules'
import '../../styles/module-tablet-panel.css'

export type ModuleTabletKey = 'sgq' | 'pcp' | 'financeiro' | 'fiscal' | 'estoque' | 'manutencao' | 'configuracoes'

type ModuleTabletItem = {
  label: string
  description: string
  route: string | null
  icon: LucideIcon
  minNivel?: number
  accent?: 'orange'
}

type ModuleTabletPanel = {
  label: string
  description: string
  icon: LucideIcon
  items: readonly ModuleTabletItem[]
}

export const MODULE_TABLET_PANELS: Record<ModuleTabletKey, ModuleTabletPanel> = {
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
      { label: 'Ordens de Produção (OP)', description: 'Listagem, cronograma, materiais BOM e explosão MRP.', route: '/pageprincipal/pcp/ordens-producao', icon: ClipboardList },
      { label: 'Cadastro de Moldes / Ferramentaria', description: 'Cadastro técnico, cavidades, vida útil e manutenção preventiva.', route: '/pageprincipal/pcp/moldes-ferramentaria', icon: Wrench },
      { label: 'Troca de Molde / Setup', description: 'Execução de setup com cronômetro e checklist SMED.', route: '/pageprincipal/pcp/troca-molde-setup', icon: Wrench },
      { label: 'Fichas de processo', description: 'Consulte e mantenha fichas de produção.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
      { label: 'Roteiro de operações', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: Boxes },
      { label: 'Carga e capacidade', description: 'Acompanhe capacidade e carga produtiva.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
      { label: 'Postos de trabalho', description: 'Consulte os postos cadastrados.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Factory },
      { label: 'Portal do operador', description: 'Acesso operacional do chão de fábrica.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: ClipboardCheck },
    ],
  },
  financeiro: {
    label: 'Financeiro',
    description: 'Contas, caixa, conciliação e rotinas financeiras da empresa.',
    icon: Landmark,
    items: financeiroTabletModules,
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
    ],
  },
  estoque: {
    label: 'Estoque e Almoxarifado',
    description: 'Acesse as rotinas de controle de saldos e inventário.',
    icon: Warehouse,
    items: [
      { label: 'Auditoria de saldos', description: 'Confira saldos registrados no estoque.', route: '/pageprincipal/estoque/auditoria-saldos', icon: ClipboardCheck },
      { label: 'Balanço de estoque', description: 'Consulte e execute o balanço disponível.', route: '/pageprincipal/estoque/balanco', icon: Boxes },
      { label: 'Regras de depreciação', description: 'Consulte as regras cadastradas.', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
    ],
  },
  manutencao: {
    label: 'Manutenção',
    description: 'A área de Manutenção ainda não possui uma tela operacional registrada no roteador autenticado.',
    icon: Wrench,
    items: [],
  },
  configuracoes: {
    label: 'Configurações',
    description: 'Acesse as configurações gerais e as opções autorizadas ao seu perfil.',
    icon: Settings,
    items: [
      { label: 'Configurações gerais', description: 'Parâmetros e configurações da empresa.', route: '/pageprincipal/administracao-configuracoes', icon: Settings },
      { label: 'Configurações de usuário', description: 'Acessos disponíveis para administradores.', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },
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
            {visibleItems.map((item) => {
            const { label, description, route, icon: Icon } = item
            return (
              <button
                key={label}
                type="button"
                disabled={!route}
                className={`module-tablet-card ${route ? '' : 'module-tablet-card-disabled'}`}
                title={route ? description : `${description} Rota operacional ainda não integrada.`}
                onClick={() => route && onNavigate(route)}
              >
                <span className={`module-tablet-card-icon ${item.accent === 'orange' ? 'module-tablet-card-icon-orange' : ''}`} aria-hidden="true"><Icon size={34} strokeWidth={2} /></span>
                <strong>{label}</strong>
                <span>{route ? description : 'Rota ainda não integrada'}</span>
              </button>
            )
          })}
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
