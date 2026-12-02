/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-10-30
 * @REVISAO: REV-PADRAO-TELAS-20261030-02 — card de abertura padrao (PageIntroCard) e identificacao de autoria
 * @STATUS_APROVACAO: PADRAO DE ABERTURA APLICADO A TODAS AS TELAS EM 2026-10-30, AUTORIZADO PELO PROPRIETARIO
 */
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Camera, CreditCard, FileSpreadsheet, ScanLine, Wallet, CalendarRange } from 'lucide-react'
import ERPHeader from '../components/layout/ERPHeader'
import CompactButton from '../components/ui/CompactButton'
import FinanceiroTitulos from './FinanceiroTitulos'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type FinanceKind = 'PAGAR' | 'RECEBER'
type Props = { kind?: FinanceKind }
type Row = { valor: number; saldo: number; vencimento: string; status: string }
type Baixa = { valor: number; ocorrido_em: string }

const links = [
  ['/financeiro/contas-pagar','CONTAS A PAGAR',CreditCard],
  ['/financeiro/caixa','CAIXA',Wallet],
  ['/financeiro/fluxo-caixa','FLUXO DE CAIXA',CalendarRange],
  ['/financeiro/reconciliacao','CONCILIAÇÃO',FileSpreadsheet],
] as const

const money = (value: number) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value)
const localDateToday = () => { const now = new Date(); return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-') }

export default function FinancasContasPagar({ kind = 'PAGAR' }: Props) {
  const location = useLocation()
  const navigate = useNavigate()
  const [rows,setRows] = useState<Row[]>([])
  const [baixas,setBaixas] = useState<Baixa[]>([])
  const [companyId,setCompanyId] = useState('')
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')

  useEffect(() => {
    let active = true
    if (!companyId) {
      setRows([])
      setBaixas([])
      setError('')
      setLoading(false)
      return () => { active = false }
    }
    setRows([])
    setBaixas([])
    setLoading(true)
    setError('')
    void (async () => {
      try {
        const year = new Date().getFullYear()
        const yearStartTimestamp = new Date(year, 0, 1).toISOString()
        const nextYearStartTimestamp = new Date(year + 1, 0, 1).toISOString()
        const [parcelas, pagamentos] = await Promise.all([
          fetchAllPages<Row>((from, to) => supabase.from('erp_financeiro_parcelas')
            .select('valor,saldo,vencimento,status,erp_financeiro_titulos!inner(tipo)', { count: 'exact' })
            .eq('empresa_id', companyId).eq('erp_financeiro_titulos.empresa_id', companyId)
            .in('status', ['ABERTO', 'PARCIAL']).eq('erp_financeiro_titulos.tipo', kind)
            .order('vencimento').order('id').range(from, to)),
          fetchAllPages<Baixa>((from, to) => supabase.from('erp_financeiro_baixas')
            .select('valor,ocorrido_em,erp_financeiro_titulos!inner(tipo)', { count: 'exact' })
            .eq('empresa_id', companyId).eq('erp_financeiro_titulos.empresa_id', companyId)
            .eq('erp_financeiro_titulos.tipo', kind)
            .gte('ocorrido_em', yearStartTimestamp).lt('ocorrido_em', nextYearStartTimestamp)
            .order('ocorrido_em').order('id').range(from, to))
        ])
        if (!active) return
        setRows(parcelas)
        setBaixas(pagamentos)
      } catch (cause) {
        if (active) {
          setRows([])
          setBaixas([])
          setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os indicadores financeiros.')
        }
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [companyId, kind])

  const metrics = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    const yearStart = `${currentYear}-01-01`
    const nextYearStart = `${currentYear + 1}-01-01`
    const due = rows.filter(row => row.vencimento >= yearStart && row.vencimento < nextYearStart).reduce((sum,row)=>sum+Number(row.saldo || 0),0)
    const today = localDateToday()
    const monthKey = `${currentYear}-${String(currentMonth).padStart(2,'0')}`
    const overdue = rows.filter(row => row.vencimento < today).reduce((sum,row)=>sum+Number(row.saldo || 0),0)
    const monthDue = rows.filter(row => row.vencimento.slice(0,7) === monthKey).reduce((sum,row)=>sum+Number(row.saldo || 0),0)
    const annualPaid = baixas.reduce((sum,row)=>sum+Number(row.valor || 0),0)
    const monthPaid = baixas.filter(row => { const d=new Date(row.ocorrido_em); return d.getFullYear()===currentYear && d.getMonth()+1===currentMonth }).reduce((sum,row)=>sum+Number(row.valor || 0),0)
    const count = rows.length
    return [
      [kind === 'PAGAR' ? 'A PAGAR EM ' + currentYear : 'A RECEBER EM ' + currentYear,due],
      ['VENCIDO',overdue],
      ['VENCIMENTO NO MÊS',monthDue],
      [kind === 'PAGAR' ? 'PAGAMENTOS ' + currentYear : 'RECEBIMENTOS ' + currentYear,annualPaid],
      [kind === 'PAGAR' ? 'PAGAMENTOS NO MÊS' : 'RECEBIMENTOS NO MÊS',monthPaid],
      ['PARCELAS ABERTAS',count],
    ] as const
  },[rows,baixas,kind])

  return <main className="min-h-screen bg-[#F4FBFD] text-[#123B50]">
    <ERPHeader />
    <div className="border-b border-slate-200 bg-white px-2 py-1">
      <nav className="flex min-h-[30px] items-center gap-1 overflow-x-auto" aria-label="Submódulos financeiros">
        {links.map(([href,label,Icon]) => <CompactButton key={href} type="button" tone={location.pathname === href ? 'primary' : 'default'} onClick={() => navigate(href)} title={label}><Icon size={12}/>{label}</CompactButton>)}
        <CompactButton type="button" tone="orange" title="Scanner de boleto disponível no módulo de títulos"><Camera size={12}/> CÂMERA / CÓDIGO DE BARRAS</CompactButton>
        <CompactButton type="button" title="Leitura de código de barras"><ScanLine size={12}/> LEITURA</CompactButton>
      </nav>
    </div>
    <section className="px-2 pt-2">
      {error ? <div role="alert" className="mb-2 border border-red-300 bg-red-50 px-2 py-1 text-[10px] text-red-800">{error}</div> : null}
      {companyId ? <div className="grid grid-cols-2 gap-1 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map(([label,value]) => <article key={label} className="border border-slate-200 bg-white px-2 py-1"><span className="block text-[9px] uppercase tracking-wider text-slate-500">{label}</span><strong className="block h-[30px] text-[12px] leading-[30px] text-[#123B50]">{loading ? '—' : typeof value === 'number' && label !== 'PARCELAS ABERTAS' ? money(value) : String(value)}</strong></article>)}
      </div> : <p role="status" className="border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">Aguardando a empresa ativa selecionada na carteira de títulos para calcular os indicadores.</p>}
    </section>
    <FinanceiroTitulos kind={kind} onCompanyChange={setCompanyId} />
  </main>
}