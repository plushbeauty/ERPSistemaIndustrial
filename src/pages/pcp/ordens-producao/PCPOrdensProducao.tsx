import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type OrdemProducaoRow = {
  id: string
  numero_op: string
  produto_id: string | null
  quantidade: number
  produto_codigo?: string
  produto_descricao?: string
  quantidade_planejada: number
  quantidade_produzida: number
  maquina_id: string | null
  maquina_nome?: string
  molde_id: string | null
  molde_nome?: string
  data_inicio_prevista: string | null
  data_fim_prevista: string | null
  prazo_entrega: string | null
  prioridade_lote: string | null
  status: string
  observacoes: string | null
}

type ProdutoOption = SelectOption & { codigo: string; nome: string }

type SelectOption = {
  id: string
  label: string
}

export default function PCPOrdensProducao() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [canCreate, setCanCreate] = useState<boolean>(false)
  const [canUpdate, setCanUpdate] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroMaquina, setFiltroMaquina] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('')
  const [filtroPrazo, setFiltroPrazo] = useState<string>('')

  // Listas reais
  const [ordens, setOrdens] = useState<OrdemProducaoRow[]>([])
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [moldes, setMoldes] = useState<SelectOption[]>([])
  const [produtos, setProdutos] = useState<ProdutoOption[]>([])

  // Seleção / Formulário Detalhes da OP
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null)
  const [formProdutoId, setFormProdutoId] = useState<string>('')
  const [formQtdPlanejada, setFormQtdPlanejada] = useState<string>('')
  const [formPrioridadeLote, setFormPrioridadeLote] = useState<string>('')
  const [formMaquinaId, setFormMaquinaId] = useState<string>('')
  const [formMoldeId, setFormMoldeId] = useState<string>('')
  const [formObservacoes, setFormObservacoes] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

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
        if (permView.data !== true) throw new Error('Perfil sem permissão production.read para visualizar Ordens de Produção.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanCreate(permCreate.data === true)
          setCanUpdate(permUpdate.data === true)
          setCanEdit(permCreate.data === true || permUpdate.data === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao inicializar módulo PCP.')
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
    const loadCatalogos = async () => {
      const [maqResult, moldeResult, produtoResult] = await Promise.all([
        supabase.from('erp_maquinas').select('id,codigo,nome').eq('empresa_id', empresaId).eq('ativo', true).order('nome'),
        supabase.from('erp_moldes').select('id,codigo,nome').eq('empresa_id', empresaId).eq('ativo', true).order('nome'),
        supabase.from('erp_produtos').select('id,codigo,nome').eq('empresa_id', empresaId).eq('ativo', true).order('codigo'),
      ])
      if (!alive) return
      if (maqResult.error || moldeResult.error || produtoResult.error) {
        setError(maqResult.error?.message ?? moldeResult.error?.message ?? produtoResult.error?.message ?? 'Falha ao carregar catálogos.')
        return
      }
      setMaquinas((maqResult.data ?? []).map(item => ({ id: item.id, label: item.codigo ? item.codigo + ' - ' + item.nome : item.nome })))
      setMoldes((moldeResult.data ?? []).map(item => ({ id: item.id, label: item.codigo ? item.codigo + ' - ' + item.nome : item.nome })))
      setProdutos((produtoResult.data ?? []).map(item => ({
        id: item.id,
        codigo: item.codigo,
        nome: item.nome,
        label: item.codigo + ' - ' + item.nome,
      })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarOrdens = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_ordens_producao')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })

      if (filtroMaquina) query = query.eq('maquina_id', filtroMaquina)
      if (filtroStatus) query = query.eq('status', filtroStatus)
      if (filtroPrazo) query = query.lte('prazo_entrega', filtroPrazo)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      const produtoPorId = new Map(produtos.map(item => [item.id, item]))
      const maquinaPorId = new Map(maquinas.map(item => [item.id, item.label]))
      const moldePorId = new Map(moldes.map(item => [item.id, item.label]))
      const enriched = ((data ?? []) as OrdemProducaoRow[]).map(op => {
        const produto = op.produto_id ? produtoPorId.get(op.produto_id) : undefined
        return {
          ...op,
          produto_codigo: produto?.codigo,
          produto_descricao: produto?.nome,
          maquina_nome: op.maquina_id ? maquinaPorId.get(op.maquina_id) : undefined,
          molde_nome: op.molde_id ? moldePorId.get(op.molde_id) : undefined,
        }
      })
      const termo = filtroBusca.trim().toLocaleLowerCase('pt-BR')
      setOrdens(termo
        ? enriched.filter(op => [op.numero_op, op.produto_codigo, op.produto_descricao].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR').includes(termo))
        : enriched)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Ordens de Produção.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarOrdens()
  }, [empresaId, filtroMaquina, filtroStatus, filtroPrazo, filtroBusca, produtos, maquinas, moldes])

  const selecionarOP = (op: OrdemProducaoRow) => {
    setSelectedOpId(op.id)
    setFormProdutoId(op.produto_id ?? '')
    setFormQtdPlanejada(String(op.quantidade_planejada ?? ''))
    setFormPrioridadeLote(op.prioridade_lote ?? '')
    setFormMaquinaId(op.maquina_id ?? '')
    setFormMoldeId(op.molde_id ?? '')
    setFormObservacoes(op.observacoes ?? '')
  }

  const limparFormularioNovaOP = () => {
    setSelectedOpId(null)
    setFormProdutoId('')
    setFormQtdPlanejada('')
    setFormPrioridadeLote('')
    setFormMaquinaId('')
    setFormMoldeId('')
    setFormObservacoes('')
  }

  const salvarOP = async () => {
    if (!empresaId) return
    if (selectedOpId ? !canUpdate : !canCreate) {
      setError(selectedOpId ? 'Sem permissão production.update para alterar a OP.' : 'Sem permissão production.create para criar a OP.')
      return
    }
    const quantidade = Number(formQtdPlanejada)
    if (!formProdutoId || !Number.isFinite(quantidade) || quantidade <= 0) {
      setError('Selecione um produto ativo e informe uma quantidade planejada maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const complemento = {
        prioridade_lote: formPrioridadeLote.trim() || null,
        maquina_id: formMaquinaId || null,
        molde_id: formMoldeId || null,
        observacoes: formObservacoes.trim() || null,
      }

      if (selectedOpId) {
        const { error: updErr } = await supabase
          .from('erp_ordens_producao')
          .update({
            ...complemento,
            produto_id: formProdutoId,
            quantidade,
            quantidade_planejada: quantidade,
          })
          .eq('id', selectedOpId)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { data: createdRows, error: createErr } = await supabase.rpc('erp_criar_ordem_producao_v2', {
          p_produto_id: formProdutoId,
          p_quantidade: quantidade,
          p_pedido_venda_id: null,
          p_maquina_id: formMaquinaId || null,
          p_velocidade_nominal_hora: null,
          p_operacao_dupla: false,
        })
        if (createErr) throw createErr
        const created = Array.isArray(createdRows) ? createdRows[0] : createdRows
        if (!created?.id) throw new Error('A RPC não retornou o identificador UUID da nova OP.')
        const { error: complementError } = await supabase
          .from('erp_ordens_producao')
          .update(complemento)
          .eq('id', created.id)
          .eq('empresa_id', empresaId)
        if (complementError) throw new Error('OP criada, mas os campos complementares não foram salvos: ' + complementError.message)
      }

      limparFormularioNovaOP()
      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a Ordem de Produção.')
    } finally {
      setSaving(false)
    }
  }

  const liberarOP = async () => {
    if (!empresaId || !selectedOpId || !canUpdate) return
    setSaving(true)
    setError('')
    try {
      const { error: libErr } = await supabase
        .from('erp_ordens_producao')
        .update({ status: 'LIBERADA' })
        .eq('id', selectedOpId)
        .eq('empresa_id', empresaId)
      if (libErr) throw libErr
      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível liberar a Ordem de Produção.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error && <div role="alert" className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]">{error}</div>}

      <div className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-3 md:grid-cols-2 xl:grid-cols-5">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50] xl:col-span-2">Nº OP / Produto
          <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Máquina / Linha
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroMaquina} onChange={e => setFiltroMaquina(e.target.value)}>
            <option value="">Todas</option>
            {maquinas.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Status OP
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="pendente">Pendente</option>
            <option value="LIBERADA">Liberada</option>
            <option value="EM_PRODUCAO">Em Produção</option>
            <option value="CONCLUIDO">Concluída</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Prazo até
          <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="date" value={filtroPrazo} onChange={e => setFiltroPrazo(e.target.value)} />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr]">
        <section className="min-w-0 rounded border border-[#D3E3EA] bg-white p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#123B50]">Ordens de Produção</h2>
            <span className="text-xs text-[#2D8DB8]">{ordens.length} OP(s)</span>
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-[#123B50]" role="status">Carregando ordens reais...</div>
          ) : ordens.length === 0 ? (
            <div className="rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-6 text-center text-sm text-[#123B50]">Nenhuma OP encontrada para os filtros selecionados.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead className="bg-[#F4FBFD] text-[#123B50]"><tr>
                  <th className="p-2">Nº OP</th><th className="p-2">Produto</th><th className="p-2">Planejado / Real</th><th className="p-2">Máquina / Molde</th><th className="p-2">Prazo</th><th className="p-2">Status</th>
                </tr></thead>
                <tbody>
                  {ordens.map(op => (
                    <tr key={op.id} className={'border-t border-[#D3E3EA] ' + (selectedOpId === op.id ? 'bg-[#F4FBFD]' : 'hover:bg-[#F4FBFD]')}>
                      <td className="p-2"><button type="button" className="min-h-[40px] font-bold text-[#123B50] underline-offset-2 hover:underline" onClick={() => selecionarOP(op)}>{op.numero_op}</button></td>
                      <td className="p-2 text-[#123B50]">{op.produto_codigo ?? '—'} · {op.produto_descricao ?? 'Produto não identificado'}</td>
                      <td className="p-2 text-[#123B50]">{Number(op.quantidade_planejada || op.quantidade || 0).toLocaleString('pt-BR')} / {Number(op.quantidade_produzida || 0).toLocaleString('pt-BR')}</td>
                      <td className="p-2 text-[#123B50]">{op.maquina_nome ?? '—'} / {op.molde_nome ?? '—'}</td>
                      <td className="p-2 text-[#123B50]">{op.prazo_entrega ?? '—'}</td>
                      <td className="p-2"><span className="rounded border border-[#D3E3EA] px-2 py-1 text-[#123B50]">{op.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-3 rounded border border-[#D3E3EA] bg-white p-4">
          <div>
            <h2 className="text-sm font-bold text-[#123B50]">{selectedOpId ? 'Detalhes da OP' : 'Nova Ordem de Produção'}</h2>
            <p className="mt-1 text-xs text-[#2D8DB8]">Criação pela RPC transacional existente; chaves de produto, máquina e molde são UUID.</p>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Produto / SKU
            <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={formProdutoId} onChange={e => setFormProdutoId(e.target.value)} disabled={!canEdit}>
              <option value="">Selecione um produto</option>
              {produtos.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Quantidade planejada
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="1" step="1" value={formQtdPlanejada} onChange={e => setFormQtdPlanejada(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Prioridade / Lote
              <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={formPrioridadeLote} onChange={e => setFormPrioridadeLote(e.target.value)} disabled={!canEdit} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Máquina alocada
              <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={formMaquinaId} onChange={e => setFormMaquinaId(e.target.value)} disabled={!canEdit}>
                <option value="">Sem máquina definida</option>
                {maquinas.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Molde / Ferramenta
              <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={formMoldeId} onChange={e => setFormMoldeId(e.target.value)} disabled={!canEdit}>
                <option value="">Sem molde definido</option>
                {moldes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Observações PCP
            <textarea className="min-h-[80px] rounded border border-[#D3E3EA] p-3 text-sm" rows={3} value={formObservacoes} onChange={e => setFormObservacoes(e.target.value)} disabled={!canEdit} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-[48px] rounded bg-[#123B50] px-4 text-sm font-bold text-white disabled:opacity-50" onClick={() => void salvarOP()} disabled={(selectedOpId ? !canUpdate : !canCreate) || saving}>{saving ? 'Salvando...' : selectedOpId ? 'Salvar alterações' : 'Criar OP'}</button>
            <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50]" onClick={limparFormularioNovaOP}>Nova / Limpar</button>
            <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50] disabled:opacity-50" onClick={() => void liberarOP()} disabled={!selectedOpId || !canUpdate || saving}>Liberar OP</button>
            <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50] disabled:opacity-50" onClick={() => window.print()} disabled={!selectedOpId}>Imprimir Ficha OP</button>
          </div>
          {!canEdit && <p className="text-xs text-[#123B50]" role="status">Perfil sem permissão de gravação. Criação exige production.create e alteração/liberação exige production.update.</p>}
          <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-xs text-[#123B50]">A reserva de materiais não é simulada nesta tela. Consulte a ficha técnica/BOM vinculada ao produto para dados de componentes e disponibilidade.</div>
        </section>
      </div>
    </section>
  )
}
