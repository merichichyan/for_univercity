import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { MessageSheet, THEME_STYLES } from '../components/secret/SecretParts'
import { Logo } from '../components/ui'
import { backend } from '../services/backend'
import type { RevealMessage, SecretMessageDraft } from '../types'
import { useSeo } from '../lib/seo'
import { PREVIEW_KEY } from './SecretMessage'

type Stage = 'loading' | 'closed' | 'opening' | 'open' | 'missing' | 'error'

function RevealBox({ opening, accent }: { opening: boolean; accent: string }) {
  return (
    <svg viewBox="0 0 240 230" className="w-56 sm:w-64" aria-hidden>
      <ellipse cx="120" cy="214" rx="92" ry="9" fill="rgba(46,42,51,.1)" />
      {/* card rising */}
      <g style={{ transform: opening ? 'translateY(-70px)' : 'translateY(0)', opacity: opening ? 1 : 0, transition: 'transform 1.1s cubic-bezier(.22,1,.36,1) .35s, opacity .4s ease .35s' }}>
        <rect x="70" y="60" width="100" height="74" rx="6" fill="#FFFDF8" stroke="#E5D9C6" />
        <rect x="86" y="80" width="68" height="4" rx="2" fill={accent} />
        <rect x="86" y="92" width="54" height="3" rx="1.5" fill="#E5D9C6" />
        <rect x="86" y="102" width="60" height="3" rx="1.5" fill="#E5D9C6" />
      </g>
      {/* box body */}
      <polygon points="190,112 214,98 214,196 190,210" fill="#E4D8C5" />
      <rect x="30" y="112" width="160" height="98" fill="#F6F1E8" />
      <rect x="100" y="112" width="20" height="98" fill={accent} />
      {/* lid */}
      <g style={{ transformOrigin: '30px 112px', transform: opening ? 'translate(-24px,-90px) rotate(-18deg)' : 'none', opacity: opening ? 0 : 1, transition: 'transform .9s cubic-bezier(.22,1,.36,1), opacity .6s ease .4s' }}>
        <polygon points="22,90 198,90 222,76 46,76" fill="#F9F5EE" />
        <rect x="22" y="90" width="176" height="24" fill="#E9DECD" />
        <polygon points="198,90 222,76 222,100 198,114" fill="#DDD0BB" />
        <rect x="100" y="90" width="20" height="24" fill={accent} />
        <polygon points="100,90 120,90 144,76 124,76" fill={accent} />
        <polygon points="110,84 76,62 80,92" fill={accent} />
        <polygon points="110,84 146,60 142,90" fill={accent} />
      </g>
    </svg>
  )
}

export default function Reveal() {
  const { token = '' } = useParams()
  const isPreview = token === 'preview'
  useSeo({ title: 'A little surprise', noindex: true })
  const [stage, setStage] = useState<Stage>('loading')
  const [msg, setMsg] = useState<RevealMessage | null>(null)

  useEffect(() => {
    if (isPreview) {
      try {
        const d = JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? 'null') as SecretMessageDraft | null
        if (d) {
          setMsg({ ...d, mediaUrl: null, createdAt: new Date().toISOString() })
          setStage('closed')
        } else setStage('missing')
      } catch {
        setStage('missing')
      }
      return
    }
    // Basic shape check before any lookup: tokens are 32 URL-safe characters.
    if (!/^[A-Za-z0-9_-]{24,64}$/.test(token)) return setStage('missing')
    backend
      .getSecretMessage(token)
      .then((m) => {
        setMsg(m)
        setStage(m ? 'closed' : 'missing')
      })
      .catch(() => setStage('error'))
  }, [token, isPreview])

  const theme = THEME_STYLES[msg?.theme ?? 'lavender']

  const reveal = () => {
    setStage('opening')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => setStage('open'), reduce ? 50 : 1700)
  }

  return (
    <div className="paper-grain flex min-h-dvh flex-col bg-paper">
      {isPreview && <div className="bg-ink py-2 text-center text-xs text-paper">Preview: this is how the recipient will see your message.</div>}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        {stage === 'loading' && (
          <p role="status" className="animate-pulse font-display text-2xl text-ink-soft">
            Unwrapping…
          </p>
        )}

        {(stage === 'closed' || stage === 'opening') && msg && (
          <div className="anim-fade flex flex-col items-center">
            <RevealBox opening={stage === 'opening'} accent={theme.swatch} />
            <h1 className="mt-8 text-[2.4rem] leading-tight sm:text-5xl" style={{ opacity: stage === 'opening' ? 0 : 1, transition: 'opacity .4s' }}>
              Someone has a little surprise for you…
            </h1>
            {msg.recipientName && <p className="mt-3 text-ink-soft">For {msg.recipientName}</p>}
            <button onClick={reveal} disabled={stage === 'opening'} className="mt-10 h-14 rounded-full bg-terracotta px-9 text-base font-medium text-paper shadow-[0_14px_30px_-16px_rgba(150,69,48,.9)] transition-colors hover:bg-terracotta-deep disabled:opacity-0">
              Reveal Your Message
            </button>
          </div>
        )}

        {stage === 'open' && msg && (
          <div className="anim-rise w-full text-left">
            <MessageSheet message={msg} />
            <p className="mt-8 text-center text-sm text-ink-faint">This message is private to you. Only someone with your card can open it.</p>
          </div>
        )}

        {stage === 'missing' && (
          <div className="anim-fade">
            <h1 className="text-4xl">This message isn’t available</h1>
            <p className="mt-4 text-ink-soft">The link may be incomplete, or the sender may have withdrawn it. Try scanning the card again, or ask the person who sent the gift.</p>
            {backend.mode === 'demo' && !isPreview && <p className="mt-4 text-sm text-ink-faint">In demo mode, messages open only in the browser where the order was placed.</p>}
          </div>
        )}

        {stage === 'error' && (
          <div className="anim-fade">
            <h1 className="text-4xl">The message couldn’t load</h1>
            <p className="mt-4 text-ink-soft">Check your connection and try again.</p>
            <button onClick={() => window.location.reload()} className="mt-6 rounded-full border border-ink/20 px-6 py-3">
              Try again
            </button>
          </div>
        )}
      </main>
      <footer className="pb-8 text-center opacity-70">
        <Logo className="scale-90" />
      </footer>
    </div>
  )
}
