import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { backend } from '../services/backend'
import type { UserProfile } from '../types'

interface AuthState {
  user: UserProfile | null
  loading: boolean
  favorites: string[]
  signIn: (email: string, password: string) => Promise<UserProfile>
  signUp: (fullName: string, email: string, password: string) => Promise<UserProfile>
  signOut: () => Promise<void>
  toggleFavorite: (productId: string) => Promise<void>
  refresh: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [favorites, setFavorites] = useState<string[]>([])

  const refresh = useCallback(async () => {
    const u = await backend.getCurrentUser()
    setUser(u)
    setFavorites(u ? await backend.listFavoriteIds() : [])
  }, [])

  useEffect(() => {
    refresh().finally(() => setLoading(false))
    return backend.onAuthChange(async (u) => {
      setUser(u)
      setFavorites(u ? await backend.listFavoriteIds() : [])
    })
  }, [refresh])

  const value: AuthState = {
    user,
    loading,
    favorites,
    signIn: (email, password) => backend.signIn({ email, password }),
    signUp: (fullName, email, password) => backend.signUp({ fullName, email, password }),
    signOut: () => backend.signOut(),
    toggleFavorite: async (id) => setFavorites(await backend.toggleFavorite(id)),
    refresh,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used inside AuthProvider')
  return v
}
