/**
 * SUPABASE BACKEND — real auth and Postgres, protected by row-level security.
 * Schema, policies and RPC functions: supabase/migrations/0001_init.sql
 *
 * Sensitive operations run server-side as SECURITY DEFINER functions:
 *  - place_order: prices are read from the products table, never trusted from the client;
 *    the secret-message token is generated in Postgres and only its SHA-256 hash is stored.
 *  - reveal_secret_message: returns exactly one message for an exact token match.
 *    There is no select policy on secret_messages for customers or anonymous users.
 */
import type { Backend } from './backend'
import { BackendError } from './shared'
import { getSupabase } from '../lib/supabase'
import type {
  AdminCustomer,
  AdminSecretMessage,
  GiftRecord,
  ImportantDate,
  Order,
  OrderStatus,
  Person,
  Product,
  RevealMessage,
  SalesStats,
  UserProfile,
} from '../types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>

const sb = getSupabase

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new BackendError(res.error.message)
  return res.data as T
}

const toProduct = (r: Row): Product => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  tagline: r.tagline,
  description: r.description,
  priceCents: r.price_cents,
  category: r.category,
  tags: r.tags ?? [],
  occasions: r.occasions ?? [],
  mainGift: r.main_gift,
  papercraft: r.papercraft,
  special: r.special,
  personalization: r.personalization ?? [],
  art: r.art,
  featured: r.featured,
  active: r.active,
  stock: r.stock,
})
const fromProduct = (p: Product): Row => ({
  ...(p.id && !p.id.startsWith('p-') ? { id: p.id } : {}),
  slug: p.slug,
  name: p.name,
  tagline: p.tagline,
  description: p.description,
  price_cents: p.priceCents,
  category: p.category,
  tags: p.tags,
  occasions: p.occasions,
  main_gift: p.mainGift,
  papercraft: p.papercraft,
  special: p.special,
  personalization: p.personalization,
  art: p.art,
  featured: p.featured,
  active: p.active,
  stock: p.stock,
})
const toProfile = (r: Row): UserProfile => ({ id: r.id, email: r.email, fullName: r.full_name ?? '', phone: r.phone ?? '', role: r.role, createdAt: r.created_at })
const toPerson = (r: Row): Person => ({ id: r.id, name: r.name, relationship: r.relationship ?? '', interests: r.interests ?? [], notes: r.notes ?? '', createdAt: r.created_at })
const toDate = (r: Row): ImportantDate => ({ id: r.id, personId: r.person_id, title: r.title, type: r.type, date: r.date, recurring: r.recurring, remindDaysBefore: r.remind_days_before, notes: r.notes ?? '' })
const toGift = (r: Row): GiftRecord => ({ id: r.id, personId: r.person_id, description: r.description, occasion: r.occasion ?? '', givenOn: r.given_on, productId: r.product_id, notes: r.notes ?? '' })
const toOrder = (r: Row): Order => ({
  id: r.id,
  orderNumber: r.order_number,
  userId: r.user_id,
  status: r.status,
  items: (r.order_items ?? []).map((i: Row) => ({ productId: i.product_id, productName: i.product_name, unitPriceCents: i.unit_price_cents, quantity: i.quantity, personalization: i.personalization ?? {} })),
  subtotalCents: r.subtotal_cents,
  shippingCents: r.shipping_cents,
  totalCents: r.total_cents,
  delivery: r.delivery,
  hasSecretMessage: r.has_secret_message,
  isDemo: r.is_demo,
  createdAt: r.created_at,
})

async function uidOrThrow() {
  const { data } = await (await sb()).auth.getUser()
  if (!data.user) throw new BackendError('Please sign in to continue.')
  return data.user.id
}

async function loadProfile(id: string): Promise<UserProfile | null> {
  const { data } = await (await sb()).from('profiles').select('*').eq('id', id).maybeSingle()
  return data ? toProfile(data) : null
}

export function createSupabaseBackend(): Backend {
  return {
    mode: 'supabase',

    async getCurrentUser() {
      const { data } = await (await sb()).auth.getSession()
      return data.session ? loadProfile(data.session.user.id) : null
    },
    async signUp({ fullName, email, password }) {
      const res = await (await sb()).auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      if (res.error) throw new BackendError(res.error.message)
      if (!res.data.session) throw new BackendError('Check your inbox to confirm your email, then sign in.')
      const p = await loadProfile(res.data.user!.id)
      return p ?? { id: res.data.user!.id, email, fullName, role: 'customer', createdAt: new Date().toISOString() }
    },
    async signIn({ email, password }) {
      const res = await (await sb()).auth.signInWithPassword({ email, password })
      if (res.error) throw new BackendError('That email and password don’t match an account.')
      const p = await loadProfile(res.data.user.id)
      if (!p) throw new BackendError('Your profile could not be loaded.')
      return p
    },
    async signOut() {
      await (await sb()).auth.signOut()
    },
    onAuthChange(cb) {
      let unsub = () => {}
      sb().then((c) => {
        const { data } = c.auth.onAuthStateChange(async (_e, session) => cb(session ? await loadProfile(session.user.id) : null))
        unsub = () => data.subscription.unsubscribe()
      })
      return () => unsub()
    },
    async updateProfile(patch) {
      const id = await uidOrThrow()
      const row: Row = {}
      if (patch.fullName !== undefined) row.full_name = patch.fullName
      if (patch.phone !== undefined) row.phone = patch.phone
      return toProfile(check(await (await sb()).from('profiles').update(row).eq('id', id).select().single()))
    },

    async listProducts(opts) {
      let q = (await sb()).from('products').select('*').order('featured', { ascending: false }).order('name')
      if (!opts?.includeInactive) q = q.eq('active', true)
      return (check(await q) ?? []).map(toProduct)
    },
    async getProductBySlug(slug) {
      const { data } = await (await sb()).from('products').select('*').eq('slug', slug).eq('active', true).maybeSingle()
      return data ? toProduct(data) : null
    },

    async listFavoriteIds() {
      const { data: u } = await (await sb()).auth.getUser()
      if (!u.user) return []
      return (check(await (await sb()).from('favorites').select('product_id')) ?? []).map((r: Row) => r.product_id)
    },
    async toggleFavorite(productId) {
      const id = await uidOrThrow()
      const { data } = await (await sb()).from('favorites').select('product_id').eq('product_id', productId).maybeSingle()
      if (data) check(await (await sb()).from('favorites').delete().eq('product_id', productId).eq('user_id', id))
      else check(await (await sb()).from('favorites').insert({ user_id: id, product_id: productId }))
      return this.listFavoriteIds()
    },

    async listPeople() {
      await uidOrThrow()
      return (check(await (await sb()).from('people').select('*').order('name')) ?? []).map(toPerson)
    },
    async savePerson(p) {
      const user_id = await uidOrThrow()
      const row = { ...(p.id ? { id: p.id } : {}), user_id, name: p.name, relationship: p.relationship, interests: p.interests, notes: p.notes }
      return toPerson(check(await (await sb()).from('people').upsert(row).select().single()))
    },
    async deletePerson(id) {
      check(await (await sb()).from('people').delete().eq('id', id))
    },
    async listDates() {
      await uidOrThrow()
      return (check(await (await sb()).from('important_dates').select('*')) ?? []).map(toDate)
    },
    async saveDate(d) {
      const user_id = await uidOrThrow()
      const row = { ...(d.id ? { id: d.id } : {}), user_id, person_id: d.personId || null, title: d.title, type: d.type, date: d.date, recurring: d.recurring, remind_days_before: d.remindDaysBefore, notes: d.notes }
      return toDate(check(await (await sb()).from('important_dates').upsert(row).select().single()))
    },
    async deleteDate(id) {
      check(await (await sb()).from('important_dates').delete().eq('id', id))
    },
    async listGifts() {
      await uidOrThrow()
      return (check(await (await sb()).from('gift_history').select('*').order('given_on', { ascending: false })) ?? []).map(toGift)
    },
    async saveGift(g) {
      const user_id = await uidOrThrow()
      const row = { ...(g.id ? { id: g.id } : {}), user_id, person_id: g.personId || null, description: g.description, occasion: g.occasion, given_on: g.givenOn, product_id: g.productId || null, notes: g.notes }
      return toGift(check(await (await sb()).from('gift_history').upsert(row).select().single()))
    },
    async deleteGift(id) {
      check(await (await sb()).from('gift_history').delete().eq('id', id))
    },

    async placeOrder({ items, delivery, secretMessage }) {
      const res = await (await sb()).rpc('place_order', {
        p_items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity, personalization: i.personalization })),
        p_delivery: delivery,
        p_message: secretMessage?.body.trim()
          ? { kind: 'text', sender_name: secretMessage.senderName, recipient_name: secretMessage.recipientName, body: secretMessage.body, theme: secretMessage.theme }
          : null,
      })
      const out = check(res) as Row
      const order = check<Row>(await (await sb()).from('orders').select('*, order_items(*)').eq('id', out.order_id).single())
      return { order: toOrder(order), secretToken: out.token ?? undefined }
    },
    async listMyOrders() {
      const id = await uidOrThrow()
      return (check(await (await sb()).from('orders').select('*, order_items(*)').eq('user_id', id).order('created_at', { ascending: false })) ?? []).map(toOrder)
    },
    async getSecretMessage(token) {
      const { data, error } = await (await sb()).rpc('reveal_secret_message', { p_token: token })
      if (error) throw new BackendError('The message could not be loaded. Check your connection and try again.')
      const r = (Array.isArray(data) ? data[0] : data) as Row | undefined
      if (!r) return null
      const m: RevealMessage = { kind: r.kind, senderName: r.sender_name, recipientName: r.recipient_name, body: r.body, theme: r.theme, mediaUrl: r.media_url, createdAt: r.created_at }
      return m
    },

    admin: {
      async saveProduct(p) {
        return toProduct(check(await (await sb()).from('products').upsert(fromProduct(p)).select().single()))
      },
      async deleteProduct(id) {
        check(await (await sb()).from('products').delete().eq('id', id))
      },
      async listOrders() {
        return (check(await (await sb()).from('orders').select('*, order_items(*)').order('created_at', { ascending: false })) ?? []).map(toOrder)
      },
      async updateOrderStatus(id: string, status: OrderStatus) {
        check(await (await sb()).from('orders').update({ status }).eq('id', id))
      },
      async listCustomers() {
        return (check(await (await sb()).rpc('admin_list_customers')) as Row[]).map(
          (r): AdminCustomer => ({ id: r.id, email: r.email, fullName: r.full_name, orders: r.orders, totalSpentCents: r.total_spent_cents, joinedAt: r.created_at }),
        )
      },
      async listMessages() {
        return (check(await (await sb()).rpc('admin_list_secret_messages')) as Row[]).map(
          (r): AdminSecretMessage => ({
            id: r.id,
            orderNumber: r.order_number,
            kind: r.kind,
            senderName: r.sender_name,
            recipientName: r.recipient_name,
            bodyPreview: r.body_preview,
            viewCount: r.view_count,
            firstViewedAt: r.first_viewed_at,
            revoked: r.revoked,
            createdAt: r.created_at,
          }),
        )
      },
      async setMessageRevoked(id, revoked) {
        check(await (await sb()).from('secret_messages').update({ revoked }).eq('id', id))
      },
      async stats() {
        const r = check(await (await sb()).rpc('admin_sales_stats')) as Row
        const s: SalesStats = {
          revenueCents: r.revenue_cents,
          orders: r.orders,
          averageOrderCents: r.average_order_cents,
          secretMessages: r.secret_messages,
          customers: r.customers,
          revenueByDay: r.revenue_by_day ?? [],
          topProducts: (r.top_products ?? []).map((t: Row) => ({ productId: t.product_id, name: t.name, units: t.units })),
        }
        return s
      },
    },
  }
}
