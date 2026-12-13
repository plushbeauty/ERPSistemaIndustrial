const configuredSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL?.trim() ?? ''

/** URL pública canônica do SYSNQRA. Sem configuração, usa a origem real aberta no navegador. */
export function getPublicSiteUrl(): string {
  const fallback = typeof window !== 'undefined' ? window.location.origin : ''
  if (!configuredSiteUrl) return fallback
  try { return new URL(configuredSiteUrl, fallback || undefined).origin } catch { return fallback }
}

/** Mantém SEO e compartilhamento coerentes com o domínio que realmente atende esta sessão. */
export function applyPublicSiteMetadata(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  const siteUrl = getPublicSiteUrl()
  if (!siteUrl) return
  const canonicalUrl = new URL(window.location.pathname, siteUrl).toString()
  const metadata: Array<[string, string, string]> = [
    ['property', 'og:url', canonicalUrl],
    ['property', 'og:type', 'website'],
    ['property', 'og:title', 'SYSNQRA ERP & SGQ INDUSTRIAL'],
    ['property', 'og:description', 'Sistema integrado de gestão industrial, produção, qualidade e negócios.'],
    ['name', 'twitter:title', 'SYSNQRA ERP & SGQ INDUSTRIAL'],
    ['name', 'twitter:description', 'Sistema integrado de gestão industrial, produção, qualidade e negócios.'],
  ]
  for (const [attribute, key, content] of metadata) {
    let element = document.head.querySelector<HTMLMetaElement>('meta[' + attribute + '="' + key + '"]')
    if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, key); document.head.appendChild(element) }
    element.content = content
  }
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical) }
  canonical.href = canonicalUrl
}