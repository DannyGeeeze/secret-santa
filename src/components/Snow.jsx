import { useMemo } from 'react'

// Deterministic field of falling six-armed snowflakes (shape in styles.css).
//  full: Sign in — 55 flakes across the whole screen, 10–18s
//  top:  every other screen — 30 flakes in the top 270px, 5–11s
const VARIANTS = {
  full: { count: 55, durBase: 10, durRange: 8, delayRange: 18 },
  top: { count: 30, durBase: 5, durRange: 6, delayRange: 10 },
}

function makeFlakes({ count, durBase, durRange, delayRange }) {
  const out = []
  for (let i = 0; i < count; i++) {
    const r = (n) => {
      const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
      return x - Math.floor(x)
    }
    const s = 6 + Math.round(r(1) * 7) // 6–13px snowflakes
    out.push({
      left: (r(2) * 100).toFixed(1) + '%',
      size: s + 'px',
      opacity: (0.45 + r(3) * 0.5).toFixed(2),
      duration: (durBase + r(4) * durRange).toFixed(1) + 's',
      delay: (-r(5) * delayRange).toFixed(1) + 's',
    })
  }
  return out
}

export default function Snow({ variant = 'top' }) {
  const flakes = useMemo(() => makeFlakes(VARIANTS[variant]), [variant])
  return (
    <div className={`snow snow--${variant}`} aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="flake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  )
}
