/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-04
 * @REVISAO: REV-HOME-SITE-SHELL-DEPLOY-3C2O8WXYV-20261204-01
 * @FINALIDADE: Estrutura de navegação pública que envolve a Home aprovada e mantém acesso a Planos, Blog, Contato e Login.
 * @STATUS: RESTAURADO DA REFERÊNCIA READY; EM VALIDAÇÃO.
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
