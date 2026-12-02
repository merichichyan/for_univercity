/**
 * Papercraft illustration system.
 * Every product is drawn from the same parts so the catalogue reads as one family:
 *   - the box (packaging), always ivory with a ribbon in the product's accent
 *   - the main gift, which peeks out of the open box
 *   - the low-poly papercraft figure, drawn as flat facets with crease lines
 * Swap these for photography by setting product images later; the components
 * accept the same `art` key the product data already carries.
 */
import type { ReactNode } from 'react'
import type { ArtKey } from '../../types'

type Pt = [number, number]
type Facet = [Pt[], string]

export interface ArtTheme {
  accent: string
  bg: string
  shades: [string, string, string, string]
  extra?: string[]
}

export const THEMES: Record<ArtKey, ArtTheme> = {
  cat: { accent: '#9C8FBF', bg: '#ECE8F3', shades: ['#ECE6DE', '#D6CCC0', '#BBAFA2', '#9C9085'] },
  bloom: { accent: '#C98468', bg: '#F5E6DE', shades: ['#F6DDD3', '#EBC1B0', '#D99C86', '#C27C64'], extra: ['#CFC6E2', '#A9B59A', '#8E9E7E'] },
  memory: { accent: '#9C8FBF', bg: '#EFEAE2', shades: ['#E9E1D3', '#D3C6B1', '#B4A58D', '#4A4450'] },
  surprise: { accent: '#B4593F', bg: '#F3E8DE', shades: ['#FBF4EA', '#E9C3B0', '#C9785E', '#A55741'] },
  moon: { accent: '#6F6396', bg: '#E7E3EF', shades: ['#FBF6EA', '#F0E6D0', '#E1D2B2', '#CBB892'] },
  owl: { accent: '#B4593F', bg: '#EEEAF4', shades: ['#DDD6EC', '#C3B8DC', '#A497C6', '#8476AC'] },
  crane: { accent: '#C98468', bg: '#F4ECE3', shades: ['#F5E2D8', '#E8BFAB', '#CF8E73', '#B4593F'] },
  whale: { accent: '#5E7AA3', bg: '#E6EAF0', shades: ['#8DA2C2', '#6D87AD', '#536D96', '#3D547A'], extra: ['#DDE3EC', '#C6D0DE'] },
}

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(' ')
const CREASE = 'rgba(46,42,51,0.16)'

function Facets({ facets, dashed }: { facets: Facet[]; dashed?: boolean }) {
  return (
    <>
      {facets.map(([p, fill], i) => (
        <polygon key={i} points={pts(p)} fill={fill} stroke={dashed ? 'rgba(46,42,51,0.32)' : CREASE} strokeWidth={dashed ? 0.9 : 0.7} strokeDasharray={dashed ? '3 2.5' : undefined} strokeLinejoin="round" />
      ))}
    </>
  )
}

/* ─────────────── Papercraft figures (local box 0..160, baseline y = 160) ─────────────── */

function catFacets(s: ArtTheme['shades']): Facet[] {
  return [
    // tail
    [[[110, 152], [138, 142], [146, 118], [136, 113], [131, 134], [106, 143]], s[2]],
    [[[136, 113], [146, 118], [151, 99], [141, 97]], s[1]],
    // body
    [[[30, 160], [45, 86], [72, 121]], s[1]],
    [[[45, 86], [100, 90], [72, 121]], s[0]],
    [[[100, 90], [116, 160], [72, 121]], s[2]],
    [[[30, 160], [72, 121], [74, 160]], s[0]],
    [[[74, 160], [72, 121], [116, 160]], s[1]],
    // front paws
    [[[52, 160], [60, 138], [70, 160]], s[1]],
    [[[78, 160], [86, 138], [94, 160]], s[2]],
    // ears
    [[[50, 41], [52, 13], [67, 35]], s[1]],
    [[[55, 36], [56, 22], [63, 34]], '#E9C3B0'],
    [[[81, 35], [97, 11], [97, 41]], s[2]],
    [[[85, 34], [95, 20], [94, 39]], '#D9A994'],
    // head
    [[[45, 70], [50, 41], [74, 60]], s[0]],
    [[[50, 41], [73, 32], [97, 41], [74, 60]], s[1]],
    [[[97, 41], [103, 68], [74, 60]], s[2]],
    [[[45, 70], [74, 60], [74, 89]], s[1]],
    [[[74, 60], [103, 68], [74, 89]], s[0]],
  ]
}

function CatFace() {
  return (
    <g stroke="#4A4450" strokeWidth="1.6" strokeLinecap="round" fill="none">
      <path d="M58 62 q4 3 8 0" />
      <path d="M82 62 q4 3 8 0" />
      <path d="M74 72 l-3 -3 h6 z" fill="#B4593F" stroke="none" />
    </g>
  )
}

function owlFacets(s: ArtTheme['shades']): Facet[] {
  const T1: Pt = [40, 26], T2: Pt = [58, 42], T3: Pt = [80, 37], T4: Pt = [102, 42], T5: Pt = [120, 26]
  const R1: Pt = [127, 72], R2: Pt = [122, 122], R3: Pt = [104, 152], L3: Pt = [56, 152], L2: Pt = [38, 122], L1: Pt = [33, 72]
  const C1: Pt = [80, 74], C2: Pt = [80, 120]
  return [
    [[T1, T2, L1], s[1]],
    [[T2, T3, C1], s[0]],
    [[T3, T4, C1], s[1]],
    [[T4, T5, R1], s[2]],
    [[T2, C1, L1], s[0]],
    [[T4, R1, C1], s[2]],
    [[L1, C1, L2], s[1]],
    [[C1, R1, R2], s[3]],
    [[L2, C1, C2], s[0]],
    [[C1, R2, C2], s[2]],
    [[L2, C2, L3], s[1]],
    [[C2, R2, R3], s[3]],
    [[L3, C2, R3], s[1]],
    // wings
    [[[33, 74], [38, 124], [58, 144], [48, 92]], s[2]],
    [[[127, 74], [122, 124], [102, 144], [112, 92]], s[3]],
    // feet
    [[[64, 152], [70, 160], [76, 152]], '#C9785E'],
    [[[84, 152], [90, 160], [96, 152]], '#A55741'],
  ]
}

function OwlFace() {
  const ring = (cx: number, cy: number) => {
    const p: Pt[] = Array.from({ length: 8 }, (_, i) => [cx + 15 * Math.cos((i * Math.PI) / 4), cy + 15 * Math.sin((i * Math.PI) / 4)])
    return <polygon points={pts(p)} fill="#FBF8F3" stroke={CREASE} strokeWidth="0.7" />
  }
  return (
    <g>
      {ring(62, 68)}
      {ring(98, 68)}
      <circle cx="63" cy="69" r="5.5" fill="#2E2A33" />
      <circle cx="97" cy="69" r="5.5" fill="#2E2A33" />
      <circle cx="61.5" cy="67" r="1.6" fill="#FBF8F3" />
      <circle cx="95.5" cy="67" r="1.6" fill="#FBF8F3" />
      <polygon points="74,80 86,80 80,93" fill="#B4593F" />
      <polygon points="80,80 86,80 80,93" fill="#964530" />
    </g>
  )
}

function craneFacets(s: ArtTheme['shades']): Facet[] {
  return [
    [[[98, 92], [122, 20], [106, 100]], s[2]], // far wing
    [[[40, 100], [16, 42], [54, 98]], s[1]], // neck
    [[[16, 42], [5, 62], [22, 52]], s[3]], // head
    [[[124, 100], [152, 54], [110, 100]], s[0]], // tail
    [[[40, 100], [80, 96], [84, 130]], s[1]], // body left
    [[[80, 96], [126, 100], [84, 130]], s[2]], // body right
    [[[80, 96], [58, 8], [98, 92]], s[0]], // near wing
    [[[80, 96], [70, 52], [98, 92]], s[1]], // wing crease
  ]
}

function whaleFacets(s: ArtTheme['shades'], belly: string[]): Facet[] {
  return [
    [[[140, 100], [160, 70], [152, 100]], s[1]],
    [[[140, 100], [152, 100], [167, 126]], s[2]],
    [[[10, 112], [40, 78], [56, 112]], s[1]],
    [[[40, 78], [100, 70], [56, 112]], s[0]],
    [[[100, 70], [140, 100], [100, 112]], s[1]],
    [[[56, 112], [100, 70], [100, 112]], s[0]],
    [[[100, 112], [140, 100], [100, 134]], s[2]],
    [[[10, 112], [56, 112], [40, 132]], belly[1]],
    [[[40, 132], [56, 112], [100, 134]], belly[0]],
    [[[56, 112], [100, 112], [100, 134]], belly[1]],
    [[[62, 120], [84, 144], [80, 120]], s[3]],
  ]
}

function moonFacets(s: ArtTheme['shades']): Facet[] {
  const cx = 80, cy = 92, R = 62, r = 30
  const outer: Pt[] = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)]
  })
  const inner: Pt[] = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + Math.PI / 5
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
  const light = (p: Pt[]) => {
    const mx = p.reduce((a, q) => a + q[0], 0) / p.length - cx
    const my = p.reduce((a, q) => a + q[1], 0) / p.length - cy
    const d = (mx * -0.7 + my * -0.7) / R // lit from upper left
    return d > 0.35 ? s[0] : d > 0 ? s[1] : d > -0.35 ? s[2] : s[3]
  }
  const f: Facet[] = []
  for (let i = 0; i < 5; i++) {
    const t: Pt[] = [[cx, cy], inner[i], inner[(i + 1) % 5]]
    f.push([t, light(t)])
  }
  for (let i = 0; i < 10; i++) {
    const a = outer[i], b = outer[(i + 1) % 10]
    const k = Math.floor(i / 2)
    const t: Pt[] = [a, b, inner[k]]
    f.push([t, light(t)])
    if (i % 2 === 1) {
      const t2: Pt[] = [b, inner[k], inner[(k + 1) % 5]]
      f.push([t2, light(t2)])
    }
  }
  return f
}

function flower(cx: number, cy: number, r: number, c: string[]): Facet[] {
  const f: Facet[] = []
  const n = 7
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2, am = (a1 + a2) / 2
    f.push([[[cx, cy], [cx + r * 0.72 * Math.cos(a1), cy + r * 0.72 * Math.sin(a1)], [cx + r * Math.cos(am), cy + r * Math.sin(am)], [cx + r * 0.72 * Math.cos(a2), cy + r * 0.72 * Math.sin(a2)]], c[i % 2 ? 1 : 2]])
  }
  for (let i = 0; i < 5; i++) {
    const a1 = (i / 5) * Math.PI * 2 + 0.4, a2 = ((i + 1) / 5) * Math.PI * 2 + 0.4
    f.push([[[cx, cy], [cx + r * 0.5 * Math.cos(a1), cy + r * 0.5 * Math.sin(a1)], [cx + r * 0.5 * Math.cos(a2), cy + r * 0.5 * Math.sin(a2)]], c[i % 2 ? 0 : 1]])
  }
  return f
}

function bloomFacets(t: ArtTheme): Facet[] {
  const [sage, sageDark] = [t.extra![1], t.extra![2]]
  const lav = ['#E9E5F2', '#CFC6E2', '#B3A8D0']
  return [
    [[[70, 160], [66, 70], [72, 70], [76, 160]], sageDark],
    [[[78, 160], [100, 92], [104, 95], [84, 160]], sageDark],
    [[[64, 160], [40, 104], [44, 101], [70, 160]], sageDark],
    [[[72, 130], [100, 112], [88, 130]], sage],
    [[[70, 138], [42, 126], [56, 140]], sage],
    [[[86, 118], [112, 128], [96, 132]], sageDark],
    ...flower(42, 100, 22, lav),
    ...flower(104, 92, 24, [t.shades[0], t.shades[1], t.shades[2]]),
    ...flower(70, 64, 30, [t.shades[0], t.shades[1], t.shades[2]]),
  ]
}

function cameraFacets(s: ArtTheme['shades']): Facet[] {
  const lens: Facet[] = []
  const cx = 78, cy = 104, R = 27
  for (let i = 0; i < 8; i++) {
    const a1 = (i / 8) * Math.PI * 2, a2 = ((i + 1) / 8) * Math.PI * 2
    lens.push([[[cx, cy], [cx + R * Math.cos(a1), cy + R * Math.sin(a1)], [cx + R * Math.cos(a2), cy + R * Math.sin(a2)]], i < 4 ? s[2] : s[1]])
  }
  return [
    // photo poking out
    [[[96, 62], [102, 22], [140, 26], [134, 64]], '#FBF8F3'],
    [[[100, 50], [104, 28], [136, 31], [132, 54]], '#CFC6E2'],
    [[[102, 50], [114, 38], [124, 48], [132, 54]], '#9C8FBF'],
    // body
    [[[18, 72], [34, 58], [150, 58], [136, 72]], s[0]],
    [[[136, 72], [150, 58], [150, 126], [136, 140]], s[2]],
    [[[18, 72], [136, 72], [18, 140]], s[1]],
    [[[136, 72], [136, 140], [18, 140]], s[0]],
    // leather band
    [[[18, 86], [136, 86], [136, 122], [18, 122]], s[3]],
    // viewfinder + flash
    [[[34, 58], [40, 44], [70, 44], [66, 58]], s[1]],
    [[[110, 58], [112, 50], [128, 50], [128, 58]], s[2]],
    ...lens,
  ]
}

function carouselFacets(s: ArtTheme['shades']): Facet[] {
  const apex: Pt = [80, 14]
  const base = Array.from({ length: 9 }, (_, i) => [16 + i * 16, 58 + Math.sin((i / 8) * Math.PI) * 6] as Pt)
  const canopy: Facet[] = base.slice(0, -1).map((b, i) => [[apex, b, base[i + 1]], i % 2 ? s[0] : s[2]])
  const scallops: Facet[] = base.slice(0, -1).map((b, i) => [[b, base[i + 1], [(b[0] + base[i + 1][0]) / 2, b[1] + 10]], i % 2 ? s[2] : s[1]])
  return [
    ...canopy,
    ...scallops,
    [[[77, 64], [83, 64], [83, 142], [77, 142]], '#C9A35E'],
    [[[38, 66], [41, 66], [41, 128], [38, 128]], '#C9A35E'],
    [[[119, 66], [122, 66], [122, 124], [119, 124]], '#C9A35E'],
    // horses (abstract, folded)
    [[[26, 108], [52, 104], [54, 116], [30, 120]], s[1]],
    [[[52, 104], [60, 92], [62, 104], [54, 116]], s[0]],
    [[[108, 102], [134, 98], [136, 110], [110, 114]], s[0]],
    [[[134, 98], [142, 86], [144, 98], [136, 110]], s[1]],
    // base
    [[[18, 142], [142, 142], [136, 160], [24, 160]], s[2]],
    [[[18, 142], [80, 136], [142, 142]], s[0]],
  ]
}

export function Figure({ kind, theme, dashed }: { kind: ArtKey; theme: ArtTheme; dashed?: boolean }) {
  const s = theme.shades
  switch (kind) {
    case 'cat':
      return (
        <g>
          <Facets facets={catFacets(s)} dashed={dashed} />
          <CatFace />
        </g>
      )
    case 'owl':
      return (
        <g>
          <Facets facets={owlFacets(s)} dashed={dashed} />
          <OwlFace />
        </g>
      )
    case 'crane':
      return <Facets facets={craneFacets(s)} dashed={dashed} />
    case 'whale':
      return (
        <g>
          <Facets facets={whaleFacets(s, theme.extra!)} dashed={dashed} />
          <circle cx="30" cy="104" r="2.4" fill="#2E2A33" />
        </g>
      )
    case 'moon':
      return (
        <g>
          <circle cx="80" cy="92" r="74" fill="url(#moonGlow)" />
          <Facets facets={moonFacets(s)} dashed={dashed} />
          <polygon points="66,160 94,160 90,150 70,150" fill="#D6CCC0" />
        </g>
      )
    case 'bloom':
      return <Facets facets={bloomFacets(theme)} dashed={dashed} />
    case 'memory':
      return <Facets facets={cameraFacets(s)} dashed={dashed} />
    case 'surprise':
      return <Facets facets={carouselFacets(s)} dashed={dashed} />
  }
}

/* ─────────────── Main gifts (local coords: bottom-centre at 0,0) ─────────────── */

export function MainGift({ kind }: { kind: ArtKey }) {
  switch (kind) {
    case 'cat':
      return (
        <g>
          <path d="M32 -62 c24 0 24 42 0 42" stroke="#E2D8CA" strokeWidth="9" fill="none" strokeLinecap="round" />
          <rect x="-32" y="-80" width="64" height="80" rx="9" fill="#F5F0E7" />
          <path d="M14 -80 H23 a9 9 0 0 1 9 9 V-9 a9 9 0 0 1 -9 9 H14 Z" fill="#E6DED1" />
          <path d="M-32 -66 q8 7 16 0 t16 0 t16 0 t16 0 V-76 H-32Z" fill="#CFC6E2" />
          <ellipse cx="0" cy="-80" rx="32" ry="6" fill="#E9E1D4" />
          <ellipse cx="0" cy="-80" rx="27" ry="4" fill="#9A7A62" />
          <path d="M-7 -80 l3 -6 l3 5 M3 -79 l3 -6 l3 6" stroke="#D6CCC0" strokeWidth="2" fill="#D6CCC0" strokeLinejoin="round" />
        </g>
      )
    case 'bloom':
      return (
        <g>
          <rect x="-30" y="-74" width="60" height="74" rx="5" fill="rgba(255,255,255,.6)" stroke="#D9CBB8" />
          <rect x="-26" y="-54" width="52" height="50" rx="3" fill="#F1DCD2" />
          <ellipse cx="0" cy="-54" rx="26" ry="4" fill="#F7E9E2" />
          {[-20, -12, -4, 4, 12, 20].map((x) => (
            <line key={x} x1={x} x2={x} y1="-72" y2="-3" stroke="#E4D6C4" strokeWidth="1" />
          ))}
          <rect x="-15" y="-34" width="30" height="14" rx="2" fill="#FBF8F3" />
          <line x1="0" x2="0" y1="-54" y2="-62" stroke="#4A4450" strokeWidth="1.4" />
          <path d="M0 -86 C7 -75 7 -66 0 -62 C-7 -66 -7 -75 0 -86Z" fill="#E7A46B" />
          <path d="M0 -77 C3 -72 3 -67 0 -65 C-3 -67 -3 -72 0 -77Z" fill="#F7D9A8" />
        </g>
      )
    case 'memory':
      return (
        <g transform="rotate(-5)">
          <rect x="-38" y="-100" width="78" height="100" rx="3" fill="#C3B8DC" />
          <rect x="34" y="-98" width="8" height="96" fill="#F3EDE3" />
          <rect x="-38" y="-100" width="10" height="100" fill="#A497C6" />
          <rect x="-16" y="-72" width="40" height="28" fill="#FBF8F3" />
          <polygon points="-12,-48 0,-62 8,-54 14,-60 20,-48" fill="#9C8FBF" />
          <circle cx="14" cy="-66" r="3" fill="#E7A46B" />
        </g>
      )
    case 'surprise':
      return (
        <g>
          <rect x="-34" y="-78" width="68" height="48" rx="7" fill="rgba(255,255,255,.4)" stroke="rgba(255,255,255,.9)" />
          <rect x="-22" y="-58" width="38" height="13" rx="6" fill="#C9A35E" />
          {[-16, -10, -4, 2, 8].map((x) => (
            <circle key={x} cx={x} cy="-52" r="1.3" fill="#8C6A2E" />
          ))}
          <rect x="-22" y="-45" width="38" height="5" fill="#B38C4A" />
          <rect x="-42" y="-32" width="84" height="32" rx="4" fill="#7A5640" />
          <rect x="-42" y="-32" width="84" height="6" rx="3" fill="#94694E" />
          <path d="M42 -16 h12" stroke="#C9A35E" strokeWidth="3" />
          <circle cx="59" cy="-20" r="5" fill="none" stroke="#C9A35E" strokeWidth="3" />
          <circle cx="59" cy="-12" r="5" fill="none" stroke="#C9A35E" strokeWidth="3" />
        </g>
      )
    case 'moon':
      return (
        <g transform="rotate(4)">
          <rect x="-40" y="-104" width="80" height="104" fill="#E5D9C6" />
          <rect x="-34" y="-98" width="68" height="92" fill="#2F3350" />
          <circle cx="0" cy="-60" r="25" fill="none" stroke="#E9E5F2" strokeWidth="1" />
          <path d="M-12 -70 L-2 -62 L8 -72 L14 -56" stroke="#CFC6E2" strokeWidth=".8" fill="none" />
          {[[-12, -70], [-2, -62], [8, -72], [14, -56], [-16, -50], [4, -44], [-6, -80], [12, -82]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i < 4 ? 1.8 : 1.1} fill="#FBF6EA" />
          ))}
          <rect x="-18" y="-24" width="36" height="3" fill="#CFC6E2" />
          <rect x="-12" y="-17" width="24" height="2" fill="#6F6396" />
        </g>
      )
    case 'owl':
      return (
        <g transform="rotate(-3)">
          <rect x="-34" y="-96" width="68" height="96" rx="4" fill="#B4593F" />
          <rect x="-34" y="-96" width="9" height="96" rx="3" fill="#964530" />
          <rect x="22" y="-96" width="4" height="96" fill="#7C3726" />
          <rect x="-10" y="-62" width="22" height="12" rx="2" fill="none" stroke="#E9B9A3" strokeWidth="1" />
          <path d="M6 0 v14 l4 -4 l4 4 v-14" fill="#C9A35E" />
        </g>
      )
    case 'crane':
      return (
        <g>
          <path d="M-36 -40 C-52 -46 -58 -62 -54 -70 L-44 -56" stroke="#E2D8CA" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M34 -52 c18 -2 18 30 0 28" stroke="#D6CCC0" strokeWidth="6" fill="none" />
          <ellipse cx="0" cy="-34" rx="38" ry="34" fill="#EFE8DC" />
          <path d="M14 -64 A38 34 0 0 1 14 -2 A30 34 0 0 0 14 -64Z" fill="#DED4C5" />
          <path d="M-36 -46 h72 v8 h-72z" fill="#CFC6E2" opacity=".8" />
          <ellipse cx="0" cy="-67" rx="18" ry="4" fill="#E2D8CA" />
          <circle cx="0" cy="-73" r="4" fill="#C9785E" />
        </g>
      )
    case 'whale':
      return (
        <g>
          <path d="M0 -92 C-2 -110 4 -124 2 -134" stroke="#8E9E7E" strokeWidth="2" fill="none" />
          <path d="M2 -118 c10 -8 18 -6 22 -2 c-8 6 -16 6 -22 2z" fill="#A9B59A" />
          <path d="M1 -106 c-10 -6 -16 -4 -20 0 c8 5 14 4 20 0z" fill="#8E9E7E" />
          <circle cx="2" cy="-136" r="6" fill="#FBF8F3" />
          <path d="M-14 0 C-32 -10 -32 -48 -10 -60 L-8 -92 H8 L10 -60 C32 -48 32 -10 14 0Z" fill="rgba(150,192,172,.78)" />
          <path d="M-16 -12 C-24 -24 -22 -42 -10 -50" stroke="rgba(255,255,255,.7)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )
  }
}

/* ─────────────── Box (packaging) ─────────────── */

const BOX = { front: '#F6F1E8', side: '#E4D8C5', inside: '#CDBDA5', insideDeep: '#B8A78D', lid: '#F9F5EE', lidSide: '#E9DECD' }

export function OpenBox({ accent, children }: { accent: string; children?: ReactNode }) {
  // front face x 60–220, y 225–330; side to x 262; opening back edge y 203
  return (
    <g>
      <polygon points="60,225 102,203 262,203 220,225" fill={BOX.insideDeep} />
      <polygon points="102,203 262,203 262,215 102,215" fill={BOX.inside} />
      {children}
      {/* tissue paper */}
      <polygon points="60,225 74,206 92,224" fill="#E9E5F2" />
      <polygon points="88,225 100,210 118,224" fill="#DCD5EA" />
      <polygon points="176,225 192,207 206,225" fill="#E9E5F2" />
      <polygon points="200,225 214,210 222,224" fill="#DCD5EA" />
      <polygon points="220,225 262,203 262,308 220,330" fill={BOX.side} />
      <rect x="60" y="225" width="160" height="105" fill={BOX.front} />
      <polygon points="60,225 220,225 220,231 60,231" fill="rgba(46,42,51,.05)" />
      <rect x="130" y="225" width="20" height="105" fill={accent} />
      <polygon points="236,217 248,210 248,316 236,323" fill={accent} opacity=".85" />
    </g>
  )
}

export function Lid({ accent }: { accent: string }) {
  return (
    <g>
      <polygon points="50,0 236,0 278,-22 92,-22" fill={BOX.lid} />
      <rect x="50" y="0" width="186" height="26" fill={BOX.lidSide} />
      <polygon points="236,0 278,-22 278,4 236,26" fill="#DDD0BB" />
      <rect x="132" y="0" width="20" height="26" fill={accent} />
      <polygon points="132,0 152,0 194,-22 174,-22" fill={accent} />
    </g>
  )
}

export function ClosedBox({ accent, tag }: { accent: string; tag?: string }) {
  return (
    <g>
      <polygon points="220,225 262,203 262,308 220,330" fill={BOX.side} />
      <rect x="60" y="225" width="160" height="105" fill={BOX.front} />
      <rect x="130" y="225" width="20" height="105" fill={accent} />
      <polygon points="236,217 248,210 248,316 236,323" fill={accent} opacity=".85" />
      <g transform="translate(5 205)">
        <Lid accent={accent} />
      </g>
      {/* flat folded-paper bow */}
      <g transform="translate(160 186)">
        <polygon points="0,0 -40,-22 -34,10" fill={accent} />
        <polygon points="0,0 -34,10 -20,4" fill="rgba(46,42,51,.18)" />
        <polygon points="0,0 40,-24 36,8" fill={accent} />
        <polygon points="0,0 36,8 22,3" fill="rgba(46,42,51,.18)" />
        <polygon points="-7,-6 7,-6 7,6 -7,6" fill={accent} stroke="rgba(46,42,51,.2)" strokeWidth=".6" />
      </g>
      {/* gift tag */}
      <path d="M150 232 C 170 250 178 262 186 270" stroke="#8C8590" strokeWidth="1" fill="none" />
      <g transform="translate(182 266) rotate(14)">
        <polygon points="0,10 10,0 52,0 52,32 10,32 0,22" fill="#FBF8F3" stroke="#CDBDA5" strokeWidth=".8" />
        <circle cx="9" cy="16" r="2.4" fill="none" stroke="#8C8590" strokeWidth=".8" />
        {tag && (
          <text x="32" y="21" textAnchor="middle" fontFamily="Libre Caslon Display, serif" fontSize="12" fill="#2E2A33">
            {tag}
          </text>
        )}
      </g>
    </g>
  )
}

/* ─────────────── Fold sheet (flat net with crease lines) ─────────────── */

export function FoldSheet({ theme, x = 0, y = 0, w = 220, h = 160, rotate = 0 }: { theme: ArtTheme; x?: number; y?: number; w?: number; h?: number; rotate?: number }) {
  const cols = 6, rows = 3
  const cw = (w - 40) / cols, ch = (h - 50) / rows
  const tri: Facet[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if ((r === 0 && c > 3) || (r === 2 && c < 2)) continue
      const x0 = 20 + c * cw, y0 = 22 + r * ch
      const up = (r + c) % 2 === 0
      tri.push([up ? [[x0, y0 + ch], [x0 + cw / 2, y0], [x0 + cw, y0 + ch]] : [[x0, y0], [x0 + cw, y0], [x0 + cw / 2, y0 + ch]], theme.shades[(r + c) % 3]])
    }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect width={w} height={h} rx="3" fill="#FFFDF8" stroke="#E5D9C6" />
      {tri.map(([p, fill], i) => (
        <polygon key={i} points={pts(p)} fill={fill} stroke="rgba(46,42,51,.35)" strokeWidth=".7" strokeDasharray="3 2" />
      ))}
      {[[20, 22], [20 + cw * 3, 22], [20 + cw * 5, 22 + ch]].map(([tx, ty], i) => (
        <polygon key={i} points={pts([[tx, ty], [tx + cw, ty], [tx + cw - 5, ty - 8], [tx + 5, ty - 8]])} fill="#F3EDE3" stroke="rgba(46,42,51,.3)" strokeWidth=".6" />
      ))}
      <text x={20} y={h - 12} fontFamily="Hanken Grotesk Variable, sans-serif" fontSize="8" fill="#8C8590">
        Fold on dashed lines · glue on tabs
      </text>
    </g>
  )
}

/* ─────────────── Product compositions ─────────────── */

export type ArtView = 'scene' | 'box' | 'gift' | 'figure' | 'sheet'

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id="moonGlow">
        <stop offset="0" stopColor="#F7D9A8" stopOpacity=".55" />
        <stop offset="1" stopColor="#F7D9A8" stopOpacity="0" />
      </radialGradient>
      <filter id={`soft-${id}`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>
  )
}

const FIGURE_PLACE: Record<ArtKey, { x: number; y: number; s: number }> = {
  cat: { x: 236, y: 178, s: 0.98 },
  bloom: { x: 238, y: 172, s: 1.0 },
  memory: { x: 244, y: 214, s: 0.86 },
  surprise: { x: 236, y: 180, s: 0.96 },
  moon: { x: 236, y: 172, s: 0.98 },
  owl: { x: 240, y: 176, s: 0.96 },
  crane: { x: 232, y: 120, s: 0.95 },
  whale: { x: 236, y: 222, s: 0.98 },
}

export function ProductArt({ art, view = 'scene', className, title, tag, slice }: { art: ArtKey; view?: ArtView; className?: string; title: string; tag?: string; slice?: boolean }) {
  const t = THEMES[art]
  const id = `${art}-${view}`
  const fp = FIGURE_PLACE[art]
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title || undefined} xmlns="http://www.w3.org/2000/svg">
      {title && <title>{title}</title>}
      <Defs id={id} />
      <rect width="400" height="400" fill={t.bg} />
      <ellipse cx="200" cy="338" rx="168" ry="16" fill="rgba(46,42,51,.08)" filter={`url(#soft-${id})`} />

      {view === 'scene' && (
        <g>
          <g transform="translate(-4 116) rotate(-8 160 0)">
            <Lid accent={t.accent} />
          </g>
          <OpenBox accent={t.accent}>
            <g transform={`translate(140 246) scale(1.12)`}>
              <MainGift kind={art} />
            </g>
          </OpenBox>
          {art === 'crane' && <line x1="287" y1="0" x2="287" y2="128" stroke="#8C8590" strokeWidth=".8" />}
          <g transform={`translate(${fp.x} ${fp.y}) scale(${fp.s})`}>
            <Figure kind={art} theme={t} />
          </g>
        </g>
      )}

      {view === 'box' && <ClosedBox accent={t.accent} tag={tag} />}

      {view === 'gift' && (
        <g transform="translate(200 312) scale(2)">
          <MainGift kind={art} />
        </g>
      )}

      {view === 'figure' && (
        <g transform="translate(70 120) scale(1.65)">
          <Figure kind={art} theme={t} dashed />
        </g>
      )}

      {view === 'sheet' && (
        <g>
          <FoldSheet theme={t} x={70} y={110} w={250} h={180} rotate={-6} />
          <FoldSheet theme={t} x={96} y={150} w={250} h={180} rotate={4} />
        </g>
      )}
    </svg>
  )
}
