/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-CONCILIACAO-DETALHADA-JSX-20261204-02
 * @FINALIDADE: Conciliar movimentos bancários e lançamentos ERP com origem persistida e controles por empresa.
 * @STATUS_APROVACAO: CORREÇÃO JSX E PADRÃO VISUAL APLICADOS EM 2026-12-04; VALIDAÇÃO CI PENDENTE.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type ExtratoBancoRow = {
  id: string
  data_movimento: string
  historico_banco: string
  valor: number
  status_conciliacao: 'PENDENTE' | 'CONCILIADO' | 'DIVERGENTE'
  lancamento_erp_id: string | null
}

type LancamentoErpRow = {
  id: string
  data_lancamento: string
  descricao_documento: string
  valor: number
  conciliado: boolean
}

export default function FinanceiroConciliacaoBancaria() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [contaBancariaId, setContaBancariaId] = useState<string>('')
  const [periodoExtrato, setPeriodoExtrato] = useState<string>('')
  const [statusFiltro, setStatusFiltro] = useState<string>('TODOS')

  // Catálogos e listas reais
  const [contasBancarias, setContasBancarias] = useState<SelectOption[]>([])
  const [itensExtrato, setItensExtrato] = useState<ExtratoBancoRow[]>([])
  const [lancamentosErp, setLancamentosErp] = useState<LancamentoErpRow[]>([])

  // Seleção para vínculo/conciliação
  const [selectedExtratoIds, setSelectedExtratoIds] = useState<string[]>([])
  const [selectedErpId, setSelectedErpId] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const init = async () => {
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser()
        if (authErr) throw authErr
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: userRow, error: userErr } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()

        if (userErr) throw userErr
        if (!userRow?.empresa_id) throw new Error('Nenhuma empresa ativa vinculada ao usuário.')

        const [{ data: permView }, { data: permEdit }] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Conciliação Bancária.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao validar permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const loadContas = async () => {
      const { data } = await supabase
        .from('erp_contas_bancarias')
        .select('id, banco_nome, agencia, conta_numero')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('banco_nome')

      if (!alive) return
      setContasBancarias(
        (data ?? []).map((c) => ({
          id: c.id,
          label: `${c.banco_nome} • Ag ${c.agencia ?? '-'} / Cc ${c.conta_numero ?? '-'}`,
        }))
      )
    }
    void loadContas()
    return () => { alive = false }
  }, [empresaId])

  const carregarDadosConciliacao = async () => {
    if (!empresaId || !contaBancariaId) {
      setItensExtrato([])
      setLancamentosErp([])
      return
    }
    setLoading(true)
    setError('')
    try {
      let qExtrato = supabase
        .from('erp_conciliacao_extrato_itens')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('conta_bancaria_id', contaBancariaId)
        .order('data_movimento', { ascending: false })

      if (periodoExtrato) qExtrato = qExtrato.gte('data_movimento', periodoExtrato)
      if (statusFiltro !== 'TODOS') qExtrato = qExtrato.eq('status_conciliacao', statusFiltro)

      let qErp = supabase
        .from('erp_financeiro_movimentos')
        .select('id, data_movimento, descricao, valor, conciliado')
        .eq('empresa_id', empresaId)
        .eq('conta_bancaria_id', contaBancariaId)
        .order('data_movimento', { ascending: false })

      if (periodoExtrato) qErp = qErp.gte('data_movimento', periodoExtrato)

      const [{ data: extData, error: extErr }, { data: erpData, error: erpErr }] = await Promise.all([
        qExtrato,
        qErp,
      ])

      if (extErr) throw extErr
      if (erpErr) throw erpErr

      setItensExtrato((extData as ExtratoBancoRow[]) ?? [])
      setLancamentosErp(
        (erpData ?? []).map((m) => ({
          id: m.id,
          data_lancamento: m.data_movimento,
          descricao_documento: m.descricao,
          valor: Number(m.valor) || 0,
          conciliado: Boolean(m.conciliado),
        }))
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados da conciliação bancária.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarDadosConciliacao()
  }, [empresaId, contaBancariaId, periodoExtrato, statusFiltro])

  const toggleExtratoId = (id: string) => {
    setSelectedExtratoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const conciliarSelecionados = async () => {
    if (!empresaId || !canEdit || selectedExtratoIds.length === 0) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_fin_conciliar_itens', {
        p_extrato_ids: selectedExtratoIds,
        p_lancamento_erp_id: selectedErpId,
      })
      if (rpcErr) throw rpcErr
      setSelectedExtratoIds([])
      setSelectedErpId(null)
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao conciliar itens selecionados.')
    } finally {
      setSaving(false)
    }
  }

  const finalizarConciliacao = async () => {
    if (!empresaId || !canEdit || !contaBancariaId) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_fin_finalizar_conciliacao', {
        p_conta_bancaria_id: contaBancariaId,
        p_periodo_referencia: periodoExtrato || null,
      })
      if (rpcErr) throw rpcErr
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao finalizar período de conciliação.')
    } finally {
      setSaving(false)
    }
  }

  const handleImportarOfx = async (file: File | undefined) => {
    if (!file || !empresaId || !contaBancariaId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const conteudo = await file.text()
      const { error: rpcErr } = await supabase.rpc('erp_fin_importar_extrato_ofx', {
        p_conta_bancaria_id: contaBancariaId,
        p_nome_arquivo: file.name,
        p_conteudo_ofx: conteudo,
      })
      if (rpcErr) throw rpcErr
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo OFX/Extrato.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const saldoExtrato = itensExtrato.reduce((acc, i) => acc + (Number(i.valor) || 0), 0)
  const saldoSistema = lancamentosErp.reduce((acc, i) => acc + (Number(i.valor) || 0), 0)
  const pendentesCount = itensExtrato.filter((i) => i.status_conciliacao === 'PENDENTE').length
  const diferencaConciliar = saldoExtrato - saldoSistema

  return (
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading || saving}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Financeiro • Bancos e tesouraria</p>
          <h1 className="text-xl font-extrabold text-[#102b45]">Conciliação Bancária</h1>
          <p className="text-xs text-[#476273]">Importação OFX, vínculo com movimentos ERP e fechamento do período.</p>
        </div>
        <span className={canEdit ? "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800" : "rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600"}>
          {canEdit ? "Edição autorizada" : "Somente leitura"}
        </span>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{error}</div>}

      <section className="overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Parâmetros e importação</div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto] xl:items-end">
          <div><label htmlFor="conc-conta" className="mb-1 block text-[11px] font-semibold text-[#234657]">Conta bancária</label><select id="conc-conta" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={contaBancariaId} onChange={(e) => setContaBancariaId(e.target.value)} disabled={loading || saving}><option value="">Selecione a conta</option>{contasBancarias.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          <div><label htmlFor="conc-periodo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Data inicial do extrato</label><input id="conc-periodo" type="date" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={periodoExtrato} onChange={(e) => setPeriodoExtrato(e.target.value)} disabled={!contaBancariaId || saving} /></div>
          <div><label htmlFor="conc-status" className="mb-1 block text-[11px] font-semibold text-[#234657]">Status da conciliação</label><select id="conc-status" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={statusFiltro} onChange={(e) => setStatusFiltro(e.target.value)} disabled={!contaBancariaId || saving}><option value="TODOS">Todos</option><option value="PENDENTE">Pendentes</option><option value="CONCILIADO">Conciliados</option><option value="DIVERGENTE">Divergentes</option></select></div>
          <div><label htmlFor="conc-ofx" className="mb-1 block text-[11px] font-semibold text-[#234657]">Importar OFX / Extrato</label><input id="conc-ofx" type="file" accept=".ofx,.txt" className="block w-full rounded-md border border-[#b8cdd5] bg-white px-2 py-1 text-xs" onChange={(e) => void handleImportarOfx(e.target.files?.[0])} disabled={!canEdit || !contaBancariaId || saving} /></div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
          <button type="button" className="erp-btn-secondary h-8" onClick={() => void carregarDadosConciliacao()} disabled={!contaBancariaId || loading || saving}>Atualizar dados</button>
          <button type="button" className="erp-btn-primary h-8" onClick={() => void finalizarConciliacao()} disabled={!canEdit || !contaBancariaId || saving}>Finalizar conciliação</button>
        </div>
      </section>

      <section aria-label="Indicadores da conciliação" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-lg border border-[#d5e1e8] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold text-[#5b7480]">Saldo do extrato bancário</p><strong className="mt-1 block text-lg font-extrabold tabular-nums text-[#123b50]">{formatBRL(saldoExtrato)}</strong></article>
        <article className="rounded-lg border border-[#d5e1e8] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold text-[#5b7480]">Saldo do sistema ERP</p><strong className="mt-1 block text-lg font-extrabold tabular-nums text-[#123b50]">{formatBRL(saldoSistema)}</strong></article>
        <article className="rounded-lg border border-[#d5e1e8] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold text-[#5b7480]">Pendentes de conciliação</p><strong className="mt-1 block text-lg font-extrabold tabular-nums text-[#123b50]">{pendentesCount}</strong></article>
        <article className="rounded-lg border border-[#d5e1e8] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold text-[#5b7480]">Diferença a conciliar</p><strong className={diferencaConciliar === 0 ? "mt-1 block text-lg font-extrabold tabular-nums text-emerald-700" : "mt-1 block text-lg font-extrabold tabular-nums text-amber-700"}>{formatBRL(diferencaConciliar)}</strong></article>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Extrato bancário • OFX</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-xs">
              <thead className="bg-[#dcecf2] text-[#17445a]"><tr><th className="px-3 py-2 text-center">Vincular</th><th className="px-3 py-2 text-left">Data</th><th className="px-3 py-2 text-left">Histórico banco</th><th className="px-3 py-2 text-right">Valor</th><th className="px-3 py-2 text-left">Status</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Carregando extrato...</td></tr> : itensExtrato.length === 0 ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Nenhum item encontrado para os parâmetros.</td></tr> : itensExtrato.map((item) => <tr key={item.id} className="border-b border-[#edf2f5] text-[#234657]"><td className="px-3 py-2 text-center"><input type="checkbox" checked={selectedExtratoIds.includes(item.id)} onChange={() => toggleExtratoId(item.id)} disabled={!canEdit || saving || item.status_conciliacao === "CONCILIADO"} aria-label={"Selecionar movimento " + item.historico_banco} /></td><td className="px-3 py-2 whitespace-nowrap">{item.data_movimento}</td><td className="px-3 py-2">{item.historico_banco}</td><td className="px-3 py-2 text-right tabular-nums">{formatBRL(item.valor)}</td><td className="px-3 py-2">{item.status_conciliacao}</td></tr>)}
              </tbody>
            </table>
          </div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Lançamentos do sistema ERP</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-xs">
              <thead className="bg-[#dcecf2] text-[#17445a]"><tr><th className="px-3 py-2 text-left">Data</th><th className="px-3 py-2 text-left">Descrição / Documento</th><th className="px-3 py-2 text-right">Valor</th><th className="px-3 py-2 text-center">Vincular</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={4} className="px-3 py-8 text-center text-[#5b7480]">Carregando lançamentos ERP...</td></tr> : lancamentosErp.length === 0 ? <tr><td colSpan={4} className="px-3 py-8 text-center text-[#5b7480]">Nenhum lançamento correspondente encontrado.</td></tr> : lancamentosErp.map((lanc) => <tr key={lanc.id} className={selectedErpId === lanc.id ? "bg-[#eaf4f8] font-semibold text-[#123b50]" : "border-b border-[#edf2f5] text-[#234657]"}><td className="px-3 py-2 whitespace-nowrap">{lanc.data_lancamento}</td><td className="px-3 py-2">{lanc.descricao_documento}</td><td className="px-3 py-2 text-right tabular-nums">{formatBRL(lanc.valor)}</td><td className="px-3 py-2 text-center"><button type="button" className="erp-btn-secondary h-7" onClick={() => setSelectedErpId(lanc.id)} disabled={!canEdit || saving || lanc.conciliado}>{selectedErpId === lanc.id ? "Selecionado" : "Vincular"}</button></td></tr>)}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d5e1e8] bg-white px-3 py-2 text-[10px] text-[#5b7480]">
        <span>{selectedExtratoIds.length} item(ns) do extrato selecionado(s){selectedErpId ? " • Lançamento ERP selecionado" : ""}</span>
        <button type="button" className="erp-btn-primary h-8" onClick={() => void conciliarSelecionados()} disabled={!canEdit || selectedExtratoIds.length === 0 || saving || !contaBancariaId}>{saving ? "Processando..." : "Conciliar selecionados"}</button>
      </footer>
    </main>
  )
}

