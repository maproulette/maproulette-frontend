import { CheckIcon, ChevronsUpDownIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/InputGroup'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover'
import { cn } from '@/lib/utils'

/**
 * Combobox is like a <select> with a search box, useful for long lists.
 */

interface ComboboxContextValue {
  listId: string
  activeId: string | null
  setActiveId: (id: string | null) => void
}

const ComboboxContext = React.createContext<ComboboxContextValue | null>(null)

const useCombobox = () => {
  const context = React.useContext(ComboboxContext)
  if (!context) throw new Error('Combobox parts must be inside ComboboxContent')
  return context
}

const options = (listId: string) =>
  Array.from(document.getElementById(listId)?.querySelectorAll('[role="option"]') ?? [])

export const Combobox = Popover

export const ComboboxTrigger = ({
  className,
  children,
  ...props
}: React.ComponentProps<'button'>) => (
  <PopoverTrigger asChild>
    <button
      type="button"
      data-slot="combobox-trigger"
      className={cn(
        "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-line-strong bg-field px-3 py-2 text-left text-sm outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-danger/20 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      <span className="flex min-w-0 items-center gap-2 truncate">{children}</span>
      <ChevronsUpDownIcon className="text-fg-muted" />
    </button>
  </PopoverTrigger>
)

const ComboboxProvider = ({ children }: { children: React.ReactNode }) => {
  const listId = React.useId()
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const value = React.useMemo(() => ({ listId, activeId, setActiveId }), [listId, activeId])
  return <ComboboxContext.Provider value={value}>{children}</ComboboxContext.Provider>
}

export const ComboboxContent = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof PopoverContent>) => (
  <PopoverContent
    align="start"
    className={cn(
      'flex w-(--radix-popover-trigger-width) min-w-72 flex-col overflow-hidden',
      className
    )}
    {...props}
  >
    <ComboboxProvider>{children}</ComboboxProvider>
  </PopoverContent>
)

/** The search box and list without the trigger and popover, for a panel that's already open. */
export const ComboboxPanel = ({ className, children, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot="combobox-panel"
    className={cn('flex min-h-0 flex-col overflow-hidden', className)}
    {...props}
  >
    <ComboboxProvider>{children}</ComboboxProvider>
  </div>
)

export const ComboboxInput = ({
  className,
  onKeyDown,
  ...props
}: React.ComponentProps<'input'>) => {
  const { listId, activeId, setActiveId } = useCombobox()

  const move = (step: number) => {
    const all = options(listId)
    if (all.length === 0) return
    const index = all.findIndex((o) => o.id === activeId)
    const next = all[Math.max(0, Math.min(index + step, all.length - 1))]
    setActiveId(next.id)
    next.scrollIntoView({ block: 'nearest' })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      move(e.key === 'ArrowDown' ? 1 : -1)
    } else if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault()
      move(e.key === 'PageDown' ? 10 : -10)
    } else if (e.key === 'Enter') {
      // the popover is portaled, but React still bubbles this to the form
      e.preventDefault()
      if (activeId) document.getElementById(activeId)?.click()
    }
  }

  return (
    <InputGroup className="rounded-none border-0 border-line border-b has-[[data-slot=input-group-control]:focus-visible]:border-line has-[[data-slot=input-group-control]:focus-visible]:ring-0">
      <InputGroupInput
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={activeId ?? undefined}
        onKeyDown={handleKeyDown}
        className={className}
        {...props}
      />
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
    </InputGroup>
  )
}

export const ComboboxList = ({ className, ...props }: React.ComponentProps<'div'>) => {
  const { listId, setActiveId } = useCombobox()
  const shownIds = React.useRef<string | null>(null)

  // The options are children, so this runs after every render to see whether
  // they changed. When they do, the highlight goes to the first, or to the
  // selected one when the list first appears.
  React.useLayoutEffect(() => {
    const all = options(listId)
    const ids = all.map((o) => o.id).join(' ')
    if (ids === shownIds.current) return
    const first = shownIds.current === null
    shownIds.current = ids
    const next = (first && all.find((o) => o.getAttribute('aria-selected') === 'true')) || all[0]
    setActiveId(next?.id ?? null)
    if (first) next?.scrollIntoView({ block: 'nearest' })
  })

  return (
    <div
      id={listId}
      role="listbox"
      data-slot="combobox-list"
      className={cn('max-h-80 min-h-0 overflow-y-auto p-1 empty:hidden', className)}
      {...props}
    />
  )
}

export const ComboboxItem = ({
  className,
  selected = false,
  onSelect,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'onSelect'> & {
  selected?: boolean
  onSelect: () => void
}) => {
  const id = React.useId()
  const { activeId, setActiveId } = useCombobox()
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: focus stays in the search box, see aria-activedescendant
    // biome-ignore lint/a11y/useKeyWithClickEvents: the search box handles the keys
    <div
      id={id}
      role="option"
      aria-selected={selected}
      data-active={id === activeId || undefined}
      data-slot="combobox-item"
      onClick={onSelect}
      onMouseDown={(e) => e.preventDefault()}
      onMouseMove={() => id !== activeId && setActiveId(id)}
      className={cn(
        'flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 pr-2 pl-2 text-sm data-active:bg-muted-strong',
        className
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <CheckIcon className={cn('size-4 shrink-0 text-fg-muted', !selected && 'invisible')} />
    </div>
  )
}

export const ComboboxEmpty = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot="combobox-empty"
    className={cn('px-3 py-6 text-center text-fg-muted text-sm', className)}
    {...props}
  />
)

export const ComboboxFooter = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot="combobox-footer"
    className={cn('border-line border-t px-3 py-2 text-fg-muted text-xs', className)}
    {...props}
  />
)
