import type { Root } from 'mdast'
import { findAndReplace } from 'mdast-util-find-and-replace'
import type { Options } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import { visit } from 'unist-util-visit'
import { getOsmServerUrl } from '@/components/TaskInfoPanel/taskUtils/osmUtils'
import { replacePropertyTags } from '@/components/TaskInfoPanel/taskUtils/propertyUtils'

/**
 * Shared remark plugins for all Markdown rendering.
 *
 * `remark-breaks` renders single newlines in the source as hard line breaks
 * (`<br>`), matching what users see while typing in the instruction/comment
 * input boxes. Without it, CommonMark collapses single newlines into spaces,
 * which is confusing for authors who don't write Markdown deliberately. Authors
 * who want the collapsing behavior can simply remove the line break in the
 * source text.
 */
export const markdownRemarkPlugins = [remarkGfm, remarkBreaks] satisfies Options['remarkPlugins']

const MENTION = /(?<=^|\s)@([A-Za-z0-9_-]+)/g

export const remarkOsmMentions = () => (tree: Root) => {
  findAndReplace(
    tree,
    [
      MENTION,
      (value: string, name: string) => ({
        type: 'link',
        url: `${getOsmServerUrl()}/user/${encodeURIComponent(name)}`,
        children: [{ type: 'text', value }],
      }),
    ],
    { ignore: ['link', 'linkReference'] }
  )
}

export const remarkPropertyTags = (properties: Record<string, unknown>) => () => (tree: Root) => {
  visit(tree, (node) => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
      node.value = replacePropertyTags(node.value, properties)
    } else if (node.type === 'link' || node.type === 'image' || node.type === 'definition') {
      node.url = replacePropertyTags(node.url, properties, true)
    }
  })
}
