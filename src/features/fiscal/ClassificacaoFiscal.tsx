/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CLASSIFICACAO-FISCAL-TENANT-20261202-02
 * @STATUS_APROVACAO: CONSULTA E CADASTRO MULTIEMPRESA; EDIÇÃO E VÍNCULO AUTOMÁTICO À NF-e PERMANECEM FORA DO ESCOPO.
 */
import { ArrowLeft, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Rule = { id: string; nome_fiscal: string; ncm_codigo: string; aliquota: number; data_vigencia: string }

export default function ClassificacaoFiscal() {
  const [empresaId, setEmpresaId] = useState('')
  const [rows, setRows] = useState<Rule[]>([])
  const [nome, setNome] = useState('')
  const [ncm, setNcm] = useState('')
  const [aliquota, setAliquota] = useState('')
  const [vigencia, setVigencia] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async (tenant: string) => {
    const data = await fetchAllPages<Rule>((from, to) => supabase
      .from('erp_classificacao_fiscal')
      .select('id,nome_fiscal,ncm_codigo,aliquota,data_vigencia', { count: 'exact' })
      .eq('empresa_id', tenant)
      .order('data_vigencia', { ascending: false })
      .range(from, to))
    setRows(data)
  }

  useEffect(() => {
    let active = true
    const initialize = async () => {
      setLoading(true)
      setError('')
      try {
        const company = await supabase.rpc('erp_current_empresa_id')
        if (company.error) throw company.error
        if (!company.data) throw new Error('Empresa da sessão não identificada.')
        const tenant = String(company.data)
        if (!active) return
        setEmpresaId(tenant)
        await load(tenant)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Falha ao carregar classificações fiscais.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialize()
    return () => { active = false }
  }, [])

  const save = async () => {
    setError('')
    setMessage('')
    const rate = Number(aliquota.trim().replace(',', '.'))
    if (!empresaId) return setError('Empresa ativa não identificada.')
    if (!nome.trim()) return setError('Informe o nome da classificação.')
    if (!/^\d{8}$/.test(ncm.trim())) return setError('Informe o NCM com oito dígitos.')
    if (!aliquota.trim() || !Number.isFinite(rate) || rate < 0 || rate > 100) return setError('Informe a alíquota explicitamente entre 0 e 100; nenhum valor é presumido.')
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(vigencia) && Number.isFinite(Date.parse(`${vigencia}T00:00:00Z`)) && new Date(`${vigencia}T00:00:00Z`).toISOString().slice(0, 10) === vigencia
    if (!validDate) return setError('Informe uma data de vigência válida.')

    setBusy(true)
    try {
      const result = await supabase.from('erp_classificacao_fiscal').insert({
        empresa_id: empresaId, nome_fiscal: nome.trim(), ncm_codigo: ncm.trim(), aliquota: rate, data_vigencia: vigencia,
      })
      if (result.error) throw result.error
      setNome(''); setNcm(''); setAliquota(''); setVigencia('')
      setMessage('Classificação cadastrada para a empresa ativa.')
      await load(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao salvar a classificação fiscal.')
    } finally {
      setBusy(false)
    }
  }

  const input = 'h-[36px] rounded-md border border-[#d3e3ea] bg-white px-2 text-[12px] text-[#123b50]'
  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-[#f4fbfd] p-3 text-[#123b50]">
      <div className="mx-auto max-w-[1400px] space-y-3">
        <div className="flex items-center gap-2">
          <button type="button" className={`${input} inline-flex items-center gap-2`} onClick={() => window.history.back()}><ArrowLeft size={13} />Voltar</button>
          <h1 className="text-[13px] font-bold">Classificação Fiscal · NCM / Alíquotas</h1>
        </div>
        {error && <div role="alert" className="ips-alert">{error}</div>}
        {message && <div role="status" className="ips-notice">{message}</div>}
        <section className="rounded-lg border border-[#d3e3ea] bg-white p-3 shadow-sm">
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wide">Cadastro vinculado à empresa ativa</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_150px_150px_180px_auto]">
            <label className="grid gap-1 text-[11px] font-semibold">Classificação<input className={input} value={nome} onChange={(event) => setNome(event.target.value)} disabled={!empresaId || busy} /></label>
            <label className="grid gap-1 text-[11px] font-semibold">NCM<input className={input} inputMode="numeric" maxLength={8} value={ncm} onChange={(event) => setNcm(event.target.value.replace(/\D/g, '').slice(0, 8))} disabled={!empresaId || busy} /></label>
            <label className="grid gap-1 text-[11px] font-semibold">Alíquota base (%)<input className={input} type="number" min="0" max="100" step="0.0001" inputMode="decimal" value={aliquota} onChange={(event) => setAliquota(event.target.value)} disabled={!empresaId || busy} /></label>
            <label className="grid gap-1 text-[11px] font-semibold">Vigência início<input className={input} type="date" value={vigencia} onChange={(event) => setVigencia(event.target.value)} disabled={!empresaId || busy} /></label>
            <button type="button" disabled={busy || loading || !empresaId} onClick={() => void save()} className="inline-flex h-[36px] items-center justify-center gap-2 self-end rounded-md bg-[#2d8db8] px-3 text-[11px] font-bold text-white disabled:opacity-50"><Plus size={14} />Adicionar</button>
          </div>
        </section>
        <section className="max-h-[360px] overflow-auto rounded-lg border border-[#d3e3ea] bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-[11px]">
            <thead className="sticky top-0 bg-[#123b50] text-white"><tr className="h-9"><th className="p-2">Classificação</th><th className="p-2">NCM</th><th className="p-2 text-right">Alíquota</th><th className="p-2 text-center">Vigência</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="p-6 text-center">Consultando classificações da empresa…</td></tr>}
              {!loading && rows.map((row) => <tr key={row.id} className="h-9 border-b border-[#d3e3ea] even:bg-[#f4fbfd]"><td className="p-2">{row.nome_fiscal}</td><td className="p-2 font-mono">{row.ncm_codigo}</td><td className="p-2 text-right tabular-nums">{Number(row.aliquota).toFixed(2)}%</td><td className="p-2 text-center">{new Intl.DateTimeFormat('pt-BR').format(new Date(`${row.data_vigencia.slice(0, 10)}T00:00:00`))}</td></tr>)}
              {!loading && !rows.length && <tr><td colSpan={4} className="p-6 text-center text-[#5d7482]">Nenhuma classificação fiscal cadastrada nesta empresa.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}
