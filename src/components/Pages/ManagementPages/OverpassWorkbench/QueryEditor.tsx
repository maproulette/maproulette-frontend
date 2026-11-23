import { useRef } from 'react'
import { KNOWN_PLACEHOLDERS, placeholderSpans } from '@/lib/overpassQuery'
import { cn } from '@/lib/utils'

// Shared by the textarea and the highlight layer behind it, which have to lay
// out text identically for the highlights to line up.
const TEXT_LAYOUT =
  'px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words [scrollbar-gutter:stable]'

/**
 * A textarea for Overpass QL that highlights placeholders: the ones we fill
 * in, in the same green as the search area on the map, and unknown ones in red.
 */
export const QueryEditor = ({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (value: string) => void
}) => {
  const highlights = useRef<HTMLDivElement>(null)

  const parts: React.ReactNode[] = []
  let last = 0
  for (const p of placeholderSpans(value)) {
    parts.push(value.slice(last, p.start))
    parts.push(
      <mark
        key={p.start}
        className={cn(
          'rounded-sm text-transparent',
          KNOWN_PLACEHOLDERS.includes(p.name)
            ? 'bg-[#00c94f]/25 shadow-[0_0_0_2px_rgb(0_201_79/0.25)]'
            : 'bg-danger/20 shadow-[0_0_0_2px] shadow-danger/20'
        )}
      >
        {value.slice(p.start, p.end)}
      </mark>
    )
    last = p.end
  }
  // A trailing newline needs something after it to take up a line.
  parts.push(`${value.slice(last)} `)

  return (
    <div className="relative min-h-48 flex-1 rounded-lg border border-line-strong bg-field focus-within:border-ring focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset">
      <div
        ref={highlights}
        aria-hidden
        className={cn(TEXT_LAYOUT, 'absolute inset-0 overflow-hidden text-transparent')}
      >
        {parts}
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={(e) => {
          if (highlights.current) highlights.current.scrollTop = e.currentTarget.scrollTop
        }}
        spellCheck={false}
        className={cn(
          TEXT_LAYOUT,
          'absolute inset-0 h-full w-full resize-none overflow-y-auto bg-transparent text-fg outline-none'
        )}
      />
    </div>
  )
}
