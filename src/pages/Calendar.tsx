import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Download, Gift, List, Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { Badge, Button, ButtonLink, EmptyState, ErrorNote, Modal, PageHeader, SelectField, Spinner, TextArea, TextField } from '../components/ui'
import { ProductArt } from '../components/art/papercraft'
import { useAuth } from '../context/AuthContext'
import { useCatalog } from '../context/CatalogContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../services/backend'
import { DEMO_ACCOUNTS } from '../services/demoBackend'
import { matchProducts } from '../services/ai/demoEngine'
import type { DateType, GiftRecord, ImportantDate, Person } from '../types'
import { buildIcs, occursOn, relativeDays, upcoming } from '../lib/dates'
import { cx, formatDate, formatPrice, toYmd } from '../lib/format'
import { useSeo } from '../lib/seo'

/* ── Forms ─────────────────────────────────────────────────────────────── */

function PersonForm({ initial, onDone }: { initial?: Person; onDone: () => void }) {
  const toast = useToast()
  const [name, setName] = useState(initial?.name ?? '')
  const [relationship, setRelationship] = useState(initial?.relationship ?? '')
  const [interests, setInterests] = useState((initial?.interests ?? []).join(', '))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [err, setErr] = useState<string>()
  const [saving, setSaving] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setErr('Add a name.')
    setSaving(true)
    try {
      await backend.savePerson({ id: initial?.id, name: name.trim(), relationship: relationship.trim(), interests: interests.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12), notes: notes.trim() })
      toast(initial ? `Updated ${name}` : `Added ${name}`)
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" required value={name} error={err} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus />
        <TextField label="Relationship" optional placeholder="e.g. Best friend" maxLength={40} value={relationship} onChange={(e) => setRelationship(e.target.value)} />
      </div>
      <TextField label="Interests" optional placeholder="art, cats, tea" hint="Separate with commas. Used to suggest boxes." value={interests} onChange={(e) => setInterests(e.target.value)} />
      <TextArea label="Notes" optional rows={3} maxLength={400} placeholder="Sizes, allergies, things they mentioned wanting…" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="quiet" onClick={onDone}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial ? 'Save changes' : 'Add person'}</Button>
      </div>
    </form>
  )
}

function DateForm({ initial, people, presetDate, onDone }: { initial?: ImportantDate; people: Person[]; presetDate?: string; onDone: () => void }) {
  const toast = useToast()
  const [f, setF] = useState({
    title: initial?.title ?? '',
    personId: initial?.personId ?? '',
    type: (initial?.type ?? 'birthday') as DateType,
    date: initial?.date ?? presetDate ?? '',
    recurring: initial?.recurring ?? true,
    remindDaysBefore: initial?.remindDaysBefore ?? 14,
    notes: initial?.notes ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const person = people.find((p) => p.id === f.personId)
  const suggestedTitle = person ? `${person.name}’s ${f.type === 'other' ? 'day' : f.type}` : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const title = f.title.trim() || suggestedTitle
    if (!title) errs.title = 'Give the date a name, or choose a person.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) errs.date = 'Choose a date.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await backend.saveDate({ id: initial?.id, ...f, title, personId: f.personId || null })
      toast(initial ? 'Date updated' : 'Date saved')
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Person" optional value={f.personId} onChange={(e) => setF({ ...f, personId: e.target.value })}>
          <option value="">No one in particular</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </SelectField>
        <SelectField label="Type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as DateType })}>
          <option value="birthday">Birthday</option>
          <option value="anniversary">Anniversary</option>
          <option value="other">Other date</option>
        </SelectField>
      </div>
      <TextField label="Name of the date" placeholder={suggestedTitle || 'e.g. Graduation day'} value={f.title} error={errors.title} maxLength={60} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Date" type="date" value={f.date} error={errors.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <SelectField label="Remind me" value={String(f.remindDaysBefore)} onChange={(e) => setF({ ...f, remindDaysBefore: Number(e.target.value) })}>
          {[3, 7, 14, 21, 30].map((d) => (
            <option key={d} value={d}>{d} days before</option>
          ))}
        </SelectField>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={f.recurring} onChange={(e) => setF({ ...f, recurring: e.target.checked })} className="size-4 accent-[#6F6396]" />
        Repeats every year
      </label>
      <TextArea label="Notes" optional rows={2} maxLength={300} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="quiet" onClick={onDone}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial ? 'Save changes' : 'Save date'}</Button>
      </div>
    </form>
  )
}

function GiftForm({ person, people, onDone }: { person?: Person; people: Person[]; onDone: () => void }) {
  const toast = useToast()
  const [f, setF] = useState({ personId: person?.id ?? '', description: '', occasion: '', givenOn: toYmd(new Date()), notes: '' })
  const [err, setErr] = useState<string>()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.description.trim()) return setErr('Describe the gift.')
    try {
      await backend.saveGift({ ...f, personId: f.personId || null })
      toast('Gift noted')
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error')
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <SelectField label="Given to" value={f.personId} onChange={(e) => setF({ ...f, personId: e.target.value })}>
        <option value="">Someone not in my list</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </SelectField>
      <TextField label="What you gave" value={f.description} error={err} maxLength={80} onChange={(e) => setF({ ...f, description: e.target.value })} autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Occasion" optional value={f.occasion} maxLength={40} onChange={(e) => setF({ ...f, occasion: e.target.value })} />
        <TextField label="Date" type="date" value={f.givenOn} onChange={(e) => setF({ ...f, givenOn: e.target.value })} />
      </div>
      <TextArea label="How it went" optional rows={2} maxLength={300} placeholder="Did they love it? Use it?" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="quiet" onClick={onDone}>Cancel</Button>
        <Button type="submit">Save gift note</Button>
      </div>
    </form>
  )
}

/* ── Month grid ─────────────────────────────────────────────────────────── */

function MonthView({ dates, onPick, onOpen }: { dates: ImportantDate[]; onPick: (ymd: string) => void; onOpen: (d: ImportantDate) => void }) {
  const [cursor, setCursor] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const first = (cursor.getDay() + 6) % 7 // Monday start
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((first + daysInMonth) / 7) * 7 }, (_, i) => {
    const day = i - first + 1
    return day >= 1 && day <= daysInMonth ? new Date(cursor.getFullYear(), cursor.getMonth(), day) : null
  })
  const today = toYmd(new Date())
  return (
    <div className="rounded-[var(--radius-card)] bg-white/70 p-4 ring-1 ring-linen sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-3xl" aria-live="polite">{new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(cursor)}</h3>
        <div className="flex gap-1">
          <button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft className="size-5" /></button>
          <button className="rounded-full px-3 text-sm hover:bg-ink/5" onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)) }}>Today</button>
          <button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-ink-faint" aria-hidden>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-2">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (!c) return <div key={i} />
          const ymd = toYmd(c)
          const evs = dates.filter((d) => occursOn(d, c))
          return (
            <div key={i} className={cx('group relative flex min-h-20 flex-col rounded-xl border p-1.5 text-left sm:min-h-24', ymd === today ? 'border-lavender bg-mist/60' : 'border-linen/70 bg-paper')}>
              <button onClick={() => onPick(ymd)} className="self-start rounded-md px-1 text-sm tabular-nums hover:bg-ink/5" aria-label={`Add a date on ${formatDate(ymd)}`}>{c.getDate()}</button>
              <div className="mt-1 space-y-1">
                {evs.map((e) => (
                  <button key={e.id} onClick={() => onOpen(e)} className={cx('block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[11px] leading-tight', e.type === 'birthday' ? 'bg-blush text-terracotta-deep' : e.type === 'anniversary' ? 'bg-mist text-lavender-deep' : 'bg-cream text-ink-soft')}>
                    {e.title}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Page ──────────────────────────────────────────────────────────────── */

type ModalState = { kind: 'person'; person?: Person } | { kind: 'date'; date?: ImportantDate; preset?: string } | { kind: 'gift'; person?: Person } | null

function SignedOutCalendar() {
  const { signIn } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <>
      <PageHeader title="Never Miss a Meaningful Moment." intro="Keep birthdays, anniversaries, and special dates in one place. Get reminders and thoughtful gift suggestions before the big day." />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-8 rounded-[var(--radius-panel)] bg-cream/70 p-8 sm:p-12 md:grid-cols-[1.2fr_1fr] md:items-center">
          <ul className="space-y-4 text-ink-soft">
            <li className="flex gap-3"><UserPlus className="mt-0.5 size-5 shrink-0 text-lavender-deep" aria-hidden />Save the people you buy for, with their interests and notes.</li>
            <li className="flex gap-3"><CalendarDays className="mt-0.5 size-5 shrink-0 text-lavender-deep" aria-hidden />See every birthday and anniversary in a month view or as a list.</li>
            <li className="flex gap-3"><Bell className="mt-0.5 size-5 shrink-0 text-lavender-deep" aria-hidden />Get reminders days before, with boxes matched to their interests.</li>
            <li className="flex gap-3"><Gift className="mt-0.5 size-5 shrink-0 text-lavender-deep" aria-hidden />Note what you gave last time, so you never repeat yourself.</li>
          </ul>
          <div className="space-y-3 rounded-[var(--radius-card)] bg-paper p-6">
            <p className="font-display text-2xl">Your calendar is private to your account.</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <ButtonLink to="/signup" state={{ from: '/calendar' }}>Create an account</ButtonLink>
              <ButtonLink to="/login" state={{ from: '/calendar' }} variant="ghost">Sign in</ButtonLink>
            </div>
            {backend.mode === 'demo' && (
              <Button
                variant="quiet"
                size="sm"
                loading={busy}
                onClick={async () => {
                  setBusy(true)
                  try {
                    await signIn(DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password)
                    toast('Signed in as the sample customer')
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                Try it with the sample account
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function Calendar() {
  useSeo({ title: 'Gift Calendar', description: 'Keep birthdays, anniversaries and special dates in one place, with reminders and gift suggestions before the day.' })
  const { user, loading: authLoading } = useAuth()
  const { products } = useCatalog()
  const nav = useNavigate()
  const toast = useToast()
  const [people, setPeople] = useState<Person[]>([])
  const [dates, setDates] = useState<ImportantDate[]>([])
  const [gifts, setGifts] = useState<GiftRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'upcoming' | 'month'>('upcoming')
  const [modal, setModal] = useState<ModalState>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, d, g] = await Promise.all([backend.listPeople(), backend.listDates(), backend.listGifts()])
      setPeople(p)
      setDates(d)
      setGifts(g)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your calendar could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const events = useMemo(() => upcoming(dates, 365), [dates])
  const due = events.filter((e) => e.isReminderDue)
  const personOf = (id?: string | null) => people.find((p) => p.id === id)

  if (authLoading) return <Spinner />
  if (!user) return <SignedOutCalendar />

  const close = () => setModal(null)
  const done = () => {
    close()
    load()
  }

  const exportIcs = () => {
    const blob = new Blob([buildIcs(dates)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'gift-calendar.ics'
    a.click()
    URL.revokeObjectURL(a.href)
    toast('Calendar file downloaded')
  }

  const findGiftPrompt = (d: ImportantDate) => {
    const p = personOf(d.personId)
    const occ = d.type === 'other' ? d.title : d.type
    return `I need a ${occ} gift for ${p ? `${p.name}, my ${p.relationship || 'friend'}` : 'someone special'}.${p?.interests.length ? ` They love ${p.interests.join(', ')}.` : ''}`
  }

  return (
    <>
      <PageHeader title="Gift Calendar" intro={`Hello ${user.fullName.split(' ')[0]}. Here’s what’s coming up, and who it’s for.`}>
        <div className="mt-7 flex flex-wrap gap-2">
          <Button onClick={() => setModal({ kind: 'date' })}><Plus className="size-4" aria-hidden />Add a date</Button>
          <Button variant="ghost" onClick={() => setModal({ kind: 'person' })}><UserPlus className="size-4" aria-hidden />Add a person</Button>
          <Button variant="ghost" onClick={exportIcs} disabled={!dates.length}><Download className="size-4" aria-hidden />Download .ics</Button>
          <Button variant="ghost" disabled title="Google Calendar sync isn’t available yet">Connect Google Calendar<Badge className="ml-1">Coming soon</Badge></Button>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-14 px-5 sm:px-8">
        {loading ? (
          <Spinner label="Loading your calendar" />
        ) : error ? (
          <ErrorNote onRetry={load}>{error}</ErrorNote>
        ) : (
          <>
            {due.length > 0 && (
              <section aria-labelledby="reminders">
                <h2 id="reminders" className="flex items-center gap-2 text-3xl"><Bell className="size-6 text-terracotta" aria-hidden />Reminders</h2>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {due.map((e) => {
                    const p = personOf(e.date.personId)
                    const picks = matchProducts(products, p?.interests ?? [], e.date.type === 'other' ? undefined : e.date.type)
                    return (
                      <article key={e.date.id} className="rounded-[var(--radius-card)] bg-blush/50 p-6">
                        <p className="text-sm font-medium text-terracotta-deep">{relativeDays(e.inDays)}, {formatDate(toYmd(e.on), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                        <h3 className="mt-1 text-3xl">{e.date.title}</h3>
                        {picks.length > 0 && (
                          <>
                            <p className="mt-4 text-sm text-ink-soft">Matched to {p ? `${p.name}’s` : 'their'} interests</p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {picks.map((pr) => (
                                <Link key={pr.id} to={`/shop/${pr.slug}`} className="flex items-center gap-3 rounded-2xl bg-paper p-2 pr-3 hover:ring-1 hover:ring-terracotta/40">
                                  <ProductArt art={pr.art} title="" className="size-14 shrink-0 rounded-xl" />
                                  <span className="text-sm"><span className="block font-medium">{pr.name}</span><span className="text-ink-soft">{formatPrice(pr.priceCents)}</span></span>
                                </Link>
                              ))}
                            </div>
                          </>
                        )}
                        <Button size="sm" variant="secondary" className="mt-5" onClick={() => nav(`/assistant?q=${encodeURIComponent(findGiftPrompt(e.date))}`)}>Ask the Gift Detective</Button>
                      </article>
                    )
                  })}
                </div>
                <p className="mt-3 text-sm text-ink-faint">Reminders appear here when a date is inside its reminder window. Email reminders are coming soon.</p>
              </section>
            )}

            <section aria-labelledby="dates">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 id="dates" className="text-3xl">Important dates</h2>
                <div className="flex rounded-full bg-cream p-1" role="tablist" aria-label="Calendar view">
                  {(
                    [
                      ['upcoming', 'Upcoming', List],
                      ['month', 'Month', CalendarDays],
                    ] as const
                  ).map(([v, label, Icon]) => (
                    <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx('flex items-center gap-2 rounded-full px-4 py-1.5 text-sm', view === v ? 'bg-paper shadow-sm' : 'text-ink-soft')}>
                      <Icon className="size-4" aria-hidden />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6">
                {view === 'month' ? (
                  <MonthView dates={dates} onPick={(ymd) => setModal({ kind: 'date', preset: ymd })} onOpen={(d) => setModal({ kind: 'date', date: d })} />
                ) : events.length === 0 ? (
                  <EmptyState icon={<CalendarDays className="size-8" />} title="No dates yet" body="Add a birthday or anniversary and we’ll remind you before it arrives." action={<Button onClick={() => setModal({ kind: 'date' })}>Add a date</Button>} />
                ) : (
                  <ul className="rounded-[var(--radius-card)] bg-white/70 ring-1 ring-linen">
                    {events.map((e) => {
                      const p = personOf(e.date.personId)
                      return (
                        <li key={e.date.id} className="flex flex-wrap items-center gap-4 border-b border-dashed border-sand px-5 py-4 last:border-0">
                          <div className="w-16 shrink-0 text-center">
                            <p className="font-display text-3xl leading-none">{e.on.getDate()}</p>
                            <p className="text-xs text-ink-faint">{new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(e.on)}</p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{e.date.title}</p>
                            <p className="text-sm text-ink-soft">
                              {relativeDays(e.inDays)}
                              {p?.interests.length ? `. Loves ${p.interests.slice(0, 3).join(', ')}` : ''}
                            </p>
                          </div>
                          {e.isReminderDue && <Badge tone="terracotta">Reminder on</Badge>}
                          <div className="flex gap-1">
                            <button className="rounded-full p-2 text-ink-soft hover:bg-ink/5" onClick={() => setModal({ kind: 'date', date: e.date })} aria-label={`Edit ${e.date.title}`}><Pencil className="size-4" /></button>
                            <button
                              className="rounded-full p-2 text-ink-soft hover:bg-danger/10 hover:text-danger"
                              aria-label={`Delete ${e.date.title}`}
                              onClick={async () => {
                                await backend.deleteDate(e.date.id)
                                toast('Date deleted')
                                load()
                              }}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </section>

            <section aria-labelledby="people">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 id="people" className="text-3xl">People</h2>
                <Button variant="ghost" size="sm" onClick={() => setModal({ kind: 'gift' })}><Gift className="size-4" aria-hidden />Note a past gift</Button>
              </div>
              {people.length === 0 ? (
                <div className="mt-6"><EmptyState icon={<UserPlus className="size-8" />} title="Add the people you buy for" body="Their interests power the gift suggestions in your reminders." action={<Button onClick={() => setModal({ kind: 'person' })}>Add a person</Button>} /></div>
              ) : (
                <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {people.map((p) => {
                    const history = gifts.filter((g) => g.personId === p.id)
                    return (
                      <article key={p.id} className="flex flex-col rounded-[var(--radius-card)] bg-cream/70 p-6">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-2xl">{p.name}</h3>
                            {p.relationship && <p className="text-sm text-ink-soft">{p.relationship}</p>}
                          </div>
                          <div className="flex">
                            <button className="rounded-full p-2 text-ink-soft hover:bg-ink/5" onClick={() => setModal({ kind: 'person', person: p })} aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></button>
                            <button
                              className="rounded-full p-2 text-ink-soft hover:bg-danger/10 hover:text-danger"
                              aria-label={`Delete ${p.name}`}
                              onClick={async () => {
                                if (!window.confirm(`Delete ${p.name}? Their dates stay in your calendar.`)) return
                                await backend.deletePerson(p.id)
                                toast(`Deleted ${p.name}`)
                                load()
                              }}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                        {p.interests.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {p.interests.map((i) => <span key={i} className="rounded-full bg-paper px-2.5 py-1 text-xs">{i}</span>)}
                          </div>
                        )}
                        {p.notes && <p className="mt-3 text-sm text-ink-soft">{p.notes}</p>}
                        <div className="mt-4 border-t border-dashed border-sand pt-3">
                          <p className="text-xs text-ink-faint">Past gifts</p>
                          {history.length ? (
                            <ul className="mt-1.5 space-y-1 text-sm">
                              {history.map((g) => (
                                <li key={g.id} className="flex justify-between gap-2">
                                  <span>{g.description}{g.occasion ? <span className="text-ink-faint">, {g.occasion}</span> : null}</span>
                                  <span className="shrink-0 text-ink-faint">{new Date(g.givenOn).getFullYear()}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-sm text-ink-faint">None noted yet.</p>
                          )}
                        </div>
                        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm">
                          <button className="font-medium text-lavender-deep hover:text-ink" onClick={() => setModal({ kind: 'gift', person: p })}>Note a gift</button>
                          <Link className="font-medium text-lavender-deep hover:text-ink" to={`/assistant?q=${encodeURIComponent(`A gift for ${p.name}, my ${p.relationship || 'friend'}. They love ${p.interests.join(', ') || 'surprises'}.`)}`}>Find a gift</Link>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <Modal open={modal?.kind === 'person'} onClose={close} title={modal?.kind === 'person' && modal.person ? `Edit ${modal.person.name}` : 'Add a person'}>
        {modal?.kind === 'person' && <PersonForm initial={modal.person} onDone={done} />}
      </Modal>
      <Modal open={modal?.kind === 'date'} onClose={close} title={modal?.kind === 'date' && modal.date ? 'Edit date' : 'Add a date'}>
        {modal?.kind === 'date' && <DateForm initial={modal.date} presetDate={modal.preset} people={people} onDone={done} />}
      </Modal>
      <Modal open={modal?.kind === 'gift'} onClose={close} title="Note a past gift">
        {modal?.kind === 'gift' && <GiftForm person={modal.person} people={people} onDone={done} />}
      </Modal>
    </>
  )
}
