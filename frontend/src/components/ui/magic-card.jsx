import { useState } from 'react'
import { cn } from '@/lib/utils'

export function MagicCard({ children, className }) {
  const [coords, setCoords] = useState({ x: -200, y: -200 })

  function handlePointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    setCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setCoords({ x: -200, y: -200 })}
      className={cn(
        'relative overflow-hidden rounded-xl border border-white/15 bg-white/8 backdrop-blur-xs transition-colors hover:border-sky-300/40',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(220px circle at ${coords.x}px ${coords.y}px, rgba(14, 165, 233, 0.22), transparent 80%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}
