import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CartItem, Product, SecretMessageDraft } from '../types'
import { shippingFor } from '../services/backend'

const KEY = 'gd:cart:v1'

interface StoredCart {
  items: CartItem[]
  message: SecretMessageDraft | null
}

export const EMPTY_MESSAGE: SecretMessageDraft = { kind: 'text', senderName: '', recipientName: '', body: '', theme: 'lavender' }

interface CartState {
  items: CartItem[]
  count: number
  message: SecretMessageDraft | null
  add: (productId: string, personalization?: Record<string, string>, quantity?: number) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  clear: () => void
  setMessage: (m: SecretMessageDraft | null) => void
  totals: (products: Product[]) => { subtotal: number; shipping: number; total: number }
}

const Ctx = createContext<CartState | null>(null)

function load(): StoredCart {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return { items: [], message: null }
}

const keyFor = (productId: string, p: Record<string, string>) =>
  productId + '|' + Object.entries(p).filter(([, v]) => v).sort().map(([k, v]) => `${k}=${v}`).join('&')

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredCart>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])

  const value = useMemo<CartState>(
    () => ({
      items: state.items,
      count: state.items.reduce((s, i) => s + i.quantity, 0),
      message: state.message,
      add: (productId, personalization = {}, quantity = 1) =>
        setState((s) => {
          const key = keyFor(productId, personalization)
          const existing = s.items.find((i) => i.key === key)
          const items = existing
            ? s.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(10, i.quantity + quantity) } : i))
            : [...s.items, { key, productId, personalization, quantity }]
          return { ...s, items }
        }),
      setQuantity: (key, quantity) =>
        setState((s) => ({ ...s, items: s.items.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, Math.min(10, quantity)) } : i)) })),
      remove: (key) => setState((s) => ({ ...s, items: s.items.filter((i) => i.key !== key) })),
      clear: () => setState({ items: [], message: null }),
      setMessage: (message) => setState((s) => ({ ...s, message })),
      totals: (products) => {
        const subtotal = state.items.reduce((s, i) => s + (products.find((p) => p.id === i.productId)?.priceCents ?? 0) * i.quantity, 0)
        const shipping = shippingFor(subtotal)
        return { subtotal, shipping, total: subtotal + shipping }
      },
    }),
    [state],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCart() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useCart must be used inside CartProvider')
  return v
}
