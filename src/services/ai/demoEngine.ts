/**
 * DEMO GIFT MATCHER — transparent, rule-based. Not AI.
 *
 * Used when no AI provider is configured. It extracts a "brief" (who, occasion,
 * interests, budget) with keyword rules, asks a follow-up when the brief is too
 * thin, and ranks catalogue products by interest overlap, occasion fit and budget.
 * Every reply it produces is labelled `source: "demo"` and shown as such in the UI.
 */
import type { Product } from '../../types'
import { OCCASION_LABELS } from '../../data/products'
import { formatPrice } from '../../lib/format'
import type { AssistantReply, ChatTurn, GiftBrief, Recommendation } from './types'

const INTERESTS: [RegExp, string[]][] = [
  [/\b(cats?|kittens?|kitty)\b/, ['cats', 'animals']],
  [/\b(dogs?|pupp(y|ies)|pets?|animals?)\b/, ['animals']],
  [/\b(art|artist|arty|draw(s|ing)?|paint(s|ing)?|sketch(es|ing)?|illustrat\w*|design(er)?)\b/, ['art', 'creative']],
  [/\b(creative|crafts?|crafty|diy|make things|making things)\b/, ['creative', 'art']],
  [/\b(flowers?|floral|plants?|garden(ing)?|botanic\w*)\b/, ['flowers', 'plants']],
  [/\b(photos?|photograph\w*|cameras?|pictures|scrapbook\w*)\b/, ['photos', 'photography', 'memories']],
  [/\b(memor(y|ies)|nostalgi\w*|sentimental)\b/, ['memories', 'nostalgia']],
  [/\b(music|songs?|piano|concerts?|vinyl|sing(s|ing)?|guitar)\b/, ['music']],
  [/\b(stars?|astronom\w*|space|moon|night sky|constellations?)\b/, ['stars', 'astronomy']],
  [/\b(books?|read(s|er|ing)?|novels?|librar\w*|poetry)\b/, ['books', 'reading']],
  [/\b(writ(e|es|ing|er)|journal(s|ing)?|stationery|notebooks?)\b/, ['writing', 'journaling', 'stationery']],
  [/\b(tea|matcha)\b/, ['tea']],
  [/\b(coffee|espresso|latte)\b/, ['coffee']],
  [/\b(calm|relax\w*|stress\w*|mindful\w*|yoga|meditat\w*|self[- ]care|wellness|slow)\b/, ['calm', 'self-care', 'mindfulness']],
  [/\b(ocean|sea|beach|surf\w*|sail\w*|coast\w*|whales?|diving|swim\w*)\b/, ['ocean', 'sea']],
  [/\b(travel\w*|trips?|adventur\w*|explor\w*)\b/, ['travel']],
  [/\b(nature|hik(e|es|ing)|outdoors?|environment\w*|eco)\b/, ['nature', 'environment']],
  [/\b(home|cozy|cosy|candles?|interior\w*)\b/, ['home', 'cozy']],
  [/\b(romantic|romance)\b/, ['romantic']],
  [/\b(playful|fun|quirky|funny|silly)\b/, ['playful']],
  [/\b(vintage|retro|antique)\b/, ['vintage']],
  [/\b(japan\w*|origami)\b/, ['japan']],
  [/\b(science|nerdy|geek\w*)\b/, ['science']],
]

const RELATIONSHIPS: [RegExp, string][] = [
  [/\bbest friend\b|\bbestie\b|\bbff\b/, 'best friend'],
  [/\b(boyfriend|girlfriend|partner|husband|wife|fianc[ée]e?|spouse|significant other)\b/, 'partner'],
  [/\b(mom|mum|mother|mama)\b/, 'mother'],
  [/\b(dad|father|papa)\b/, 'father'],
  [/\b(grandma|grandmother|granny|nan)\b/, 'grandmother'],
  [/\b(grandpa|grandfather)\b/, 'grandfather'],
  [/\b(sister)\b/, 'sister'],
  [/\b(brother)\b/, 'brother'],
  [/\b(daughter)\b/, 'daughter'],
  [/\b(son)\b/, 'son'],
  [/\b(colleague|co-?worker|boss|manager|team ?mate)\b/, 'colleague'],
  [/\b(teacher|mentor|professor)\b/, 'teacher'],
  [/\b(neighbou?r)\b/, 'neighbour'],
  [/\b(friend)\b/, 'friend'],
]

const OCCASIONS: [RegExp, string][] = [
  [/\b(birthday|bday|b-day|turning \d+|\d+(st|nd|rd|th) birthday)\b/, 'birthday'],
  [/\b(anniversary|wedding|engaged|engagement)\b/, 'anniversary'],
  [/\bvalentine/, 'valentines'],
  [/\b(thank(s| you)|appreciation|grateful)\b/, 'thank-you'],
  [/\b(housewarming|new (home|house|flat|apartment)|moved|moving)\b/, 'new-home'],
  [/\b(graduat\w*|diploma|degree)\b/, 'graduation'],
  [/\b(christmas|xmas|holiday|hanukkah|new year|festive)\b/, 'holiday'],
  [/\b(baby|newborn|new parents?)\b/, 'new-baby'],
  [/\b(get well|sick|recover\w*|hospital|surgery)\b/, 'get-well'],
  [/\b(just because|no reason|no occasion)\b/, 'just-because'],
]

const RELATION_BOOSTS: Record<string, string[]> = {
  partner: ['romantic', 'memories', 'stars', 'music'],
  mother: ['flowers', 'photos', 'family', 'home'],
  grandmother: ['photos', 'family', 'flowers'],
  father: ['books', 'tea', 'music'],
  colleague: ['tea', 'books', 'calm'],
  teacher: ['books', 'writing', 'tea'],
}

const TONE_TAGS: Record<string, string[]> = {
  playful: ['playful', 'cats', 'animals', 'surprise'],
  sentimental: ['memories', 'romantic', 'nostalgia', 'photos'],
  calm: ['calm', 'self-care', 'tea', 'mindfulness'],
}

const INTEREST_LABEL: Record<string, string> = {
  cats: 'cats',
  animals: 'animals',
  art: 'art',
  creative: 'making things',
  flowers: 'flowers',
  plants: 'plants',
  photos: 'photos',
  photography: 'photography',
  memories: 'keeping memories',
  music: 'music',
  stars: 'the night sky',
  astronomy: 'astronomy',
  books: 'books',
  reading: 'reading',
  writing: 'writing',
  journaling: 'journaling',
  tea: 'tea',
  coffee: 'coffee',
  calm: 'slowing down',
  'self-care': 'self-care',
  ocean: 'the sea',
  travel: 'travel',
  nature: 'nature',
  home: 'home',
  cozy: 'cosy evenings',
  romantic: 'romance',
  playful: 'playfulness',
  vintage: 'vintage things',
  japan: 'Japan',
  science: 'science',
}

const uniq = <T,>(xs: T[]) => [...new Set(xs)]

export function extractBrief(turns: ChatTurn[], prev?: GiftBrief): GiftBrief {
  const brief: GiftBrief = { interests: [...(prev?.interests ?? [])], ...prev, tone: [...(prev?.tone ?? [])] }
  const last = turns.filter((t) => t.role === 'user').at(-1)
  if (!last) return brief
  const text = last.content.toLowerCase()

  for (const [re, tags] of INTERESTS) if (re.test(text)) brief.interests = uniq([...brief.interests, ...tags])
  for (const [re, rel] of RELATIONSHIPS) {
    if (re.test(text)) {
      brief.recipient = rel
      break
    }
  }
  for (const [re, occ] of OCCASIONS) {
    if (re.test(text)) {
      brief.occasion = occ
      break
    }
  }
  const age = text.match(/\b(\d{1,2})\s*(?:-|\s)?(?:years?|yrs?|y\/o|yo)(?:[- ]old)?\b/) || text.match(/\bturning (\d{1,2})\b/) || text.match(/\b(\d{1,2})(?:st|nd|rd|th) birthday\b/)
  if (age) brief.age = Number(age[1])

  const money = text.match(/(?:\$|usd\s?|€|eur\s?)\s?(\d{2,4})|(\d{2,4})\s?(?:\$|usd|dollars|euros?|eur|€)/)
  if (money) brief.budgetCents = Number(money[1] ?? money[2]) * 100
  else if (/\b(small|tight|low|limited) budget|\bcheap\b|\baffordable\b|\binexpensive\b/.test(text)) brief.budgetCents = 5000
  else if (/\b(under|below|less than|max(imum)?|up to|around|about)\s+(\d{2,4})\b/.test(text)) {
    brief.budgetCents = Number(text.match(/\b(?:under|below|less than|max(?:imum)?|up to|around|about)\s+(\d{2,4})\b/)![1]) * 100
  } else if (/\b(no budget|money is no object|splurge)\b/.test(text)) brief.budgetCents = null

  const named = last.content.match(/\b(?:for|named|called)\s+([A-Z][a-z]{2,})\b/)
  if (named && !['My', 'Her', 'His', 'Their', 'Someone', 'Something', 'The', 'Valentine', 'Christmas'].includes(named[1])) brief.name = named[1]

  // Refinements
  if (/\b(lower|cheaper|less expensive|smaller) (budget|price)?|\bcheaper\b|\blower the budget\b/.test(text)) {
    const base = brief.budgetCents ?? 6000
    brief.budgetCents = Math.max(4000, base - 1000)
  }
  if (/\bmore playful\b|\bmore fun\b/.test(text)) brief.tone = uniq([...(brief.tone ?? []), 'playful'])
  if (/\bmore sentimental\b|\bmore meaningful\b|\bmore personal\b/.test(text)) brief.tone = uniq([...(brief.tone ?? []), 'sentimental'])
  if (/\bmore calm|\bcalmer\b|\brelaxing\b/.test(text)) brief.tone = uniq([...(brief.tone ?? []), 'calm'])

  // Treat "creative partner" etc. as an interest signal only when present.
  if (/\bsomething creative\b/.test(text)) brief.interests = uniq([...brief.interests, 'creative'])
  return brief
}

function score(p: Product, b: GiftBrief) {
  let s = 0
  const matched = p.tags.filter((t) => b.interests.includes(t))
  s += matched.length * 3
  for (const t of RELATION_BOOSTS[b.recipient ?? ''] ?? []) if (p.tags.includes(t)) s += 1
  for (const tone of b.tone ?? []) for (const t of TONE_TAGS[tone] ?? []) if (p.tags.includes(t)) s += 1.5
  if (b.occasion && (p.occasions as string[]).includes(b.occasion)) s += 2
  if (b.budgetCents) {
    if (p.priceCents <= b.budgetCents) s += 2
    else if (p.priceCents <= b.budgetCents * 1.1) s -= 1
    else s -= 6
  }
  return { s, matched }
}

function listify(xs: string[]) {
  if (xs.length <= 1) return xs[0] ?? ''
  return xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1)
}

function reasonFor(p: Product, b: GiftBrief, matched: string[]) {
  const who = b.name ?? (b.recipient ? `your ${b.recipient}` : 'them')
  const labels = uniq(matched.map((m) => INTEREST_LABEL[m] ?? m)).slice(0, 3)
  const parts: string[] = []
  if (labels.length) parts.push(`It speaks to ${who === 'them' ? 'their' : `${who}'s`} love of ${listify(labels)}.`)
  parts.push(`The main gift is the ${p.mainGift.title.toLowerCase()}; the ${p.papercraft.figure.toLowerCase()} (${p.papercraft.pieces} pieces, about ${p.papercraft.assemblyMinutes} minutes) is the extra thing to make.`)
  parts.push(p.special)
  if (b.budgetCents) {
    parts.push(
      p.priceCents <= b.budgetCents
        ? `At ${formatPrice(p.priceCents)} it fits your ${formatPrice(b.budgetCents)} budget.`
        : `At ${formatPrice(p.priceCents)} it's slightly over your ${formatPrice(b.budgetCents)} budget.`,
    )
  }
  return parts.join(' ')
}

function personalizationFor(p: Product, b: GiftBrief) {
  const ideas: string[] = []
  const tag = p.personalization.find((o) => o.id === 'gift-tag')
  if (tag) ideas.push(b.name ? `Letterpress “For ${b.name}” on the gift tag.` : 'Letterpress their name on the gift tag.')
  if (p.personalization.some((o) => o.id === 'cat-name')) ideas.push("Print their cat's name on the fold guide.")
  if (p.personalization.some((o) => o.id === 'cover-date')) ideas.push(b.occasion === 'anniversary' ? 'Deboss the date you met on the album cover.' : 'Deboss a date that matters to them on the cover.')
  if (p.personalization.some((o) => o.id === 'star-date')) ideas.push('Map the sky from a night you both remember, with a one-line caption.')
  if (p.personalization.some((o) => o.id === 'melody')) ideas.push('Pick a melody that means something to the two of you.')
  if (p.personalization.some((o) => o.id === 'initials')) ideas.push('Add their initials to the notebook cover.')
  ideas.push('Add a free Secret Message they unlock by scanning the QR card.')
  return ideas.slice(0, 3)
}

export function demoReply(turns: ChatTurn[], products: Product[], prevBrief?: GiftBrief): AssistantReply {
  const brief = extractBrief(turns, prevBrief)
  const lastUser = turns.filter((t) => t.role === 'user').at(-1)?.content.toLowerCase() ?? ''
  const shown = new Set(turns.flatMap((t) => t.shownProductIds ?? []))
  const wantsOthers = /\b(other|different|more) (options|ideas|boxes)|\bsomething else\b|\bshow (me )?(other|more)\b/.test(lastUser)

  const hasWho = !!(brief.recipient || brief.name)
  const hasWhat = brief.interests.length > 0 || (brief.tone?.length ?? 0) > 0

  if (!hasWhat) {
    return {
      source: 'demo',
      brief,
      recommendations: [],
      reply: hasWho
        ? `A ${brief.occasion ? OCCASION_LABELS[brief.occasion].toLowerCase() + ' gift' : 'gift'} for your ${brief.recipient ?? brief.name} — good start. What do they love? A few interests, hobbies, or things they always talk about will narrow it down.`
        : "Let's open the case. Who is the gift for, and what are they into? Even two or three interests help.",
      quickReplies: hasWho
        ? ['Art and drawing', 'Cats and animals', 'Books and writing', 'Music', 'Flowers and plants', 'Tea and quiet mornings']
        : ['My best friend, she loves art', 'My partner, into music and stars', 'My mum, she loves flowers', 'A colleague who reads a lot'],
    }
  }

  const ranked = products
    .filter((p) => p.active && !(wantsOthers && shown.has(p.id)))
    .map((p) => ({ p, ...score(p, brief) }))
    .sort((a, b) => b.s - a.s || a.p.priceCents - b.p.priceCents)

  const picks = ranked.filter((r) => r.s > 0).slice(0, 3)
  if (!picks.length) {
    return {
      source: 'demo',
      brief,
      recommendations: [],
      reply: wantsOthers
        ? "Those were the strongest matches in the collection for this brief. Tell me something new about them — another interest, or a different budget — and I'll look again."
        : "Nothing in the collection fits that brief well yet. Could you raise the budget a little, or tell me another thing they enjoy?",
      quickReplies: ['Raise budget to $70', 'They also like tea', 'Start over'],
    }
  }

  const recs: Recommendation[] = picks.map((r) => ({ productId: r.p.id, reason: reasonFor(r.p, brief, r.matched), personalization: personalizationFor(r.p, brief) }))

  const missing: string[] = []
  if (!hasWho) missing.push('who it’s for')
  if (!brief.occasion) missing.push('the occasion')
  if (brief.budgetCents === undefined) missing.push('your budget')

  const summary = [
    brief.occasion ? OCCASION_LABELS[brief.occasion].toLowerCase() : null,
    brief.name ?? (brief.recipient ? `your ${brief.recipient}` : null),
    brief.age ? `${brief.age}` : null,
  ].filter(Boolean)

  let reply = picks.length === 1 ? 'One box stands out.' : `Here are ${picks.length} boxes that fit${summary.length ? ` for ${summary.join(', ')}` : ''}.`
  if (missing.length) reply += ` If you tell me ${listify(missing)}, I can sharpen this.`

  return {
    source: 'demo',
    brief,
    recommendations: recs,
    reply,
    quickReplies: missing.includes('your budget')
      ? ['Budget around $50', 'Budget around $70', 'Show other options']
      : ['Lower the budget', 'More playful', 'More sentimental', 'Show other options'],
  }
}

/** Simple interest/occasion matching used by the Gift Calendar's suggestions (not AI). */
export function matchProducts(products: Product[], interests: string[], occasion?: string, n = 2) {
  const normalised = uniq(
    interests.flatMap((i) => {
      const hit = INTERESTS.find(([re]) => re.test(i.toLowerCase()))
      return hit ? hit[1] : [i.toLowerCase()]
    }),
  )
  const brief: GiftBrief = { interests: normalised, occasion }
  return products
    .filter((p) => p.active)
    .map((p) => ({ p, ...score(p, brief) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((r) => r.p)
}
