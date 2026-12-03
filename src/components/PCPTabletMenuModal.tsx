/**
 * REVISÃO AUTORIZADA — inclusão do atalho Chão de Fábrica no menu PCP em 2026-10-23.
 * Preservados os módulos, rótulos e destinos existentes.
 */
import { useState } from 'react'
import { ShieldCheck,
  Activity, BarChart3, Boxes, CalendarDays, ClipboardList, Factory, ShoppingCart,
  FileSliders, Gauge, ListOrdered, PackageSearch, RefreshCw, Recycle, Wrench, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type ModuleItem = {
  number: string
  label: string
  description: string
  route: string
  icon: LucideIcon
  updated?: boolean
}

const processSheetItems: readonly ModuleItem[] = [
  { number: 'FP00', label: 'FICHAS DE PROCESSO', description: 'Catálogo geral de fichas, revisões, parâmetros técnicos e homologações.', route: '/pcp/fichas-processo', icon: FileSliders },
  { number: 'FP01', label: 'PRENSADOS', description: 'Composto, prensa, molde, pressão, temperatura, cura e pós-cura.', route: '/pcp/fichas-processo?tipo=PRENSADOS', icon: Factory },
  { number: 'FP02', label: 'INJETADOS', description: 'Material, secagem, molde, cavidades, temperaturas, injeção e ciclo.', route: '/pcp/fichas-processo?tipo=INJETADOS', icon: Boxes },
  { number: 'FP03', label: 'ACABAMENTO', description: 'Preparação, operação, equipamento, parâmetros e inspeção.', route: '/pcp/fichas-processo?tipo=ACABAMENTO', icon: Wrench },
  { number: 'FP04', label: 'MONTAGEM', description: 'Sequência de montagem, componentes, conferência e embalagem.', route: '/pcp/fichas-processo?tipo=MONTAGEM_EMBALAGEM', icon: PackageSearch },
]

const modules: readonly ModuleItem[] = [
  { number: 'P01', label: 'VISÃO GERAL', description: 'Indicadores, ordens abertas e alertas do PCP.', route: '/pcp', icon: Gauge },
  { number: 'P02', label: 'ORDENS INDUSTRIAIS', description: 'Carteira de ordens e apontamentos de produção.', route: '/pcp/ordens-industriais', icon: ClipboardList },
  { number: 'P03', label: 'ORDENS / MRP', description: 'Ordens, vínculo com pedidos e necessidades de materiais.', route: '/pcp/ordens', icon: Boxes },
  { number: 'P04', label: 'DEMANDA', description: 'Demanda comercial que alimenta o planejamento.', route: '/pcp/demanda', icon: PackageSearch },
  { number: 'P16', label: 'PEDIDOS PENDENTES', description: 'Carteira comercial, saldo de estoque e geração de OP vinculada ao pedido.', route: '/pcp/pedidos-pendentes', icon: ShoppingCart },
  { number: 'P05', label: 'AGENDA DE MÁQUINAS', description: 'Programação semanal por máquina e molde.', route: '/pcp/agenda-maquinas', icon: CalendarDays },
  { number: 'P06', label: 'CAPACIDADE / GANTT', description: 'Carga de trabalho e recursos produtivos.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3, updated: true },
  { number: 'P07', label: 'SEQUENCIAMENTO', description: 'Fila e sequência de produção.', route: '/pcp/sequenciamento', icon: ListOrdered },
  { number: 'P08', label: 'MRP II', description: 'Necessidades de materiais e planejamento.', route: '/pcp/mrp-ii', icon: Boxes },
  { number: 'P09', label: 'FICHAS DE PROCESSO', description: 'Parâmetros técnicos, ferramentas e revisões.', route: '/pcp/fichas-processo', icon: FileSliders },
  { number: 'P10', label: 'PLANEJAMENTO', description: 'Planejamento agregado e capacidade.', route: '/pcp/planejamento', icon: Activity },
  { number: 'P11', label: 'PARADAS / SETUP', description: 'Ocorrências e tempos de parada.', route: '/pcp/paradas', icon: Wrench },
  { number: 'P12', label: 'OEE / INDICADORES', description: 'Indicadores de eficiência produtiva.', route: '/pcp/dashboard-oee', icon: RefreshCw },
  { number: 'P13', label: 'AUDITORIA PCP', description: 'Registro de conformidade, erros e melhorias do PCP.', route: '/pcp/auditoria', icon: ShieldCheck },
  { number: 'P14', label: 'TABLET OPERADOR', description: 'Interface dedicada para apontamento no chão de fábrica.', route: '/pcp/tablet-operador', icon: Factory },
  { number: 'P15', label: 'PROGRAMAÇÃO GANTT', description: 'Programação visual das ordens por máquina e horário.', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays, updated: true },
  { number: 'P19', label: 'EXPLOSÃO MRP', description: 'Explosão de demanda, disponibilidade e necessidades reais de materiais.', route: '/pageprincipal/pcp/explosao-mrp', icon: Boxes, updated: true },
  { number: 'P20', label: 'CONTROLE DE RECICLADOS', description: 'Rastreabilidade de aproveitamento, lotes, quantidades e créditos reais.', route: '/pageprincipal/pcp/controle-reciclados', icon: Recycle, updated: true },
  { number: 'P18', label: 'CHÃO DE FÁBRICA', description: 'Portal do funcionário: programação individual, CPP e apontamento de produção.', route: '/pcp/portal-operador', icon: Factory },
  { number: 'P21', label: 'MOLDES / FERRAMENTARIA', description: 'Cadastro técnico, cavidades e manutenção preventiva.', route: '/pageprincipal/pcp/moldes-ferramentaria', icon: Wrench, updated: true },
  { number: 'P22', label: 'TROCA DE MOLDE / SETUP', description: 'Execução de troca com cronômetro e checklist SMED.', route: '/pageprincipal/pcp/troca-molde-setup', icon: Wrench, updated: true },
  { number: 'P23', label: 'TERMINAL DE MÁQUINA', description: 'Apontamento touch por máquina e operador.', route: '/pageprincipal/pcp/terminal-maquina', icon: Factory, updated: true },
  { number: 'P24', label: 'CHÃO DE FÁBRICA MES', description: 'Monitoramento operacional e apontamentos reais.', route: '/pageprincipal/pcp/chao-fabrica-mes', icon: Activity, updated: true },
  { number: 'P25', label: 'MOAGEM & MISTURA', description: 'Lotes rastreáveis de moagem e composição.', route: '/pageprincipal/pcp/controle-moagem-mistura', icon: Recycle, updated: true },
]

export default function PCPTabletMenuModal({
  isOpen,
  onClose,
  onNavigate,
}: {
  isOpen: boolean
  onClose: () => void
  onNavigate: (route: string) => void
}) {
  const [processSheetsOpen, setProcessSheetsOpen] = useState(false)
  if (!isOpen) return null

  const visibleModules = processSheetsOpen ? processSheetItems : modules

  return (
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-[5px] sm:p-[18px]"
      role="dialog"
      aria-modal="true"
      aria-label="Central de módulos do PCP"
      onMouseDown={onClose}
    >
      <section
        className="flex max-h-[calc(100vh-32px)] w-full max-w-[1440px] flex-col overflow-hidden rounded-[3px] border border-[#405363] bg-[#1e222b] p-3 text-white shadow-[0_32px_100px_rgba(2,6,23,0.62)] sm:max-h-[calc(100vh-48px)] sm:p-5"
        onMouseDown={event => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#405363] pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[2px] border border-[#2D8DB8] bg-[#2D8DB8] text-white">
              <Factory size={22} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[14px] font-bold leading-tight tracking-[0.08em] text-white">{processSheetsOpen ? 'PCP · FICHAS DE PROCESSO' : 'PCP · CENTRAL DE MANUFATURA'}</strong>
              <p className="mt-1 text-[11px] leading-tight text-slate-300">{processSheetsOpen ? 'Selecione a ficha aprovada para abrir o processo correspondente.' : 'Selecione uma rotina para abrir a tela operacional correspondente.'}</p>
            </div>
          </div>
          <button
            type="button"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[2px] border border-slate-500 bg-slate-100 text-slate-700 hover:bg-white"
            onClick={onClose}
            aria-label="Fechar central do PCP"
            title="Fechar"
          >
            <X size={20} />
          </button>
        </header>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto pr-1">
          {processSheetsOpen && <button type="button" onClick={() => setProcessSheetsOpen(false)} className="mb-2 flex min-h-[30px] w-fit items-center border border-[#526170] bg-[#272d38] px-3 text-[10px] font-bold text-white hover:border-[#48B7C7]">← VOLTAR AOS MÓDULOS DO PCP</button>}
          <div className="grid min-h-0 grid-cols-4 content-start gap-2 max-[1050px]:grid-cols-3 max-[720px]:grid-cols-2 max-[420px]:grid-cols-1">
          {visibleModules.map(module => {
            const Icon = module.icon
            return (
              <button
                key={module.number}
                type="button"
                onClick={() => {
                  if (!processSheetsOpen && module.number === 'P09') setProcessSheetsOpen(true)
                  else onNavigate(module.route)
                }}
                className={`group flex min-h-[106px] min-w-0 flex-col items-start border ${module.updated ? "border-[#EA580C] bg-[#fff7ed] text-[#123B50]" : "border-[#3a4654] bg-[#272d38] text-white"} p-3 text-left transition-colors hover:border-[#48B7C7] hover:bg-[#303947] focus:outline-none focus:ring-2 focus:ring-[#48B7C7]`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="grid h-8 w-8 place-items-center border border-[#2D8DB8]/70 bg-[#123B50] text-[#9be4ef]">
                    <Icon size={17} />
                  </span>
                  <span className="flex items-center gap-1 text-[9px] font-bold tracking-wider text-slate-400">{module.updated && <small className="rounded-full bg-[#EA580C] px-2 py-1 text-[8px] font-black text-white">ATUALIZADO</small>}{module.number}</span>
                </span>
                <strong className={`mt-2 text-[10px] font-bold tracking-wide ${module.updated ? "text-[#123B50]" : "text-white"}`}>{module.label}</strong>
                <span className={`mt-1 text-[10px] leading-4 ${module.updated ? "text-slate-700" : "text-slate-300"}`}>{module.description}</span>
              </button>
            )
          })}
          </div>
        </div>
      </section>
    </div>
  )
}
