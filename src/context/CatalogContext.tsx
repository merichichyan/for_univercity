import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { backend } from '../services/backend'
import type { Product } from '../types'

interface CatalogState {
  products: Product[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  byId: (id: string) => Product | undefined
}

const Ctx = createContext<CatalogState | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setProducts(await backend.listProducts())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The collection could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return (
    <Ctx.Provider value={{ products, loading, error, reload, byId: (id) => products.find((p) => p.id === id) }}>{children}</Ctx.Provider>
  )
}

export function useCatalog() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useCatalog must be used inside CatalogProvider')
  return v
}
