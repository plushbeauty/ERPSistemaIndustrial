import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

export type ProdutoCatalogo = {
  id: string
  codigo: string
  nome: string
  categoria: string | null
  unidade: string
  cliente: string | null
  estoque_atual: number | null
  ponto_reposicao: number | null
  estoque_maximo: number | null
  localizacao_padrao_id: string | null
  ativo: boolean | null
}

export type UnidadeMedidaCatalogo = {
  id: string
  codigo: string
  descricao: string
  ativo: boolean
}

export type LocalizacaoCatalogo = {
  id: string
  codigo: string
  nome: string
  tipo: string
  almoxarifado_id: string
  ativo: boolean
}

export function useProdutosWorkspaceData() {
  const [companyId, setCompanyId] = useState('')
  const [products, setProducts] = useState<ProdutoCatalogo[]>([])
  const [locations, setLocations] = useState<LocalizacaoCatalogo[]>([])
  const [units, setUnits] = useState<UnidadeMedidaCatalogo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (typeof company.data !== 'string' || !company.data) {
        throw new Error('Empresa ativa não identificada. Confira a sessão e o vínculo do usuário.')
      }

      const empresaId = company.data
      setCompanyId(empresaId)

      const [loadedProducts, loadedLocations, loadedUnits] = await Promise.all([
        fetchAllPages<ProdutoCatalogo>((from, to) =>
          supabase
            .from('erp_produtos')
            .select('id,codigo,nome,categoria,unidade,cliente,estoque_atual,ponto_reposicao,estoque_maximo,localizacao_padrao_id,ativo', { count: 'exact' })
            .eq('empresa_id', empresaId)
            .order('codigo', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to),
        ),
        fetchAllPages<LocalizacaoCatalogo>((from, to) =>
          supabase
            .from('erp_estoque_localizacoes')
            .select('id,codigo,nome,tipo,almoxarifado_id,ativo', { count: 'exact' })
            .eq('empresa_id', empresaId)
            .order('codigo', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to),
        ),
        fetchAllPages<UnidadeMedidaCatalogo>((from, to) =>
          supabase
            .from('erp_unidades_medida')
            .select('id,codigo,descricao,ativo', { count: 'exact' })
            .eq('empresa_id', empresaId)
            .eq('ativo', true)
            .order('codigo', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to),
        ),
      ])

      setProducts(loadedProducts)
      setLocations(loadedLocations)
      setUnits(loadedUnits)
    } catch (cause) {
      setProducts([])
      setLocations([])
      setUnits([])
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar o catálogo de produtos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { companyId, products, locations, units, loading, error, refresh }
}
