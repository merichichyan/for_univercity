import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { env } from './config/env'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import { ToastProvider } from './context/ToastContext'
import { Layout } from './components/layout/Layout'
import { Spinner } from './components/ui'
import Home from './pages/Home'
const Shop = lazy(() => import('./pages/Shop'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Assistant = lazy(() => import('./pages/Assistant'))
const SecretMessage = lazy(() => import('./pages/SecretMessage'))
const Reveal = lazy(() => import('./pages/Reveal'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const Login = lazy(() => import('./pages/account/Auth').then((m) => ({ default: m.Login })))
const Signup = lazy(() => import('./pages/account/Auth').then((m) => ({ default: m.Signup })))
const Account = lazy(() => import('./pages/account/Account'))
const About = lazy(() => import('./pages/Static').then((m) => ({ default: m.About })))
const Contact = lazy(() => import('./pages/Static').then((m) => ({ default: m.Contact })))
const Privacy = lazy(() => import('./pages/Static').then((m) => ({ default: m.Privacy })))
const Terms = lazy(() => import('./pages/Static').then((m) => ({ default: m.Terms })))
const NotFound = lazy(() => import('./pages/Static').then((m) => ({ default: m.NotFound })))

const Admin = lazy(() => import('./pages/admin/Admin'))

const Router = env.routerMode === 'hash' ? HashRouter : BrowserRouter

export function RequireAuth({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <Spinner label="Checking your account" />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (admin && user.role !== 'admin') return <Navigate to="/account" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <CatalogProvider>
            <CartProvider>
              <Suspense fallback={<Spinner />}>
              <Routes>
                {/* Private reveal page: no site chrome, never indexed */}
                <Route path="/m/:token" element={<Reveal />} />
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="shop" element={<Shop />} />
                  <Route path="shop/:slug" element={<ProductDetail />} />
                  <Route path="assistant" element={<Assistant />} />
                  <Route path="secret-message" element={<SecretMessage />} />
                  <Route path="calendar" element={<Calendar />} />
                  <Route path="cart" element={<Cart />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="order/:orderNumber" element={<OrderConfirmation />} />
                  <Route path="login" element={<Login />} />
                  <Route path="signup" element={<Signup />} />
                  <Route path="account/*" element={<RequireAuth><Account /></RequireAuth>} />
                  <Route
                    path="admin/*"
                    element={
                      <RequireAuth admin>
                        <Suspense fallback={<Spinner label="Opening the dashboard" />}>
                          <Admin />
                        </Suspense>
                      </RequireAuth>
                    }
                  />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="privacy" element={<Privacy />} />
                  <Route path="terms" element={<Terms />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
              </Suspense>
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  )
}
