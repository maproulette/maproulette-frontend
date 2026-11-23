// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { parseErrorPage } from './overpass'

describe('parseErrorPage', () => {
  it('extracts the error messages', () => {
    const html = `<html><body>
<p>The data included in this document is from www.openstreetmap.org.</p>
<p><strong style="color:#FF0000">Error</strong>: line 1: parse error: Unknown type &quot;nod&quot; </p>
<p><strong style="color:#FF0000">Error</strong>: line 1: parse error: An empty query is not allowed </p>
</body></html>`
    expect(parseErrorPage(html)).toEqual([
      'line 1: parse error: Unknown type "nod"',
      'line 1: parse error: An empty query is not allowed',
    ])
  })
})
