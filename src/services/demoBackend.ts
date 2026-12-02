/**
 * DEMO BACKEND — runs entirely in the browser (localStorage).
 * It exists so the full product can be explored before Supabase is configured.
 * It is NOT secure storage: passwords are hashed client-side only to avoid
 * storing them in plain text, and anyone with access to the browser can read the data.
 * The UI shows a "Demo mode" banner whenever this backend is active.
 */
import type { Backend } from './backend'
import { BackendError, orderNumber, shippingFor } from './shared'
import { SAMPLE_PRODUCTS } from '../data/products'
import type {
  GiftRecord,
  ImportantDate,
  Order,
  Person,
  Product,
  RevealMessage,
  SecretMessageDraft,
  UserProfile,
} from '../types'
import { secureToken, sha256, toYmd, uid } from '../lib/format'

const KEY = 'gd:demo-db:v1'

interface StoredUser extends UserProfile {
  passwordHash: string
}
interface StoredMessage extends SecretMessageDraft {
  id: string
  orderId: string
  orderNumber: string
  tokenHash: string
  mediaUrl: string | null
  viewCount: number
  firstViewedAt: string | null
  revoked: boolean
  createdAt: string
}
interface DB {
  users: StoredUser[]
  sessionUserId: string | null
  products: Product[]
  people: Record<string, Person[]>
  dates: Record<string, ImportantDate[]>
  gifts: Record<string, GiftRecord[]>
  favorites: Record<string, string[]>
  orders: Order[]
  messages: StoredMessage[]
}

export const DEMO_ACCOUNTS = {
  customer: { email: 'ani@giftdetective.demo', password: 'giftdemo' },
  admin: { email: 'admin@giftdetective.demo', password: 'admindemo' },
}

function daysFromToday(offset: number, yearsBack = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  d.setFullYear(d.getFullYear() - yearsBack)
  return toYmd(d)
}

async function seed(): Promise<DB> {
  const now = new Date().toISOString()
  const ani: StoredUser = {
    id: 'u-ani',
    email: DEMO_ACCOUNTS.customer.email,
    fullName: 'Ani Petrosyan',
    phone: '',
    role: 'customer',
    createdAt: daysFromToday(-60) + 'T10:00:00.000Z',
    passwordHash: await sha256(DEMO_ACCOUNTS.customer.password),
  }
  const admin: StoredUser = {
    id: 'u-admin',
    email: DEMO_ACCOUNTS.admin.email,
    fullName: 'Studio Admin',
    role: 'admin',
    createdAt: daysFromToday(-200) + 'T10:00:00.000Z',
    passwordHash: await sha256(DEMO_ACCOUNTS.admin.password),
  }
  const sampleCustomers: StoredUser[] = [
    ['u-lena', 'lena.k@example.com', 'Lena Kovac'],
    ['u-marc', 'marc.d@example.com', 'Marc Dubois'],
    ['u-sara', 'sara.n@example.com', 'Sara Nilsson'],
  ].map(([id, email, fullName], i) => ({
    id,
    email,
    fullName,
    role: 'customer' as const,
    createdAt: daysFromToday(-40 + i * 7) + 'T10:00:00.000Z',
    passwordHash: '',
  }))

  const people: Person[] = [
    { id: 'pp-mariam', name: 'Mariam', relationship: 'Best friend', interests: ['art', 'cats', 'tea'], notes: 'Draws in a sketchbook on the metro. Allergic to lilies.', createdAt: now },
    { id: 'pp-davit', name: 'Davit', relationship: 'Partner', interests: ['music', 'stars', 'travel'], notes: 'Loves old vinyl and night walks.', createdAt: now },
    { id: 'pp-mum', name: 'Mum', relationship: 'Mother', interests: ['flowers', 'photos', 'family'], createdAt: now },
  ]
  const dates: ImportantDate[] = [
    { id: 'dd-1', personId: 'pp-mariam', title: "Mariam's birthday", type: 'birthday', date: daysFromToday(9, 25), recurring: true, remindDaysBefore: 14 },
    { id: 'dd-2', personId: 'pp-davit', title: 'Anniversary with Davit', type: 'anniversary', date: daysFromToday(26, 3), recurring: true, remindDaysBefore: 21, notes: 'Third year — paper anniversary was year one.' },
    { id: 'dd-3', personId: 'pp-mum', title: "Mum's birthday", type: 'birthday', date: daysFromToday(71, 58), recurring: true, remindDaysBefore: 14 },
  ]
  const gifts: GiftRecord[] = [
    { id: 'gg-1', personId: 'pp-mariam', description: 'Watercolour travel set', occasion: 'Birthday', givenOn: daysFromToday(-356), notes: 'She uses it every weekend.' },
    { id: 'gg-2', personId: 'pp-davit', description: 'Concert tickets', occasion: 'Anniversary', givenOn: daysFromToday(-339) },
  ]

  const products = structuredClone(SAMPLE_PRODUCTS)
  const byId = Object.fromEntries(products.map((p) => [p.id, p]))
  const mk = (userId: string, name: string, email: string, daysAgo: number, lines: [string, number][], msg: boolean): Order => {
    const items = lines.map(([pid, q]) => ({ productId: pid, productName: byId[pid].name, unitPriceCents: byId[pid].priceCents, quantity: q, personalization: {} }))
    const subtotal = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0)
    const ship = shippingFor(subtotal)
    return {
      id: uid('o-'),
      orderNumber: orderNumber(),
      userId,
      status: daysAgo > 6 ? 'delivered' : daysAgo > 2 ? 'shipped' : 'preparing',
      items,
      subtotalCents: subtotal,
      shippingCents: ship,
      totalCents: subtotal + ship,
      delivery: { fullName: name, email, phone: '', address1: '12 Sample Street', city: 'Sample City', postalCode: '0001', country: 'Armenia' },
      hasSecretMessage: msg,
      isDemo: true,
      createdAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    }
  }
  const orders: Order[] = [
    mk('u-ani', 'Ani Petrosyan', ani.email, 21, [['p-memory', 1]], true),
    mk('u-lena', 'Lena Kovac', 'lena.k@example.com', 12, [['p-cat', 1], ['p-crane', 1]], true),
    mk('u-marc', 'Marc Dubois', 'marc.d@example.com', 9, [['p-surprise', 1]], true),
    mk('u-sara', 'Sara Nilsson', 'sara.n@example.com', 6, [['p-bloom', 2]], false),
    mk('u-lena', 'Lena Kovac', 'lena.k@example.com', 4, [['p-moon', 1]], true),
    mk('u-marc', 'Marc Dubois', 'marc.d@example.com', 2, [['p-owl', 1], ['p-whale', 1]], false),
    mk('u-sara', 'Sara Nilsson', 'sara.n@example.com', 1, [['p-cat', 1]], true),
  ]
  const messages: StoredMessage[] = []
  for (const o of orders.filter((o) => o.hasSecretMessage)) {
    messages.push({
      id: uid('m-'),
      orderId: o.id,
      orderNumber: o.orderNumber,
      tokenHash: await sha256(secureToken()),
      kind: 'text',
      senderName: o.delivery.fullName.split(' ')[0],
      recipientName: 'Someone special',
      body: 'A sample message created with the demo data.',
      theme: 'lavender',
      mediaUrl: null,
      viewCount: o.status === 'delivered' ? 1 : 0,
      firstViewedAt: o.status === 'delivered' ? o.createdAt : null,
      revoked: false,
      createdAt: o.createdAt,
    })
  }

  return {
    users: [ani, admin, ...sampleCustomers],
    sessionUserId: null,
    products,
    people: { 'u-ani': people },
    dates: { 'u-ani': dates },
    gifts: { 'u-ani': gifts },
    favorites: { 'u-ani': ['p-cat', 'p-moon'] },
    orders,
    messages,
  }
}

let cache: DB | null = null
let loading: Promise<DB> | null = null

async function db(): Promise<DB> {
  if (cache) return cache
  if (!loading) {
    loading = (async () => {
      try {
        const raw = localStorage.getItem(KEY)
        if (raw) return (cache = JSON.parse(raw) as DB)
      } catch {
        /* storage unavailable or corrupt: start fresh */
      }
      cache = await seed()
      persist()
      return cache
    })()
  }
  return loading
}

function persist() {
  try {
    if (cache) localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* private mode / quota: keep working in memory */
  }
}

const listeners = new Set<(u: UserProfile | null) => void>()
const strip = (u: StoredUser | undefined | null): UserProfile | null => {
  if (!u) return null
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash: _ph, ...rest } = u
  return rest
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

async function requireUser() {
  const d = await db()
  const u = d.users.find((x) => x.id === d.sessionUserId)
  if (!u) throw new BackendError('Please sign in to continue.')
  return { d, u }
}
async function requireAdmin() {
  const r = await requireUser()
  if (r.u.role !== 'admin') throw new BackendError('This area is for Gift Detective admins.')
  return r
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id)
  if (i >= 0) list[i] = item
  else list.unshift(item)
  return item
}

export function createDemoBackend(): Backend {
  const notify = async () => {
    const d = await db()
    const u = strip(d.users.find((x) => x.id === d.sessionUserId))
    listeners.forEach((cb) => cb(u))
  }

  return {
    mode: 'demo',

    async getCurrentUser() {
      const d = await db()
      return strip(d.users.find((x) => x.id === d.sessionUserId))
    },
    async signUp({ fullName, email, password }) {
      await wait()
      const d = await db()
      const e = email.trim().toLowerCase()
      if (d.users.some((u) => u.email === e)) throw new BackendError('An account with this email already exists. Try signing in.')
      const user: StoredUser = { id: uid('u-'), email: e, fullName: fullName.trim(), role: 'customer', createdAt: new Date().toISOString(), passwordHash: await sha256(password) }
      d.users.push(user)
      d.sessionUserId = user.id
      persist()
      await notify()
      return strip(user)!
    },
    async signIn({ email, password }) {
      await wait()
      const d = await db()
      const u = d.users.find((x) => x.email === email.trim().toLowerCase())
      if (!u || !u.passwordHash || u.passwordHash !== (await sha256(password))) throw new BackendError('That email and password don’t match an account.')
      d.sessionUserId = u.id
      persist()
      await notify()
      return strip(u)!
    },
    async signOut() {
      const d = await db()
      d.sessionUserId = null
      persist()
      await notify()
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async updateProfile(patch) {
      const { u } = await requireUser()
      if (patch.fullName !== undefined) u.fullName = patch.fullName.trim()
      if (patch.phone !== undefined) u.phone = patch.phone.trim()
      persist()
      await notify()
      return strip(u)!
    },

    async listProducts(opts) {
      await wait(150)
      const d = await db()
      return d.products.filter((p) => opts?.includeInactive || p.active)
    },
    async getProductBySlug(slug) {
      await wait(120)
      const d = await db()
      return d.products.find((p) => p.slug === slug && p.active) ?? null
    },

    async listFavoriteIds() {
      const d = await db()
      return d.favorites[d.sessionUserId ?? ''] ?? []
    },
    async toggleFavorite(productId) {
      const { d, u } = await requireUser()
      const cur = new Set(d.favorites[u.id] ?? [])
      if (cur.has(productId)) cur.delete(productId)
      else cur.add(productId)
      d.favorites[u.id] = [...cur]
      persist()
      return d.favorites[u.id]
    },

    async listPeople() {
      const { d, u } = await requireUser()
      return d.people[u.id] ?? []
    },
    async savePerson(p) {
      const { d, u } = await requireUser()
      const list = (d.people[u.id] ??= [])
      const existing = list.find((x) => x.id === p.id)
      const saved = upsert(list, { ...p, id: p.id ?? uid('pp-'), createdAt: existing?.createdAt ?? new Date().toISOString() } as Person)
      persist()
      return saved
    },
    async deletePerson(id) {
      const { d, u } = await requireUser()
      d.people[u.id] = (d.people[u.id] ?? []).filter((x) => x.id !== id)
      d.dates[u.id] = (d.dates[u.id] ?? []).map((x) => (x.personId === id ? { ...x, personId: null } : x))
      d.gifts[u.id] = (d.gifts[u.id] ?? []).map((x) => (x.personId === id ? { ...x, personId: null } : x))
      persist()
    },
    async listDates() {
      const { d, u } = await requireUser()
      return d.dates[u.id] ?? []
    },
    async saveDate(dt) {
      const { d, u } = await requireUser()
      const saved = upsert((d.dates[u.id] ??= []), { ...dt, id: dt.id ?? uid('dd-') } as ImportantDate)
      persist()
      return saved
    },
    async deleteDate(id) {
      const { d, u } = await requireUser()
      d.dates[u.id] = (d.dates[u.id] ?? []).filter((x) => x.id !== id)
      persist()
    },
    async listGifts() {
      const { d, u } = await requireUser()
      return d.gifts[u.id] ?? []
    },
    async saveGift(g) {
      const { d, u } = await requireUser()
      const saved = upsert((d.gifts[u.id] ??= []), { ...g, id: g.id ?? uid('gg-') } as GiftRecord)
      persist()
      return saved
    },
    async deleteGift(id) {
      const { d, u } = await requireUser()
      d.gifts[u.id] = (d.gifts[u.id] ?? []).filter((x) => x.id !== id)
      persist()
    },

    async placeOrder({ items, delivery, secretMessage }) {
      await wait(700)
      const d = await db()
      if (!items.length) throw new BackendError('Your cart is empty.')
      // Prices come from the catalogue, never from the client cart.
      const lines = items.map((i) => {
        const p = d.products.find((x) => x.id === i.productId && x.active)
        if (!p) throw new BackendError('One of the boxes in your cart is no longer available.')
        return { productId: p.id, productName: p.name, unitPriceCents: p.priceCents, quantity: Math.max(1, Math.min(10, i.quantity)), personalization: i.personalization }
      })
      const subtotal = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0)
      const shipping = shippingFor(subtotal)
      const order: Order = {
        id: uid('o-'),
        orderNumber: orderNumber(),
        userId: d.sessionUserId,
        status: 'demo',
        items: lines,
        subtotalCents: subtotal,
        shippingCents: shipping,
        totalCents: subtotal + shipping,
        delivery,
        hasSecretMessage: !!secretMessage?.body.trim(),
        isDemo: true,
        createdAt: new Date().toISOString(),
      }
      d.orders.unshift(order)
      let secretToken: string | undefined
      if (order.hasSecretMessage && secretMessage) {
        secretToken = secureToken()
        d.messages.unshift({
          ...secretMessage,
          kind: 'text',
          id: uid('m-'),
          orderId: order.id,
          orderNumber: order.orderNumber,
          tokenHash: await sha256(secretToken),
          mediaUrl: null,
          viewCount: 0,
          firstViewedAt: null,
          revoked: false,
          createdAt: order.createdAt,
        })
      }
      persist()
      return { order, secretToken }
    },
    async listMyOrders() {
      const { d, u } = await requireUser()
      return d.orders.filter((o) => o.userId === u.id)
    },
    async getSecretMessage(token) {
      await wait(400)
      const d = await db()
      const hash = await sha256(token)
      const m = d.messages.find((x) => x.tokenHash === hash && !x.revoked)
      if (!m) return null
      m.viewCount += 1
      m.firstViewedAt ??= new Date().toISOString()
      persist()
      const out: RevealMessage = { kind: m.kind, senderName: m.senderName, recipientName: m.recipientName, body: m.body, theme: m.theme, mediaUrl: m.mediaUrl, createdAt: m.createdAt }
      return out
    },

    admin: {
      async saveProduct(p) {
        const { d } = await requireAdmin()
        if (d.products.some((x) => x.slug === p.slug && x.id !== p.id)) throw new BackendError('Another product already uses this URL slug.')
        const saved = upsert(d.products, { ...p, id: p.id || uid('p-') })
        persist()
        return saved
      },
      async deleteProduct(id) {
        const { d } = await requireAdmin()
        d.products = d.products.filter((p) => p.id !== id)
        persist()
      },
      async listOrders() {
        const { d } = await requireAdmin()
        return d.orders
      },
      async updateOrderStatus(id, status) {
        const { d } = await requireAdmin()
        const o = d.orders.find((x) => x.id === id)
        if (o) o.status = status
        persist()
      },
      async listCustomers() {
        const { d } = await requireAdmin()
        return d.users
          .filter((u) => u.role === 'customer')
          .map((u) => {
            const os = d.orders.filter((o) => o.userId === u.id)
            return { id: u.id, email: u.email, fullName: u.fullName, orders: os.length, totalSpentCents: os.reduce((s, o) => s + o.totalCents, 0), joinedAt: u.createdAt }
          })
      },
      async listMessages() {
        const { d } = await requireAdmin()
        return d.messages.map((m) => ({
          id: m.id,
          orderNumber: m.orderNumber,
          kind: m.kind,
          senderName: m.senderName,
          recipientName: m.recipientName,
          bodyPreview: m.body.slice(0, 80),
          viewCount: m.viewCount,
          firstViewedAt: m.firstViewedAt,
          revoked: m.revoked,
          createdAt: m.createdAt,
        }))
      },
      async setMessageRevoked(id, revoked) {
        const { d } = await requireAdmin()
        const m = d.messages.find((x) => x.id === id)
        if (m) m.revoked = revoked
        persist()
      },
      async stats() {
        const { d } = await requireAdmin()
        const valid = d.orders.filter((o) => o.status !== 'cancelled')
        const revenue = valid.reduce((s, o) => s + o.totalCents, 0)
        const days: { date: string; cents: number }[] = []
        for (let i = 13; i >= 0; i--) {
          const day = daysFromToday(-i)
          days.push({ date: day, cents: valid.filter((o) => toYmd(new Date(o.createdAt)) === day).reduce((s, o) => s + o.totalCents, 0) })
        }
        const units: Record<string, { name: string; units: number }> = {}
        valid.forEach((o) => o.items.forEach((i) => ((units[i.productId] ??= { name: i.productName, units: 0 }).units += i.quantity)))
        return {
          revenueCents: revenue,
          orders: valid.length,
          averageOrderCents: valid.length ? Math.round(revenue / valid.length) : 0,
          secretMessages: d.messages.length,
          customers: d.users.filter((u) => u.role === 'customer').length,
          revenueByDay: days,
          topProducts: Object.entries(units)
            .map(([productId, v]) => ({ productId, ...v }))
            .sort((a, b) => b.units - a.units)
            .slice(0, 5),
        }
      },
    },
  }
}

export async function resetDemoData() {
  localStorage.removeItem(KEY)
  cache = null
  loading = null
  await db()
}
