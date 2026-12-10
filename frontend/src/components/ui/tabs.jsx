import { cn } from '@/lib/utils'

export function Tabs({ items, activeTab, onChange, className }) {
  return (
    <div
      role="tablist"
      className={cn(
        'grid rounded-lg border border-slate-200 bg-[#F4F7FB] p-1',
        className
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const active = item.value === activeTab
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]',
              active
                ? 'bg-white text-[#0B1E4D] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1E4D]'
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
