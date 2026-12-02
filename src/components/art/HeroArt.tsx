import { Figure, FoldSheet, Lid, MainGift, OpenBox, THEMES } from './papercraft'

/** Small decorative QR-style card (not a scannable code). */
export function MiniQrCard({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  const cells: [number, number][] = []
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if ((r * 7 + c * 3 + r * c) % 3 === 0) cells.push([c, r])
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect width="74" height="96" rx="5" fill="#FFFDF8" stroke="#E5D9C6" />
      <g transform="translate(15 14)">
        {cells.map(([c, r], i) => (
          <rect key={i} x={c * 6.3} y={r * 6.3} width="5.6" height="5.6" fill="#2E2A33" />
        ))}
        {[[0, 0], [31.5, 0], [0, 31.5]].map(([a, b], i) => (
          <g key={i}>
            <rect x={a} y={b} width="12.6" height="12.6" fill="#FFFDF8" stroke="#2E2A33" strokeWidth="2.2" />
            <rect x={a + 4} y={b + 4} width="4.6" height="4.6" fill="#2E2A33" />
          </g>
        ))}
      </g>
      <rect x="15" y="68" width="44" height="3" rx="1.5" fill="#9C8FBF" />
      <rect x="22" y="76" width="30" height="2" rx="1" fill="#CDBDA5" />
    </g>
  )
}

export function HeroArt({ className }: { className?: string }) {
  const cat = THEMES.cat
  const bloom = THEMES.bloom
  return (
    <svg viewBox="0 0 560 500" className={className} role="img" aria-label="An open Gift Detective box with a mug inside, a folded paper cat beside it, a paper peony and a secret message QR card" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="hero-soft" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <radialGradient id="moonGlow">
          <stop offset="0" stopColor="#F7D9A8" stopOpacity=".55" />
          <stop offset="1" stopColor="#F7D9A8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* fold sheet lying under the scene */}
      <g className="anim-rise" style={{ animationDelay: '.1s' }}>
        <FoldSheet theme={cat} x={36} y={318} w={250} h={150} rotate={-9} />
      </g>

      <ellipse cx="290" cy="448" rx="230" ry="18" fill="rgba(46,42,51,.1)" filter="url(#hero-soft)" />

      {/* open box, gift rising */}
      <g transform="translate(90 120)">
        <OpenBox accent={cat.accent}>
          <g transform="translate(140 246) scale(1.15)">
            <MainGift kind="cat" />
          </g>
        </OpenBox>
        <g transform="translate(-6 110)">
          <g className="anim-lid">
            <g transform="rotate(-6 160 0)">
              <Lid accent={cat.accent} />
            </g>
          </g>
        </g>
      </g>

      {/* paper cat */}
      <g className="anim-unfold" style={{ animationDelay: '.9s' }}>
        <g transform="translate(352 268) scale(1.12)">
          <Figure kind="cat" theme={cat} />
        </g>
      </g>

      {/* paper peony in front-left */}
      <g className="anim-unfold" style={{ animationDelay: '1.15s' }}>
        <g transform="translate(58 300) scale(.95)">
          <Figure kind="bloom" theme={bloom} />
        </g>
      </g>

      {/* secret message card leaning on the box */}
      <g className="anim-rise" style={{ animationDelay: '1.35s' }}>
        <MiniQrCard x={262} y={360} rotate={7} />
      </g>

      {/* loose paper scraps */}
      <g fill="#CFC6E2">
        <polygon className="anim-drift" style={{ ['--r' as string]: '12deg', animationDelay: '.3s' }} points="452,98 470,86 468,110" />
        <polygon className="anim-drift" style={{ ['--r' as string]: '-8deg', animationDelay: '1.8s' }} points="70,150 84,138 88,158" fill="#E9C3B0" />
        <polygon className="anim-drift" style={{ ['--r' as string]: '20deg', animationDelay: '2.6s' }} points="500,232 512,224 514,240" fill="#E5D9C6" />
      </g>
    </svg>
  )
}
