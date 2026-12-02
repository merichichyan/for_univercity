import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUp, BookmarkPlus, RotateCcw, Search, ShoppingBag } from 'lucide-react'
import { ProductArt, THEMES } from '../components/art/papercraft'
import { Badge, Button, buttonClass } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { askGiftDetective, assistantMode } from '../services/ai/assistant'
import type { ChatTurn, GiftBrief, Recommendation } from '../services/ai/types'
import { backend } from '../services/backend'
import { OCCASION_LABELS } from '../data/products'
import { cx, formatPrice, uid } from '../lib/format'
import { useSeo } from '../lib/seo'

interface UIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  recommendations?: Recommendation[]
  quickReplies?: string[]
  source?: 'ai' | 'demo'
}

const SUGGESTED = [
  'Find a birthday gift for my best friend.',
  'I need something creative for my partner.',
  'Suggest a gift for someone who loves art.',
  'I need a thoughtful gift on a small budget.',
]

const EXAMPLE = 'I need a birthday gift for my 24-year-old friend. She loves art, cats, and creative things. My budget is around $50.'

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const { byId } = useCatalog()
  const cart = useCart()
  const toast = useToast()
  const p = byId(rec.productId)
  if (!p) return null
  return (
    <article className="anim-rise grid overflow-hidden rounded-[var(--radius-card)] border border-linen bg-white sm:grid-cols-[180px_1fr]">
      <Link to={`/shop/${p.slug}`} className="flex items-center justify-center" style={{ background: THEMES[p.art].bg }} tabIndex={-1} aria-hidden>
        <ProductArt art={p.art} title="" className="aspect-square w-full max-w-64" />
      </Link>
      <div className="flex flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-2xl">
            <Link to={`/shop/${p.slug}`} className="hover:text-lavender-deep">
              {p.name}
            </Link>
          </h3>
          <span className="tabular-nums text-ink-soft">{formatPrice(p.priceCents)}</span>
        </div>
        <p className="mt-3 text-[0.93rem] leading-relaxed text-ink-soft">
          <span className="font-medium text-ink">Why it fits. </span>
          {rec.reason}
        </p>
        {rec.personalization.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-medium">Make it personal</p>
            <ul className="mt-1.5 space-y-1 text-[0.9rem] text-ink-soft">
              {rec.personalization.map((idea) => (
                <li key={idea} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rotate-45 bg-lavender" aria-hidden />
                  {idea}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={`/shop/${p.slug}`} className={buttonClass('ghost', 'sm')}>
            View this box
          </Link>
          <Button
            size="sm"
            onClick={() => {
              cart.add(p.id)
              toast(`Added ${p.name} to your cart`)
            }}
          >
            <ShoppingBag className="size-4" aria-hidden />
            Add to cart
          </Button>
        </div>
      </div>
    </article>
  )
}

function CaseNotes({ brief, onSave, canSave }: { brief: GiftBrief; onSave: () => void; canSave: boolean }) {
  const rows: [string, string | null][] = [
    ['For', [brief.name, brief.recipient].filter(Boolean).join(', ') || null],
    ['Age', brief.age ? `${brief.age}` : null],
    ['Occasion', brief.occasion ? OCCASION_LABELS[brief.occasion] ?? brief.occasion : null],
    ['Budget', brief.budgetCents ? `Around ${formatPrice(brief.budgetCents)}` : brief.budgetCents === null ? 'Flexible' : null],
  ]
  return (
    <aside className="rounded-[var(--radius-card)] bg-cream/80 p-6" aria-labelledby="case-notes">
      <div className="flex items-center justify-between">
        <h2 id="case-notes" className="font-display text-2xl">
          Case notes
        </h2>
        <Search className="size-4 text-lavender-deep" aria-hidden />
      </div>
      <p className="mt-1 text-sm text-ink-faint">What the detective has learned so far.</p>
      <dl className="mt-5 space-y-3.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-dashed border-sand pb-3 text-sm">
            <dt className="text-ink-faint">{k}</dt>
            <dd className={cx('text-right', v ? 'font-medium' : 'text-ink-faint')}>{v ?? 'Not yet'}</dd>
          </div>
        ))}
        <div className="text-sm">
          <dt className="text-ink-faint">Loves</dt>
          <dd className="mt-2 flex flex-wrap gap-1.5">
            {brief.interests.length ? (
              brief.interests.slice(0, 8).map((i) => (
                <span key={i} className="rounded-full bg-paper px-2.5 py-1 text-xs">
                  {i}
                </span>
              ))
            ) : (
              <span className="text-ink-faint">Not yet</span>
            )}
          </dd>
        </div>
      </dl>
      {canSave && (
        <button onClick={onSave} className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-lavender-deep hover:text-ink">
          <BookmarkPlus className="size-4" aria-hidden />
          Save this person to Gift Calendar
        </button>
      )}
    </aside>
  )
}

export default function Assistant() {
  useSeo({ title: 'Gift Detective AI', description: 'Describe the person and the occasion. The Gift Detective suggests a box that fits, explains why, and helps you personalise it.' })
  const { products } = useCatalog()
  const { user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [messages, setMessages] = useState<UIMessage[]>([])
  const [brief, setBrief] = useState<GiftBrief>({ interests: [] })
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const started = useRef(false)

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, pending])

  const send = async (text: string, history = messages) => {
    const content = text.trim()
    if (!content || pending) return
    if (/^start over$/i.test(content)) return reset()
    setError(null)
    const userMsg: UIMessage = { id: uid(), role: 'user', content }
    const next = [...history, userMsg]
    setMessages(next)
    setInput('')
    setPending(true)
    try {
      const turns: ChatTurn[] = next.map((m) => ({ role: m.role, content: m.content, shownProductIds: m.recommendations?.map((r) => r.productId) }))
      const reply = await askGiftDetective(turns, products, brief)
      setBrief(reply.brief)
      setMessages((m) => [...m, { id: uid(), role: 'assistant', content: reply.reply, recommendations: reply.recommendations, quickReplies: reply.quickReplies, source: reply.source }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try sending your message again.')
      setMessages(history) // keep the conversation as it was; put the text back
      setInput(content)
    } finally {
      setPending(false)
      inputRef.current?.focus()
    }
  }

  // Prefill from ?q= (links on the homepage)
  useEffect(() => {
    const q = params.get('q')
    if (q && !started.current && products.length) {
      started.current = true
      setParams({}, { replace: true })
      send(q, [])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length])

  function reset() {
    setMessages([])
    setBrief({ interests: [] })
    setError(null)
    setInput('')
    inputRef.current?.focus()
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }

  const savePerson = async () => {
    try {
      await backend.savePerson({ name: brief.name ?? (brief.recipient ? brief.recipient[0].toUpperCase() + brief.recipient.slice(1) : 'New person'), relationship: brief.recipient ?? '', interests: brief.interests.slice(0, 8), notes: brief.budgetCents ? `Budget around ${formatPrice(brief.budgetCents)}` : '' })
      toast('Saved to your Gift Calendar')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error')
    }
  }

  const last = messages.at(-1)
  const empty = messages.length === 0

  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">Gift Detective AI</h1>
          <p className="mt-4 text-lg text-ink-soft">Describe the person the way you’d describe them to a friend. The detective asks what’s missing, then suggests boxes and tells you why.</p>
        </div>
        <div className="flex items-center gap-3">
          {assistantMode === 'demo' ? (
            <Badge tone="terracotta">Demo matching: rule-based, not AI</Badge>
          ) : (
            <Badge tone="lavender">Powered by AI</Badge>
          )}
          {!empty && (
            <Button variant="quiet" size="sm" onClick={reset}>
              <RotateCcw className="size-4" aria-hidden />
              New case
            </Button>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_300px]">
        <section aria-label="Conversation" className="flex min-h-[560px] flex-col rounded-[var(--radius-panel)] bg-white/70 ring-1 ring-linen">
          <div ref={logRef} role="log" aria-live="polite" aria-busy={pending} className="flex-1 space-y-7 p-5 sm:p-8">
            {/* Welcome */}
            <div className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lavender" aria-hidden>
                <Search className="size-[18px]" />
              </span>
              <div className="max-w-2xl pt-1">
                <p className="font-display text-[1.6rem] leading-snug">Hello. Who are we finding a gift for?</p>
                <p className="mt-2 text-ink-soft">Tell me about them: what they love, the occasion, and roughly what you’d like to spend. For example: “{EXAMPLE}”</p>
              </div>
            </div>

            {empty && (
              <div className="grid gap-3 sm:grid-cols-2 sm:pl-14">
                {SUGGESTED.map((s) => (
                  <button key={s} onClick={() => send(s)} disabled={!products.length} className="group rounded-2xl border border-linen bg-paper p-4 text-left transition-colors hover:border-lavender hover:bg-mist/50">
                    <span className="font-display text-lg leading-snug">{s}</span>
                    <span className="mt-2 block text-xs text-ink-faint group-hover:text-lavender-deep">Use this</span>
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-[1.25rem] rounded-br-md bg-ink px-5 py-3 text-paper">{m.content}</p>
                </div>
              ) : (
                <div key={m.id} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lavender" aria-hidden>
                    <Search className="size-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-4 pt-1">
                    <p className="max-w-2xl text-[1.05rem] leading-relaxed">{m.content}</p>
                    {m.recommendations && m.recommendations.length > 0 && (
                      <div className="space-y-4">
                        {m.recommendations.map((r) => (
                          <RecommendationCard key={r.productId} rec={r} />
                        ))}
                      </div>
                    )}
                    {m.source === 'demo' && <p className="text-xs text-ink-faint">Demo matching: keyword rules against the collection, not an AI model.</p>}
                    {m === last && m.quickReplies && m.quickReplies.length > 0 && !pending && (
                      <div className="flex flex-wrap gap-2" aria-label="Quick replies">
                        {m.quickReplies.map((q) => (
                          <button key={q} onClick={() => send(q)} className="rounded-full border border-lavender/50 bg-mist/60 px-4 py-2 text-sm text-ink transition-colors hover:border-lavender-deep hover:bg-mist">
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}

            {pending && (
              <div className="flex items-center gap-4" role="status">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mist text-lavender-deep" aria-hidden>
                  <Search className="size-[18px] animate-pulse" />
                </span>
                <span className="flex items-center gap-2 text-sm text-ink-soft">
                  Investigating
                  <span className="flex gap-1" aria-hidden>
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="typing-dot size-1.5 rounded-full bg-lavender-deep" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </span>
                </span>
              </div>
            )}

            {error && (
              <div role="alert" className="ml-14 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4DEDA] px-5 py-3 text-sm text-danger">
                {error}
                <button className="font-medium underline underline-offset-4" onClick={() => send(input)}>
                  Send again
                </button>
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="sticky bottom-0 rounded-b-[var(--radius-panel)] border-t border-dashed border-sand bg-paper/95 p-3 backdrop-blur sm:p-4">
            <label htmlFor="assistant-input" className="sr-only">
              Describe the person and the occasion
            </label>
            <div className="flex items-end gap-2 rounded-[1.4rem] border border-linen bg-white p-2 focus-within:border-lavender focus-within:shadow-[0_0_0_4px_rgba(156,143,191,.18)]">
              <textarea
                id="assistant-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={1200}
                onChange={(e) => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(160, e.target.scrollHeight) + 'px'
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send(input)
                  }
                }}
                placeholder={empty ? 'e.g. My sister turns 30, she loves books and tea, around $50' : 'Add a detail or ask for something different'}
                className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2.5 leading-relaxed placeholder:text-ink-faint focus:outline-none"
              />
              <button type="submit" disabled={!input.trim() || pending} className="grid size-11 shrink-0 place-items-center rounded-full bg-terracotta text-paper transition-colors hover:bg-terracotta-deep disabled:bg-linen disabled:text-ink-faint" aria-label="Send">
                <ArrowUp className="size-5" />
              </button>
            </div>
            <p className="mt-2 px-2 text-xs text-ink-faint">Enter to send, Shift + Enter for a new line. Suggestions come only from the Gift Detective collection.</p>
          </form>
        </section>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <CaseNotes brief={brief} canSave={!!user && (brief.interests.length > 0 || !!brief.recipient)} onSave={savePerson} />
          {!user && <p className="px-2 text-sm text-ink-faint"><Link to="/login" className="underline underline-offset-4">Sign in</Link> to save the people you shop for to your Gift Calendar.</p>}
        </div>
      </div>
    </div>
  )
}
