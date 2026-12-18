import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import { describe, expect, it } from 'vitest'
import { markdownRemarkPlugins } from './markdown'

describe('markdownRemarkPlugins', () => {
  it('renders GFM, and single newlines as hard breaks via remark-breaks', () => {
    expect(markdownRemarkPlugins).toEqual([remarkGfm, remarkBreaks])
  })
})
