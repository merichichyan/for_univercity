import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { BarChart3, Eye, EyeOff, Mail, Package, Pencil, Plus, Shapes, Trash2, Users } from 'lucide-react'
import { Badge, Button, EmptyState, ErrorNote, Modal, SelectField, Spinner, TextArea, TextField } from '../../components/ui'
import { ProductArt, THEMES } from '../../components/art/papercraft'
import { useCatalog } from '../../context/CatalogContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../services/backend'
import { CATEGORIES, OCCASION_LABELS } from '../../data/products'
import type { AdminCustomer, AdminSecretMessage, ArtKey, Occasion, Order, OrderStatus, Product, ProductCategory, SalesStats } from '../../types'
import { cx, formatDate, formatPrice } from '../../lib/format'
import { useSeo } from '../../lib/seo'
import { STATUS_LABEL, statusTone } from '../account/Account'

function useLoad<T>(fn: () => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })
  const load = () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((e) => setState({ data: null, error: e instanceof Error ? e.message : 'Could not load.', loading: false }))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [])
  return { ...state, reload: load }
}

const Th = ({ children, right }: { children?: ReactNode; right?: boolean }) => <th className={cx('px-4 py-3 text-xs font-medium text-ink-faint', right ? 'text-right' : 'text-left')}>{children}</th>
const Td = ({ children, right, className }: { children: ReactNode; right?: boolean; className?: string }) => <td className={cx('px-4 py-3.5 text-sm', right && 'text-right tabular-nums', className)}>{children}</td>

function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] bg-white/80 ring-1 ring-linen">
      <table className="w-full min-w-[640px]">
        <thead className="border-b border-linen">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-dashed divide-sand">{children}</tbody>
      </table>
    </div>
  )
}

/* ── Overview ─────────────────────────────────────────────────────────── */

function Overview() {
  const { data, error, loading, reload } = useLoad<SalesStats>(() => backend.admin.stats())
  if (loading) return <Spinner />
  if (error || !data) return <ErrorNote onRetry={reload}>{error}</ErrorNote>
  const max = Math.max(1, ...data.revenueByDay.map((d) => d.cents))
  const tiles = [
    ['Revenue', formatPrice(data.revenueCents)],
    ['Orders', String(data.orders)],
    ['Average order', formatPrice(data.averageOrderCents)],
    ['Secret Messages', String(data.secretMessages)],
    ['Customers', String(data.customers)],
  ]
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {tiles.map(([k, v]) => (
          <div key={k} className="rounded-[var(--radius-card)] bg-white/80 p-5 ring-1 ring-linen">
            <p className="text-sm text-ink-faint">{k}</p>
            <p className="mt-2 font-display text-3xl tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[var(--radius-card)] bg-white/80 p-6 ring-1 ring-linen" aria-labelledby="rev">
          <h2 id="rev" className="font-display text-2xl">Revenue, last 14 days</h2>
          <div className="mt-6 flex h-48 items-end gap-1.5" role="img" aria-label={`Daily revenue for the last 14 days, highest day ${formatPrice(max)}`}>
            {data.revenueByDay.map((d) => (
              <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
                <div className="rounded-t-md bg-lavender transition-colors group-hover:bg-lavender-deep" style={{ height: `${Math.max(2, (d.cents / max) * 100)}%` }} />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] text-paper group-hover:block">{formatPrice(d.cents)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-ink-faint">
            <span>{formatDate(data.revenueByDay[0]?.date ?? '', { day: 'numeric', month: 'short' })}</span>
            <span>Today</span>
          </div>
        </section>
        <section className="rounded-[var(--radius-card)] bg-white/80 p-6 ring-1 ring-linen" aria-labelledby="top">
          <h2 id="top" className="font-display text-2xl">Top boxes</h2>
          <ol className="mt-4 space-y-3">
            {data.topProducts.map((t, i) => (
              <li key={t.productId} className="flex items-center justify-between gap-3 text-sm">
                <span><span className="mr-3 text-ink-faint">{i + 1}</span>{t.name}</span>
                <span className="tabular-nums text-ink-soft">{t.units} sold</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

/* ── Products ─────────────────────────────────────────────────────────── */

const blankProduct = (): Product => ({
  id: '',
  slug: '',
  name: '',
  tagline: '',
  description: '',
  priceCents: 5000,
  category: 'Celebrations',
  tags: [],
  occasions: ['birthday'],
  mainGift: { title: '', description: '', details: [] },
  papercraft: { figure: '', pieces: 20, assemblyMinutes: 30, difficulty: 'Relaxed', description: '', includes: ['Pre-scored sheets', 'Fold guide'] },
  special: '',
  personalization: [{ id: 'gift-tag', label: 'Name on the gift tag', type: 'text', maxLength: 24 }],
  art: 'cat',
  featured: false,
  active: true,
  stock: 0,
})

const slugify = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

function ProductForm({ initial, onDone }: { initial: Product; onDone: () => void }) {
  const toast = useToast()
  const [p, setP] = useState<Product>(initial)
  const [price, setPrice] = useState((initial.priceCents / 100).toFixed(2))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const up = (patch: Partial<Product>) => setP((x) => ({ ...x, ...patch }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const slug = p.slug || slugify(p.name)
    if (!p.name.trim()) errs.name = 'Add a name.'
    if (!/^[a-z0-9-]+$/.test(slug)) errs.slug = 'Use lowercase letters, numbers and dashes.'
    const cents = Math.round(Number(price) * 100)
    if (!Number.isFinite(cents) || cents <= 0) errs.price = 'Enter a price above 0.'
    if (!p.mainGift.title.trim()) errs.mainGift = 'Describe the main gift; it is what customers are buying.'
    if (!p.papercraft.figure.trim()) errs.figure = 'Name the papercraft figure.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await backend.admin.saveProduct({ ...p, slug, priceCents: cents })
      toast(initial.id ? 'Product saved' : 'Product added')
      onDone()
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not save.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <fieldset className="space-y-4">
        <legend className="mb-1 font-display text-xl">Basics</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Name" value={p.name} error={errors.name} onChange={(e) => up({ name: e.target.value })} />
          <TextField label="URL slug" placeholder={slugify(p.name) || 'cat-box'} value={p.slug} error={errors.slug} onChange={(e) => up({ slug: e.target.value })} />
        </div>
        <TextField label="Tagline" value={p.tagline} onChange={(e) => up({ tagline: e.target.value })} />
        <TextArea label="Description" rows={3} value={p.description} onChange={(e) => up({ description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Price (USD)" inputMode="decimal" value={price} error={errors.price} onChange={(e) => setPrice(e.target.value)} />
          <TextField label="Stock" type="number" min={0} value={String(p.stock)} onChange={(e) => up({ stock: Math.max(0, Number(e.target.value)) })} />
          <SelectField label="Category" value={p.category} onChange={(e) => up({ category: e.target.value as ProductCategory })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </SelectField>
          <SelectField label="Illustration" value={p.art} onChange={(e) => up({ art: e.target.value as ArtKey })}>
            {(Object.keys(THEMES) as ArtKey[]).map((a) => <option key={a}>{a}</option>)}
          </SelectField>
        </div>
        <TextField label="Interest tags" hint="Comma-separated. Used by the Gift Detective to match people." value={p.tags.join(', ')} onChange={(e) => up({ tags: e.target.value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean) })} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Occasions</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(OCCASION_LABELS) as Occasion[]).map((o) => {
              const on = p.occasions.includes(o)
              return (
                <button key={o} type="button" aria-pressed={on} onClick={() => up({ occasions: on ? p.occasions.filter((x) => x !== o) : [...p.occasions, o] })} className={cx('rounded-full border px-3 py-1 text-xs', on ? 'border-ink bg-ink text-paper' : 'border-linen text-ink-soft')}>
                  {OCCASION_LABELS[o]}
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="flex gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#6F6396]" checked={p.active} onChange={(e) => up({ active: e.target.checked })} />Visible in shop</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#6F6396]" checked={p.featured} onChange={(e) => up({ featured: e.target.checked })} />Featured on homepage</label>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-dashed border-sand pt-6">
        <legend className="mb-1 font-display text-xl">Main gift</legend>
        <TextField label="Main gift" value={p.mainGift.title} error={errors.mainGift} onChange={(e) => up({ mainGift: { ...p.mainGift, title: e.target.value } })} />
        <TextArea label="Main gift description" rows={2} value={p.mainGift.description} onChange={(e) => up({ mainGift: { ...p.mainGift, description: e.target.value } })} />
        <TextArea label="Details" hint="One per line." rows={3} value={p.mainGift.details.join('\n')} onChange={(e) => up({ mainGift: { ...p.mainGift, details: lines(e.target.value) } })} />
      </fieldset>

      <fieldset className="space-y-4 border-t border-dashed border-sand pt-6">
        <legend className="mb-1 font-display text-xl">Papercraft</legend>
        <div className="grid gap-4 sm:grid-cols-4">
          <TextField label="Figure" value={p.papercraft.figure} error={errors.figure} onChange={(e) => up({ papercraft: { ...p.papercraft, figure: e.target.value } })} />
          <TextField label="Pieces" type="number" min={1} value={String(p.papercraft.pieces)} onChange={(e) => up({ papercraft: { ...p.papercraft, pieces: Number(e.target.value) } })} />
          <TextField label="Minutes" type="number" min={5} value={String(p.papercraft.assemblyMinutes)} onChange={(e) => up({ papercraft: { ...p.papercraft, assemblyMinutes: Number(e.target.value) } })} />
        </div>
        <SelectField label="Difficulty" value={p.papercraft.difficulty} onChange={(e) => up({ papercraft: { ...p.papercraft, difficulty: e.target.value as Product['papercraft']['difficulty'] } })}>
          <option>Easy</option>
          <option>Relaxed</option>
          <option>Involved</option>
        </SelectField>
        <TextArea label="What they’ll assemble" rows={2} value={p.papercraft.description} onChange={(e) => up({ papercraft: { ...p.papercraft, description: e.target.value } })} />
        <TextArea label="Pieces included" hint="One per line." rows={3} value={p.papercraft.includes.join('\n')} onChange={(e) => up({ papercraft: { ...p.papercraft, includes: lines(e.target.value) } })} />
        <TextField label="What makes it special" value={p.special} onChange={(e) => up({ special: e.target.value })} />
      </fieldset>

      {errors.form && <ErrorNote>{errors.form}</ErrorNote>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="quiet" onClick={onDone}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial.id ? 'Save product' : 'Add product'}</Button>
      </div>
    </form>
  )
}

function Products() {
  const toast = useToast()
  const catalog = useCatalog()
  const { data, error, loading, reload } = useLoad(() => backend.listProducts({ includeInactive: true }))
  const [editing, setEditing] = useState<Product | null>(null)
  const refresh = () => {
    reload()
    catalog.reload()
  }
  return (
    <div>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setEditing(blankProduct())}><Plus className="size-4" aria-hidden />Add product</Button>
      </div>
      {loading ? <Spinner /> : error ? <ErrorNote onRetry={reload}>{error}</ErrorNote> : !data?.length ? (
        <EmptyState title="No products yet" action={<Button onClick={() => setEditing(blankProduct())}>Add product</Button>} />
      ) : (
        <Table head={<><Th>Product</Th><Th>Category</Th><Th right>Price</Th><Th right>Stock</Th><Th>Status</Th><Th right><span className="sr-only">Actions</span></Th></>}>
          {data.map((p) => (
            <tr key={p.id}>
              <Td>
                <div className="flex items-center gap-3">
                  <ProductArt art={p.art} title="" className="size-11 rounded-lg" />
                  <div><p className="font-medium">{p.name}</p><p className="text-xs text-ink-faint">{p.mainGift.title}</p></div>
                </div>
              </Td>
              <Td>{p.category}</Td>
              <Td right>{formatPrice(p.priceCents)}</Td>
              <Td right className={p.stock < 10 ? 'text-terracotta' : ''}>{p.stock}</Td>
              <Td>
                <div className="flex gap-1.5">
                  <Badge tone={p.active ? 'success' : 'neutral'}>{p.active ? 'Live' : 'Hidden'}</Badge>
                  {p.featured && <Badge tone="lavender">Featured</Badge>}
                </div>
              </Td>
              <Td right>
                <div className="flex justify-end gap-1">
                  <button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></button>
                  <button
                    className="rounded-full p-2 hover:bg-danger/10 hover:text-danger"
                    aria-label={`Delete ${p.name}`}
                    onClick={async () => {
                      if (!window.confirm(`Delete ${p.name}? Past orders keep their line items.`)) return
                      await backend.admin.deleteProduct(p.id)
                      toast(`Deleted ${p.name}`)
                      refresh()
                    }}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.name}` : 'Add product'} wide>
        {editing && <ProductForm initial={editing} onDone={() => { setEditing(null); refresh() }} />}
      </Modal>
    </div>
  )
}

/* ── Orders ───────────────────────────────────────────────────────────── */

function Orders() {
  const toast = useToast()
  const { data, error, loading, reload } = useLoad<Order[]>(() => backend.admin.listOrders())
  const [filter, setFilter] = useState<OrderStatus | ''>('')
  if (loading) return <Spinner />
  if (error || !data) return <ErrorNote onRetry={reload}>{error}</ErrorNote>
  const list = data.filter((o) => !filter || o.status === filter)
  return (
    <div>
      <div className="mb-5 flex justify-end">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-ink-soft">Status</span>
          <select className="input-base h-9 w-auto py-1 text-sm" value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | '')}>
            <option value="">All</option>
            {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
      </div>
      {!list.length ? <EmptyState title="No orders with this status" /> : (
        <Table head={<><Th>Order</Th><Th>Customer</Th><Th>Items</Th><Th right>Total</Th><Th>Status</Th></>}>
          {list.map((o) => (
            <tr key={o.id}>
              <Td>
                <p className="font-medium">{o.orderNumber}</p>
                <p className="text-xs text-ink-faint">{formatDate(o.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              </Td>
              <Td>
                <p>{o.delivery.fullName}</p>
                <p className="text-xs text-ink-faint">{o.delivery.city}, {o.delivery.country}</p>
              </Td>
              <Td>
                {o.items.map((i) => `${i.quantity}× ${i.productName.replace('The ', '')}`).join(', ')}
                {o.hasSecretMessage && <Mail className="ml-2 inline size-3.5 text-lavender-deep" aria-label="Has Secret Message" />}
              </Td>
              <Td right>{formatPrice(o.totalCents)}</Td>
              <Td>
                <label className="sr-only" htmlFor={`st-${o.id}`}>Status for {o.orderNumber}</label>
                <select
                  id={`st-${o.id}`}
                  value={o.status}
                  onChange={async (e) => {
                    await backend.admin.updateOrderStatus(o.id, e.target.value as OrderStatus)
                    toast(`${o.orderNumber}: ${STATUS_LABEL[e.target.value as OrderStatus]}`)
                    reload()
                  }}
                  className={cx('rounded-full border-0 py-1 pl-3 pr-7 text-xs font-medium', { success: 'bg-[#E3EDE4] text-success', danger: 'bg-[#F4DEDA] text-danger', terracotta: 'bg-blush text-terracotta-deep', lavender: 'bg-mist text-lavender-deep' }[statusTone(o.status) as string])}
                >
                  {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  )
}

/* ── Customers ────────────────────────────────────────────────────────── */

function Customers() {
  const { data, error, loading, reload } = useLoad<AdminCustomer[]>(() => backend.admin.listCustomers())
  if (loading) return <Spinner />
  if (error || !data) return <ErrorNote onRetry={reload}>{error}</ErrorNote>
  return !data.length ? <EmptyState title="No customers yet" /> : (
    <Table head={<><Th>Customer</Th><Th>Joined</Th><Th right>Orders</Th><Th right>Total spent</Th></>}>
      {data.map((c) => (
        <tr key={c.id}>
          <Td><p className="font-medium">{c.fullName}</p><p className="text-xs text-ink-faint">{c.email}</p></Td>
          <Td>{formatDate(c.joinedAt)}</Td>
          <Td right>{c.orders}</Td>
          <Td right>{formatPrice(c.totalSpentCents)}</Td>
        </tr>
      ))}
    </Table>
  )
}

/* ── Secret Messages ──────────────────────────────────────────────────── */

function Messages() {
  const toast = useToast()
  const { data, error, loading, reload } = useLoad<AdminSecretMessage[]>(() => backend.admin.listMessages())
  const [shown, setShown] = useState<string | null>(null)
  if (loading) return <Spinner />
  if (error || !data) return <ErrorNote onRetry={reload}>{error}</ErrorNote>
  return (
    <div>
      <p className="mb-5 max-w-2xl text-sm text-ink-soft">Message text is private. Open a preview only when a customer asks for help. Links can’t be recovered from here: only a hash of each link is stored.</p>
      {!data.length ? <EmptyState title="No Secret Messages yet" /> : (
        <Table head={<><Th>Order</Th><Th>From → To</Th><Th>Type</Th><Th right>Opens</Th><Th>First opened</Th><Th>Status</Th><Th right><span className="sr-only">Actions</span></Th></>}>
          {data.map((m) => (
            <tr key={m.id}>
              <Td>
                <p className="font-medium">{m.orderNumber}</p>
                {shown === m.id && <p className="mt-1 max-w-56 text-xs italic text-ink-soft">“{m.bodyPreview}…”</p>}
              </Td>
              <Td>{m.senderName} → {m.recipientName || 'Unnamed'}</Td>
              <Td><Badge>{m.kind}</Badge></Td>
              <Td right>{m.viewCount}</Td>
              <Td>{m.firstViewedAt ? formatDate(m.firstViewedAt, { day: 'numeric', month: 'short' }) : <span className="text-ink-faint">Not yet</span>}</Td>
              <Td><Badge tone={m.revoked ? 'danger' : 'success'}>{m.revoked ? 'Withdrawn' : 'Active'}</Badge></Td>
              <Td right>
                <div className="flex justify-end gap-1">
                  <button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setShown(shown === m.id ? null : m.id)} aria-label={shown === m.id ? 'Hide preview' : 'Show preview'}>{shown === m.id ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                  <Button
                    size="sm"
                    variant={m.revoked ? 'ghost' : 'danger'}
                    onClick={async () => {
                      await backend.admin.setMessageRevoked(m.id, !m.revoked)
                      toast(m.revoked ? 'Message restored' : 'Message withdrawn')
                      reload()
                    }}
                  >
                    {m.revoked ? 'Restore' : 'Withdraw'}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  )
}

export default function Admin() {
  useSeo({ title: 'Admin', noindex: true })
  const tabs = [
    { to: '', label: 'Overview', icon: BarChart3 },
    { to: 'products', label: 'Products', icon: Shapes },
    { to: 'orders', label: 'Orders', icon: Package },
    { to: 'customers', label: 'Customers', icon: Users },
    { to: 'messages', label: 'Secret Messages', icon: Mail },
  ]
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl">Studio dashboard</h1>
        {backend.mode === 'demo' && <Badge tone="terracotta">Demo data</Badge>}
      </div>
      <nav aria-label="Admin" className="mt-8 flex gap-1 overflow-x-auto border-b border-linen pb-3">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={label} to={to} end className={({ isActive }) => cx('flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm', isActive ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5')}>
            <Icon className="size-4" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-8">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="customers" element={<Customers />} />
          <Route path="messages" element={<Messages />} />
        </Routes>
      </div>
    </div>
  )
}
