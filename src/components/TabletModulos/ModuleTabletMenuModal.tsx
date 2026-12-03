/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-03
 * @REVISAO: REV-TABLET-CARIMBO-20261103-01 — cabecalho de autoria/aprovacao adicionado; nenhuma linha de logica ou visual foi tocada
 * @STATUS_APROVACAO: APROVADO PELO PROPRIETARIO (ordem de 2026-11-03: "todas as telas novas vao ter revisao, aprovacao e travamento para o vercel nao pegar mais telas antigas")
 */
import { useEffect } from 'react'
import { Building2, Calculator, Database, Factory, FileText, Landmark, Settings, ShieldCheck, ShoppingCart, Users, Warehouse, Wrench } from 'lucide-react'
import type { TabletModulePanel } from './types'
import { qualityTabletModules } from './Qualidade/qualityTabletModules'
import { financeiroTabletModules } from './Financeiro/financeiroTabletModules'
import { pcpTabletModules } from './PCP/pcpTabletModules'
import { fiscalTabletModules } from './Fiscal/fiscalTabletModules'
import { estoqueTabletModules } from './Estoque/estoqueTabletModules'
import { manutencaoTabletModules } from './Manutencao/manutencaoTabletModules'
import { configuracoesTabletModules } from './Configuracoes/configuracoesTabletModules'
import { chaoDeFabricaTabletModules } from './ChaoDeFabrica/chaoDeFabricaTabletModules'
import { comprasTabletModules } from './Compras/comprasTabletModules'
import { comercialTabletModules } from './Comercial/comercialTabletModules'
import { engenhariaTabletModules } from './Engenharia/engenhariaTabletModules'
import { controladoriaTabletModules } from './Controladoria/controladoriaTabletModules'
import { rhTabletModules } from './RH/rhTabletModules'
import { diretoriaTabletModules } from './Diretoria/diretoriaTabletModules'
import '../../styles/module-tablet-panel.css'

export type ModuleTabletKey = 'sgq' | 'pcp' | 'chao' | 'financeiro' | 'fiscal' | 'estoque' | 'manutencao' | 'configuracoes' | 'diretoria' | 'compras' | 'comercial' | 'engenharia' | 'controladoria' | 'rh'

export const MODULE_TABLET_PANELS: Record<ModuleTabletKey, TabletModulePanel> = {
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
    items: pcpTabletModules,
  },
  chao: {
    label: 'Chão de Fábrica',
    description: 'MES, terminal touch e apontamentos da operação.',
    icon: Factory,
    items: chaoDeFabricaTabletModules,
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
    items: fiscalTabletModules,
  },
  estoque: {
    label: 'Estoque e Almoxarifado',
    description: 'Acesse as rotinas de controle de saldos e inventário.',
    icon: Warehouse,
    items: estoqueTabletModules,
  },
  manutencao: {
    label: 'Manutenção',
    description: 'Acesse as rotinas operacionais de manutenção.',
    icon: Wrench,
    items: manutencaoTabletModules,
  },
  configuracoes: {
    label: 'Configurações',
    description: 'Acesse as configurações gerais e as opções autorizadas ao seu perfil.',
    icon: Settings,
    items: configuracoesTabletModules,
  },
  compras: {
    label: 'Compras',
    description: 'Requisições, cotações, fornecedores e recebimentos.',
    icon: ShoppingCart,
    items: comprasTabletModules,
  },
  comercial: {
    label: 'Comercial / Vendas',
    description: 'Pedidos, clientes, orçamentos, expedição e metas.',
    icon: Users,
    items: comercialTabletModules,
  },
  engenharia: {
    label: 'Engenharia de Produto',
    description: 'BOM, roteiros, fichas e revisões de engenharia.',
    icon: Database,
    items: engenhariaTabletModules,
  },
  controladoria: {
    label: 'Controladoria',
    description: 'Lucratividade, razão geral e auditoria gerencial.',
    icon: Calculator,
    items: controladoriaTabletModules,
  },
  rh: {
    label: 'Recursos Humanos',
    description: 'Pessoas, escalas, presença, treinamentos e EPIs.',
    icon: Users,
    items: rhTabletModules,
  },
  diretoria: {
    label: 'Diretoria',
    description: 'Indicadores estratégicos e acompanhamento executivo.',
    icon: Building2,
    items: diretoriaTabletModules,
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
                className={`module-tablet-card ${route ? '' : 'module-tablet-card-disabled'} ${item.accent === 'orange' ? 'module-tablet-card-updated' : ''}`}
                title={route ? description : `${description} Rota operacional ainda não integrada.`}
                onClick={() => route && onNavigate(route)}
              >
                <span className={`module-tablet-card-icon ${item.accent === 'orange' ? 'module-tablet-card-icon-orange' : ''}`} aria-hidden="true"><Icon size={34} strokeWidth={2} /></span>
                <strong>{label}</strong>
                {item.accent === 'orange' && <span className="module-tablet-card-badge">ATUALIZADO</span>}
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
