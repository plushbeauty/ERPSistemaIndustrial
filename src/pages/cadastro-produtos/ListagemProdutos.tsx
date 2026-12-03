/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CATALOGO-PRODUTOS-ENDERECAMENTO-20261202-01 — catálogo com paginação integral,
 * cadastro/edição transacional, localização padrão e saldo somente leitura.
 * @STATUS_APROVACAO: ALTERAÇÃO AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-02.
 */
import { useMemo, useState, type FormEvent } from 'react'
import { Boxes, CheckCircle2, Edit3, FileText, HelpCircle, Plus, Printer, RefreshCw, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useProdutosWorkspaceData, type ProdutoCatalogo } from './useProdutosWorkspaceData'

type Draft = {
  id?: string
  codigo: string
  nome: string
  categoria: string
  unidade: string
  localizacao_padrao_id: string
  ponto_reposicao: string
  estoque_maximo: string
  ativo: boolean
}

const emptyDraft = (): Draft => ({
  codigo: '',
  nome: '',
  categoria: '',
  unidade: 'UN',
  localizacao_padrao_id: '',
  ponto_reposicao: '0',
  estoque_maximo: '0',
  ativo: true,
})

const input = 'h-8 w-full min-w-0 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
const label = 'grid min-w-0 gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-500'
const button = 'inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50'
const quantity = (value: number | null | undefined) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 }).format(Number(value || 0))

export default function ListagemProdutos({ onOpenFicha }: { onOpenFicha: (id?: string) => void }) {
  const { companyId, products, locations, units, loading, error, refresh } = useProdutosWorkspaceData()
  const [q, setQ] = useState('')
  const [categoria, setCategoria] = useState('')
  const [unidade, setUnidade] = useState('')
  const [cliente, setCliente] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft())
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [message, setMessage] = useState('')

  const locationById = useMemo(() => new Map(locations.map((location) => [location.id, location] as const)), [locations])
  const categorias = useMemo(
    () => [...new Set(products.map((product) => product.categoria).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [products],
  )
  const unidades = useMemo(
    () => [...new Set(products.map((product) => product.unidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [products],
  )
  const clientes = useMemo(
    () => [...new Set(products.map((product) => product.cliente).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [products],
  )
  const data = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('pt-BR')
    return products.filter((product) => {
      const location = product.localizacao_padrao_id ? locationById.get(product.localizacao_padrao_id) : undefined
      return (includeInactive || product.ativo) &&
        (!term || [product.codigo, product.nome, product.categoria ?? '', location?.codigo ?? '', location?.nome ?? ''].join(' ').toLocaleLowerCase('pt-BR').includes(term)) &&
        (!categoria || product.categoria === categoria) &&
        (!unidade || product.unidade === unidade) &&
        (!cliente || product.cliente === cliente)
    })
  }, [products, locationById, q, categoria, unidade, cliente, includeInactive])

  const hasFilters = Boolean(q || categoria || unidade || cliente || includeInactive)
  const clear = () => { setQ(''); setCategoria(''); setUnidade(''); setCliente(''); setIncludeInactive(false) }

  const beginCreate = () => {
    setDraft(emptyDraft())
    setFormError('')
    setMessage('')
    setModalOpen(true)
  }

  const beginEdit = (product: ProdutoCatalogo) => {
    setDraft({
      id: product.id,
      codigo: product.codigo,
      nome: product.nome,
      categoria: product.categoria ?? '',
      unidade: (product.unidade || 'UN').toUpperCase(),
      localizacao_padrao_id: product.localizacao_padrao_id ?? '',
      ponto_reposicao: String(product.ponto_reposicao ?? 0),
      estoque_maximo: String(product.estoque_maximo ?? 0),
      ativo: Boolean(product.ativo),
    })
    setFormError('')
    setMessage('')
    setModalOpen(true)
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setMessage('')
    if (!companyId) {
      setFormError('Empresa ativa não identificada. Atualize a sessão antes de gravar.')
      return
    }
    if (!draft.codigo.trim() || !draft.nome.trim() || !draft.unidade.trim()) {
      setFormError('Código, nome e unidade de medida são obrigatórios.')
      return
    }

    const reorder = Number(draft.ponto_reposicao || 0)
    const maximum = Number(draft.estoque_maximo || 0)
    if (!Number.isFinite(reorder) || reorder < 0 || !Number.isFinite(maximum) || maximum < 0) {
      setFormError('Ponto de reposição e estoque máximo devem ser números iguais ou maiores que zero.')
      return
    }

    setBusy(true)
    try {
      const result = await supabase.rpc('erp_produtos_salvar', {
        p_produto_id: draft.id ?? null,
        p_empresa_id: companyId,
        p_codigo: draft.codigo.trim(),
        p_nome: draft.nome.trim(),
        p_categoria: draft.categoria.trim() || null,
        p_unidade: draft.unidade.trim().toUpperCase(),
        p_ponto_reposicao: reorder,
        p_estoque_maximo: maximum,
        p_localizacao_padrao_id: draft.localizacao_padrao_id || null,
        p_ativo: draft.ativo,
      })
      if (result.error) throw result.error
      if (!result.data) throw new Error('O banco não retornou o identificador do produto.')
      setModalOpen(false)
      setMessage(draft.id ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.')
      await refresh()
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Não foi possível gravar o produto.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="product-list-print mx-auto w-full max-w-[1500px] space-y-3 bg-transparent p-2 text-[11px] text-slate-800">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div>
          <p className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-sky-700"><Boxes size={12}/> Cadastro mestre · Produtos</p>
          <h2 className="text-sm font-black text-[#123B50]">Produtos ativos</h2>
          <p className="text-[10px] text-slate-500">Empresa ativa · registros reais do Supabase · consulta integral paginada</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/pageprincipal/cadastros/ajuda/listagem-produtos" className={button + ' border border-slate-200 bg-white text-slate-600'}><HelpCircle size={12}/> Ajuda</Link>
          <button type="button" onClick={() => void refresh()} disabled={loading} className={button + ' border border-slate-200 bg-white text-slate-600'}><RefreshCw size={12} className={loading ? 'animate-spin' : ''}/> Atualizar</button>
          <button type="button" onClick={beginCreate} className={button + ' bg-[#2D8DB8] text-white'}><Plus size={13}/> Novo produto</button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[10px] font-bold text-rose-800">Falha ao carregar produtos: {error}</div>}
      {message && <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[10px] font-bold text-emerald-800"><CheckCircle2 size={13}/>{message}</div>}

      <section className="no-print grid grid-cols-1 items-end gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 xl:grid-cols-12">
        <div className="flex items-center gap-1 border-b border-slate-100 pb-1 text-[9px] font-black uppercase tracking-wider text-slate-500 xl:col-span-12"><Search size={11} className="text-sky-700"/> Pesquisa e filtros</div>
        <label className={label + ' xl:col-span-4'}>Código, descrição ou endereço
          <span className="flex h-8 min-w-0 items-center gap-2 rounded-md border border-slate-200 px-2 focus-within:border-sky-500"><Search size={13} className="shrink-0 text-slate-400"/><input maxLength={80} value={q} onChange={(event) => setQ(event.target.value)} placeholder="Pesquisar código, nome ou localização" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[11px] text-slate-800 outline-none"/></span>
        </label>
        <label className={label + ' xl:col-span-2'}>Categoria
          <select className={input} value={categoria} onChange={(event) => setCategoria(event.target.value)}><option value="">Todas</option>{categorias.map((value) => <option key={value} value={value}>{value}</option>)}</select>
        </label>
        <label className={label + ' xl:col-span-2'}>Unidade
          <select className={input} value={unidade} onChange={(event) => setUnidade(event.target.value)}><option value="">Todas</option>{unidades.map((value) => <option key={value} value={value}>{value}</option>)}</select>
        </label>
        <label className={label + ' xl:col-span-2'}>Cliente / Mercado
          <select className={input} value={cliente} onChange={(event) => setCliente(event.target.value)}><option value="">Todos</option>{clientes.map((value) => <option key={value} value={value}>{value}</option>)}</select>
        </label>
        <label className="flex h-8 items-center gap-2 text-[10px] font-semibold text-slate-600 xl:col-span-2"><input type="checkbox" checked={includeInactive} onChange={(event) => setIncludeInactive(event.target.checked)} className="accent-[#2D8DB8]"/> Incluir inativos</label>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 xl:col-span-12">
          <span className="text-[10px] font-semibold text-slate-500">{loading ? 'Sincronizando com Supabase…' : data.length + ' item(ns) exibido(s) de ' + products.length}</span>
          <div className="flex items-center gap-1.5">
            {hasFilters && <button type="button" onClick={clear} className={button + ' border border-slate-200 bg-white text-slate-600'}><X size={11}/> Limpar filtros</button>}
            <button type="button" onClick={() => window.print()} className={button + ' bg-[#123B50] text-white'}><Printer size={11}/> Imprimir catálogo</button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm print:border-0 print:shadow-none">
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[980px] border-collapse text-left text-[10px]">
            <thead><tr className="bg-[#123B50] text-white">
              <th className="h-8 px-2.5 text-center text-[9px] font-black uppercase">Código</th>
              <th className="h-8 px-2.5 text-[9px] font-black uppercase">Descrição</th>
              <th className="h-8 px-2.5 text-[9px] font-black uppercase">Categoria</th>
              <th className="h-8 px-2.5 text-center text-[9px] font-black uppercase">Unid.</th>
              <th className="h-8 px-2.5 text-[9px] font-black uppercase">Localização padrão</th>
              <th className="h-8 px-2.5 text-right text-[9px] font-black uppercase">Estoque</th>
              <th className="h-8 px-2.5 text-center text-[9px] font-black uppercase">Situação</th>
              <th className="h-8 px-2.5 text-center text-[9px] font-black uppercase print:hidden">Ação</th>
            </tr></thead>
            <tbody>
              {data.map((product, index) => {
                const location = product.localizacao_padrao_id ? locationById.get(product.localizacao_padrao_id) : undefined
                const low = Number(product.ponto_reposicao) > 0 && product.estoque_atual !== null && Number(product.estoque_atual) < Number(product.ponto_reposicao)
                return <tr key={product.id} className={'border-b border-slate-100 transition-colors hover:bg-sky-50/60 ' + (index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70')}>
                  <td className="px-2.5 py-2 text-center font-mono font-bold text-sky-800">{product.codigo}</td>
                  <td className="min-w-[220px] px-2.5 py-2 font-semibold text-slate-900">{product.nome}<small className="block text-[9px] font-normal text-slate-400">{product.cliente || 'Mercado livre'}</small></td>
                  <td className="px-2.5 py-2">{product.categoria || '—'}</td>
                  <td className="px-2.5 py-2 text-center font-mono">{product.unidade}</td>
                  <td className="px-2.5 py-2">{location ? location.codigo + ' · ' + location.nome + (location.ativo ? '' : ' · INATIVA') : product.localizacao_padrao_id ? <span className="font-semibold text-amber-700">Endereço vinculado · sem acesso de leitura</span> : <span className="font-semibold text-amber-700">Sem localização</span>}</td>
                  <td className="px-2.5 py-2 text-right font-bold tabular-nums"><span>{product.estoque_atual === null ? '—' : quantity(product.estoque_atual)} {product.unidade}</span>{low && <small className="block text-[8px] font-black text-rose-700">ABAIXO DO PONTO</small>}</td>
                  <td className="px-2.5 py-2 text-center"><span className={'inline-flex rounded-full border px-2 py-0.5 text-[8px] font-black uppercase ' + (product.ativo ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-100 text-slate-600')}>{product.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td className="px-2.5 py-2 text-center print:hidden"><div className="flex justify-center gap-1">
                    <button type="button" onClick={() => beginEdit(product)} className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[9px] font-bold text-[#123B50]"><Edit3 size={11}/> Editar</button>
                    <button type="button" onClick={() => onOpenFicha(product.id)} className="inline-flex h-7 items-center gap-1 rounded-md bg-[#123B50] px-2 text-[9px] font-bold text-white"><FileText size={11}/> Ficha</button>
                  </div></td>
                </tr>
              })}
              {!loading && !error && data.length === 0 && <tr><td colSpan={8} className="px-3 py-10 text-center"><p className="text-xs font-bold text-slate-800">Nenhum produto encontrado para a empresa ativa.</p><p className="mt-1 text-[10px] text-slate-500">{products.length ? 'Ajuste ou limpe os filtros.' : 'Não há produtos cadastrados para esta empresa.'}</p></td></tr>}
            </tbody>
          </table>
        </div>
        {loading && <div className="border-t border-slate-200 bg-slate-50 p-3 text-center text-[10px] text-slate-500 print:hidden">Sincronizando todas as páginas do catálogo…</div>}
      </section>

      <footer className="no-print flex flex-wrap items-center gap-2 text-[10px] text-slate-500"><Boxes size={13}/> Acesso protegido pela sessão Supabase e RLS. O saldo é somente leitura e não pode ser alterado neste cadastro.</footer>

      {modalOpen && <div className="fixed inset-0 z-[2100] grid place-items-center bg-slate-950/50 p-3" role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="produto-modal-title" className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-xl border border-[#D3E3EA] bg-white shadow-2xl">
          <header className="sticky top-0 z-10 bg-[#123B50] px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-3"><div><h2 id="produto-modal-title" className="text-sm font-extrabold">{draft.id ? 'Editar produto' : 'Novo produto'}</h2><p className="mt-1 text-[10px] text-slate-300">Gravação transacional pela RPC erp_produtos_salvar</p></div><button type="button" aria-label="Fechar modal" onClick={() => setModalOpen(false)} className="grid h-7 w-7 place-items-center rounded-md border border-white/25 text-white hover:bg-white/10"><X size={14}/></button></div>
          </header>
          <form onSubmit={(event) => void saveProduct(event)} className="space-y-3 p-4">
            {formError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-800">{formError}</div>}
            <div className="grid gap-3 md:grid-cols-2">
              <label className={label}>Código (SKU) *
                <input required maxLength={50} className={input} value={draft.codigo} onChange={(event) => setDraft((current) => ({ ...current, codigo: event.target.value }))} />
              </label>
              <label className={label}>Unidade de medida *
                <select required disabled={!units.length && !draft.id} className={input + ' disabled:bg-slate-100'} value={draft.unidade} onChange={(event) => setDraft((current) => ({ ...current, unidade: event.target.value.toUpperCase() }))}>
                  {units.map((unit) => <option key={unit.id} value={unit.codigo}>{unit.codigo} · {unit.descricao}</option>)}
                  {draft.unidade && !units.some((unit) => unit.codigo === draft.unidade) && <option value={draft.unidade}>{draft.unidade} · unidade legada (preservada)</option>}
                </select>
              </label>
              <label className={label + ' md:col-span-2'}>Nome / descrição do produto *
                <input required maxLength={180} className={input} value={draft.nome} onChange={(event) => setDraft((current) => ({ ...current, nome: event.target.value }))}/>
              </label>
              <label className={label}>Categoria
                <input maxLength={100} className={input} value={draft.categoria} onChange={(event) => setDraft((current) => ({ ...current, categoria: event.target.value }))}/>
              </label>
              <label className={label}>Localização padrão
                <select disabled={Boolean(draft.localizacao_padrao_id && !locations.some((location) => location.id === draft.localizacao_padrao_id)) || (!draft.localizacao_padrao_id && !locations.some((location) => location.ativo))} className={input + ' disabled:bg-slate-100 disabled:text-slate-500'} value={draft.localizacao_padrao_id} onChange={(event) => setDraft((current) => ({ ...current, localizacao_padrao_id: event.target.value }))}>
                  <option value="">Sem localização padrão</option>
                  {locations.map((location) => <option key={location.id} value={location.id} disabled={!location.ativo}>{location.codigo} · {location.nome}{location.tipo ? ' · ' + location.tipo : ''}{location.ativo ? '' : ' · INATIVA'}</option>)}
                  {draft.localizacao_padrao_id && !locations.some((location) => location.id === draft.localizacao_padrao_id) && <option value={draft.localizacao_padrao_id}>Endereço já vinculado · sem acesso de leitura</option>}
                </select>
              </label>
              {!locations.some((location) => location.ativo) && <p className="md:col-span-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[9px] text-amber-900">Não há localizações ativas disponíveis para esta empresa. O produto pode ser cadastrado sem endereço padrão; para atribuir um, cadastre ou ative uma localização no cadastro de estoque.</p>}
              {draft.localizacao_padrao_id && !locations.some((location) => location.id === draft.localizacao_padrao_id) && <p className="md:col-span-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[9px] text-amber-900">O endereço atual não está disponível para leitura neste perfil. Ele será preservado ao salvar; para alterá-lo, solicite acesso de leitura às localizações de estoque.</p>}
              <label className={label}>Ponto de reposição
                <input type="number" min="0" step="0.000001" className={input} value={draft.ponto_reposicao} onChange={(event) => setDraft((current) => ({ ...current, ponto_reposicao: event.target.value }))}/>
              </label>
              <label className={label}>Estoque máximo
                <input type="number" min="0" step="0.000001" className={input} value={draft.estoque_maximo} onChange={(event) => setDraft((current) => ({ ...current, estoque_maximo: event.target.value }))}/>
              </label>
            </div>
            {!units.length && !draft.id && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[9px] text-amber-900">Não há unidades ativas cadastradas para esta empresa. Solicite ao administrador a inclusão de uma unidade ativa no cadastro mestre de unidades antes de criar produtos.</p>}
            {draft.id && draft.unidade && !units.some((unit) => unit.codigo === draft.unidade) && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[9px] text-amber-900">A unidade atual não está ativa no catálogo da empresa. Ela será preservada se não for alterada; novas unidades precisam estar cadastradas e ativas.</p>}
            <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold text-slate-700"><input type="checkbox" checked={draft.ativo} onChange={(event) => setDraft((current) => ({ ...current, ativo: event.target.checked }))} className="accent-[#2D8DB8]"/> Produto ativo na empresa</label>
            <p className="rounded-md border border-sky-100 bg-sky-50 p-2 text-[10px] text-sky-900">O saldo atual e os custos são controlados pelos movimentos de estoque e rotinas de custeio. Este formulário não altera estoque_atual, custo médio ou custo de fabricação.</p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setModalOpen(false)} className={button + ' border border-slate-200 bg-white text-slate-600'}>Cancelar</button>
              <button disabled={busy} type="submit" className={button + ' bg-[#2D8DB8] text-white'}>{busy ? 'Gravando…' : 'Gravar item'}</button>
            </div>
          </form>
        </section>
      </div>}
    </section>
  )
}
