import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, ShoppingBag, UserRound, X } from 'lucide-react'
import { Logo, Modal, Spinner } from '../ui'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { backend } from '../../services/backend'
import { assistantMode } from '../../services/ai/assistant'
import { cx } from '../../lib/format'
import { DEMO_ACCOUNTS } from '../../services/demoBackend'

const NAV = [
  { to: '/shop', label: 'Boxes' },
  { to: '/assistant', label: 'Gift Detective AI' },
  { to: '/secret-message', label: 'Secret Message' },
  { to: '/calendar', label: 'Gift Calendar' },
]

export function DemoBanner() {
  const [open, setOpen] = useState(false)
  if (backend.mode !== 'demo' && assistantMode !== 'demo') return null
  return (
    <>
      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-5 py-2 text-center text-[0.8rem]">
          <span>
            Demo mode: sample data saved in this browser{assistantMode === 'demo' ? ', rule-based gift matching instead of AI' : ''}, and no real payments.
          </span>
          <button onClick={() => setOpen(true)} className="shrink-0 underline decoration-lavender underline-offset-4 hover:text-mist">
            How it works
          </button>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="About demo mode">
        <div className="space-y-4 text-ink-soft">
          <p>This preview runs without a server so you can try every part of Gift Detective.</p>
          <ul className="space-y-2.5 text-[0.95rem]">
            <li><strong className="text-ink">Accounts and data</strong> are stored in this browser only. Try the sample customer <code className="rounded bg-cream px-1.5">{DEMO_ACCOUNTS.customer.email}</code> / <code className="rounded bg-cream px-1.5">{DEMO_ACCOUNTS.customer.password}</code>, or the admin <code className="rounded bg-cream px-1.5">{DEMO_ACCOUNTS.admin.email}</code> / <code className="rounded bg-cream px-1.5">{DEMO_ACCOUNTS.admin.password}</code>.</li>
            <li><strong className="text-ink">Gift Detective AI</strong> {assistantMode === 'demo' ? 'uses transparent keyword matching against the collection. Answers are labelled “Demo matching”. Connect an AI provider on the server to switch to real AI.' : 'is connected to a live AI model.'}</li>
            <li><strong className="text-ink">Checkout</strong> creates a demo order. No card is requested and nothing is charged.</li>
            <li><strong className="text-ink">Secret Message links</strong> open only in this browser, because the message is stored here.</li>
          </ul>
        </div>
      </Modal>
    </>
  )
}

function Header() {
  const { count } = useCart()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-linen/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link to="/" aria-label="Gift Detective home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cx('rounded-full px-4 py-2 text-[0.95rem] transition-colors', isActive ? 'bg-mist text-ink' : 'text-ink-soft hover:text-ink')}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link to={user ? '/account' : '/login'} className="flex items-center gap-2 rounded-full p-2.5 text-ink-soft hover:bg-ink/5 hover:text-ink sm:px-3.5" aria-label={user ? 'Your account' : 'Sign in'}>
            <UserRound className="size-5" aria-hidden />
            <span className="hidden text-sm sm:inline">{user ? user.fullName.split(' ')[0] : 'Sign in'}</span>
          </Link>
          <Link to="/cart" className="relative rounded-full p-2.5 text-ink-soft hover:bg-ink/5 hover:text-ink" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
            <ShoppingBag className="size-5" aria-hidden />
            {count > 0 && <span className="absolute right-0.5 top-0.5 grid size-[18px] place-items-center rounded-full bg-terracotta text-[10px] font-semibold text-paper">{count}</span>}
          </Link>
          <button className="rounded-full p-2.5 text-ink lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="anim-fade border-t border-linen/70 bg-paper px-5 pb-6 pt-2 lg:hidden">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="block border-b border-dashed border-linen py-4 font-display text-2xl">
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}

const Social = {
  Instagram: () => (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Pinterest: () => (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M11 8.5c3-1 5.5.6 5 3.3-.4 2.2-2.4 3.4-4 2.6M11.6 10 9.5 20" strokeLinecap="round" />
    </svg>
  ),
  TikTok: () => (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.6 2.3 4.2 5 4.4" strokeLinecap="round" />
    </svg>
  ),
}

function Footer() {
  const cols = [
    { title: 'Gift Detective', links: [['About us', '/about'], ['Contact', '/contact']] },
    { title: 'Explore', links: [['Explore boxes', '/shop'], ['Gift assistant', '/assistant'], ['Secret Message', '/secret-message'], ['Gift Calendar', '/calendar']] },
    { title: 'Help', links: [['Your account', '/account'], ['Privacy policy', '/privacy'], ['Terms and conditions', '/terms']] },
  ]
  return (
    <footer className="mt-24 bg-ink text-paper/80">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-[0.95rem] leading-relaxed text-paper/65">More than a gift. A little experience. Papercraft boxes with a real gift inside and something to make together.</p>
          <div className="mt-6 flex gap-2">
            {(
              [
                ['Instagram', 'https://instagram.com/', Social.Instagram],
                ['Pinterest', 'https://pinterest.com/', Social.Pinterest],
                ['TikTok', 'https://tiktok.com/', Social.TikTok],
              ] as const
            ).map(([label, href, Icon]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={`Gift Detective on ${label} (opens in a new tab)`} className="grid size-10 place-items-center rounded-full border border-paper/15 text-paper/80 transition-colors hover:border-lavender hover:text-paper">
                <Icon />
              </a>
            ))}
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="font-sans text-sm font-semibold text-paper">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-[0.95rem]">
              {c.links.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-paper/65 transition-colors hover:text-paper">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 border-t border-dashed border-paper/15 px-5 py-6 text-xs text-paper/45 sm:px-8">
        <span>© {new Date().getFullYear()} Gift Detective</span>
        <span>Folded with care. Prices shown are placeholders.</span>
      </div>
    </footer>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <DemoBanner />
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
