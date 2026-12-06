/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-CENTROS-CUSTO-JSX-20261204-02
 * @FINALIDADE: Cadastrar e manter centros de custo da empresa, orçamento e critérios de rateio conforme contrato existente.
 * @STATUS_APROVACAO: CORREÇÃO JSX E PADRÃO VISUAL APLICADOS EM 2026-12-04; VALIDAÇÃO CI PENDENTE.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type CentroCustoRow = {
  id: string
  codigo: string
  descricao: string
  tipo_departamento: string | null
  responsavel_gestor: string | null
  custo_hora_operacao: number
  orcamento_mensal_previsto: number
  criterio_rateio: string | null
  observacoes: string | null
  ativo: boolean
}

export default function FinanceiroCentroCustos() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroDepartamento, setFiltroDepartamento] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Dados reais
  const [centros, setCentros] = useState<CentroCustoRow[]>([])
  const [selectedCentro, setSelectedCentro] = useState<CentroCustoRow | null>(null)

  // Formulário Cadastro / Detalhes do Centro de Custo
  const [codigo, setCodigo] = useState<string>('')
  const [ativo, setAtivo] = useState<boolean>(true)
  const [descricao, setDescricao] = useState<string>('')
  const [tipoDepartamento, setTipoDepartamento] = useState<string>('')
  const [responsavelGestor, setResponsavelGestor] = useState<string>('')
  const [custoHoraOperacao, setCustoHoraOperacao] = useState<string>('')
  const [orcamentoMensalPrevisto, setOrcamentoMensalPrevisto] = useState<string>('')
  const [criterioRateio, setCriterioRateio] = useState<string>('')
  const [observacoes, setObservacoes] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Centro de Custos.')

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

  const carregarCentros = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_centros_custo')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo', { ascending: true })

      if (filtroStatus === 'ATIVOS') query = query.eq('ativo', true)
      if (filtroStatus === 'INATIVOS') query = query.eq('ativo', false)
      if (filtroDepartamento) query = query.eq('tipo_departamento', filtroDepartamento)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo.ilike.%${termo}%,descricao.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setCentros((data as CentroCustoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Centros de Custo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarCentros()
  }, [empresaId, filtroStatus, filtroDepartamento])

  const selecionarCentro = (item: CentroCustoRow) => {
    setSelectedCentro(item)
    setCodigo(item.codigo)
    setAtivo(Boolean(item.ativo))
    setDescricao(item.descricao)
    setTipoDepartamento(item.tipo_departamento ?? '')
    setResponsavelGestor(item.responsavel_gestor ?? '')
    setCustoHoraOperacao(String(item.custo_hora_operacao ?? ''))
    setOrcamentoMensalPrevisto(String(item.orcamento_mensal_previsto ?? ''))
    setCriterioRateio(item.criterio_rateio ?? '')
    setObservacoes(item.observacoes ?? '')
  }

  const novoCentro = () => {
    setSelectedCentro(null)
    setCodigo('')
    setAtivo(true)
    setDescricao('')
    setTipoDepartamento('')
    setResponsavelGestor('')
    setCustoHoraOperacao('')
    setOrcamentoMensalPrevisto('')
    setCriterioRateio('')
    setObservacoes('')
  }

  const salvarCentro = async () => {
    if (!empresaId || !canEdit) return
    if (!codigo.trim() || !descricao.trim()) {
      setError('Preencha o Código e a Descrição do Centro de Custo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo: codigo.trim(),
        descricao: descricao.trim(),
        tipo_departamento: tipoDepartamento || null,
        responsavel_gestor: responsavelGestor.trim() || null,
        custo_hora_operacao: Number(custoHoraOperacao) || 0,
        orcamento_mensal_previsto: Number(orcamentoMensalPrevisto) || 0,
        criterio_rateio: criterioRateio || null,
        observacoes: observacoes.trim() || null,
        ativo,
      }

      if (selectedCentro?.id) {
        const { error: updErr } = await supabase
          .from('erp_centros_custo')
          .update(payload)
          .eq('id', selectedCentro.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_centros_custo')
          .insert(payload)
        if (insErr) throw insErr
      }

      await carregarCentros()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar Centro de Custo.')
    } finally {
      setSaving(false)
    }
  }

  const exportarCsv = () => {
    if (centros.length === 0) return
    const header = ['Codigo', 'Descricao', 'Departamento_Setor', 'Custo_Hora_RS', 'Orcamento_Mensal_RS', 'Status']
    const rows = centros.map((c) => [
      c.codigo,
      `"${(c.descricao ?? '').replace(/"/g, '""')}"`,
      `"${(c.tipo_departamento ?? '').replace(/"/g, '""')}"`,
      Number(c.custo_hora_operacao || 0).toFixed(2),
      Number(c.orcamento_mensal_previsto || 0).toFixed(2),
      c.ativo ? 'ATIVO' : 'INATIVO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'centros-de-custo.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading || saving}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Financeiro • Controladoria</p>
          <h1 className="text-xl font-extrabold text-[#102b45]">Centros de Custo</h1>
          <p className="text-xs text-[#476273]">Estrutura, orçamento mensal, custo-hora e critérios de rateio da empresa.</p>
        </div>
        <span className={canEdit ? "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800" : "rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600"}>
          {canEdit ? "Edição autorizada" : "Somente leitura"}
        </span>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{error}</div>}

      <section className="overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Pesquisa e comandos</div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_180px_auto] xl:items-end">
          <div><label htmlFor="cc-filtro-busca" className="mb-1 block text-[11px] font-semibold text-[#234657]">Código / Nome do centro</label><input id="cc-filtro-busca" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void carregarCentros()} /></div>
          <div><label htmlFor="cc-filtro-depto" className="mb-1 block text-[11px] font-semibold text-[#234657]">Departamento / Setor</label><select id="cc-filtro-depto" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={filtroDepartamento} onChange={(e) => setFiltroDepartamento(e.target.value)}><option value="">Todos</option><option value="PRODUCAO">Produção / Industrial</option><option value="MANUTENCAO">Manutenção / Ferramentaria</option><option value="QUALIDADE">Qualidade / Engenharia</option><option value="LOGISTICA">Logística / Almoxarifado</option><option value="ADMINISTRATIVO">Administrativo / Comercial</option></select></div>
          <div><label htmlFor="cc-filtro-status" className="mb-1 block text-[11px] font-semibold text-[#234657]">Status</label><select id="cc-filtro-status" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}><option value="TODOS">Todos</option><option value="ATIVOS">Ativos</option><option value="INATIVOS">Inativos</option></select></div>
          <div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-secondary h-8" onClick={() => void carregarCentros()} disabled={loading}>Atualizar</button><button type="button" className="erp-btn-secondary h-8" onClick={exportarCsv} disabled={centros.length === 0}>Exportar CSV</button><button type="button" className="erp-btn-primary h-8" onClick={novoCentro} disabled={!canEdit}>Novo centro</button></div>
        </div>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Estrutura e listagem de centros de custo</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead className="bg-[#dcecf2] text-[#17445a]"><tr><th className="px-3 py-2 text-left">Código</th><th className="px-3 py-2 text-left">Descrição</th><th className="px-3 py-2 text-left">Departamento</th><th className="px-3 py-2 text-right">Custo hora</th><th className="px-3 py-2 text-center">Status</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Carregando centros de custo...</td></tr> : centros.length === 0 ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Nenhum centro de custo encontrado.</td></tr> : centros.map((cc) => {
                  const isSelected = selectedCentro?.id === cc.id
                  return <tr key={cc.id} className={isSelected ? "bg-[#eaf4f8] font-semibold text-[#123b50]" : "border-b border-[#edf2f5] text-[#234657] hover:bg-[#f4fafc]"}>
                    <td className="px-3 py-2"><button type="button" className="font-semibold underline-offset-2 hover:underline" onClick={() => selecionarCentro(cc)}>{cc.codigo}</button></td><td className="px-3 py-2">{cc.descricao}</td><td className="px-3 py-2">{cc.tipo_departamento ?? "—"}</td><td className="px-3 py-2 text-right tabular-nums">{formatBRL(cc.custo_hora_operacao)}</td><td className="px-3 py-2 text-center">{cc.ativo ? "Ativo" : "Inativo"}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#d5e1e8] bg-[#f5f9fb] px-3 py-2 text-[10px] text-[#5b7480]">{centros.length} centro(s) no resultado atual</div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">{selectedCentro ? "Detalhes do centro selecionado" : "Cadastro de centro de custo"}</div>
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
            <div><label htmlFor="cc-form-codigo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Código</label><input id="cc-form-codigo" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={codigo} onChange={(e) => setCodigo(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="cc-form-desc" className="mb-1 block text-[11px] font-semibold text-[#234657]">Descrição</label><input id="cc-form-desc" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={descricao} onChange={(e) => setDescricao(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="cc-form-depto" className="mb-1 block text-[11px] font-semibold text-[#234657]">Departamento / Setor</label><select id="cc-form-depto" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={tipoDepartamento} onChange={(e) => setTipoDepartamento(e.target.value)} disabled={!canEdit || saving}><option value="">Selecione</option><option value="PRODUCAO">Produção / Industrial</option><option value="MANUTENCAO">Manutenção / Ferramentaria</option><option value="QUALIDADE">Qualidade / Engenharia</option><option value="LOGISTICA">Logística / Almoxarifado</option><option value="ADMINISTRATIVO">Administrativo / Comercial</option></select></div>
            <div><label htmlFor="cc-form-gestor" className="mb-1 block text-[11px] font-semibold text-[#234657]">Responsável / Gestor</label><input id="cc-form-gestor" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={responsavelGestor} onChange={(e) => setResponsavelGestor(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="cc-form-custo-hora" className="mb-1 block text-[11px] font-semibold text-[#234657]">Custo hora operação (R$)</label><input id="cc-form-custo-hora" type="number" min="0" step="0.01" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={custoHoraOperacao} onChange={(e) => setCustoHoraOperacao(e.target.value)} disabled={!canEdit || saving} /></div>
            <div><label htmlFor="cc-form-orcamento" className="mb-1 block text-[11px] font-semibold text-[#234657]">Orçamento mensal (R$)</label><input id="cc-form-orcamento" type="number" min="0" step="0.01" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={orcamentoMensalPrevisto} onChange={(e) => setOrcamentoMensalPrevisto(e.target.value)} disabled={!canEdit || saving} /></div>
            <div className="sm:col-span-2"><label htmlFor="cc-form-rateio" className="mb-1 block text-[11px] font-semibold text-[#234657]">Critério de rateio / absorção</label><select id="cc-form-rateio" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={criterioRateio} onChange={(e) => setCriterioRateio(e.target.value)} disabled={!canEdit || saving}><option value="">Selecione</option><option value="DIRETO">Direto (sem rateio)</option><option value="HORAS_MAQUINA">Horas máquina trabalhadas</option><option value="MOD">Horas mão de obra direta (MOD)</option><option value="VOLUME">Volume / peças produzidas</option><option value="FATURAMENTO">Proporcional ao faturamento</option></select></div>
            <div className="sm:col-span-2"><label htmlFor="cc-form-obs" className="mb-1 block text-[11px] font-semibold text-[#234657]">Observações</label><textarea id="cc-form-obs" rows={3} className="w-full rounded-md border border-[#b8cdd5] p-2 text-xs" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} disabled={!canEdit || saving} /></div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#234657]"><input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} disabled={!canEdit || saving} /> Centro ativo</label>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
            <button type="button" className="erp-btn-secondary h-8" onClick={novoCentro} disabled={saving}>Limpar / Novo</button>
            <button type="button" className="erp-btn-primary h-8" onClick={() => void salvarCentro()} disabled={!canEdit || saving}>{saving ? "Salvando..." : "Salvar centro"}</button>
          </div>
        </article>
      </section>
    </main>
  )
}

