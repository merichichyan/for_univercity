import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import type { MessageTheme, SecretMessageDraft } from '../../types'
import { cx } from '../../lib/format'
import { env } from '../../config/env'

export const THEME_STYLES: Record<MessageTheme, { card: string; ink: string; accent: string; label: string; swatch: string }> = {
  lavender: { card: 'bg-mist', ink: 'text-ink', accent: '#6F6396', label: 'Lavender', swatch: '#CFC6E2' },
  terracotta: { card: 'bg-blush', ink: 'text-ink', accent: '#964530', label: 'Terracotta', swatch: '#E9B9A3' },
  linen: { card: 'bg-cream', ink: 'text-ink', accent: '#5D5664', label: 'Linen', swatch: '#E5D9C6' },
}

/** Builds the private reveal URL. Hash routing is used in static preview builds. */
export function revealUrl(token: string) {
  const origin = env.publicSiteUrl || window.location.origin + (env.routerMode === 'hash' ? window.location.pathname : '')
  return env.routerMode === 'hash' ? `${origin}#/m/${token}` : `${origin}/m/${token}`
}

export function useQrSvg(text: string | null) {
  const [svg, setSvg] = useState<string>('')
  useEffect(() => {
    if (!text) return setSvg('')
    QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#2E2A33', light: '#00000000' } }).then(setSvg)
  }, [text])
  return svg
}

/** The printable card that goes into the box. */
export function QrCard({ url, recipientName, theme = 'lavender', className }: { url: string | null; recipientName?: string; theme?: MessageTheme; className?: string }) {
  const svg = useQrSvg(url)
  const t = THEME_STYLES[theme]
  return (
    <div className={cx('relative flex w-[280px] flex-col items-center rounded-[18px] border border-linen bg-[#FFFDF8] px-7 pb-7 pt-8 text-center shadow-[0_24px_50px_-30px_rgba(46,42,51,.45)]', className)}>
      <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-[18px]" style={{ background: t.swatch }} />
      <p className="font-display text-[1.35rem] leading-tight">{recipientName ? `For ${recipientName}` : 'For you'}</p>
      <p className="mt-1.5 text-[0.8rem] text-ink-soft">Someone left you a private message.</p>
      <div className="mt-5 grid size-40 place-items-center rounded-xl bg-white p-3">
        {svg ? (
          <div className="size-full [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR code that opens the private message" />
        ) : (
          <div className="grid size-full place-items-center rounded-lg border border-dashed border-sand px-3 text-xs text-ink-faint">Your QR code is created when the order is placed</div>
        )}
      </div>
      <p className="mt-5 text-[0.8rem] text-ink-soft">Scan with your phone camera</p>
      <p className="mt-3 font-display text-sm text-ink-faint">Gift Detective</p>
    </div>
  )
}

/** How the message looks once revealed. Used in composer preview and on the reveal page. */
export function MessageSheet({ message, className }: { message: Pick<SecretMessageDraft, 'body' | 'senderName' | 'recipientName' | 'theme'>; className?: string }) {
  const t = THEME_STYLES[message.theme]
  return (
    <div className={cx('relative rounded-[22px] px-7 py-9 sm:px-10', t.card, className)}>
      <svg className="absolute right-6 top-6 size-9 opacity-80" viewBox="0 0 40 40" aria-hidden>
        <polygon points="20,4 36,20 20,36 4,20" fill="none" stroke={t.accent} strokeWidth="1.2" strokeDasharray="3 2.5" />
        <polygon points="20,12 28,20 20,28 12,20" fill={t.accent} opacity=".25" />
      </svg>
      <p className="font-display text-2xl">{message.recipientName ? `Dear ${message.recipientName},` : 'Hello,'}</p>
      <p className={cx('mt-5 whitespace-pre-wrap font-display text-[1.35rem] leading-[1.55]', t.ink, !message.body && 'text-ink-faint')}>{message.body || 'Your message will appear here as you write it.'}</p>
      <p className="mt-8 text-right font-display text-xl" style={{ color: t.accent }}>
        {message.senderName ? `— ${message.senderName}` : '— your name'}
      </p>
    </div>
  )
}
