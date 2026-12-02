/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CLASSIFICACAO-FISCAL-TENANT-PADRAO-VISUAL-20261202-01
 * @STATUS_APROVACAO: CONSULTA E GRAVAÇÃO EXPLICITAMENTE VINCULADAS À EMPRESA ATIVA.
 */
import { Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Rule = {
  id: string
  nome_fiscal: string
  ncm_codigo: string
  aliquota: number
  data_vigencia: string
}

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

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada. A consulta foi bloqueada.')
      const activeCompany = String(tenant.data)
      setEmpresaId(activeCompany)

      const result = await supabase.from('erp_classificacao_fiscal')
        .select('id,nome_fiscal,ncm_codigo,aliquota,data_vigencia')
        .eq('empresa_id', activeCompany)
        .order('data_vigencia', { ascending: false })
      if (result.error) throw result.error
      setRows((result.data ?? []) as Rule[])
    } catch (cause) {
      setEmpresaId('')
      setRows([])
      setError(cause instanceof Error ? cause.message : 'Falha ao consultar classificações fiscais.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const save = async () => {
    setError('')
    setMessage('')
    if (!empresaId) return setError('Empresa da sessão não identificada. A gravação foi bloqueada.')
    const rate = Number(aliquota.trim().replace(',', '.'))
    if (!nome.trim()) return setError('Informe o nome da classificação.')
    if (!/^\d{8}$/.test(ncm.trim())) return setError('Informe o NCM com oito dígitos.')
    if (!aliquota.trim() || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      return setError('Informe a alíquota explicitamente entre 0 e 100; nenhum valor é presumido.')
    }
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(vigencia)
      && Number.isFinite(Date.parse(`${vigencia}T00:00:00Z`))
      && new Date(`${vigencia}T00:00:00Z`).toISOString().slice(0, 10) === vigencia
    if (!validDate) return setError('Informe uma data de vigência válida.')

    setBusy(true)
    try {
      const result = await supabase.from('erp_classificacao_fiscal').insert({
        empresa_id: empresaId,
        nome_fiscal: nome.trim(),
        ncm_codigo: ncm.trim(),
        aliquota: rate,
        data_vigencia: vigencia,
      })
      if (result.error) throw result.error
      setNome('')
      setNcm('')
      setAliquota('')
      setVigencia('')
      setMessage('Classificação cadastrada para a empresa ativa.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao salvar a classificação fiscal.')
    } finally {
      setBusy(false)
    }
  }

  const inputClass = 'w-full'
  const dataPtBr = (value: string) => new Intl.DateTimeFormat('pt-BR').format(new Date(`${value.slice(0, 10)}T00:00:00`))

  return (
    <main className="fiscal-workspace min-h-full p-3">
      <section className="rounded-md border border-slate-200 bg-white p-3">
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <label className="grid min-w-[220px] flex-1 gap-1 text-xs font-medium text-slate-700">
            Classificação
            <input className={inputClass} value={nome} onChange={(event) => setNome(event.target.value)} disabled={!empresaId || busy} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">
            NCM
            <input className={inputClass} inputMode="numeric" maxLength={8} value={ncm} onChange={(event) => setNcm(event.target.value.replace(/\D/g, '').slice(0, 8))} disabled={!empresaId || busy} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">
            Alíquota base (%)
            <input className={inputClass} type="number" min="0" max="100" step="0.0001" inputMode="decimal" value={aliquota} onChange={(event) => setAliquota(event.target.value)} disabled={!empresaId || busy} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">
            Vigência início
            <input className={inputClass} type="date" value={vigencia} onChange={(event) => setVigencia(event.target.value)} disabled={!empresaId || busy} />
          </label>
          <button type="button" aria-label="Adicionar classificação" className="erp-btn-primary inline-flex items-center gap-2" disabled={!empresaId || busy} onClick={() => void save()}>
            <Plus size={15} /> {busy ? 'Salvando…' : 'Adicionar'}
          </button>
          <button type="button" className="erp-btn-secondary" disabled={loading || busy} onClick={() => void load()}>Atualizar</button>
        </div>

        {error && <div role="alert" className="mb-3 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">{error}</div>}
        {message && <div role="status" className="mb-3 border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</div>}

        <div className="scroll-fade-x max-h-[420px] overflow-auto rounded-md border border-slate-200">
          <table className="w-full min-w-[720px] text-left">
            <thead className="sticky top-0"><tr><th>Classificação</th><th>NCM</th><th className="text-right">Alíquota</th><th className="text-center">Vigência</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="p-6 text-center text-slate-600">Carregando classificações…</td></tr>}
              {!loading && rows.map((row) => <tr key={row.id}>
                <td>{row.nome_fiscal}</td>
                <td className="font-mono">{row.ncm_codigo}</td>
                <td className="text-right tabular-nums">{Number(row.aliquota).toFixed(2)}%</td>
                <td className="text-center">{dataPtBr(row.data_vigencia)}</td>
              </tr>)}
              {!loading && !rows.length && <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-600">Nenhuma classificação fiscal cadastrada para esta empresa.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
