import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, ImageIcon, Lock, Mic, ShoppingBag, Type, Video } from 'lucide-react'
import { Badge, Button, PageHeader, TextArea, TextField } from '../components/ui'
import { MessageSheet, QrCard, THEME_STYLES } from '../components/secret/SecretParts'
import { EMPTY_MESSAGE, useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type { MessageTheme, SecretMessageDraft } from '../types'
import { cx } from '../lib/format'
import { useSeo } from '../lib/seo'
import { env } from '../config/env'

export const MESSAGE_MAX = 600
export const PREVIEW_KEY = 'gd:reveal-preview'

export function validateMessage(m: SecretMessageDraft) {
  const errors: Partial<Record<keyof SecretMessageDraft, string>> = {}
  if (!m.body.trim()) errors.body = 'Write a message, even a short one.'
  else if (m.body.length > MESSAGE_MAX) errors.body = `Keep it under ${MESSAGE_MAX} characters.`
  if (!m.senderName.trim()) errors.senderName = 'Add how you’d like to sign it.'
  return errors
}

export function openRevealPreview(m: SecretMessageDraft) {
  localStorage.setItem(PREVIEW_KEY, JSON.stringify(m))
  const url = env.routerMode === 'hash' ? `${window.location.pathname}#/m/preview` : '/m/preview'
  window.open(url, '_blank', 'noopener')
}

export function MessageComposer({ value, onChange, errors }: { value: SecretMessageDraft; onChange: (m: SecretMessageDraft) => void; errors: Partial<Record<keyof SecretMessageDraft, string>> }) {
  const set = <K extends keyof SecretMessageDraft>(k: K, v: SecretMessageDraft[K]) => onChange({ ...value, [k]: v })
  const kinds = [
    { k: 'text', label: 'Written note', icon: Type, ready: true },
    { k: 'audio', label: 'Voice note', icon: Mic, ready: false },
    { k: 'video', label: 'Video', icon: Video, ready: false },
    { k: 'photo', label: 'Photo memories', icon: ImageIcon, ready: false },
  ] as const
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Message type</legend>
        <div className="flex flex-wrap gap-2">
          {kinds.map(({ k, label, icon: Icon, ready }) => (
            <button key={k} type="button" disabled={!ready} aria-pressed={value.kind === k} onClick={() => ready && set('kind', k)} className={cx('inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm', value.kind === k ? 'border-ink bg-ink text-paper' : 'border-linen text-ink-faint')}>
              <Icon className="size-4" aria-hidden />
              {label}
              {!ready && <span className="text-[11px]">Coming soon</span>}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="To" optional placeholder="Their name" maxLength={40} value={value.recipientName} onChange={(e) => set('recipientName', e.target.value)} />
        <TextField label="Signed" placeholder="Your name" maxLength={40} value={value.senderName} error={errors.senderName} onChange={(e) => set('senderName', e.target.value)} />
      </div>
      <TextArea label="Your message" rows={6} maxLength={MESSAGE_MAX} placeholder="Something only they would understand…" value={value.body} error={errors.body} onChange={(e) => set('body', e.target.value)} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Card colour</legend>
        <div className="flex gap-3">
          {(Object.keys(THEME_STYLES) as MessageTheme[]).map((t) => (
            <button key={t} type="button" onClick={() => set('theme', t)} aria-pressed={value.theme === t} className={cx('flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm', value.theme === t ? 'border-ink' : 'border-linen text-ink-soft')}>
              <span className="size-4 rounded-full" style={{ background: THEME_STYLES[t].swatch }} aria-hidden />
              {THEME_STYLES[t].label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

export default function SecretMessage() {
  useSeo({ title: 'Secret Message', description: 'Add a private message to any Gift Detective order. The recipient scans a QR card in the box to reveal it. Free with every order.' })
  const cart = useCart()
  const nav = useNavigate()
  const toast = useToast()
  const [draft, setDraft] = useState<SecretMessageDraft>(cart.message ?? EMPTY_MESSAGE)
  const [errors, setErrors] = useState<ReturnType<typeof validateMessage>>({})

  const attach = () => {
    const e = validateMessage(draft)
    setErrors(e)
    if (Object.keys(e).length) return
    cart.setMessage(draft)
    toast('Secret Message added to your order')
    nav(cart.items.length ? '/cart' : '/shop')
  }

  return (
    <>
      <PageHeader title="Some Messages Deserve a Special Reveal." intro="Add a personal message to your gift. The recipient scans a QR code and discovers a private message created just for them.">
        <div className="mt-6 flex flex-wrap gap-2">
          <Badge tone="terracotta">Free with every order</Badge>
          <Badge tone="lavender">
            <Lock className="size-3" aria-hidden />
            Private, unguessable link
          </Badge>
        </div>
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="compose" className="rounded-[var(--radius-panel)] bg-white/70 p-6 ring-1 ring-linen sm:p-8">
          <h2 id="compose" className="text-3xl">
            Write it
          </h2>
          <div className="mt-6">
            <MessageComposer value={draft} onChange={setDraft} errors={errors} />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={attach}>
              <ShoppingBag className="size-4" aria-hidden />
              {cart.items.length ? 'Add to my order' : 'Save and choose a box'}
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={() => {
                const e = validateMessage(draft)
                setErrors(e)
                if (!Object.keys(e).length) openRevealPreview(draft)
              }}
            >
              <Eye className="size-4" aria-hidden />
              Preview the reveal
            </Button>
          </div>
        </section>

        <section aria-labelledby="preview" className="space-y-8">
          <h2 id="preview" className="sr-only">
            Preview
          </h2>
          <div>
            <p className="mb-3 text-sm text-ink-faint">What they’ll read</p>
            <MessageSheet message={draft} />
          </div>
          <div className="flex flex-col items-center gap-6 rounded-[var(--radius-panel)] bg-cream/70 p-8 sm:flex-row sm:items-start">
            <QrCard url={null} recipientName={draft.recipientName} theme={draft.theme} className="-rotate-2" />
            <div className="text-sm text-ink-soft">
              <p className="font-display text-xl text-ink">The card in the box</p>
              <ol className="mt-3 space-y-2">
                <li>1. We create a unique, unguessable link when you place the order.</li>
                <li>2. The QR card is printed and packed with the gift. You can also print it yourself.</li>
                <li>3. They scan it, tap “Reveal Your Message”, and read it on their phone.</li>
              </ol>
              <p className="mt-4">Messages aren’t listed or searchable anywhere. Only someone with the card can open it.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
