/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-HOME-IMAGEM-UNICA-DEPLOY-3C2O8WXYV-20261204-01
 * @FINALIDADE: Restaurar a Home pública aprovada como referência no deployment Vercel 3C2o8WXYV, com imagem única, hotspots clicáveis e painéis flutuantes dos módulos.
 * @STATUS_APROVACAO: REFERÊNCIA VISUAL APROVADA PELO PROPRIETÁRIO; RESTAURAÇÃO EM VALIDAÇÃO NO BRANCH DE RECUPERAÇÃO.
 * @FONTE_REFERENCIA: deployment dpl_3C2o8WXYVhKLj9VCopkCwugFdHvm, commit e31b8055c0929e0f8c8de1fa05a78b354b8e00ad.
 * A arte original foi preservada byte a byte; no main ela existe em /images/principal.png (mesmo Git blob SHA).
 */
import { useEffect, useRef, useState } from 'react'
import IndustrialLoginDirect from './IndustrialLoginDirect'
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  Factory,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  X,
} from 'lucide-react'
import './styles/public-industrial-home-redesign.css'
import './styles/industrial-login-modal.css'

const modules = [
  {
    key: 'pcp',
    title: 'Produção e PCP',
    icon: Factory,
    route: '/pageprincipal/pcp',
    image: '/images/tela-principal/modulos/producao/producao-pcp.webp',
    summary: 'Planejamento e controle da produção com rastreabilidade.',
    explanation: 'Organize o fluxo da fábrica desde o planejamento até o apontamento da produção. O PCP reúne ordens, capacidade, programação e acompanhamento para que a equipe consulte o andamento por máquina, produto e processo.',
    capabilities: ['Planejamento e programação de ordens', 'Capacidade e agenda de máquinas', 'Apontamento de produção, paradas e refugo', 'Fichas de processo e rastreabilidade'],
    flow: ['Planejar', 'Programar', 'Produzir', 'Apontar', 'Acompanhar'],
  },
  {
    key: 'qualidade',
    title: 'Qualidade',
    icon: ShieldCheck,
    route: '/pageprincipal/qualidade',
    image: '/images/tela-principal/modulos/qualidade/qualidade.webp',
    summary: 'Qualidade em cada processo, do início ao fim da produção.',
    explanation: 'Registre inspeções e não conformidades com evidências ligadas ao processo. A área de Qualidade organiza análises, auditorias e ações corretivas para acompanhar cada ocorrência até sua verificação.',
    capabilities: ['Inspeções de produto e processo', 'RPNC, análise de causa e CAPA', 'Auditorias e evidências', 'Documentos controlados e metrologia'],
    flow: ['Inspecionar', 'Registrar', 'Analisar', 'Agir', 'Verificar'],
  },
  {
    key: 'estoque',
    title: 'Estoque e Almoxarifado',
    icon: Boxes,
    route: '/pageprincipal/estoque/saldos',
    image: '/images/tela-principal/modulos/estoque/estoque-almoxarifado.webp',
    summary: 'Controle preciso de estoque e materiais.',
    explanation: 'Consulte e movimente materiais com identificação por produto, lote e localização. O estoque conecta recebimentos, separação e consumo, preservando o histórico das movimentações da empresa.',
    capabilities: ['Saldos e movimentações', 'Lotes, endereços e rastreabilidade', 'Recebimento e separação', 'Inventário e análise de divergências'],
    flow: ['Receber', 'Identificar', 'Armazenar', 'Movimentar', 'Conferir'],
  },
  {
    key: 'compras',
    title: 'Compras',
    icon: ShoppingCart,
    route: '/pageprincipal/compras',
    image: '/images/tela-principal/modulos/compras/compras.webp',
    summary: 'Aquisições eficientes com mais controle.',
    explanation: 'Acompanhe solicitações, requisições, cotações e pedidos em um fluxo conectado às necessidades da operação. As informações de fornecedores e prazos ficam organizadas para apoiar a conferência e o recebimento.',
    capabilities: ['Solicitações e requisições', 'Cotações e análise de preços', 'Pedidos e aprovações', 'Acompanhamento de fornecedores e prazos'],
    flow: ['Solicitar', 'Cotar', 'Aprovar', 'Comprar', 'Receber'],
  },
  {
    key: 'vendas',
    title: 'Vendas',
    icon: BarChart3,
    route: '/pageprincipal/vendas',
    image: '/images/tela-principal/modulos/vendas/vendas.webp',
    summary: 'Gestão de pedidos e clientes de forma simples e integrada.',
    explanation: 'Centralize clientes, pedidos e acompanhamento comercial. As rotinas de vendas se conectam à disponibilidade de produtos, produção, expedição e informações financeiras existentes no ERP.',
    capabilities: ['Cadastro e consulta de clientes', 'Pedidos e status comercial', 'Catálogo e condições de venda', 'Integração com estoque e expedição'],
    flow: ['Atender', 'Cadastrar', 'Formalizar', 'Acompanhar', 'Entregar'],
  },
  {
    key: 'expedicao',
    title: 'Expedição',
    icon: Truck,
    route: '/pageprincipal/expedicao/portaria',
    image: '/images/tela-principal/modulos/expedicao/expedicao.webp',
    summary: 'Logística ágil e entregas no prazo.',
    explanation: 'Prepare a saída dos pedidos com conferência e acompanhamento logístico. A expedição liga os pedidos liberados à separação, à portaria e ao registro da entrega.',
    capabilities: ['Separação e conferência', 'Organização de cargas e romaneios', 'Portaria e acompanhamento de saída', 'Registro de entrega e comprovantes'],
    flow: ['Liberar', 'Separar', 'Conferir', 'Expedir', 'Confirmar entrega'],
  },
  {
    key: 'rh',
    title: 'RH',
    icon: Users,
    route: '/pageprincipal/rh',
    image: '/images/tela-principal/modulos/rh/rh.webp',
    summary: 'Gestão de pessoas com eficiência.',
    explanation: 'Organize os cadastros e rotinas de pessoas da empresa, com informações de jornada, turnos, treinamentos e documentos nos módulos disponíveis para o perfil de acesso.',
    capabilities: ['Gestão de funcionários', 'Turnos e escalas', 'Treinamentos e competências', 'Documentos e rotinas de pessoal'],
    flow: ['Cadastrar', 'Organizar', 'Acompanhar', 'Atualizar', 'Consultar'],
  },
  {
    key: 'indicadores',
    title: 'Relatórios e BI',
    icon: BarChart3,
    route: '/pageprincipal/relatorios',
    image: '/images/tela-principal/modulos/relatorios/relatorios-bi.webp',
    summary: 'Informações estratégicas para decisões inteligentes.',
    explanation: 'Consulte visões gerenciais construídas a partir das informações disponíveis nos módulos do ERP. Os relatórios ajudam a acompanhar operação, produção, qualidade e resultados sem apresentar números de demonstração.',
    capabilities: ['Indicadores de produção e eficiência', 'Análises de qualidade e perdas', 'Visões de estoque e materiais', 'Relatórios gerenciais por processo'],
    flow: ['Registrar operações', 'Consolidar informações', 'Analisar indicadores', 'Acompanhar resultados'],
  },
] as const

const hotspots = [
  { key: 'pcp', left: 2, top: 57.7 },
  { key: 'qualidade', left: 26.1, top: 57.7 },
  { key: 'estoque', left: 50.4, top: 57.7 },
  { key: 'compras', left: 74.7, top: 57.7 },
  { key: 'vendas', left: 2, top: 74.3 },
  { key: 'expedicao', left: 26.1, top: 74.3 },
  { key: 'rh', left: 50.4, top: 74.3 },
  { key: 'indicadores', left: 74.7, top: 74.3 },
] as const

export default function PublicIndustrialHomeRedesign() {
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [loginOpen, setLoginOpen] = useState(() => window.location.pathname === '/login')
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const loginCloseRef = useRef<HTMLButtonElement>(null)
  const loginDialogRef = useRef<HTMLElement>(null)
  const loginParams = new URLSearchParams(window.location.search)
  const loginReturnTo = loginParams.get('returnTo') || undefined
  const loginMasterMode = loginParams.get('mode') === 'master'
  const selectedModule = modules.find(module => module.key === selectedKey)

  useEffect(() => {
    if (!selectedModule) return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedKey(null)
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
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
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [selectedModule])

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
        closeLogin()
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

  return (
    <main className="synqra-home-redesign">
      <section id="modulos" className="synqra-home-redesign__art" aria-label="SYSNQRA ERP Industrial — módulos do sistema">
        <img
          className="synqra-home-redesign__image"
          src="/images/principal.png"
          alt="SYSNQRA ERP Industrial. Produção, qualidade, estoque, expedição, gestão inteligente e módulos integrados."
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
        />
        <div className="synqra-home-redesign__hotspots" aria-label="Abrir explicação de um módulo">
          {hotspots.map(hotspot => {
            const module = modules.find(item => item.key === hotspot.key)!
            return (
              <button
                key={hotspot.key}
                className="synqra-home-redesign__hotspot"
                type="button"
                style={{ left: `${hotspot.left}%`, top: `${hotspot.top}%` }}
                aria-label={`Abrir explicação do módulo ${module.title}`}
                title={`Conheça ${module.title}`}
                onClick={() => setSelectedKey(module.key)}
              />
            )
          })}
        </div>
      </section>

      {selectedModule && (() => {
        const Icon = selectedModule.icon
        const returnTo = encodeURIComponent(selectedModule.route)
        return (
          <div
            className="synqra-home-redesign__backdrop"
            role="presentation"
            onMouseDown={event => {
              if (event.target === event.currentTarget) setSelectedKey(null)
            }}
          >
            <section
              ref={dialogRef}
              className="synqra-home-redesign__dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="synqra-module-title"
              aria-describedby="synqra-module-description"
            >
              <header className="synqra-home-redesign__dialog-header">
                <span className="synqra-home-redesign__icon"><Icon size={23} aria-hidden="true" /></span>
                <div>
                  <span className="synqra-home-redesign__eyebrow">MÓDULO DO SYSNQRA ERP INDUSTRIAL</span>
                  <h1 id="synqra-module-title">{selectedModule.title}</h1>
                </div>
                <button
                  ref={closeButtonRef}
                  className="synqra-home-redesign__close"
                  type="button"
                  aria-label="Fechar explicação do módulo"
                  onClick={() => setSelectedKey(null)}
                >
                  <X size={19} aria-hidden="true" />
                </button>
              </header>
              <p id="synqra-module-description" className="synqra-home-redesign__summary">{selectedModule.summary}</p>
              <p className="synqra-home-redesign__explanation">{selectedModule.explanation}</p>
              <img
                className="synqra-home-redesign__module-image"
                src={selectedModule.image}
                alt={`Imagem oficial do módulo ${selectedModule.title}`}
                loading="lazy"
                onError={event => { event.currentTarget.hidden = true }}
              />

              <div className="synqra-home-redesign__detail-grid">
                <section>
                  <h2><PackageCheck size={16} aria-hidden="true" /> O que você encontra</h2>
                  <ul>{selectedModule.capabilities.map(item => <li key={item}>{item}</li>)}</ul>
                </section>
                <section>
                  <h2><ArrowUpRight size={16} aria-hidden="true" /> Como o fluxo se organiza</h2>
                  <ol>{selectedModule.flow.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, '0')}</span>{step}</li>)}</ol>
                </section>
              </div>

              <footer className="synqra-home-redesign__dialog-footer">
                <span><Boxes size={15} aria-hidden="true" /> Conectado aos processos do ERP</span>
                <a href={`/login?returnTo=${returnTo}`}>
                  Entrar neste módulo <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </footer>
            </section>
          </div>
        )
      })()}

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
    </main>
  )
}

