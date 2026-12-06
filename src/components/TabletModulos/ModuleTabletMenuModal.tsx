/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-TABLET-MODULOS-SETORIAIS-20261204-02 — catálogo expandido para Diretoria, foco acessível e mensagem vazia genérica
 * @STATUS_APROVACAO: INTEGRAÇÃO EM VALIDAÇÃO; destinos e permissões conferidos pelo contrato de tablets.
 */
import { useEffect, useRef } from 'react'
import { BarChart3, Calculator, Database, Factory, FileText, Landmark, Settings, ShieldCheck, ShoppingCart, Users, Warehouse, Wrench } from 'lucide-react'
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

export type ModuleTabletKey = 'sgq' | 'pcp' | 'chao' | 'financeiro' | 'fiscal' | 'estoque' | 'manutencao' | 'configuracoes' | 'compras' | 'comercial' | 'engenharia' | 'controladoria' | 'rh' | 'diretoria'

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
    description: 'Indicadores executivos e visão consolidada da operação.',
    icon: BarChart3,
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
  const dialogRef = useRef<HTMLElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!panel) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      if (!focusable.length) { event.preventDefault(); return }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [onClose, panel])

  if (!panel) return null

  const PanelIcon = panel.icon
  const visibleItems = panel.items.filter(item => item.minNivel === undefined || sessionNivel >= item.minNivel)

  return (
    <div
      className="module-tablet-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="module-tablet-panel" role="dialog" aria-modal="true" aria-labelledby="module-tablet-title" ref={dialogRef}>
        <header className="module-tablet-header">
          <img src="/logo/logo.png" alt="SYSNQRA ERP & SGQ INDUSTRIAL" className="module-tablet-logo" />
          <div className="module-tablet-heading">
            <span className="module-tablet-section-icon" aria-hidden="true"><PanelIcon size={24} /></span>
            <div>
              <p>PAINEL DE MÓDULOS</p>
              <h1 id="module-tablet-title">{panel.label}</h1>
              <span>{panel.description}</span>
            </div>
          </div>
          <button ref={closeButtonRef} type="button" className="module-tablet-close" onClick={onClose} aria-label="Fechar painel de módulos">×</button>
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
            Nenhum destino operacional está disponível neste módulo no momento. Os itens serão exibidos quando houver rotas reais integradas e autorizadas.
          </p>
        )}

        <footer className="module-tablet-footer">SYSNQRA ERP INDUSTRIAL · Acesso conforme permissões da sessão</footer>
      </section>
    </div>
  )
}
