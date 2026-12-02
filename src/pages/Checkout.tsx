import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Info } from 'lucide-react'
import { ProductArt } from '../components/art/papercraft'
import { Button, SelectField, TextArea, TextField } from '../components/ui'
import { MessageSheet } from '../components/secret/SecretParts'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useAuth } from '../context/AuthContext'
import { backend } from '../services/backend'
import type { DeliveryDetails } from '../types'
import { cx, formatPrice } from '../lib/format'
import { useSeo } from '../lib/seo'
import { isPaymentConfigured } from '../config/env'
import { OrderSummary, personalizationSummary } from './Cart'

const COUNTRIES = ['Armenia', 'France', 'Georgia', 'Germany', 'Italy', 'Netherlands', 'Spain', 'United Kingdom', 'United States']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(d: DeliveryDetails) {
  const e: Partial<Record<keyof DeliveryDetails, string>> = {}
  if (d.fullName.trim().length < 2) e.fullName = 'Enter the recipient’s full name.'
  if (!EMAIL_RE.test(d.email)) e.email = 'Enter a valid email for order updates.'
  if (d.phone && !/^[+()\d\s-]{6,20}$/.test(d.phone)) e.phone = 'Use digits, spaces, + or -.'
  if (d.address1.trim().length < 4) e.address1 = 'Enter a street address.'
  if (!d.city.trim()) e.city = 'Enter a city.'
  if (!/^[A-Za-z0-9 -]{3,10}$/.test(d.postalCode.trim())) e.postalCode = 'Enter a valid postal code.'
  if (!d.country) e.country = 'Choose a country.'
  return e
}

const STEPS = ['Delivery', 'Review', 'Confirm'] as const

export default function Checkout() {
  useSeo({ title: 'Checkout', noindex: true })
  const cart = useCart()
  const { products } = useCatalog()
  const { user } = useAuth()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [d, setD] = useState<DeliveryDetails>({ fullName: user?.fullName ?? '', email: user?.email ?? '', phone: user?.phone ?? '', address1: '', address2: '', city: '', postalCode: '', country: 'Armenia', deliveryNote: '' })
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({})
  const [placing, setPlacing] = useState(false)
  const [placeError, setPlaceError] = useState<string | null>(null)
  // Router navigations run as transitions, so the cleared cart can render first; don't bounce to /cart then.
  const placed = useRef(false)

  if (!cart.items.length && !placed.current) return <Navigate to="/cart" replace />

  const set = (k: keyof DeliveryDetails) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })

  const toReview = (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(d)
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(`f-${Object.keys(errs)[0]}`)?.focus()
      return
    }
    setStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const place = async () => {
    setPlacing(true)
    setPlaceError(null)
    try {
      const res = await backend.placeOrder({ items: cart.items, delivery: d, secretMessage: cart.message })
      placed.current = true
      nav(`/order/${res.order.orderNumber}`, { replace: true, state: res })
      cart.clear()
    } catch (e) {
      setPlaceError(e instanceof Error ? e.message : 'The order could not be placed. Nothing was charged. Try again.')
    } finally {
      setPlacing(false)
    }
  }

  const demo = backend.mode === 'demo' || !isPaymentConfigured

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <Link to="/cart" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"><ChevronLeft className="size-4" aria-hidden />Back to cart</Link>
      <h1 className="mt-4 text-5xl">Checkout</h1>

      <ol className="mt-8 flex items-center gap-3 text-sm" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3" aria-current={i === step ? 'step' : undefined}>
            <span className={cx('grid size-7 place-items-center rounded-full text-xs font-semibold', i < step ? 'bg-success text-paper' : i === step ? 'bg-ink text-paper' : 'bg-cream text-ink-faint')}>{i < step ? <Check className="size-3.5" /> : i + 1}</span>
            <span className={i === step ? 'font-medium' : 'text-ink-faint'}>{s}</span>
            {i < STEPS.length - 1 && <span className="fold-line w-8 sm:w-14" aria-hidden />}
          </li>
        ))}
      </ol>

      {demo && (
        <div className="mt-8 flex gap-3 rounded-2xl bg-blush/60 px-5 py-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-terracotta-deep" aria-hidden />
          <p>
            <strong className="font-medium">Demo checkout.</strong>{' '}
            {backend.mode === 'demo' ? 'Payments aren’t connected. No card is requested and nothing will be charged; the order is saved in this browser.' : 'Payments aren’t connected yet. Your order will be saved as “awaiting payment” and nothing will be charged.'}
          </p>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          {step === 0 && (
            <form onSubmit={toReview} noValidate className="space-y-5">
              <h2 className="text-3xl">Where should it go?</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField id="f-fullName" label="Recipient’s full name" autoComplete="name" value={d.fullName} error={errors.fullName} onChange={set('fullName')} />
                <TextField id="f-email" label="Your email" type="email" autoComplete="email" hint="For order updates. Never shown to the recipient." value={d.email} error={errors.email} onChange={set('email')} />
              </div>
              <TextField id="f-phone" label="Phone for the courier" optional type="tel" autoComplete="tel" value={d.phone} error={errors.phone} onChange={set('phone')} />
              <TextField id="f-address1" label="Street address" autoComplete="address-line1" value={d.address1} error={errors.address1} onChange={set('address1')} />
              <TextField id="f-address2" label="Apartment, floor, etc." optional autoComplete="address-line2" value={d.address2} onChange={set('address2')} />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField id="f-city" label="City" autoComplete="address-level2" value={d.city} error={errors.city} onChange={set('city')} />
                <TextField id="f-postalCode" label="Postal code" autoComplete="postal-code" value={d.postalCode} error={errors.postalCode} onChange={set('postalCode')} />
                <SelectField id="f-country" label="Country" value={d.country} error={errors.country} onChange={set('country')}>
                  {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                </SelectField>
              </div>
              <TextArea label="Note for the courier" optional rows={2} maxLength={200} value={d.deliveryNote} onChange={set('deliveryNote')} />
              <Button type="submit" size="lg">Continue to review</Button>
            </form>
          )}

          {step >= 1 && (
            <div className="space-y-8">
              <section>
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl">Review your order</h2>
                  <button className="text-sm underline underline-offset-4" onClick={() => setStep(0)}>Edit delivery</button>
                </div>
                <ul className="mt-5 divide-y divide-dashed divide-sand rounded-[var(--radius-card)] bg-white/70 ring-1 ring-linen">
                  {cart.items.map((i) => {
                    const p = products.find((x) => x.id === i.productId)
                    if (!p) return null
                    return (
                      <li key={i.key} className="flex gap-4 p-4">
                        <ProductArt art={p.art} title="" className="size-16 shrink-0 rounded-xl" />
                        <div className="flex-1 text-sm">
                          <p className="font-medium">{i.quantity} × {p.name}</p>
                          {personalizationSummary(p, i.personalization).map((s) => <p key={s} className="text-ink-faint">{s}</p>)}
                        </div>
                        <p className="text-sm tabular-nums">{formatPrice(p.priceCents * i.quantity)}</p>
                      </li>
                    )
                  })}
                </ul>
              </section>
              <section className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-[var(--radius-card)] bg-cream/70 p-5 text-sm">
                  <p className="font-display text-xl">Delivering to</p>
                  <address className="mt-2 not-italic leading-relaxed text-ink-soft">
                    {d.fullName}<br />{d.address1}{d.address2 ? `, ${d.address2}` : ''}<br />{d.postalCode} {d.city}<br />{d.country}
                  </address>
                  <p className="mt-2 text-ink-faint">Updates to {d.email}</p>
                </div>
                <div className="rounded-[var(--radius-card)] bg-mist/70 p-5 text-sm">
                  <p className="font-display text-xl">Secret Message</p>
                  {cart.message ? (
                    <p className="mt-2 line-clamp-4 text-ink-soft">“{cart.message.body}”</p>
                  ) : (
                    <p className="mt-2 text-ink-soft">None added. <Link to="/cart" className="underline underline-offset-4">Add one in the cart</Link>, it’s free.</p>
                  )}
                </div>
              </section>
              {cart.message && (
                <details className="rounded-[var(--radius-card)] bg-white/70 p-5 ring-1 ring-linen">
                  <summary className="cursor-pointer text-sm font-medium">See the message as they’ll read it</summary>
                  <MessageSheet message={cart.message} className="mt-4" />
                </details>
              )}
              {placeError && <p role="alert" className="rounded-2xl bg-[#F4DEDA] px-5 py-4 text-sm text-danger">{placeError}</p>}
              <div className="flex flex-wrap items-center gap-4">
                <Button size="lg" onClick={place} loading={placing}>{backend.mode === 'demo' ? 'Place demo order' : 'Place order'}</Button>
                <p className="text-sm text-ink-faint">{demo ? 'No payment will be taken.' : 'You’ll be redirected to payment.'}</p>
              </div>
            </div>
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary />
        </div>
      </div>
    </div>
  )
}
