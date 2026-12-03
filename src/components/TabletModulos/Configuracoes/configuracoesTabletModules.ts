/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo Configurações centralizado. */
import { Boxes, Percent, Settings, UserCog } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const configuracoesTabletModules: readonly TabletModuleItem[] = [
  { label: 'Cadastro de Produtos', description: 'Cadastro mestre, ficha técnica e parâmetros de produtos.', route: '/pageprincipal/cadastros/produtos', icon: Boxes },
  { label: 'Cadastro Fiscal do Produto', description: 'Classificação e informações fiscais do cadastro de produto.', route: '/pageprincipal/cadastros/produtos/fiscal', icon: Percent },
  { label: 'Configurações gerais', description: 'Parâmetros e configurações da empresa.', route: '/pageprincipal/administracao-configuracoes', icon: Settings },
  { label: 'Configurações de usuário', description: 'Acessos disponíveis para administradores.', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },
]
