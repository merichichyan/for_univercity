import { useEffect } from 'react'

interface SeoOptions {
  title: string
  description?: string
  noindex?: boolean
  jsonLd?: Record<string, unknown>
}

const SITE = 'Gift Detective'

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

/**
 * Per-route title, description, robots and structured data.
 * For full crawler support, pre-render public routes (see README → SEO).
 */
export function useSeo({ title, description, noindex, jsonLd }: SeoOptions) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    const full = title === SITE ? `${SITE} — More than a gift. A little experience.` : `${title} · ${SITE}`
    document.title = full
    setMeta('property', 'og:title', full)
    if (description) {
      setMeta('name', 'description', description)
      setMeta('property', 'og:description', description)
    }
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')

    let script: HTMLScriptElement | null = null
    if (ld) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.textContent = ld
      document.head.appendChild(script)
    }
    return () => {
      script?.remove()
    }
  }, [title, description, noindex, ld])
}
