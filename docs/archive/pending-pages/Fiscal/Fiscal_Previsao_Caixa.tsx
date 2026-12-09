/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-FISCAL-PREVISAO-CAIXA-20261130-01 — removido cabeçalho duplicado no shell, atualização preservada e títulos já liquidados excluídos também do detalhamento
 * @STATUS_APROVACAO: CONTROLE DE ACESSO E CONSULTA FINANCEIRA PRESERVADOS; VALORES DO DETALHE ALINHADOS AOS KPIs
 */
/**
 * =========================================================================
 * REVISÃO DE ENGENHARIA DE SOFTWARE INDUSTRIAL
 * Data/Hora: 24/09/2026 - 12:18 BRT
 * Desenvolvedor: Homologado por Fernando
 * ID da Revisão: REV-018
 * Alterações: Reconstrução do detalhamento de títulos da previsão de caixa,
 *            fechamento integral do JSX e manutenção da consulta financeira real.
 * Status do Build Local: Não executado — gate remoto em homologação.
 * =========================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, LockKeyhole, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useSynqraLayout } from '../layout/SynqraLayoutContext'

// Interface estrita para o caixa industrial - Sem o uso de 'any'
interface FinanceRow {
  id: string;
  descricao: string;
  valor: number;
  vencimento: string;
  status: string;
  tipo: string;
  documento: string | null;
  categoria: string | null;
}

const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const horizons = [0, 5, 10, 15, 30, 60, 90]
const isPayable = (tipo: string) => ['despesa', 'pagar', 'pagamento'].includes(String(tipo || '').trim().toLowerCase())
const isSettled = (status: string) => ['pago', 'liquidado', 'baixado', 'cancelado', 'cancelada'].includes(String(status || '').trim().toLowerCase())

export default function FiscalPrevisaoCaixa() {
  const hostedBySynqra = useSynqraLayout()
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [days, setDays] = useState(30)
  const [rows, setRows] = useState<FinanceRow[]>([]) // Tipagem estrita aplicada
  const [open, setOpen] = useState<'receber' | 'pagar' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadCaixa = async () => {
    setBusy(true)
    setError('')
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!user) {
        setAllowed(false)
        setRows([])
        return
      }

      const profile = await supabase
        .from('erp_usuarios')
        .select('id, empresa_id, perfil, nivel_admin, is_master, setor_id, ativo, deleted_at, erp_setores(codigo, nome)')
        .eq('auth_user_id', user.id)
        .eq('ativo', true)
        .is('deleted_at', null)
        .maybeSingle()
      if (profile.error) throw profile.error

      const u = profile.data
      const s = Array.isArray(u?.erp_setores) ? u.erp_setores[0] : u?.erp_setores
      const perfil = String(u?.perfil || '').trim().toUpperCase()
      const setorCodigo = String(s?.codigo || '').trim().toUpperCase()
      const setorNome = String(s?.nome || '').trim().toUpperCase()
      const ok = !!u?.ativo && !!u?.empresa_id && (
        !!u?.is_master || ['ADMIN', 'ADMINISTRADOR', 'FINANCEIRO', 'FISCAL', 'DIRETOR'].includes(perfil) ||
        ['ADM', 'ADMIN', 'FINANCEIRO', 'FISCAL'].includes(setorCodigo) || setorNome.includes('FINANCEIRO') || setorNome.includes('FISCAL')
      )

      setAllowed(ok)
      if (!ok) {
        setRows([])
        if (!u?.empresa_id) setError('A sessão não possui empresa selecionada. O financeiro não consulta dados globais sem escopo de empresa.')
        return
      }

      const result = await supabase
        .from('erp_financeiro_lancamentos')
        .select('id, descricao, valor, vencimento, status, tipo, categoria')
        .eq('empresa_id', u.empresa_id)
        .order('vencimento', { ascending: true })
      if (result.error) throw result.error
      setRows((result.data ?? []).map((row): FinanceRow => ({ id: row.id, descricao: row.descricao, valor: Number(row.valor), vencimento: row.vencimento ?? '', status: row.status, tipo: row.tipo, categoria: row.categoria, documento: null })))
    } catch (cause) {
      setRows([])
      setAllowed(false)
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar a previsão de caixa.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void loadCaixa()
  }, [])

  const end = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }, [days])

  const due = useMemo(() => rows.filter(r => r.vencimento && r.vencimento <= end), [rows, end])

  const receber = useMemo(() => due
    .filter(r => !isPayable(r.tipo) && !isSettled(r.status))
    .reduce((s, r) => s + Number(r.valor || 0), 0), [due])

  const pagar = useMemo(() => due
    .filter(r => isPayable(r.tipo) && !isSettled(r.status))
    .reduce((s, r) => s + Number(r.valor || 0), 0), [due])

  const detalhes = useMemo(() => open
    ? due.filter(row => !isSettled(row.status) && (open === 'receber' ? !isPayable(row.tipo) : isPayable(row.tipo)))
    : [], [due, open])

  if (allowed === null) {
    return <div className="flex items-center justify-center min-h-screen bg-[#f8fafc] text-base font-medium">Validando permissões de acesso financeiro…</div>
  }

  if (!allowed) {
    return (
      <div className="fiscal-workspace flex items-center justify-center min-h-screen bg-[#f8fafc] p-4 text-base">
        <div className="fiscal-workspace bg-white p-8 rounded-sm border border-slate-200 max-w-md text-center space-y-4">
          <div className="text-red-500 flex justify-center"><LockKeyhole size={40} /></div>
          <strong className="block text-xl text-[#0f172a]">{error ? 'Falha ao validar ou consultar os dados' : 'Acesso Financeiro Bloqueado'}</strong>
          {error ? <p role="alert" className="text-red-700">{error}</p> : <p className="text-slate-500">Os valores de fluxo de caixa e previsão são exclusivos para os setores administrativo, fiscal e diretores de nível mestre.</p>}
          <a className="block bg-[#2563eb] hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg transition-all" href="/erp-industrial">Voltar ao ERP</a>
        </div>
      </div>
    )
  }

  return (
    <main className={`erp-dense fiscal-workspace ${hostedBySynqra ? 'min-h-0 bg-transparent p-2' : 'min-h-screen bg-[#f8fafc] p-6'} font-sans text-[#0f172a]`}>
      {!hostedBySynqra && <header className="flex justify-between items-center border-b border-[#C9E1E8] pb-4 mb-6">
        <div>
          <span className="text-[#2563eb] text-sm font-bold uppercase tracking-wider">FISCAL • PREVISÃO DE CAIXA</span>
          <h1 className="text-3xl font-extrabold mt-1 text-[#0f172a]">Fluxo de Caixa: Receber x Pagar</h1>
          <p className="text-base text-slate-600 mt-1">Valores segregados por horizonte de vencimento real. Bloqueio automático de visualização para escopos não autorizados.</p>
        </div>
        <button 
          className="bg-white border border-[#C9E1E8] text-[#0f172a] hover:bg-slate-50 px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 text-base shadow-sm transition-all" 
          onClick={() => void loadCaixa()}
          disabled={busy}
        >
          <RefreshCw size={18} className={busy ? "animate-spin" : ""} /> {busy ? 'Sincronizando...' : 'Atualizar Caixa'}
        </button>
      </header>}
      {error && <div role="alert" className="mb-3 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">{error}</div>}

      {hostedBySynqra && <div className="mb-3 flex justify-end"><button type="button" className="erp-btn-primary" onClick={() => void loadCaixa()} disabled={busy}><RefreshCw size={15} className={busy ? 'animate-spin' : ''}/>{busy ? 'Sincronizando…' : 'Atualizar caixa'}</button></div>}

      <section className="space-y-6">
        {/* CARDS GRANDES DE ENTRADA E SAÍDA CONFORME DESIGN DO TABLET */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button 
            onClick={() => setOpen('receber')} 
            aria-pressed={open === 'receber'}
            className={`p-6 rounded-xl border text-left transition-all shadow-sm flex justify-between items-center ${open === 'receber' ? 'ring-2 ring-[#2D8DB8] border-[#2D8DB8] bg-[#2D8DB8] text-white' : 'border-slate-200 bg-white hover:border-[#2D8DB8]'}`}
          >
            <div className="space-y-1">
              <span className={`text-sm font-bold flex items-center gap-2 uppercase ${open === 'receber' ? 'text-white' : 'text-slate-500'}`}><ArrowDownToLine className={open === 'receber' ? 'text-white' : 'text-[#2D8DB8]'} size={18} /> Previsão de Recebimento</span>
              <strong className={`block text-3xl font-extrabold font-mono ${open === 'receber' ? 'text-white' : 'text-[#0f172a]'}`}>{money(receber)}</strong>
            </div>
            <span className={`text-sm font-bold ${open === 'receber' ? 'text-white' : 'text-[#2D8DB8]'}`}>DETALHAR →</span>
          </button>

          <button 
            onClick={() => setOpen('pagar')} 
            aria-pressed={open === 'pagar'}
            className={`p-6 rounded-xl border text-left transition-all shadow-sm flex justify-between items-center ${open === 'pagar' ? 'ring-2 ring-[#2D8DB8] border-[#2D8DB8] bg-[#2D8DB8] text-white' : 'border-slate-200 bg-white hover:border-[#2D8DB8]'}`}
          >
            <div className="space-y-1">
              <span className={`text-sm font-bold flex items-center gap-2 uppercase ${open === 'pagar' ? 'text-white' : 'text-slate-500'}`}><ArrowUpFromLine className={open === 'pagar' ? 'text-white' : 'text-[#2D8DB8]'} size={18} /> Compromissos a Pagar</span>
              <strong className={`block text-3xl font-extrabold font-mono ${open === 'pagar' ? 'text-white' : 'text-[#0f172a]'}`}>{money(pagar)}</strong>
            </div>
            <span className={`text-sm font-bold ${open === 'pagar' ? 'text-white' : 'text-[#2D8DB8]'}`}>DETALHAR →</span>
          </button>
        </div>

        {/* SELETOR DE HORIZONTE DE DIAS EM GRID SIMÉTRICA */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-2">
            <span className="text-base font-bold text-slate-700">Horizonte de Tempo Selecionado: <strong className="text-[#2563eb]">{days === 0 ? 'Hoje' : `Próximos ${days} dias`}</strong></span>
            <div className="text-sm text-slate-400 font-medium flex gap-4"><span>Início: Hoje</span><span>Limite: {end}</span></div>
          </div>
          
          <div className="space-y-4">
            <input 
              type="range" 
              min={0} 
              max={6} 
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              value={horizons.indexOf(days)} 
              onChange={e => setDays(horizons[Number(e.target.value)])}
            />
            <div className="grid grid-cols-7 gap-2">
              {horizons.map(d => (
                <button 
                  key={d} 
                  onClick={() => setDays(d)} 
                  className={`p-2.5 text-base font-bold rounded-lg border transition-all ${days === d ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                >
                  {d === 0 ? 'Hoje' : `+${d}d`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SALDO PROJETADO LÍQUIDO */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
          <span className="text-base font-semibold text-slate-500 uppercase tracking-wider">Saldo Líquido Projetado no Período</span>
          <strong className={`text-3xl font-black font-mono px-4 py-1.5 rounded-lg ${receber - pagar >= 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {money(receber - pagar)}
          </strong>
        </div>

        {/* DETALHAMENTO REAL DOS TÍTULOS */}
        {open && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="flex items-center gap-2 text-xl font-bold uppercase tracking-wide text-[#0f172a]">
                {open === 'receber' ? <ArrowDownToLine className="text-emerald-500" /> : <ArrowUpFromLine className="text-red-500" />}
                Títulos Vinculados ({open === 'receber' ? 'A Receber' : 'A Pagar'})
              </h3>
              <button className="rounded-lg border bg-slate-50 px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100" onClick={() => setOpen(null)}>Ocultar Detalhes</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-base">
                <thead><tr className="border-b bg-slate-50 font-semibold text-slate-700"><th className="p-3">Descrição</th><th className="p-3">Documento</th><th className="p-3">Vencimento</th><th className="p-3 text-right">Valor</th></tr></thead>
                <tbody>
                {detalhes.map(row => (
                    <tr key={row.id} className="border-b border-slate-100">
                      <td className="p-3 font-medium">{row.descricao}</td>
                      <td className="p-3 text-slate-600">{row.documento || 'Sem documento'}</td>
                      <td className="p-3">{row.vencimento ? new Date(row.vencimento + 'T00:00:00').toLocaleDateString('pt-BR') : '—'}</td>
                      <td className="p-3 text-right font-semibold">{money(Number(row.valor || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!detalhes.length && (
              <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-base text-slate-500">Nenhum título localizado para o horizonte de dias selecionado.</p>
            )}
          </div>
        )}
      </section>
    </main>
  )
}
