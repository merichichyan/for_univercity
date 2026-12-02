import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Copy, ExternalLink, Printer } from 'lucide-react'
import { Badge, Button, ButtonLink } from '../components/ui'
import { QrCard, revealUrl } from '../components/secret/SecretParts'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import type { PlaceOrderResult } from '../types'
import { formatPrice } from '../lib/format'
import { useSeo } from '../lib/seo'
import { STATUS_LABEL } from './account/Account'

export default function OrderConfirmation() {
  useSeo({ title: 'Order placed', noindex: true })
  const { orderNumber } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const state = useLocation().state as PlaceOrderResult | null
  // The plain token exists only here, right after checkout. It is never stored in plain text.
  const [url] = useState(() => (state?.secretToken ? revealUrl(state.secretToken) : null))

  if (!state)
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <h1 className="text-5xl">Order {orderNumber}</h1>
        <p className="mt-4 text-ink-soft">Your order details are saved{user ? ' in your account' : ''}.</p>
        <div className="mt-8 flex justify-center gap-2">
          {user && <ButtonLink to="/account/orders">View orders</ButtonLink>}
          <ButtonLink to="/shop" variant="ghost">Keep browsing</ButtonLink>
        </div>
      </div>
    )

  const { order } = state
  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">
      <div className="no-print">
        <Badge tone={order.isDemo ? 'terracotta' : 'lavender'}>{STATUS_LABEL[order.status]}</Badge>
        <h1 className="mt-4 text-5xl sm:text-6xl">Your gift is on its way to being folded.</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          Order {order.orderNumber}, {formatPrice(order.totalCents)}. {order.isDemo ? 'This is a demo order: nothing was charged and nothing will ship.' : `We’ll email ${order.delivery.email} with updates.`}
        </p>
      </div>

      {url ? (
        <section className="mt-12 grid items-center gap-10 rounded-[var(--radius-panel)] bg-mist/60 p-6 sm:p-10 md:grid-cols-[auto_1fr]">
          <div className="print-area flex justify-center">
            <QrCard url={url} recipientName={order.delivery.fullName.split(' ')[0]} />
          </div>
          <div className="no-print">
            <h2 className="text-4xl">Your Secret Message card</h2>
            <p className="mt-3 text-ink-soft">We’ll print this card and pack it in the box. You can also print a copy, or test the reveal yourself.</p>
            <p className="mt-3 text-sm text-ink-faint">Keep this link private. Anyone with it can read the message.{order.isDemo ? ' In demo mode it opens only in this browser.' : ''}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" aria-hidden />Print card</Button>
              <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 bg-white/50 px-6 text-[0.95rem] font-medium hover:border-ink/40"><ExternalLink className="size-4" aria-hidden />Open the reveal</a>
              <Button
                variant="quiet"
                onClick={async () => {
                  await navigator.clipboard.writeText(url)
                  toast('Link copied')
                }}
              >
                <Copy className="size-4" aria-hidden />
                Copy link
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <p className="no-print mt-10 rounded-2xl bg-cream px-5 py-4 text-ink-soft">No Secret Message on this order.</p>
      )}

      <div className="no-print mt-12 flex flex-wrap gap-2">
        {user && <ButtonLink to="/account/orders" variant="ghost">View your orders</ButtonLink>}
        <ButtonLink to="/calendar" variant="ghost">Add their date to Gift Calendar</ButtonLink>
        <Link to="/shop" className="inline-flex h-11 items-center px-4 text-sm underline underline-offset-4">Keep browsing</Link>
      </div>
    </div>
  )
}
