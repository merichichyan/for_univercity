import { useState, type FormEvent, type ReactNode } from 'react'
import { Figure, THEMES } from '../components/art/papercraft'
import { Button, ButtonLink, PageHeader, TextArea, TextField } from '../components/ui'
import { useSeo } from '../lib/seo'

const CONTACT_EMAIL = 'hello@giftdetective.example'

function Prose({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-3xl space-y-5 px-5 leading-relaxed text-ink-soft sm:px-8 [&_h2]:pt-6 [&_h2]:text-3xl [&_h2]:text-ink [&_strong]:text-ink">{children}</div>
}

export function About() {
  useSeo({ title: 'About us', description: 'Gift Detective makes papercraft gift boxes: a real gift inside, a figure to fold, and a secret message to reveal.' })
  return (
    <>
      <PageHeader title="We think the wrapping should be part of the gift." intro="Gift Detective started with a simple frustration: most gifts are over the moment the paper comes off. We wanted the opening to last a little longer." />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 md:grid-cols-2">
        <div className="die-cut grid aspect-square place-items-center rounded-[var(--radius-panel)] bg-mist">
          <svg viewBox="-10 -6 180 172" className="w-3/5" aria-hidden><Figure kind="owl" theme={THEMES.owl} /></svg>
        </div>
        <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
          <p>Every box we make holds a real, useful gift, chosen to last. Next to it sit the flat, pre-scored pieces of a paper figure, so the person who receives it gets something to make with their hands, not just something to unwrap.</p>
          <p>We design each papercraft in our studio and test every fold. The boxes are made to be kept, and the Secret Message card means the most personal part of the gift can stay private until the right moment.</p>
          <p>The Gift Detective assistant exists for the moments when you know the person well but can’t think of the thing. Tell it about them, and it will help you find a box that fits.</p>
        </div>
      </div>
      <div className="mx-auto mt-16 max-w-6xl px-5 sm:px-8">
        <ButtonLink to="/shop">Explore the boxes</ButtonLink>
      </div>
    </>
  )
}

export function Contact() {
  useSeo({ title: 'Contact', description: 'Questions about an order, a box or a Secret Message? Write to the Gift Detective studio.' })
  const [f, setF] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.name.trim()) errs.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) errs.email = 'Enter a valid email.'
    if (f.message.trim().length < 10) errs.message = 'Tell us a little more (10 characters or more).'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const body = `${f.message}\n\n${f.name}\n${f.email}`
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Question from ' + f.name)}&body=${encodeURIComponent(body)}`
  }
  return (
    <>
      <PageHeader title="Contact" intro="Questions about an order, a box, or a Secret Message? We reply within one working day." />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 md:grid-cols-[1.3fr_1fr]">
        <form onSubmit={submit} noValidate className="space-y-4 rounded-[var(--radius-panel)] bg-white/70 p-6 ring-1 ring-linen sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" autoComplete="name" value={f.name} error={errors.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <TextField label="Email" type="email" autoComplete="email" value={f.email} error={errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </div>
          <TextArea label="Message" rows={6} maxLength={2000} value={f.message} error={errors.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
          <Button type="submit">Open in my email app</Button>
          <p className="text-xs text-ink-faint">This opens a pre-filled email to {CONTACT_EMAIL}. A direct contact form can be connected to the server later.</p>
        </form>
        <div className="space-y-6 text-ink-soft">
          <div><p className="font-display text-2xl text-ink">Email</p><a className="underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></div>
          <div><p className="font-display text-2xl text-ink">Order questions</p><p>Include your order number, which starts with GD-.</p></div>
          <div><p className="font-display text-2xl text-ink">Studio</p><p>Placeholder address, 0001 Your City</p></div>
        </div>
      </div>
    </>
  )
}

export function Privacy() {
  useSeo({ title: 'Privacy policy' })
  return (
    <>
      <PageHeader title="Privacy policy" intro="Placeholder text describing how this build handles data. Have it reviewed by a lawyer before launch." />
      <Prose>
        <h2>What we store</h2>
        <p>Your account details (name, email, optional phone), the people and dates you save in Gift Calendar, your favourites, and your orders with delivery details.</p>
        <h2>Secret Messages</h2>
        <p>Messages are stored against your order and opened only through a random, unguessable link printed as a QR code. We store a one-way hash of that link, not the link itself. Messages are not listed, indexed by search engines, or visible to other customers. Studio staff can see message text only when supporting an order.</p>
        <h2>Gift Detective AI</h2>
        <p>What you type to the assistant is sent to our server and, when AI is enabled, to our AI provider to generate suggestions. Avoid sharing sensitive information about other people. Conversations are not used to build a profile of you.</p>
        <h2>Your choices</h2>
        <p>You can edit or delete saved people and dates at any time, and ask us to delete your account by writing to the studio.</p>
      </Prose>
    </>
  )
}

export function Terms() {
  useSeo({ title: 'Terms and conditions' })
  return (
    <>
      <PageHeader title="Terms and conditions" intro="Placeholder terms for this build. Replace with reviewed terms before taking real orders." />
      <Prose>
        <h2>Orders and prices</h2>
        <p>Prices shown are placeholders. Orders placed in demo mode are not binding and are never charged or shipped.</p>
        <h2>Personalisation</h2>
        <p>Personalised items are made to order. Please check names and dates carefully before placing your order.</p>
        <h2>Secret Messages</h2>
        <p>You are responsible for the content of your messages. We may withdraw a message that is abusive or unlawful.</p>
        <h2>Papercraft</h2>
        <p>Papercraft pieces contain small parts and are not suitable for children under 3.</p>
      </Prose>
    </>
  )
}

export function NotFound() {
  useSeo({ title: 'Page not found', noindex: true })
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <svg viewBox="-10 -6 180 172" className="mx-auto w-40" aria-hidden><Figure kind="cat" theme={THEMES.cat} /></svg>
      <h1 className="mt-6 text-5xl">This page went missing.</h1>
      <p className="mt-4 text-ink-soft">The link may be old or mistyped. Even the detective couldn’t find it.</p>
      <div className="mt-8 flex justify-center gap-2">
        <ButtonLink to="/">Go home</ButtonLink>
        <ButtonLink to="/shop" variant="ghost">Browse boxes</ButtonLink>
      </div>
    </div>
  )
}
