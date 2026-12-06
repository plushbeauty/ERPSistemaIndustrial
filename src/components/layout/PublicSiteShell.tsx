/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-06
 * @REVISAO: REV-PUBLIC-SITE-SHELL-RESTAURADO-20261206-01
 * @FINALIDADE: Exibir a navegação pública azul do SYSNQRA para a Home institucional e páginas públicas.
 * @STATUS_APROVACAO: RESTAURAÇÃO DA REFERÊNCIA APROVADA; validação visual no Preview pendente.
 */
import type { ReactNode } from 'react'
import '../../styles/public-site-shell.css'

type Props = { children: ReactNode }

export default function PublicSiteShell({ children }: Props) {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/'
  return (
    <div className="sysnqra-public-frame">
      <header className="sysnqra-public-topbar">
        <a className="sysnqra-public-brand" href="/" aria-label="SYSNQRA ERP Industrial — início">
          <strong>SYSNQRA</strong><span>ERP INDUSTRIAL</span>
        </a>
        <nav className="sysnqra-public-links" aria-label="Navegação principal">
          <a href="/#modulos" aria-current={path === '/' || path === '/home' ? 'page' : undefined}>Módulos</a>
          <a href="/planos" aria-current={path === '/planos' ? 'page' : undefined}>Planos</a>
          <a href="/blog" aria-current={path === '/blog' ? 'page' : undefined}>Blog</a>
          <a href="/contato" aria-current={path === '/contato' ? 'page' : undefined}>Contato</a>
        </nav>
        <div className="sysnqra-public-actions">
          <a className="sysnqra-public-login" href="/login">Entrar</a>
          <a className="sysnqra-public-trial" href="/cadastro-empresa">Teste grátis 15 dias</a>
        </div>
      </header>
      <div className="sysnqra-public-content">{children}</div>
    </div>
  )
}
