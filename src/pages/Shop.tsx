import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import { ProductCard } from '../components/product/ProductCard'
import { Button, EmptyState, ErrorNote, PageHeader, Spinner } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORIES } from '../data/products'
import { cx, formatPrice } from '../lib/format'
import { useSeo } from '../lib/seo'

type Sort = 'featured' | 'price-asc' | 'price-desc'

export default function Shop() {
  useSeo({ title: 'Papercraft gift boxes', description: 'Browse Gift Detective boxes: each holds a real gift, a papercraft figure to fold and a free secret message.' })
  const { products, loading, error, reload } = useCatalog()
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const q = params.get('q') ?? ''
  const maxPrice = Number(params.get('max') ?? 0)
  const sort = (params.get('sort') as Sort) || 'featured'

  const priceCeiling = useMemo(() => Math.ceil(Math.max(0, ...products.map((p) => p.priceCents)) / 1000) * 10, [products])
  const effMax = maxPrice || priceCeiling

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = products.filter(
      (p) =>
        (!category || p.category === category) &&
        p.priceCents <= effMax * 100 &&
        (!term || [p.name, p.tagline, p.description, p.mainGift.title, p.papercraft.figure, ...p.tags].join(' ').toLowerCase().includes(term)),
    )
    if (sort === 'price-asc') list.sort((a, b) => a.priceCents - b.priceCents)
    else if (sort === 'price-desc') list.sort((a, b) => b.priceCents - a.priceCents)
    else list.sort((a, b) => Number(b.featured) - Number(a.featured))
    return list
  }, [products, category, q, effMax, sort])

  const hasFilters = !!(category || q || maxPrice)

  return (
    <>
      <PageHeader title="The boxes" intro="Each box is packaging, gift and pastime in one: a real gift inside, a papercraft figure to fold beside it, and a free secret message on top." />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="sticky top-[72px] z-20 -mx-5 bg-paper/90 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by category">
              {['', ...CATEGORIES].map((c) => (
                <button key={c || 'all'} onClick={() => set('category', c)} aria-pressed={category === c} className={cx('shrink-0 rounded-full border px-4 py-2 text-sm transition-colors', category === c ? 'border-ink bg-ink text-paper' : 'border-linen bg-white/60 text-ink-soft hover:border-ink/30 hover:text-ink')}>
                  {c || 'All boxes'}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative min-w-56 flex-1">
                <span className="sr-only">Search boxes</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
                <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search: cats, tea, stars…" className="input-base h-10 rounded-full py-2 pl-10 text-sm" />
              </label>
              <label className="flex items-center gap-3 rounded-full border border-linen bg-white/60 px-4 py-2 text-sm">
                <SlidersHorizontal className="size-4 text-ink-faint" aria-hidden />
                <span className="whitespace-nowrap text-ink-soft">Up to {formatPrice(effMax * 100)}</span>
                <input type="range" min={40} max={priceCeiling || 70} step={2} value={effMax} onChange={(e) => set('max', Number(e.target.value) >= priceCeiling ? '' : e.target.value)} className="w-24 accent-[#6F6396]" aria-label="Maximum price" />
              </label>
              <label className="text-sm">
                <span className="sr-only">Sort</span>
                <select value={sort} onChange={(e) => set('sort', e.target.value === 'featured' ? '' : e.target.value)} className="input-base h-10 w-auto rounded-full py-1.5 pr-8 text-sm">
                  <option value="featured">Featured first</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="pt-8" aria-live="polite">
          {loading ? (
            <Spinner label="Loading boxes" />
          ) : error ? (
            <ErrorNote onRetry={reload}>{error}</ErrorNote>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No boxes match those filters"
              body="Try another word, a different category, or a higher price limit."
              action={
                hasFilters && (
                  <Button variant="ghost" onClick={() => setParams({}, { replace: true })}>
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <>
              <p className="mb-8 text-sm text-ink-faint">
                {filtered.length} {filtered.length === 1 ? 'box' : 'boxes'}
              </p>
              <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
