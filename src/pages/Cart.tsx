import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, Minus, Pencil, Plus, QrCode, ShoppingBag, Trash2 } from 'lucide-react'
import { ProductArt } from '../components/art/papercraft'
import { Badge, Button, ButtonLink, EmptyState, Spinner } from '../components/ui'
import { MessageSheet } from '../components/secret/SecretParts'
import { EMPTY_MESSAGE, useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useToast } from '../context/ToastContext'
import { FREE_SHIPPING_FROM_CENTS } from '../services/backend'
import type { CartItem, Product, SecretMessageDraft } from '../types'
import { formatPrice } from '../lib/format'
import { useSeo } from '../lib/seo'
import { MessageComposer, openRevealPreview, validateMessage } from './SecretMessage'

export function personalizationSummary(p: Product | undefined, values: Record<string, string>) {
  if (!p) return []
  return Object.entries(values)
    .filter(([, v]) => v)
    .map(([k, v]) => `${p.personalization.find((o) => o.id === k)?.label ?? k}: ${v}`)
}

function Line({ item, product }: { item: CartItem; product: Product }) {
  const cart = useCart()
  const toast = useToast()
  return (
    <li className="grid grid-cols-[88px_1fr] gap-4 border-b border-dashed border-sand py-6 sm:grid-cols-[112px_1fr_auto]">
      <Link to={`/shop/${product.slug}`} tabIndex={-1} aria-hidden>
        <ProductArt art={product.art} title="" className="aspect-square w-full rounded-2xl" />
      </Link>
      <div>
        <h3 className="text-2xl">
          <Link to={`/shop/${product.slug}`} className="hover:text-lavender-deep">{product.name}</Link>
        </h3>
        <p className="text-sm text-ink-soft">{product.mainGift.title} + paper {product.papercraft.figure.toLowerCase()}</p>
        {personalizationSummary(product, item.personalization).map((s) => (
          <p key={s} className="mt-1 text-sm text-ink-faint">{s}</p>
        ))}
        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-10 items-center rounded-full border border-linen bg-white">
            <button className="grid size-10 place-items-center rounded-full hover:bg-ink/5" onClick={() => cart.setQuantity(item.key, item.quantity - 1)} disabled={item.quantity <= 1} aria-label={`Decrease quantity of ${product.name}`}><Minus className="size-3.5" /></button>
            <span className="w-6 text-center text-sm tabular-nums">{item.quantity}</span>
            <button className="grid size-10 place-items-center rounded-full hover:bg-ink/5" onClick={() => cart.setQuantity(item.key, item.quantity + 1)} disabled={item.quantity >= 10} aria-label={`Increase quantity of ${product.name}`}><Plus className="size-3.5" /></button>
          </div>
          <button
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-danger/10 hover:text-danger"
            onClick={() => {
              cart.remove(item.key)
              toast(`Removed ${product.name}`)
            }}
          >
            <Trash2 className="size-4" aria-hidden />
            Remove
          </button>
        </div>
      </div>
      <p className="col-start-2 text-right tabular-nums sm:col-start-3">{formatPrice(product.priceCents * item.quantity)}</p>
    </li>
  )
}

export function OrderSummary({ cta }: { cta?: ReactNode }) {
  const cart = useCart()
  const { products } = useCatalog()
  const { subtotal, shipping, total } = cart.totals(products)
  return (
    <div className="rounded-[var(--radius-card)] bg-cream/80 p-6">
      <h2 className="font-display text-2xl">Summary</h2>
      <dl className="mt-5 space-y-2.5 text-sm">
        <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-soft">Secret Message</dt><dd>{cart.message ? 'Free' : 'Not added'}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd className="tabular-nums">{shipping ? formatPrice(shipping) : 'Free'}</dd></div>
        <div className="flex justify-between border-t border-dashed border-sand pt-3 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{formatPrice(total)}</dd></div>
      </dl>
      {shipping > 0 && <p className="mt-3 text-xs text-ink-faint">Free delivery from {formatPrice(FREE_SHIPPING_FROM_CENTS)}.</p>}
      {cta && <div className="mt-6">{cta}</div>}
    </div>
  )
}

export function SecretMessageBlock() {
  const cart = useCart()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<SecretMessageDraft>(cart.message ?? { ...EMPTY_MESSAGE })
  const [errors, setErrors] = useState<ReturnType<typeof validateMessage>>({})

  if (!editing && !cart.message)
    return (
      <div className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-mist/70 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4">
          <QrCode className="mt-1 size-6 shrink-0 text-lavender-deep" aria-hidden />
          <div>
            <p className="font-display text-2xl">Add a Secret Message</p>
            <p className="text-sm text-ink-soft">A private note they unlock by scanning the QR card in the box. Free with every order.</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setEditing(true)}>Write a message</Button>
      </div>
    )

  if (!editing && cart.message)
    return (
      <div className="rounded-[var(--radius-card)] bg-mist/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-2xl"><QrCode className="size-5 text-lavender-deep" aria-hidden />Secret Message <Badge tone="terracotta">Free</Badge></p>
          <div className="flex gap-1">
            <Button size="sm" variant="quiet" onClick={() => openRevealPreview(cart.message!)}><Eye className="size-4" aria-hidden />Preview</Button>
            <Button size="sm" variant="quiet" onClick={() => { setDraft(cart.message!); setEditing(true) }}><Pencil className="size-4" aria-hidden />Edit</Button>
            <Button size="sm" variant="quiet" onClick={() => { cart.setMessage(null); toast('Secret Message removed') }}><Trash2 className="size-4" aria-hidden />Remove</Button>
          </div>
        </div>
        <MessageSheet message={cart.message} className="mt-4 bg-paper/80 py-6" />
      </div>
    )

  return (
    <div className="rounded-[var(--radius-card)] bg-mist/70 p-6">
      <p className="mb-5 font-display text-2xl">Write your Secret Message</p>
      <div className="grid gap-8 lg:grid-cols-2">
        <MessageComposer value={draft} onChange={setDraft} errors={errors} />
        <div>
          <p className="mb-2 text-sm text-ink-faint">Preview</p>
          <MessageSheet message={draft} className="bg-paper/80" />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            const e = validateMessage(draft)
            setErrors(e)
            if (Object.keys(e).length) return
            cart.setMessage(draft)
            setEditing(false)
            toast('Secret Message added')
          }}
        >
          Save message
        </Button>
        <Button variant="quiet" onClick={() => setEditing(false)}>Cancel</Button>
      </div>
    </div>
  )
}

export default function Cart() {
  useSeo({ title: 'Your cart', noindex: true })
  const cart = useCart()
  const { products, loading } = useCatalog()
  const nav = useNavigate()
  const lines = cart.items.map((i) => ({ i, p: products.find((p) => p.id === i.productId) })).filter((x): x is { i: CartItem; p: Product } => !!x.p)

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <h1 className="text-5xl sm:text-6xl">Your cart</h1>
      {lines.length === 0 ? (
        <div className="mt-10">
          <EmptyState icon={<ShoppingBag className="size-8" />} title="Your cart is empty" body="Pick a box, or let the Gift Detective help you choose." action={<div className="flex flex-wrap justify-center gap-2"><ButtonLink to="/shop">Browse boxes</ButtonLink><ButtonLink to="/assistant" variant="ghost">Ask the Gift Detective</ButtonLink></div>} />
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            <ul className="border-t border-dashed border-sand">
              {lines.map(({ i, p }) => <Line key={i.key} item={i} product={p} />)}
            </ul>
            <SecretMessageBlock />
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start">
            <OrderSummary cta={<Button size="lg" className="w-full" onClick={() => nav('/checkout')}>Continue to checkout</Button>} />
          </div>
        </div>
      )}
    </div>
  )
}
