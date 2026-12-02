import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Clock, Layers, Minus, Plus, QrCode, Scissors } from 'lucide-react'
import { ProductArt, Figure, FoldSheet, THEMES, type ArtView } from '../components/art/papercraft'
import { FavoriteButton, ProductCard } from '../components/product/ProductCard'
import { Badge, Button, EmptyState, SelectField, Spinner, TextField, ButtonLink } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../services/backend'
import type { Product } from '../types'
import { cx, formatPrice } from '../lib/format'
import { useSeo } from '../lib/seo'

const VIEWS: { v: ArtView; label: string }[] = [
  { v: 'scene', label: 'Opened' },
  { v: 'box', label: 'The box' },
  { v: 'gift', label: 'Main gift' },
  { v: 'figure', label: 'Papercraft' },
  { v: 'sheet', label: 'Fold sheets' },
]

function Gallery({ p }: { p: Product }) {
  const [view, setView] = useState<ArtView>('scene')
  const tag = p.name.replace('The ', '').replace(' Box', '')
  return (
    <div className="lg:sticky lg:top-24">
      <div className="die-cut overflow-hidden rounded-[var(--radius-panel)]">
        <ProductArt key={view} art={p.art} view={view} tag={tag} title={`${p.name}, ${VIEWS.find((x) => x.v === view)!.label.toLowerCase()}`} className="anim-fade aspect-square w-full" />
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2" role="tablist" aria-label="Product images">
        {VIEWS.map(({ v, label }) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx('group flex flex-col items-center gap-1.5 rounded-xl p-1 text-xs transition-colors', view === v ? 'text-ink' : 'text-ink-faint hover:text-ink')}>
            <span className={cx('block w-full overflow-hidden rounded-lg ring-2 ring-offset-2 ring-offset-paper transition', view === v ? 'ring-ink' : 'ring-transparent')}>
              <ProductArt art={p.art} view={v} title="" className="aspect-square w-full" />
            </span>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function InsideBreakdown({ p }: { p: Product }) {
  const rows = [
    { q: 'The main gift inside', a: p.mainGift.title, body: p.mainGift.description, list: p.mainGift.details },
    { q: 'Papercraft pieces included', a: `${p.papercraft.pieces} pre-scored pieces`, body: p.papercraft.includes.join(', ') + '.' },
    { q: 'What they’ll assemble', a: p.papercraft.figure, body: p.papercraft.description },
    { q: 'What makes it special', a: p.special },
  ]
  return (
    <ol className="mt-8">
      {rows.map((r, i) => (
        <li key={r.q} className="grid grid-cols-[2rem_1fr] gap-3 border-t border-dashed border-sand py-5">
          <span className="font-display text-xl text-lavender-deep">{i + 1}</span>
          <div>
            <p className="text-sm text-ink-faint">{r.q}</p>
            <p className="mt-0.5 font-medium">{r.a}</p>
            {r.body && <p className="mt-1.5 text-[0.95rem] text-ink-soft">{r.body}</p>}
            {r.list && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {r.list.map((d) => (
                  <li key={d} className="rounded-full bg-cream px-3 py-1 text-xs text-ink-soft">
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

function AssemblyPreview({ p }: { p: Product }) {
  const t = THEMES[p.art]
  return (
    <section aria-labelledby="assembly" className="mx-auto mt-24 max-w-7xl px-5 sm:px-8">
      <div className="rounded-[var(--radius-panel)] bg-cream/70 p-6 sm:p-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <h2 id="assembly" className="text-4xl sm:text-5xl">Papercraft assembly preview</h2>
            <p className="mt-3 text-ink-soft">No scissors needed. Every piece is pre-scored: press out, fold on the dashed lines, and fix the tabs with the glue dots in the box.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge><Layers className="size-3.5" aria-hidden />{p.papercraft.pieces} pieces</Badge>
            <Badge><Clock className="size-3.5" aria-hidden />About {p.papercraft.assemblyMinutes} min</Badge>
            <Badge><Scissors className="size-3.5" aria-hidden />{p.papercraft.difficulty}</Badge>
          </div>
        </div>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { title: 'Press out', body: 'Pieces come on pre-scored sheets, numbered in folding order.', art: <svg viewBox="0 0 260 190" className="w-full" aria-hidden><FoldSheet theme={t} x={10} y={14} w={240} h={164} /></svg> },
            { title: 'Fold and fix', body: 'Crease each dashed line, then close the shape tab by tab.', art: <svg viewBox="-20 -10 200 180" className="w-full" aria-hidden><g opacity=".9"><Figure kind={p.art} theme={{ ...t, shades: ['#FFFDF8', '#F6F1E8', '#EDE5D8', '#E2D8C8'] }} dashed /></g></svg> },
            { title: 'Display', body: `The finished ${p.papercraft.figure.toLowerCase()} sits next to the gift.`, art: <svg viewBox="-20 -10 200 180" className="w-full" aria-hidden><Figure kind={p.art} theme={t} /></svg> },
          ].map((s, i) => (
            <li key={s.title} className="rounded-[var(--radius-card)] bg-paper p-5">
              <div className="grid h-48 place-items-center rounded-2xl" style={{ background: t.bg }}>
                <div className="w-48">{s.art}</div>
              </div>
              <p className="mt-4 font-display text-2xl">
                <span className="mr-2 text-lavender-deep">{i + 1}</span>
                {s.title}
              </p>
              <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const { products } = useCatalog()
  const cart = useCart()
  const toast = useToast()
  const nav = useNavigate()
  const [product, setProduct] = useState<Product | null | undefined>(undefined)
  const [choices, setChoices] = useState<Record<string, string>>({})
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setProduct(undefined)
    backend
      .getProductBySlug(slug)
      .then((p) => {
        setProduct(p)
        if (p) setChoices(Object.fromEntries(p.personalization.filter((o) => o.type === 'select').map((o) => [o.id, o.options![0]])))
      })
      .catch(() => setProduct(null))
  }, [slug])

  useSeo({
    title: product ? product.name : 'Gift box',
    description: product ? `${product.tagline} ${product.mainGift.title} with a papercraft ${product.papercraft.figure.toLowerCase()} to fold.` : undefined,
    jsonLd: product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          category: product.category,
          offers: { '@type': 'Offer', price: (product.priceCents / 100).toFixed(2), priceCurrency: 'USD', availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        }
      : undefined,
  })

  if (product === undefined) return <Spinner label="Opening the box" />
  if (product === null)
    return (
      <div className="mx-auto max-w-3xl px-5 py-24">
        <EmptyState title="We couldn’t find that box" body="It may have been renamed or retired from the collection." action={<ButtonLink to="/shop">See all boxes</ButtonLink>} />
      </div>
    )

  const p = product
  const related = products.filter((x) => x.id !== p.id && (x.category === p.category || x.tags.some((t) => p.tags.includes(t)))).slice(0, 4)

  const addToCart = (goToCart = false) => {
    const clean = Object.fromEntries(Object.entries(choices).filter(([, v]) => v.trim()))
    cart.add(p.id, clean, qty)
    toast(`Added ${p.name} to your cart`)
    if (goToCart) nav('/cart')
  }

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8">
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden />
          All boxes
        </Link>
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-6 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <Gallery p={p} />
        <div>
          <p className="text-sm text-ink-faint">{p.category}</p>
          <h1 className="mt-2 text-5xl sm:text-6xl">{p.name}</h1>
          <p className="mt-3 font-display text-2xl text-ink-soft">{p.tagline}</p>
          <p className="mt-5 text-2xl tabular-nums">{formatPrice(p.priceCents)}</p>
          <p className="mt-5 leading-relaxed text-ink-soft">{p.description}</p>

          <InsideBreakdown p={p} />

          <form
            className="mt-4 space-y-5 rounded-[var(--radius-card)] bg-cream/70 p-6"
            onSubmit={(e) => {
              e.preventDefault()
              addToCart()
            }}
          >
            <h2 className="font-display text-2xl">Personalise it</h2>
            {p.personalization.map((o) =>
              o.type === 'select' ? (
                <SelectField key={o.id} label={o.label} value={choices[o.id] ?? ''} onChange={(e) => setChoices((c) => ({ ...c, [o.id]: e.target.value }))}>
                  {o.options!.map((opt) => (
                    <option key={opt}>{opt}</option>
                  ))}
                </SelectField>
              ) : (
                <TextField key={o.id} label={o.label} optional maxLength={o.maxLength} placeholder={o.placeholder} hint={o.helper ?? (o.maxLength ? `Up to ${o.maxLength} characters.` : undefined)} value={choices[o.id] ?? ''} onChange={(e) => setChoices((c) => ({ ...c, [o.id]: e.target.value }))} />
              ),
            )}
            <div className="flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm text-ink-soft">
              <QrCode className="size-4 shrink-0 text-lavender-deep" aria-hidden />
              A Secret Message card is free with your order. You’ll write it in the cart.
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex h-12 items-center rounded-full border border-linen bg-white">
                <button type="button" className="grid size-12 place-items-center rounded-full hover:bg-ink/5" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                  <Minus className="size-4" />
                </button>
                <span className="w-6 text-center tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>
                  {qty}
                </span>
                <button type="button" className="grid size-12 place-items-center rounded-full hover:bg-ink/5" onClick={() => setQty((q) => Math.min(10, q + 1))} aria-label="Increase quantity">
                  <Plus className="size-4" />
                </button>
              </div>
              <Button type="submit" size="lg" className="flex-1" disabled={p.stock < 1}>
                {p.stock < 1 ? 'Out of stock' : 'Add to Cart'}
              </Button>
              <FavoriteButton product={p} className="size-12 border border-linen" />
            </div>
            <button type="button" onClick={() => addToCart(true)} className="text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
              Add and go to cart
            </button>
          </form>
        </div>
      </div>

      <AssemblyPreview p={p} />

      {related.length > 0 && (
        <section aria-labelledby="related" className="mx-auto mt-24 max-w-7xl px-5 sm:px-8">
          <h2 id="related" className="text-4xl">You might also consider</h2>
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
