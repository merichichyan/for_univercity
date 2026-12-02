import { Link } from 'react-router-dom'
import { Bell, Gift, Search, Sparkles } from 'lucide-react'
import { HeroArt, MiniQrCard } from '../components/art/HeroArt'
import { ClosedBox, Figure, FoldSheet, MainGift, OpenBox, THEMES } from '../components/art/papercraft'
import { ProductCard } from '../components/product/ProductCard'
import { Badge, ButtonLink, ErrorNote, Spinner } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { useSeo } from '../lib/seo'
import { QrCard } from '../components/secret/SecretParts'

function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1fr_1.12fr] lg:gap-6 lg:pb-24 lg:pt-14">
      <div className="anim-rise order-2 lg:order-1">
        <h1 className="text-[3.4rem] leading-[1.02] sm:text-[4.6rem] lg:text-[5.4rem]">A Gift Is Just the Beginning.</h1>
        <p className="mt-7 max-w-[32rem] text-lg leading-relaxed text-ink-soft sm:text-xl">Discover thoughtful gifts, create unforgettable surprises, and make every special moment matter.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink to="/assistant" size="lg">
            Find the Perfect Gift
          </ButtonLink>
          <ButtonLink to="/shop" size="lg" variant="ghost">
            Explore Our Boxes
          </ButtonLink>
        </div>
        <p className="mt-10 max-w-sm border-l-2 border-lavender pl-4 text-sm leading-relaxed text-ink-soft">
          Every box holds a real gift, a papercraft figure to fold, and a free secret message unlocked by QR.
        </p>
      </div>
      <div className="order-1 lg:order-2">
        <div className="die-cut paper-grain relative overflow-hidden rounded-[var(--radius-panel)] bg-mist">
          <HeroArt className="w-full" />
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  {
    title: 'Discover',
    body: "Tell us who you're shopping for.",
    art: (
      <svg viewBox="0 0 200 150" className="h-32 w-full" aria-hidden>
        <rect x="36" y="26" width="98" height="104" rx="4" fill="#FFFDF8" stroke="#E5D9C6" transform="rotate(-4 85 78)" />
        {[48, 62, 76, 90].map((y, i) => (
          <rect key={y} x="50" y={y} width={i === 3 ? 40 : 66} height="4" rx="2" fill={i === 0 ? '#9C8FBF' : '#E5D9C6'} transform="rotate(-4 85 78)" />
        ))}
        <circle cx="128" cy="86" r="26" fill="rgba(255,255,255,.5)" stroke="#2E2A33" strokeWidth="5" />
        <path d="M147 105 168 126" stroke="#2E2A33" strokeWidth="8" strokeLinecap="round" />
        <polygon points="118,78 128,70 136,84" fill="#E9C3B0" />
      </svg>
    ),
  },
  {
    title: 'Surprise',
    body: 'Choose a specially designed gift box.',
    art: (
      <svg viewBox="40 150 260 200" className="h-32 w-full" aria-hidden>
        <ClosedBox accent="#B4593F" tag="You" />
      </svg>
    ),
  },
  {
    title: 'Create a Memory',
    body: 'Let the recipient unwrap, discover, and enjoy the experience.',
    art: (
      <svg viewBox="-10 -6 180 172" className="h-32 w-full" aria-hidden>
        <Figure kind="owl" theme={THEMES.owl} />
      </svg>
    ),
  },
]

function HowItWorks() {
  return (
    <section aria-labelledby="how" className="bg-cream/60">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <h2 id="how" className="text-5xl sm:text-6xl">How it works</h2>
          <p className="mt-4 text-lg text-ink-soft">Three steps from “I have no idea” to the moment they open it.</p>
        </div>
        <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
          <div className="fold-line absolute left-[16%] right-[16%] top-[5.5rem] hidden md:block" aria-hidden />
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex flex-col rounded-[var(--radius-card)] bg-paper p-7">
              <div className="rounded-2xl bg-cream/70 py-4">{s.art}</div>
              <div className="mt-6 flex items-baseline gap-3">
                <span className="font-display text-2xl text-lavender-deep">{i + 1}</span>
                <h3 className="text-3xl">{s.title}</h3>
              </div>
              <p className="mt-2 text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function InsideTheBox() {
  const t = THEMES.bloom
  const callouts = [
    { k: 'The box', d: 'The papercraft box is the packaging: sturdy, ribboned and made to be kept.' },
    { k: 'The main gift', d: 'A real, useful gift sits inside. This is the present.' },
    { k: 'Papercraft pieces', d: 'Pre-scored sheets they fold into a figure or decoration. A little extra to make.' },
    { k: 'Secret Message card', d: 'A QR card that opens your private note. Free with every order.' },
  ]
  return (
    <div className="mt-14 grid items-center gap-10 rounded-[var(--radius-panel)] bg-blush/45 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
      <svg viewBox="0 112 560 330" className="w-full" role="img" aria-label="Exploded view of the Bloom Box: the box, a candle as the main gift, folded paper peonies, and a QR message card">
        <g transform="translate(0 40)">
          <OpenBox accent={t.accent}>
            <g transform="translate(140 246) scale(1.12)">
              <MainGift kind="bloom" />
            </g>
          </OpenBox>
        </g>
        <g transform="translate(300 120) scale(.92)">
          <Figure kind="bloom" theme={t} />
        </g>
        <FoldSheet theme={t} x={322} y={300} w={180} h={120} rotate={-5} />
        <MiniQrCard x={230} y={330} rotate={8} />
        {[
          [84, 336, '1'],
          [196, 214, '2'],
          [376, 150, '3'],
          [226, 330, '4'],
        ].map(([x, y, n]) => (
          <g key={n as string}>
            <circle cx={x as number} cy={y as number} r="14" fill="#2E2A33" />
            <text x={x as number} y={(y as number) + 5} textAnchor="middle" fontSize="14" fill="#FBF8F3" fontFamily="Hanken Grotesk Variable, sans-serif" fontWeight="600">
              {n}
            </text>
          </g>
        ))}
      </svg>
      <div>
        <h3 className="text-4xl">What’s inside every box</h3>
        <ol className="mt-6 space-y-5">
          {callouts.map((c, i) => (
            <li key={c.k} className="flex gap-4">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-paper">{i + 1}</span>
              <div>
                <p className="font-medium">{c.k}</p>
                <p className="text-[0.95rem] text-ink-soft">{c.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Featured() {
  const { products, loading, error, reload } = useCatalog()
  const featured = products.filter((p) => p.featured).slice(0, 4)
  return (
    <section aria-labelledby="featured" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h2 id="featured" className="text-5xl sm:text-6xl">Papercraft boxes</h2>
          <p className="mt-4 text-lg text-ink-soft">The box is the wrapping, the gift is inside, and the papercraft is the bonus they get to make.</p>
        </div>
        <ButtonLink to="/shop" variant="ghost">
          See all boxes
        </ButtonLink>
      </div>
      <InsideTheBox />
      <div className="mt-16">
        {loading ? (
          <Spinner label="Loading boxes" />
        ) : error ? (
          <ErrorNote onRetry={reload}>{error}</ErrorNote>
        ) : (
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p, i) => (
              <div key={p.id} className={i % 2 === 1 ? 'lg:mt-16' : ''}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function AiSection() {
  const prompts = ['Find a birthday gift for my best friend.', 'Suggest a gift for someone who loves art.']
  return (
    <section aria-labelledby="ai" className="px-3 sm:px-5">
      <div className="mx-auto grid max-w-7xl items-center gap-12 overflow-hidden rounded-[var(--radius-panel)] bg-ink px-6 py-16 text-paper sm:px-12 lg:grid-cols-[1fr_1.05fr] lg:py-24">
        <div>
          <Search className="size-7 text-lavender" aria-hidden />
          <h2 id="ai" className="mt-6 text-5xl sm:text-6xl">Not Sure What to Gift? Let Us Investigate.</h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-paper/70">Tell us a little about the person, and our AI assistant will help you discover a thoughtful gift.</p>
          <ButtonLink to="/assistant" size="lg" className="mt-9">
            Meet Your Gift Detective
          </ButtonLink>
        </div>
        <div className="relative">
          <div className="rounded-[1.5rem] bg-paper p-5 text-ink sm:p-7">
            <div className="flex items-center justify-between border-b border-dashed border-sand pb-4">
              <p className="font-display text-xl">Case notes</p>
              <Badge tone="lavender">Example</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 py-5 text-sm">
              {[
                ['For', 'Best friend, 24'],
                ['Occasion', 'Birthday'],
                ['Loves', 'Art, cats, making things'],
                ['Budget', 'Around $50'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-ink-faint">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center gap-4 rounded-2xl bg-mist p-4">
              <svg viewBox="-4 -4 170 170" className="size-16 shrink-0 rounded-xl bg-paper" aria-hidden>
                <Figure kind="cat" theme={THEMES.cat} />
              </svg>
              <div>
                <p className="font-display text-lg">The Cat Box</p>
                <p className="text-sm text-ink-soft">A mug with a cat hidden at the bottom, plus a paper cat to fold. Fits under $50.</p>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {prompts.map((p) => (
              <Link key={p} to={`/assistant?q=${encodeURIComponent(p)}`} className="rounded-full border border-paper/20 px-4 py-2 text-sm text-paper/80 transition-colors hover:border-lavender hover:text-paper">
                {p}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function SecretSection() {
  return (
    <section aria-labelledby="secret" className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
      <div className="relative flex justify-center py-6">
        <div className="absolute inset-y-0 left-1/2 w-[85%] -translate-x-1/2 rounded-[var(--radius-panel)] bg-mist" aria-hidden />
        <div className="relative -rotate-3">
          <QrCard url="https://giftdetective.example/m/example" recipientName="Mariam" />
        </div>
      </div>
      <div>
        <Badge tone="terracotta">Free with every order</Badge>
        <h2 id="secret" className="mt-5 text-5xl sm:text-6xl">Some Messages Deserve a Special Reveal.</h2>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">Add a personal message to your gift. The recipient scans a QR code and discovers a private message created just for them.</p>
        <ul className="mt-7 space-y-3 text-ink-soft">
          <li className="flex gap-3"><Sparkles className="mt-1 size-4 shrink-0 text-lavender-deep" aria-hidden />Opens with a small reveal animation on their phone</li>
          <li className="flex gap-3"><Gift className="mt-1 size-4 shrink-0 text-lavender-deep" aria-hidden />Printed on a card that travels inside the box</li>
          <li className="flex gap-3"><Search className="mt-1 size-4 shrink-0 text-lavender-deep" aria-hidden />Private link that can’t be guessed or searched</li>
        </ul>
        <ButtonLink to="/secret-message" variant="secondary" size="lg" className="mt-9">
          Write a secret message
        </ButtonLink>
      </div>
    </section>
  )
}

function CalendarSection() {
  const rows = [
    ['Mariam’s birthday', 'In 9 days', true],
    ['Anniversary with Davit', 'In 4 weeks', false],
    ['Mum’s birthday', 'In 2 months', false],
  ] as const
  return (
    <section aria-labelledby="cal" className="bg-cream/60">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1fr] lg:py-28">
        <div>
          <h2 id="cal" className="text-5xl sm:text-6xl">Never Miss a Meaningful Moment.</h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">Keep birthdays, anniversaries, and special dates in one place. Get reminders and thoughtful gift suggestions before the big day.</p>
          <ButtonLink to="/calendar" size="lg" className="mt-9">
            Explore Gift Calendar
          </ButtonLink>
        </div>
        <div className="rounded-[var(--radius-panel)] bg-paper p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <p className="font-display text-2xl">Coming up</p>
            <Badge tone="lavender">Example</Badge>
          </div>
          <ul className="mt-5">
            {rows.map(([name, when, due]) => (
              <li key={name} className="flex items-center justify-between gap-4 border-t border-dashed border-sand py-4">
                <div className="flex items-center gap-3">
                  <span className={`grid size-9 place-items-center rounded-full ${due ? 'bg-blush text-terracotta-deep' : 'bg-mist text-lavender-deep'}`}>{due ? <Bell className="size-4" aria-hidden /> : <Gift className="size-4" aria-hidden />}</span>
                  <span className="font-medium">{name}</span>
                </div>
                <span className="text-sm text-ink-soft">{when}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-soft">Mariam loves art and cats. The Cat Box fits, and there’s still time for delivery.</p>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  useSeo({
    title: 'Gift Detective',
    description: 'Papercraft gift boxes with a real gift inside, a free secret QR message, and a gift assistant that helps you find the right thing.',
  })
  return (
    <>
      <Hero />
      <HowItWorks />
      <Featured />
      <AiSection />
      <SecretSection />
      <CalendarSection />
    </>
  )
}
