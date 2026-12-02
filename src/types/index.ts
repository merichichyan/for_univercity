// Shared domain types. These mirror the Supabase schema in supabase/migrations.

export type ArtKey = 'cat' | 'bloom' | 'memory' | 'surprise' | 'moon' | 'owl' | 'crane' | 'whale'

export interface PersonalizationOption {
  id: string
  label: string
  type: 'text' | 'select'
  maxLength?: number
  options?: string[]
  placeholder?: string
  helper?: string
}

export interface Product {
  id: string
  slug: string
  name: string
  tagline: string
  description: string
  priceCents: number
  category: ProductCategory
  tags: string[] // interests used for matching (cats, art, flowers…)
  occasions: Occasion[]
  mainGift: {
    title: string
    description: string
    details: string[]
  }
  papercraft: {
    figure: string
    pieces: number
    assemblyMinutes: number
    difficulty: 'Easy' | 'Relaxed' | 'Involved'
    description: string
    includes: string[]
  }
  special: string
  personalization: PersonalizationOption[]
  art: ArtKey
  featured: boolean
  active: boolean
  stock: number
}

export type ProductCategory =
  | 'Animal lovers'
  | 'Love & romance'
  | 'Keepsakes'
  | 'Home rituals'
  | 'Celebrations'

export type Occasion =
  | 'birthday'
  | 'anniversary'
  | 'valentines'
  | 'thank-you'
  | 'new-home'
  | 'graduation'
  | 'holiday'
  | 'just-because'
  | 'new-baby'
  | 'get-well'

export type Role = 'customer' | 'admin'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  phone?: string
  role: Role
  createdAt: string
}

export interface Person {
  id: string
  name: string
  relationship: string
  interests: string[]
  notes?: string
  createdAt: string
}

export type DateType = 'birthday' | 'anniversary' | 'other'

export interface ImportantDate {
  id: string
  personId?: string | null
  title: string
  type: DateType
  date: string // YYYY-MM-DD (year matters only when recurring = false)
  recurring: boolean
  remindDaysBefore: number
  notes?: string
}

export interface GiftRecord {
  id: string
  personId?: string | null
  description: string
  occasion?: string
  givenOn: string // YYYY-MM-DD
  productId?: string | null
  notes?: string
}

export type SecretMessageKind = 'text' | 'audio' | 'video' | 'photo'

export interface SecretMessageDraft {
  kind: SecretMessageKind // only 'text' is enabled in v1
  senderName: string
  recipientName: string
  body: string
  theme: MessageTheme
}

export type MessageTheme = 'lavender' | 'terracotta' | 'linen'

export interface RevealMessage {
  kind: SecretMessageKind
  senderName: string
  recipientName: string
  body: string
  theme: MessageTheme
  mediaUrl?: string | null
  createdAt: string
}

export interface CartItem {
  key: string // productId + personalization hash
  productId: string
  quantity: number
  personalization: Record<string, string>
}

export interface DeliveryDetails {
  fullName: string
  email: string
  phone: string
  address1: string
  address2?: string
  city: string
  postalCode: string
  country: string
  deliveryNote?: string
}

export type OrderStatus = 'demo' | 'pending_payment' | 'paid' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'

export interface OrderItem {
  productId: string
  productName: string
  unitPriceCents: number
  quantity: number
  personalization: Record<string, string>
}

export interface Order {
  id: string
  orderNumber: string
  userId?: string | null
  status: OrderStatus
  items: OrderItem[]
  subtotalCents: number
  shippingCents: number
  totalCents: number
  delivery: DeliveryDetails
  hasSecretMessage: boolean
  isDemo: boolean
  createdAt: string
}

export interface PlaceOrderInput {
  items: CartItem[]
  delivery: DeliveryDetails
  secretMessage?: SecretMessageDraft | null
}

export interface PlaceOrderResult {
  order: Order
  /** Plain token for the QR link. Returned once; only its hash is stored. */
  secretToken?: string
}

export interface AdminSecretMessage {
  id: string
  orderNumber: string
  kind: SecretMessageKind
  senderName: string
  recipientName: string
  bodyPreview: string
  viewCount: number
  firstViewedAt?: string | null
  revoked: boolean
  createdAt: string
}

export interface AdminCustomer {
  id: string
  email: string
  fullName: string
  orders: number
  totalSpentCents: number
  joinedAt: string
}

export interface SalesStats {
  revenueCents: number
  orders: number
  averageOrderCents: number
  secretMessages: number
  customers: number
  revenueByDay: { date: string; cents: number }[]
  topProducts: { productId: string; name: string; units: number }[]
}
