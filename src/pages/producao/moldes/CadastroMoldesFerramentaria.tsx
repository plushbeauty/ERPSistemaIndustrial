/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-05
 * @REVISAO: REV-CADASTRO-MOLDES-RECUPERACAO-20261205-01
 * @FINALIDADE: Restaurar implementação React válida do cadastro de moldes e ferramentaria, preservando operações reais e autorização.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 * @ORIGEM_RECUPERACAO: versão íntegra recuperada da branch fix/mes-pcp-routes-build-20261202; validação de build e integração ainda pendentes.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type MoldeRow = {
  id: string
  codigo: string
  nome: string
  familia_categoria: string | null
  localizacao_setor: string | null
  material_aco: string | null
  peso_kg: number | null
  cavidades_ativas: number
  cavidades_totais: number
  vida_util_ciclos: number
  ciclos_realizados: number
  horas_produtivas_totais: number
  proxima_manutencao_data: string | null
  ultima_intervencao_data: string | null
  status_manutencao: string
  ativo: boolean
}

export default function CadastroMoldesFerramentaria() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [canCreate, setCanCreate] = useState<boolean>(false)
  const [canUpdate, setCanUpdate] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroFamilia, setFiltroFamilia] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('ATIVO')
  const [filtroLocalizacao, setFiltroLocalizacao] = useState<string>('')

  // Dados reais
  const [moldes, setMoldes] = useState<MoldeRow[]>([])
  const [selectedMolde, setSelectedMolde] = useState<MoldeRow | null>(null)

  // Formulário Detalhes Cadastrais & Atributos Técnicos
  const [codigo, setCodigo] = useState<string>('')
  const [nome, setNome] = useState<string>('')
  const [materialAco, setMaterialAco] = useState<string>('')
  const [pesoKg, setPesoKg] = useState<string>('')
  const [familiaCategoria, setFamiliaCategoria] = useState<string>('')
  const [cavidadesAtivas, setCavidadesAtivas] = useState<string>('')
  const [cavidadesTotais, setCavidadesTotais] = useState<string>('')
  const [localizacaoSetor, setLocalizacaoSetor] = useState<string>('')
  const [vidaUtilCiclos, setVidaUtilCiclos] = useState<string>('')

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

        const [permView, permCreate, permUpdate] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'read' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'create' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'update' }),
        ])
        if (permView.error) throw permView.error
        if (permCreate.error) throw permCreate.error
        if (permUpdate.error) throw permUpdate.error
        if (permView.data !== true) throw new Error('Perfil sem permissão production.read para visualizar Moldes e Ferramentaria.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanCreate(permCreate.data === true)
          setCanUpdate(permUpdate.data === true)
          setCanEdit(permCreate.data === true || permUpdate.data === true)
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

  const carregarMoldes = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_moldes')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo', { ascending: true })

      if (filtroStatus === 'ATIVO') query = query.eq('ativo', true)
      if (filtroStatus === 'INATIVO') query = query.eq('ativo', false)
      if (filtroFamilia) query = query.eq('familia_categoria', filtroFamilia)
      if (filtroLocalizacao) query = query.eq('localizacao_setor', filtroLocalizacao)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo.ilike.%${termo}%,nome.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setMoldes((data as MoldeRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar moldes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarMoldes()
  }, [empresaId, filtroStatus, filtroFamilia, filtroLocalizacao])

  const selecionarMolde = (molde: MoldeRow) => {
    setSelectedMolde(molde)
    setCodigo(molde.codigo ?? '')
    setNome(molde.nome ?? '')
    setMaterialAco(molde.material_aco ?? '')
    setPesoKg(molde.peso_kg != null ? String(molde.peso_kg) : '')
    setFamiliaCategoria(molde.familia_categoria ?? '')
    setCavidadesAtivas(String(molde.cavidades_ativas ?? 0))
    setCavidadesTotais(String(molde.cavidades_totais ?? 0))
    setLocalizacaoSetor(molde.localizacao_setor ?? '')
    setVidaUtilCiclos(String(molde.vida_util_ciclos ?? 0))
  }

  const novoMolde = () => {
    setSelectedMolde(null)
    setCodigo('')
    setNome('')
    setMaterialAco('')
    setPesoKg('')
    setFamiliaCategoria('')
    setCavidadesAtivas('')
    setCavidadesTotais('')
    setLocalizacaoSetor('')
    setVidaUtilCiclos('')
  }

  const salvarMolde = async () => {
    if (!empresaId) return
    if (selectedMolde ? !canUpdate : !canCreate) {
      setError(selectedMolde ? 'Sem permissão production.update para alterar o molde.' : 'Sem permissão production.create para cadastrar o molde.')
      return
    }
    if (!codigo.trim() || !nome.trim()) {
      setError('Informe o Código e o Nome/Descrição do Molde.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo: codigo.trim(),
        nome: nome.trim(),
        material_aco: materialAco.trim() || null,
        peso_kg: pesoKg !== '' ? Number(pesoKg) : null,
        familia_categoria: familiaCategoria.trim() || null,
        cavidades_ativas: Number(cavidadesAtivas) || 0,
        cavidades_totais: Number(cavidadesTotais) || 0,
        localizacao_setor: localizacaoSetor.trim() || null,
        vida_util_ciclos: Number(vidaUtilCiclos) || 0,
      }

      if (selectedMolde?.id) {
        const { error: updErr } = await supabase
          .from('erp_moldes')
          .update(payload)
          .eq('id', selectedMolde.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_moldes')
          .insert({ ...payload, ativo: true })
        if (insErr) throw insErr
      }

      await carregarMoldes()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar molde.')
    } finally {
      setSaving(false)
    }
  }

  const exportarDadosCsv = () => {
    if (moldes.length === 0) return
    const header = ['Codigo', 'Nome', 'Familia', 'Cavidades_Ativas', 'Cavidades_Totais', 'Vida_Util_Ciclos', 'Ciclos_Realizados', 'Localizacao', 'Proxima_Manutencao', 'Status']
    const rows = moldes.map((m) => [
      m.codigo,
      `"${(m.nome ?? '').replace(/"/g, '""')}"`,
      `"${(m.familia_categoria ?? '').replace(/"/g, '""')}"`,
      m.cavidades_ativas ?? 0,
      m.cavidades_totais ?? 0,
      m.vida_util_ciclos ?? 0,
      m.ciclos_realizados ?? 0,
      `"${(m.localizacao_setor ?? '').replace(/"/g, '""')}"`,
      m.proxima_manutencao_data ?? '',
      m.ativo ? 'ATIVO' : 'INATIVO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'cadastro-moldes-ferramentaria.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const podeSalvar = selectedMolde ? canUpdate : canCreate
  const familiasDisponiveis = Array.from(new Set(moldes.map((m) => m.familia_categoria).filter(Boolean))) as string[]
  const localizacoesDisponiveis = Array.from(new Set(moldes.map((m) => m.localizacao_setor).filter(Boolean))) as string[]

  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error && <div role="alert" className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]">{error}</div>}

      <div className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-3 md:grid-cols-2 xl:grid-cols-6">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50] xl:col-span-2">
          Nome / Código do Molde
          <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)} onKeyDown={e => e.key === 'Enter' && void carregarMoldes()} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Família
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroFamilia} onChange={e => setFiltroFamilia(e.target.value)}>
            <option value="">Todas</option>
            {familiasDisponiveis.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Situação
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Localização
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroLocalizacao} onChange={e => setFiltroLocalizacao(e.target.value)}>
            <option value="">Todas</option>
            {localizacoesDisponiveis.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" className="min-h-[44px] rounded bg-[#2D8DB8] px-3 text-sm font-bold text-white" onClick={() => void carregarMoldes()}>Filtrar</button>
          <button type="button" className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm font-bold text-[#123B50]" onClick={exportarDadosCsv} disabled={moldes.length === 0}>Exportar</button>
          <button type="button" className="min-h-[44px] rounded bg-[#123B50] px-3 text-sm font-bold text-white disabled:opacity-50" onClick={novoMolde} disabled={!podeSalvar}>+ Novo Molde</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <section className="min-w-0 rounded border border-[#D3E3EA] bg-white p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#123B50]">Moldes e Ferramentaria</h2>
            <span className="text-xs text-[#2D8DB8]">{moldes.length} registro(s)</span>
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-[#123B50]" role="status">Carregando moldes do banco...</div>
          ) : moldes.length === 0 ? (
            <div className="rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-6 text-center text-sm text-[#123B50]">Nenhum molde encontrado para os filtros selecionados.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead className="bg-[#F4FBFD] text-[#123B50]">
                  <tr>
                    <th className="p-2">Código / Nome</th>
                    <th className="p-2">Cavidades</th>
                    <th className="p-2">Ciclos</th>
                    <th className="p-2">Localização</th>
                    <th className="p-2">Próxima manutenção</th>
                    <th className="p-2">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {moldes.map(molde => (
                    <tr key={molde.id} className={'border-t border-[#D3E3EA] ' + (selectedMolde?.id === molde.id ? 'bg-[#F4FBFD]' : 'hover:bg-[#F4FBFD]')}>
                      <td className="p-2">
                        <button type="button" className="min-h-[40px] text-left font-bold text-[#123B50] underline-offset-2 hover:underline" onClick={() => selecionarMolde(molde)}>
                          {molde.codigo} · {molde.nome}
                        </button>
                      </td>
                      <td className="p-2 text-[#123B50]">{molde.cavidades_ativas}/{molde.cavidades_totais}</td>
                      <td className="p-2 text-[#123B50]">{Number(molde.ciclos_realizados || 0).toLocaleString('pt-BR')} / {Number(molde.vida_util_ciclos || 0).toLocaleString('pt-BR')}</td>
                      <td className="p-2 text-[#123B50]">{molde.localizacao_setor || '—'}</td>
                      <td className="p-2 text-[#123B50]">{molde.proxima_manutencao_data || '—'}</td>
                      <td className="p-2"><span className="rounded border border-[#D3E3EA] px-2 py-1 text-[#123B50]">{molde.ativo ? 'Ativo' : 'Inativo'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-3 rounded border border-[#D3E3EA] bg-white p-4">
          <div>
            <h2 className="text-sm font-bold text-[#123B50]">{selectedMolde ? 'Editar Molde / Ferramenta' : 'Novo Molde / Ferramenta'}</h2>
            <p className="mt-1 text-xs text-[#2D8DB8]">Cadastro vinculado à empresa ativa e à tabela erp_moldes.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Código
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={codigo} onChange={e => setCodigo(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Nome / Descrição
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={nome} onChange={e => setNome(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Família / Categoria
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={familiaCategoria} onChange={e => setFamiliaCategoria(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Localização / Setor
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={localizacaoSetor} onChange={e => setLocalizacaoSetor(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Material do Aço
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={materialAco} onChange={e => setMaterialAco(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Peso (kg)
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="0.01" value={pesoKg} onChange={e => setPesoKg(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Cavidades ativas
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="1" value={cavidadesAtivas} onChange={e => setCavidadesAtivas(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Cavidades totais
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="1" value={cavidadesTotais} onChange={e => setCavidadesTotais(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50] sm:col-span-2">Vida útil (ciclos)
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="1" value={vidaUtilCiclos} onChange={e => setVidaUtilCiclos(e.target.value)} disabled={!canEdit} />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-[48px] rounded bg-[#123B50] px-4 text-sm font-bold text-white disabled:opacity-50" onClick={() => void salvarMolde()} disabled={!podeSalvar || saving}>{saving ? 'Salvando...' : 'Salvar Molde'}</button>
            <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50]" onClick={novoMolde}>Limpar</button>
          </div>
          {!canEdit && <p className="text-xs text-[#123B50]" role="status">Perfil sem permissão de gravação. Cadastro exige production.create e edição exige production.update.</p>}
        </section>
      </div>
    </section>
  )
}
