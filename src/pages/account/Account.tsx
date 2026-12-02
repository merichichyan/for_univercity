import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { CalendarDays, Gift, Heart, LayoutDashboard, LogOut, Package, UserRound } from 'lucide-react'
import { Badge, Button, ButtonLink, EmptyState, ErrorNote, Spinner, TextField } from '../../components/ui'
import { ProductCard } from '../../components/product/ProductCard'
import { useAuth } from '../../context/AuthContext'
import { useCatalog } from '../../context/CatalogContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../services/backend'
import type { GiftRecord, Order, OrderStatus, Person } from '../../types'
import { cx, formatDate, formatPrice } from '../../lib/format'
import { useSeo } from '../../lib/seo'

export const STATUS_LABEL: Record<OrderStatus, string> = {
  demo: 'Demo order',
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  preparing: 'Being folded',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
export const statusTone = (s: OrderStatus) => (s === 'delivered' ? 'success' : s === 'cancelled' ? 'danger' : s === 'demo' || s === 'pending_payment' ? 'terracotta' : 'lavender') as 'success'

function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const run = () => {
    setLoading(true)
    setError(null)
    fn()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
      .finally(() => setLoading(false))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(run, deps)
  return { data, error, loading, reload: run }
}

function Profile() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ fullName: user!.fullName, phone: user!.phone ?? '' })
  const [err, setErr] = useState<string>()
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (f.fullName.trim().length < 2) return setErr('Enter your name.')
    setErr(undefined)
    setBusy(true)
    try {
      await backend.updateProfile(f)
      await refresh()
      toast('Profile saved')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="max-w-lg space-y-4" noValidate>
      <h2 className="text-3xl">Profile</h2>
      <TextField label="Name" value={f.fullName} error={err} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
      <TextField label="Email" value={user!.email} disabled hint="Contact us to change your email." />
      <TextField label="Phone" optional type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <Button type="submit" loading={busy}>Save profile</Button>
    </form>
  )
}

function Favorites() {
  const { favorites } = useAuth()
  const { products } = useCatalog()
  const list = products.filter((p) => favorites.includes(p.id))
  return (
    <div>
      <h2 className="text-3xl">Favourite boxes</h2>
      <div className="mt-6">
        {list.length ? (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        ) : (
          <EmptyState icon={<Heart className="size-8" />} title="No favourites yet" body="Tap the heart on any box to keep it here." action={<ButtonLink to="/shop">Browse boxes</ButtonLink>} />
        )}
      </div>
    </div>
  )
}

function Orders() {
  const { data, error, loading, reload } = useAsync(() => backend.listMyOrders())
  return (
    <div>
      <h2 className="text-3xl">Orders</h2>
      <div className="mt-6 space-y-4">
        {loading ? <Spinner /> : error ? <ErrorNote onRetry={reload}>{error}</ErrorNote> : !data?.length ? (
          <EmptyState icon={<Package className="size-8" />} title="No orders yet" body="When you send a box, you’ll be able to follow it here." action={<ButtonLink to="/shop">Find a box</ButtonLink>} />
        ) : (
          data.map((o: Order) => (
            <article key={o.id} className="rounded-[var(--radius-card)] bg-white/70 p-5 ring-1 ring-linen">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-sm text-ink-faint">{formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {o.hasSecretMessage && <Badge tone="lavender">Secret Message</Badge>}
                  <Badge tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Badge>
                </div>
              </div>
              <ul className="mt-4 space-y-1 border-t border-dashed border-sand pt-3 text-sm">
                {o.items.map((i, k) => (
                  <li key={k} className="flex justify-between gap-3"><span>{i.quantity} × {i.productName}</span><span className="tabular-nums text-ink-soft">{formatPrice(i.unitPriceCents * i.quantity)}</span></li>
                ))}
              </ul>
              <p className="mt-3 text-right font-medium tabular-nums">Total {formatPrice(o.totalCents)}</p>
            </article>
          ))
        )}
      </div>
    </div>
  )
}

function History() {
  const { data, error, loading, reload } = useAsync(async () => {
    const [g, p] = await Promise.all([backend.listGifts(), backend.listPeople()])
    return { gifts: g as GiftRecord[], people: p as Person[] }
  })
  return (
    <div>
      <h2 className="text-3xl">Gift history</h2>
      <p className="mt-2 text-ink-soft">Gifts you’ve noted in your Gift Calendar.</p>
      <div className="mt-6">
        {loading ? <Spinner /> : error ? <ErrorNote onRetry={reload}>{error}</ErrorNote> : !data?.gifts.length ? (
          <EmptyState icon={<Gift className="size-8" />} title="Nothing noted yet" body="Note what you gave and how it landed, so next year is easier." action={<ButtonLink to="/calendar">Open Gift Calendar</ButtonLink>} />
        ) : (
          <ul className="rounded-[var(--radius-card)] bg-white/70 ring-1 ring-linen">
            {data.gifts.map((g) => (
              <li key={g.id} className="flex flex-wrap justify-between gap-3 border-b border-dashed border-sand px-5 py-4 last:border-0">
                <div>
                  <p className="font-medium">{g.description}</p>
                  <p className="text-sm text-ink-soft">{[data.people.find((p) => p.id === g.personId)?.name, g.occasion].filter(Boolean).join(', ')}{g.notes ? `. ${g.notes}` : ''}</p>
                </div>
                <span className="text-sm text-ink-faint">{formatDate(g.givenOn)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function People() {
  const { data, error, loading, reload } = useAsync(async () => ({ people: await backend.listPeople(), dates: await backend.listDates() }))
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">Saved people and dates</h2>
        <ButtonLink to="/calendar" variant="ghost" size="sm">Manage in Gift Calendar</ButtonLink>
      </div>
      <div className="mt-6">
        {loading ? <Spinner /> : error ? <ErrorNote onRetry={reload}>{error}</ErrorNote> : !data?.people.length ? (
          <EmptyState icon={<CalendarDays className="size-8" />} title="No one saved yet" body="Add the people you buy for and their important dates." action={<ButtonLink to="/calendar">Open Gift Calendar</ButtonLink>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {data.people.map((p) => (
              <div key={p.id} className="rounded-[var(--radius-card)] bg-cream/70 p-5">
                <p className="font-display text-2xl">{p.name}</p>
                <p className="text-sm text-ink-soft">{p.relationship}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {data.dates.filter((d) => d.personId === p.id).map((d) => (
                    <li key={d.id} className="flex justify-between"><span>{d.title}</span><span className="text-ink-faint">{formatDate(d.date, { day: 'numeric', month: 'long' })}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Account() {
  useSeo({ title: 'Your account', noindex: true })
  const { user, signOut } = useAuth()
  const nav = useNavigate()
  const tabs = [
    { to: '', label: 'Profile', icon: UserRound },
    { to: 'people', label: 'People and dates', icon: CalendarDays },
    { to: 'history', label: 'Gift history', icon: Gift },
    { to: 'favorites', label: 'Favourites', icon: Heart },
    { to: 'orders', label: 'Orders', icon: Package },
  ]
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <h1 className="text-5xl">Hello, {user!.fullName.split(' ')[0]}</h1>
      <p className="mt-2 text-ink-soft">{user!.email}</p>
      <div className="mt-10 grid gap-10 md:grid-cols-[220px_1fr]">
        <nav aria-label="Account" className="flex gap-1 overflow-x-auto md:flex-col">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink key={label} to={to} end className={({ isActive }) => cx('flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm', isActive ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5')}>
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          ))}
          {user!.role === 'admin' && (
            <Link to="/admin" className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm text-lavender-deep hover:bg-mist">
              <LayoutDashboard className="size-4" aria-hidden />
              Admin dashboard
            </Link>
          )}
          <button
            onClick={async () => {
              await signOut()
              nav('/')
            }}
            className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-left text-sm text-ink-soft hover:bg-ink/5"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </nav>
        <div>
          <Routes>
            <Route index element={<Profile />} />
            <Route path="people" element={<People />} />
            <Route path="history" element={<History />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="orders" element={<Orders />} />
            <Route path="*" element={<Navigate to="/account" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
