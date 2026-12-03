/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo Configurações centralizado. */
import { Settings, UserCog } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const configuracoesTabletModules: readonly TabletModuleItem[] = [
  { label: 'Configurações gerais', description: 'Parâmetros e configurações da empresa.', route: '/pageprincipal/administracao-configuracoes', icon: Settings },
  { label: 'Configurações de usuário', description: 'Acessos disponíveis para administradores.', route: '/pageprincipal/configuracoes-usuario', icon: UserCog, minNivel: 8 },
]
