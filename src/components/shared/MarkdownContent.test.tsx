/**
 * @vitest-environment happy-dom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntlProvider } from '@/i18n'
import { MarkdownContent } from './MarkdownContent'

vi.mock('@/contexts/AuthContext', () => ({ useAuthContext: () => ({ user: null }) }))

describe('MarkdownContent', () => {
  let container: HTMLDivElement
  let root: Root

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  const render = (text: string) => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root.render(
        <IntlProvider initialLocale="en-US">
          <MarkdownContent shortCodes>{text}</MarkdownContent>
        </IntlProvider>
      )
    })
  }

  it('renders GFM tables', () => {
    render('| Tag | Value |\n| --- | --- |\n| name | `a\\|b` |')

    const cells = container.querySelectorAll('tbody td')
    expect(cells).toHaveLength(2)
    expect(cells[1].textContent).toBe('a|b')
  })
})
