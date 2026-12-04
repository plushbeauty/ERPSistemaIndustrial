/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-PLANO-CONTAS-JSX-20261204-03
 * @FINALIDADE: Manter plano de contas hierárquico e natureza contábil por empresa.
 * @STATUS_APROVACAO: CORREÇÃO JSX E PADRÃO VISUAL APLICADOS EM 2026-12-04; VALIDAÇÃO CI PENDENTE.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type PlanoContaRow = {
  id: string
  codigo_estruturado: string
  nome_conta: string
  natureza_tipo: 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'
  tipo_saldo: 'ANALITICA' | 'SINTETICA'
  nivel_hierarquico: number
  conta_superior_id: string | null
  centro_custo_padrao_id: string | null
  regras_observacoes: string | null
  ativa: boolean
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroPlanoContas() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroGrupoSuperior, setFiltroGrupoSuperior] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Listas reais
  const [contas, setContas] = useState<PlanoContaRow[]>([])
  const [centrosCusto, setCentrosCusto] = useState<SelectOption[]>([])
  const [selectedConta, setSelectedConta] = useState<PlanoContaRow | null>(null)

  // Formulário Detalhes da Conta Selecionada / Cadastro
  const [codigoEstruturado, setCodigoEstruturado] = useState<string>('')
  const [ativa, setAtiva] = useState<boolean>(true)
  const [nomeConta, setNomeConta] = useState<string>('')
  const [naturezaTipo, setNaturezaTipo] = useState<'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'>('RECEITA')
  const [contaSuperiorId, setContaSuperiorId] = useState<string>('')
  const [tipoSaldo, setTipoSaldo] = useState<'ANALITICA' | 'SINTETICA'>('ANALITICA')
  const [nivelHierarquico, setNivelHierarquico] = useState<number>(1)
  const [centroCustoPadraoId, setCentroCustoPadraoId] = useState<string>('')
  const [regrasObservacoes, setRegrasObservacoes] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Plano de Contas.')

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
    const loadCentros = async () => {
      const { data } = await supabase
        .from('erp_centros_custo')
        .select('id, codigo, descricao')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('codigo')

      if (!alive) return
      setCentrosCusto(
        (data ?? []).map((c) => ({
          id: c.id,
          label: c.codigo ? `${c.codigo} - ${c.descricao}` : c.descricao,
        }))
      )
    }
    void loadCentros()
    return () => { alive = false }
  }, [empresaId])

  const carregarContas = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_plano_contas')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo_estruturado', { ascending: true })

      if (filtroStatus === 'ATIVAS') query = query.eq('ativa', true)
      if (filtroStatus === 'INATIVAS') query = query.eq('ativa', false)
      if (filtroGrupoSuperior) query = query.eq('conta_superior_id', filtroGrupoSuperior)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo_estruturado.ilike.%${termo}%,nome_conta.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setContas((data as PlanoContaRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Plano de Contas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarContas()
  }, [empresaId, filtroStatus, filtroGrupoSuperior])

  const selecionarConta = (conta: PlanoContaRow) => {
    setSelectedConta(conta)
    setCodigoEstruturado(conta.codigo_estruturado)
    setAtiva(Boolean(conta.ativa))
    setNomeConta(conta.nome_conta)
    setNaturezaTipo(conta.natureza_tipo)
    setContaSuperiorId(conta.conta_superior_id ?? '')
    setTipoSaldo(conta.tipo_saldo)
    setNivelHierarquico(Number(conta.nivel_hierarquico) || 1)
    setCentroCustoPadraoId(conta.centro_custo_padrao_id ?? '')
    setRegrasObservacoes(conta.regras_observacoes ?? '')
  }

  const novaConta = () => {
    setSelectedConta(null)
    setCodigoEstruturado('')
    setAtiva(true)
    setNomeConta('')
    setNaturezaTipo('RECEITA')
    setContaSuperiorId('')
    setTipoSaldo('ANALITICA')
    setNivelHierarquico(1)
    setCentroCustoPadraoId('')
    setRegrasObservacoes('')
  }

  const salvarConta = async () => {
    if (!empresaId || !canEdit) return
    if (!codigoEstruturado.trim() || !nomeConta.trim()) {
      setError('Preencha o Código Estruturado e o Nome da Conta.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo_estruturado: codigoEstruturado.trim(),
        nome_conta: nomeConta.trim(),
        natureza_tipo: naturezaTipo,
        tipo_saldo: tipoSaldo,
        nivel_hierarquico: nivelHierarquico,
        conta_superior_id: contaSuperiorId || null,
        centro_custo_padrao_id: centroCustoPadraoId || null,
        regras_observacoes: regrasObservacoes.trim() || null,
        ativa,
      }

      if (selectedConta?.id) {
        const { error: updErr } = await supabase
          .from('erp_plano_contas')
          .update(payload)
          .eq('id', selectedConta.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_plano_contas')
          .insert(payload)
        if (insErr) throw insErr
      }

      await carregarContas()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar conta contábil/gerencial.')
    } finally {
      setSaving(false)
    }
  }

  const exportarCsv = () => {
    if (contas.length === 0) return
    const header = ['Codigo_Estruturado', 'Nome_Conta', 'Natureza', 'Tipo_Saldo', 'Nivel', 'Ativa']
    const rows = contas.map((c) => [
      c.codigo_estruturado,
      `"${(c.nome_conta ?? '').replace(/"/g, '""')}"`,
      c.natureza_tipo,
      c.tipo_saldo,
      c.nivel_hierarquico,
      c.ativa ? 'SIM' : 'NAO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'plano-de-contas.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const contasSinteticas = contas.filter((c) => c.tipo_saldo === 'SINTETICA')

  return (
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading || saving}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Financeiro • Controladoria</p>
          <h1 className="text-xl font-extrabold text-[#102b45]">Plano de Contas</h1>
          <p className="text-xs text-[#476273]">Estrutura hierárquica, natureza contábil e vínculo com centro de custo.</p>
        </div>
        <span className={canEdit ? "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800" : "rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600"}>
          {canEdit ? "Edição autorizada" : "Somente leitura"}
        </span>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{error}</div>}

      <section className="overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Pesquisa e comandos</div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_180px_auto] xl:items-end">
          <div><label htmlFor="pc-busca" className="mb-1 block text-[11px] font-semibold text-[#234657]">Código / Nome da conta</label><input id="pc-busca" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void carregarContas()} /></div>
          <div><label htmlFor="pc-grupo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Grupo superior</label><select id="pc-grupo" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={filtroGrupoSuperior} onChange={(e) => setFiltroGrupoSuperior(e.target.value)}><option value="">Todos os grupos</option>{contasSinteticas.map((g) => <option key={g.id} value={g.id}>{g.codigo_estruturado} — {g.nome_conta}</option>)}</select></div>
          <div><label htmlFor="pc-status" className="mb-1 block text-[11px] font-semibold text-[#234657]">Status</label><select id="pc-status" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}><option value="TODOS">Todos</option><option value="ATIVAS">Ativas</option><option value="INATIVAS">Inativas</option></select></div>
          <div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-secondary h-8" onClick={() => void carregarContas()} disabled={loading}>Atualizar</button><button type="button" className="erp-btn-secondary h-8" onClick={exportarCsv} disabled={contas.length === 0}>Exportar CSV</button><button type="button" className="erp-btn-primary h-8" onClick={novaConta} disabled={!canEdit}>Nova conta</button></div>
        </div>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Árvore hierárquica do plano de contas</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead className="bg-[#dcecf2] text-[#17445a]"><tr><th className="px-3 py-2 text-left">Nível / Código</th><th className="px-3 py-2 text-left">Nome da conta</th><th className="px-3 py-2 text-left">Natureza</th><th className="px-3 py-2 text-left">Tipo</th><th className="px-3 py-2 text-center">Ativa</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Carregando plano de contas...</td></tr> : contas.length === 0 ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Nenhuma conta encontrada para os filtros informados.</td></tr> : contas.map((c) => {
                  const isSelected = selectedConta?.id === c.id
                  const naturezaDC = c.natureza_tipo === "RECEITA" || c.natureza_tipo === "PASSIVO" ? "C" : "D"
                  return <tr key={c.id} className={isSelected ? "bg-[#eaf4f8] font-semibold text-[#123b50]" : "border-b border-[#edf2f5] text-[#234657] hover:bg-[#f4fafc]"}>
                    <td className="px-3 py-2"><button type="button" className="text-left font-semibold underline-offset-2 hover:underline" onClick={() => selecionarConta(c)}>{c.nivel_hierarquico} / {c.codigo_estruturado}</button></td>
                    <td className="px-3 py-2">{c.nome_conta}</td><td className="px-3 py-2">{naturezaDC} ({c.natureza_tipo})</td><td className="px-3 py-2">{c.tipo_saldo}</td><td className="px-3 py-2 text-center">{c.ativa ? "Sim" : "Não"}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#d5e1e8] bg-[#f5f9fb] px-3 py-2 text-[10px] text-[#5b7480]">{contas.length} conta(s) no resultado atual</div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">{selectedConta ? "Detalhes da conta selecionada" : "Cadastro de conta"}</div>
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
            <div><label htmlFor="pc-codigo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Código estruturado</label><input id="pc-codigo" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={codigoEstruturado} onChange={(e) => setCodigoEstruturado(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="pc-nome" className="mb-1 block text-[11px] font-semibold text-[#234657]">Nome da conta</label><input id="pc-nome" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={nomeConta} onChange={(e) => setNomeConta(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="pc-natureza" className="mb-1 block text-[11px] font-semibold text-[#234657]">Natureza</label><select id="pc-natureza" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={naturezaTipo} onChange={(e) => setNaturezaTipo(e.target.value as "RECEITA" | "DESPESA" | "ATIVO" | "PASSIVO")} disabled={!canEdit || saving}><option value="RECEITA">Receita</option><option value="DESPESA">Despesa</option><option value="ATIVO">Ativo</option><option value="PASSIVO">Passivo</option></select></div>
            <div><label htmlFor="pc-superior" className="mb-1 block text-[11px] font-semibold text-[#234657]">Conta superior / grupo</label><select id="pc-superior" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={contaSuperiorId} onChange={(e) => setContaSuperiorId(e.target.value)} disabled={!canEdit || saving}><option value="">Nenhuma (raiz)</option>{contasSinteticas.filter((g) => g.id !== selectedConta?.id).map((g) => <option key={g.id} value={g.id}>{g.codigo_estruturado} — {g.nome_conta}</option>)}</select></div>
            <div><label htmlFor="pc-tipo-saldo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Tipo de saldo</label><select id="pc-tipo-saldo" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={tipoSaldo} onChange={(e) => setTipoSaldo(e.target.value as "ANALITICA" | "SINTETICA")} disabled={!canEdit || saving}><option value="ANALITICA">Analítica</option><option value="SINTETICA">Sintética</option></select></div>
            <div><label htmlFor="pc-nivel" className="mb-1 block text-[11px] font-semibold text-[#234657]">Nível hierárquico</label><select id="pc-nivel" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={nivelHierarquico} onChange={(e) => setNivelHierarquico(Number(e.target.value))} disabled={!canEdit || saving}><option value={1}>Nível 1 (Grupo principal)</option><option value={2}>Nível 2 (Subgrupo)</option><option value={3}>Nível 3 (Conta sintética)</option><option value={4}>Nível 4 (Conta analítica)</option></select></div>
            <div className="sm:col-span-2"><label htmlFor="pc-centro-custo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Centro de custo vinculado (padrão)</label><select id="pc-centro-custo" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={centroCustoPadraoId} onChange={(e) => setCentroCustoPadraoId(e.target.value)} disabled={!canEdit || saving}><option value="">Nenhum</option>{centrosCusto.map((cc) => <option key={cc.id} value={cc.id}>{cc.label}</option>)}</select></div>
            <div className="sm:col-span-2"><label htmlFor="pc-regras" className="mb-1 block text-[11px] font-semibold text-[#234657]">Regras / Observações</label><textarea id="pc-regras" rows={3} className="w-full rounded-md border border-[#b8cdd5] p-2 text-xs" value={regrasObservacoes} onChange={(e) => setRegrasObservacoes(e.target.value)} disabled={!canEdit || saving} /></div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#234657]"><input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} disabled={!canEdit || saving} /> Conta ativa</label>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
            <button type="button" className="erp-btn-secondary h-8" onClick={novaConta} disabled={saving}>Limpar / Nova</button>
            <button type="button" className="erp-btn-primary h-8" onClick={() => void salvarConta()} disabled={!canEdit || saving}>{saving ? "Salvando..." : "Salvar conta"}</button>
          </div>
        </article>
      </section>
    </main>
  )
}

