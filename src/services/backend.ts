import type {
  AdminCustomer,
  AdminSecretMessage,
  GiftRecord,
  ImportantDate,
  Order,
  OrderStatus,
  Person,
  PlaceOrderInput,
  PlaceOrderResult,
  Product,
  RevealMessage,
  SalesStats,
  UserProfile,
} from '../types'
import { isSupabaseConfigured } from '../config/env'
import { createDemoBackend } from './demoBackend'
import { createSupabaseBackend } from './supabaseBackend'

/**
 * The single data-access contract for the app. Two implementations:
 *  - demoBackend: browser storage, sample data, clearly labelled demo.
 *  - supabaseBackend: real auth + Postgres with row-level security.
 * Components never talk to storage or Supabase directly.
 */
export interface Backend {
  mode: 'demo' | 'supabase'

  // Auth
  getCurrentUser(): Promise<UserProfile | null>
  signUp(input: { fullName: string; email: string; password: string }): Promise<UserProfile>
  signIn(input: { email: string; password: string }): Promise<UserProfile>
  signOut(): Promise<void>
  onAuthChange(cb: (user: UserProfile | null) => void): () => void
  updateProfile(patch: Partial<Pick<UserProfile, 'fullName' | 'phone'>>): Promise<UserProfile>

  // Catalogue
  listProducts(opts?: { includeInactive?: boolean }): Promise<Product[]>
  getProductBySlug(slug: string): Promise<Product | null>

  // Favourites
  listFavoriteIds(): Promise<string[]>
  toggleFavorite(productId: string): Promise<string[]>

  // People, dates, gift history (Gift Calendar)
  listPeople(): Promise<Person[]>
  savePerson(p: Omit<Person, 'id' | 'createdAt'> & { id?: string }): Promise<Person>
  deletePerson(id: string): Promise<void>
  listDates(): Promise<ImportantDate[]>
  saveDate(d: Omit<ImportantDate, 'id'> & { id?: string }): Promise<ImportantDate>
  deleteDate(id: string): Promise<void>
  listGifts(): Promise<GiftRecord[]>
  saveGift(g: Omit<GiftRecord, 'id'> & { id?: string }): Promise<GiftRecord>
  deleteGift(id: string): Promise<void>

  // Orders & Secret Messages
  placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult>
  listMyOrders(): Promise<Order[]>
  getSecretMessage(token: string): Promise<RevealMessage | null>

  // Admin
  admin: {
    saveProduct(p: Product): Promise<Product>
    deleteProduct(id: string): Promise<void>
    listOrders(): Promise<Order[]>
    updateOrderStatus(id: string, status: OrderStatus): Promise<void>
    listCustomers(): Promise<AdminCustomer[]>
    listMessages(): Promise<AdminSecretMessage[]>
    setMessageRevoked(id: string, revoked: boolean): Promise<void>
    stats(): Promise<SalesStats>
  }
}

export const backend: Backend = isSupabaseConfigured ? createSupabaseBackend() : createDemoBackend()

export { shippingFor, SHIPPING_FLAT_CENTS, FREE_SHIPPING_FROM_CENTS, BackendError } from './shared'
