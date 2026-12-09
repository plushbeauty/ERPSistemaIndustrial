import { BarChart3, Gauge, BookOpen, Building2, Clock, Mail, Settings, ShieldCheck, UserCog, Users, ClipboardList } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const rhDiretoria: readonly SectorTabletItem[] = [
  { label: 'Painel da Diretoria', description: 'Indicadores e visão executiva.', route: '/pageprincipal/relatorios', icon: BarChart3 },
  { label: 'Vendas · Gráficos', description: 'Indicadores e gráficos comerciais.', route: '/pageprincipal/vendas/dashboard-graficos', icon: BarChart3 },
  { label: 'PCP · Dashboard OEE', description: 'Eficiência dos equipamentos.', route: '/pageprincipal/pcp/dashboard-oee', icon: Gauge },
  { label: 'Qualidade · RNC', description: 'Indicadores de não conformidade.', route: '/pageprincipal/qualidade/dashboard-rnc', icon: ShieldCheck },
  { label: 'Gestão de Pessoas', description: 'Gestão de colaboradores.', route: '/pageprincipal/rh', icon: Users },
  { label: 'Funcionários', description: 'Cadastro e acompanhamento de funcionários.', route: '/pageprincipal/rh/funcionarios', icon: Users },
  { label: 'Turnos e Escalas', description: 'Cadastro de turnos e escalas.', route: '/pageprincipal/rh/turnos', icon: Clock },
  { label: 'EPIs', description: 'Gestão de equipamentos de proteção individual.', route: '/pageprincipal/rh/epis', icon: ShieldCheck },
  { label: 'Entregas de EPI', description: 'Registro e rastreio das entregas de EPI.', route: '/pageprincipal/rh/epis/entregas', icon: ClipboardList },
  { label: 'Competências / Treinamentos', description: 'Treinamentos e competências.', route: '/pageprincipal/rh/treinamentos', icon: BookOpen },
  { label: 'Usuários e Permissões', description: 'Administração de usuários e permissões.', route: '/pageprincipal/usuarios-admin', icon: UserCog },
  { label: 'Empresas / Configurações', description: 'Configurações administrativas e empresas.', route: '/pageprincipal/administracao-configuracoes', icon: Building2 },
  { label: 'Outlook · Entrada', description: 'Caixa de entrada corporativa.', route: '/pageprincipal/outlook/caixa-entrada', icon: Mail },
  { label: 'Outlook · Configuração', description: 'Integração e configuração do Outlook.', route: '/pageprincipal/outlook/configuracao', icon: Settings },
  { label: 'Configurações de Usuário', description: 'Preferências e configurações do usuário.', route: '/pageprincipal/configuracoes-usuario', icon: ShieldCheck },
  { label: 'Outlook', description: 'Acesso integrado ao Outlook.', route: '/pageprincipal/outlook', icon: Mail, status: 'updated' },
]
