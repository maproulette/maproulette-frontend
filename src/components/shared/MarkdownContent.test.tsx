/**
 * @vitest-environment happy-dom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getOsmServerUrl } from '@/components/TaskInfoPanel/taskUtils/osmUtils'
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

  const render = (text: string, properties?: Record<string, unknown>) => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root.render(
        <IntlProvider initialLocale="en-US">
          <MarkdownContent shortCodes properties={properties}>
            {text}
          </MarkdownContent>
        </IntlProvider>
      )
    })
  }

  const links = () =>
    [...container.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')])

  it('renders GFM tables with mentions in their cells', () => {
    render('| Who | Tag |\n| --- | --- |\n| @alice | `a\\|b` |')

    const cells = container.querySelectorAll('tbody td')
    expect(cells).toHaveLength(2)
    expect(cells[1].textContent).toBe('a|b')
    expect(links()).toEqual([['@alice', `${getOsmServerUrl()}/user/alice`]])
  })

  it('leaves @ alone inside links, code, and email addresses', () => {
    render('[@bob](https://example.com) `@carol` dave@example.com @erin')

    expect(links()).toEqual([
      ['@bob', 'https://example.com'],
      ['dave@example.com', 'mailto:dave@example.com'],
      ['@erin', `${getOsmServerUrl()}/user/erin`],
    ])
  })

  it('renders retired short codes as written', () => {
    render('[w123] [copyable "x"] {{{copyable "y"}}}')

    expect(container.textContent).toBe('[w123] [copyable "x"] {{{copyable "y"}}}')
    expect(links()).toEqual([])
  })

  it('substitutes property values as text without letting them become markup', () => {
    render('| Name | Note |\n| --- | --- |\n| {{name}} | `{{note}}` |\n\n{{heading}}', {
      name: 'a | *b* [c](d)',
      note: 'x|y',
      heading: '# not a heading',
    })

    const cells = container.querySelectorAll('tbody td')
    expect(cells).toHaveLength(2)
    expect(cells[0].textContent).toBe('a | *b* [c](d)')
    expect(cells[1].textContent).toBe('x|y')
    expect(container.querySelector('h1, em, a')).toBeNull()
    expect(container.querySelector('p')?.textContent).toBe('# not a heading')
  })

  it('URI-encodes property values in link URLs only', () => {
    render('[{{name}}](https://example.com/?q={{name}}) ![]({{img}})', {
      name: 'Main St & Co',
      img: 'a b.png',
    })

    expect(links()).toEqual([['Main St & Co', 'https://example.com/?q=Main%20St%20%26%20Co']])
    expect(container.querySelector('img')?.getAttribute('src')).toBe('a%20b.png')
  })
})
