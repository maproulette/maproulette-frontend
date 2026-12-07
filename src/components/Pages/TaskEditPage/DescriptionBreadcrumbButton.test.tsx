/**
 * @vitest-environment happy-dom
 */
import { BookOpen } from 'lucide-react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

const intl = vi.hoisted(() => ({ t: undefined as unknown }))
vi.mock('@/i18n', async () => {
  const { testT } = await import('@/test/translate')
  intl.t = testT
  return { useIntl: () => intl }
})

const { DescriptionBreadcrumbButton } = await import('./DescriptionBreadcrumbButton')

const NUDGE = 'Read the challenge description'

let container: HTMLDivElement
let root: Root
const mount = (onDismiss: () => void) => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root.render(
      <DescriptionBreadcrumbButton
        icon={BookOpen}
        label="View challenge description"
        recommendationLabel={NUDGE}
        recommended
        onClick={() => {}}
        onDismiss={onDismiss}
      />
    )
  })
}
afterEach(() => {
  act(() => root.unmount())
  container?.remove()
})

const callout = () =>
  Array.from(document.querySelectorAll('p')).find((p) => p.textContent === NUDGE) ?? null

describe('DescriptionBreadcrumbButton', () => {
  it('opens the callout on arrival', () => {
    mount(vi.fn())
    expect(callout()).not.toBeNull()
  })

  it('closes the callout and reports the dismissal when the close button is pressed', () => {
    const onDismiss = vi.fn()
    mount(onDismiss)
    const close = document.querySelector<HTMLButtonElement>('button[aria-label="Close"]')
    act(() => close?.click())
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(callout()).toBeNull()
  })

  it('closes the callout and reports the dismissal on Escape', () => {
    const onDismiss = vi.fn()
    mount(onDismiss)
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(callout()).toBeNull()
  })
})
